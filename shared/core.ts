export type Status = 'LIVE' | 'SCHEDULED' | 'UNVERIFIED' | 'UNAVAILABLE'
export type Operator = 'DTC' | 'UPSRTC' | 'DIMTS'
export interface Stop { id: string; name: string; hi?: string; passing: string[] }
export interface Route {
  id: string; operator: Operator; from: string; to: string; first?: string; last?: string
  headway?: string; timesStatus: Status; stops: string[]; stopsStatus: Status; depotId?: string
  depotLink: 'confirmed' | 'serves-stop' | 'unknown'; note?: string; img: string
  /** Bus type when the source says so. Unset = not confirmed (the feeds we import do not carry it). */
  busKind?: 'ac' | 'nonac' | 'ev'
}
export interface Depot {
  id: string; name: string; hi: string; operator: Operator; zone: string; address: string
  lat: number; lng: number; phones: { label: string; number: string; status: Status }[]
  note?: string; lostProperty?: string; img: string; gallery: string[]
}

export const DEPOTS: Depot[] = [
  { id: 'kalkaji', name: 'Kalkaji Depot', hi: 'कालकाजी डिपो', operator: 'DTC', zone: 'South',
    address: 'Kalkaji Depot, Kalkaji, New Delhi', lat: 28.5388, lng: 77.2679,
    img: 'depot-orange', gallery: ['depot-teal', 'depot-shed', 'depot-mixed'], phones: [
      { label: 'Depot manager line 1', number: '011-26384349', status: 'SCHEDULED' },
      { label: 'Depot manager line 2', number: '011-26384939', status: 'SCHEDULED' }] },
  { id: 'naraina', name: 'Naraina Depot', hi: 'नारायणा डिपो', operator: 'DTC', zone: 'West',
    address: 'Naraina Depot, Naraina, New Delhi', lat: 28.6492, lng: 77.1513,
    img: 'depot-red', gallery: ['depot-lawn', 'depot-shed', 'crowd'], phones: [
      { label: 'Depot manager line 1', number: '011-25704694', status: 'SCHEDULED' },
      { label: 'Depot manager line 2', number: '011-25895850', status: 'SCHEDULED' }] },
  { id: 'noida-dtc', name: 'Noida Depot (DTC)', hi: 'नोएडा डिपो (डीटीसी)', operator: 'DTC', zone: 'East',
    address: 'DTC Noida Depot, Noida, Uttar Pradesh', lat: 28.5766, lng: 77.3151,
    img: 'depot-green', gallery: ['depot-solar', 'depot-lawn', 'stop-shelter'], phones: [{ label: 'Depot line', number: '011-2510104', status: 'UNVERIFIED' }],
    note: 'The number printed on the DTC site looks incomplete. Use the DTC central helpline until it is confirmed.' },
  { id: 'noida-upsrtc', name: 'Noida Bus Depot (UPSRTC)', hi: 'नोएडा बस डिपो (यूपीएसआरटीसी)', operator: 'UPSRTC', zone: 'East',
    address: 'UPSRTC Noida bus station, Noida, Uttar Pradesh', lat: 28.5707, lng: 77.3260,
    img: 'station-blue', gallery: ['terminal', 'crowd-board', 'queue', 'upsrtc-yard', 'upsrtc-yard2'], phones: [
      { label: 'UPSRTC toll-free', number: '1800 180 2877', status: 'SCHEDULED' },
      { label: 'Noida regional manager', number: '8726005089', status: 'UNVERIFIED' }],
    note: 'Outstation services (Aligarh, Mathura, Agra). The manager number comes from a third-party directory.' },
]
export const CENTRAL = { name: 'DTC central helpline', number: '011-41400400', complaint: '1800118181' }

