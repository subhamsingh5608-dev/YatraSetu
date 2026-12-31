import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { setToken } from './api'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { HI } from '../../shared/hi'
import type { Place } from '../../shared/core'

export interface User { method: 'email' | 'phone' | 'google'; name: string; email?: string; phone?: string; since: string; token?: string }
export type SavedItem = { kind: 'route' | 'stop' | 'depot'; id: string }
type Lang = 'en' | 'hi'; export type TextSize = 1 | 1.15 | 1.3; type Gps = 'unknown' | 'granted' | 'denied'; export type Seg = 'routes' | 'buses' | 'stops'
interface S {
  lang: Lang; setLang(l: Lang): void; size: TextSize; setSize(s: TextSize): void; tr(k: string): string; fs(n: number): number
  saved: SavedItem[]; isSaved(i: SavedItem): boolean; toggleSaved(i: SavedItem): void
  gps: Gps; setGps(g: Gps): void; onboarded: boolean; setOnboarded(b: boolean): void; locality: string | null; setLocality(l: string | null): void
  recents: string[]; addRecent(q: string): void; clearRecents(): void; place: Place | null; setPlace(p: Place | null): void; seg: Seg; setSeg(s: Seg): void
  guest: boolean; setGuest(b: boolean): void; user: User | null; signIn(u: User): void; signOut(): void; authReq: { after?: () => void } | null; requireAuth(after?: () => void): void; closeAuth(): void
  toast: { msg: string; undo?: () => void } | null; showToast(msg: string, undo?: () => void): void; ready: boolean
}
const Ctx = createContext<S>(null as unknown as S); export const useS = () => useContext(Ctx)
const KEYS = ['ys.lang', 'ys.size', 'ys.saved', 'ys.gps', 'ys.onb', 'ys.loc', 'ys.recents', 'ys.place', 'ys.user', 'ys.guest'] as const
const parse = <T,>(v: string | null, d: T): T => { try { return v == null ? d : JSON.parse(v) } catch { return d } }
export function Store({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en'); const [size, setSize] = useState<TextSize>(1); const [saved, setSaved] = useState<SavedItem[]>([]); const [gps, setGps] = useState<Gps>('unknown')
  const [onboarded, setOnboarded] = useState(false); const [locality, setLocality] = useState<string | null>(null); const [recents, setRecents] = useState<string[]>([]); const [seg, setSeg] = useState<Seg>('routes'); const [place, setPlace] = useState<Place | null>(null)
  const [guest, setGuest] = useState(false); const [user, setUser] = useState<User | null>(null); const [authReq, setAuthReq] = useState<{ after?: () => void } | null>(null)
  const [toast, setToast] = useState<S['toast']>(null); const [ready, setReady] = useState(false); const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => { AsyncStorage.multiGet([...KEYS]).then(r => { const g = (k: string) => r.find(x => x[0] === k)?.[1] ?? null
    setLang(parse(g('ys.lang'), 'en')); setSize(parse(g('ys.size'), 1)); setSaved(parse(g('ys.saved'), [])); setGps(parse(g('ys.gps'), 'unknown')); setOnboarded(parse(g('ys.onb'), false)); setLocality(parse(g('ys.loc'), null)); setRecents(parse(g('ys.recents'), [])); setPlace(parse(g('ys.place'), null)); setGuest(parse(g('ys.guest'), false)); { const u = parse<User | null>(g('ys.user'), null); setUser(u); setToken(u?.token ?? null) }
  }).catch(() => {}).finally(() => setReady(true)) }, [])
  useEffect(() => { if (ready) AsyncStorage.multiSet([['ys.lang', JSON.stringify(lang)], ['ys.size', JSON.stringify(size)], ['ys.saved', JSON.stringify(saved)], ['ys.gps', JSON.stringify(gps)], ['ys.onb', JSON.stringify(onboarded)], ['ys.loc', JSON.stringify(locality)], ['ys.recents', JSON.stringify(recents)], ['ys.place', JSON.stringify(place)], ['ys.user', JSON.stringify(user)], ['ys.guest', JSON.stringify(guest)]]).catch(() => {}) }, [ready, lang, size, saved, gps, onboarded, locality, recents, place, user, guest])
  const tr = (k: string) => (lang === 'hi' ? (HI as Record<string, string>)[k] ?? k : k)
  const same = (a: SavedItem, b: SavedItem) => a.kind === b.kind && a.id === b.id
  const showToast = useCallback((msg: string, undo?: () => void) => { setToast({ msg, undo }); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), 5000) }, [])
  const isSaved = (i: SavedItem) => saved.some(s => same(s, i))
  const toggleSaved = (i: SavedItem) => { if (!user) { setAuthReq({ after: () => toggleSaved2(i) }); return } toggleSaved2(i) }
  const toggleSaved2 = (i: SavedItem) => { if (isSaved(i)) { setSaved(s => s.filter(x => !same(x, i))); showToast(tr('Removed from Saved'), () => setSaved(s => [...s, i])) } else { setSaved(s => [...s, i]); showToast(tr('Added to Saved')) } }
  const addRecent = (q: string) => { if (q.trim()) setRecents(r => [q, ...r.filter(x => x !== q)].slice(0, 8)) }
  const clearRecents = () => setRecents([])
  const signIn = (u: User) => { setUser(u); setToken(u.token ?? null); const a = authReq?.after; setAuthReq(null); if (a) setTimeout(a, 0) }
  const signOut = () => { setUser(null); setToken(null); setGuest(false) }   // back to the welcome screen
  const requireAuth = (after?: () => void) => { if (user) after?.(); else setAuthReq({ after }) }
  return <Ctx.Provider value={{ lang, setLang, size, setSize, tr, fs: n => Math.round(n * size * 10) / 10, saved, isSaved, toggleSaved, gps, setGps, onboarded, setOnboarded, locality, setLocality, recents, addRecent, clearRecents, place, setPlace, guest, setGuest, user, signIn, signOut, authReq, requireAuth, closeAuth: () => setAuthReq(null), seg, setSeg, toast, showToast, ready }}>{children}</Ctx.Provider>
}
/** Depot name in the current language, and the other language as subtitle */
export const nm = (d: { name: string; hi?: string }, lang: Lang) => (lang === 'hi' && d.hi ? d.hi : d.name)
export const nm2 = (d: { name: string; hi?: string }, lang: Lang) => (lang === 'hi' ? d.name : d.hi)
