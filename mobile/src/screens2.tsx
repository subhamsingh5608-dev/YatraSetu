import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native'
import * as Location from 'expo-location'
import { ArrowUpDown, Camera, Clock, Heart, History, Navigation, Search as SearchIcon, SlidersHorizontal, Sparkles, X, Snowflake, Accessibility, ArrowDownToLine, Info } from 'lucide-react-native'
import { ALERTS, ALIGARH_SOURCES, CENTRAL, DATA, DEPOTS, ROUTES, STOPS, depotById, depotsNear, liveFor, nearbyStops, popularRoutes, routeById, search, type Live, type NearStop, type Route } from '../../shared/core'
import { AppBar, Btn, CallBtn, Card, Chev, Chip, DepotCard, IconBtn, Label, Muted, Pill, Pills, Ribbon, Search, SheetTitle, Soft, Tag, Thumb, T, H1, Row, WPill, ImgCard, linkLabel, Illustrative } from './ui'
import { Block, DepotRow, ExpandText, HScroll, KindIcon, LocationPill, MapCard, Page, RouteTile, StopRow, Unavail, ViewAll, kindLabel, mapsDirections, useAnchor, type Kind } from './parts'
import { Report } from './screens'
import { BUS_KIND_LABEL, HeroCard, HeroPill, HeroShell } from './art'
import { useS, nm } from './store'
import { useNav } from './nav'
import { C } from './theme'

const ListPage = ({ title, children, sub }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) => <View style={{ flex: 1 }}><AppBar title={title} /><Page top={false}>{sub}{children}</Page></View>

/* ---------------- Home ---------------- */
export function Home() {
  const { push, goto } = useNav(); const { tr, gps, place, setPlace } = useS(); const a = useAnchor()
  const [stops, setStops] = useState<NearStop[] | null>(null)
  useEffect(() => { if (gps === 'granted' && !place) Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).then(p => setPlace({ name: 'Current location', lat: p.coords.latitude, lng: p.coords.longitude, gps: true })).catch(() => {}) /* eslint-disable-next-line */ }, [])
  useEffect(() => { let on = true; setStops(null); nearbyStops(a, 30).then(r => on && setStops(r)); return () => { on = false } }, [a.lat, a.lng])
  const depots = depotsNear(a).slice(0, 6); const pop = popularRoutes(10).slice(0, 3)
  return <Page>
    <View style={{ gap: 6 }}><H1>{tr('Where are you going?')}</H1><Muted size={15}>{tr('Find your bus, route or nearest stop across Delhi NCR.')}</Muted></View>
    <Search placeholder={tr('Search buses, routes, stops...')} onPress={() => push({ name: 'search' })}><SearchIcon size={20} color={C.ink2} /><T color={C.ink2} lines={1} style={{ flex: 1 }}>{tr('Search buses, routes, stops...')}</T></Search>
    {DATA.mode === 'cache' && <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('Offline.')} </T>{`Showing the copy saved on ${new Date(DATA.cachedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}. Times may have changed.`}</T></Ribbon>}
    {ALERTS.length === 0 && <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('No alerts feed yet.')} </T>{tr('A quiet screen does not mean a quiet network.')}</T></Ribbon>}
    <ImgCard img="station-blue" height={190} label={tr('Earliest bus to Aligarh')} onPress={() => push(DATA.mode === 'api' ? { name: 'aligarh' } : { name: 'search', q: 'Aligarh' })} top={<WPill icon={<Sparkles size={14} color={C.ink} />}>{tr('Popular trip')}</WPill>}>
      <T w="bold" size={21} color="#fff" h>{tr('Earliest bus to Aligarh')}</T><T color="rgba(255,255,255,0.9)">{tr('From Noida · see every departure')}</T></ImgCard>

    <Block title={tr('Depots')} right={<ViewAll onPress={() => goto('depots')} />}>
      <HScroll snap={304}>{depots.map(x => <DepotCard key={x.d.id} d={x.d} km={x.km} w={290} />)}</HScroll></Block>

    <Block title={tr('Nearby bus stops')} right={<ViewAll onPress={() => push({ name: 'nearby' })} />}>
      {stops === null ? <Soft><Muted>…</Muted></Soft> : stops.length ? stops.slice(0, 4).map(s => <StopRow key={s.name} name={s.name} km={s.km} routes={s.routes} />)
        : <Unavail text={`No stops with known coordinates within 30 km of ${a.name}.`} />}</Block>

    <Block title={tr('Popular routes')} right={<ViewAll onPress={() => push({ name: 'routes', id: 'popular' })} />}>
      {pop.length ? pop.map(r => <RouteTile key={r.id} r={r} />) : <Unavail text="Routes have not loaded yet." />}</Block>
  </Page>
}

