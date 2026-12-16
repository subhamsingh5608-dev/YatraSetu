import type { CSSProperties, ReactNode } from 'react'
import { ArrowLeft, Ban, Clock, CircleHelp, Heart, Phone, Radio } from 'lucide-react'
import { useNav } from './nav'
import { useStore, tr } from './store'
import { img, type Status, type Route } from './data'

export const bg = (n: string): CSSProperties => ({ backgroundImage: `url(${img(n)})` })
export const Chip = ({ s, children }: { s: Status; children?: ReactNode }) => {
  const label = { LIVE: 'Live', SCHEDULED: 'Scheduled', UNVERIFIED: 'Unverified', UNAVAILABLE: 'Unavailable' }[s]
  const I = { LIVE: Radio, SCHEDULED: Clock, UNVERIFIED: CircleHelp, UNAVAILABLE: Ban }[s]
  return <span className={`chip ${s}`}><I size={14} aria-hidden />{children ?? tr(label)}</span>
}
export const Board = ({ id, big, w }: { id: string; big?: boolean; w?: boolean }) => <span className={`board${big ? ' big' : ''}${w ? ' w' : ''}`}>{id}</span>
export function AppBar({ title, right }: { title: string; right?: ReactNode }) {
  const { pop } = useNav()
  return <header className="appbar"><button className="iconbtn" aria-label={tr('Back')} onClick={pop}><ArrowLeft size={20} /></button><h1 className="h3">{title}</h1><div style={{ minWidth: 44 }}>{right}</div></header>
}
export function SaveBtn({ kind, id, glass }: { kind: 'route' | 'stop' | 'depot'; id: string; glass?: boolean }) {
  const { isSaved, toggleSaved } = useStore(); const on = isSaved({ kind, id })
  return <button className={`iconbtn${glass ? ' glass' : ''}${on ? ' on' : ''}`} aria-label={tr(on ? 'Remove from saved' : 'Save')} aria-pressed={on} onClick={() => toggleSaved({ kind, id })}><Heart size={20} fill={on ? 'currentColor' : 'none'} /></button>
}
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const { closeSheet } = useNav()
  return <div className="sheet-wrap" role="dialog" aria-label={title}>
    <div className="scrim" onClick={closeSheet} />
    <div className="sheet" onPointerDown={e => { const y0 = e.clientY, el = e.currentTarget; const mv = (m: PointerEvent) => { if (m.clientY - y0 > 120) { closeSheet(); cleanup() } }; const cleanup = () => { el.removeEventListener('pointermove', mv as never); removeEventListener('pointerup', cleanup) }; if ((e.target as HTMLElement).classList.contains('handle')) { el.addEventListener('pointermove', mv as never); addEventListener('pointerup', cleanup) } }}>
      <div className="handle" /><h2 style={{ marginBottom: 14, fontSize: '1.25rem' }}>{title}</h2>{children}
    </div></div>
}
export const linkLabel = (r: Route) => tr(r.depotLink === 'confirmed' ? 'Confirmed depot' : r.depotLink === 'serves-stop' ? 'Serves depot stop' : 'Depot not confirmed')
export function RouteRow({ r }: { r: Route }) {
  const { push } = useNav()
  return <button className="card" style={{ padding: 12 }} onClick={() => push({ name: 'route', params: { id: r.id } })}>
    <div className="row" style={{ gap: 12 }}><div className="thumb" style={bg(r.img)} />
      <div style={{ flex: 1, minWidth: 0 }}><div className="row"><Board id={r.id} /><span className="tag" style={{ minHeight: 24, fontSize: '0.75rem' }}>{r.operator}</span></div>
        <div style={{ marginTop: 6, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.from} → {r.to}</div>
        <div className="muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.first ? `${tr('First')} ${r.first}${r.last ? ` · ${tr('Last')} ${r.last}` : ''}` : tr('Timetable not loaded yet')}</div></div></div>
    <div style={{ marginTop: 10 }}><Chip s={r.timesStatus} /></div></button>
}
export const Call = ({ n, label, alt }: { n: string; label?: string; alt?: boolean }) => <a className={`btn block${alt ? ' alt' : ''}`} href={`tel:${n.replace(/[^+\d]/g, '')}`}><Phone size={18} />{label ?? n}</a>
