import React from 'react'
import { Image, ImageBackground, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { BlurView } from 'expo-blur'
import { ArrowLeft, Ban, Bus, ChevronRight, Clock, Heart, HelpCircle, Info, Phone, Radio } from 'lucide-react-native'
import { imgSrc } from './images'
import { C, F, SH1 } from './theme'
import { useS, nm, type SavedItem } from './store'
import { useNav } from './nav'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ROUTES, fmtKm, type Depot, type Route, type Status } from '../../shared/core'

type W = 'regular' | 'medium' | 'semi' | 'bold'
export const T = ({ children, style, w = 'regular', size = 15, color = C.ink, lines, h, onPress, onTextLayout }: { children?: React.ReactNode; style?: object; w?: W; size?: number; color?: string; lines?: number; h?: boolean; onPress?: () => void; onTextLayout?: (lines: number) => void }) => {
  const { fs } = useS()
  return <Text numberOfLines={lines} onPress={onPress} onTextLayout={onTextLayout ? e => onTextLayout(e.nativeEvent.lines.length) : undefined} accessibilityRole={onPress ? 'button' : undefined} style={[{ fontFamily: F[w], fontSize: fs(size), color, lineHeight: fs(size) * (h ? 1.14 : 1.38), letterSpacing: h ? -size * 0.025 : 0 }, style]}>{children}</Text>
}
export const H1 = ({ children, size = 30 }: { children: React.ReactNode; size?: number }) => <T w="bold" size={size} h>{children}</T>
export const Muted = ({ children, size = 13.5, style }: { children?: React.ReactNode; size?: number; style?: object }) => <T size={size} color={C.ink2} style={style}>{children}</T>
export const Row = ({ children, style }: { children?: React.ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>
export const Label = ({ children }: { children: React.ReactNode }) => <T size={12} w="bold" color={C.ink2} style={{ letterSpacing: 0.5, textTransform: 'uppercase' }}>{children}</T>

const CHIPS: Record<Status, { bg: string; fg: string; label: string; I: typeof Clock; ring?: boolean }> = {
  LIVE: { bg: C.live, fg: '#fff', label: 'Live', I: Radio }, SCHEDULED: { bg: C.blueSoft, fg: C.blue, label: 'Scheduled', I: Clock },
  UNVERIFIED: { bg: C.amberSoft, fg: C.amberInk, label: 'Unverified', I: HelpCircle }, UNAVAILABLE: { bg: 'transparent', fg: C.ink2, label: 'Unavailable', I: Ban, ring: true } }
export function Chip({ s, children }: { s: Status; children?: string }) {
  const { tr } = useS(); const c = CHIPS[s]; const text = children ? tr(children) : tr(c.label)
  return <View accessible accessibilityLabel={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.bg, height: 26, paddingLeft: 8, paddingRight: 10, borderRadius: 99, alignSelf: 'flex-start', borderWidth: c.ring ? 1 : 0, borderColor: C.line }}>
    <c.I size={14} color={c.fg} /><T size={12} w="semi" color={c.fg}>{text}</T></View>
}
export const Tag = ({ children, icon, glass, onPress, small }: { children: React.ReactNode; icon?: React.ReactNode; glass?: boolean; onPress?: () => void; small?: boolean }) => {
  const body = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: small ? 24 : 30, paddingHorizontal: 12, borderRadius: 11, backgroundColor: glass ? 'rgba(20,20,24,0.42)' : C.chip, alignSelf: 'flex-start' }}>{icon}<T size={small ? 11 : 13} w="medium" color={glass ? '#fff' : C.ink}>{children}</T></View>
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{body}</Pressable> : body
}
export const WPill = ({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start' }}>{icon}<T size={13} w="semi">{children}</T></View>
export const Board = ({ id, big, w }: { id: string; big?: boolean; w?: boolean }) =>
  <View style={{ backgroundColor: w ? '#fff' : C.ink, borderRadius: big ? 16 : 12, paddingHorizontal: big ? 16 : 11, paddingVertical: big ? 6 : 3, alignSelf: 'flex-start' }}><T w="bold" size={big ? 26 : 15} color={w ? C.ink : '#fff'}>{id}</T></View>
export const Illustrative = () => { const { tr } = useS(); return <Tag glass small>{tr('Illustrative photo')}</Tag> }

export const Card = ({ children, style, onPress, label }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) =>
  <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ backgroundColor: C.bg, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line, transform: [{ scale: pressed ? 0.985 : 1 }] }, SH1, style]}>{children}</Pressable>
