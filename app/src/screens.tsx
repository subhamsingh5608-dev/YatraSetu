import { useEffect, useMemo, useState } from 'react'
import { Bell, Bus as BusIcon, Building2, Camera, ChevronRight, Compass, Info, Radio, Languages, Contrast, Image as ImageIcon, MapPin, Navigation, Phone, Route as RouteIcon, Search as SearchIcon, SlidersHorizontal, Sparkles, X, Signpost, ArrowLeft, Map as MapIcon, Flag, Clock, Accessibility } from 'lucide-react'
import { useNav } from './nav'
import { useStore, useT, tr, nm, nm2 } from './store'
import { DATA, ALERTS, ALIGARH_SOURCES, CENTRAL, DEPOTS, ROUTES, STOPS, depotById, routeById, search, stopRoutes, stopImg, liveFor, outstationFor, type OutResult, type OutDep, type Live, type Depot } from './data'
import { AppBar, Board, Call, Chip, RouteRow, SaveBtn, Sheet, bg, linkLabel } from './ui'

const Illustrative = () => <span className="tag g" style={{ minHeight: 24, fontSize: '0.6875rem' }}>{tr('Illustrative photo')}</span>

/* 1 Onboarding */
export function Onboarding() {
  const { lang, setLang, setOnboarded, setGps } = useStore()
  const ask = () => { if (!navigator.geolocation) { setGps('denied'); setOnboarded(true); return }
    navigator.geolocation.getCurrentPosition(() => { setGps('granted'); setOnboarded(true) }, () => { setGps('denied'); setOnboarded(true) }, { timeout: 4000 }) }
  return <div style={{ position: 'absolute', inset: 0, ...bg('crowd'), backgroundSize: 'cover', backgroundPosition: 'center' }}>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,0) 40%)' }} />
    <div style={{ position: 'absolute', top: 56, left: 24, color: '#fff' }}><div className="row"><BusIcon size={22} /><b style={{ fontSize: '1.125rem' }}>YatraSetu</b></div><div style={{ opacity: .85, marginTop: 2 }}>यात्रा सेतु</div></div>
    <div className="sheet" style={{ position: 'absolute', bottom: 0, animation: 'none', paddingTop: 22, paddingBottom: 24 }}>
      <h1>{tr('Your bus, without the guesswork.')}</h1>
      <p className="muted" style={{ fontSize: '0.9375rem', margin: '8px 0 16px' }}>{tr('Depots, routes and timings across Delhi NCR. Every time says whether it is live, scheduled or unconfirmed.')}</p>
      <div className="row" style={{ marginBottom: 14 }}><Languages size={18} /><button className="pill sp" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>{tr('English')}</button><button className="pill sp" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')}>हिन्दी</button></div>
      <button className="btn block" onClick={ask}><Navigation size={18} />{tr('Allow location')}</button>
      <button className="btn alt block" style={{ marginTop: 10 }} onClick={() => { setGps('denied'); setOnboarded(true) }}>{tr('Skip for now')}</button>
      <div className="muted" style={{ textAlign: 'center', marginTop: 10 }}>{tr('Location only finds your nearest depot. The app works without it.')}</div>
    </div></div>
}

/* shared depot image card */
function DepotCard({ d, w }: { d: Depot; w?: number }) {
  const { push } = useNav(); const n = ROUTES.filter(r => r.depotId === d.id).length
  return <button className="imgcard" style={{ ...bg(d.img), height: 330, width: w ?? '100%' }} onClick={() => push({ name: 'depot', params: { id: d.id } })} >
    <div className="top"><span className="tag g">{tr(d.zone)}</span><span className="wpill">{d.operator}</span></div>
    <div className="glass"><h2 style={{ fontSize: '1.3125rem' }}>{nm(d)}</h2><div style={{ opacity: .9, fontSize: '0.8438rem', margin: '4px 0 10px' }}>{nm2(d)}</div>
      <div className="row" style={{ flexWrap: 'wrap' }}><span className="tag g"><Phone size={13} />{d.phones[0].number}</span><span className="tag g"><BusIcon size={13} />{n} {tr(n === 1 ? 'route' : 'routes')}</span></div></div></button>
}

