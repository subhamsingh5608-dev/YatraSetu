import React, { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View, Linking } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Location from 'expo-location'
import { Ticket, Bell, Bus, ChevronRight, HelpCircle, Info, LogIn, LogOut, Mail, MapPin, MessageSquare, Pencil, Shield, Smartphone, Type, User as UserIcon, X, Languages } from 'lucide-react-native'
import { Btn, Card, Muted, Pill, Row, SheetTitle, Soft, T, Tag, H1, Label } from './ui'
import { LocationPill, Page } from './parts'
import { Report } from './screens'
import { useNav } from './nav'
import { useS, type User } from './store'
import { useMedia } from './media'
import { call, apiBase } from './api'
import { C } from './theme'

export const initials = (u: User | null) => u ? (u.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2) || 'U').toUpperCase() : ''
export function Avatar({ u, size = 40 }: { u: User | null; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: u ? C.ink : C.chip, alignItems: 'center', justifyContent: 'center' }}>
    {u ? <T w="bold" size={size * 0.38} color="#fff">{initials(u)}</T> : <UserIcon size={size * 0.5} color={C.ink} />}</View>
}

/* ---------- Fixed header: logo + location, language, bell, profile ---------- */
export function AppHeader() {
  const ins = useSafeAreaInsets(); const { goto, openSheet } = useNav(); const { user, lang, setLang, tr } = useS()
  const round = { width: 40, height: 40, borderRadius: 20, backgroundColor: C.chip, alignItems: 'center' as const, justifyContent: 'center' as const }
  return <View style={{ paddingTop: ins.top + 6, paddingBottom: 10, paddingHorizontal: 20, backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Bus size={20} color="#fff" /></View>
    <View style={{ flex: 1 }}><T w="bold" size={17} lines={1}>YatraSetu</T><LocationPill /></View>
    <Pressable accessibilityRole="button" accessibilityLabel={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'} onPress={() => setLang(lang === 'en' ? 'hi' : 'en')} style={[round, { width: 'auto' as unknown as number, paddingHorizontal: 12, flexDirection: 'row', gap: 4 }]}><Languages size={15} color={C.ink} /><T w="semi" size={13}>{lang === 'en' ? 'EN' : 'हिं'}</T></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={tr('Notifications')} onPress={() => openSheet(<View style={{ gap: 12 }}><SheetTitle>{tr('Notifications')}</SheetTitle><Soft><T w="semi">{tr('Coming Soon')}</T><Muted>{tr('Route alerts and transit updates will show up here. You have nothing new right now.')}</Muted></Soft></View>)} style={round}><Bell size={19} color={C.ink} /></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={tr('Profile')} onPress={() => goto('profile')}><Avatar u={user} /></Pressable></View>
}

/* ---------- Sign-in. PROTOTYPE: accounts are not verified by any server yet. ---------- */
export const Field = ({ label, ...p }: { label: string } & React.ComponentProps<typeof TextInput>) => <View style={{ gap: 6 }}><Label>{label}</Label>
  <TextInput accessibilityLabel={label} placeholderTextColor={C.ink2} autoCapitalize="none" {...p} style={{ backgroundColor: C.chip, borderRadius: 16, paddingHorizontal: 16, minHeight: 50, fontSize: 16, color: C.ink }} /></View>
type Mode = 'choose' | 'email' | 'phone' | 'otp'
export function useAuthForm() {
  const { signIn, tr } = useS(); const [mode, setMode] = useState<Mode>('choose'); const [create, setCreate] = useState(false)
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [phone, setPhone] = useState(''); const [otp, setOtp] = useState(''); const [err, setErr] = useState(''); const [note, setNote] = useState('')
  const reset = () => { setMode('choose'); setErr(''); setNote(''); setPw(''); setOtp('') }
  const done = (u: Omit<User, 'since'>) => { signIn({ ...u, since: new Date().toISOString() }); setMode('choose'); setPw(''); setOtp(''); setErr('') }
  const [busy, setBusy] = useState(false)
  const live = () => !!apiBase()
  const fromServer = (r: { token: string; user: { name: string; email: string | null; phone: string | null; method: User['method']; since: string } }) => done({ method: r.user.method, name: r.user.name, email: r.user.email ?? undefined, phone: r.user.phone ?? undefined, token: r.token })
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); try { await f() } catch (e: any) { setErr(e?.status === 0 ? tr('Could not reach the server. Check your connection and try again.') : e?.status === 501 ? tr('Mobile sign-in is not available yet. Please use email.') : String(e?.message ?? 'Something went wrong')) } finally { setBusy(false) } }
  const submitEmail = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setErr(tr('Enter a valid email address.'))
    if (pw.length < 8) return setErr(tr('Password must be at least 8 characters.'))
    if (!live()) return done({ method: 'email', email: email.trim().toLowerCase(), name: (create && name.trim()) || email.split('@')[0] })   // offline demo only
    run(async () => fromServer(await call(create ? '/auth/register' : '/auth/login', { json: { email: email.trim(), password: pw, name: name.trim() || undefined } })))
  }
  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr(tr('Enter a valid 10-digit mobile number.'))
    if (!live()) { setErr(''); return setMode('otp') }
    run(async () => { await call('/auth/phone/start', { json: { phone } }); setMode('otp') })
  }
  const verify = () => {
    if (!live()) { if (otp !== '123456') return setErr(tr('That code is not right. Use the demo code shown above.')); return done({ method: 'phone', phone, name: 'Commuter' }) }
    run(async () => fromServer(await call('/auth/phone/verify', { json: { phone, code: otp } })))
  }
  return { mode, setMode, create, setCreate, name, setName, email, setEmail, pw, setPw, phone, setPhone, otp, setOtp, err, setErr, note, setNote, busy, live, submitEmail, sendOtp, verify, reset }
}
export function AuthModal() {
  const { authReq, closeAuth, tr } = useS(); const f = useAuthForm(); const { mode, setMode, create, setCreate, name, setName, email, setEmail, pw, setPw, phone, setPhone, otp, setOtp, err, setErr, note, setNote, busy, live, submitEmail, sendOtp, verify } = f
  const close = () => { closeAuth(); f.reset() }
  return <Modal visible={!!authReq} transparent animationType="slide" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}><Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,14,16,0.5)' }]} onPress={close} accessibilityLabel="Close" />
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} style={{ flexGrow: 0, backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '92%' }} contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}><T w="bold" size={21} h style={{ flex: 1 }}>{mode === 'choose' ? tr('Sign in to save') : mode === 'email' ? tr(create ? 'Create account' : 'Sign in with email') : tr('Sign in with mobile')}</T>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={close} hitSlop={10}><X size={22} color={C.ink} /></Pressable></Row>
        {mode === 'choose' && <>
          <Muted size={15}>{tr('You can browse YatraSetu as a guest. Sign in to save depots, routes and stops, and to share photos.')}</Muted>
          <Btn alt label={tr('Continue with Google')} onPress={() => setNote(tr('Google sign-in is Coming Soon. It needs a Google OAuth client to be set up first.'))} icon={<T w="bold" size={16}>G</T>} />
          <Btn label={tr('Continue with email')} onPress={() => { setMode('email'); setErr('') }} icon={<Mail size={18} color="#fff" />} />
          <Btn alt label={tr('Continue with mobile number')} onPress={() => { setMode('phone'); setErr('') }} icon={<Smartphone size={18} color={C.ink} />} />
          {note ? <Soft><Muted>{note}</Muted></Soft> : null}
          <T w="semi" color={C.ink2} style={{ textAlign: 'center', paddingVertical: 8 }} onPress={close}>{tr('Continue as guest')}</T></>}
        {mode === 'email' && <>
          {create && <Field label={tr('Name')} value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />}
          <Field label={tr('Email')} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoComplete="email" />
          <Field label={tr('Password')} value={pw} onChangeText={setPw} placeholder="At least 8 characters" secureTextEntry autoComplete="password" />
          {err ? <T color={C.rose} size={13.5}>{err}</T> : null}
          <Btn disabled={busy} label={busy ? tr('Please wait…') : tr(create ? 'Create account' : 'Sign in')} onPress={submitEmail} />
          <T w="semi" color={C.blue} style={{ textAlign: 'center' }} onPress={() => { setCreate(!create); setErr('') }}>{tr(create ? 'I already have an account' : 'New here? Create an account')}</T>
          <T color={C.ink2} size={13} style={{ textAlign: 'center' }} onPress={() => setMode('choose')}>{tr('Back')}</T></>}
        {mode === 'phone' && <>
          <Field label={tr('Mobile number (+91)')} value={phone} onChangeText={t => setPhone(t.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit number" keyboardType="number-pad" maxLength={10} />
          {err ? <T color={C.rose} size={13.5}>{err}</T> : null}
          <Btn disabled={busy} label={tr('Send code')} onPress={sendOtp} /><T color={C.ink2} size={13} style={{ textAlign: 'center' }} onPress={() => setMode('choose')}>{tr('Back')}</T></>}
        {mode === 'otp' && <>
          <Soft><T w="semi">{tr('Enter the code sent to')} +91 {phone}</T>{!live() && <Muted>{tr('Offline demo: use code 123456. No SMS is sent.')}</Muted>}</Soft>
          <Field label={tr('Enter the 6-digit code')} value={otp} onChangeText={t => setOtp(t.replace(/\D/g, '').slice(0, 6))} placeholder="123456" keyboardType="number-pad" maxLength={6} />
          {err ? <T color={C.rose} size={13.5}>{err}</T> : null}
          <Btn disabled={busy} label={tr('Verify and sign in')} onPress={verify} /><T color={C.ink2} size={13} style={{ textAlign: 'center' }} onPress={() => setMode('phone')}>{tr('Change number')}</T></>}
        {mode !== 'choose' && !live() && <Muted size={12} style={{ textAlign: 'center' }}>{tr('Offline demo: this account is only stored on this phone.')}</Muted>}
      </ScrollView></KeyboardAvoidingView></Modal>
}

/* ---------- Profile & Settings ---------- */
const SettingRow = ({ icon, title, sub, right, onPress }: { icon: React.ReactNode; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void }) =>
  <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 }}>
    <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
    <View style={{ flex: 1 }}><T w="semi">{title}</T>{sub ? <Muted>{sub}</Muted> : null}</View>{right ?? (onPress ? <ChevronRight size={18} color={C.ink2} /> : null)}</Pressable>