export const Soft = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => <View style={[{ backgroundColor: C.soft, borderRadius: 20, padding: 14 }, style]}>{children}</View>
export const Ribbon = ({ children, live }: { children: React.ReactNode; live?: boolean }) =>
  <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: live ? C.liveSoft : C.amberSoft, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 }}>
    {live ? <Radio size={18} color={C.liveInk} style={{ marginTop: 2 }} /> : <Info size={18} color={C.amberInk} style={{ marginTop: 2 }} />}<View style={{ flex: 1 }}>{typeof children === 'string' ? <T size={13.5} color={live ? C.liveInk : C.amberInk}>{children}</T> : children}</View></View>
export const Sec = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T w="bold" size={19} h>{children}</T>{right}</View>
export const IconBtn = ({ icon, label, onPress, glass, on }: { icon: React.ReactNode; label: string; onPress: () => void; glass?: boolean; on?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.rose : glass ? 'rgba(255,255,255,0.72)' : C.soft }, glass ? SH1 : null]}>{icon}</Pressable>
export const Btn = ({ label, onPress, alt, icon, small, disabled }: { label: string; onPress: () => void; alt?: boolean; icon?: React.ReactNode; small?: boolean; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: small ? 42 : 52, borderRadius: 99, backgroundColor: alt ? C.soft : C.ink, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: small ? 16 : 24, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>{icon}<T w="semi" color={alt ? C.ink : '#fff'} size={small ? 14 : 15}>{label}</T></Pressable>
export const CallBtn = ({ n, label, alt }: { n: string; label?: string; alt?: boolean }) => <Btn alt={alt} label={label ?? n} onPress={() => Linking.openURL(`tel:${n.replace(/[^+\d]/g, '')}`)} icon={<Phone size={18} color={alt ? C.ink : '#fff'} />} />
export const Pill = ({ label, on, onPress, flex }: { label: string; on: boolean; onPress: () => void; flex?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{ minHeight: 40, paddingHorizontal: 18, borderRadius: 99, backgroundColor: on ? C.ink : C.bg, borderWidth: on ? 0 : 1, borderColor: 'rgba(14,14,16,0.5)', alignItems: 'center', justifyContent: 'center', flex: flex ? 1 : undefined }}><T w="medium" color={on ? '#fff' : C.ink}>{label}</T></Pressable>
export const Pills = ({ children }: { children: React.ReactNode }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingRight: 8 }}>{children}</ScrollView>
export const Search = ({ placeholder, onPress, children }: { placeholder: string; onPress?: () => void; children?: React.ReactNode }) => {
  const body = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.soft, borderRadius: 99, minHeight: 52, paddingHorizontal: 18, flex: 1 }}>{children}</View>
  return onPress ? <Pressable accessibilityRole="search" accessibilityLabel={placeholder} onPress={onPress}>{body}</Pressable> : body
}
export const Thumb = ({ img, size = 72, r = 18, fill }: { img: string; size?: number; r?: number; fill?: boolean }) => <Image source={imgSrc(img)} style={{ width: fill ? '100%' : size, height: size, borderRadius: r }} accessibilityIgnoresInvertColors />

