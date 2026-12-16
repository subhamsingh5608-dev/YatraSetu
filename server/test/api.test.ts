import 'reflect-metadata'
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import request from 'supertest'
import type { INestApplication } from '@nestjs/common'
import fs from 'node:fs'
import { makePool } from '../src/db'
import { importGtfs, secs } from '../src/gtfs-import'
import { create } from '../src/main'

let app: INestApplication; const pool = makePool(); let report: Awaited<ReturnType<typeof importGtfs>>
test.before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public'); await pool.query(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8'))
  await pool.query("INSERT INTO sources(id,name) VALUES ('sample-fixture','fixture')")
  report = await importGtfs(pool, path.join(__dirname, 'fixtures/gtfs'), { sourceId: 'sample-fixture' })
  await import('../src/seed-data').then(async ({ DEPOTS, OUTSTATION, SOURCES }) => {
    for (const s of SOURCES.filter(s => s.id !== 'sample-fixture')) await pool.query('INSERT INTO sources(id,name) VALUES ($1,$2)', [s.id, s.name])
    for (const d of DEPOTS) { await pool.query('INSERT INTO depots(id,name,name_hi,operator,zone,address,lat,lon,stop_name_match,note,source_id,verification) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)', [d.id, d.name, d.name_hi, d.operator, d.zone, d.address, d.lat, d.lon, d.stop_name_match, d.note, d.source_id, d.verification]); for (const [l, n, st] of d.phones) await pool.query('INSERT INTO depot_phones(depot_id,label,number,status) VALUES ($1,$2,$3,$4)', [d.id, l, n, st]) }
    for (const o of OUTSTATION) await pool.query('INSERT INTO depot_routes(depot_id,label,first_bus,last_bus,timing_status,evidence,from_name,to_name,operator,stops,note) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [o.depot_id, o.label, o.first_bus, o.last_bus, o.timing_status, o.evidence, o.from_name, o.to_name, o.operator, o.stops, o.note]) })
  app = await create(); await app.init()
})
test.after(async () => { await app.close(); await pool.end() })
const api = () => request(app.getHttpServer())

test('importer parses after-midnight times', () => { assert.equal(secs('25:10:00'), 90600); assert.equal(secs('x'), null) })
test('importer counts and reports bad data', () => {
  assert.equal(report.counts.routes, 3); assert.equal(report.counts.stops, 8)   // bad (0,0) stop skipped
  assert.ok(report.issues.some(i => i.includes('S9'))); assert.ok(report.issues.some(i => i.includes('stop_times rows skipped')))
})
test('route detail: scheduled status, ordered stops, first/last departure', async () => {
  const r = await api().get('/routes/R73?date=2026-12-14').expect(200)   // a Monday
  assert.equal(r.body.status, 'SCHEDULED'); const d = r.body.directions.find((x: any) => x.direction === 0)
  assert.deepEqual(d.stops.map((s: any) => s.name), ['Tilak Nagar', 'Naraina Depot', 'Dhaula Kuan', 'Anand Vihar ISBT'])
  assert.equal(d.first_departure, '05:07'); assert.equal(d.last_departure, '25:10'); assert.equal(d.trips_on_date, 4)   // A, B, N, W (weekday)
})
test('service calendar: weekend drops WK trips, calendar_dates removes holiday', async () => {
  const sat = await api().get('/routes/R73?date=2026-12-12').expect(200); assert.equal(sat.body.directions.find((x: any) => x.direction === 0).trips_on_date, 3)
  const xmas = await api().get('/routes/R73?date=2026-12-25').expect(200); assert.equal(xmas.body.directions.find((x: any) => x.direction === 0).trips_on_date, 1)   // 25 Dec 2026 is a Friday: ALL is cancelled, weekday-only WK still runs
})
test('route schedule at a stop', async () => {
  const r = await api().get('/routes/R73/schedule?stop_id=S2&date=2026-12-14').expect(200)
  assert.deepEqual(r.body.departures.map((x: any) => x.time), ['05:20', '05:30', '08:13', '19:10', '25:23'])   // 19:10 is the return direction
  await api().get('/routes/R73/schedule').expect(400)
})
test('stops: nearby, validation, detail marks live as UNAVAILABLE', async () => {
  const n = await api().get('/stops/nearby?lat=28.6492&lon=77.1513&radius=500').expect(200); assert.equal(n.body[0].name, 'Naraina Depot'); assert.ok(n.body[0].meters < 5)
  assert.equal(n.body.length, 1)
  await api().get('/stops/nearby?lat=abc&lon=1').expect(400); await api().get('/stops/nearby?lat=95&lon=1').expect(400)
  const s = await api().get('/stops/S2?date=2026-12-14&after=06:00').expect(200)
  assert.equal(s.body.live.status, 'UNAVAILABLE'); assert.equal(s.body.scheduled_departures.status, 'SCHEDULED'); assert.ok(s.body.scheduled_departures.items.length > 0)
  assert.deepEqual(s.body.routes.map((r: any) => r.short_name).sort(), ['73', '753'])
  await api().get('/stops/NOPE').expect(404)
})
test('depot: phones with status, confirmed outstation, serves-stop never confirmed', async () => {
  const n = await api().get('/depots/naraina').expect(200)
  assert.deepEqual(n.body.phones.map((p: any) => p.number), ['011-25704694', '011-25895850']); assert.ok(n.body.central_helpline)
  assert.deepEqual(n.body.routes.map((r: any) => r.label).sort(), ['73', '753']); assert.ok(n.body.routes.every((r: any) => r.link === 'serves-stop' && r.status === 'UNVERIFIED'))
  const u = await api().get('/depots/noida-upsrtc').expect(200)
  assert.equal(u.body.routes[0].link, 'confirmed'); assert.equal(u.body.routes[0].status, 'UNVERIFIED'); assert.equal(u.body.central_helpline, null)
  const dt = await api().get('/depots/noida-dtc').expect(200); assert.equal(dt.body.phones[0].status, 'UNVERIFIED')
  assert.equal((await api().get('/depots?zone=south').expect(200)).body.length, 1); await api().get('/depots/nope').expect(404)
})
test('search finds routes, fuzzy stops, depots; realtime is UNAVAILABLE', async () => {
  const s = await api().get('/search?q=Narayna').expect(200); assert.ok(s.body.stops.some((x: any) => x.name === 'Naraina Depot')); assert.ok(s.body.depots.some((x: any) => x.id === 'naraina'))
  assert.equal((await api().get('/search?q=73').expect(200)).body.routes[0].short_name, '73')
  assert.equal((await api().get('/realtime/status').expect(200)).body.status, 'UNAVAILABLE')
})
test('re-import is idempotent and a broken feed rolls back', async () => {
  await importGtfs(pool, path.join(__dirname, 'fixtures/gtfs'), { sourceId: 'sample-fixture' })
  assert.equal((await pool.query('select count(*)::int n from stops')).rows[0].n, 8)
  const bad = fs.mkdtempSync('/tmp/badgtfs-'); fs.writeFileSync(path.join(bad, 'agency.txt'), 'agency_id,agency_name\nX,X\n')
  await assert.rejects(importGtfs(pool, bad, { sourceId: 'sample-fixture' })); assert.equal((await pool.query('select count(*)::int n from stops')).rows[0].n, 8)
})

test('bootstrap: app-shaped data, honest statuses, outstation row, no source auto-verified', async () => {
  const b = (await api().get('/bootstrap').expect(200)).body
  assert.equal(b.source.verified, false)   // an import never marks a source verified by itself
  assert.equal(b.depots.length, 4); assert.equal(b.depots.find((d: any) => d.id === 'kalkaji').phones[0].number, '011-26384349')
  const r73 = b.routes.find((r: any) => r.id === '73'); assert.equal(r73.from, 'Tilak Nagar'); assert.equal(r73.to, 'Anand Vihar ISBT'); assert.equal(r73.first, '05:07'); assert.equal(r73.timesStatus, 'UNVERIFIED'); assert.equal(r73.depotLink, 'serves-stop')
  const al = b.routes.find((r: any) => r.id === 'Noida–Aligarh'); assert.equal(al.depotLink, 'confirmed'); assert.equal(al.timesStatus, 'UNVERIFIED'); assert.equal(al.stops.length, 5)
  assert.ok(b.routes.every((r: any) => r.timesStatus !== 'LIVE'))
})

test('two feeds coexist: importing UPSRTC with a prefix does not touch the other feed', async () => {
  const before = (await pool.query('select count(*)::int n from trips')).rows[0].n
  await pool.query("INSERT INTO sources(id,name) VALUES ('upsrtc-reclaim','fixture upsrtc') ON CONFLICT DO NOTHING")
  await importGtfs(pool, path.join(__dirname, 'fixtures/upsrtc'), { sourceId: 'upsrtc-reclaim', idPrefix: 'up:' })
  assert.equal((await pool.query('select count(*)::int n from trips')).rows[0].n, before + 5)
  await importGtfs(pool, path.join(__dirname, 'fixtures/upsrtc'), { sourceId: 'upsrtc-reclaim', idPrefix: 'up:' })   // re-import replaces only its own rows
  assert.equal((await pool.query('select count(*)::int n from trips')).rows[0].n, before + 5)
})
test('outstation departures: right direction only, duplicates merged, bypass stop ignored, after-midnight handled, always UNVERIFIED', async () => {
  const r = (await api().get('/outstation/departures?from=noida&to=aligarh&date=2026-12-16').expect(200)).body
  assert.equal(r.status, 'UNVERIFIED'); assert.match(r.disclaimer, /Unofficial/)
  assert.deepEqual(r.departures.map((d: any) => [d.time, d.route, d.boardAt, d.arriveStop]), [['06:00', '1794', 'NOIDA SECTOR 62', 'ALIGARH SATELITE'], ['23:50', '1794', 'NOIDA SECTOR 62', 'ALIGARH SATELITE'], ['07:00', '3003', 'NOIDA BUS STATION', 'ALIGARH SATELITE']].sort((a, b) => a[0].localeCompare(b[0])))
  const late = r.departures.find((d: any) => d.time === '23:50'); assert.equal(late.arriveTime, '02:50'); assert.equal(late.arriveNextDay, true); assert.equal(late.durationMin, 180)
  const etah = r.departures.find((d: any) => d.route === '3003'); assert.equal(etah.durationMin, 540); assert.equal(etah.suspect, true)   // 9 h for this run: flagged, not hidden
  assert.equal(r.earliest.time, '06:00')
  await api().get('/outstation/departures?from=nowhere').expect(400)
})
