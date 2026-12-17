import React, { useEffect, useMemo, useState } from 'react'
import { ImageBackground, Pressable, ScrollView, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Location from 'expo-location'
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg'
import { Building2, Bus, Camera, Clock, Compass, Flag, Image as ImageIcon, Info, Languages, MapPin, Map as MapIcon, Navigation, Route as RouteIcon, Search as SearchIcon, Signpost, SlidersHorizontal, Sparkles, X } from 'lucide-react-native'
import { ALERTS, ALIGARH_SOURCES, CENTRAL, DATA, DEPOTS, ROUTES, STOPS, depotById, liveFor, outstationFor, routeById, search, stopImg, stopRoutes, type Depot, type Live, type OutDep, type OutResult } from '../../shared/core'
import { AppBar, Board, Btn, CallBtn, Card, Chev, Chip, DepotCard, Hero, IconBtn, Illustrative, Info2, Label, Muted, Pill, Pills, Ribbon, RouteRow, SaveBtn, Search, Sec, SheetTitle, Soft, Tag, Thumb, T, H1, Row, WPill, ImgCard, linkLabel } from './ui'
import { imgSrc } from './images'
import { useS, nm, nm2 } from './store'
import { useNav } from './nav'
import { C } from './theme'

export function Page({ children, top = true }: { children: React.ReactNode; top?: boolean }) {
  const ins = useSafeAreaInsets()
  return <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: top ? ins.top + 16 : 8, paddingBottom: 130, gap: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>
}
/** Screens with a photo at the top: hero edge to edge, content below. */
const HeroPage = ({ hero, children }: { hero: React.ReactNode; children: React.ReactNode }) => <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>{hero}<View style={{ padding: 20, gap: 16 }}>{children}</View></ScrollView>
const HScroll = ({ children, snap }: { children: React.ReactNode; snap?: number }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={snap} decelerationRate="fast" style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingBottom: 10 }}>{children}</ScrollView>
const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())

/* 1 Onboarding */
export function Onboarding() {
  const { tr, lang, setLang, setOnboarded, setGps } = useS(); const ins = useSafeAreaInsets()
  const ask = async () => { try { const r = await Location.requestForegroundPermissionsAsync(); setGps(r.status === 'granted' ? 'granted' : 'denied') } catch { setGps('denied') } setOnboarded(true) }
  return <ImageBackground source={imgSrc('crowd')} style={{ flex: 1, justifyContent: 'space-between' }}>
    <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} locations={[0, 0.4]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
    <View style={{ paddingTop: ins.top + 24, paddingHorizontal: 24 }}><Row><Bus size={22} color="#fff" /><T w="bold" size={18} color="#fff">YatraSetu</T></Row><T color="rgba(255,255,255,0.85)" style={{ marginTop: 2 }}>यात्रा सेतु</T></View>
    <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingTop: 22, paddingBottom: ins.bottom + 24 }}>
      <H1 size={30}>{tr('Your bus, without the guesswork.')}</H1>
      <Muted size={15} style={{ marginTop: 8, marginBottom: 16 }}>{tr('Depots, routes and timings across Delhi NCR. Every time says whether it is live, scheduled or unconfirmed.')}</Muted>
      <Row style={{ marginBottom: 14 }}><Languages size={18} color={C.ink} /><Pill flex label={tr('English')} on={lang === 'en'} onPress={() => setLang('en')} /><Pill flex label="हिन्दी" on={lang === 'hi'} onPress={() => setLang('hi')} /></Row>
      <Btn label={tr('Allow location')} onPress={ask} icon={<Navigation size={18} color="#fff" />} />
      <View style={{ height: 10 }} /><Btn alt label={tr('Skip for now')} onPress={() => { setGps('denied'); setOnboarded(true) }} />
      <Muted style={{ textAlign: 'center', marginTop: 10 }}>{tr('Location only finds your nearest depot. The app works without it.')}</Muted></View></ImageBackground>
}