/* 2 Home */
function nearest(lat: number, lng: number) { return [...DEPOTS].sort((a, b) => (a.lat - lat) ** 2 + (a.lng - lng) ** 2 - ((b.lat - lat) ** 2 + (b.lng - lng) ** 2)) }
export function Home() {
  const { push, goto, openSheet } = useNav(); const t = useT(); const { gps, setGps, locality, setLocality, saved, setSeg, lang, setLang } = useStore()
  const [order, setOrder] = useState<string[] | null>(null); const [state, setState] = useState<'idle' | 'probing' | 'timeout'>('idle')
  const probe = () => { setState('probing'); if (!navigator.geolocation) return setState('timeout'); navigator.geolocation.getCurrentPosition(p => { setOrder(nearest(p.coords.latitude, p.coords.longitude).map(d => d.id)); setGps('granted'); setState('idle') }, () => setState('timeout'), { timeout: 4000 }) }
  useEffect(() => { if (gps === 'granted') probe() /* eslint-disable-next-line */ }, [])
  const ids = locality ? [locality, ...DEPOTS.map(d => d.id).filter(i => i !== locality)] : order ?? DEPOTS.map(d => d.id)
  const list = ids.map(i => depotById(i)!); const pinned = saved.filter(s => s.kind === 'route').slice(0, 2)
  const cats = [['Buses', BusIcon, 'buses', '#E7F0FD', '#1D6BE0'], ['Routes', RouteIcon, 'routes', '#FDEBD8', '#E8780C'], ['Stops', Signpost, 'stops', '#E4F5EA', '#1F9D55']] as const
  return <div className="screen"><div className="pad stack" style={{ paddingTop: 16 }}>
    <div className="row"><div style={{ width: 40, height: 40, borderRadius: 14, background: 'var(--ink)', color: '#fff', display: 'grid', placeItems: 'center' }}><BusIcon size={20} /></div><b style={{ fontSize: '1.125rem' }}>YatraSetu</b><span className="sp" />
      <button className="tag" aria-label={`${lang === 'en' ? 'EN' : 'हिं'}, ${tr('Switch language')}`} onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}><Languages size={14} />{lang === 'en' ? 'EN' : 'हिं'}</button></div>
    <div><h1>{t('hello')}</h1><p className="muted" style={{ margin: '6px 0 0', fontSize: '0.9375rem' }}>{t('plan')}</p></div>
    <button className="search" onClick={() => push({ name: 'search' })}><SearchIcon size={20} /><span>{t('search')}</span></button>
    <div className="row" style={{ justifyContent: 'space-around' }}>{cats.map(([l, I, s, bgc, c]) => <button key={l} className="cat" onClick={() => { setSeg(s); goto('explore', []) }}><span className="b" style={{ background: bgc, color: c }}><I size={26} /></span>{tr(l)}</button>)}
      <button className="cat" onClick={() => goto('depots', [])}><span className="b" style={{ background: '#EEE8FB', color: '#6B43D6' }}><Building2 size={26} /></span>{tr('Depots')}</button></div>
    {DATA.mode === 'cache' && <div className="ribbon"><Info size={18} style={{ flex: 'none', marginTop: 2 }} /><span><b>{tr('Offline.')}</b> Showing the copy saved on {new Date(DATA.cachedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}. Times may have changed.</span></div>}
    {ALERTS.length === 0 && <div className="ribbon"><Bell size={18} style={{ flex: 'none', marginTop: 2 }} /><span><b>{tr('No alerts feed yet.')}</b> {tr('A quiet screen does not mean a quiet network.')}</span></div>}
    <button className="imgcard" style={{ ...bg('station-blue'), height: 190 }} onClick={() => push(DATA.mode === 'api' ? { name: 'aligarh' } : { name: 'search', params: { q: 'Aligarh' } })}>
      <div className="top"><span className="wpill"><Sparkles size={14} />{tr('Popular trip')}</span></div>
      <div className="bot"><h2 style={{ color: '#fff' }}>{tr('Earliest bus to Aligarh')}</h2><div style={{ opacity: .9 }}>{tr('From Noida · see every departure')}</div></div></button>
    <div className="sec"><h2 className="h3">{tr(locality ? 'Depots near you' : gps === 'granted' ? 'Nearest depots' : 'Depots')}</h2>
      <button className="tag" onClick={() => openSheet(<Locality onPick={setLocality} />)}><MapPin size={14} />{tr('Pick locality')}</button></div>
    {state === 'timeout' && <div className="soft muted">{tr('Location timed out.')} <button style={{ fontWeight: 700, color: 'var(--blue)' }} onClick={probe}>{tr('Retry GPS')}</button> {tr('or pick a locality.')}</div>}
    {state === 'probing' ? <div className="skel" /> : <div className="hscroll">{list.map(d => <DepotCard key={d.id} d={d} w={290} />)}</div>}
    <div className="sec"><h2 className="h3">{tr('Pinned commute')}</h2></div>
    {pinned.length ? pinned.map(p => { const r = routeById(p.id); return r && <RouteRow key={r.id} r={r} /> }) : <button className="soft" style={{ width: '100%', textAlign: 'left' }} onClick={() => { setSeg('routes'); goto('explore', []) }}><b>{t('nodata')}</b><div className="muted">{tr('Tap the heart on any route to pin it here.')}</div></button>}
    <div className="sec"><h2 className="h3">{tr('Popular stops')}</h2></div>
    <div className="hscroll">{STOPS.slice(0, 5).map(s => <button key={s.id} className="imgcard" style={{ ...bg(s.img), width: 160, height: 190 }} onClick={() => push({ name: 'stop', params: { name: s.name } })}><div /><div className="bot" style={{ padding: 12 }}><b>{s.name}</b><div style={{ fontSize: '0.75rem', opacity: .9 }}>{stopRoutes(s.name).length} routes</div></div></button>)}</div>
  </div></div>
}
function Locality({ onPick }: { onPick: (l: string | null) => void }) {
  const { closeSheet } = useNav()
  return <Sheet title={tr('Where are you?')}><div className="stack">{DEPOTS.map(d => <button key={d.id} className="card" style={{ padding: 10 }} onClick={() => { onPick(d.id); closeSheet() }}><div className="row" style={{ gap: 12 }}><div className="thumb" style={{ ...bg(d.img), width: 56, height: 56 }} /><div><b>{tr('Near')} {nm(d)}</b><div className="muted">{tr(d.zone)} · {d.operator}</div></div></div></button>)}
    <button className="btn alt block" onClick={() => { onPick(null); closeSheet() }}>{tr('Clear')}</button></div></Sheet>
}

