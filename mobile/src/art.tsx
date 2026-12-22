import React from 'react'
import { View } from 'react-native'
import Svg, { Circle, Defs, G, LinearGradient as LG, Line, Path, Rect, Stop, Text as SText } from 'react-native-svg'
import { ArrowLeft } from 'lucide-react-native'
import { IconBtn } from './ui'
import { useNav } from './nav'
import { useS } from './store'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { C } from './theme'

export type BusKind = 'ac' | 'nonac' | 'ev' | 'unknown'
const BODY: Record<BusKind, { body: string; stripe: string }> = { ac: { body: '#EEF3FB', stripe: '#1458BD' }, nonac: { body: '#E8590C', stripe: '#FFD8A8' }, ev: { body: '#12B76A', stripe: '#0B6B42' }, unknown: { body: '#C9CDD4', stripe: '#8B919B' } }
export const BUS_KIND_LABEL: Record<BusKind, string> = { ac: 'Air-conditioned bus', nonac: 'Non-AC bus', ev: 'Electric bus', unknown: 'Bus type not confirmed' }

/** Generic side-view bus. Shows the TYPE of bus (AC, non-AC, electric), never a specific vehicle. */
export function BusArt({ kind = 'unknown', route, height = 150 }: { kind?: BusKind; route?: string; height?: number }) {
  const { body, stripe } = BODY[kind]; const roofUnit = kind === 'ac' || kind === 'ev'
  return <View style={{ height, borderRadius: 28, overflow: 'hidden' }} accessibilityRole="image" accessibilityLabel={BUS_KIND_LABEL[kind]}>
    <Svg width="100%" height="100%" viewBox="0 0 340 150" preserveAspectRatio="xMidYMid slice">
      <Defs><LG id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D6E6FA" /><Stop offset="1" stopColor="#F4F8FE" /></LG></Defs>
      <Rect width="340" height="150" fill="url(#sky)" />
      <Path d="M0 108 L40 92 L70 104 L110 84 L150 102 L200 88 L250 104 L300 90 L340 100 L340 120 L0 120Z" fill="#E4ECF7" />
      <Rect y="118" width="340" height="32" fill="#9AA3B2" /><Line x1="0" y1="136" x2="340" y2="136" stroke="#fff" strokeWidth="3" strokeDasharray="18 14" />
      <G>
        {roofUnit && <Rect x="105" y="20" width="96" height="11" rx="5" fill="#fff" stroke="#C5CBD6" />}
        <Rect x="22" y="28" width="282" height="84" rx="16" fill={body} stroke={kind === 'ac' ? '#C5CBD6' : 'none'} />
        <Rect x="22" y="84" width="282" height="12" fill={stripe} />
        {[0, 1, 2, 3, 4].map(i => <Rect key={i} x={38 + i * 40} y="42" width="32" height="28" rx="6" fill="#CFE6FA" />)}
        <Rect x="246" y="42" width="50" height="38" rx="8" fill="#CFE6FA" /><Rect x="236" y="42" width="3" height="66" fill={stripe} opacity="0.5" />
        <Rect x="248" y="32" width="46" height="9" rx="3" fill="#15161A" />
        <SText x="271" y="40" fontSize="8" fontWeight="bold" fill="#FFB020" textAnchor="middle">{route ?? ''}</SText>
        <Circle cx="298" cy="98" r="4" fill="#FFE08A" /><Rect x="300" y="104" width="10" height="6" rx="3" fill="#6B7280" />
        {kind === 'ev' && <Path d="M146 50 L134 72 H144 L140 88 L156 64 H146 Z" fill="#fff" />}
        {kind === 'ac' && <G><Circle cx="60" cy="108" r="0" /><SText x="162" y="76" fontSize="12" fontWeight="bold" fill={stripe} textAnchor="middle">AC</SText></G>}
      </G>
      {[78, 236].map(x => <G key={x}><Circle cx={x} cy="112" r="17" fill="#1B1B1F" /><Circle cx={x} cy="112" r="7" fill="#C9CCD1" /></G>)}
    </Svg></View>
}