/* ---------------- Nearby stops / route lists ---------------- */
export function NearbyStops() {
  const { tr } = useS(); const a = useAnchor(); const [stops, setStops] = useState<NearStop[] | null>(null)
  useEffect(() => { let on = true; setStops(null); nearbyStops(a, 30).then(r => on && setStops(r)); return () => { on = false } }, [a.lat, a.lng])
  return <ListPage title={tr('Nearby bus stops')} sub={<View style={{ gap: 6 }}><LocationPill /><Muted>{`${tr('Within 30 km of')} ${a.name}${stops ? ` · ${stops.length} ${tr('stops')}` : ''}`}</Muted></View>}>
    {stops === null ? <Soft><Muted>…</Muted></Soft> : stops.length ? stops.map(s => <StopRow key={s.name} name={s.name} km={s.km} routes={s.routes} />) : <Unavail text={`No stops with known coordinates within 30 km of ${a.name}.`} />}</ListPage>
}
export function RoutesList({ id }: { id: string }) {
  const { tr } = useS(); const dep = id.startsWith('depot:') ? depotById(id.slice(6)) : undefined
  const list: Route[] = id === 'popular' ? popularRoutes(10) : dep ? ROUTES.filter(r => r.depotId === dep.id) : ROUTES.slice(0, 80)
  const title = id === 'popular' ? tr('Popular routes') : dep ? `${tr('Routes')} · ${dep.name}` : tr('All routes')
  return <ListPage title={title}>{list.length ? list.map(r => <RouteTile key={r.id} r={r} />) : <Unavail text="No routes loaded yet." />}</ListPage>
}