/* 3 Search */
export function Search({ q0 }: { q0?: string }) {
  const { push, pop } = useNav(); const { recents, addRecent } = useStore(); const t = useT()
  const [q, setQ] = useState(q0 ?? ''); const [tab, setTab] = useState('all'); const [busy, setBusy] = useState(false)
  useEffect(() => { setBusy(true); const x = setTimeout(() => setBusy(false), 120); return () => clearTimeout(x) }, [q])
  const hits = useMemo(() => search(q), [q]); const shown = hits.filter(h => tab === 'all' || h.kind === tab)
  const open = (h: typeof hits[number]) => { addRecent(q); push(h.kind === 'route' ? { name: 'route', params: { id: h.id } } : h.kind === 'stop' ? { name: 'stop', params: { name: h.id } } : { name: 'depot', params: { id: h.id } }) }
  const pic = (h: typeof hits[number]) => h.kind === 'route' ? routeById(h.id)!.img : h.kind === 'stop' ? stopImg(h.id) : depotById(h.id)!.img
  return <div className="screen">
    <header className="appbar" style={{ gridTemplateColumns: '44px 1fr' }}><button className="iconbtn" aria-label={tr('Back')} onClick={pop}><ArrowLeft size={20} /></button>
      <label className="search"><SearchIcon size={20} /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} aria-label={tr('Search')} />{q && <button aria-label={tr('Clear')} onClick={() => setQ('')}><X size={18} /></button>}</label></header>
    <div className="pad stack">
      {!q && <><div className="label">{tr('Recent')}</div>{recents.length ? <div className="pills">{recents.map(r => <button key={r} className="tag" onClick={() => setQ(r)}>{r}</button>)}</div> : <div className="muted">{tr('Nothing yet')}</div>}
        <div className="label">{tr('Popular')}</div><div className="pills">{['73', '753', '319', 'Aligarh', 'Kalkaji'].map(r => <button key={r} className="tag" onClick={() => setQ(r)}>{r}</button>)}</div></>}
      {q && <><div className="pills">{[['all', 'All'], ['route', 'Routes'], ['stop', 'Stops'], ['depot', 'Depots']].map(([k, l]) => <button key={k} className="pill" aria-pressed={tab === k} onClick={() => setTab(k)}>{tr(l)}</button>)}</div>
        {busy ? <><div className="skel" /><div className="skel" /></> : shown.length ? shown.map(h => h.kind === 'place' ?
          <button key={h.title} className="imgcard" style={{ ...bg('station-blue'), height: 150 }} onClick={() => push(DATA.mode === 'api' && h.id === 'noida-upsrtc' ? { name: 'aligarh' } : { name: 'depot', params: { id: h.id } })}><div className="top"><span className="wpill">{tr('Destination')}</span></div><div className="bot"><h2 className="h3" style={{ color: '#fff' }}>{tr(h.title)}</h2><div style={{ opacity: .9 }}>{tr(h.sub)}</div></div></button> :
          <button key={h.kind + h.id} className="card" style={{ padding: 12 }} onClick={() => open(h)}><div className="row" style={{ gap: 12 }}><div className="thumb" style={{ ...bg(pic(h)), width: 60, height: 60 }} />
            <div style={{ flex: 1 }}><div className="row">{h.kind === 'route' ? <Board id={h.title} /> : <b>{h.title}</b>}<span className="tag" style={{ minHeight: 22, fontSize: '0.6875rem' }}>{tr(h.kind)}</span></div><div className="muted" style={{ marginTop: 4 }}>{h.sub}</div></div><ChevronRight size={18} color="var(--ink-2)" /></div></button>) :
          <div className="soft"><b>No matches for “{q}”</b><p className="muted">{tr('Check the spelling, or try a stop, a depot or a route number.')}</p><button className="btn sm" onClick={() => setQ('')}>{tr('Clear search')}</button></div>}</>}
    </div></div>
}

/* 4 Explore */
export function Explore() {
  const { push, openSheet } = useNav(); const { seg, setSeg } = useStore(); const [ops, setOps] = useState<string[]>([])
  const list = ROUTES.filter(r => !ops.length || ops.includes(r.operator))
  return <div className="screen"><div className="pad stack" style={{ paddingTop: 16 }}>
    <div className="row"><h1>{tr('Explore')}</h1><span className="sp" /><button className="iconbtn" aria-label={tr('Filter')} onClick={() => openSheet(<Filter ops={ops} set={setOps} />)}><SlidersHorizontal size={20} /></button></div>
    <div className="pills">{(['routes', 'buses', 'stops'] as const).map(s => <button key={s} className="pill" aria-pressed={seg === s} onClick={() => setSeg(s)}>{tr(s[0].toUpperCase() + s.slice(1))}</button>)}</div>
    {ops.length > 0 && <div className="muted">Filtering: {ops.join(', ')}</div>}
    {seg === 'routes' && list.map(r => <RouteRow key={r.id} r={r} />)}
    {seg === 'buses' && list.map(r => <button key={r.id} className="imgcard" style={{ ...bg(r.img), height: 170 }} onClick={() => push({ name: 'bus', params: { id: r.id } })}><div className="top"><span className="wpill">{r.operator}</span><Chip s="UNAVAILABLE">{tr('Plate')}</Chip></div><div className="bot"><Board id={r.id} w /><div style={{ marginTop: 6, fontWeight: 600 }}>{r.from} → {r.to}</div></div></button>)}
    {seg === 'stops' && STOPS.map(s => <button key={s.id} className="imgcard" style={{ ...bg(s.img), height: 150 }} onClick={() => push({ name: 'stop', params: { name: s.name } })}><div className="top"><span className="wpill"><Signpost size={14} />{stopRoutes(s.name).length} routes</span></div><div className="bot"><h2 className="h3" style={{ color: '#fff' }}>{s.name}</h2>{s.hi && <div style={{ opacity: .9 }}>{s.hi}</div>}</div></button>)}
  </div></div>
}
function Filter({ ops, set }: { ops: string[]; set: (o: string[]) => void }) {
  const { closeSheet } = useNav()
  return <Sheet title={tr('Filter by operator')}><div className="pills">{['DTC', 'UPSRTC', 'DIMTS'].map(o => <button key={o} className="pill" aria-pressed={ops.includes(o)} onClick={() => set(ops.includes(o) ? ops.filter(x => x !== o) : [...ops, o])}>{o}</button>)}</div>
    <p className="muted">{tr('Bus-type filters (AC, low-floor, electric) arrive once the fleet feed is connected.')}</p><button className="btn block" onClick={closeSheet}>{tr('Show results')}</button></Sheet>
}

