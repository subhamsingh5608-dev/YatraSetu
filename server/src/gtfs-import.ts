import AdmZip from 'adm-zip'
import { parse } from 'csv-parse/sync'
import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { parse as parseStream } from 'csv-parse'
import type { Pool } from 'pg'

type Row = Record<string, string>
export interface ImportOptions {
  sourceId: string; /** prefix added to every id from this feed, e.g. 'up:' */ idPrefix?: string; bbox?: [number, number, number, number] /* minLat,minLon,maxLat,maxLon */ }
export interface ImportReport { counts: Record<string, number>; issues: string[]; feedInfo: Row | null }

/** Read a GTFS feed from a .zip or an extracted directory. */
export function readFeed(p: string): (name: string) => Row[] | null {
  if (fs.statSync(p).isDirectory()) return n => { const f = path.join(p, n + '.txt'); return fs.existsSync(f) ? csv(fs.readFileSync(f)) : null }
  const zip = new AdmZip(p)
  return n => { const e = zip.getEntries().find(x => path.basename(x.entryName) === n + '.txt'); return e ? csv(e.getData()) : null }
}
/** Stream rows of a (possibly huge) file: the real Delhi stop_times.txt is ~120 MB / 2.7M rows. */
export async function* streamRows(p: string, name: string): AsyncGenerator<Row> {
  let src: Readable
  if (fs.statSync(p).isDirectory()) { const f = path.join(p, name + '.txt'); if (!fs.existsSync(f)) return; src = fs.createReadStream(f) }
  else { const e = new AdmZip(p).getEntries().find(x => path.basename(x.entryName) === name + '.txt'); if (!e) return; src = Readable.from([e.getData()]) }
  yield* src.pipe(parseStream({ columns: true, skip_empty_lines: true, trim: true, relax_column_count: true, bom: true }))
}
const csv = (b: Buffer): Row[] => parse(b.toString('utf8').replace(/^﻿/, ''), { columns: true, skip_empty_lines: true, trim: true, relax_column_count: true })
/** "25:10:00" -> seconds. GTFS allows hours >= 24 for after-midnight trips. */
export function secs(t?: string): number | null { if (!t) return null; const m = /^(\d{1,3}):(\d{2}):(\d{2})$/.exec(t); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null }
const date = (d?: string) => (d && /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : null)

