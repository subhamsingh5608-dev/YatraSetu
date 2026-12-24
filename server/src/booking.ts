import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Inject, NotFoundException, Param, Post, Query, Req } from '@nestjs/common'
import crypto from 'node:crypto'
import type { Request } from 'express'
import { PgService } from './db'
import { AuthService } from './accounts'
import { OutstationController } from './outstation'

/**
 * BOOKING (DEMO PROVIDER)
 * No operator or aggregator agreement exists yet, so nothing here sells a real ticket and no money moves.
 * Fares, seat availability and "payment" are placeholders and every response says demo:true.
 * A real provider (operator API, aggregator, payment gateway) replaces `DemoProvider` behind the same endpoints.
 */
export const DEMO_NOTICE = 'Demo booking. Not a valid ticket. No payment is taken.'
const MODE = () => process.env.BOOKING_MODE ?? 'demo'
const ROWS = 10, COLS = ['A', 'B', 'C', 'D']
const seatIds = () => Array.from({ length: ROWS }, (_, r) => COLS.map(c => `${r + 1}${c}`)).flat()
const h = (s: string) => crypto.createHash('sha256').update(s).digest().readUInt32BE(0)
const demoSold = (tripKey: string) => new Set(seatIds().filter(s => h(tripKey + s) % 100 < 28))
const outFare = (durMin: number) => Math.max(50, Math.round((durMin * 1.4) / 5) * 5)           // rupees, placeholder
const cityFare = (stops: number, ac: boolean) => (ac ? [10, 15, 20, 25] : [5, 10, 15, 15])[stops <= 5 ? 0 : stops <= 12 ? 1 : stops <= 25 ? 2 : 3]
const REF = () => 'YS' + crypto.randomBytes(5).toString('hex').toUpperCase()
const PAY = ['upi', 'card', 'netbanking'] as const
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)

@Controller('booking')
export class BookingController {
  private out: OutstationController
  constructor(@Inject(PgService) private pg: PgService, @Inject(AuthService) private auth: AuthService) { this.out = new OutstationController(pg) }

  private async tripsFor(from: string, to: string, date: string) {
    if (date < today() || date > new Date(Date.parse(today()) + 30 * 86400e3).toISOString().slice(0, 10)) throw new BadRequestException('Choose a date within the next 30 days')
    const r: any = await this.out.departures(from, to, date)
    return { label: { from: r.from, to: r.to }, trips: r.departures.filter((d: any) => !d.suspect && d.durationMin != null).map((d: any) => ({
      tripKey: ['out', from, to, date, d.departS, d.route].join('|'), time: d.time, departS: d.departS, route: d.route, boardAt: d.boardAt, arriveStop: d.arriveStop, arriveTime: d.arriveTime, durationMin: d.durationMin, farePaise: outFare(d.durationMin) * 100 })) }
  }
  private async resolve(tripKey: string) {
    const [k, from, to, date, departS, route] = String(tripKey).split('|'); if (k !== 'out' || !date) throw new BadRequestException('Unknown trip')
    const { label, trips } = await this.tripsFor(from, to, date); const t = trips.find((x: any) => x.tripKey === tripKey); if (!t) throw new NotFoundException('That departure is no longer available')
    return { t, label, from, to, date, departS: Number(departS), route }
  }

  @Get('trips') async trips(@Query('from') from = 'noida', @Query('to') to = 'aligarh', @Query('date') date = today()) {
    if (MODE() !== 'demo') throw new BadRequestException('Booking is not enabled')
    const { label, trips } = await this.tripsFor(from, to, date)
    const taken = await this.pg.q('select trip_key, count(*)::int n from booked_seats where trip_key = any($1) group by 1', [trips.map((t: any) => t.tripKey)]); const m = new Map(taken.map((x: any) => [x.trip_key, x.n]))
    return { demo: true, notice: DEMO_NOTICE, from: label.from, to: label.to, date, trips: trips.map((t: any) => ({ ...t, seatsLeft: seatIds().length - demoSold(t.tripKey).size - ((m.get(t.tripKey) as number) ?? 0) })) }
  }
  @Get('seats') async seats(@Query('tripKey') tripKey: string) {
    await this.resolve(tripKey); const mine = await this.pg.q('select seat from booked_seats where trip_key=$1', [tripKey]); const sold = demoSold(tripKey); mine.forEach((r: any) => sold.add(r.seat))
    return { demo: true, layout: { rows: ROWS, cols: COLS, aisleAfter: 'B' }, taken: [...sold] }
  }