/* 5 Bus detail */
export function Bus({ id }: { id: string }) {
  const { push } = useNav(); const r = routeById(id)!; const d = depotById(r.depotId)
  return <div className="screen"><AppBar title={`Bus ${r.id}`} /><div className="pad stack">
    <div className="imgcard" style={{ ...bg(r.img), height: 230 }}><div className="top"><span className="wpill">{r.operator}</span><Illustrative /></div><div className="bot"><Board id={r.id} big w /></div></div>
    <div className="card"><table><tbody><tr><th>{tr('Plate number')}</th><td><Chip s="UNAVAILABLE">{tr('Needs vehicle feed')}</Chip></td></tr><tr><th>{tr('Live position')}</th><td><Chip s="UNAVAILABLE" /></td></tr><tr><th>{tr('Timetable')}</th><td><Chip s={r.timesStatus} /></td></tr></tbody></table></div>
    <button className="card" onClick={() => push({ name: 'route', params: { id: r.id } })}><div className="info"><div className="b"><RouteIcon size={20} /></div><div className="sp"><div className="label">{tr('Route')}</div><b>{r.from} → {r.to}</b></div><ChevronRight size={18} /></div></button>
    {d && <button className="card" onClick={() => push({ name: 'depot', params: { id: d.id } })}><div className="info"><div className="b"><Building2 size={20} /></div><div className="sp"><div className="label">{tr('Home depot')}</div><b>{d.name}</b><div className="muted">{linkLabel(r)}</div></div><ChevronRight size={18} /></div></button>}
  </div></div>
}

/* 6 Route / 7 Map */
const istNow = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); const g = (t: string) => +(p.find(x => x.type === t)?.value ?? 0); return (g('hour') % 24) * 3600 + g('minute') * 60 }
export function Aligarh() {
  const { push } = useNav(); useT(); const d = depotById('noida-upsrtc')
  const [res, setRes] = useState<OutResult | null | undefined>(undefined); const [fromNow, setFromNow] = useState(true)
  useEffect(() => { let on = true; outstationFor('noida', 'aligarh').then(r => on && setRes(r)); return () => { on = false } }, [])
  const now = istNow()
  const all = res?.departures ?? []
  const list = (fromNow ? all.filter(x => x.departS >= now) : all)
  const first = list.find(x => !x.suspect) ?? list[0]
  const row = (x: OutDep, i: number) => <div key={i} className="card" style={{ padding: 14 }}><div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
    <div style={{ minWidth: 64 }}><div style={{ fontWeight: 700, fontSize: '1.25rem' }}>{x.time}</div>{x.nextDay && <div className="muted" style={{ fontSize: '0.75rem' }}>{tr('after midnight')}</div>}</div>
    <div className="sp"><div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><Board id={x.route} />{x.suspect && <span className="chip UNVERIFIED">{tr('Check this time')}</span>}</div>
      <div style={{ marginTop: 6, fontWeight: 600 }}>{x.boardAt.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())} → {x.arriveStop.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())}</div>
      <div className="muted">{tr('Bus goes on to')} {(x.headsign ?? x.routeName).toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())}{x.arriveTime && ` · ${tr('arrives about')} ${x.arriveTime}${x.arriveNextDay ? ' (+1)' : ''}`}{x.durationMin != null && !x.suspect && ` · ${Math.floor(x.durationMin / 60)}h ${x.durationMin % 60}m`}</div></div></div></div>
  return <div className="screen"><AppBar title={tr('Noida → Aligarh')} /><div className="pad stack">
    <div className="ribbon"><Info size={18} style={{ flex: 'none' }} /><span><b>{tr('Unofficial timetable.')}</b> {tr('Rebuilt by reclaim.city from UPSRTC route data. Confirm with the depot before you travel.')}</span></div>
    {res === undefined && <><div className="skel" /><div className="skel" /></>}
    {res === null && <div className="card" style={{ padding: 16 }}><b>{tr('Departures need the API.')}</b><div className="muted" style={{ marginTop: 6 }}>{tr('Connect the app to the server to see every Noida to Aligarh departure.')}</div></div>}
    {res && first && <button className="imgcard" style={{ ...bg('station-blue'), height: 170 }} onClick={() => {}} aria-label={`${tr('Earliest bus')} ${first.time}`}><div className="top"><span className="wpill"><Sparkles size={14} />{fromNow ? tr('Next bus') : tr('Earliest bus')}</span></div>
      <div className="bot"><h2 style={{ color: '#fff' }}>{first.time} · {tr('Bus')} {first.route}</h2><div style={{ opacity: .9 }}>{first.boardAt.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())}{first.durationMin != null && !first.suspect ? ` · ${Math.floor(first.durationMin / 60)}h ${first.durationMin % 60}m` : ''}</div></div></button>}
    {res && <><div className="row"><button className="pill sp" aria-pressed={fromNow} onClick={() => setFromNow(true)}>{tr('From now')}</button><button className="pill sp" aria-pressed={!fromNow} onClick={() => setFromNow(false)}>{tr('All day')}</button></div>
      <div className="sec"><h2 className="h3">{list.length} {tr('departures')}</h2><Chip s="UNVERIFIED" /></div>
      {list.length === 0 ? <div className="card" style={{ padding: 16 }}>{tr('No more departures listed for today.')}</div> : list.slice(0, 80).map(row)}
      {list.length > 80 && <div className="muted">{tr('Showing the first 80. Switch to the depot helpline for the rest.')}</div>}</>}
    {d && <button className="btn alt block" onClick={() => push({ name: 'depot', params: { id: d.id } })}><Building2 size={18} />{tr('Depot details and helpline')}</button>}
  </div></div>
}

