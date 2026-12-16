import { BadRequestException, Controller, Get, Inject, Query } from '@nestjs/common'
import { PgService } from './db'
import { ACTIVE, hhmm, isoDate } from './api'

/**
 * Intercity departures from the UPSRTC feed (unofficial rebuild by reclaim.city of UPSRTC's Margdarshi timetables).
 * Always UNVERIFIED: it is a third-party reconstruction, not an official timetable.
 */
const PLACES: Record<string, { label: string; include: string; exclude: string }> = {
  noida: { label: 'Noida', include: '^NOIDA ', exclude: '^$' },                       // 'GRETER/GREATER NOIDA' do not match
  aligarh: { label: 'Aligarh', include: '^ALIGARH', exclude: 'CUT|BYPASS' },          // bypass stops are not the city
}
export const DISCLAIMER = 'Unofficial timetable rebuilt by reclaim.city from UPSRTC route data. Confirm with the depot before you travel.'

@Controller('outstation')
export class OutstationController {
  constructor(@Inject(PgService) private pg: PgService) {}
  @Get('places') places() { return Object.entries(PLACES).map(([id, p]) => ({ id, label: p.label })) }
  /** GET /outstation/departures?from=noida&to=aligarh&date=YYYY-MM-DD  (earliest first, duplicates in the source merged) */
  @Get('departures') async departures(@Query('from') from = 'noida', @Query('to') to = 'aligarh', @Query('date') date?: string) {
    const a = PLACES[from], b = PLACES[to]; if (!a || !b) throw new BadRequestException(`from/to must be one of: ${Object.keys(PLACES).join(', ')}`)
    const day = isoDate(date)
    const rows = await this.pg.q(`
      with o as (select st.trip_id, st.stop_sequence seq, st.departure_s dep, s.name from stop_times st join stops s using(stop_id)
                 where s.source_id='upsrtc-reclaim' and s.name ~ $1 and s.name !~ $2),
           d as (select st.trip_id, st.stop_sequence seq, coalesce(st.arrival_s, st.departure_s) arr, s.name from stop_times st join stops s using(stop_id)
                 where s.source_id='upsrtc-reclaim' and s.name ~ $3 and s.name !~ $4)
      select distinct on (o.trip_id) o.trip_id, o.name board, o.dep, d.name arrive_stop, d.arr, r.short_name route, r.long_name route_name, t.headsign
      from o join d on d.trip_id=o.trip_id and d.seq>o.seq join trips t on t.trip_id=o.trip_id join routes r using(route_id)
      where t.service_id in ${ACTIVE('$5')} and o.dep is not null
      order by o.trip_id, o.seq, d.seq`, [a.include, a.exclude, b.include, b.exclude, day])
    const seen = new Set<string>(); const out = []
    for (const r of rows.sort((x: any, y: any) => x.dep - y.dep || String(x.route).localeCompare(String(y.route)))) {
      const key = `${r.route}|${r.dep}|${r.board}|${r.arrive_stop}`; if (seen.has(key)) continue; seen.add(key)
      const dur = r.arr != null ? Math.round((r.arr - r.dep) / 60) : null
      out.push({ time: hhmm(r.dep % 86400), departS: r.dep, nextDay: r.dep >= 86400, route: r.route, routeName: r.route_name, headsign: r.headsign, boardAt: r.board, arriveStop: r.arrive_stop,
        arriveTime: hhmm(r.arr == null ? null : r.arr % 86400), arriveNextDay: r.arr != null && r.arr >= 86400 && r.dep < 86400, durationMin: dur,
        /** a Noida to Aligarh run this short or long is more likely a source error than a real timing */
        suspect: dur == null || dur < 60 || dur > 360 })
    }
    return { status: 'UNVERIFIED', source: 'upsrtc-reclaim', disclaimer: DISCLAIMER, from: a.label, to: b.label, date: day, count: out.length, earliest: out[0] ?? null, departures: out }
  }
}
