import { Controller, Get, Inject, Injectable, Query } from '@nestjs/common'
import { transit_realtime } from 'gtfs-realtime-bindings'
import { PgService } from './db'

/**
 * Live vehicle positions from the Open Transit Data (OTD) GTFS-RT feed.
 * - The API key lives in the OTD_API_KEY environment variable on the SERVER only. It is never sent to the app, logged, or stored in the repo.
 * - Honesty rule: a snapshot is LIVE only if its own feed timestamp is recent. Otherwise it is UNAVAILABLE and says why.
 */
export const DEFAULT_RT_URL = 'https://dts-backend.transportstack.in/api/dataset/otd/get-file?agency=delhi-buses&category=realtime_gtfs&filename=VehiclePositions.pb'
export interface Vehicle { id: string; label: string | null; lat: number; lon: number; bearing: number | null; speedKmh: number | null; tripId: string | null; routeId: string | null; ageS: number | null }
export interface Snapshot { status: 'LIVE' | 'UNAVAILABLE'; reason?: string; feedTime: string | null; feedAgeS: number | null; fetchedAt: string; total: number; vehicles: Vehicle[] }
type Fetch = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }>

const toNum = (v: unknown): number | null => (v == null ? null : typeof v === 'number' ? v : typeof (v as any).toNumber === 'function' ? (v as any).toNumber() : Number(v))
export const unavailable = (reason: string, now = Date.now()): Snapshot => ({ status: 'UNAVAILABLE', reason, feedTime: null, feedAgeS: null, fetchedAt: new Date(now).toISOString(), total: 0, vehicles: [] })

/** Decode a VehiclePositions.pb body. Pure, so it can be tested without a network. */
export function buildSnapshot(body: Uint8Array, now: number, maxAgeS: number): Snapshot {
  let msg: transit_realtime.FeedMessage
  try { msg = transit_realtime.FeedMessage.decode(body) } catch { return unavailable('The feed returned data that is not a valid GTFS-RT message.', now) }
  const ft = toNum(msg.header?.timestamp)
  if (!ft) return unavailable('The feed has no timestamp, so its freshness cannot be checked.', now)
  const feedAgeS = Math.round(now / 1000 - ft)
  const base = { feedTime: new Date(ft * 1000).toISOString(), feedAgeS, fetchedAt: new Date(now).toISOString() }
  const all: Vehicle[] = []
  for (const e of msg.entity ?? []) {
    const v = e.vehicle; const pos = v?.position; if (!pos || !isFinite(pos.latitude) || !isFinite(pos.longitude) || (pos.latitude === 0 && pos.longitude === 0)) continue
    const vt = toNum(v?.timestamp)
    all.push({ id: v?.vehicle?.id || e.id, label: v?.vehicle?.label || null, lat: pos.latitude, lon: pos.longitude, bearing: pos.bearing ?? null, speedKmh: pos.speed != null ? Math.round(pos.speed * 3.6) : null,
      tripId: v?.trip?.tripId || null, routeId: v?.trip?.routeId || null, ageS: vt ? Math.round(now / 1000 - vt) : null })
  }
  if (feedAgeS > maxAgeS) return { ...base, status: 'UNAVAILABLE', reason: `The feed is ${Math.round(feedAgeS / 60)} min old, too old to call live.`, total: all.length, vehicles: [] }
  if (feedAgeS < -60) return { ...base, status: 'UNAVAILABLE', reason: 'The feed timestamp is in the future; clocks disagree, so it is not trusted.', total: all.length, vehicles: [] }
  // a vehicle whose own report is older than the limit is not live either
  const fresh = all.filter(v => v.ageS == null || v.ageS <= maxAgeS)
  return { ...base, status: 'LIVE', total: fresh.length, vehicles: fresh }
}

@Injectable()
export class RealtimeService {
  private cache: { at: number; snap: Snapshot } | null = null
  constructor(private opt: { key?: string; url?: string; maxAgeS?: number; ttlMs?: number; fetch?: Fetch; now?: () => number } = {}) {}
  private get key() { return this.opt.key ?? process.env.OTD_API_KEY }
  get configured() { return !!this.key }
  async snapshot(): Promise<Snapshot> {
    const now = (this.opt.now ?? Date.now)(); const ttl = this.opt.ttlMs ?? 15_000
    if (this.cache && now - this.cache.at < ttl) return this.cache.snap
    const snap = await this.load(now); this.cache = { at: now, snap }; return snap
  }
  private async load(now: number): Promise<Snapshot> {
    const key = this.key; if (!key) return unavailable('Live feed is not configured on this server (OTD_API_KEY is not set).', now)
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000)
    try {
      const f: Fetch = this.opt.fetch ?? (fetch as unknown as Fetch)
      const res = await f(this.opt.url ?? process.env.OTD_RT_URL ?? DEFAULT_RT_URL, { headers: { 'x-api-key': key }, signal: ctl.signal })
      if (!res.ok) return unavailable(res.status === 401 || res.status === 403 ? 'The live feed refused the API key.' : `The live feed answered with an error (HTTP ${res.status}).`, now)
      return buildSnapshot(new Uint8Array(await res.arrayBuffer()), now, this.opt.maxAgeS ?? Number(process.env.OTD_RT_MAX_AGE_S ?? 120))
    } catch { return unavailable('The live feed could not be reached.', now) }   // error text can echo URLs, so it is not passed on
    finally { clearTimeout(timer) }
  }
}

@Controller('realtime')
export class RealtimeController {
  constructor(@Inject(PgService) private pg: PgService, @Inject(RealtimeService) private rt: RealtimeService) {}
  @Get('status') async status() { const s = await this.rt.snapshot(); return { status: s.status, reason: s.reason, feedTime: s.feedTime, feedAgeS: s.feedAgeS, vehicles: s.total } }
  /** Query: route = short name or GTFS route_id (e.g. 319UP); bbox = minLat,minLon,maxLat,maxLon. At most 500 vehicles. */
  @Get('vehicles') async vehicles(@Query('route') route?: string, @Query('bbox') bbox?: string) {
    const s = await this.rt.snapshot(); let v = s.vehicles
    const box = bbox?.split(',').map(Number); if (box && box.length === 4 && box.every(isFinite)) v = v.filter(x => x.lat >= box[0] && x.lon >= box[1] && x.lat <= box[2] && x.lon <= box[3])
    const ids = [...new Set(v.map(x => x.routeId).filter(Boolean))] as string[]
    const names = new Map<string, string>((ids.length ? await this.pg.q('select route_id, short_name from routes where route_id = any($1)', [ids]) : []).map((r: any) => [r.route_id, r.short_name]))
    let out = v.map(x => ({ ...x, route: x.routeId ? names.get(x.routeId) ?? null : null }))
    if (route) out = out.filter(x => x.routeId === route || x.route === route)
    return { status: s.status, reason: s.reason, feedTime: s.feedTime, feedAgeS: s.feedAgeS, total: s.total, shown: Math.min(out.length, 500), vehicles: out.slice(0, 500) }
  }
}
