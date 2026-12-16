import React, { useEffect, useState } from 'react'
import { Linking, ScrollView, TextInput, View, Pressable } from 'react-native'
import { Building2, Info, Phone, Radio, Search as SearchIcon, Sparkles } from 'lucide-react-native'
import { CENTRAL, DATA, DEPOTS, ROUTES, depotById, liveFor, outstationFor, routeById, search, type Depot, type Live, type OutDep, type OutResult } from '../../shared/core'
import { Bar, Board, Btn, Card, Chip, Hero, ImgCard, Pill, T } from './ui'
import { useS } from './store'
import { useNav } from './nav'
import { C, R } from './theme'

const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
const call = (n: string) => Linking.openURL(`tel:${n.replace(/[^+\d]/g, '')}`)
const Notice = ({ children, tone = 'amber' }: { children: React.ReactNode; tone?: 'amber' | 'live' }) =>
  <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, backgroundColor: tone === 'live' ? C.liveSoft : C.amberSoft, borderRadius: 18, padding: 12 }}>
    {tone === 'live' ? <Radio size={18} color={C.liveInk} /> : <Info size={18} color={C.amberInk} />}<View style={{ flex: 1 }}>{children}</View></View>
const Sec = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T bold size={19}>{children}</T>{right}</View>
const Page = ({ children }: { children: React.ReactNode }) => <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>{children}</ScrollView>
const depotName = (d: Depot, lang: string) => (lang === 'hi' ? d.hi : d.name)

export function Home() {
  const { tr, lang } = useS(); const { push, setTab } = useNav()
  return <Page>
    <View><T size={14} color={C.ink2}>{tr('Delhi NCR')}</T><T bold size={28}>{tr('Where to?')}</T></View>
    <Pressable accessibilityRole="search" accessibilityLabel={tr('Search')} onPress={() => setTab('search')} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: C.soft, borderRadius: R.pill, paddingHorizontal: 18, minHeight: 52 }}>
      <SearchIcon size={20} color={C.ink2} /><T color={C.ink2}>{tr('Bus number, stop or depot')}</T></Pressable>
    {DATA.mode === 'cache' && <Notice><T size={13} color={C.amberInk}>{tr('Offline.')} {tr('Showing the copy saved on this phone.')}</T></Notice>}
    <ImgCard img="station-blue" height={190} tag={tr('Popular trip')} title={tr('Earliest bus to Aligarh')} sub={tr('From Noida · see every departure')} onPress={() => push({ name: 'aligarh' })} />
    <Sec>{tr('Depots')}</Sec>
    {DEPOTS.map(d => <ImgCard key={d.id} img={d.img} height={150} tag={d.operator} title={depotName(d, lang)} sub={d.address} onPress={() => push({ name: 'depot', id: d.id })} />)}
  </Page>
}

export function Depots() {
  const { tr, lang } = useS(); const { push } = useNav()
  return <Page><T bold size={28}>{tr('Depots')}</T>{DEPOTS.map(d => <ImgCard key={d.id} img={d.img} height={160} tag={d.zone} title={depotName(d, lang)} sub={d.address} onPress={() => push({ name: 'depot', id: d.id })} />)}</Page>
}

export function DepotDetail({ id }: { id: string }) {
  const { tr, lang } = useS(); const { push } = useNav(); const d = depotById(id)!; const routes = ROUTES.filter(r => r.depotId === d.id)
  return <View style={{ flex: 1 }}><Bar title={depotName(d, lang)} /><Page>
    <Hero img={d.img} />
    <View style={{ gap: 4 }}><T bold size={22}>{depotName(d, lang)}</T><T color={C.ink2}>{d.address}</T></View>
    {d.note && <Notice><T size={13.5} color={C.amberInk}>{d.note}</T></Notice>}
    <Sec>{tr('Helpline')}</Sec>
    {d.phones.map(p => <Card key={p.number}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, gap: 6 }}><T bold="semi">{p.label}</T><Chip s={p.status} /></View>
      <Btn label={p.number} onPress={() => call(p.number)} icon={<Phone size={16} color="#fff" />} /></View></Card>)}
    {d.operator === 'DTC' && <Btn alt label={`${CENTRAL.name}: ${CENTRAL.number}`} onPress={() => call(CENTRAL.number)} icon={<Phone size={16} color={C.ink} />} />}
    {d.id === 'noida-upsrtc' && <Btn label={tr('Noida → Aligarh')} onPress={() => push({ name: 'aligarh' })} />}
    <Sec right={<Chip s="UNVERIFIED" text="Link unverified" />}>{tr('Buses')}</Sec>
    {routes.length === 0 ? <T color={C.ink2}>{tr('No routes are linked to this depot yet.')}</T> : routes.map(r => <Card key={r.id} onPress={() => push({ name: 'route', id: r.id })} label={`${r.id}, ${r.from} to ${r.to}`}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Board id={r.id} /><View style={{ flex: 1 }}><T bold="semi">{r.from} → {r.to}</T>{r.first && <T size={13} color={C.ink2}>{r.first} – {r.last}</T>}</View></View></Card>)}
  </Page></View>
}