const Shade = () => <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.18)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.62)']} locations={[0, 0.3, 1]} style={StyleSheet.absoluteFill} />
/** Big rounded photo card: tag row on top, content at the bottom (optionally on a frosted glass panel). */
export function ImgCard({ img, height = 190, width, top, children, onPress, label, glass }: { img: string; height?: number; width?: number; top?: React.ReactNode; children?: React.ReactNode; onPress?: () => void; label: string; glass?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ width: width ?? '100%', height, borderRadius: 30, transform: [{ scale: pressed ? 0.985 : 1 }] }, SH1]}>
    <ImageBackground source={imgSrc(img)} style={{ flex: 1, justifyContent: 'space-between', borderRadius: 30, overflow: 'hidden' }} imageStyle={{ borderRadius: 30 }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: 30, overflow: 'hidden' }]}><Shade /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 14 }}>{top}</View>
      {glass ? <View style={{ margin: 12, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}><BlurView intensity={28} tint="dark" style={{ padding: 14, backgroundColor: 'rgba(40,40,46,0.38)' }}>{children}</BlurView></View> : <View style={{ padding: 16 }}>{children}</View>}
    </ImageBackground></Pressable>
}
export function DepotCard({ d, w, km }: { d: Depot; w?: number; km?: number }) {
  const { push } = useNav(); const { tr, lang } = useS(); const n = ROUTES.filter(r => r.depotId === d.id).length
  return <ImgCard img={d.img} height={330} width={w} label={`${nm(d, lang)}, ${d.zone}`} glass onPress={() => push({ name: 'depot', id: d.id })} top={<><Tag glass>{tr(d.zone)}</Tag><WPill>{d.operator}</WPill></>}>
    <T w="bold" size={21} color="#fff" h style={{ marginBottom: 10 }}>{d.name}</T>
    <Row style={{ flexWrap: 'wrap' }}><Tag glass icon={<Bus size={13} color="#fff" />}>{`${n} ${tr(n === 1 ? 'route' : 'routes')}`}</Tag>{km != null && <Tag glass>{fmtKm(km)}</Tag>}</Row></ImgCard>
}
export function Hero({ img, height = 300, left, right, bottomLeft, bottomRight }: { img: string; height?: number; left?: React.ReactNode; right?: React.ReactNode; bottomLeft?: React.ReactNode; bottomRight?: React.ReactNode }) {
  const { pop } = useNav(); const { tr } = useS(); const ins = useSafeAreaInsets()
  return <ImageBackground source={imgSrc(img)} style={{ height: height + ins.top, justifyContent: 'space-between', padding: 20, paddingTop: ins.top + 12 }} imageStyle={{ borderBottomLeftRadius: 34, borderBottomRightRadius: 34 }}>
    <View style={[StyleSheet.absoluteFill, { borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden' }]}><LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.28)', 'transparent', 'rgba(0,0,0,0.35)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><IconBtn glass label={tr('Back')} onPress={pop} icon={<ArrowLeft size={20} color={C.ink} />} />{right}</View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}><View>{bottomLeft}</View><View>{bottomRight}</View></View></ImageBackground>
}
export function SaveBtn({ kind, id }: SavedItem) {
  const { isSaved, toggleSaved, tr } = useS(); const on = isSaved({ kind, id })
  return <IconBtn glass on={on} label={tr(on ? 'Remove from saved' : 'Save')} onPress={() => toggleSaved({ kind, id })} icon={<Heart size={20} color={on ? '#fff' : C.ink} fill={on ? '#fff' : 'none'} />} />
}
export function AppBar({ title }: { title: string }) {
  const { pop } = useNav(); const { tr } = useS(); const ins = useSafeAreaInsets()
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: ins.top + 10, paddingBottom: 10 }}>
    <IconBtn label={tr('Back')} onPress={pop} icon={<ArrowLeft size={20} color={C.ink} />} /><View style={{ flex: 1, paddingRight: 44 }}><T w="semi" size={17} lines={1} style={{ textAlign: 'center' }}>{title}</T></View></View>
}
export const Info2 = ({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) =>
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View><View style={{ flex: 1 }}><Label>{label}</Label>{children}</View></View>
export function RouteRow({ r }: { r: Route }) {
  const { push } = useNav(); const { tr } = useS()
  return <Card style={{ padding: 12 }} onPress={() => push({ name: 'route', id: r.id })} label={`${r.id}, ${r.from} to ${r.to}`}>
    <Row style={{ gap: 12 }}><Thumb img={r.img} /><View style={{ flex: 1 }}><Row><Board id={r.id} /><Tag small>{r.operator}</Tag></Row>
      <T w="semi" lines={1} style={{ marginTop: 6 }}>{r.from} → {r.to}</T><Muted style={{}}>{r.first ? `${tr('First')} ${r.first}${r.last ? ` · ${tr('Last')} ${r.last}` : ''}` : tr('Timetable not loaded yet')}</Muted></View></Row>
    <View style={{ marginTop: 10 }}><Chip s={r.timesStatus} /></View></Card>
}
export const linkLabel = (r: Route, tr: (k: string) => string) => tr(r.depotLink === 'confirmed' ? 'Confirmed depot' : r.depotLink === 'serves-stop' ? 'Serves depot stop' : 'Depot not confirmed')
export const Chev = () => <ChevronRight size={18} color={C.ink2} />

/** Bottom sheet */
export function SheetHost() {
  const { sheet, closeSheet } = useNav()
  return <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={closeSheet}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}><Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,14,16,0.5)' }]} onPress={closeSheet} accessibilityLabel="Close" />
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 34, maxHeight: '88%' }}>
        <View style={{ width: 40, height: 5, borderRadius: 9, backgroundColor: 'rgba(14,14,16,0.15)', alignSelf: 'center', marginVertical: 8 }} /><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{sheet}</ScrollView></View></KeyboardAvoidingView></Modal>
}
export const SheetTitle = ({ children }: { children: string }) => <T w="bold" size={20} h style={{ marginBottom: 14 }}>{children}</T>
