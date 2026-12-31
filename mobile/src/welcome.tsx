import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowRight, Bus, Mail, Smartphone } from 'lucide-react-native'
import { Btn, Muted, Soft, T } from './ui'
import { Field, useAuthForm } from './account'
import { useS } from './store'
import { C } from './theme'

/** Brand mark: black rounded square with the bus glyph, as in the app header. */
export const LogoMark = ({ size = 72 }: { size?: number }) => <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Bus size={size * 0.5} color="#fff" strokeWidth={1.8} /></View>

/** Splash: the mark settles in, the name and tagline rise, then the whole screen fades once the app is ready. */
export function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const mark = useRef(new Animated.Value(0)).current, text = useRef(new Animated.Value(0)).current, out = useRef(new Animated.Value(1)).current; const [minDone, setMinDone] = useState(false)
  useEffect(() => { Animated.sequence([
    Animated.timing(mark, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
    Animated.timing(text, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    Animated.delay(450)]).start(() => setMinDone(true)) }, [])
  useEffect(() => { if (minDone && ready) Animated.timing(out, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => onDone()) }, [minDone, ready])
  return <Animated.View accessibilityLabel="YatraSetu" style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: out }}>
    <Animated.View style={{ opacity: mark, transform: [{ scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}><LogoMark size={88} /></Animated.View>
    <Animated.View style={{ alignItems: 'center', gap: 6, marginTop: 22, opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <T w="bold" size={32} style={{ letterSpacing: -0.5 }}>YatraSetu</T><T size={15} color={C.ink2}>Delhi NCR, connected.</T></Animated.View>
  </Animated.View>
}

/** Welcome: sign in or create an account, or explore as a guest. */
export function Welcome() {
  const { tr, setGuest } = useS(); const ins = useSafeAreaInsets(); const f = useAuthForm()
  const { mode, setMode, create, setCreate, name, setName, email, setEmail, pw, setPw, phone, setPhone, otp, setOtp, err, setErr, note, setNote, busy, live, submitEmail, sendOtp, verify } = f
  const emailMode = mode === 'choose' || mode === 'email'
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: ins.top + 28, paddingBottom: ins.bottom + 24, gap: 18 }}>
      <View style={{ gap: 14 }}><LogoMark size={56} />
        <T w="bold" size={32} h style={{ letterSpacing: -0.5 }}>{tr(emailMode ? (create ? 'Create your account' : 'Welcome back') : 'Sign in with mobile')}</T>
        <Muted size={15.5}>{tr('Save routes and stops, share photos and book tickets. Or just look around.')}</Muted></View>

      {emailMode && <View style={{ flexDirection: 'row', backgroundColor: C.soft, borderRadius: 99, padding: 4 }}>{[['Sign in', false], ['Create account', true]].map(([l, v]) => <Pressable key={String(v)} accessibilityRole="tab" accessibilityState={{ selected: create === v }} onPress={() => { setCreate(v as boolean); setErr(''); setMode('email') }} style={{ flex: 1, minHeight: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: create === v ? '#fff' : 'transparent' }}><T w="semi" size={14.5} color={create === v ? C.ink : C.ink2}>{tr(l as string)}</T></Pressable>)}</View>}

      {emailMode && <View style={{ gap: 12 }}>
        {create && <Field label={tr('Name')} value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" autoComplete="name" />}
        <Field label={tr('Email')} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoComplete="email" autoCapitalize="none" />
        <Field label={tr('Password')} value={pw} onChangeText={setPw} placeholder="At least 8 characters" secureTextEntry autoComplete={create ? 'new-password' : 'password'} />
        {err ? <T color={C.rose} size={13.5}>{err}</T> : null}
        <Btn disabled={busy} label={busy ? tr('Please wait…') : tr(create ? 'Create account' : 'Sign in')} onPress={submitEmail} icon={<Mail size={18} color="#fff" />} /></View>}

      {mode === 'phone' && <View style={{ gap: 12 }}>
        <Field label={tr('Mobile number (+91)')} value={phone} onChangeText={t => setPhone(t.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit number" keyboardType="number-pad" maxLength={10} />
        {err ? <T color={C.rose} size={13.5}>{err}</T> : null}<Btn disabled={busy} label={tr('Send code')} onPress={sendOtp} /></View>}
      {mode === 'otp' && <View style={{ gap: 12 }}>
        <Soft><T w="semi">{`${tr('Enter the code sent to')} +91 ${phone}`}</T>{!live() && <Muted>{tr('Offline demo: use code 123456. No SMS is sent.')}</Muted>}</Soft>
        <Field label={tr('Enter the 6-digit code')} value={otp} onChangeText={t => setOtp(t.replace(/\D/g, '').slice(0, 6))} placeholder="123456" keyboardType="number-pad" maxLength={6} />
        {err ? <T color={C.rose} size={13.5}>{err}</T> : null}<Btn disabled={busy} label={tr('Verify and sign in')} onPress={verify} />
        <T color={C.ink2} size={13.5} style={{ textAlign: 'center' }} onPress={() => setMode('phone')}>{tr('Change number')}</T></View>}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, height: 1, backgroundColor: C.chip }} /><Muted size={13}>{tr('or')}</Muted><View style={{ flex: 1, height: 1, backgroundColor: C.chip }} /></View>
      <View style={{ gap: 10 }}>
        {emailMode ? <Btn alt label={tr('Continue with mobile number')} onPress={() => { setMode('phone'); setErr('') }} icon={<Smartphone size={18} color={C.ink} />} /> : <Btn alt label={tr('Use email instead')} onPress={() => { setMode('email'); setErr('') }} icon={<Mail size={18} color={C.ink} />} />}
        <Btn alt label={tr('Continue with Google')} onPress={() => setNote(tr('Google sign-in is Coming Soon.'))} icon={<T w="bold" size={16}>G</T>} />
        {note ? <Muted size={13} style={{ textAlign: 'center' }}>{note}</Muted> : null}</View>

      <View style={{ flex: 1, minHeight: 8 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Explore as a guest')} onPress={() => setGuest(true)} style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <T w="bold" size={16}>{tr('Explore as a guest')}</T><ArrowRight size={18} color={C.ink} /></Pressable>
      {!live() && <Muted size={12} style={{ textAlign: 'center' }}>{tr('Offline demo: accounts are only stored on this phone.')}</Muted>}
    </ScrollView></KeyboardAvoidingView>
}
