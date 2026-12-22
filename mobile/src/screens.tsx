import { useEffect, useState } from 'react'
import { ImageBackground, Pressable, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Location from 'expo-location'
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg'
import { Building2, Bus, Camera, Clock, Compass, Flag, Image as ImageIcon, Languages, MapPin, Map as MapIcon, Navigation, Sparkles, X } from 'lucide-react-native'
import { DATA, depotById, liveFor, outstationFor, routeById, stopImg, stopRoutes, type Live, type OutDep, type OutResult } from '../../shared/core'
import { AppBar, Board, Btn, Card, Chev, Chip, IconBtn, Label, Muted, Pill, Pills, Ribbon, RouteRow, SaveBtn, Sec, SheetTitle, Soft, Tag, Thumb, T, H1, Row, WPill, ImgCard, linkLabel } from './ui'
import { imgSrc } from './images'
import { HeroPage, Page } from './parts'
import { HeroCard, HeroPill, HeroShell } from './art'
import { useS, nm } from './store'
import { useNav } from './nav'
import { C } from './theme'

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

/* 6 Route / 7 Map */
export function RouteDetail({ id }: { id: string }) {
  const { push } = useNav(); const { tr, lang } = useS(); const r = routeById(id)!; const d = depotById(r.depotId); const [dir, setDir] = useState(0); const stops = dir ? [...r.stops].reverse() : r.stops
  const [live, setLive] = useState<Live | null>(null)
  useEffect(() => { let on = true; const go = () => liveFor(r.id).then(v => on && setLive(v)); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t) } }, [r.id])
  return <HeroPage hero={<HeroShell right={<SaveBtn kind="route" id={r.id} />}><HeroCard kind="route" eyebrow={tr('Bus route')} title={`${r.from} ⇄ ${r.to}`} top={<><HeroPill><T w="bold" size={16} color="#1D5FEA">{r.id}</T></HeroPill><HeroPill tone="glass">{r.operator}</HeroPill></>} topRight={live?.status === 'LIVE' ? <HeroPill tone="glass" dot="#3DDC97">{tr('Live')}</HeroPill> : <HeroPill tone="glass">{tr('Schedule only')}</HeroPill>} bottomRight={r.headway ? <HeroPill>{r.headway.replace(/^about every /i, 'Every ')}</HeroPill> : r.first ? <HeroPill>{`${tr('First')} ${r.first}`}</HeroPill> : undefined} /></HeroShell>}>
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
  const { openSheet, push } = useNav(); const { tr, requireAuth } = useS(); const rs = stopRoutes(name)
  return <HeroPage hero={<HeroShell right={<SaveBtn kind="stop" id={name} />}><HeroCard kind="stop" title={name} subtitle={`${rs.length} ${tr(rs.length === 1 ? 'route stops here' : 'routes stop here')}`} note={tr('Illustrative artwork')} top={<HeroPill><Bus size={16} color="#1D5FEA" /> {tr('Bus stop')}</HeroPill>} topRight={<HeroPill tone="dark">{tr('No live feed')}</HeroPill>} bottomRight={<HeroPill>{`${rs.length} ${tr(rs.length === 1 ? 'route' : 'routes')}`}</HeroPill>} /></HeroShell>}>
    <View style={{ gap: 4 }}><Label>{tr('Bus stop')}</Label><H1 size={25}>{name}</H1><Row style={{ marginTop: 4 }}><Tag>{`${rs.length} ${tr(rs.length === 1 ? 'route' : 'routes')}`}</Tag><Tag>{tr('Photos are community shared')}</Tag></Row></View>
    <Soft><Row><Clock size={18} color={C.ink} /><T w="bold">{tr('Next buses')}</T><View style={{ flex: 1 }} /><Chip s="UNAVAILABLE">{tr('No live feed')}</Chip></Row><Muted style={{ marginTop: 8 }}>{tr('A countdown appears only when a real-time feed is active. Until then, see each route’s scheduled first and last bus.')}</Muted></Soft>
    <Sec right={<Tag>{String(rs.length)}</Tag>}>{tr('Routes passing')}</Sec>
    {rs.length ? rs.slice(0, 40).map(r => <RouteRow key={r.id} r={r} />) : <Soft><Muted>{tr('No routes loaded for this stop yet.')}</Muted></Soft>}
    <Sec right={<T w="semi" size={14} color={C.blue} onPress={() => push({ name: 'media', id: `stop:${name}` })}>{tr('View all')}</T>}>{tr('Photos & videos')}</Sec>
    <Row><Thumb img={stopImg(name)} size={110} r={20} /><View style={{ flex: 1, gap: 8 }}><Muted>{tr('See what it looks like in real life. Visited recently? Help fellow commuters.')}</Muted><Btn small alt label={tr('Share media')} onPress={() => requireAuth(() => push({ name: 'upload', id: `stop:${name}` }))} icon={<Camera size={16} color={C.ink} />} /></View></Row>
    <Btn alt label={tr('Report a problem with this stop')} onPress={() => openSheet(<Report what={`Stop: ${name}`} />)} />
  </HeroPage>
}

export function Report({ what }: { what: string }) {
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
export function About() {
  const { tr } = useS()
  return <View style={{ flex: 1 }}><AppBar title={tr('About YatraSetu')} /><Page top={false}>
    <Card><T w="bold" size={17}>{tr('How we label data')}</T>{([['LIVE', 'A real-time feed, under 10 seconds old.'], ['SCHEDULED', 'A published timetable. Not an observation.'], ['UNVERIFIED', 'A sample or a conflict between sources.'], ['UNAVAILABLE', 'We could not get it, and we will not guess.']] as const).map(([s, t]) => <Row key={s} style={{ marginTop: 12, alignItems: 'flex-start' }}><Chip s={s} /><T style={{ flex: 1 }}>{t}</T></Row>)}</Card>
    <Card><Row><T w="bold">{tr('Data in use')}</T><View style={{ flex: 1 }} /><Chip s={DATA.mode === 'api' ? (DATA.verified ? 'SCHEDULED' : 'UNVERIFIED') : 'UNVERIFIED'}>{tr(DATA.mode === 'api' ? 'From API' : DATA.mode === 'cache' ? 'Saved copy' : 'Bundled sample')}</Chip></Row>
      <Muted style={{ marginTop: 6 }}>{DATA.sourceName}{DATA.mode !== 'sample' ? ` · ${DATA.apiBase}` : ''}</Muted></Card>
    <Soft><T w="bold">{tr('Prototype data')}</T><Muted style={{ marginTop: 6 }}>{tr('A portfolio prototype built from public information. Depot helplines come from DTC. Routes and stops are samples. No bus is shown as live. Photos are illustrative images from the design file, not the real depots.')}</Muted></Soft></Page></View>
}