export function RouteDetail({ id }: { id: string }) {
  const { push, pop } = useNav(); const r = routeById(id)!; const [dir, setDir] = useState(0); const d = depotById(r.depotId)
  const stops = dir ? [...r.stops].reverse() : r.stops
  const [live, setLive] = useState<Live | null>(null)
  useEffect(() => { let on = true; const go = () => liveFor(r.id).then(v => on && setLive(v)); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t) } }, [r.id])
  return <div className="screen"><div className="hero-img" style={{ ...bg(r.img), height: 250 }}>
    <div className="row" style={{ top: 16, left: 20, right: 20, justifyContent: 'space-between' }}><button className="iconbtn glass" aria-label={tr('Back')} onClick={pop}><ArrowLeft size={20} /></button><SaveBtn kind="route" id={r.id} glass /></div>
    <div style={{ left: 20, bottom: 18 }}><Board id={r.id} big w /></div><div style={{ right: 20, bottom: 18 }}><Illustrative /></div></div>
  <div className="pad stack">
    <div><h2>{dir ? `${r.to} → ${r.from}` : `${r.from} → ${r.to}`}</h2><div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}><Chip s={r.timesStatus} /><span className="tag">{r.operator}</span><span className="tag"><Clock size={13} />{r.first ? `${tr('First')} ${r.first}${r.last ? ` · ${tr('Last')} ${r.last}` : ''}` : tr('Timetable not loaded')}</span>{r.headway && <span className="tag">{r.headway}</span>}</div></div>
    {live && (live.status === 'LIVE'
      ? <div className="ribbon live" role="status"><Radio size={18} style={{ flex: 'none' }} /><span><b>{live.count === 0 ? tr('No buses on this route are reporting right now') : `${live.count} ${tr('buses reporting live now')}`}</b>{live.feedAgeS != null && ` · ${tr('updated')} ${live.feedAgeS}s ${tr('ago')}`}</span></div>
      : <div className="ribbon" role="status"><Info size={18} style={{ flex: 'none' }} />{tr('Live positions are not available right now. Showing the timetable only.')}</div>)}
    {r.note && <div className="ribbon"><Info size={18} style={{ flex: 'none' }} />{r.note}</div>}
    <div className="row"><button className="pill sp" aria-pressed={dir === 0} onClick={() => setDir(0)}>{tr('Outbound')}</button><button className="pill sp" aria-pressed={dir === 1} onClick={() => setDir(1)}>{tr('Return')}</button></div>
    <div className="sec"><h2 className="h3">{tr('Stops')}</h2><Chip s={r.stopsStatus}>{r.stopsStatus === 'UNVERIFIED' ? tr('Order unverified') : tr('Unavailable')}</Chip></div>
    <div className="timeline">{stops.map((s, i) => <button key={s + i} className={`tl${/depot/i.test(s) || /ISBT/.test(s) ? ' key' : ''}`} onClick={() => push({ name: 'stop', params: { name: s } })}><b>{s}</b><div className="muted">{i === 0 ? 'Start' : i === stops.length - 1 ? 'End' : ''}</div></button>)}</div>
    <button className="btn alt block" onClick={() => push({ name: 'routemap', params: { id: r.id } })}><MapIcon size={18} />{tr('Map view')}</button>
    {d && <button className="card" style={{ padding: 12 }} onClick={() => push({ name: 'depot', params: { id: d.id } })}><div className="row" style={{ gap: 12 }}><div className="thumb" style={bg(d.img)} /><div className="sp"><div className="label">{tr('Depot')}</div><b>{nm(d)}</b><div className="muted">{linkLabel(r)}</div></div><ChevronRight size={18} /></div></button>}
  </div></div>
}
export function RouteMap({ id }: { id: string }) {
  const { push } = useNav(); const r = routeById(id)!; const n = r.stops.length; const H = 90 + n * 70
  return <div className="screen"><AppBar title={`Route ${r.id} · map`} /><div className="pad stack">
    <div className="card"><svg viewBox={`0 0 340 ${H}`} width="100%" role="img" aria-label="Schematic route map"><path d={r.stops.map((_, i) => `${i ? 'L' : 'M'}${60 + (i % 2) * 120} ${40 + i * 70}`).join(' ')} fill="none" stroke="#0E0E10" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      {r.stops.map((s, i) => <g key={s + i} onClick={() => push({ name: 'stop', params: { name: s } })} style={{ cursor: 'pointer' }}><circle cx={60 + (i % 2) * 120} cy={40 + i * 70} r="11" fill={i === 0 || i === n - 1 ? '#E8780C' : '#fff'} stroke="#0E0E10" strokeWidth="3" /><text x={60 + (i % 2) * 120 + 18} y={40 + i * 70 + 5} fontSize="14" fontWeight="600" fill="#0E0E10" style={{ pointerEvents: 'none' }}>{s}</text></g>)}</svg></div>
    <div className="ribbon"><Info size={18} style={{ flex: 'none' }} /><span><b>{tr('Schematic, not to scale.')}</b> {tr('A real map and live bus positions need the map provider and the OTD real-time feed.')}</span></div></div></div>
}

