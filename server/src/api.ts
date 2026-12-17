import { BadRequestException, Controller, Get, Inject, NotFoundException, Param, Query } from '@nestjs/common'
import { PgService } from './db'
import { CENTRAL } from './seed-data'

export type Status = 'LIVE' | 'SCHEDULED' | 'UNVERIFIED' | 'UNAVAILABLE'
export const hhmm = (s: number | null) => (s == null ? null : `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`)
const DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const num = (v: string | undefined, name: string) => { const n = Number(v); if (v === undefined || !isFinite(n)) throw new BadRequestException(`${name} must be a number`); return n }
export const isoDate = (v?: string) => { const d = v ?? new Date().toISOString().slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new BadRequestException('date must be YYYY-MM-DD'); return d }
/** SQL fragment: service_ids running on $N (date). */
export const ACTIVE = (p: string) => `(SELECT service_id FROM calendar c WHERE c.start_date <= ${p}::date AND c.end_date >= ${p}::date AND (CASE extract(dow FROM ${p}::date)::int WHEN 0 THEN sun WHEN 1 THEN mon WHEN 2 THEN tue WHEN 3 THEN wed WHEN 4 THEN thu WHEN 5 THEN fri ELSE sat END)
  UNION SELECT service_id FROM calendar_dates WHERE date=${p}::date AND exception_type=1
  EXCEPT SELECT service_id FROM calendar_dates WHERE date=${p}::date AND exception_type=2)`
void DOW

@Controller()
export class MetaController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get('health') async health() { await this.pg.q('select 1'); return { ok: true } }
  @Get('sources') sources() { return this.pg.q('select * from sources order by id') }
  @Get('imports') imports() { return this.pg.q('select id, source_id, started_at, finished_at, status, counts, issues from import_runs order by id desc limit 20') }
  @Get('search') async search(@Query('q') q = '') {
    q = q.trim(); if (!q) return { routes: [], stops: [], depots: [] }
    const [routes, stops, depots] = await Promise.all([
      this.pg.q(`select route_id, short_name, long_name, greatest(similarity(short_name,$1), (short_name ilike $1||'%')::int) sc from routes where short_name ilike $1||'%' or similarity(short_name,$1)>0.3 order by sc desc limit 15`, [q]),
      this.pg.q(`select stop_id, name, lat, lon from stops where name ilike '%'||$1||'%' or word_similarity($1,name)>0.4 order by word_similarity($1,name) desc limit 15`, [q]),
      this.pg.q(`select id, name, operator, zone from depots where name ilike '%'||$1||'%' or zone ilike $1 or word_similarity($1,name)>0.4 limit 10`, [q])])
    return { routes: routes.map(r => ({ ...r, status: 'SCHEDULED' as Status })), stops, depots }
  }
}

