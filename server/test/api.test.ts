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

/* ---------- accounts + media ---------- */
import os from 'node:os'
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)])
test('auth: register, login, me, bad password, duplicate', async () => {
  process.env.AUTH_JWT_SECRET = 'x'.repeat(40); const { resetRateLimit } = await import('../src/accounts'); resetRateLimit()
  assert.equal((await api().post('/auth/register').send({ email: 'nope', password: 'longenough' })).status, 400)
  assert.equal((await api().post('/auth/register').send({ email: 'a@b.in', password: 'short' })).status, 400)
  const r = await api().post('/auth/register').send({ email: 'Asha@Example.com', password: 'correct horse', name: 'Asha K' }); assert.equal(r.status, 201); assert.ok(r.body.token); assert.equal(r.body.user.email, 'asha@example.com')
  assert.equal(JSON.stringify(r.body).includes('pw_hash'), false)
  const row = await pool.query("select pw_hash from users where email='asha@example.com'"); assert.ok(row.rows[0].pw_hash.startsWith('s1$')); assert.ok(!row.rows[0].pw_hash.includes('correct horse'))
  assert.equal((await api().post('/auth/register').send({ email: 'asha@example.com', password: 'correct horse' })).status, 400)
  assert.equal((await api().post('/auth/login').send({ email: 'asha@example.com', password: 'wrong wrong' })).status, 401)
  const l = await api().post('/auth/login').send({ email: 'asha@example.com', password: 'correct horse' }); assert.equal(l.status, 200)
  assert.equal((await api().get('/auth/me').set('Authorization', `Bearer ${l.body.token}`)).body.user.name, 'Asha K')
  assert.equal((await api().get('/auth/me').set('Authorization', `Bearer ${l.body.token}x`)).status, 401); assert.equal((await api().get('/auth/me')).status, 401)
})
test('phone sign-in is off unless OTP_DEMO=1', async () => {
  delete process.env.OTP_DEMO; assert.equal((await api().post('/auth/phone/start').send({ phone: '9876543210' })).status, 501)
  process.env.OTP_DEMO = '1'; assert.equal((await api().post('/auth/phone/start').send({ phone: '9876543210' })).status, 200)
  assert.equal((await api().post('/auth/phone/verify').send({ phone: '9876543210', code: '000000' })).status, 401)
  assert.equal((await api().post('/auth/phone/verify').send({ phone: '9876543210', code: '123456' })).status, 200); delete process.env.OTP_DEMO
})
test('media: upload, privacy until approved, moderation, report', async () => {
  process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-up-')); process.env.ADMIN_TOKEN = 'admin-token-123456'
  const { resetRateLimit } = await import('../src/accounts'); resetRateLimit()
  const tok = (await api().post('/auth/login').send({ email: 'asha@example.com', password: 'correct horse' })).body.token, A = `Bearer ${tok}`
  assert.equal((await api().post('/media').field('entity', 'depot:noida').attach('file', JPEG, 'a.jpg')).status, 401)
  assert.equal((await api().post('/media').set('Authorization', A).field('entity', 'depot:noida').attach('file', Buffer.from('<?php echo 1;'), 'evil.jpg')).status, 400)
  assert.equal((await api().post('/media').set('Authorization', A).field('entity', 'bogus').attach('file', JPEG, 'a.jpg')).status, 400)
  const up = await api().post('/media').set('Authorization', A).field('entity', 'depot:noida').field('caption', 'Main gate').attach('file', JPEG, 'a.jpg'); assert.equal(up.status, 201); assert.equal(up.body.status, 'pending')
  const id = up.body.id
  assert.equal((await api().get('/media?entity=depot:noida')).body.length, 0)                        // anonymous: nothing
  assert.equal((await api().get('/media?entity=depot:noida').set('Authorization', A)).body[0].status, 'pending')   // owner sees own
  assert.equal((await api().get(`/media/file/${id}`)).status, 404); assert.equal((await api().get(`/media/file/${id}`).set('Authorization', A)).status, 200)
  assert.equal((await api().get('/admin/media')).status, 401); assert.equal((await api().get('/admin/media').set('x-admin-token', 'admin-token-123456')).body.length, 1)
  assert.equal((await api().post(`/admin/media/${id}`).set('x-admin-token', 'admin-token-123456').send({ status: 'maybe' })).status, 400)
  assert.equal((await api().post(`/admin/media/${id}`).set('x-admin-token', 'admin-token-123456').send({ status: 'approved' })).status, 201)
  assert.equal((await api().get('/media?entity=depot:noida')).body[0].caption, 'Main gate'); assert.equal((await api().get(`/media/file/${id}`)).headers['content-type'], 'image/jpeg')
  assert.equal((await api().post(`/media/${id}/report`).set('Authorization', A).send({ reason: 'Not at this location' })).status, 201)
  assert.equal((await api().post(`/media/${id}/report`).send({ reason: 'x' })).status, 401)
  // withdraw: pending/rejected can be cancelled by the owner only; approved cannot
  const up2 = await api().post('/media').set('Authorization', A).field('entity', 'stop:AIIMS').attach('file', JPEG, 'b.jpg'); const id2 = up2.body.id
  const other = (await api().post('/auth/register').send({ email: 'other@example.com', password: 'another pass' })).body.token
  assert.equal((await api().delete(`/media/${id2}`).set('Authorization', `Bearer ${other}`)).status, 404)
  assert.equal((await api().delete(`/media/${id2}`)).status, 401)
  assert.equal((await api().delete(`/media/${id2}`).set('Authorization', A)).status, 200)
  assert.equal((await api().get('/media?entity=stop:AIIMS').set('Authorization', A)).body.length, 0)
  assert.equal((await api().delete(`/media/${id}`).set('Authorization', A)).status, 400)   // approved
  delete process.env.ADMIN_TOKEN; assert.equal((await api().get('/admin/media')).status, 503)
})