export function RouteDetail({ id }: { id: string }) {
  const { tr } = useS(); const { push } = useNav(); const r = routeById(id)!; const [live, setLive] = useState<Live | null>(null); const d = depotById(r.depotId)
  useEffect(() => { let on = true; const go = () => liveFor(r.id).then(v => on && setLive(v)); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t) } }, [r.id])
  return <View style={{ flex: 1 }}><Bar title={`${tr('Bus')} ${r.id}`} /><Page>
    <Hero img={r.img}><Board id={r.id} big /></Hero>
    <T bold size={22}>{r.from} → {r.to}</T>
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Chip s={r.timesStatus} />{r.first && <T color={C.ink2}>{r.first} – {r.last}</T>}</View>
    {live && (live.status === 'LIVE'
      ? <Notice tone="live"><T bold="semi" color={C.liveInk}>{live.count === 0 ? tr('No buses on this route are reporting right now') : `${live.count} ${tr('buses reporting live now')}`}</T></Notice>
      : <Notice><T size={13.5} color={C.amberInk}>{tr('Live positions are not available right now. Showing the timetable only.')}</T></Notice>)}
    {r.note && <Notice><T size={13.5} color={C.amberInk}>{r.note}</T></Notice>}
    <Sec right={<Chip s={r.stopsStatus} />}>{tr('Stops')}</Sec>
    <View accessibilityRole="list">{r.stops.map((s, i) => <View key={s + i} style={{ flexDirection: 'row', gap: 12, minHeight: 44, alignItems: 'center' }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: C.ink }} /><T bold="semi" style={{ flex: 1 }}>{s}</T></View>)}</View>
    {d && <Card onPress={() => push({ name: 'depot', id: d.id })}><T size={12} color={C.ink2}>{tr('Depot')}</T><T bold="semi">{d.name}</T></Card>}
  </Page></View>
}

