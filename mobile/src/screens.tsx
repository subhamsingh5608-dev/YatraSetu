import { useEffect, useState } from 'react'
import { ImageBackground, Pressable, ScrollView, Share, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Location from 'expo-location'
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg'
import { ArrowLeft, ArrowRight, Building2, Bus, ChevronsUpDown, Search, Share2, Camera, Clock, Compass, Flag, Image as ImageIcon, Languages, MapPin, Navigation, Sparkles, X } from 'lucide-react-native'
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
const SOURCE: Record<string, string> = { DTC: 'Delhi Open Transit Data (DTC)', DIMTS: 'Delhi Open Transit Data (DIMTS)', UPSRTC: 'reclaim.city rebuild of UPSRTC data (unofficial)' }
export function RouteDetail({ id }: { id: string }) {
  const { push, pop } = useNav(); const { tr, lang } = useS(); const r = routeById(id)!; const d = depotById(r.depotId); const ins = useSafeAreaInsets()
  const [dir, setDir] = useState(0); const [q, setQ] = useState(''); const [all, setAll] = useState(false)
  const stops = dir ? [...r.stops].reverse() : r.stops; const dest = dir ? r.from : r.to; const n = stops.length
  const mid = stops.slice(1, -1); const via = mid.length > 3 ? [mid[Math.floor(mid.length * 0.2)], mid[Math.floor(mid.length * 0.5)], mid[Math.floor(mid.length * 0.8)]] : mid
  const [live, setLive] = useState<Live | null>(null)
  useEffect(() => { let on = true; const go = () => liveFor(r.id).then(v => on && setLive(v)); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t) } }, [r.id])
  const term = q.trim().toLowerCase(); const shown = term ? stops.map((s, i) => ({ s, i })).filter(x => x.s.toLowerCase().includes(term)) : (all || n <= 7 ? stops.map((s, i) => ({ s, i })) : [0, 1, 2, 3, 4].map(i => ({ s: stops[i], i })).concat([{ s: stops[n - 1], i: n - 1 }]))
  const share = () => Share.share({ message: `${tr('Bus')} ${r.id}: ${r.from} ⇄ ${r.to}` }).catch(() => {})
  const stat = (label: string, value: string, blue?: boolean) => <View style={{ flex: 1, gap: 4 }}><Muted size={12.5}>{label}</Muted><T w={value === tr('Data not available') ? 'semi' : 'bold'} size={value === tr('Data not available') ? 14 : 19} color={blue ? C.blue : value === tr('Data not available') ? C.ink2 : C.ink} lines={2}>{value}</T></View>
  return <View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 16, gap: 16 }}>
      <Row style={{ gap: 10 }}><IconBtn label={tr('Back')} onPress={pop} icon={<ArrowLeft size={20} color={C.ink} />} />
        <View style={{ flex: 1 }}><T w="bold" size={18} lines={1}>{tr('Route Details')}</T><Muted size={13}>{`${r.from} – ${r.to}`}</Muted></View>
        <SaveBtn kind="route" id={r.id} /><IconBtn label={tr('Share')} onPress={share} icon={<Share2 size={19} color={C.ink} />} /></Row>
      <Card style={{ padding: 14, gap: 14, borderRadius: 30 }}>
        <HeroCard kind="route" eyebrow={tr('Bus route')} title={`${r.from} ⇄ ${r.to}`} top={<><HeroPill><T w="bold" size={16} color="#1D5FEA">{r.id}</T></HeroPill><HeroPill tone="glass">{r.operator}</HeroPill></>} topRight={live?.status === 'LIVE' ? <HeroPill tone="glass" dot="#3DDC97">{tr('Live')}</HeroPill> : <HeroPill tone="glass">{tr('Schedule only')}</HeroPill>} bottomRight={r.headway ? <HeroPill>{r.headway.replace(/^about every /i, 'Every ')}</HeroPill> : r.first ? <HeroPill>{`${tr('First')} ${r.first}`}</HeroPill> : undefined} />
        {via.length ? <Row style={{ flexWrap: 'wrap', gap: 8 }}>{via.map(v => <Tag key={v}>{`${tr('Via')} ${v}`}</Tag>)}</Row> : null}
        <View style={{ height: 1, backgroundColor: C.chip }} />
        <Row style={{ alignItems: 'flex-start', gap: 12 }}>{stat(tr('Total stops'), `${n} ${tr('stops')}`)}{stat(tr('Distance'), tr('Data not available'))}{stat(tr('Frequency'), r.headway ? r.headway.replace(/^about every /i, '') : tr('Data not available'), !!r.headway)}</Row>
        <View style={{ flexDirection: 'row', backgroundColor: C.soft, borderRadius: 99, padding: 4 }}>{[r.to, r.from].map((t, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: dir === i }} onPress={() => { setDir(i); setAll(false) }} style={{ flex: 1, minHeight: 46, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: dir === i ? '#fff' : 'transparent', paddingHorizontal: 8 }}><T w="semi" size={14} color={dir === i ? C.blue : C.ink2} lines={1}>{`${tr('To')} ${t}`}</T></Pressable>)}</View>
      </Card>
      {live && (live.status === 'LIVE'
        ? <Ribbon live><T size={13.5} color={C.liveInk}><T w="bold" size={13.5} color={C.liveInk}>{live.count === 0 ? tr('No buses on this route are reporting right now') : `${live.count} ${tr('buses reporting live now')}`}</T>{live.feedAgeS != null ? ` · ${tr('updated')} ${live.feedAgeS}s ${tr('ago')}` : ''}</T></Ribbon>
        : null)}
      {r.note ? <Ribbon>{r.note}</Ribbon> : null}

      <View style={{ marginTop: 6 }}><Row style={{ justifyContent: 'space-between', alignItems: 'center' }}><T w="bold" size={21}>{tr('Stops & Timeline')}</T>{live?.status === 'LIVE' ? <Chip s="LIVE">{tr('Live Tracking')}</Chip> : <Chip s={r.stopsStatus}>{r.stopsStatus === 'UNVERIFIED' ? tr('Order unverified') : tr('Unavailable')}</Chip>}</Row>
        <Muted>{`${n} ${tr('stops towards')} ${dest}`}</Muted></View>
      <Row style={{ backgroundColor: '#fff', borderRadius: 99, borderWidth: 1, borderColor: C.chip, paddingHorizontal: 16, height: 52, gap: 10 }}><Search size={19} color={C.ink2} /><TextInput value={q} onChangeText={setQ} placeholder={`${tr('Find stop on Route')} ${r.id}…`} placeholderTextColor={C.ink2} accessibilityLabel={tr('Find stop')} style={{ flex: 1, fontSize: 15, color: C.ink }} />{q ? <Pressable accessibilityLabel={tr('Clear')} onPress={() => setQ('')} hitSlop={8}><X size={18} color={C.ink2} /></Pressable> : null}</Row>
      <Card style={{ padding: 16, borderRadius: 28 }}>
        {shown.length === 0 ? <Muted>{tr('No stop matches that name.')}</Muted> : shown.map((x, k) => { const first = x.i === 0, last = x.i === n - 1, end = first || last
          return <View key={x.s + x.i}>
            <Pressable accessibilityRole="button" accessibilityLabel={x.s} onPress={() => push({ name: 'stop', id: x.s })} style={{ flexDirection: 'row', gap: 14, minHeight: 64, paddingVertical: 8 }}>
              <View style={{ width: 28, alignItems: 'center' }}>
                {k > 0 && <View style={{ position: 'absolute', top: 0, height: 14, width: 2, backgroundColor: C.chip }} />}
                {k < shown.length - 1 && <View style={{ position: 'absolute', top: 30, bottom: -16, width: 2, backgroundColor: C.chip }} />}
                <View style={{ marginTop: 6, width: end ? 28 : 14, height: end ? 28 : 14, borderRadius: 14, backgroundColor: end ? '#1D5FEA' : '#C3C9D6', alignItems: 'center', justifyContent: 'center', ...(end ? {} : { marginTop: 13 }) }}>{first ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' }} /> : last ? <Flag size={14} color="#fff" /> : null}</View></View>
              <View style={{ flex: 1, justifyContent: 'center' }}><Row style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><T w={end ? 'bold' : 'semi'} size={16} lines={2} style={{ flex: 1 }}>{x.s}</T>{end ? <View style={{ backgroundColor: '#E8F0FE', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 }}><T w="semi" size={12.5} color="#1D5FEA">{tr(first ? 'Origin' : 'Destination')}</T></View> : null}</Row></View></Pressable>
            {!term && !all && n > 7 && x.i === 4 ? <Pressable accessibilityRole="button" onPress={() => setAll(true)} style={{ marginLeft: 42, marginVertical: 6, minHeight: 48, borderRadius: 99, backgroundColor: '#EEF3FF', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}><ChevronsUpDown size={17} color="#1D5FEA" /><T w="semi" size={15} color="#1D5FEA">{`${tr('View all')} ${n} ${tr('stops')}`}</T></Pressable> : null}
          </View> })}
        {all && !term && n > 7 ? <Pressable accessibilityRole="button" onPress={() => setAll(false)} style={{ marginTop: 6, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="semi" size={14} color="#1D5FEA">{tr('Show fewer stops')}</T></Pressable> : null}
      </Card>

      <Card style={{ padding: 18, gap: 14, borderRadius: 28 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}><T w="bold" size={19}>{tr('Operating Hours & Frequency')}</T><Chip s={r.timesStatus} /></Row>
        <Row style={{ gap: 12, alignItems: 'stretch' }}>
          <Soft style={{ flex: 1, gap: 6 }}><Muted size={12.5}>{tr('Operating hours')}</Muted><T w="bold" size={16}>{r.first ? `${r.first}${r.last ? ` – ${r.last}` : ''}` : tr('Data not available')}</T></Soft>
          <Soft style={{ flex: 1, gap: 6 }}><Muted size={12.5}>{tr('Headway')}</Muted><T w="bold" size={16}>{r.headway ? r.headway.replace(/^about every /i, 'Every ') : tr('Data not available')}</T></Soft></Row>
        <Pressable accessibilityRole="button" onPress={() => push({ name: 'bus', id: r.id })} style={{ minHeight: 52, borderRadius: 99, backgroundColor: '#EEF3FF', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}><T w="semi" size={15.5} color="#1D5FEA">{tr('View full timetable')}</T><ArrowRight size={18} color="#1D5FEA" /></Pressable></Card>
      {d && <Card style={{ padding: 12 }} onPress={() => push({ name: 'depot', id: d.id })}><Row style={{ gap: 12 }}><Thumb img={d.img} /><View style={{ flex: 1 }}><Label>{tr('Depot')}</Label><T w="bold">{nm(d, lang)}</T><Muted>{linkLabel(r, tr)}</Muted></View><Chev /></Row></Card>}
      <Muted size={12.5} style={{ textAlign: 'center', paddingHorizontal: 12 }}>{`${tr('Data sourced from')} ${SOURCE[r.operator] ?? r.operator}`}</Muted>
    </View></ScrollView></View>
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