/* 8 Stop */
export function StopDetail({ name }: { name: string }) {
  const { openSheet, pop } = useNav(); const rs = stopRoutes(name)
  return <div className="screen"><div className="hero-img" style={{ ...bg(stopImg(name)), height: 230 }}>
    <div className="row" style={{ top: 16, left: 20, right: 20, justifyContent: 'space-between' }}><button className="iconbtn glass" aria-label={tr('Back')} onClick={pop}><ArrowLeft size={20} /></button><SaveBtn kind="stop" id={name} glass /></div>
    <div style={{ left: 20, bottom: 18, color: '#fff', zIndex: 2 }}><div className="label" style={{ color: '#fff', opacity: .85 }}>{tr('Bus stop')}</div><h2 style={{ color: '#fff' }}>{name}</h2></div></div>
  <div className="pad stack">
    <div className="soft"><div className="row"><Clock size={18} /><b>{tr('Next buses')}</b><span className="sp" /><Chip s="UNAVAILABLE">{tr('No live feed')}</Chip></div>
      <p className="muted" style={{ margin: '8px 0 0' }}>{tr('A countdown appears only when a real-time feed is active. Until then, see each route’s scheduled first and last bus.')}</p></div>
    <div className="sec"><h2 className="h3">{tr('Routes passing')}</h2><span className="tag">{rs.length}</span></div>
    {rs.length ? rs.map(r => <RouteRow key={r.id} r={r} />) : <div className="soft muted">{tr('No routes loaded for this stop yet.')}</div>}
    <button className="btn alt block" onClick={() => openSheet(<Report what={`Stop: ${name}`} />)}><Camera size={18} />{tr('Add photo or report a problem')}</button>
  </div></div>
}

/* 9 Depots / 10 Depot */
export function Depots() {
  const [zone, setZone] = useState('All'); const [q, setQ] = useState('')
  const list = DEPOTS.filter(d => (zone === 'All' || d.zone === zone) && d.name.toLowerCase().includes(q.toLowerCase()))
  return <div className="screen"><div className="pad stack" style={{ paddingTop: 16 }}><h1>{tr('Depots')}</h1>
    <label className="search"><SearchIcon size={20} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search depots')} aria-label={tr('Search depots')} /></label>
    <div className="pills">{['All', 'South', 'West', 'East'].map(z => <button key={z} className="pill" aria-pressed={zone === z} onClick={() => setZone(z)}>{tr(z)}</button>)}</div>
    {list.map(d => <DepotCard key={d.id} d={d} />)}
    {!list.length && <div className="soft">{tr('No depots match.')}</div>}
    <div className="muted">{tr('Showing 4 depots so far. More are added as each depot’s details are confirmed.')}</div></div></div>
}
const Info2 = ({ I, label, children }: { I: typeof MapPin; label: string; children: React.ReactNode }) => <div className="info"><div className="b"><I size={19} /></div><div className="sp"><div className="label">{tr(label)}</div>{children}</div></div>
export function DepotDetail({ id }: { id: string }) {
  const { push, openSheet, pop } = useNav(); const d = depotById(id)!; const rs = ROUTES.filter(r => r.depotId === d.id)
  return <div className="screen"><div className="hero-img" style={bg(d.img)}>
    <div className="row" style={{ top: 16, left: 20, right: 20, justifyContent: 'space-between' }}><button className="iconbtn glass" aria-label={tr('Back')} onClick={pop}><ArrowLeft size={20} /></button><SaveBtn kind="depot" id={d.id} glass /></div>
    <div style={{ left: 20, bottom: 18, zIndex: 2 }}><Illustrative /></div><div style={{ right: 20, bottom: 18, zIndex: 2 }}><span className="wpill">{d.operator}</span></div></div>
  <div className="pad stack">
    <div><h1 style={{ fontSize: '1.6875rem' }}>{nm(d)}</h1><div className="muted" style={{ fontSize: '0.9375rem', marginTop: 4 }}>{nm2(d)}</div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}><span className="tag">{tr(d.zone)} {tr('zone')}</span><span className="tag"><BusIcon size={13} />{rs.length} {tr(rs.length === 1 ? 'route' : 'routes')}</span></div></div>
    <div className="hscroll" style={{ marginTop: 4 }}>{d.gallery.map(g => <div key={g} className="thumb" style={{ ...bg(g), width: 120, height: 92, borderRadius: 20 }} />)}</div>
    <Info2 I={MapPin} label="Address"><div>{d.address}</div><div className="muted">{d.lat.toFixed(4)}, {d.lng.toFixed(4)}</div></Info2>
    <div className="soft stack">
      <div className="row"><Phone size={18} /><b>{tr('Depot helpline')}</b></div>
      {d.phones.map(p => <div key={p.number}><div className="row" style={{ marginBottom: 8 }}><span className="muted sp">{tr(p.label)}</span><Chip s={p.status} /></div><Call n={p.number} label={`${p.status === 'UNVERIFIED' ? tr('Unconfirmed · ') : ''}${p.number}`} /></div>)}
      {d.note && <div className="ribbon"><Info size={18} style={{ flex: 'none' }} />{d.note}</div>}
      {d.operator === 'DTC' && <div className="muted">Can’t reach the depot? {CENTRAL.name}: {CENTRAL.number} · Complaints (toll-free): {CENTRAL.complaint}</div>}
      {d.operator === 'DTC' && <Call n={CENTRAL.number} label="Call DTC helpline" alt />}</div>
    <div className="sec"><h2 className="h3">{tr('Buses at this depot')}</h2><Chip s="UNVERIFIED">{d.id === 'noida-upsrtc' ? 'Sample' : 'Serves depot stop'}</Chip></div>
    <p className="muted" style={{ margin: 0 }}>{d.id === 'noida-upsrtc' ? 'Outstation services from this depot. Booking sites disagree on timings, so we show them side by side.' : 'These routes call at this depot’s stop. DTC has not published which routes each depot runs, so a confirmed list is pending.'}</p>
    {rs.length ? rs.map(r => <RouteRow key={r.id} r={r} />) : <div className="soft muted">{tr('No routes loaded yet.')}</div>}
    {d.id === 'noida-upsrtc' && <div className="card"><h2 className="h3">{tr('Buses to Aligarh: what sources say')}</h2><div style={{ overflowX: 'auto' }}><table><thead><tr><th>{tr('Source')}</th><th>{tr('First')}</th><th>{tr('Last')}</th><th>{tr('Buses')}</th></tr></thead><tbody>{ALIGARH_SOURCES.map(s => <tr key={s.src}><td>{s.src}</td><td>{s.first}</td><td>{s.last}</td><td>{s.buses}</td></tr>)}</tbody></table></div>
      <p className="muted" style={{ marginBottom: 0 }}>{tr('Snapshots of public listings, Aug–Nov 2026. Call the depot before you travel.')}</p></div>}
    <button className="btn alt block" onClick={() => openSheet(<Report what={`Depot: ${d.name}`} />)}><Camera size={18} />{tr('Add photo or report a problem')}</button>
    <button className="btn alt block" onClick={() => push({ name: 'about' })}><Info size={18} />{tr('How we label data')}</button>
  </div></div>
}