const istNow = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); const g = (t: string) => +(p.find(x => x.type === t)?.value ?? 0); return (g('hour') % 24) * 3600 + g('minute') * 60 }
export function Aligarh() {
  const { tr } = useS(); const { push } = useNav(); const [res, setRes] = useState<OutResult | null | undefined>(undefined); const [fromNow, setFromNow] = useState(true)
  useEffect(() => { let on = true; outstationFor('noida', 'aligarh').then(r => on && setRes(r)); return () => { on = false } }, [])
  const now = istNow(); const all = res?.departures ?? []; const list = fromNow ? all.filter(x => x.departS >= now) : all; const first = list.find(x => !x.suspect) ?? list[0]
  const dur = (x: OutDep) => (x.durationMin != null && !x.suspect ? ` · ${Math.floor(x.durationMin / 60)}h ${x.durationMin % 60}m` : '')
  return <View style={{ flex: 1 }}><Bar title={tr('Noida → Aligarh')} /><Page>
    <Notice><T size={13.5} color={C.amberInk}><T bold size={13.5} color={C.amberInk}>{tr('Unofficial timetable.')} </T>{tr('Rebuilt by reclaim.city from UPSRTC route data. Confirm with the depot before you travel.')}</T></Notice>
    {res === undefined && <T color={C.ink2}>…</T>}
    {res === null && <Card><T bold>{tr('Departures need the API.')}</T><T color={C.ink2}>{tr('Connect the app to the server to see every Noida to Aligarh departure.')}</T></Card>}
    {res && first && <ImgCard img="station-blue" height={170} tag={fromNow ? tr('Next bus') : tr('Earliest bus')} title={`${first.time} · ${tr('Bus')} ${first.route}`} sub={title(first.boardAt) + dur(first)} />}
    {res && <>
      <View style={{ flexDirection: 'row', gap: 10 }}><Pill label={tr('From now')} on={fromNow} onPress={() => setFromNow(true)} /><Pill label={tr('All day')} on={!fromNow} onPress={() => setFromNow(false)} /></View>
      <Sec right={<Chip s="UNVERIFIED" />}>{`${list.length} ${tr('departures')}`}</Sec>
      {list.length === 0 ? <Card><T>{tr('No more departures listed for today.')}</T></Card> : list.slice(0, 80).map((x, i) => <Card key={i}><View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ minWidth: 62 }}><T bold size={20}>{x.time}</T>{x.nextDay && <T size={11.5} color={C.ink2}>{tr('after midnight')}</T>}</View>
        <View style={{ flex: 1, gap: 4 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><Board id={x.route} />{x.suspect && <Chip s="UNVERIFIED" text="Check this time" />}</View>
          <T bold="semi">{title(x.boardAt)} → {title(x.arriveStop)}</T>
          <T size={13} color={C.ink2}>{tr('Bus goes on to')} {title(x.headsign ?? x.routeName)}{x.arriveTime ? ` · ${tr('arrives about')} ${x.arriveTime}${x.arriveNextDay ? ' (+1)' : ''}` : ''}{dur(x)}</T></View></View></Card>)}
      {list.length > 80 && <T color={C.ink2}>{tr('Showing the first 80. Switch to the depot helpline for the rest.')}</T>}</>}
    <Btn alt label={tr('Depot details and helpline')} onPress={() => push({ name: 'depot', id: 'noida-upsrtc' })} icon={<Building2 size={18} color={C.ink} />} />
  </Page></View>
}

export function Search() {
  const { tr } = useS(); const { push } = useNav(); const [q, setQ] = useState(''); const hits = search(q)
  return <Page><T bold size={28}>{tr('Search')}</T>
    <TextInput accessibilityLabel={tr('Search')} value={q} onChangeText={setQ} placeholder={tr('Bus number, stop or depot')} placeholderTextColor={C.ink2} autoCorrect={false}
      style={{ backgroundColor: C.soft, borderRadius: R.pill, paddingHorizontal: 18, minHeight: 52, fontSize: 16, color: C.ink }} />
    {q.trim() && hits.length === 0 && <T color={C.ink2}>{tr('Nothing found. Check the spelling or try a nearby stop.')}</T>}
    {hits.map(h => <Card key={h.kind + h.id} label={`${h.title}, ${h.sub}`} onPress={() => push(h.kind === 'route' ? { name: 'route', id: h.id } : h.kind === 'depot' ? { name: 'depot', id: h.id } : h.id === 'noida-upsrtc' ? { name: 'aligarh' } : { name: 'stop', id: h.title })}>
      <T bold="semi">{h.title}</T><T size={13} color={C.ink2}>{h.sub}</T></Card>)}
  </Page>
}

export function Profile() {
  const { tr, lang, setLang, size, setSize } = useS()
  return <Page><T bold size={28}>{tr('Profile')}</T>
    <Card><T bold="semi">{tr('Language')}</T><View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Pill label="English" on={lang === 'en'} onPress={() => setLang('en')} /><Pill label="हिन्दी" on={lang === 'hi'} onPress={() => setLang('hi')} /></View></Card>
    <Card><T bold="semi">{tr('Text size')}</T><View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>{([[1, 'Normal'], [1.15, 'Large'], [1.3, 'Largest']] as const).map(([v, l]) => <Pill key={v} label={tr(l)} on={size === v} onPress={() => setSize(v)} />)}</View></Card>
    <Card><T bold="semi">{tr('Data in use')}</T><T color={C.ink2}>{DATA.sourceName}</T><View style={{ marginTop: 8 }}><Chip s={DATA.mode === 'api' ? 'SCHEDULED' : 'UNVERIFIED'} text={DATA.mode === 'api' ? 'Connected to server' : DATA.mode === 'cache' ? 'Saved copy' : 'Sample data'} /></View></Card>
    <Notice><T size={13.5} color={C.amberInk}>{tr('Nothing here is shown as live unless a fresh live feed says so.')}</T></Notice>
  </Page>
}
export const Sparkle = Sparkles