export const ROUTES: Route[] = [
  { id: '73', busKind: 'ac', operator: 'DTC', from: 'Tilak Nagar', to: 'Anand Vihar ISBT', first: '05:07', last: '20:37', headway: 'about every 10 min',
    timesStatus: 'SCHEDULED', depotId: 'naraina', img: 'depot-red', depotLink: 'serves-stop', stopsStatus: 'UNVERIFIED',
    stops: ['Tilak Nagar', 'Naraina Depot', 'Dhaula Kuan', 'Moti Bagh', 'Lodhi Road', 'ITO', 'Anand Vihar ISBT'] },
  { id: '753', busKind: 'ev', operator: 'DTC', from: 'Mori Gate', to: 'Uttam Nagar', first: '06:10', timesStatus: 'SCHEDULED',
    depotId: 'naraina', img: 'terminal', depotLink: 'serves-stop', stopsStatus: 'UNVERIFIED',
    stops: ['Mori Gate', 'Kashmere Gate ISBT', 'Naraina Depot', 'Uttam Nagar'] },
  { id: '319', operator: 'DTC', from: 'Shahdara Terminal', to: 'Noida Sector 43', first: '05:00', last: '22:00', timesStatus: 'SCHEDULED',
    depotId: 'noida-dtc', img: 'stop-yellow', depotLink: 'unknown', stopsStatus: 'UNVERIFIED',
    stops: ['Shahdara Terminal', 'Anand Vihar', 'Noida Sector 15', 'Noida Sector 43'],
    note: 'Ends in Noida. Which depot runs it is not confirmed.' },
  { id: '433', busKind: 'nonac', operator: 'DTC', from: 'Kalkaji Depot', to: 'Route end not loaded', timesStatus: 'UNAVAILABLE',
    depotId: 'kalkaji', img: 'depot-orange', depotLink: 'serves-stop', stopsStatus: 'UNAVAILABLE', stops: ['Kalkaji Depot'] },
  { id: '47B', operator: 'DTC', from: 'Kalkaji Depot', to: 'Route end not loaded', timesStatus: 'UNAVAILABLE',
    depotId: 'kalkaji', img: 'depot-teal', depotLink: 'serves-stop', stopsStatus: 'UNAVAILABLE', stops: ['Kalkaji Depot'] },
  { id: '411STL', operator: 'DTC', from: 'Kalkaji Depot', to: 'Route end not loaded', timesStatus: 'UNAVAILABLE',
    depotId: 'kalkaji', img: 'depot-mixed', depotLink: 'serves-stop', stopsStatus: 'UNAVAILABLE', stops: ['Kalkaji Depot'] },
  { id: 'Noida–Aligarh', operator: 'UPSRTC', from: 'Noida', to: 'Aligarh', first: '00:01–09:20', last: '15:01–23:41', timesStatus: 'UNVERIFIED',
    depotId: 'noida-upsrtc', img: 'station-blue', depotLink: 'confirmed', stopsStatus: 'UNVERIFIED',
    stops: ['Noida Bus Station', 'Sector 62 Underpass', 'Sector 37 Botanical Garden', 'Chilla border', 'Aligarh'],
    note: 'Booking sites disagree on first bus, last bus and buses per day. See the source comparison.' },
]
export const ALIGARH_SOURCES = [
  { src: 'Via', first: '00:31', last: '15:01', fare: '—', buses: '10 listed' },
  { src: 'ixigo', first: '09:20', last: '19:29', fare: 'from ₹211', buses: '8+' },
  { src: 'Goibibo', first: '00:01', last: '—', fare: '—', buses: '474' },
  { src: 'Paytm', first: '00:55', last: '23:41', fare: '—', buses: '284' },
]
export interface StopRef { id: string; name: string; hi?: string; img: string; lat?: number; lng?: number }
// Sample stop coordinates are approximate (used only for the offline demo); the API supplies surveyed ones.
export const STOPS: StopRef[] = [
  { id: 'naraina-depot', lat: 28.6492, lng: 77.1513, img: 'depot-shed', name: 'Naraina Depot', hi: 'नारायणा डिपो' },
  { id: 'kalkaji-depot', lat: 28.5388, lng: 77.2679, img: 'depot-mixed', name: 'Kalkaji Depot', hi: 'कालकाजी डिपो' },
  { id: 'anand-vihar', lat: 28.6469, lng: 77.3158, name: 'Anand Vihar ISBT', img: 'terminal', hi: 'आनंद विहार आईएसबीटी' },
  { id: 'kashmere-gate', lat: 28.6675, lng: 77.2282, name: 'Kashmere Gate ISBT', img: 'crowd-board', hi: 'कश्मीरी गेट आईएसबीटी' },
  { id: 'dhaula-kuan', lat: 28.5912, lng: 77.1618, img: 'stop-yellow', name: 'Dhaula Kuan' },
  { id: 'noida-bus-station', lat: 28.5707, lng: 77.326, name: 'Noida Bus Station', img: 'queue', hi: 'नोएडा बस स्टेशन' },
  { id: 'noida-43', lat: 28.57, lng: 77.36, img: 'stop-blue', name: 'Noida Sector 43' },
]
export const stopImg = (n: string) => STOPS.find(x => x.name === n)?.img ?? 'stop-shelter'
/** Each app (web, mobile) plugs in how it stores things, finds images and picks the API address. */
export interface Platform { img(name: string): string; storage: { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void> }; apiBase(): string }
let platform: Platform = { img: n => `/img/${n}.jpg`, storage: { get: async () => null, set: async () => {} }, apiBase: () => 'off' }
export const configurePlatform = (p: Platform) => { platform = p }
export const img = (n: string) => platform.img(n)
export const stopRoutes = (name: string) => ROUTES.filter(r => r.stops.some(s => s.toLowerCase() === name.toLowerCase()))
export const depotById = (id?: string) => DEPOTS.find(d => d.id === id)
export const routeById = (id: string) => ROUTES.find(r => r.id === id)
export const ALERTS: string[] = []