function Report({ what }: { what: string }) {
  const { closeSheet } = useNav(); const { showToast } = useStore(); const key = 'ys.draft.' + what
  const [txt, setTxt] = useState(() => { try { return sessionStorage.getItem(key) ?? '' } catch { return '' } }); const [kind, setKind] = useState('Photo'); const [sent, setSent] = useState(false)
  useEffect(() => { try { sessionStorage.setItem(key, txt) } catch { /* ignore */ } }, [txt, key])
  if (sent) return <Sheet title={tr('Submission received')}><p><b>{what}</b><br />{tr('Thanks. Your submission is now')} <b>{tr('pending review')}</b>. {tr('Nothing is published until a moderator approves it.')}</p><div className="soft muted">{tr('Received → Pending review → Approved / Rejected')}</div><button className="btn block" style={{ marginTop: 12 }} onClick={closeSheet}>{tr('Done')}</button></Sheet>
  return <Sheet title={what}><div className="stack"><div className="pills">{[['Photo', Camera], ['Wrong info', Flag], ['Missing stop', MapPin]].map(([k]) => <button key={k as string} className="pill" aria-pressed={kind === k} onClick={() => setKind(k as string)}>{tr(k as string)}</button>)}</div>
    {kind === 'Photo' && <div className="row"><button className="btn alt sp"><Camera size={18} />{tr('Camera')}</button><button className="btn alt sp"><ImageIcon size={18} />{tr('Gallery')}</button></div>}
    <textarea rows={4} value={txt} onChange={e => setTxt(e.target.value)} placeholder={tr('What should we know?')} aria-label={tr('Details')} />
    <div className="muted">{tr('Draft is kept for 15 minutes if you leave.')}</div>
    <button className="btn block" disabled={!txt.trim()} onClick={() => { setSent(true); showToast(tr('Submission received')); try { sessionStorage.removeItem(key) } catch { /* ignore */ } }}>{tr('Submit for review')}</button></div></Sheet>
}

