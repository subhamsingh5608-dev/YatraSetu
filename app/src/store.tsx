import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
export type SavedItem = { kind: 'route' | 'stop' | 'depot'; id: string }
interface S { seg: 'routes' | 'buses' | 'stops'; setSeg(s: 'routes' | 'buses' | 'stops'): void; lang: 'en' | 'hi'; setLang(l: 'en' | 'hi'): void; hc: boolean; setHc(b: boolean): void; rm: boolean; setRm(b: boolean): void; fs: 'md' | 'lg' | 'xl'; setFs(f: 'md' | 'lg' | 'xl'): void
  saved: SavedItem[]; isSaved(i: SavedItem): boolean; toggleSaved(i: SavedItem): void
  toast: { msg: string; undo?: () => void } | null; showToast(msg: string, undo?: () => void): void
  gps: 'unknown' | 'granted' | 'denied'; setGps(g: 'unknown' | 'granted' | 'denied'): void; onboarded: boolean; setOnboarded(b: boolean): void
  locality: string | null; setLocality(l: string | null): void; recents: string[]; addRecent(q: string): void }
import { HI } from './hi'
let CUR: 'en' | 'hi' = 'en'
/** Translate a UI string. Reads the language set by the provider during render, so every re-render picks it up. */
export const tr = (s: string): string => (CUR === 'hi' ? HI[s] ?? s : s)
/** Depot name in the current language, and the other-language name as a subtitle. */
export const nm = (d: { name: string; hi?: string }) => (CUR === 'hi' && d.hi ? d.hi : d.name)
export const nm2 = (d: { name: string; hi?: string }) => (CUR === 'hi' ? d.name : d.hi)
const C = createContext<S>(null!); export const useStore = () => useContext(C)
const ld = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
const sv = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }
export function StoreProvider({ children }: { children: ReactNode }) {
  const [seg, setSeg] = useState<'routes' | 'buses' | 'stops'>('routes'); const [lang, setLang] = useState<'en' | 'hi'>(() => ld('ys.lang', 'en')); const [hc, setHc] = useState(() => ld('ys.hc', false)); const [rm, setRm] = useState(() => ld('ys.rm', false)); const [fs, setFs] = useState<'md' | 'lg' | 'xl'>(() => ld('ys.fs', 'md'))
  const [saved, setSaved] = useState<SavedItem[]>(() => ld('ys.saved', [])); const [gps, setGps] = useState<'unknown' | 'granted' | 'denied'>(() => ld('ys.gps', 'unknown'))
  const [onboarded, setOnboarded] = useState(() => ld('ys.onb', false)); const [locality, setLocality] = useState<string | null>(() => ld('ys.loc', null))
  const [recents, setRecents] = useState<string[]>(() => ld('ys.recents', [])); const [toast, setToast] = useState<S['toast']>(null)
  useEffect(() => sv('ys.lang', lang), [lang]); useEffect(() => sv('ys.hc', hc), [hc]); useEffect(() => sv('ys.rm', rm), [rm]); useEffect(() => sv('ys.fs', fs), [fs]); useEffect(() => sv('ys.saved', saved), [saved])
  useEffect(() => sv('ys.gps', gps), [gps]); useEffect(() => sv('ys.onb', onboarded), [onboarded]); useEffect(() => sv('ys.loc', locality), [locality]); useEffect(() => sv('ys.recents', recents), [recents])
  useEffect(() => { document.documentElement.dataset.hc = hc ? '1' : ''; document.documentElement.dataset.rm = rm ? '1' : ''; document.documentElement.dataset.fs = fs; document.documentElement.lang = lang }, [hc, rm, lang, fs])
  CUR = lang
  const same = (a: SavedItem, b: SavedItem) => a.kind === b.kind && a.id === b.id
  const showToast = useCallback((msg: string, undo?: () => void) => { setToast({ msg, undo }); setTimeout(() => setToast(t => (t && t.msg === msg ? null : t)), 5000) }, [])
  const isSaved = (i: SavedItem) => saved.some(s => same(s, i))
  const toggleSaved = (i: SavedItem) => { if (isSaved(i)) { setSaved(s => s.filter(x => !same(x, i))); showToast(tr('Removed from Saved'), () => setSaved(s => [...s, i])) } else { setSaved(s => [...s, i]); showToast(tr('Added to Saved')) } }
  const addRecent = (q: string) => setRecents(r => [q, ...r.filter(x => x !== q)].slice(0, 5))
  return <C.Provider value={{ seg, setSeg, lang, setLang, hc, setHc, rm, setRm, fs, setFs, saved, isSaved, toggleSaved, toast, showToast, gps, setGps, onboarded, setOnboarded, locality, setLocality, recents, addRecent }}>{children}</C.Provider>
}
export const T: Record<string, [string, string]> = {
  home: ['Home', 'होम'], explore: ['Explore', 'खोजें'], depots: ['Depots', 'डिपो'], saved: ['Saved', 'सहेजे'], profile: ['Profile', 'प्रोफ़ाइल'],
  search: ['Search bus number, route, stop or depot', 'बस नंबर, रूट, स्टॉप या डिपो खोजें'], hello: ['Good morning, Commuter', 'सुप्रभात, यात्री'],
  plan: ['Plan your transit across Delhi NCR', 'दिल्ली एनसीआर में अपनी यात्रा की योजना बनाएं'], call: ['Call depot helpline', 'डिपो हेल्पलाइन पर कॉल करें'],
  buses: ['Buses', 'बसें'], routes: ['Routes', 'रूट'], stops: ['Stops', 'स्टॉप'], nodata: ['No saved lines yet', 'अभी कोई सहेजा रूट नहीं'] }
export const useT = () => { const { lang } = useStore(); return (k: string) => (T[k] ? T[k][lang === 'en' ? 0 : 1] : k) }