/* 2 Home */
const nearest = (lat: number, lng: number) => [...DEPOTS].sort((a, b) => (a.lat - lat) ** 2 + (a.lng - lng) ** 2 - ((b.lat - lat) ** 2 + (b.lng - lng) ** 2))
export function Home() {
  const { push, goto, openSheet } = useNav(); const { tr, lang, setLang, gps, setGps, locality, saved, setSeg } = useS()
  const [order, setOrder] = useState<string[] | null>(null); const [state, setState] = useState<'idle' | 'probing' | 'timeout'>('idle')
  const probe = async () => { setState('probing'); try { const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }); setOrder(nearest(p.coords.latitude, p.coords.longitude).map(d => d.id)); setGps('granted'); setState('idle') } catch { setState('timeout') } }
  useEffect(() => { if (gps === 'granted') probe() /* eslint-disable-next-line */ }, [])
  const ids = locality ? [locality, ...DEPOTS.map(d => d.id).filter(i => i !== locality)] : order ?? DEPOTS.map(d => d.id)
  const list = ids.map(i => depotById(i)).filter(Boolean) as Depot[]; const pinned = saved.filter(s => s.kind === 'route').slice(0, 2)
  const cats = [['Buses', Bus, 'buses', C.blueSoft, C.blue], ['Routes', RouteIcon, 'routes', C.amberSoft, C.amber], ['Stops', Signpost, 'stops', C.greenSoft, C.live]] as const
  const Cat = ({ l, I, bgc, c, onPress }: { l: string; I: typeof Bus; bgc: string; c: string; onPress: () => void }) => <Pressable accessibilityRole="button" accessibilityLabel={tr(l)} onPress={onPress} style={{ alignItems: 'center', gap: 8 }}><View style={{ width: 60, height: 60, borderRadius: 22, backgroundColor: bgc, alignItems: 'center', justifyContent: 'center' }}><I size={26} color={c} /></View><T size={13} w="semi">{tr(l)}</T></Pressable>
  return <Page>
    <Row><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Bus size={20} color="#fff" /></View><T w="bold" size={18}>YatraSetu</T><View style={{ flex: 1 }} />
      <Tag onPress={() => setLang(lang === 'en' ? 'hi' : 'en')} icon={<Languages size={14} color={C.ink} />}>{lang === 'en' ? 'EN' : 'हिं'}</Tag></Row>
    <View><H1>{tr('Good morning, Commuter')}</H1><Muted size={15} style={{ marginTop: 6 }}>{tr('Plan your transit across Delhi NCR')}</Muted></View>
    <Search placeholder={tr('Search bus number, route, stop or depot')} onPress={() => push({ name: 'search' })}><SearchIcon size={20} color={C.ink2} /><T color={C.ink2} lines={1} style={{ flex: 1 }}>{tr('Search bus number, route, stop or depot')}</T></Search>
    <Row style={{ justifyContent: 'space-around' }}>{cats.map(([l, I, s, bgc, c]) => <Cat key={l} l={l} I={I} bgc={bgc} c={c} onPress={() => { setSeg(s); goto('explore') }} />)}<Cat l="Depots" I={Building2} bgc={C.purpleSoft} c={C.purple} onPress={() => goto('depots')} /></Row>
    {DATA.mode === 'cache' && <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('Offline.')} </T>{`Showing the copy saved on ${new Date(DATA.cachedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}. Times may have changed.`}</T></Ribbon>}
    {ALERTS.length === 0 && <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('No alerts feed yet.')} </T>{tr('A quiet screen does not mean a quiet network.')}</T></Ribbon>}
    <ImgCard img="station-blue" height={190} label={tr('Earliest bus to Aligarh')} onPress={() => push(DATA.mode === 'api' ? { name: 'aligarh' } : { name: 'search', q: 'Aligarh' })} top={<WPill icon={<Sparkles size={14} color={C.ink} />}>{tr('Popular trip')}</WPill>}>
      <T w="bold" size={21} color="#fff" h>{tr('Earliest bus to Aligarh')}</T><T color="rgba(255,255,255,0.9)">{tr('From Noida · see every departure')}</T></ImgCard>
    <Sec right={<Tag onPress={() => openSheet(<Locality />)} icon={<MapPin size={14} color={C.ink} />}>{tr('Pick locality')}</Tag>}>{tr(locality ? 'Depots near you' : gps === 'granted' ? 'Nearest depots' : 'Depots')}</Sec>
    {state === 'timeout' && <Soft><T color={C.ink2}>{tr('Location timed out.')} <T w="bold" color={C.blue} onPress={probe}>{tr('Retry GPS')}</T> {tr('or pick a locality.')}</T></Soft>}
    {state === 'probing' ? <Soft><T color={C.ink2}>…</T></Soft> : <HScroll snap={304}>{list.map(d => <DepotCard key={d.id} d={d} w={290} />)}</HScroll>}
    <Sec>{tr('Pinned commute')}</Sec>
    {pinned.length ? pinned.map(p => { const r = routeById(p.id); return r && <RouteRow key={r.id} r={r} /> }) : <Pressable accessibilityRole="button" onPress={() => { setSeg('routes'); goto('explore') }}><Soft><T w="bold">{tr('No saved lines yet')}</T><Muted>{tr('Tap the heart on any route to pin it here.')}</Muted></Soft></Pressable>}
    <Sec>{tr('Popular stops')}</Sec>
    <HScroll snap={174}>{STOPS.slice(0, 5).map(s => <ImgCard key={s.id} img={s.img} width={160} height={190} label={s.name} onPress={() => push({ name: 'stop', id: s.name })}><T w="bold" size={15} color="#fff">{s.name}</T><T size={12} color="rgba(255,255,255,0.9)">{`${stopRoutes(s.name).length} ${tr('routes')}`}</T></ImgCard>)}</HScroll>
  </Page>
}
function Locality() {
  const { closeSheet } = useNav(); const { tr, lang, setLocality } = useS()
  return <View style={{ gap: 12 }}><SheetTitle>{tr('Where are you?')}</SheetTitle>
    {DEPOTS.map(d => <Card key={d.id} style={{ padding: 10 }} onPress={() => { setLocality(d.id); closeSheet() }}><Row style={{ gap: 12 }}><Thumb img={d.img} size={56} /><View style={{ flex: 1 }}><T w="bold">{`${tr('Near')} ${nm(d, lang)}`}</T><Muted>{`${tr(d.zone)} · ${d.operator}`}</Muted></View></Row></Card>)}
    <Btn alt label={tr('Clear')} onPress={() => { setLocality(null); closeSheet() }} /></View>
}