/* ---------------- Search / Explore ---------------- */
type Sug = { kind: Kind; id: string; title: string; sub: string; open: () => void; score: number }
function SearchBody({ q0, tabMode }: { q0?: string; tabMode?: boolean }) {
  const { push, pop, goto } = useNav(); const { tr, recents, addRecent, clearRecents } = useS(); const a = useAnchor()
  const [q, setQ] = useState(q0 ?? ''); const [tab, setTab] = useState('all'); const lq = q.trim().toLowerCase()
  const sugs: Sug[] = useMemo(() => search(q).map(h => {
    if (h.kind === 'route') { const bus = h.id.toLowerCase().includes(lq); return { kind: (bus ? 'bus' : 'route') as Kind, id: h.id, title: bus ? `${tr('Bus')} ${h.title}` : `${tr('Route')} ${h.title}`, sub: h.sub, score: h.score, open: () => { addRecent(h.title); push({ name: bus ? 'bus' : 'route', id: h.id }) } } }
    if (h.kind === 'stop') return { kind: 'stop' as Kind, id: h.id, title: h.title, sub: h.sub, score: h.score, open: () => { addRecent(h.title); push({ name: 'stop', id: h.id }) } }
    if (h.kind === 'depot') return { kind: 'depot' as Kind, id: h.id, title: h.title, sub: h.sub, score: h.score, open: () => { addRecent(h.title); push({ name: 'depot', id: h.id }) } }
    return { kind: 'route' as Kind, id: h.id, title: tr(h.title), sub: tr(h.sub), score: h.score, open: () => push(DATA.mode === 'api' && h.id === 'noida-upsrtc' ? { name: 'aligarh' } : { name: 'depot', id: h.id }) }
  }), [q]) // eslint-disable-line
  const shown = sugs.filter(s => tab === 'all' || s.kind === tab)
  const popular: { kind: Kind; title: string; sub: string; go: () => void }[] = [
    ...popularRoutes(2).map(r => ({ kind: 'bus' as Kind, title: `${tr('Bus')} ${r.id}`, sub: `${r.from} → ${r.to}`, go: () => push({ name: 'bus', id: r.id }) })),
    { kind: 'route', title: tr('Earliest bus to Aligarh'), sub: tr('From Noida'), go: () => setQ('Aligarh') },
    { kind: 'depot', title: depotsNear(a)[0].d.name, sub: tr('Nearest depot'), go: () => push({ name: 'depot', id: depotsNear(a)[0].d.id }) },
    ...(STOPS[0] ? [{ kind: 'stop' as Kind, title: STOPS[0].name, sub: tr('Popular stop'), go: () => push({ name: 'stop', id: STOPS[0].name }) }] : [])]
  const input = <Search placeholder={tr('Search buses, routes, stops or depots...')}><SearchIcon size={20} color={C.ink2} />
    <TextInput autoFocus={!tabMode} value={q} onChangeText={setQ} placeholder={tr('Search buses, routes, stops or depots...')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Search')} autoCorrect={false} returnKeyType="search" style={{ flex: 1, fontSize: 15, color: C.ink, minHeight: 48 }} />
    {q ? <Pressable accessibilityRole="button" accessibilityLabel={tr('Clear')} onPress={() => setQ('')}><X size={18} color={C.ink2} /></Pressable> : null}</Search>
  const body = <>
    {!tabMode && <Row style={{ marginHorizontal: -20, paddingHorizontal: 20 }}>{null}</Row>}
    {!q ? <>
      <Block title={tr('Recent searches')} right={recents.length ? <T w="semi" size={14} color={C.blue} onPress={clearRecents}>{tr('Clear all')}</T> : undefined}>
        {recents.length ? recents.map(r => <Pressable key={r} accessibilityRole="button" onPress={() => setQ(r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}><History size={18} color={C.ink2} /><T style={{ flex: 1 }} lines={1}>{r}</T></Pressable>)
          : <Soft><T w="semi">{tr('No data')}</T><Muted>{tr('Your recent searches will show up here.')}</Muted></Soft>}</Block>
      <Block title={tr('Popular searches')}>{popular.map(p => <Pressable key={p.title} accessibilityRole="button" onPress={p.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}><KindIcon kind={p.kind} /><View style={{ flex: 1 }}><T w="semi" lines={1}>{p.title}</T><Muted>{p.sub}</Muted></View><Chev /></Pressable>)}</Block>
      {tabMode && <Block title={tr('Browse')}>
        <Card style={{ padding: 14 }} onPress={() => push({ name: 'routes', id: 'all' })}><Row style={{ gap: 12 }}><KindIcon kind="route" /><T w="semi" style={{ flex: 1 }}>{tr('All routes')}</T><Chev /></Row></Card>
        <Card style={{ padding: 14 }} onPress={() => push({ name: 'nearby' })}><Row style={{ gap: 12 }}><KindIcon kind="stop" /><T w="semi" style={{ flex: 1 }}>{tr('Nearby bus stops')}</T><Chev /></Row></Card>
        <Card style={{ padding: 14 }} onPress={() => goto('depots')}><Row style={{ gap: 12 }}><KindIcon kind="depot" /><T w="semi" style={{ flex: 1 }}>{tr('Depots')}</T><Chev /></Row></Card></Block>}
    </> : <>
      <Pills>{[['all', 'All'], ['bus', 'Buses'], ['route', 'Routes'], ['stop', 'Stops'], ['depot', 'Depots']].map(([k, l]) => <Pill key={k} label={tr(l)} on={tab === k} onPress={() => setTab(k)} />)}</Pills>
      {shown.length ? shown.map(s => <Card key={s.kind + s.id + s.title} style={{ padding: 12 }} label={`${s.title}, ${tr(kindLabel(s.kind))}`} onPress={s.open}><Row style={{ gap: 12 }}><KindIcon kind={s.kind} />
        <View style={{ flex: 1 }}><T w="bold" lines={1}>{s.title}</T><Muted>{s.sub}</Muted></View><Tag small>{tr(kindLabel(s.kind))}</Tag></Row></Card>)
        : <Soft><T w="bold">{`No matches for “${q}”`}</T><Muted>{tr('Check the spelling, or try a stop, a depot or a route number.')}</Muted><View style={{ height: 10 }} /><Btn small label={tr('Clear search')} onPress={() => setQ('')} /></Soft>}</>}
  </>
  return tabMode
    ? <Page><H1>{tr('Explore')}</H1><Muted size={15}>{tr('Find your bus, route, stop or depot across Delhi NCR.')}</Muted>{input}{body}</Page>
    : <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 10 }}><IconBtn label={tr('Back')} onPress={pop} icon={<X size={20} color={C.ink} />} />{input}</View><Page top={false}>{body}</Page></View>
}
export const SearchScreen = ({ q0 }: { q0?: string }) => <SearchBody q0={q0} />
export const Explore = () => <SearchBody tabMode />