@Controller('routes')
export class RoutesController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get() async list(@Query('q') q?: string, @Query('limit') limit = '50') {
    const lim = Math.min(Math.max(parseInt(limit) || 50, 1), 200)
    return this.pg.q(`select r.route_id, r.short_name, r.long_name, a.name agency, 'SCHEDULED' as status from routes r left join agencies a using(agency_id)
      where $1::text is null or r.short_name ilike $1||'%' or r.long_name ilike '%'||$1||'%' order by r.short_name limit ${lim}`, [q ?? null])
  }
  @Get(':id') async one(@Param('id') id: string, @Query('date') date?: string) {
    const d = isoDate(date); const r = await this.pg.one('select r.*, a.name agency from routes r left join agencies a using(agency_id) where route_id=$1', [id]); if (!r) throw new NotFoundException('route not found')
    const dirs = await this.pg.q(`select coalesce(direction_id,0) direction, count(*)::int trips from trips where route_id=$1 group by 1 order by 1`, [id])
    const out = [] as any[]
    for (const dir of dirs) {   // stop sequence of the longest trip in this direction is the representative pattern
      const rep = await this.pg.one(`select t.trip_id, t.headsign from trips t join stop_times st using(trip_id) where t.route_id=$1 and coalesce(t.direction_id,0)=$2 group by t.trip_id, t.headsign order by count(*) desc limit 1`, [id, dir.direction])
      const stops = rep ? await this.pg.q(`select st.stop_sequence seq, s.stop_id, s.name, s.lat, s.lon, st.departure_s from stop_times st join stops s using(stop_id) where st.trip_id=$1 order by st.stop_sequence`, [rep.trip_id]) : []
      const span = await this.pg.one(`select min(st.departure_s) first_s, max(st.departure_s) last_s, count(distinct t.trip_id)::int trips from trips t join stop_times st on st.trip_id=t.trip_id and st.stop_sequence=(select min(stop_sequence) from stop_times where trip_id=t.trip_id) where t.route_id=$1 and coalesce(t.direction_id,0)=$2 and t.service_id in ${ACTIVE('$3')}`, [id, dir.direction, d])
      out.push({ direction: dir.direction, headsign: rep?.headsign ?? null, first_departure: hhmm(span?.first_s ?? null), last_departure: hhmm(span?.last_s ?? null), trips_on_date: span?.trips ?? 0,
        stops: stops.map(s => ({ seq: s.seq, stop_id: s.stop_id, name: s.name, lat: s.lat, lon: s.lon, scheduled: hhmm(s.departure_s) })) })
    }
    return { ...r, date: d, status: 'SCHEDULED' as Status, status_note: 'Published timetable. Not a live observation.', directions: out }
  }
  @Get(':id/schedule') async schedule(@Param('id') id: string, @Query('stop_id') stop?: string, @Query('date') date?: string) {
    const d = isoDate(date); if (!stop) throw new BadRequestException('stop_id is required')
    const rows = await this.pg.q(`select t.trip_id, t.headsign, coalesce(t.direction_id,0) direction, st.departure_s from trips t join stop_times st using(trip_id)
      where t.route_id=$1 and st.stop_id=$2 and t.service_id in ${ACTIVE('$3')} order by st.departure_s`, [id, stop, d])
    return { route_id: id, stop_id: stop, date: d, status: 'SCHEDULED' as Status, departures: rows.map(r => ({ trip_id: r.trip_id, headsign: r.headsign, direction: r.direction, time: hhmm(r.departure_s) })) }
  }
}

@Controller('stops')
export class StopsController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get() list(@Query('q') q?: string) { return this.pg.q(`select stop_id, name, lat, lon from stops where $1::text is null or name ilike '%'||$1||'%' or word_similarity($1,name)>0.4 order by name limit 50`, [q ?? null]) }
  @Get('nearby') async nearby(@Query('lat') lat: string, @Query('lon') lon: string, @Query('radius') radius = '500', @Query('limit') limit = '30') {
    const la = num(lat, 'lat'), lo = num(lon, 'lon'), rad = Math.min(Math.max(num(radius, 'radius'), 50), 30000)
    if (Math.abs(la) > 90 || Math.abs(lo) > 180) throw new BadRequestException('lat/lon out of range')
    const dLat = rad / 111320, dLon = rad / (111320 * Math.cos(la * Math.PI / 180))
    return this.pg.q(`select * from (select stop_id, name, lat, lon, 2*6371000*asin(sqrt(sin(radians(lat-$1)/2)^2 + cos(radians($1))*cos(radians(lat))*sin(radians(lon-$2)/2)^2)) as meters
      from stops where lat between $1-$4 and $1+$4 and lon between $2-$5 and $2+$5) x where meters <= $3 order by meters limit $6`, [la, lo, rad, dLat, dLon, Math.min(Math.max(Math.floor(Number(limit)) || 30, 1), 100)])
  }
  @Get(':id') async one(@Param('id') id: string, @Query('date') date?: string, @Query('after') after = '00:00') {
    const d = isoDate(date); const s = await this.pg.one('select stop_id, name, lat, lon from stops where stop_id=$1', [id]); if (!s) throw new NotFoundException('stop not found')
    const m = /^(\d{1,2}):(\d{2})$/.exec(after); if (!m) throw new BadRequestException('after must be HH:MM'); const afterS = +m[1] * 3600 + +m[2] * 60
    const routes = await this.pg.q(`select distinct r.route_id, r.short_name, r.long_name from stop_times st join trips t using(trip_id) join routes r using(route_id) where st.stop_id=$1 order by r.short_name`, [id])
    const next = await this.pg.q(`select r.short_name, t.headsign, st.departure_s from stop_times st join trips t using(trip_id) join routes r using(route_id)
      where st.stop_id=$1 and st.departure_s >= $2 and t.service_id in ${ACTIVE('$3')} order by st.departure_s limit 10`, [id, afterS, d])
    return { ...s, routes, live: { status: 'UNAVAILABLE' as Status, reason: 'No real-time feed connected' },
      scheduled_departures: { status: 'SCHEDULED' as Status, date: d, after, items: next.map(n => ({ route: n.short_name, headsign: n.headsign, time: hhmm(n.departure_s) })) } }
  }
}

