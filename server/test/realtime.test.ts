import test from 'node:test'
import assert from 'node:assert/strict'
import { transit_realtime as T } from 'gtfs-realtime-bindings'
import { buildSnapshot, RealtimeService } from '../src/realtime'

const NOW = Date.UTC(2026, 11, 16, 6, 0, 0)   // fixed clock
const sec = (offsetS: number) => Math.round(NOW / 1000) + offsetS
const feed = (headerOffset: number, vehicles: { id: string; lat: number; lon: number; ts: number; route?: string; speed?: number }[]) =>
  T.FeedMessage.encode(T.FeedMessage.create({ header: { gtfsRealtimeVersion: '2.0', timestamp: sec(headerOffset) },
    entity: vehicles.map(v => ({ id: v.id, vehicle: { vehicle: { id: v.id, label: 'DL1PC' + v.id }, trip: { tripId: 't' + v.id, routeId: v.route ?? '1809' }, position: { latitude: v.lat, longitude: v.lon, speed: v.speed ?? 5 }, timestamp: sec(v.ts) } })) })).finish()

test('fresh feed is LIVE; bad coordinates and stale vehicles are dropped', () => {
  const s = buildSnapshot(feed(-20, [{ id: '1', lat: 28.6, lon: 77.2, ts: -30 }, { id: '2', lat: 0, lon: 0, ts: -10 }, { id: '3', lat: 28.5, lon: 77.1, ts: -900 }]), NOW, 120)
  assert.equal(s.status, 'LIVE'); assert.equal(s.vehicles.length, 1); assert.equal(s.vehicles[0].id, '1'); assert.equal(s.vehicles[0].speedKmh, 18); assert.equal(s.feedAgeS, 20)
})
test('an old feed is never LIVE, whatever it contains', () => {
  const s = buildSnapshot(feed(-600, [{ id: '1', lat: 28.6, lon: 77.2, ts: -610 }]), NOW, 120)
  assert.equal(s.status, 'UNAVAILABLE'); assert.match(s.reason!, /too old/); assert.equal(s.vehicles.length, 0)
})
test('a feed from the future and garbage bytes are not trusted', () => {
  assert.equal(buildSnapshot(feed(3600, []), NOW, 120).status, 'UNAVAILABLE')
  assert.equal(buildSnapshot(new Uint8Array([1, 2, 3, 4, 5, 6]), NOW, 120).status, 'UNAVAILABLE')
})
test('no key configured: UNAVAILABLE and the network is never called', async () => {
  let called = 0; const old = process.env.OTD_API_KEY; delete process.env.OTD_API_KEY
  const svc = new RealtimeService({ now: () => NOW, fetch: async () => { called++; throw new Error('should not be called') } })
  const s = await svc.snapshot(); process.env.OTD_API_KEY = old ?? ''; if (old === undefined) delete process.env.OTD_API_KEY
  assert.equal(s.status, 'UNAVAILABLE'); assert.equal(called, 0)
})
test('sends the key as x-api-key, caches for the TTL, and does not leak the key in errors', async () => {
  let calls = 0; let seen: Record<string, string> = {}; const body = feed(-5, [{ id: '9', lat: 28.7, lon: 77.1, ts: -5 }])
  let t = NOW
  const svc = new RealtimeService({ key: 'SECRET-KEY', ttlMs: 10_000, now: () => t, fetch: async (_u, init) => { calls++; seen = init.headers; return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer } } })
  assert.equal((await svc.snapshot()).status, 'LIVE'); await svc.snapshot(); assert.equal(calls, 1); assert.equal(seen['x-api-key'], 'SECRET-KEY')
  t += 11_000; await svc.snapshot(); assert.equal(calls, 2)
  const bad = new RealtimeService({ key: 'SECRET-KEY', now: () => NOW, fetch: async () => { throw new Error('connect failed to https://x?key=SECRET-KEY') } })
  const r = await bad.snapshot(); assert.equal(r.status, 'UNAVAILABLE'); assert.ok(!JSON.stringify(r).includes('SECRET-KEY'))
  const denied = await new RealtimeService({ key: 'SECRET-KEY', now: () => NOW, fetch: async () => ({ ok: false, status: 403, arrayBuffer: async () => new ArrayBuffer(0) }) }).snapshot()
  assert.match(denied.reason!, /refused the API key/)
})