/** Street scene with a shelter, pole sign and bay. */
export function StopArt({ height = 230 }: { height?: number }) {
  return <Svg width="100%" height={height} viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice">
    <Defs><LG id="s2" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#BFD9F7" /><Stop offset="1" stopColor="#EEF5FD" /></LG></Defs>
    <Rect width="360" height="230" fill="url(#s2)" />
    {[[10, 90, 40], [52, 70, 50], [108, 100, 34], [250, 80, 46], [300, 96, 50]].map(([x, y, w], i) => <Rect key={i} x={x} y={y} width={w} height={150 - y + 30} fill="#D3DFEE" />)}
    <Circle cx="318" cy="46" r="18" fill="#FFE9A8" />
    <Rect y="150" width="360" height="22" fill="#CFD6E0" /><Rect y="172" width="360" height="58" fill="#8F98A8" /><Line x1="0" y1="206" x2="360" y2="206" stroke="#fff" strokeWidth="3" strokeDasharray="22 16" />
    <G>{/* shelter */}<Rect x="60" y="92" width="170" height="8" rx="3" fill="#15161A" /><Rect x="66" y="100" width="5" height="52" fill="#4B5563" /><Rect x="219" y="100" width="5" height="52" fill="#4B5563" />
      <Rect x="72" y="100" width="146" height="40" fill="#CFE6FA" opacity="0.55" /><Rect x="80" y="132" width="86" height="6" rx="3" fill="#E8590C" /><Rect x="86" y="138" width="4" height="14" fill="#4B5563" /><Rect x="156" y="138" width="4" height="14" fill="#4B5563" />
      <Rect x="184" y="108" width="28" height="22" rx="3" fill="#fff" stroke="#C5CBD6" /><Rect x="188" y="113" width="20" height="3" fill="#1458BD" /><Rect x="188" y="119" width="14" height="3" fill="#9AA3B2" /></G>
    <G>{/* pole sign */}<Rect x="262" y="70" width="5" height="82" fill="#4B5563" /><Circle cx="264.5" cy="64" r="20" fill="#1458BD" /><Rect x="253" y="58" width="23" height="11" rx="3" fill="#fff" /><Rect x="256" y="61" width="17" height="4" rx="1" fill="#1458BD" /><Circle cx="258" cy="71" r="2" fill="#15161A" /><Circle cx="271" cy="71" r="2" fill="#15161A" /></G>
    <G>{/* tree */}<Rect x="332" y="116" width="6" height="40" fill="#6B4F3A" /><Circle cx="335" cy="108" r="22" fill="#4DB37A" /></G>
    <Path d="M40 196 H300" stroke="#fff" strokeWidth="2" opacity="0.0" />
  </Svg>
}