@Controller('depots')
export class DepotsController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get() async list(@Query('zone') zone?: string) {
    return this.pg.q(`select d.id, d.name, d.name_hi, d.operator, d.zone, d.address, d.lat, d.lon, d.verification,
      (select json_agg(json_build_object('label',label,'number',number,'status',status)) from depot_phones p where p.depot_id=d.id) phones from depots d where $1::text is null or zone ilike $1 order by d.name`, [zone ?? null])
  }
  @Get(':id') async one(@Param('id') id: string, @Query('date') date?: string) {
    const d = await this.pg.one('select * from depots where id=$1', [id]); if (!d) throw new NotFoundException('depot not found'); const day = isoDate(date)
    const phones = await this.pg.q('select label, number, status from depot_phones where depot_id=$1 order by id', [id])
    const confirmed = await this.pg.q(`select dr.route_id, coalesce(r.short_name, dr.label) label, dr.first_bus, dr.last_bus, dr.timing_status status, dr.evidence from depot_routes dr left join routes r using(route_id) where dr.depot_id=$1`, [id])
    // 'serves-stop': routes that call at a stop named like the depot. Not proof the depot operates them.
    const serves = d.stop_name_match ? await this.pg.q(`select distinct r.route_id, r.short_name label from stops s join stop_times st using(stop_id) join trips t using(trip_id) join routes r using(route_id)
      where s.name ilike $1 and r.route_id not in (select route_id from depot_routes where depot_id=$2 and route_id is not null) order by r.short_name`, [d.stop_name_match, id]) : []
    const { stop_name_match: _x, ...pub } = d; void _x
    return { ...pub, date: day, phones, central_helpline: d.operator === 'DTC' ? CENTRAL : null,
      routes: [...confirmed.map(c => ({ route_id: c.route_id, label: c.label, link: 'confirmed', first_bus: c.first_bus, last_bus: c.last_bus, status: c.status, evidence: c.evidence })),
        ...serves.map(s => ({ route_id: s.route_id, label: s.label, link: 'serves-stop', status: 'UNVERIFIED' as Status, evidence: 'Route calls at a stop named like this depot. Depot allotment not confirmed.' }))],
      caveat: 'Depot-to-route allotment is not published by DTC. Only rows with link=confirmed are officially confirmed.' }
  }
}