async function bulk(pool: Pool, table: string, cols: string[], rows: unknown[][], conflict = 'DO NOTHING') {
  for (let i = 0; i < rows.length; i += 2000) {
    const chunk = rows.slice(i, i + 2000); const args: unknown[] = []
    const vals = chunk.map(r => '(' + r.map(v => { args.push(v); return '$' + args.length }).join(',') + ')').join(',')
    await pool.query(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${vals} ON CONFLICT ${conflict}`, args)
  }
}

const px = (P: string, v?: string | null) => (v ? P + v : null)
export async function importGtfs(pool: Pool, feedPath: string, opt: ImportOptions): Promise<ImportReport> {
  const get = readFeed(feedPath); const issues: string[] = []; const counts: Record<string, number> = {}
  for (const f of ['agency', 'routes', 'stops', 'trips']) if (!get(f)) throw new Error(`GTFS file missing: ${f}.txt`)
  const P = opt.idPrefix ?? ''   // namespaces ids so two feeds (e.g. Delhi and UPSRTC) can never collide
  const run = (await pool.query('INSERT INTO import_runs(source_id) VALUES ($1) RETURNING id', [opt.sourceId])).rows[0].id
  const feedInfo = get('feed_info')?.[0] ?? null
  try {
    await pool.query('BEGIN')
    // replace this source's data: provenance stays attached, nothing silently overwritten across sources
    const mine = 'SELECT t.trip_id FROM trips t JOIN routes r USING(route_id) WHERE r.source_id=$1'
    await pool.query(`DELETE FROM stop_times WHERE trip_id IN (${mine})`, [opt.sourceId])
    await pool.query(`DELETE FROM calendar_dates WHERE service_id IN (SELECT t.service_id FROM trips t JOIN routes r USING(route_id) WHERE r.source_id=$1)`, [opt.sourceId])
    await pool.query(`DELETE FROM calendar WHERE service_id IN (SELECT t.service_id FROM trips t JOIN routes r USING(route_id) WHERE r.source_id=$1)`, [opt.sourceId])
    await pool.query('DELETE FROM trips WHERE route_id IN (SELECT route_id FROM routes WHERE source_id=$1)', [opt.sourceId])
    await pool.query('DELETE FROM routes WHERE source_id=$1', [opt.sourceId]); await pool.query('DELETE FROM stops WHERE source_id=$1', [opt.sourceId]); await pool.query('DELETE FROM agencies WHERE source_id=$1', [opt.sourceId])
    const ag = get('agency')!; await bulk(pool, 'agencies', ['agency_id', 'name', 'url', 'timezone', 'source_id'], ag.map(a => [P + (a.agency_id || 'default'), a.agency_name, a.agency_url ?? null, a.agency_timezone ?? null, opt.sourceId]), '(agency_id) DO UPDATE SET name=EXCLUDED.name'); counts.agencies = ag.length
    const routes = get('routes')!; await bulk(pool, 'routes', ['route_id', 'agency_id', 'short_name', 'long_name', 'route_type', 'source_id'], routes.map(r => [P + r.route_id, px(P, r.agency_id), r.route_short_name || null, r.route_long_name || null, r.route_type ? +r.route_type : null, opt.sourceId])); counts.routes = routes.length
    const stopRows: unknown[][] = []; const keep = new Set<string>()
    for (const s of get('stops')!) {
      const lat = parseFloat(s.stop_lat), lon = parseFloat(s.stop_lon)
      if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) { issues.push(`stop ${s.stop_id}: missing or zero coordinates, skipped`); continue }
      if (opt.bbox && (lat < opt.bbox[0] || lon < opt.bbox[1] || lat > opt.bbox[2] || lon > opt.bbox[3])) continue
      keep.add(s.stop_id); stopRows.push([P + s.stop_id, s.stop_code || null, s.stop_name, lat, lon, opt.sourceId])
    }
    await bulk(pool, 'stops', ['stop_id', 'code', 'name', 'lat', 'lon', 'source_id'], stopRows); counts.stops = stopRows.length
    const cal = get('calendar') ?? []; await bulk(pool, 'calendar', ['service_id', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'start_date', 'end_date'],
      cal.map(c => [P + c.service_id, c.monday === '1', c.tuesday === '1', c.wednesday === '1', c.thursday === '1', c.friday === '1', c.saturday === '1', c.sunday === '1', date(c.start_date), date(c.end_date)])); counts.calendar = cal.length
    const cd = get('calendar_dates') ?? []; await bulk(pool, 'calendar_dates', ['service_id', 'date', 'exception_type'], cd.map(c => [P + c.service_id, date(c.date), +c.exception_type])); counts.calendar_dates = cd.length
    const trips = get('trips')!; await bulk(pool, 'trips', ['trip_id', 'route_id', 'service_id', 'headsign', 'direction_id', 'shape_id'], trips.map(t => [P + t.trip_id, P + t.route_id, px(P, t.service_id), t.trip_headsign || null, t.direction_id ? +t.direction_id : null, t.shape_id || null])); counts.trips = trips.length
    let stRows: unknown[][] = []; let dropped = 0; counts.stop_times = 0; let any = false
    const flush = async () => { await bulk(pool, 'stop_times', ['trip_id', 'stop_sequence', 'stop_id', 'arrival_s', 'departure_s'], stRows); counts.stop_times += stRows.length; stRows = [] }
    for await (const x of streamRows(feedPath, 'stop_times')) {
      any = true
      if (!keep.has(x.stop_id)) { dropped++; continue }
      stRows.push([P + x.trip_id, +x.stop_sequence, P + x.stop_id, secs(x.arrival_time), secs(x.departure_time)])
      if (stRows.length >= 10000) await flush()
    }
    if (!any) throw new Error('GTFS file missing: stop_times.txt')
    await flush()
    if (dropped) issues.push(`${dropped} stop_times rows skipped (stop not imported)`)
    // validation: orphans
    const orphan = (await pool.query('SELECT count(*)::int n FROM trips t LEFT JOIN routes r USING(route_id) WHERE r.route_id IS NULL')).rows[0].n
    if (orphan) issues.push(`${orphan} trips reference unknown routes`)
    await pool.query('COMMIT')
    await pool.query("UPDATE import_runs SET finished_at=now(), status='ok', feed_info=$2, counts=$3, issues=$4 WHERE id=$1", [run, feedInfo, counts, JSON.stringify(issues.slice(0, 200))])
    await pool.query('UPDATE sources SET last_checked=current_date WHERE id=$1', [opt.sourceId])   // verification is a human decision, never set by an import
  } catch (e) {
    await pool.query('ROLLBACK').catch(() => 0)
    await pool.query("UPDATE import_runs SET finished_at=now(), status='failed', issues=$2 WHERE id=$1", [run, JSON.stringify([String(e)])])
    throw e
  }
  return { counts, issues, feedInfo }
}
