import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
export type Tab = 'home' | 'explore' | 'depots' | 'saved' | 'profile'
export interface Entry { name: string; params?: Record<string, string> }
interface Ctx { tab: Tab; stacks: Record<Tab, Entry[]>; push(e: Entry): void; pop(): void; setTab(t: Tab): void; goto(t: Tab, e: Entry[]): void; sheet: ReactNode | null; openSheet(n: ReactNode): void; closeSheet(): void }
const C = createContext<Ctx>(null!)
export const useNav = () => useContext(C)
const root: Record<Tab, Entry[]> = { home: [{ name: 'home' }], explore: [{ name: 'explore' }], depots: [{ name: 'depots' }], saved: [{ name: 'saved' }], profile: [{ name: 'profile' }] }
export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setT] = useState<Tab>('home'); const [stacks, setS] = useState(root); const [sheet, setSheet] = useState<ReactNode | null>(null)
  const push = useCallback((e: Entry) => setS(s => ({ ...s, [tab]: [...s[tab], e] })), [tab])
  const pop = useCallback(() => { if (sheet) return setSheet(null); setS(s => s[tab].length > 1 ? { ...s, [tab]: s[tab].slice(0, -1) } : s) }, [tab, sheet])
  const goto = useCallback((t: Tab, e: Entry[]) => { setT(t); setS(s => ({ ...s, [t]: [...s[t][0] ? [s[t][0]] : [], ...e] })) }, [])
  useEffect(() => { const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') pop() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [pop])
  return <C.Provider value={{ tab, stacks, push, pop, setTab: setT, goto, sheet, openSheet: setSheet, closeSheet: () => setSheet(null) }}>{children}</C.Provider>
}
