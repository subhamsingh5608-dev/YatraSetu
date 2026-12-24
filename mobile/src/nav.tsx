import React, { createContext, useContext, useState } from 'react'
export type Tab = 'home' | 'explore' | 'depots' | 'saved' | 'profile'
export interface Entry { name: 'search' | 'depot' | 'route' | 'bus' | 'stop' | 'routemap' | 'aligarh' | 'about' | 'nearby' | 'routes' | 'media' | 'upload' | 'book' | 'seats' | 'passengers' | 'pay' | 'ticket' | 'bookings' | 'cityticket'; id?: string; q?: string }
interface N { tab: Tab; setTab(t: Tab): void; stack: Entry[]; push(e: Entry): void; pop(): void; goto(t: Tab): void; sheet: React.ReactNode | null; openSheet(n: React.ReactNode): void; closeSheet(): void }
const Ctx = createContext<N>(null as unknown as N); export const useNav = () => useContext(Ctx)
export function Nav({ children }: { children: React.ReactNode }) {
  const [tab, setTabRaw] = useState<Tab>('home'); const [sheet, setSheet] = useState<React.ReactNode | null>(null)
  const [stacks, setStacks] = useState<Record<Tab, Entry[]>>({ home: [], explore: [], depots: [], saved: [], profile: [] })   // every tab keeps its own screens
  const setTab = (t: Tab) => { if (t === tab) setStacks(s => ({ ...s, [t]: [] })); setTabRaw(t) }
  const goto = (t: Tab) => { setStacks(s => ({ ...s, [t]: [] })); setTabRaw(t) }
  const push = (e: Entry) => setStacks(s => ({ ...s, [tab]: [...s[tab], e] }))
  const pop = () => setStacks(s => ({ ...s, [tab]: s[tab].slice(0, -1) }))
  return <Ctx.Provider value={{ tab, setTab, stack: stacks[tab], push, pop, goto, sheet, openSheet: setSheet, closeSheet: () => setSheet(null) }}>{children}</Ctx.Provider>
}