  @Post() @HttpCode(201) async create(@Req() req: Request, @Body() b: any) {
    if (MODE() !== 'demo') throw new BadRequestException('Booking is not enabled')
    const u = await this.auth.need(req); const payMethod = String(b?.payMethod ?? ''); if (!(PAY as readonly string[]).includes(payMethod)) throw new BadRequestException('Choose UPI, card or netbanking')
    const clientRef = String(b?.clientRef ?? '').slice(0, 64) || null
    if (clientRef) { const dup = await this.pg.one("select *, to_char(travel_date,'YYYY-MM-DD') d from bookings where user_id=$1 and client_ref=$2", [u.id, clientRef]); if (dup) return view(dup) }   // safe retry
    let row: any
    if (b?.kind === 'city') {
      const c = b.city ?? {}; const route = String(c.route ?? '').slice(0, 20), from = String(c.from ?? '').slice(0, 120), to = String(c.to ?? '').slice(0, 120), count = Number(c.count), stops = Number(c.stops)
      if (!route || !from || !to || from === to) throw new BadRequestException('Choose a route and two different stops'); if (!Number.isInteger(count) || count < 1 || count > 6) throw new BadRequestException('1 to 6 passengers')
      if (!Number.isInteger(stops) || stops < 1 || stops > 80) throw new BadRequestException('Invalid stop count')
      const amount = cityFare(stops, !!c.ac) * count * 100; const key = `city|${route}|${from}|${to}`
      row = await this.pg.one(`insert into bookings(ref,user_id,client_ref,kind,trip_key,title,origin,destination,travel_date,depart_s,seats,passengers,amount_paise,pay_method) values ($1,$2,$3,'city',$4,$5,$6,$7,$8,null,'{}',$9,$10,$11) returning *, to_char(travel_date,'YYYY-MM-DD') d`,
        [REF(), u.id, clientRef, key, `Bus ${route}${c.ac ? ' (AC)' : ''}`, from, to, today(), JSON.stringify(Array.from({ length: count }, (_, i) => ({ name: `Passenger ${i + 1}` }))), amount, payMethod])
    } else {
      const { t, from, to, date } = await this.resolve(String(b?.tripKey ?? '')); const seats: string[] = Array.isArray(b?.seats) ? b.seats.map(String) : []; const ps = Array.isArray(b?.passengers) ? b.passengers : []
      const valid = new Set(seatIds()); if (!seats.length || seats.length > 6 || new Set(seats).size !== seats.length || seats.some(s => !valid.has(s))) throw new BadRequestException('Choose 1 to 6 valid seats')
      if (ps.length !== seats.length) throw new BadRequestException('One passenger per seat')
      const cleaned = ps.map((p: any) => ({ name: String(p?.name ?? '').trim().slice(0, 60), age: Number(p?.age), gender: ['F', 'M', 'O'].includes(p?.gender) ? p.gender : 'O' }))
      if (cleaned.some((p: any) => p.name.length < 2 || !Number.isInteger(p.age) || p.age < 1 || p.age > 110)) throw new BadRequestException('Enter each passenger\'s name and age')
      const sold = demoSold(t.tripKey); if (seats.some(s => sold.has(s))) throw new ConflictException('One of those seats was just taken. Please choose again.')
      row = await this.pg.one(`insert into bookings(ref,user_id,client_ref,kind,trip_key,title,origin,destination,travel_date,depart_s,seats,passengers,amount_paise,pay_method) values ($1,$2,$3,'outstation',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *, to_char(travel_date,'YYYY-MM-DD') d`,
        [REF(), u.id, clientRef, t.tripKey, `${t.route} · ${t.boardAt} → ${t.arriveStop}`, t.boardAt, t.arriveStop, date, t.departS, seats, JSON.stringify(cleaned), t.farePaise * seats.length, payMethod])
      const ins = await this.pg.q('insert into booked_seats(trip_key,seat,booking_id) select $1, unnest($2::text[]), $3 on conflict do nothing returning seat', [t.tripKey, seats, row.id])
      if (ins.length !== seats.length) { await this.pg.q('delete from bookings where id=$1', [row.id]); throw new ConflictException('One of those seats was just taken. Please choose again.') }
      void from; void to
    }
    return view(row)
  }

  @Get() async mine(@Req() req: Request) { const u = await this.auth.need(req); return { demo: true, notice: DEMO_NOTICE, bookings: (await this.pg.q("select *, to_char(travel_date,'YYYY-MM-DD') d from bookings where user_id=$1 order by created_at desc limit 100", [u.id])).map(view) } }
  @Get(':ref') async one(@Req() req: Request, @Param('ref') ref: string) { const u = await this.auth.need(req); const r = await this.pg.one("select *, to_char(travel_date,'YYYY-MM-DD') d from bookings where ref=$1 and user_id=$2", [ref, u.id]); if (!r) throw new NotFoundException(); return view(r) }
  @Post(':ref/cancel') @HttpCode(200) async cancel(@Req() req: Request, @Param('ref') ref: string) {
    const u = await this.auth.need(req); const r: any = await this.pg.one("select *, to_char(travel_date,'YYYY-MM-DD') d from bookings where ref=$1 and user_id=$2", [ref, u.id]); if (!r) throw new NotFoundException()
    if (r.status === 'cancelled') return view(r); if (r.kind === 'city') throw new BadRequestException('City bus tickets cannot be cancelled')
    const dep = Date.parse(`${r.d}T00:00:00+05:30`) + r.depart_s * 1000; if (dep - Date.now() < 2 * 3600e3) throw new BadRequestException('Cancellation closes 2 hours before departure')
    await this.pg.q('delete from booked_seats where booking_id=$1', [r.id]); return view(await this.pg.one("update bookings set status='cancelled', cancelled_at=now() where id=$1 returning *, to_char(travel_date,'YYYY-MM-DD') d", [r.id]))
  }
}
const view = (r: any) => ({ ref: r.ref, kind: r.kind, title: r.title, from: r.origin, to: r.destination, date: r.d, departS: r.depart_s, seats: r.seats, passengers: r.passengers, amountPaise: r.amount_paise, payMethod: r.pay_method, status: r.status, createdAt: r.created_at, demo: true, notice: DEMO_NOTICE })
