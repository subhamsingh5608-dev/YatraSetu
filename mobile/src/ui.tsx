import React from 'react'
import { Image, ImageBackground, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { ArrowLeft, Clock, HelpCircle, Radio } from 'lucide-react-native'
import { imgSrc } from './images'
import { C, F, R } from './theme'
import { useS } from './store'
import { useNav } from './nav'
import type { Status } from '../../shared/core'

export const T = ({ children, style, bold, size = 15, color = C.ink, lines }: { children: React.ReactNode; style?: object; bold?: boolean | 'semi'; size?: number; color?: string; lines?: number }) => {
  const { fs } = useS()
  return <Text numberOfLines={lines} style={[{ fontFamily: bold === 'semi' ? F.semi : bold ? F.bold : F.regular, fontSize: fs(size), color, lineHeight: fs(size) * 1.35 }, style]}>{children}</Text>
}
const CHIP: Record<Status, { bg: string; fg: string; label: string }> = {
  LIVE: { bg: C.live, fg: '#fff', label: 'Live' }, SCHEDULED: { bg: C.blueSoft, fg: C.blue, label: 'Scheduled' },
  UNVERIFIED: { bg: C.amberSoft, fg: C.amberInk, label: 'Unverified' }, UNAVAILABLE: { bg: C.chip, fg: C.ink2, label: 'Unavailable' } }
export function Chip({ s, text }: { s: Status; text?: string }) {
  const { tr } = useS(); const c = CHIP[s]; const Icon = s === 'LIVE' ? Radio : s === 'SCHEDULED' ? Clock : HelpCircle
  return <View accessible accessibilityLabel={tr(text ?? c.label)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.bg, paddingHorizontal: 10, minHeight: 28, borderRadius: R.chip, alignSelf: 'flex-start' }}>
    <Icon size={14} color={c.fg} /><T size={12.5} bold="semi" color={c.fg}>{tr(text ?? c.label)}</T></View>
}
export const Board = ({ id, big }: { id: string; big?: boolean }) => <View style={{ backgroundColor: C.ink, borderRadius: 12, paddingHorizontal: big ? 16 : 11, paddingVertical: big ? 8 : 3, alignSelf: 'flex-start' }}><T bold size={big ? 26 : 15} color="#fff">{id}</T></View>
export const Card = ({ children, style, onPress, label }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) =>
  <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} onPress={onPress} style={[{ backgroundColor: C.bg, borderRadius: R.card, padding: 14, borderWidth: 1, borderColor: C.line }, style]}>{children}</Pressable>
export function ImgCard({ img, height = 180, tag, title, sub, onPress }: { img: string; height?: number; tag?: string; title: string; sub?: string; onPress?: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}${sub ? ', ' + sub : ''}`} onPress={onPress}>
    <ImageBackground source={imgSrc(img)} style={{ height, borderRadius: R.img, overflow: 'hidden', justifyContent: 'space-between' }} imageStyle={{ borderRadius: R.img }}>
      <View style={{ padding: 14 }}>{tag ? <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 }}><T size={12.5} bold="semi">{tag}</T></View> : null}</View>
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.62)']} style={{ padding: 16, paddingTop: 36 }}><T bold size={20} color="#fff">{title}</T>{sub ? <T size={13.5} color="rgba(255,255,255,0.9)">{sub}</T> : null}</LinearGradient>
    </ImageBackground></Pressable>
}
export const Hero = ({ img, children }: { img: string; children?: React.ReactNode }) =>
  <View><Image source={imgSrc(img)} style={{ height: 230, width: '100%' }} accessibilityIgnoresInvertColors /><View style={{ position: 'absolute', left: 16, bottom: 14 }}>{children}</View>
    <View style={{ position: 'absolute', right: 14, bottom: 14, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}><T size={11} color="#fff">Illustrative photo</T></View></View>
export function Bar({ title }: { title: string }) {
  const { pop } = useNav(); const { tr } = useS()
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={tr('Back')} onPress={pop} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={20} color={C.ink} /></Pressable>
    <T bold size={18} lines={1} style={{ flex: 1 }}>{title}</T></View>
}
export const Btn = ({ label, onPress, alt, icon }: { label: string; onPress: () => void; alt?: boolean; icon?: React.ReactNode }) =>
  <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 50, borderRadius: R.pill, backgroundColor: alt ? C.bg : C.ink, borderWidth: alt ? 1 : 0, borderColor: C.ink, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}>{icon}<T bold="semi" color={alt ? C.ink : '#fff'}>{label}</T></Pressable>
export const Pill = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) =>
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{ flex: 1, minHeight: 44, borderRadius: R.pill, backgroundColor: on ? C.ink : C.bg, borderWidth: 1, borderColor: on ? C.ink : 'rgba(14,14,16,0.5)', alignItems: 'center', justifyContent: 'center' }}><T bold="semi" color={on ? '#fff' : C.ink}>{label}</T></Pressable>
export const st = StyleSheet.create({ pad: { padding: 16, gap: 14 } })