export function Profile() {
  const { mine } = useMedia(); const { push, openSheet } = useNav(); const { tr, lang, setLang, size, setSize, user, signOut, requireAuth, saved, gps, setGps, showToast } = useS()
  const soon = (what: string) => showToast(`${tr(what)}: ${tr('Coming Soon')}`)
  const toggleLoc = async (on: boolean) => {
    if (!on) return void Linking.openSettings().catch(() => {})
    const r = await Location.requestForegroundPermissionsAsync(); setGps(r.status === 'granted' ? 'granted' : 'denied'); if (r.status !== 'granted') Linking.openSettings().catch(() => {})
  }
  const edit = () => openSheet(<EditName />)
  const since = user ? new Date(user.since).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—'
  const contact = user ? (user.email ?? (user.phone ? `+91 ${user.phone.slice(0, 5)} •••••` : '')) : tr('Browsing as a guest')
  return <Page><H1>{tr('Profile & Settings')}</H1>
    <Card style={{ gap: 14 }}>
      <Row style={{ gap: 14 }}><Avatar u={user} size={64} /><View style={{ flex: 1 }}><T w="bold" size={19} lines={1}>{user ? user.name : tr('Guest')}</T><Muted>{contact}</Muted></View>{user && <Pressable accessibilityRole="button" accessibilityLabel={tr('Edit')} onPress={edit} hitSlop={8}><Row style={{ gap: 4 }}><Pencil size={14} color={C.blue} /><T w="semi" size={14} color={C.blue}>{tr('Edit')}</T></Row></Pressable>}</Row>
      <Row style={{ flexWrap: 'wrap' }}><Tag icon={<MapPin size={13} color={C.ink} />}>Delhi NCR</Tag><Tag>{user ? tr(user.method === 'email' ? 'Signed in with email' : user.method === 'phone' ? 'Signed in with mobile' : 'Signed in with Google') : tr('Guest')}</Tag></Row>
      <Row style={{ gap: 0 }}>{[[tr('Saved'), `${saved.length}`], [tr('Photos shared'), `${mine.length}`], [tr('Member since'), since]].map(([k, v], i) => <View key={k} style={{ flex: 1, alignItems: 'center', gap: 2, borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line }}><T w="bold" size={17}>{v}</T><Muted size={12}>{k}</Muted></View>)}</Row>
      {!user && <Btn label={tr('Sign in or create an account')} onPress={() => requireAuth()} icon={<LogIn size={18} color="#fff" />} />}</Card>

    <Label>{tr('Preferences')}</Label>
    <Card style={{ paddingVertical: 4 }}>
      <SettingRow icon={<Languages size={19} color={C.ink} />} title={tr('Language · भाषा')} sub={tr('Switch between English & हिंदी')} right={<Row style={{ gap: 6 }}><Pill label="EN" on={lang === 'en'} onPress={() => setLang('en')} /><Pill label="हिं" on={lang === 'hi'} onPress={() => setLang('hi')} /></Row>} />
      <SettingRow icon={<MapPin size={19} color={C.ink} />} title={tr('Location access')} sub={tr('Used to show nearby stops and depots')} right={<Switch value={gps === 'granted'} onValueChange={toggleLoc} trackColor={{ true: C.live, false: C.chip }} accessibilityLabel={tr('Location access')} />} />
      <SettingRow icon={<Bell size={19} color={C.ink} />} title={tr('Notifications')} sub={tr('Route alerts and transit updates')} right={<Tag small>{tr('Coming Soon')}</Tag>} onPress={() => soon('Notifications')} />
      <SettingRow icon={<Type size={19} color={C.ink} />} title={tr('Text size')} right={<Row style={{ gap: 4 }}>{([[1, 'A'], [1.15, 'A+'], [1.3, 'A++']] as const).map(([v, l]) => <Pill key={v} label={l} on={size === v} onPress={() => setSize(v)} />)}</Row>} /></Card>

    <Label>{tr('Support & information')}</Label>
    <Card style={{ paddingVertical: 4 }}>
      <SettingRow icon={<Ticket size={19} color={C.ink} />} title={tr('My bookings')} sub={tr('Demo bookings and tickets')} onPress={() => push({ name: 'bookings' })} />
      <SettingRow icon={<HelpCircle size={19} color={C.ink} />} title={tr('Help & Support')} sub={tr('Guides and commuter assistance')} onPress={() => soon('Help & Support')} />
      <SettingRow icon={<MessageSquare size={19} color={C.ink} />} title={tr('Send Feedback')} sub={tr('Report an issue or suggest improvements')} onPress={() => openSheet(<Report what="App feedback" />)} />
      <SettingRow icon={<Shield size={19} color={C.ink} />} title={tr('Privacy & Security')} sub={tr('Data handling and security')} onPress={() => soon('Privacy & Security')} />
      <SettingRow icon={<Info size={19} color={C.ink} />} title={tr('About YatraSetu')} sub={tr('How we label data, and app information')} onPress={() => push({ name: 'about' })} /></Card>
    {user && <Btn alt label={tr('Sign out')} onPress={signOut} icon={<LogOut size={18} color={C.ink} />} />}
    <Muted style={{ textAlign: 'center' }}>YatraSetu · {tr('Version')} 1.0.0</Muted>
  </Page>
}
function EditName() {
  const { user, signIn, tr } = useS(); const { closeSheet } = useNav(); const [n, setN] = useState(user?.name ?? '')
  return <View style={{ gap: 12 }}><SheetTitle>{tr('Edit name')}</SheetTitle><Field label={tr('Name')} value={n} onChangeText={setN} autoCapitalize="words" /><Btn label={tr('Save')} onPress={() => { if (user && n.trim()) signIn({ ...user, name: n.trim() }); closeSheet() }} /></View>
}
