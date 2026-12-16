import { useEffect, useState, type ReactNode } from 'react'
import { loadRemote } from './data'
import { NavProvider, useNav, type Entry, type Tab } from './nav'
import { StoreProvider, useStore, useT, tr } from './store'
import * as S from './screens'
import { Home, Compass, Building2, Heart, User } from 'lucide-react'

function render(e: Entry): ReactNode {
  const p = e.params ?? {}
  switch (e.name) {
    case 'home': return <S.Home />; case 'explore': return <S.Explore />; case 'depots': return <S.Depots />; case 'saved': return <S.Saved />; case 'profile': return <S.Profile />
    case 'search': return <S.Search q0={p.q} />; case 'bus': return <S.Bus id={p.id} />; case 'route': return <S.RouteDetail id={p.id} />
    case 'aligarh': return <S.Aligarh />; case 'routemap': return <S.RouteMap id={p.id} />; case 'stop': return <S.StopDetail name={p.name} />; case 'depot': return <S.DepotDetail id={p.id} />; case 'about': return <S.About />
  }
  return null
}
const TABS: [Tab, typeof Home][] = [['home', Home], ['explore', Compass], ['depots', Building2], ['saved', Heart], ['profile', User]]
function Shell() {
  const { tab, stacks, setTab, sheet } = useNav(); const { toast, showToast, onboarded } = useStore(); const t = useT()
  if (!onboarded) return <div className="phone"><S.Onboarding /></div>
  return <div className="phone">
    <div className="panes">{TABS.map(([k]) => <div key={k} className="pane" data-off={k === tab ? '' : '1'}>
      {stacks[k].map((e, i) => <main key={i} className={`layer${i ? " pushed" : ""}`} data-off={i === stacks[k].length - 1 ? '' : '1'}>{render(e)}</main>)}</div>)}
      {sheet}
      {toast && <div className="toast" role="status"><span style={{ flex: 1 }}>{toast.msg}</span>{toast.undo && <button onClick={() => { toast.undo!(); showToast(tr('Restored')) }}>{tr('Undo')}</button>}</div>}</div>
    <nav className="dock" aria-label="Main">{TABS.map(([k, I]) => <button key={k} aria-current={k === tab ? 'page' : undefined} onClick={() => setTab(k)}><I size={20} aria-hidden />{t(k)}</button>)}</nav>
  </div>
}
export default function App() {
  const [ready, setReady] = useState(false)
  useEffect(() => { loadRemote().finally(() => setReady(true)) }, [])
  if (!ready) return <div className="stage"><div className="phone" style={{ placeItems: 'center', display: 'grid' }}><div className="muted" role="status">{tr('Loading YatraSetu…')}</div></div></div>
  return <StoreProvider><NavProvider><div className="stage"><Shell /></div></NavProvider></StoreProvider>
}