// Levenshtein for fuzzy match
export function lev(a: string, b: string) {
  const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[m][n]
}
export type Hit = { kind: 'route' | 'stop' | 'depot' | 'place'; id: string; title: string; sub: string; score: number }
export function search(q: string): Hit[] {
  const s = q.trim().toLowerCase(); if (!s) return []
  const score = (t: string) => { t = t.toLowerCase(); if (t === s) return 0; if (t.startsWith(s)) return 1; if (t.includes(s)) return 2
    const w = t.split(/\s+/).map(x => lev(x, s)); const best = Math.min(...w, lev(t, s)); return best <= Math.max(1, Math.floor(s.length / 3)) ? 3 + best : 99 }
  const out: Hit[] = []
  ROUTES.forEach(r => { const sc = Math.min(score(r.id), score(r.from + ' ' + r.to), ...r.stops.map(score)); if (sc < 99) out.push({ kind: 'route', id: r.id, title: r.id, sub: `${r.from} → ${r.to}`, score: sc }) })
  STOPS.forEach(x => { const sc = score(x.name); if (sc < 99) out.push({ kind: 'stop', id: x.name, title: x.name, sub: `${stopRoutes(x.name).length} ${stopRoutes(x.name).length === 1 ? 'route passes' : 'routes pass'}`, score: sc }) })
  DEPOTS.forEach(d => { const sc = Math.min(score(d.name), score(d.zone), score(d.operator)); if (sc < 99) out.push({ kind: 'depot', id: d.id, title: d.name, sub: `${d.operator} · ${d.zone}`, score: sc }) })
  if (score('aligarh') < 3 || score('agra') < 3 || score('mathura') < 3) { const city = ['Aligarh','Mathura','Agra'].find(c => score(c) < 3)!
    if (city === 'Aligarh') out.push({ kind: 'place', id: 'noida-upsrtc', title: 'Buses to Aligarh', sub: 'From Noida Bus Depot (UPSRTC)', score: 0 }) }
  return out.sort((a, b) => a.score - b.score)
}

