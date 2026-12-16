import React, { useEffect, useState } from 'react'
import { ActivityIndicator, BackHandler, Pressable, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFonts, InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans'
import { Building2, Home as HomeIcon, Search as SearchIcon, User } from 'lucide-react-native'
import { configurePlatform, loadRemote } from '../../shared/core'
import { Nav, useNav, type Entry, type Tab } from './nav'
import { Store, useS } from './store'
import { Aligarh, DepotDetail, Depots, Home, Profile, RouteDetail, Search } from './screens'
import { C } from './theme'
import { T } from './ui'

// Android emulator reaches the computer's localhost at 10.0.2.2. Set EXPO_PUBLIC_API_URL for a phone on Wi-Fi, or 'off' for sample data only.
configurePlatform({
  img: n => n,
  storage: { get: k => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v) },
  apiBase: () => process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000',
})

function render(e: Entry) {
  switch (e.name) {
    case 'depot': return <DepotDetail id={e.id!} />
    case 'route': return <RouteDetail id={e.id!} />
    case 'aligarh': return <Aligarh />
    default: return <Home />
  }
}
const ROOT: Record<Tab, () => React.JSX.Element> = { home: Home, search: Search, depots: Depots, profile: Profile }
const TABS: [Tab, typeof HomeIcon, string][] = [['home', HomeIcon, 'Home'], ['search', SearchIcon, 'Search'], ['depots', Building2, 'Depots'], ['profile', User, 'Profile']]

function Shell() {
  const { tab, setTab, stack, pop } = useNav(); const { tr } = useS(); const ins = useSafeAreaInsets()
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { if (stack.length) { pop(); return true } if (tab !== 'home') { setTab('home'); return true } return false }); return () => h.remove() }, [stack.length, tab])
  const top = stack[stack.length - 1]; const Root = ROOT[tab]
  return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
    <View style={{ flex: 1 }}>{top ? render(top) : <Root />}</View>
    <View accessibilityRole="tablist" style={{ position: 'absolute', left: 14, right: 14, bottom: ins.bottom + 10, flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 34, padding: 6, borderWidth: 1, borderColor: C.line, elevation: 8, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 18 }}>
      {TABS.map(([k, I, l]) => { const on = tab === k; return <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tr(l)} onPress={() => setTab(k)}
        style={{ minWidth: 64, minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : 'transparent' }}><I size={22} color={on ? '#fff' : C.ink2} /><T size={11} bold="semi" color={on ? '#fff' : C.ink2}>{tr(l)}</T></Pressable> })}
    </View></View>
}

export default function App() {
  const [fonts] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold }); const [ready, setReady] = useState(false)
  useEffect(() => { loadRemote().finally(() => setReady(true)) }, [])   // API, then saved copy, then bundled sample
  if (!fonts || !ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.ink} /></View>
  return <SafeAreaProvider><Store><Nav><StatusBar style="dark" /><Shell /></Nav></Store></SafeAreaProvider>
}