/** One call that gives the app everything it shows on first load, in the app's own vocabulary. Prototype-scale: capped, not for the full OTD feed. */
@Controller('bootstrap')
export class BootstrapController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get() async get() {
    const run = await this.pg.one(`select ir.source_id, s.name, s.verification, ir.finished_at from import_runs ir join sources s on s.id=ir.source_id where ir.status='ok' order by ir.id desc limit 1`)
    const verified = run?.verification === 'verified'
    const depots = await this.pg.q(`select d.*, coalesce((select json_agg(json_build_object('label',label,'number',number,'status',status) order by id) from depot_phones p where p.depot_id=d.id),'[]') phones from depots d order by d.name`)
    const meta = await this.pg.q('select * from route_meta'); const links = await this.pg.q(`select distinct d.id depot_id, st.stop_id, t.route_id from depots d join stops s on s.name ilike d.stop_name_match and s.source_id <> 'upsrtc-reclaim' join stop_times st on st.stop_id=s.stop_id join trips t using(trip_id) where d.stop_name_match is not null`)
    const confirmed = await this.pg.q('select * from depot_routes order by id')
    // Which routes to ship: first the ones the app talks about (curated meta, depot-linked, confirmed), then fill to 300. Real feeds have thousands of routes.
    const metaKeys = meta.map((m: any) => m.route_id as string)
    const must = await this.pg.q(`select r.route_id from routes r where r.route_id = any($1) or r.short_name = any($2) or regexp_replace(r.short_name,'(UP|DOWN)$','') = any($2)`, [[...metaKeys, ...links.map((l: any) => l.route_id), ...confirmed.map((c: any) => c.route_id).filter(Boolean)], metaKeys])
    const routes = await this.pg.q(`select r.route_id, r.short_name, a.name agency_name, a.agency_id from routes r left join agencies a using(agency_id)
      where r.source_id <> 'upsrtc-reclaim' order by (r.route_id = any($1)) desc, r.short_name limit 300`, [must.map((r: any) => r.route_id)])
    const ids = routes.map((r: any) => r.route_id)
    const reps = await this.pg.q(`select distinct on (t.route_id) t.route_id, t.trip_id from trips t join stop_times st using(trip_id) where t.route_id = any($1) and coalesce(t.direction_id,0)=0 group by t.route_id, t.trip_id order by t.route_id, count(*) desc`, [ids])
    const stopsByTrip = await this.pg.q(`select st.trip_id, s.name, st.stop_sequence from stop_times st join stops s using(stop_id) where st.trip_id = any($1) order by st.trip_id, st.stop_sequence`, [reps.map(r => r.trip_id)])
    const span = await this.pg.q(`select t.route_id, min(st.departure_s) first_s, max(st.departure_s) last_s from trips t join stop_times st on st.trip_id=t.trip_id and st.stop_sequence=(select min(stop_sequence) from stop_times x where x.trip_id=t.trip_id) where t.route_id = any($1) and coalesce(t.direction_id,0)=0 group by t.route_id`, [ids])
    const head = await this.pg.q(`with f as (select t.route_id, st.departure_s from trips t join stop_times st on st.trip_id=t.trip_id and st.stop_sequence=(select min(stop_sequence) from stop_times x where x.trip_id=t.trip_id) where t.route_id = any($1) and coalesce(t.direction_id,0)=0),
      g as (select route_id, departure_s - lag(departure_s) over (partition by route_id order by departure_s) gap from f) select route_id, percentile_cont(0.5) within group (order by gap) med from g where gap > 0 group by route_id`, [ids])
    const names = new Map<string, string[]>(); for (const r of stopsByTrip) (names.get(r.trip_id) ?? names.set(r.trip_id, []).get(r.trip_id)!).push(r.name)
    const out: any[] = routes.map(r => {
      const stops = names.get(reps.find(x => x.route_id === r.route_id)?.trip_id) ?? []; const sp = span.find(x => x.route_id === r.route_id); const m = meta.find(x => x.route_id === r.route_id || x.route_id === (r.short_name ?? '').replace(/(UP|DOWN)$/, '')); const hw = head.find(x => x.route_id === r.route_id)
      const conf = confirmed.find(c => c.route_id === r.route_id); const lk = links.find(l => l.route_id === r.route_id)
      const depotId = conf?.depot_id ?? lk?.depot_id
      return { id: r.short_name ?? r.route_id, routeId: r.route_id, operator: /dimts|cluster/i.test(r.agency_name ?? '') ? 'DIMTS' : 'DTC', from: stops[0] ?? '', to: stops.length > 1 ? stops[stops.length - 1] : 'Route end not loaded',
        first: hhmm(sp?.first_s ?? null) ?? undefined, last: sp?.first_s != null && sp.last_s !== sp.first_s ? hhmm(sp.last_s) ?? undefined : undefined, headway: hw ? `about every ${Math.round(hw.med / 60)} min` : undefined,
        timesStatus: (m?.times_status ?? (sp?.first_s != null ? (verified ? 'SCHEDULED' : 'UNVERIFIED') : 'UNAVAILABLE')) as Status, stops, stopsStatus: (m?.stops_status ?? (stops.length > 1 ? (verified ? 'SCHEDULED' : 'UNVERIFIED') : 'UNAVAILABLE')) as Status,
        depotId, depotLink: conf ? 'confirmed' : lk ? 'serves-stop' : 'unknown', note: m?.note ?? undefined }
    })
    for (const c of confirmed.filter(c => !c.route_id)) out.push({ id: c.label, operator: c.operator ?? 'UPSRTC', from: c.from_name, to: c.to_name, first: c.first_bus, last: c.last_bus, timesStatus: c.timing_status, stops: c.stops ?? [], stopsStatus: 'UNVERIFIED', depotId: c.depot_id, depotLink: 'confirmed', note: c.note ?? undefined })
    const stops = await this.pg.q('select distinct on (name) stop_id id, name, lat, lon from stops order by name limit 500')
    return { source: run ? { id: run.source_id, name: run.name, verified, importedAt: run.finished_at } : null,
      depots: depots.map(d => ({ id: d.id, name: d.name, hi: d.name_hi, operator: d.operator, zone: d.zone, address: d.address, lat: d.lat, lng: d.lon, note: d.note ?? undefined, phones: d.phones })), routes: out, stops, central: CENTRAL }
  }
}