/* ---------- Remote data (API) with bundled sample fallback ---------- */
// Photos and Hindi names are presentation assets that live in the app, keyed by id/name. Captured from the bundled sample.
const DEPOT_ART = Object.fromEntries(DEPOTS.map(d => [d.id, { img: d.img, gallery: d.gallery }]))
const ROUTE_ART = Object.fromEntries(ROUTES.map(r => [r.id, r.img]))
const STOP_ART = Object.fromEntries(STOPS.map(s => [s.name, { img: s.img, hi: s.hi }]))
export const DATA = { mode: 'sample' as 'sample' | 'api' | 'cache', sourceName: 'Bundled sample data', verified: false, apiBase: '', cachedAt: '' }

export const apiBase = (): string => platform.apiBase()
const CACHE_KEY = 'ys.cache.v1'
function apply(b: any, mode: 'api' | 'cache', base: string, cachedAt = '') {
  if (!Array.isArray(b?.depots) || !Array.isArray(b?.routes) || !b.depots.length) throw new Error('empty or unexpected response')
  const depots: Depot[] = b.depots.map((d: any) => ({ ...d, img: DEPOT_ART[d.id]?.img ?? 'depot-shed', gallery: DEPOT_ART[d.id]?.gallery ?? ['depot-lawn', 'depot-teal', 'crowd'] }))
  const routes: Route[] = b.routes.map((r: any) => ({ ...r, img: ROUTE_ART[r.id] ?? DEPOT_ART[r.depotId]?.img ?? 'stop-shelter' }))
  const count = (n: string) => routes.filter(r => r.stops.some(s => s.toLowerCase() === n.toLowerCase())).length
  const stops = (b.stops as { id: string; name: string; lat?: number; lon?: number }[]).map(s => ({ id: s.id, name: s.name, lat: s.lat ?? undefined, lng: s.lon ?? undefined, hi: STOP_ART[s.name]?.hi, img: STOP_ART[s.name]?.img ?? 'stop-shelter' })).sort((a, c) => count(c.name) - count(a.name) || a.name.localeCompare(c.name))
  DEPOTS.splice(0, DEPOTS.length, ...depots); ROUTES.splice(0, ROUTES.length, ...routes); STOPS.splice(0, STOPS.length, ...stops)
  Object.assign(DATA, { mode, sourceName: b.source?.name ?? 'API', verified: !!b.source?.verified, apiBase: base, cachedAt })
}
/** Try the API. On failure use the last good copy saved on this phone, then the bundled sample, so the app always opens. */
export async function loadRemote(timeoutMs = 2500): Promise<void> {
  const base = apiBase(); if (!base || base === 'off') return
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/bootstrap`, { signal: ctl.signal }); if (!res.ok) throw new Error(String(res.status))
    const b = await res.json(); apply(b, 'api', base)
    try { await platform.storage.set(CACHE_KEY, JSON.stringify({ at: new Date().toISOString(), base, body: b })) } catch { /* storage full or blocked */ }
  } catch {
    try { const c = JSON.parse((await platform.storage.get(CACHE_KEY)) ?? 'null'); if (c?.body) apply(c.body, 'cache', c.base ?? base, c.at) } catch { /* no usable cache: keep sample */ }
  } finally { clearTimeout(t) }
}

/** Live buses for one route, from the API's server-side live-feed proxy. Resolves to null when not connected; never throws. */
export interface Live { status: 'LIVE' | 'UNAVAILABLE'; count: number; feedAgeS: number | null; reason?: string }
export async function liveFor(route: string): Promise<Live | null> {
  const base = DATA.mode === 'api' ? DATA.apiBase : ''; if (!base) return null
  try {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000)
    const r = await fetch(`${base}/realtime/vehicles?route=${encodeURIComponent(route)}`, { signal: c.signal }); clearTimeout(t)
    if (!r.ok) return null; const j = await r.json()
    return { status: j.status === 'LIVE' ? 'LIVE' : 'UNAVAILABLE', count: j.shown ?? 0, feedAgeS: j.feedAgeS ?? null, reason: j.reason }
  } catch { return null }
}

/** Intercity departures (UPSRTC, unofficial). null = API not connected or unreachable. */
export interface OutDep { time: string; departS: number; nextDay: boolean; route: string; routeName: string; headsign: string | null; boardAt: string; arriveStop: string; arriveTime: string | null; arriveNextDay: boolean; durationMin: number | null; suspect: boolean }
export interface OutResult { from: string; to: string; date: string; disclaimer: string; departures: OutDep[] }
export async function outstationFor(from: string, to: string): Promise<OutResult | null> {
  const base = DATA.mode === 'api' ? DATA.apiBase : ''; if (!base) return null
  try {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000)
    const r = await fetch(`${base}/outstation/departures?from=${from}&to=${to}`, { signal: c.signal }); clearTimeout(t)
    return r.ok ? await r.json() : null
  } catch { return null }
}

/* ---------- Location helpers ---------- */
export interface Place { name: string; lat: number; lng: number; gps?: boolean }
export const DEFAULT_PLACE: Place = { name: 'Delhi NCR', lat: 28.6139, lng: 77.2090 }
export const AREAS: Place[] = [DEFAULT_PLACE, { name: 'Noida', lat: 28.5708, lng: 77.3260 }, { name: 'South Delhi', lat: 28.5388, lng: 77.2679 }, { name: 'West Delhi', lat: 28.6492, lng: 77.1513 }, { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538 }, { name: 'Gurugram', lat: 28.4595, lng: 77.0266 }]
export const distKm = (aLat: number, aLng: number, bLat: number, bLng: number) => { const r = (x: number) => x * Math.PI / 180; const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)) }
export const fmtKm = (k: number) => (k < 1 ? `${Math.round(k * 1000 / 10) * 10} m` : `${k.toFixed(1)} km`)
export const depotsNear = (p: Place) => DEPOTS.map(d => ({ d, km: distKm(p.lat, p.lng, d.lat, d.lng) })).sort((a, b) => a.km - b.km)
export interface NearStop { name: string; km: number; routes: number }
/** Stops within maxKm, nearest first. Uses the API when connected (all surveyed stops), else the bundled sample coordinates. */
export async function nearbyStops(p: Place, maxKm = 30): Promise<NearStop[]> {
  const count = (n: string) => stopRoutes(n).length
  if (DATA.mode === 'api') {
    try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000)
      const r = await fetch(`${DATA.apiBase}/stops/nearby?lat=${p.lat}&lon=${p.lng}&radius=${Math.round(maxKm * 1000)}&limit=60`, { signal: c.signal }); clearTimeout(t)
      if (r.ok) { const rows: { name: string; meters: number }[] = await r.json(); const seen = new Set<string>()
        return rows.filter(x => !seen.has(x.name) && !!seen.add(x.name)).map(x => ({ name: x.name, km: x.meters / 1000, routes: count(x.name) })) } } catch { /* fall through to the sample */ }
  }
  return STOPS.filter(s => s.lat != null && s.lng != null).map(s => ({ name: s.name, km: distKm(p.lat, p.lng, s.lat!, s.lng!), routes: count(s.name) })).filter(x => x.km <= maxKm).sort((a, b) => a.km - b.km)
}
/** Curated and depot-linked routes first, then the longest. */
export const popularRoutes = (n = 10): Route[] => {
  const rank = (r: Route) => (r.depotLink === 'confirmed' ? 0 : r.depotLink === 'serves-stop' ? 1 : 2)
  return ROUTES.map((r, i) => ({ r, i })).filter(x => x.r.from && x.r.stops.length > 1).sort((a, b) => rank(a.r) - rank(b.r) || b.r.stops.length - a.r.stops.length || a.i - b.i).slice(0, n).map(x => x.r)
}