/* 11 Saved */
export function Saved() {
  const { push, goto } = useNav(); const { saved, toggleSaved, setSeg } = useStore(); const [seg, setS] = useState<'route' | 'stop' | 'depot'>('route')
  const items = saved.filter(s => s.kind === seg)
  return <div className="screen"><div className="pad stack" style={{ paddingTop: 16 }}><h1>{tr('Saved')}</h1>
    <div className="pills">{(['route', 'stop', 'depot'] as const).map(s => <button key={s} className="pill" aria-pressed={seg === s} onClick={() => setS(s)}>{tr(s[0].toUpperCase() + s.slice(1) + 's')}</button>)}</div>
    <div className="muted">{tr('Stored on this phone only.')}</div>
    {items.length ? items.map(i => { const r = i.kind === 'route' ? routeById(i.id) : null; const d = i.kind === 'depot' ? depotById(i.id) : null; const pic = r?.img ?? d?.img ?? stopImg(i.id)
      return <div key={i.id} className="row"><button className="card sp" style={{ padding: 10 }} onClick={() => push(i.kind === 'route' ? { name: 'route', params: { id: i.id } } : i.kind === 'stop' ? { name: 'stop', params: { name: i.id } } : { name: 'depot', params: { id: i.id } })}>
        <div className="row" style={{ gap: 12 }}><div className="thumb" style={{ ...bg(pic), width: 56, height: 56 }} />{r ? <div><Board id={r.id} /><div style={{ fontWeight: 600, marginTop: 4 }}>{r.from} → {r.to}</div></div> : <b>{d ? nm(d) : i.id}</b>}</div></button>
        <button className="iconbtn" aria-label={tr('Remove')} onClick={() => toggleSaved(i)}><X size={18} /></button></div> }) :
      <div className="soft" style={{ textAlign: 'center', padding: 28 }}><div style={{ width: 120, height: 90, margin: '0 auto 12px', borderRadius: 24, ...bg('stop-shelter'), backgroundSize: 'cover' }} /><b>No saved {seg === 'route' ? 'lines' : seg + 's'} yet</b><p className="muted">Tap the heart on any {seg} to keep it here.</p><button className="btn sm" onClick={() => { setSeg('routes'); goto(seg === 'depot' ? 'depots' : 'explore', []) }}><Compass size={16} />{tr('Explore')}</button></div>}
  </div></div>
}

/* 12 Profile / 13 About */
export function Profile() {
  const { lang, setLang, hc, setHc, rm, setRm, fs, setFs } = useStore(); const { push } = useNav()
  const Sw = ({ I, on, set, label }: { I: typeof Contrast; on: boolean; set: (b: boolean) => void; label: string }) => <div className="row" style={{ minHeight: 56 }}><div className="info"><div className="b"><I size={19} /></div></div><span className="sp">{tr(label)}</span><button role="switch" aria-checked={on} aria-label={tr(label)} className="sw" onClick={() => set(!on)} /></div>
  return <div className="screen"><div className="pad stack" style={{ paddingTop: 16 }}><h1>{tr('Profile')}</h1>
    <div className="imgcard" style={{ ...bg('bus-step'), height: 150 }}><div /><div className="bot"><b style={{ fontSize: '1.125rem' }}>{tr('Commuter')}</b><div style={{ opacity: .9 }}>{tr('Delhi NCR · Guest')}</div></div></div>
    <div className="card"><div className="row" style={{ marginBottom: 10 }}><Languages size={18} /><b>{tr('Language · भाषा')}</b></div><div className="row"><button className="pill sp" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>{tr('English')}</button><button className="pill sp" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')}>हिन्दी</button></div></div>
    <div className="card" style={{ padding: 14 }}><div style={{ fontWeight: 600, marginBottom: 10 }}>{tr('Text size')}</div><div className="row" role="group" aria-label={tr('Text size')} style={{ gap: 8 }}>{([['md', 'Normal'], ['lg', 'Large'], ['xl', 'Largest']] as const).map(([k, l]) => <button key={k} className="tag" aria-pressed={fs === k} onClick={() => setFs(k)} style={{ flex: 1, justifyContent: 'center', minHeight: 44, background: fs === k ? 'var(--ink)' : undefined, color: fs === k ? '#fff' : undefined }}>{tr(l)}</button>)}</div></div>
    <div className="card"><Sw I={Contrast} on={hc} set={setHc} label="High-contrast sunlight mode" /><Sw I={Accessibility} on={rm} set={setRm} label="Reduce motion" /></div>
    <button className="card" onClick={() => push({ name: 'about' })}><div className="info"><div className="b"><Info size={19} /></div><div className="sp"><b>{tr('About & data labels')}</b><div className="muted">{tr('What Live, Scheduled, Unverified and Unavailable mean')}</div></div><ChevronRight size={18} /></div></button></div></div>
}
export function About() {
  return <div className="screen"><AppBar title={tr('About YatraSetu')} /><div className="pad stack">
    <div className="card"><h2 className="h3">{tr('How we label data')}</h2>
      {([['LIVE', 'A real-time feed, under 10 seconds old.'], ['SCHEDULED', 'A published timetable. Not an observation.'], ['UNVERIFIED', 'A sample or a conflict between sources.'], ['UNAVAILABLE', 'We could not get it, and we will not guess.']] as const).map(([s, t]) => <div key={s} className="row" style={{ marginTop: 12, alignItems: 'flex-start' }}><Chip s={s} /><span>{t}</span></div>)}</div>
    <div className="card"><div className="row"><b>{tr('Data in use')}</b><span className="sp" /><Chip s={DATA.mode === 'api' ? (DATA.verified ? 'SCHEDULED' : 'UNVERIFIED') : 'UNVERIFIED'}>{tr(DATA.mode === 'api' ? 'From API' : DATA.mode === 'cache' ? 'Saved copy' : 'Bundled sample')}</Chip></div>
      <p className="muted" style={{ margin: '6px 0 0' }}>{DATA.sourceName}{DATA.mode !== 'sample' ? ` · ${DATA.apiBase}` : ''}{DATA.mode === 'cache' ? ` · saved ${new Date(DATA.cachedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</p></div>
    <div className="soft"><b>{tr('Prototype data')}</b><p className="muted" style={{ margin: '6px 0 0' }}>{tr('A portfolio prototype built from public information. Depot helplines come from DTC. Routes and stops are samples. No bus is shown as live. Photos are illustrative images from the design file, not the real depots.')}</p></div></div></div>
}