/* ---------------- Depot listing ---------------- */
type Sort = 'near' | 'name' | 'routes'
function FilterSheet({ ops, zones, onApply }: { ops: string[]; zones: string[]; onApply: (o: string[], z: string[]) => void }) {
  const { closeSheet } = useNav(); const { tr } = useS(); const [o, setO] = useState(ops); const [z, setZ] = useState(zones)
  const tog = (arr: string[], set: (x: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])
  return <View style={{ gap: 14 }}><SheetTitle>{tr('Filter depots')}</SheetTitle><Label>{tr('Operator')}</Label>
    <Row style={{ flexWrap: 'wrap' }}>{['DTC', 'UPSRTC', 'DIMTS'].map(x => <Pill key={x} label={x} on={o.includes(x)} onPress={() => tog(o, setO, x)} />)}</Row><Label>{tr('Zone')}</Label>
    <Row style={{ flexWrap: 'wrap' }}>{[...new Set(DEPOTS.map(d => d.zone))].map(x => <Pill key={x} label={tr(x)} on={z.includes(x)} onPress={() => tog(z, setZ, x)} />)}</Row>
    <Row><View style={{ flex: 1 }}><Btn alt label={tr('Reset')} onPress={() => { setO([]); setZ([]) }} /></View><View style={{ flex: 1 }}><Btn label={tr('Apply')} onPress={() => { onApply(o, z); closeSheet() }} /></View></Row></View>
}
function SortSheet({ sort, onPick }: { sort: Sort; onPick: (s: Sort) => void }) {
  const { closeSheet } = useNav(); const { tr } = useS()
  return <View style={{ gap: 12 }}><SheetTitle>{tr('Sort by')}</SheetTitle>
    {([['near', 'Nearest first'], ['name', 'Name A–Z'], ['routes', 'Most routes']] as [Sort, string][]).map(([k, l]) => <Pill key={k} label={tr(l)} on={sort === k} onPress={() => { onPick(k); closeSheet() }} />)}</View>
}
export function Depots() {
  const { openSheet } = useNav(); const { tr } = useS(); const a = useAnchor()
  const [q, setQ] = useState(''); const [zone, setZone] = useState('All'); const [ops, setOps] = useState<string[]>([]); const [zones, setZones] = useState<string[]>([]); const [sort, setSort] = useState<Sort>('near')
  const zoneList = ['All', ...new Set(DEPOTS.map(d => d.zone))]
  const list = depotsNear(a).filter(x => (zone === 'All' || x.d.zone === zone) && (!ops.length || ops.includes(x.d.operator)) && (!zones.length || zones.includes(x.d.zone)) && (x.d.name + ' ' + x.d.hi + ' ' + x.d.address).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((p, c) => sort === 'name' ? p.d.name.localeCompare(c.d.name) : sort === 'routes' ? ROUTES.filter(r => r.depotId === c.d.id).length - ROUTES.filter(r => r.depotId === p.d.id).length : p.km - c.km)
  const active = ops.length + zones.length
  return <Page>
    <Row style={{ justifyContent: 'space-between' }}><H1>{tr('Depots')}</H1><Tag>{`${DEPOTS.length} ${tr('depots')}`}</Tag></Row>
    <Muted size={15}>{tr('Explore public bus depots and terminals across Delhi NCR')}</Muted>
    <Row><Search placeholder={tr('Search depot name or locality...')}><SearchIcon size={20} color={C.ink2} /><TextInput value={q} onChangeText={setQ} placeholder={tr('Search depot name or locality...')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Search depots')} style={{ flex: 1, fontSize: 15, color: C.ink, minHeight: 48 }} /></Search>
      <IconBtn label={`${tr('Filter')}${active ? ` (${active})` : ''}`} on={false} onPress={() => openSheet(<FilterSheet ops={ops} zones={zones} onApply={(o, z) => { setOps(o); setZones(z) }} />)} icon={<SlidersHorizontal size={20} color={active ? C.blue : C.ink} />} />
      <IconBtn label={tr('Sort')} onPress={() => openSheet(<SortSheet sort={sort} onPick={setSort} />)} icon={<ArrowUpDown size={20} color={C.ink} />} /></Row>
    <Pills>{zoneList.map(z => <Pill key={z} label={z === 'All' ? `${tr('All')} (${DEPOTS.length})` : `${tr(z)} (${DEPOTS.filter(d => d.zone === z).length})`} on={zone === z} onPress={() => setZone(z)} />)}</Pills>
    <Row style={{ justifyContent: 'space-between' }}><T w="bold" size={17}>{tr('Transit directory')} ({list.length})</T><Muted>{tr(sort === 'near' ? 'Nearest first' : sort === 'name' ? 'Name A–Z' : 'Most routes')}</Muted></Row>
    {list.map(x => <DepotRow key={x.d.id} d={x.d} km={x.km} />)}
    {!list.length && <Soft><T w="bold">{tr('No depots match.')}</T><View style={{ height: 8 }} /><Btn small label={tr('Clear filters')} onPress={() => { setQ(''); setZone('All'); setOps([]); setZones([]) }} /></Soft>}
    <Muted>{tr('Showing 4 depots so far. More are added as each depot’s details are confirmed.')}</Muted></Page>
}

/* ---------------- Depot detail ---------------- */
export function DepotDetail({ id }: { id: string }) {
  const { push, openSheet } = useNav(); const { tr, lang, isSaved, toggleSaved, requireAuth } = useS(); const d = depotById(id)!; const rs = ROUTES.filter(r => r.depotId === d.id); const saved = isSaved({ kind: 'depot', id: d.id })
  const about = `${nm(d, lang)} is a ${d.operator} bus depot in the ${d.zone.toLowerCase()} zone of the region (${d.address}). ${rs.length ? `${rs.length} ${rs.length === 1 ? 'route calls' : 'routes call'} at this depot in our data.` : 'No routes are linked to it in our data yet.'} ${d.note ?? ''} The operator has not published which buses are allotted to each depot, so route lists here are marked as unconfirmed until they are verified.`
  return <View style={{ flex: 1 }}><AppBar title={tr('Depot details')} /><Page top={false}>
    <View style={{ height: 190, borderRadius: 28, overflow: 'hidden' }}><Thumb img={d.img} size={190} r={0} fill /><View style={{ position: 'absolute', right: 10, bottom: 10 }}><Illustrative /></View></View>
    <View style={{ gap: 10 }}><Row style={{ flexWrap: 'wrap' }}><Tag>{d.operator}</Tag><Tag>{`${tr(d.zone)} ${tr('zone')}`}</Tag></Row><H1 size={26}>{nm(d, lang)}</H1><Muted size={15}>{d.address}</Muted></View>
    <Row><View style={{ flex: 1.3 }}><Btn label={tr('Get directions')} onPress={() => mapsDirections(d.lat, d.lng)} icon={<Navigation size={18} color="#fff" />} /></View>
      <View style={{ flex: 1 }}><Btn alt label={tr(saved ? 'Saved' : 'Save')} onPress={() => toggleSaved({ kind: 'depot', id: d.id })} icon={<Heart size={18} color={C.ink} fill={saved ? C.ink : 'none'} />} /></View></Row>

    <Block title={tr('About this depot')}><ExpandText text={about} /></Block>

    <Block title={tr('Location')} right={<T w="semi" size={14} color={C.blue} onPress={() => mapsDirections(d.lat, d.lng)}>{tr('Open in Google Maps')}</T>}>
      <MapCard lat={d.lat} lng={d.lng} label={d.name} /><Muted>{`${d.address} · ${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}`}</Muted></Block>

    <Block title={tr('Associated routes')} right={rs.length ? <Row style={{ gap: 10 }}><Chip s="UNVERIFIED">{d.id === 'noida-upsrtc' ? 'Sample' : 'Serves depot stop'}</Chip></Row> : undefined}>
      {rs.length ? <><Muted>{d.id === 'noida-upsrtc' ? 'Outstation services from this depot. Booking sites disagree on timings, so we show them side by side.' : 'These routes call at this depot’s stop. DTC has not published which routes each depot runs, so a confirmed list is pending.'}</Muted>
        {rs.slice(0, 4).map(r => <RouteTile key={r.id} r={r} />)}{rs.length > 4 && <Btn alt small label={`${tr('View all')} (${rs.length})`} onPress={() => push({ name: 'routes', id: `depot:${d.id}` })} />}</>
        : <Unavail text="No routes are linked to this depot yet." />}
      {d.id === 'noida-upsrtc' && <Btn label={tr('Noida → Aligarh')} onPress={() => push({ name: 'aligarh' })} icon={<Sparkles size={18} color="#fff" />} />}</Block>
    {d.id === 'noida-upsrtc' && <Card><T w="bold" size={17}>{tr('Buses to Aligarh: what sources say')}</T>
      <View style={{ marginTop: 8 }}>{[{ src: tr('Source'), first: tr('First'), last: tr('Last'), buses: tr('Buses') }, ...ALIGARH_SOURCES].map((s, i) => <Row key={s.src} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>{[s.src, s.first, s.last, s.buses].map((c, j) => <T key={j} size={13} w={i === 0 ? 'bold' : 'regular'} style={{ flex: j === 0 ? 1.2 : 1 }}>{c}</T>)}</Row>)}</View>
      <Muted style={{ marginTop: 8 }}>{tr('Snapshots of public listings, Aug–Nov 2026. Call the depot before you travel.')}</Muted></Card>}

    <Block title={tr('Associated buses')}><Unavail soon text="Individual bus numbers and types need the operator’s fleet data, which is not published yet." /></Block>
    <Block title={tr('Depot facilities')}><Unavail soon text="Helpdesk, shelter, EV charging and accessibility details for this depot will appear once verified." /></Block>

    <Block title={tr('Photos & videos')} right={<ViewAll onPress={() => push({ name: 'media', id: `depot:${d.id}` })} />}>
      <HScroll>{[d.img, ...d.gallery].map(g => <Pressable key={g} accessibilityRole="button" accessibilityLabel={tr('Open gallery')} onPress={() => push({ name: 'media', id: `depot:${d.id}` })}><Thumb img={g} size={150} r={22} /></Pressable>)}</HScroll>
      <Row style={{ justifyContent: 'space-between' }}><Illustrative /><Muted>{tr('Videos: Coming Soon')}</Muted></Row>
      <Btn alt label={tr('Share photos or videos')} onPress={() => requireAuth(() => push({ name: 'upload', id: `depot:${d.id}` }))} icon={<Camera size={18} color={C.ink} />} />
      <T w="semi" size={13.5} color={C.blue} style={{ textAlign: 'center' }} onPress={() => openSheet(<Report what={`Depot: ${d.name}`} />)}>{tr('Report a problem with this depot')}</T></Block>

    <Block title={tr('Public contact & support')}>
      {d.phones.map(p => <Card key={p.number} style={{ gap: 10 }}><Row style={{ justifyContent: 'space-between' }}><T w="semi" style={{ flex: 1 }}>{tr(p.label)}</T><Chip s={p.status} /></Row><CallBtn n={p.number} label={`${p.status === 'UNVERIFIED' ? tr('Unconfirmed · ') : ''}${p.number}`} /></Card>)}
      {d.note ? <Ribbon>{d.note}</Ribbon> : null}
      {d.operator === 'DTC' && <Card style={{ gap: 10 }}><T w="semi">{CENTRAL.name}</T><Muted>{`Complaints (toll-free): ${CENTRAL.complaint}`}</Muted><CallBtn alt n={CENTRAL.number} label={CENTRAL.number} /></Card>}
      <Muted>{`${tr('Data source')}: ${DATA.sourceName}`}</Muted>
      <Btn alt label={tr('How we label data')} onPress={() => push({ name: 'about' })} icon={<Info size={18} color={C.ink} />} /></Block>
  </Page></View>
}

/* ---------------- Bus detail ---------------- */
function Timeline({ r }: { r: Route }) {
  const { tr } = useS(); const { closeSheet, push } = useNav()
  return <View style={{ gap: 10 }}><SheetTitle>{`${tr('Stops timeline')} · ${r.id}`}</SheetTitle><Chip s={r.stopsStatus}>{r.stopsStatus === 'UNVERIFIED' ? tr('Order unverified') : undefined}</Chip>
    {r.stops.length ? <ScrollView style={{ maxHeight: 460 }}>{r.stops.map((s, i) => <Pressable key={s + i} accessibilityRole="button" onPress={() => { closeSheet(); push({ name: 'stop', id: s }) }} style={{ paddingVertical: 9, paddingLeft: 36, minHeight: 44, justifyContent: 'center' }}>
      {i < r.stops.length - 1 && <View style={{ position: 'absolute', left: 9, top: 28, bottom: -18, width: 2, backgroundColor: C.chip }} />}
      <View style={{ position: 'absolute', left: 3, top: 13, width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: C.ink, backgroundColor: i === 0 || i === r.stops.length - 1 ? C.ink : '#fff' }} />
      <T w="semi">{s}</T></Pressable>)}</ScrollView> : <Unavail text="Stop list not loaded for this route yet." />}</View>
}
const OPERATOR_NAME = { DTC: 'Delhi Transport Corporation', UPSRTC: 'Uttar Pradesh State Road Transport Corporation', DIMTS: 'Delhi Integrated Multi-Modal Transit System' } as const
export function BusScreen({ id }: { id: string }) {
  const { push, openSheet } = useNav(); const { tr } = useS(); const r = routeById(id)!; const d = depotById(r.depotId)
  const [live, setLive] = useState<Live | null>(null)
  useEffect(() => { let on = true; liveFor(r.id).then(v => on && setLive(v)); return () => { on = false } }, [r.id])
  const Cell = ({ k, v, soon }: { k: string; v?: string; soon?: boolean }) => <View style={{ flex: 1, minWidth: '45%', gap: 2 }}><Label>{k}</Label>{v ? <T w="semi">{v}</T> : <Muted>{tr(soon ? 'Coming Soon' : 'Data not available')}</Muted>}</View>
  const on = (l: string) => l === 'Full AC' && (r.busKind === 'ac' || r.busKind === 'ev')
  const usps: [string, typeof Snowflake][] = [['Full AC', Snowflake], ['Ultra low floor', ArrowDownToLine], ['Kneeling ramp', Accessibility]]
  return <View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
    <HeroShell><HeroCard kind="bus" eyebrow={tr(OPERATOR_NAME[r.operator])} title={tr(BUS_KIND_LABEL[r.busKind ?? 'unknown'])} subtitle={`${r.from} → ${r.to}`} note={tr('Illustrative image of the bus type, not this exact vehicle')}
      top={<HeroPill dot={live?.status === 'LIVE' ? '#12A150' : '#8A93A6'}>{live?.status === 'LIVE' ? tr('Live now') : tr('Not live')}</HeroPill>}
      topRight={<HeroPill tone="dark">{`${tr('Plate')}: N/A`}</HeroPill>} bottomRight={<HeroPill tone="blue">{`${tr('Route')} ${r.id}`}</HeroPill>} /></HeroShell>
    <View style={{ padding: 20, gap: 18 }}>
    <Card style={{ gap: 12 }}>
      <Muted>{tr('Vehicle model')}: {tr('Data not available')}</Muted></Card>

    <Block title={tr('Bus features')}>
      <Row style={{ flexWrap: 'wrap' }}>{usps.map(([l, I]) => <View key={l} accessibilityLabel={`${l}: ${tr(on(l) ? 'confirmed' : 'not confirmed')}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderStyle: on(l) ? 'solid' : 'dashed', borderColor: on(l) ? C.blue : C.ink2, backgroundColor: on(l) ? C.blueSoft : 'transparent', borderRadius: 99, paddingHorizontal: 12, minHeight: 34 }}><I size={15} color={on(l) ? C.blue : C.ink2} /><T size={13} w="medium" color={on(l) ? C.blue : C.ink2}>{tr(l)}</T></View>)}</Row>
      <Muted>{tr('Not confirmed for this bus yet. Features such as Full AC, Ultra low floor and Kneeling ramp appear once the operator’s fleet data is connected.')}</Muted></Block>

    <Block title={tr('Next approaching stop')}><Soft><Row style={{ gap: 10 }}><Clock size={18} color={C.ink2} /><T w="semi">{tr('Currently unavailable')}</T></Row><Muted style={{ marginTop: 6 }}>{tr('Arrival predictions per stop need a real-time trip-updates feed, which is not connected yet.')}</Muted></Soft>
      <Btn alt label={tr('View complete stops timeline')} onPress={() => openSheet(<Timeline r={r} />)} icon={<Clock size={18} color={C.ink} />} /></Block>

    <Block title={tr('Routes served')} right={<Tag>{`1 ${tr('route')}`}</Tag>}><RouteTile r={r} /></Block>

    <Block title={tr('Service information')}><Card style={{ gap: 14 }}>
      <Row style={{ alignItems: 'flex-start', gap: 14 }}><Cell k={tr('Operator')} v={r.operator} /><Cell k={tr('Vehicle')} /></Row>
      <Row style={{ alignItems: 'flex-start', gap: 14 }}><Cell k={tr('Accessibility')} soon /><Cell k={tr('Ticketing')} /></Row></Card></Block>

    <Block title={tr('Related depot')}>{d ? <Card style={{ padding: 12 }} onPress={() => push({ name: 'depot', id: d.id })} label={d.name}><Row style={{ gap: 12 }}><Thumb img={d.img} size={64} r={18} /><View style={{ flex: 1 }}><T w="bold">{d.name}</T><Muted>{linkLabel(r, tr)}</Muted></View><T w="semi" size={14} color={C.blue}>{tr('View depot')}</T></Row></Card> : <Unavail text="This route is not linked to a depot yet." />}</Block>

    <Block title={tr('Timetable & frequency')} right={<Chip s={r.timesStatus} />}><Card style={{ gap: 14 }}>
      <Cell k={tr('Operating hours')} v={r.first ? `${r.first}${r.last ? ` – ${r.last}` : ''}` : undefined} />
      <Row style={{ alignItems: 'flex-start', gap: 14 }}><Cell k={tr('Peak frequency')} v={r.headway} /><Cell k={tr('Off-peak frequency')} /></Row></Card>
      <Btn alt label={tr('View scheduled timetable')} onPress={() => push({ name: 'route', id: r.id })} /></Block>
    <Muted>{`${tr('Data source')}: ${DATA.sourceName}`}</Muted>
  </View></ScrollView></View>
}
