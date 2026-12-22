import React, { createContext, useContext, useState } from 'react'
import { Image, Linking, Pressable, ScrollView, View } from 'react-native'
import * as Location from 'expo-location'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Bookmark, Bus, Building2, Check, ChevronDown, Clock, Info, MapPin, Navigation, Route as RouteIcon, Signpost } from 'lucide-react-native'
import { AREAS, DEFAULT_PLACE, ROUTES, fmtKm, type Depot, type Place, type Route } from '../../shared/core'
import { LinearGradient } from 'expo-linear-gradient'
import { imgSrc } from './images'
import { Board, Illustrative, Btn, Card, Chev, Muted, Row, SheetTitle, Soft, Tag, T, Chip } from './ui'
import { useNav } from './nav'
import { useS } from './store'
import { C } from './theme'

/* ---------- Page scaffolds ---------- */
/** True while the fixed app header is showing, so tab pages skip the status-bar padding. */
export const HeaderOn = createContext(false)
export function Page({ children, top = true }: { children: React.ReactNode; top?: boolean }) {
  const ins = useSafeAreaInsets(); const hdr = useContext(HeaderOn)
  return <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: top && !hdr ? ins.top + 16 : 8, paddingBottom: 130, gap: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView>
}
export const HeroPage = ({ hero, children }: { hero: React.ReactNode; children: React.ReactNode }) => <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>{hero}<View style={{ padding: 20, gap: 18 }}>{children}</View></ScrollView>
export const HScroll = ({ children, snap }: { children: React.ReactNode; snap?: number }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={snap} decelerationRate="fast" style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingBottom: 10 }}>{children}</ScrollView>

/* ---------- Location ---------- */
export const useAnchor = (): Place => { const { place } = useS(); return place ?? DEFAULT_PLACE }

export function LocationSheet() {
  const { closeSheet } = useNav(); const { tr, place, setPlace, setGps } = useS(); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const cur = place ?? DEFAULT_PLACE
  const useGps = async () => {
    setBusy(true); setErr('')
    try {
      const perm = await Location.requestForegroundPermissionsAsync(); if (perm.status !== 'granted') { setGps('denied'); setErr(tr('Location permission is off. Pick an area below instead.')); return }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }); setGps('granted')
      setPlace({ name: 'Current location', lat: p.coords.latitude, lng: p.coords.longitude, gps: true }); closeSheet()
    } catch { setErr(tr('Could not get your location. Pick an area below instead.')) } finally { setBusy(false) }
  }
  return <View style={{ gap: 12 }}><SheetTitle>{tr('Choose your location')}</SheetTitle>
    <Btn disabled={busy} label={busy ? '…' : tr('Use my current location')} onPress={useGps} icon={<Navigation size={18} color="#fff" />} />
    {err ? <Muted>{err}</Muted> : null}
    <T w="bold" size={13} color={C.ink2} style={{ marginTop: 6 }}>{tr('Or pick an area')}</T>
    {AREAS.map(a => { const on = !cur.gps && cur.name === a.name
      return <Pressable key={a.name} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setPlace(a.name === DEFAULT_PLACE.name ? null : a); closeSheet() }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}><MapPin size={20} color={C.ink} /><T w={on ? 'bold' : 'medium'} style={{ flex: 1 }}>{a.name}</T>{on && <Check size={20} color={C.live} />}</Pressable> })}
    <Muted>{tr('Depots and stops are sorted by distance from this point. Sample data currently covers Noida, Kalkaji and Naraina.')}</Muted></View>
}
export function LocationPill({ onDark }: { onDark?: boolean }) {
  const { openSheet } = useNav(); const { tr } = useS(); const a = useAnchor()
  return <Pressable accessibilityRole="button" accessibilityLabel={`${tr('Change location')}: ${a.name}`} onPress={() => openSheet(<LocationSheet />)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 32 }}>
    <MapPin size={16} color={onDark ? '#fff' : C.ink} /><T w="semi" size={14} color={onDark ? '#fff' : C.ink}>{a.name}</T><ChevronDown size={16} color={onDark ? '#fff' : C.ink} /></Pressable>
}