/* ---------- booking (demo provider) ---------- */
test('booking: trips, seats, create, conflict, retry-safe, cancel, privacy, city ticket', async () => {
  const { resetRateLimit } = await import('../src/accounts'); resetRateLimit()
  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 86400e3).toISOString().slice(0, 10)
  const tok = (await api().post('/auth/login').send({ email: 'asha@example.com', password: 'correct horse' })).body.token, A = `Bearer ${tok}`
  const other = (await api().post('/auth/login').send({ email: 'other@example.com', password: 'another pass' })).body.token, B = `Bearer ${other}`
  const tr = (await api().get(`/booking/trips?from=noida&to=aligarh&date=${tomorrow}`).expect(200)).body
  assert.equal(tr.demo, true); assert.match(tr.notice, /Not a valid ticket/); assert.ok(tr.trips.length >= 2)
  assert.ok(!tr.trips.some((t: any) => t.durationMin === 540), 'suspect 9h run is not bookable')
  await api().get('/booking/trips?date=2020-01-01').expect(400)
  const t = tr.trips[0]; const seats = (await api().get('/booking/seats').query({ tripKey: t.tripKey }).expect(200)).body
  const free = ['1A', '1B', '1C', '1D', '2A', '2B', '2C', '2D', '3A', '3B', '3C', '3D', '4A', '4B', '4C', '4D'].filter(s => !seats.taken.includes(s)); assert.ok(free.length >= 3)
  const body = { kind: 'outstation', tripKey: t.tripKey, seats: [free[0]], passengers: [{ name: 'Asha K', age: 31, gender: 'F' }], payMethod: 'upi', clientRef: 'r1' }
  await api().post('/booking').send(body).expect(401)
  await api().post('/booking').set('Authorization', A).send({ ...body, payMethod: 'cash' }).expect(400)
  await api().post('/booking').set('Authorization', A).send({ ...body, passengers: [{ name: 'A', age: 31 }] }).expect(400)
  const ok = (await api().post('/booking').set('Authorization', A).send(body).expect(201)).body
  assert.match(ok.ref, /^YS[0-9A-F]{10}$/); assert.equal(ok.demo, true); assert.equal(ok.amountPaise, t.farePaise); assert.equal(ok.status, 'confirmed')
  assert.equal((await api().post('/booking').set('Authorization', A).send(body).expect(201)).body.ref, ok.ref)                        // same clientRef: no double booking
  await api().post('/booking').set('Authorization', B).send({ ...body, clientRef: 'r2' }).expect(409)                                // seat already booked
  assert.ok((await api().get('/booking/seats').query({ tripKey: t.tripKey })).body.taken.includes(free[0]))
  assert.equal((await api().get('/booking').set('Authorization', A)).body.bookings.length, 1); assert.equal((await api().get('/booking').set('Authorization', B)).body.bookings.length, 0)
  await api().get(`/booking/${ok.ref}`).set('Authorization', B).expect(404)
  const c = (await api().post('/booking/' + ok.ref + '/cancel').set('Authorization', A).expect(200)).body; assert.equal(c.status, 'cancelled')
  await api().post('/booking').set('Authorization', B).send({ ...body, clientRef: 'r3' }).expect(201)                                // seat released
  const city = (await api().post('/booking').set('Authorization', A).send({ kind: 'city', payMethod: 'upi', clientRef: 'c1', city: { route: '73', from: 'Tilak Nagar', to: 'ITO', stops: 6, count: 2, ac: false } }).expect(201)).body
  assert.equal(city.kind, 'city'); assert.equal(city.amountPaise, 2 * 10 * 100)
  await api().post('/booking/' + city.ref + '/cancel').set('Authorization', A).expect(400)
  await api().post('/booking').set('Authorization', A).send({ kind: 'city', payMethod: 'upi', city: { route: '73', from: 'X', to: 'X', stops: 1, count: 1 } }).expect(400)
})