/* 3 Search */
export function SearchScreen({ q0 }: { q0?: string }) {
  const { push, pop } = useNav(); const { tr, recents, addRecent } = useS(); const ins = useSafeAreaInsets()
  const [q, setQ] = useState(q0 ?? ''); const [tab, setTab] = useState('all'); const hits = useMemo(() => search(q), [q]); const shown = hits.filter(h => tab === 'all' || h.kind === tab)
  const open = (h: typeof hits[number]) => { addRecent(q); push(h.kind === 'route' ? { name: 'route', id: h.id } : h.kind === 'stop' ? { name: 'stop', id: h.id } : { name: 'depot', id: h.id }) }
  const pic = (h: typeof hits[number]) => h.kind === 'route' ? routeById(h.id)!.img : h.kind === 'stop' ? stopImg(h.id) : depotById(h.id)!.img
  return <View style={{ flex: 1 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: ins.top + 10, paddingBottom: 10 }}><IconBtn label={tr('Back')} onPress={pop} icon={<X size={20} color={C.ink} />} />
      <Search placeholder={tr('Search bus number, route, stop or depot')}><SearchIcon size={20} color={C.ink2} /><TextInput autoFocus value={q} onChangeText={setQ} placeholder={tr('Search bus number, route, stop or depot')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Search')} autoCorrect={false} style={{ flex: 1, fontSize: 15, color: C.ink, minHeight: 48 }} />
        {q ? <Pressable accessibilityRole="button" accessibilityLabel={tr('Clear')} onPress={() => setQ('')}><X size={18} color={C.ink2} /></Pressable> : null}</Search></View>
    <Page top={false}>
      {!q && <><Label>{tr('Recent')}</Label>{recents.length ? <Row style={{ flexWrap: 'wrap' }}>{recents.map(r => <Tag key={r} onPress={() => setQ(r)}>{r}</Tag>)}</Row> : <Muted>{tr('Nothing yet')}</Muted>}
        <Label>{tr('Popular')}</Label><Row style={{ flexWrap: 'wrap' }}>{['73', '753', '319', 'Aligarh', 'Kalkaji'].map(r => <Tag key={r} onPress={() => setQ(r)}>{r}</Tag>)}</Row></>}
      {q ? <><Pills>{[['all', 'All'], ['route', 'Routes'], ['stop', 'Stops'], ['depot', 'Depots']].map(([k, l]) => <Pill key={k} label={tr(l)} on={tab === k} onPress={() => setTab(k)} />)}</Pills>
        {shown.length ? shown.map(h => h.kind === 'place'
          ? <ImgCard key={h.title} img="station-blue" height={150} label={h.title} onPress={() => push(DATA.mode === 'api' && h.id === 'noida-upsrtc' ? { name: 'aligarh' } : { name: 'depot', id: h.id })} top={<WPill>{tr('Destination')}</WPill>}><T w="bold" size={17} color="#fff">{tr(h.title)}</T><T color="rgba(255,255,255,0.9)">{tr(h.sub)}</T></ImgCard>
          : <Card key={h.kind + h.id} style={{ padding: 12 }} label={`${h.title}, ${h.sub}`} onPress={() => open(h)}><Row style={{ gap: 12 }}><Thumb img={pic(h)} size={60} />
              <View style={{ flex: 1 }}><Row>{h.kind === 'route' ? <Board id={h.title} /> : <T w="bold">{h.title}</T>}<Tag small>{tr(h.kind)}</Tag></Row><Muted style={{ marginTop: 4 }}>{h.sub}</Muted></View><Chev /></Row></Card>)
          : <Soft><T w="bold">{`No matches for “${q}”`}</T><Muted>{tr('Check the spelling, or try a stop, a depot or a route number.')}</Muted><View style={{ height: 10 }} /><Btn small label={tr('Clear search')} onPress={() => setQ('')} /></Soft>}</> : null}
    </Page></View>
}

/* 4 Explore */
export function Explore() {
  const { push, openSheet } = useNav(); const { tr, seg, setSeg } = useS(); const [ops, setOps] = useState<string[]>([]); const list = ROUTES.filter(r => !ops.length || ops.includes(r.operator))
  return <Page>
    <Row><H1>{tr('Explore')}</H1><View style={{ flex: 1 }} /><IconBtn label={tr('Filter')} onPress={() => openSheet(<Filter ops={ops} set={setOps} />)} icon={<SlidersHorizontal size={20} color={C.ink} />} /></Row>
    <Pills>{(['routes', 'buses', 'stops'] as const).map(s => <Pill key={s} label={tr(s[0].toUpperCase() + s.slice(1))} on={seg === s} onPress={() => setSeg(s)} />)}</Pills>
    {ops.length > 0 && <Muted>{`Filtering: ${ops.join(', ')}`}</Muted>}
    {seg === 'routes' && list.slice(0, 60).map(r => <RouteRow key={r.id} r={r} />)}
    {seg === 'buses' && list.slice(0, 60).map(r => <ImgCard key={r.id} img={r.img} height={170} label={`${r.id}, ${r.from} to ${r.to}`} onPress={() => push({ name: 'bus', id: r.id })} top={<><WPill>{r.operator}</WPill><Chip s="UNAVAILABLE">{tr('Plate')}</Chip></>}><Board id={r.id} w /><T w="semi" color="#fff" style={{ marginTop: 6 }}>{`${r.from} → ${r.to}`}</T></ImgCard>)}
    {seg === 'stops' && STOPS.slice(0, 60).map(s => <ImgCard key={s.id} img={s.img} height={150} label={s.name} onPress={() => push({ name: 'stop', id: s.name })} top={<WPill icon={<Signpost size={14} color={C.ink} />}>{`${stopRoutes(s.name).length} ${tr('routes')}`}</WPill>}><T w="bold" size={17} color="#fff">{s.name}</T>{s.hi ? <T color="rgba(255,255,255,0.9)">{s.hi}</T> : null}</ImgCard>)}
  </Page>
}
function Filter({ ops, set }: { ops: string[]; set: (o: string[]) => void }) {
  const { closeSheet } = useNav(); const { tr } = useS()
  return <View style={{ gap: 14 }}><SheetTitle>{tr('Filter by operator')}</SheetTitle><Row style={{ flexWrap: 'wrap' }}>{['DTC', 'UPSRTC', 'DIMTS'].map(o => <Pill key={o} label={o} on={ops.includes(o)} onPress={() => set(ops.includes(o) ? ops.filter(x => x !== o) : [...ops, o])} />)}</Row>
    <Muted>{tr('Bus-type filters (AC, low-floor, electric) arrive once the fleet feed is connected.')}</Muted><Btn label={tr('Show results')} onPress={closeSheet} /></View>
}

/* 5 Bus */
export function BusScreen({ id }: { id: string }) {
  const { push } = useNav(); const { tr } = useS(); const r = routeById(id)!; const d = depotById(r.depotId)
  const Row2 = ({ k, v }: { k: string; v: React.ReactNode }) => <Row style={{ justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}><T w="semi" size={14}>{k}</T>{v}</Row>
  return <HeroPage hero={<Hero img={r.img} height={230} right={<View />} bottomLeft={<Board id={r.id} big w />} bottomRight={<Illustrative />} />}>
    <Card><Row2 k={tr('Plate number')} v={<Chip s="UNAVAILABLE">{tr('Needs vehicle feed')}</Chip>} /><Row2 k={tr('Live position')} v={<Chip s="UNAVAILABLE" />} /><Row2 k={tr('Timetable')} v={<Chip s={r.timesStatus} />} /></Card>
    <Card onPress={() => push({ name: 'route', id: r.id })}><Row style={{ gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><RouteIcon size={20} color={C.ink} /></View><View style={{ flex: 1 }}><Label>{tr('Route')}</Label><T w="bold">{`${r.from} → ${r.to}`}</T></View><Chev /></Row></Card>
    {d && <Card onPress={() => push({ name: 'depot', id: d.id })}><Row style={{ gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Building2 size={20} color={C.ink} /></View><View style={{ flex: 1 }}><Label>{tr('Home depot')}</Label><T w="bold">{d.name}</T><Muted>{linkLabel(r, tr)}</Muted></View><Chev /></Row></Card>}
  </HeroPage>
}

/* 6 Route / 7 Map */
export function RouteDetail({ id }: { id: string }) {
  const { push } = useNav(); const { tr, lang } = useS(); const r = routeById(id)!; const d = depotById(r.depotId); const [dir, setDir] = useState(0); const stops = dir ? [...r.stops].reverse() : r.stops
  const [live, setLive] = useState<Live | null>(null)
  useEffect(() => { let on = true; const go = () => liveFor(r.id).then(v => on && setLive(v)); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t) } }, [r.id])
  return <HeroPage hero={<Hero img={r.img} height={250} right={<SaveBtn kind="route" id={r.id} />} bottomLeft={<Board id={r.id} big w />} bottomRight={<Illustrative />} />}>
    <View><H1 size={23}>{dir ? `${r.to} → ${r.from}` : `${r.from} → ${r.to}`}</H1>
      <Row style={{ marginTop: 8, flexWrap: 'wrap' }}><Chip s={r.timesStatus} /><Tag>{r.operator}</Tag><Tag icon={<Clock size={13} color={C.ink} />}>{r.first ? `${tr('First')} ${r.first}${r.last ? ` · ${tr('Last')} ${r.last}` : ''}` : tr('Timetable not loaded')}</Tag>{r.headway ? <Tag>{r.headway}</Tag> : null}</Row></View>
    {live && (live.status === 'LIVE'
      ? <Ribbon live><T size={13.5} color={C.liveInk}><T w="bold" size={13.5} color={C.liveInk}>{live.count === 0 ? tr('No buses on this route are reporting right now') : `${live.count} ${tr('buses reporting live now')}`}</T>{live.feedAgeS != null ? ` · ${tr('updated')} ${live.feedAgeS}s ${tr('ago')}` : ''}</T></Ribbon>
      : <Ribbon>{tr('Live positions are not available right now. Showing the timetable only.')}</Ribbon>)}
    {r.note ? <Ribbon>{r.note}</Ribbon> : null}
    <Row><Pill flex label={tr('Outbound')} on={dir === 0} onPress={() => setDir(0)} /><Pill flex label={tr('Return')} on={dir === 1} onPress={() => setDir(1)} /></Row>
    <Sec right={<Chip s={r.stopsStatus}>{r.stopsStatus === 'UNVERIFIED' ? tr('Order unverified') : tr('Unavailable')}</Chip>}>{tr('Stops')}</Sec>
    <View>{stops.map((s, i) => { const key = /depot/i.test(s) || /ISBT/.test(s); return <Pressable key={s + i} accessibilityRole="button" accessibilityLabel={s} onPress={() => push({ name: 'stop', id: s })} style={{ paddingVertical: 9, paddingLeft: 40, minHeight: 52, justifyContent: 'center' }}>
      {i < stops.length - 1 && <View style={{ position: 'absolute', left: 11, top: 30, bottom: -22, width: 2, backgroundColor: C.chip }} />}
      <View style={{ position: 'absolute', left: 4, top: 13, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: key ? C.amber : C.ink, backgroundColor: key ? C.amber : '#fff' }} />
      <T w="bold">{s}</T><Muted>{i === 0 ? 'Start' : i === stops.length - 1 ? 'End' : ''}</Muted></Pressable> })}</View>
    <Btn alt label={tr('Map view')} onPress={() => push({ name: 'routemap', id: r.id })} icon={<MapIcon size={18} color={C.ink} />} />
    {d && <Card style={{ padding: 12 }} onPress={() => push({ name: 'depot', id: d.id })}><Row style={{ gap: 12 }}><Thumb img={d.img} /><View style={{ flex: 1 }}><Label>{tr('Depot')}</Label><T w="bold">{nm(d, lang)}</T><Muted>{linkLabel(r, tr)}</Muted></View><Chev /></Row></Card>}
  </HeroPage>
}
export function RouteMap({ id }: { id: string }) {
  const { push } = useNav(); const { tr } = useS(); const r = routeById(id)!; const n = r.stops.length; const H = 90 + n * 70
  return <View style={{ flex: 1 }}><AppBar title={`Route ${r.id} · map`} /><Page top={false}>
    <Card><Svg viewBox={`0 0 340 ${H}`} width="100%" height={H * 0.95}><Path d={r.stops.map((_, i) => `${i ? 'L' : 'M'}${60 + (i % 2) * 120} ${40 + i * 70}`).join(' ')} fill="none" stroke="#0E0E10" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
      {r.stops.map((s, i) => <G key={s + i} onPress={() => push({ name: 'stop', id: s })}><Circle cx={60 + (i % 2) * 120} cy={40 + i * 70} r={11} fill={i === 0 || i === n - 1 ? '#E8780C' : '#fff'} stroke="#0E0E10" strokeWidth={3} /><SvgText x={60 + (i % 2) * 120 + 18} y={40 + i * 70 + 5} fontSize={14} fontWeight="600" fill="#0E0E10">{s}</SvgText></G>)}</Svg></Card>
    <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('Schematic, not to scale.')} </T>{tr('A real map and live bus positions need the map provider and the OTD real-time feed.')}</T></Ribbon></Page></View>
}

/* 8 Stop */
export function StopDetail({ name }: { name: string }) {
  const { openSheet } = useNav(); const { tr } = useS(); const rs = stopRoutes(name)
  return <HeroPage hero={<Hero img={stopImg(name)} height={230} right={<SaveBtn kind="stop" id={name} />} bottomLeft={<View><T size={12} w="bold" color="rgba(255,255,255,0.85)" style={{ letterSpacing: 0.5, textTransform: 'uppercase' }}>{tr('Bus stop')}</T><T w="bold" size={23} color="#fff" h>{name}</T></View>} />}>
    <Soft><Row><Clock size={18} color={C.ink} /><T w="bold">{tr('Next buses')}</T><View style={{ flex: 1 }} /><Chip s="UNAVAILABLE">{tr('No live feed')}</Chip></Row><Muted style={{ marginTop: 8 }}>{tr('A countdown appears only when a real-time feed is active. Until then, see each route’s scheduled first and last bus.')}</Muted></Soft>
    <Sec right={<Tag>{String(rs.length)}</Tag>}>{tr('Routes passing')}</Sec>
    {rs.length ? rs.slice(0, 40).map(r => <RouteRow key={r.id} r={r} />) : <Soft><Muted>{tr('No routes loaded for this stop yet.')}</Muted></Soft>}
    <Btn alt label={tr('Add photo or report a problem')} onPress={() => openSheet(<Report what={`Stop: ${name}`} />)} icon={<Camera size={18} color={C.ink} />} />
  </HeroPage>
}

/* 9 Depots / 10 Depot */
export function Depots() {
  const { tr, lang } = useS(); const [zone, setZone] = useState('All'); const [q, setQ] = useState('')
  const list = DEPOTS.filter(d => (zone === 'All' || d.zone === zone) && (d.name + ' ' + d.hi).toLowerCase().includes(q.toLowerCase())); void lang
  return <Page><H1>{tr('Depots')}</H1>
    <Search placeholder={tr('Search depots')}><SearchIcon size={20} color={C.ink2} /><TextInput value={q} onChangeText={setQ} placeholder={tr('Search depots')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Search depots')} style={{ flex: 1, fontSize: 15, color: C.ink, minHeight: 48 }} /></Search>
    <Pills>{['All', 'South', 'West', 'East'].map(z => <Pill key={z} label={tr(z)} on={zone === z} onPress={() => setZone(z)} />)}</Pills>
    {list.map(d => <DepotCard key={d.id} d={d} />)}{!list.length && <Soft><T>{tr('No depots match.')}</T></Soft>}
    <Muted>{tr('Showing 4 depots so far. More are added as each depot’s details are confirmed.')}</Muted></Page>
}
export function DepotDetail({ id }: { id: string }) {
  const { push, openSheet } = useNav(); const { tr, lang } = useS(); const d = depotById(id)!; const rs = ROUTES.filter(r => r.depotId === d.id)
  return <HeroPage hero={<Hero img={d.img} right={<SaveBtn kind="depot" id={d.id} />} bottomLeft={<Illustrative />} bottomRight={<WPill>{d.operator}</WPill>} />}>
    <View><H1 size={27}>{nm(d, lang)}</H1><Muted size={15} style={{ marginTop: 4 }}>{nm2(d, lang)}</Muted>
      <Row style={{ marginTop: 10, flexWrap: 'wrap' }}><Tag>{`${tr(d.zone)} ${tr('zone')}`}</Tag><Tag icon={<Bus size={13} color={C.ink} />}>{`${rs.length} ${tr(rs.length === 1 ? 'route' : 'routes')}`}</Tag></Row></View>
    <HScroll>{d.gallery.map(g => <Thumb key={g} img={g} size={120} r={20} />)}</HScroll>
    <Info2 icon={<MapPin size={19} color={C.ink} />} label={tr('Address')}><T>{d.address}</T><Muted>{`${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}`}</Muted></Info2>
    <Soft style={{ gap: 16 }}><Row><Navigation size={0} /><T w="bold">{tr('Depot helpline')}</T></Row>
      {d.phones.map(p => <View key={p.number} style={{ gap: 8 }}><Row style={{ justifyContent: 'space-between' }}><Muted>{tr(p.label)}</Muted><Chip s={p.status} /></Row><CallBtn n={p.number} label={`${p.status === 'UNVERIFIED' ? tr('Unconfirmed · ') : ''}${p.number}`} /></View>)}
      {d.note ? <Ribbon>{d.note}</Ribbon> : null}
      {d.operator === 'DTC' && <Muted>{`Can’t reach the depot? ${CENTRAL.name}: ${CENTRAL.number} · Complaints (toll-free): ${CENTRAL.complaint}`}</Muted>}
      {d.operator === 'DTC' && <CallBtn alt n={CENTRAL.number} label="Call DTC helpline" />}</Soft>
    {d.id === 'noida-upsrtc' && <Btn label={tr('Noida → Aligarh')} onPress={() => push({ name: 'aligarh' })} icon={<Sparkles size={18} color="#fff" />} />}
    <Sec right={<Chip s="UNVERIFIED">{d.id === 'noida-upsrtc' ? 'Sample' : 'Serves depot stop'}</Chip>}>{tr('Buses at this depot')}</Sec>
    <Muted>{d.id === 'noida-upsrtc' ? 'Outstation services from this depot. Booking sites disagree on timings, so we show them side by side.' : 'These routes call at this depot’s stop. DTC has not published which routes each depot runs, so a confirmed list is pending.'}</Muted>
    {rs.length ? rs.map(r => <RouteRow key={r.id} r={r} />) : <Soft><Muted>{tr('No routes loaded yet.')}</Muted></Soft>}
    {d.id === 'noida-upsrtc' && <Card><T w="bold" size={17}>{tr('Buses to Aligarh: what sources say')}</T>
      <View style={{ marginTop: 8 }}>{[{ src: tr('Source'), first: tr('First'), last: tr('Last'), buses: tr('Buses') }, ...ALIGARH_SOURCES].map((s, i) => <Row key={s.src} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>{[s.src, s.first, s.last, s.buses].map((c, j) => <T key={j} size={13} w={i === 0 ? 'bold' : 'regular'} style={{ flex: j === 0 ? 1.2 : 1 }}>{c}</T>)}</Row>)}</View>
      <Muted style={{ marginTop: 8 }}>{tr('Snapshots of public listings, Aug–Nov 2026. Call the depot before you travel.')}</Muted></Card>}
    <Btn alt label={tr('Add photo or report a problem')} onPress={() => openSheet(<Report what={`Depot: ${d.name}`} />)} icon={<Camera size={18} color={C.ink} />} />
    <Btn alt label={tr('How we label data')} onPress={() => push({ name: 'about' })} icon={<Info size={18} color={C.ink} />} />
  </HeroPage>
}

function Report({ what }: { what: string }) {
  const { closeSheet } = useNav(); const { tr, showToast } = useS(); const [txt, setTxt] = useState(''); const [kind, setKind] = useState('Photo'); const [sent, setSent] = useState(false)
  if (sent) return <View style={{ gap: 12 }}><SheetTitle>{tr('Submission received')}</SheetTitle><T><T w="bold">{what}</T>{`\n${tr('Thanks. Your submission is now')} `}<T w="bold">{tr('pending review')}</T>{`. ${tr('Nothing is published until a moderator approves it.')}`}</T><Soft><Muted>{tr('Received → Pending review → Approved / Rejected')}</Muted></Soft><Btn label={tr('Done')} onPress={closeSheet} /></View>
  return <View style={{ gap: 14 }}><SheetTitle>{what}</SheetTitle><Row>{[['Photo', Camera], ['Wrong info', Flag], ['Missing stop', MapPin]].map(([k]) => <Pill key={k as string} label={tr(k as string)} on={kind === k} onPress={() => setKind(k as string)} />)}</Row>
    {kind === 'Photo' && <Row><View style={{ flex: 1 }}><Btn alt label={tr('Camera')} onPress={() => {}} icon={<Camera size={18} color={C.ink} />} /></View><View style={{ flex: 1 }}><Btn alt label={tr('Gallery')} onPress={() => {}} icon={<ImageIcon size={18} color={C.ink} />} /></View></Row>}
    <TextInput multiline value={txt} onChangeText={setTxt} placeholder={tr('What should we know?')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Details')} style={{ backgroundColor: C.soft, borderRadius: 18, padding: 14, minHeight: 100, textAlignVertical: 'top', fontSize: 15, color: C.ink }} />
    <Btn label={tr('Submit for review')} disabled={!txt.trim()} onPress={() => { setSent(true); showToast(tr('Submission received')) }} /></View>
}

/* Noida → Aligarh (real departures when connected) */
const istNow = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); const g = (t: string) => +(p.find(x => x.type === t)?.value ?? 0); return (g('hour') % 24) * 3600 + g('minute') * 60 }
export function Aligarh() {
  const { tr } = useS(); const { push } = useNav(); const [res, setRes] = useState<OutResult | null | undefined>(undefined); const [fromNow, setFromNow] = useState(true)
  useEffect(() => { let on = true; outstationFor('noida', 'aligarh').then(r => on && setRes(r)); return () => { on = false } }, [])
  const now = istNow(); const all = res?.departures ?? []; const list = fromNow ? all.filter(x => x.departS >= now) : all; const first = list.find(x => !x.suspect) ?? list[0]
  const dur = (x: OutDep) => (x.durationMin != null && !x.suspect ? ` · ${Math.floor(x.durationMin / 60)}h ${x.durationMin % 60}m` : '')
  return <View style={{ flex: 1 }}><AppBar title={tr('Noida → Aligarh')} /><Page top={false}>
    <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('Unofficial timetable.')} </T>{tr('Rebuilt by reclaim.city from UPSRTC route data. Confirm with the depot before you travel.')}</T></Ribbon>
    {res === undefined && <Soft><T color={C.ink2}>…</T></Soft>}
    {res === null && <Card><T w="bold">{tr('Departures need the API.')}</T><Muted>{tr('Connect the app to the server to see every Noida to Aligarh departure.')}</Muted></Card>}
    {res && first && <ImgCard img="station-blue" height={170} label={`${first.time}`} top={<WPill icon={<Sparkles size={14} color={C.ink} />}>{fromNow ? tr('Next bus') : tr('Earliest bus')}</WPill>}><T w="bold" size={21} color="#fff" h>{`${first.time} · ${tr('Bus')} ${first.route}`}</T><T color="rgba(255,255,255,0.9)">{title(first.boardAt) + dur(first)}</T></ImgCard>}
    {res && <><Row><Pill flex label={tr('From now')} on={fromNow} onPress={() => setFromNow(true)} /><Pill flex label={tr('All day')} on={!fromNow} onPress={() => setFromNow(false)} /></Row>
      <Sec right={<Chip s="UNVERIFIED" />}>{`${list.length} ${tr('departures')}`}</Sec>
      {list.length === 0 ? <Card><T>{tr('No more departures listed for today.')}</T></Card> : list.slice(0, 80).map((x, i) => <Card key={i} style={{ padding: 14 }}><Row style={{ gap: 12, alignItems: 'flex-start' }}>
        <View style={{ minWidth: 62 }}><T w="bold" size={20}>{x.time}</T>{x.nextDay ? <Muted size={11.5}>{tr('after midnight')}</Muted> : null}</View>
        <View style={{ flex: 1, gap: 4 }}><Row style={{ flexWrap: 'wrap' }}><Board id={x.route} />{x.suspect && <Chip s="UNVERIFIED">{tr('Check this time')}</Chip>}</Row><T w="semi">{`${title(x.boardAt)} → ${title(x.arriveStop)}`}</T>
          <Muted>{`${tr('Bus goes on to')} ${title(x.headsign ?? x.routeName)}${x.arriveTime ? ` · ${tr('arrives about')} ${x.arriveTime}${x.arriveNextDay ? ' (+1)' : ''}` : ''}${dur(x)}`}</Muted></View></Row></Card>)}
      {list.length > 80 && <Muted>{tr('Showing the first 80. Switch to the depot helpline for the rest.')}</Muted>}</>}
    <Btn alt label={tr('Depot details and helpline')} onPress={() => push({ name: 'depot', id: 'noida-upsrtc' })} icon={<Building2 size={18} color={C.ink} />} />
  </Page></View>
}

/* 11 Saved */
export function Saved() {
  const { push, goto } = useNav(); const { tr, lang, saved, toggleSaved, setSeg } = useS(); const [seg, setS] = useState<'route' | 'stop' | 'depot'>('route'); const items = saved.filter(s => s.kind === seg)
  return <Page><H1>{tr('Saved')}</H1>
    <Pills>{(['route', 'stop', 'depot'] as const).map(s => <Pill key={s} label={tr(s[0].toUpperCase() + s.slice(1) + 's')} on={seg === s} onPress={() => setS(s)} />)}</Pills>
    <Muted>{tr('Stored on this phone only.')}</Muted>
    {items.length ? items.map(i => { const r = i.kind === 'route' ? routeById(i.id) : null; const d = i.kind === 'depot' ? depotById(i.id) : null; const pic = r?.img ?? d?.img ?? stopImg(i.id)
      return <Row key={i.id} style={{ gap: 8 }}><View style={{ flex: 1 }}><Card style={{ padding: 10 }} onPress={() => push(i.kind === 'route' ? { name: 'route', id: i.id } : i.kind === 'stop' ? { name: 'stop', id: i.id } : { name: 'depot', id: i.id })}>
        <Row style={{ gap: 12 }}><Thumb img={pic} size={56} />{r ? <View style={{ flex: 1 }}><Board id={r.id} /><T w="semi" lines={1} style={{ marginTop: 4 }}>{`${r.from} → ${r.to}`}</T></View> : <T w="bold" style={{ flex: 1 }}>{d ? nm(d, lang) : i.id}</T>}</Row></Card></View>
        <IconBtn label={tr('Remove')} onPress={() => toggleSaved(i)} icon={<X size={18} color={C.ink} />} /></Row> }) :
      <Soft style={{ alignItems: 'center', padding: 28 }}><Thumb img="stop-shelter" size={90} r={24} /><T w="bold" style={{ marginTop: 12 }}>{`No saved ${seg === 'route' ? 'lines' : seg + 's'} yet`}</T><Muted style={{ textAlign: 'center', marginVertical: 6 }}>{`Tap the heart on any ${seg} to keep it here.`}</Muted>
        <Btn small label={tr('Explore')} onPress={() => { setSeg('routes'); goto(seg === 'depot' ? 'depots' : 'explore') }} icon={<Compass size={16} color="#fff" />} /></Soft>}
  </Page>
}

/* 12 Profile / 13 About */
export function Profile() {
  const { push } = useNav(); const { tr, lang, setLang, size, setSize } = useS()
  return <Page><H1>{tr('Profile')}</H1>
    <ImgCard img="bus-step" height={150} label={tr('Commuter')}><T w="bold" size={18} color="#fff">{tr('Commuter')}</T><T color="rgba(255,255,255,0.9)">{tr('Delhi NCR · Guest')}</T></ImgCard>
    <Card><Row style={{ marginBottom: 10 }}><Languages size={18} color={C.ink} /><T w="bold">{tr('Language · भाषा')}</T></Row><Row><Pill flex label={tr('English')} on={lang === 'en'} onPress={() => setLang('en')} /><Pill flex label="हिन्दी" on={lang === 'hi'} onPress={() => setLang('hi')} /></Row></Card>
    <Card><T w="semi" style={{ marginBottom: 10 }}>{tr('Text size')}</T><Row>{([[1, 'Normal'], [1.15, 'Large'], [1.3, 'Largest']] as const).map(([v, l]) => <Pill key={v} flex label={tr(l)} on={size === v} onPress={() => setSize(v)} />)}</Row></Card>
    <Card onPress={() => push({ name: 'about' })}><Row style={{ gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Info size={19} color={C.ink} /></View><View style={{ flex: 1 }}><T w="bold">{tr('About & data labels')}</T><Muted>{tr('What Live, Scheduled, Unverified and Unavailable mean')}</Muted></View><Chev /></Row></Card>
  </Page>
}
export function About() {
  const { tr } = useS()
  return <View style={{ flex: 1 }}><AppBar title={tr('About YatraSetu')} /><Page top={false}>
    <Card><T w="bold" size={17}>{tr('How we label data')}</T>{([['LIVE', 'A real-time feed, under 10 seconds old.'], ['SCHEDULED', 'A published timetable. Not an observation.'], ['UNVERIFIED', 'A sample or a conflict between sources.'], ['UNAVAILABLE', 'We could not get it, and we will not guess.']] as const).map(([s, t]) => <Row key={s} style={{ marginTop: 12, alignItems: 'flex-start' }}><Chip s={s} /><T style={{ flex: 1 }}>{t}</T></Row>)}</Card>
    <Card><Row><T w="bold">{tr('Data in use')}</T><View style={{ flex: 1 }} /><Chip s={DATA.mode === 'api' ? (DATA.verified ? 'SCHEDULED' : 'UNVERIFIED') : 'UNVERIFIED'}>{tr(DATA.mode === 'api' ? 'From API' : DATA.mode === 'cache' ? 'Saved copy' : 'Bundled sample')}</Chip></Row>
      <Muted style={{ marginTop: 6 }}>{DATA.sourceName}{DATA.mode !== 'sample' ? ` · ${DATA.apiBase}` : ''}</Muted></Card>
    <Soft><T w="bold">{tr('Prototype data')}</T><Muted style={{ marginTop: 6 }}>{tr('A portfolio prototype built from public information. Depot helplines come from DTC. Routes and stops are samples. No bus is shown as live. Photos are illustrative images from the design file, not the real depots.')}</Muted></Soft></Page></View>
}