/* ---------- Small building blocks ---------- */
export type Kind = 'bus' | 'route' | 'stop' | 'depot'
const KIND: Record<Kind, { I: typeof Bus; bg: string; fg: string; label: string }> = {
  bus: { I: Bus, bg: C.blueSoft, fg: C.blue, label: 'Bus' }, route: { I: RouteIcon, bg: C.amberSoft, fg: C.amber, label: 'Bus route' },
  stop: { I: Signpost, bg: C.greenSoft, fg: C.live, label: 'Bus stop' }, depot: { I: Building2, bg: C.purpleSoft, fg: C.purple, label: 'Depot' } }
export const kindLabel = (k: Kind) => KIND[k].label
export const KindIcon = ({ kind, size = 44 }: { kind: Kind; size?: number }) => { const k = KIND[kind]; return <View accessibilityLabel={k.label} style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center' }}><k.I size={size * 0.48} color={k.fg} /></View> }

/** A section that has no data yet. `soon` = we plan to add it; otherwise the source simply does not publish it. */
export const Unavail = ({ text, soon }: { text?: string; soon?: boolean }) => { const { tr } = useS()
  return <Soft style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Info size={18} color={C.ink2} style={{ marginTop: 2 }} /><View style={{ flex: 1 }}><T w="semi" size={14}>{tr(soon ? 'Coming Soon' : 'Data not available')}</T>{text ? <Muted>{tr(text)}</Muted> : null}</View></Soft> }
export const Block = ({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) => <View style={{ gap: 10 }}><Row style={{ justifyContent: 'space-between' }}><T w="bold" size={19} h style={{ flexShrink: 1 }}>{title}</T>{right}</Row>{children}</View>
export const ViewAll = ({ onPress }: { onPress: () => void }) => { const { tr } = useS(); return <T w="semi" size={14} color={C.blue} onPress={onPress}>{tr('View all')}</T> }

/** About text: three lines, then "Read more". */
export function ExpandText({ text }: { text: string }) {
  const { tr } = useS(); const [open, setOpen] = useState(false); const [meas, setLong] = useState(false); const long = meas || text.length > 150
  return <View><T color={C.ink2} lines={open ? undefined : 3}>{text}</T>
    {/* measured on a hidden copy so the toggle shows only when the text actually exceeds three lines */}
    <T color={C.ink2} style={{ position: 'absolute', opacity: 0, left: 0, right: 0 }} onTextLayout={n => setLong(n > 3)}>{text}</T>
    {(long || open) && <T w="semi" color={C.blue} style={{ marginTop: 6 }} onPress={() => setOpen(!open)}>{tr(open ? 'Show less' : 'Read more')}</T>}</View>
}

/** Static OpenStreetMap tiles around a point. No map SDK needed; tapping opens the Google Maps app. */
export function MapCard({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const { tr } = useS(); const [w, setW] = useState(340); const [failed, setFailed] = useState(false); const z = 15, H = 180
  const n = 2 ** z, x = (lng + 180) / 360 * n, rad = lat * Math.PI / 180, y = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n
  const tx = Math.floor(x), ty = Math.floor(y), ox = w / 2 - (x - tx) * 256, oy = H / 2 - (y - ty) * 256
  const open = () => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`)
  return <Pressable accessibilityRole="button" accessibilityLabel={`${tr('Open in Google Maps')}: ${label}`} onPress={open} onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H, borderRadius: 22, overflow: 'hidden', backgroundColor: C.chip }}>
    {!failed && [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => <Image key={`${dx}${dy}`} onError={() => setFailed(true)} source={{ uri: `https://tile.openstreetmap.org/${z}/${tx + dx}/${ty + dy}.png` }} style={{ position: 'absolute', width: 256, height: 256, left: ox + dx * 256, top: oy + dy * 256 }} />))}
    {failed && <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}><MapPin size={26} color={C.ink2} /><Muted style={{ textAlign: 'center', marginTop: 6 }}>{tr('Map preview needs an internet connection. Tap to open Google Maps.')}</Muted></View>}
    <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 16, top: H / 2 - 32 }}><MapPin size={32} color={C.rose} fill={C.rose} /></View>
    <View style={{ position: 'absolute', right: 6, bottom: 4, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 5, borderRadius: 4 }}><T size={9} color={C.ink2}>© OpenStreetMap contributors</T></View></Pressable>
}
export const mapsDirections = (lat: number, lng: number) => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`)

/* ---------- Rows ---------- */
export function DepotRow({ d, km }: { d: Depot; km?: number }) {
  const { push } = useNav(); const { tr, isSaved, toggleSaved } = useS(); const n = ROUTES.filter(r => r.depotId === d.id).length; const [loc] = d.address.split(',').slice(1, 2); const on = isSaved({ kind: 'depot', id: d.id })
  return <Card style={{ padding: 12, gap: 12, borderRadius: 30 }} onPress={() => push({ name: 'depot', id: d.id })} label={`${d.name}, ${d.zone}`}>
    <View style={{ height: 190, borderRadius: 22, overflow: 'hidden', backgroundColor: C.chip }}>
      <Image source={imgSrc(d.img)} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)']} start={{ x: 0, y: 0.3 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={tr(on ? 'Remove from saved' : 'Save')} accessibilityState={{ selected: on }} onPress={() => toggleSaved({ kind: 'depot', id: d.id })} hitSlop={6} style={{ position: 'absolute', top: 12, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Bookmark size={20} color={C.ink} fill={on ? C.ink : 'none'} /></Pressable>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14, gap: 2 }}><T w="bold" size={22} color="#fff" lines={2}>{d.name}</T>
        <Row style={{ gap: 5 }}><MapPin size={15} color="#fff" /><T size={14} color="rgba(255,255,255,0.95)" lines={1} style={{ flex: 1 }}>{`${(loc ?? d.address).trim()} • ${tr(d.zone)}`}</T></Row></View>
      <View style={{ position: 'absolute', top: 12, left: 12 }}><Illustrative /></View></View>
    <Row style={{ flexWrap: 'wrap', gap: 8, paddingHorizontal: 4 }}><Tag>{d.operator}</Tag><Tag icon={<Bus size={13} color={C.ink} />}>{`${n} ${tr(n === 1 ? 'route' : 'routes')}`}</Tag>{km != null && <Tag icon={<MapPin size={13} color={C.ink} />}>{fmtKm(km)}</Tag>}</Row>
    <T size={14.5} color={C.ink2} lines={2} style={{ paddingHorizontal: 4, paddingBottom: 4 }}>{d.address}</T></Card>
}
export function StopRow({ name, km, routes }: { name: string; km?: number; routes: number }) {
  const { push } = useNav(); const { tr } = useS()
  return <Card style={{ padding: 14 }} onPress={() => push({ name: 'stop', id: name })} label={name}><Row style={{ gap: 12 }}><KindIcon kind="stop" />
    <View style={{ flex: 1 }}><T w="bold" lines={1}>{name}</T><Muted>{`${km != null ? fmtKm(km) + ' ' + tr('away') + ' · ' : ''}${routes} ${tr(routes === 1 ? 'route' : 'routes')}`}</Muted></View>
    <View style={{ alignItems: 'flex-end', gap: 4 }}><Chip s="UNAVAILABLE">{tr('No live feed')}</Chip></View></Row></Card>
}
export function RouteTile({ r }: { r: Route }) {
  const { push } = useNav(); const { tr } = useS(); const via = r.stops.slice(1, -1).slice(0, 2).join(', ')
  return <Card style={{ padding: 14 }} onPress={() => push({ name: 'route', id: r.id })} label={`${r.id}, ${r.from} to ${r.to}`}><Row style={{ gap: 12 }}><Board id={r.id} />
    <View style={{ flex: 1 }}><T w="bold" lines={1}>{/^Route end not/.test(r.to) ? r.from : `${r.from} ⇄ ${r.to}`}</T><Muted>{via ? `${tr('Via')} ${via}` : r.headway ?? tr('Timetable not loaded yet')}</Muted></View><Chev /></Row>
    <Row style={{ marginTop: 10, gap: 6, flexWrap: 'wrap' }}><Chip s={r.timesStatus} />{r.headway ? <Tag small icon={<Clock size={11} color={C.ink} />}>{r.headway}</Tag> : null}</Row></Card>
}
