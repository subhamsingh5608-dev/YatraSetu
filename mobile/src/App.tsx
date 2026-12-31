import React, { useEffect, useState } from 'react'
import { ActivityIndicator, BackHandler, Pressable, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { BlurView } from 'expo-blur'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFonts, InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans'
import { Building2, Compass, Heart, Home as HomeIcon, User } from 'lucide-react-native'
import { configurePlatform, loadRemote } from '../../shared/core'
import { Nav, useNav, type Entry, type Tab } from './nav'
import { Store, useS } from './store'
import { About, Aligarh, Onboarding, RouteDetail, RouteMap, Saved, StopDetail } from './screens'
import { BusScreen, DepotDetail, Depots, Explore, Home, NearbyStops, RoutesList, SearchScreen } from './screens2'
import { SheetHost, T } from './ui'
import { Splash, Welcome } from './welcome'
import { MediaGallery, MediaStore, UploadFlow } from './media'
import { BookTrips, BookingStore, CityTicket, MyBookings, Passengers, Pay, SeatPicker, TicketScreen } from './booking'
import { AppHeader, AuthModal, Profile } from './account'
import { HeaderOn } from './parts'
import { C, SH2 } from './theme'

// Android emulator reaches the computer's localhost at 10.0.2.2. Set EXPO_PUBLIC_API_URL for a phone on Wi-Fi, or 'off' for the bundled sample.
configurePlatform({
  img: n => n,
  storage: { get: k => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v) },
  apiBase: () => process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000',
})

function render(e: Entry) {
  switch (e.name) {
    case 'search': return <SearchScreen q0={e.q} />
    case 'depot': return <DepotDetail id={e.id!} />
    case 'route': return <RouteDetail id={e.id!} />
    case 'bus': return <BusScreen id={e.id!} />
    case 'stop': return <StopDetail name={e.id!} />
    case 'routemap': return <RouteMap id={e.id!} />
    case 'aligarh': return <Aligarh />
    case 'about': return <About />
    case 'media': return <MediaGallery keyId={e.id!} />
    case 'upload': return <UploadFlow keyId={e.id!} />
    case 'book': return <BookTrips id={e.id} />
    case 'seats': return <SeatPicker id={e.id!} />
    case 'passengers': return <Passengers id={e.id!} />
    case 'pay': return <Pay id={e.id!} />
    case 'ticket': return <TicketScreen id={e.id!} />
    case 'bookings': return <MyBookings />
    case 'cityticket': return <CityTicket id={e.id!} />
    case 'nearby': return <NearbyStops />
    case 'routes': return <RoutesList id={e.id ?? 'all'} />
  }
}
const ROOT: Record<Tab, () => React.JSX.Element> = { home: Home, explore: Explore, depots: Depots, saved: Saved, profile: Profile }
const TABS: [Tab, typeof HomeIcon, string][] = [['home', HomeIcon, 'Home'], ['explore', Compass, 'Explore'], ['depots', Building2, 'Depots'], ['saved', Heart, 'Saved'], ['profile', User, 'Profile']]

function Shell() {
  const { tab, setTab, stack, pop } = useNav(); const { tr, toast, onboarded, ready, user, guest } = useS(); const ins = useSafeAreaInsets(); const [splash, setSplash] = useState(true)
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { if (stack.length) { pop(); return true } if (tab !== 'home') { setTab('home'); return true } return false }); return () => h.remove() }, [stack.length, tab])
  if (splash) return <Splash ready={ready} onDone={() => setSplash(false)} />
  if (!user && !guest) return <Welcome />
  if (!onboarded) return <Onboarding />
  const top = stack[stack.length - 1]; const Root = ROOT[tab]
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    {!top && <AppHeader />}
    <HeaderOn.Provider value={!top}><View style={{ flex: 1 }}>{top ? render(top) : <Root />}</View></HeaderOn.Provider>
    {toast && <View style={{ position: 'absolute', left: 20, right: 20, bottom: ins.bottom + 96, backgroundColor: C.ink, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}><T color="#fff" style={{ flex: 1 }}>{toast.msg}</T>{toast.undo ? <Pressable accessibilityRole="button" onPress={toast.undo}><T w="bold" color="#8DB8FF">{tr('Undo')}</T></Pressable> : null}</View>}
    <View accessibilityRole="tablist" style={[{ position: 'absolute', left: 20, right: 20, bottom: ins.bottom + 12, height: 64, borderRadius: 99, overflow: 'hidden', borderWidth: 1, borderColor: C.line }, SH2]}>
      <BlurView intensity={40} tint="light" style={{ flex: 1, flexDirection: 'row', padding: 6, backgroundColor: 'rgba(255,255,255,0.88)' }}>
        {TABS.map(([k, I, l]) => { const on = tab === k; return <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tr(l)} onPress={() => setTab(k)}
          style={{ flex: 1, borderRadius: 99, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? C.ink : 'transparent' }}><I size={21} color={on ? '#fff' : C.ink2} /><T size={10.5} w="semi" color={on ? '#fff' : C.ink2}>{tr(l)}</T></Pressable> })}
      </BlurView></View>
    <SheetHost /><AuthModal /></View>
}
export default function App() {
  const [fonts] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold }); const [ready, setReady] = useState(false)
  useEffect(() => { loadRemote().finally(() => setReady(true)) }, [])   // API, then saved copy, then bundled sample
  if (!fonts || !ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.ink} /></View>
  return <SafeAreaProvider><Store><MediaStore><BookingStore><Nav><StatusBar style="dark" /><Shell /></Nav></BookingStore></MediaStore></Store></SafeAreaProvider>
}