/** Stylised route line with stops and a bus on it. */
export function RouteArt({ height = 200, id = '' }: { height?: number; id?: string }) {
  const pts: [number, number][] = [[30, 140], [90, 96], [150, 120], [210, 70], [270, 90], [326, 40]]
  const d = 'M30 140 C 55 100, 70 96, 90 96 S 130 126, 150 120 S 190 66, 210 70 S 250 96, 270 90 S 310 52, 326 40'
  return <Svg width="100%" height={height} viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice">
    <Defs><LG id="r1" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#10244A" /><Stop offset="1" stopColor="#1458BD" /></LG></Defs>
    <Rect width="360" height="200" fill="url(#r1)" />
    {[40, 80, 120, 160].map(y => <Line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#fff" strokeOpacity="0.06" />)}{[60, 120, 180, 240, 300].map(x => <Line key={x} x1={x} y1="0" x2={x} y2="200" stroke="#fff" strokeOpacity="0.06" />)}
    <Path d={d} stroke="#fff" strokeOpacity="0.25" strokeWidth="12" fill="none" strokeLinecap="round" /><Path d={d} stroke="#FFB020" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="1 0" />
    {pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={i === 0 || i === pts.length - 1 ? 9 : 6} fill="#fff" stroke={i === 0 ? '#12B76A' : i === pts.length - 1 ? '#F04438' : '#FFB020'} strokeWidth="4" />)}
    <G><Rect x="136" y="84" width="40" height="22" rx="6" fill="#fff" /><Rect x="141" y="88" width="9" height="8" rx="2" fill="#CFE6FA" /><Rect x="153" y="88" width="9" height="8" rx="2" fill="#CFE6FA" /><Rect x="165" y="88" width="7" height="8" rx="2" fill="#CFE6FA" /><Circle cx="146" cy="107" r="4" fill="#15161A" /><Circle cx="166" cy="107" r="4" fill="#15161A" />
      <SText x="156" y="80" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">{id}</SText></G>
  </Svg>
}

/** Full-width art header with back button and optional right-hand action. */
export function ArtHero({ children, right, bottomLeft, height = 230 }: { children: React.ReactNode; right?: React.ReactNode; bottomLeft?: React.ReactNode; height?: number }) {
  const { pop } = useNav(); const { tr } = useS(); const ins = useSafeAreaInsets()
  return <View style={{ height: height + ins.top, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden', backgroundColor: C.chip }}>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: ins.top }}>{children}</View>
    <View style={{ position: 'absolute', left: 20, right: 20, top: ins.top + 12, flexDirection: 'row', justifyContent: 'space-between' }}><IconBtn glass label={tr('Back')} onPress={pop} icon={<ArrowLeft size={20} color={C.ink} />} />{right}</View>
    {bottomLeft && <View style={{ position: 'absolute', left: 20, bottom: 16 }}>{bottomLeft}</View>}</View>
}

/* ---------- Hero cards (match the Figma hero banners; backgrounds from the supplied reference art) ---------- */
import { Image } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { T } from './ui'
const HERO_BG = { bus: require('../assets/img/hero-bus.png'), stop: require('../assets/img/hero-stop.png'), route: require('../assets/img/hero-route.png') }
const ASPECT = { bus: 900 / 523, stop: 900 / 563, route: 900 / 477 }

/** Back button (and an optional right action) above a rounded hero card. */
export function HeroShell({ right, children }: { right?: React.ReactNode; children: React.ReactNode }) {
  const { pop } = useNav(); const { tr } = useS(); const ins = useSafeAreaInsets()
  return <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 16, gap: 12 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><IconBtn label={tr('Back')} onPress={pop} icon={<ArrowLeft size={20} color={C.ink} />} />{right}</View>
    {children}</View>
}
/** A pill used on hero cards. */
export const HeroPill = ({ children, tone = 'white', dot }: { children: React.ReactNode; tone?: 'white' | 'dark' | 'blue' | 'glass'; dot?: string }) => {
  const bg = tone === 'white' ? '#fff' : tone === 'blue' ? '#1D5FEA' : tone === 'dark' ? 'rgba(18,24,48,0.82)' : 'rgba(255,255,255,0.18)'
  const fg = tone === 'white' ? C.ink : '#fff'
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: bg, borderRadius: 99, paddingHorizontal: 14, minHeight: 34, alignSelf: 'flex-start', borderWidth: tone === 'glass' ? 1 : 0, borderColor: 'rgba(255,255,255,0.35)' }}>{dot ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dot }} /> : null}<T w="semi" size={13.5} color={fg} lines={1}>{children as string}</T></View>
}
export function HeroCard({ kind, top, topRight, eyebrow, title, subtitle, bottomRight, note }: { kind: 'bus' | 'stop' | 'route'; top?: React.ReactNode; topRight?: React.ReactNode; eyebrow?: string; title: string; subtitle?: string; bottomRight?: React.ReactNode; note?: string }) {
  return <View style={{ borderRadius: 30, overflow: 'hidden', backgroundColor: '#0B2A6B', aspectRatio: ASPECT[kind], minHeight: 210 }}>
    <Image source={HERO_BG[kind]} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
    <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(3,10,30,0.78)']} start={{ x: 0, y: 0.25 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 }} />
    <View style={{ position: 'absolute', left: 14, right: 14, top: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}><View style={{ flexShrink: 1, flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{top}</View>{topRight}</View>
    <View style={{ position: 'absolute', left: 18, right: 14, bottom: 16, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
      <View style={{ flex: 1, gap: 3 }}>
        {eyebrow ? <T w="semi" size={12} color="rgba(210,225,255,0.95)" style={{ letterSpacing: 1.2 }}>{eyebrow.toUpperCase()}</T> : null}
        <T w="bold" size={24} color="#fff" lines={3}>{title}</T>
        {subtitle ? <T size={14} color="rgba(235,242,255,0.92)" lines={2}>{subtitle}</T> : null}
        {note ? <T size={11} color="rgba(235,242,255,0.7)">{note}</T> : null}</View>
      <View style={{ flexShrink: 0 }}>{bottomRight}</View></View></View>
}
