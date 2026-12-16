import React, { createContext, useContext, useState } from 'react'
export type Tab = 'home' | 'search' | 'depots' | 'profile'
export interface Entry { name: 'home' | 'search' | 'depots' | 'profile' | 'depot' | 'route' | 'aligarh' | 'stop'; id?: string }
interface N { tab: Tab; setTab(t: Tab): void; stack: Entry[]; push(e: Entry): void; pop(): void }
const Ctx = createContext<N>(null as unknown as N); export const useNav = () => useContext(Ctx)
export function Nav({ children }: { children: React.ReactNode }) {
  const [tab, setTabRaw] = useState<Tab>('home')
  const [stacks, setStacks] = useState<Record<Tab, Entry[]>>({ home: [], search: [], depots: [], profile: [] })   // each tab remembers its own screens
  const setTab = (t: Tab) => { if (t === tab) setStacks(s => ({ ...s, [t]: [] })); setTabRaw(t) }
  const push = (e: Entry) => setStacks(s => ({ ...s, [tab]: [...s[tab], e] }))
  const pop = () => setStacks(s => ({ ...s, [tab]: s[tab].slice(0, -1) }))
  return <Ctx.Provider value={{ tab, setTab, stack: stacks[tab], push, pop }}>{children}</Ctx.Provider>
}
