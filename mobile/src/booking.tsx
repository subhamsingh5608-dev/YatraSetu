import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, CheckCircle2, ChevronDown, Minus, Plus, Search, Ticket, X } from 'lucide-react-native'
import { routeById } from '../../shared/core'
import { AppBar, Btn, Card, Chip, Label, Muted, Pill, Ribbon, Row, Soft, T } from './ui'
import { Page } from './parts'
import { ApiError, apiBase, call } from './api'
import { useNav } from './nav'
import { useS } from './store'
import { C } from './theme'

/* BOOKING: demo provider. The server marks every response demo:true; nothing here sells a real ticket or takes money. */
export const DEMO_TEXT = 'Demo booking. Not a valid ticket. No payment is taken.'
export interface Trip { tripKey: string; time: string; departS: number; route: string; boardAt: string; arriveStop: string; arriveTime: string | null; durationMin: number; farePaise: number; seatsLeft?: number }
interface Pax { name: string; age: string; gender: 'F' | 'M' | 'O' }
interface Draft { kind: 'outstation' | 'city'; trip?: Trip; date: string; seats: string[]; pax: Pax[]; city?: { route: string; from: string; to: string; stops: number; count: number; ac: boolean }; clientRef: string }
export interface Booking { ref: string; kind: 'outstation' | 'city'; title: string; from: string; to: string; date: string; departS: number | null; seats: string[]; passengers: { name: string; age?: number }[]; amountPaise: number; payMethod: string; status: 'confirmed' | 'cancelled'; createdAt: string }

interface Ctx { draft: Draft | null; start(d: Omit<Draft, 'clientRef' | 'seats' | 'pax'> & Partial<Draft>): void; set(p: Partial<Draft>): void }
const BC = createContext<Ctx>(null as unknown as Ctx)
const useDraft = () => useContext(BC)
export function BookingStore({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const v = useMemo<Ctx>(() => ({ draft, start: d => setDraft({ seats: [], pax: [], clientRef: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ...d } as Draft), set: p => setDraft(x => (x ? { ...x, ...p } : x)) }), [draft])
  return <BC.Provider value={v}>{children}</BC.Provider>
}

const rs = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const hhmm = (s: number) => `${String(Math.floor((s % 86400) / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`
const istDay = (offset: number) => new Date(Date.now() + 5.5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10)
const dayLabel = (d: string) => new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
const cityFare = (stops: number, ac: boolean) => (ac ? [10, 15, 20, 25] : [5, 10, 15, 15])[stops <= 5 ? 0 : stops <= 12 ? 1 : stops <= 25 ? 2 : 3]
const errText = (e: unknown, tr: (s: string) => string) => (e instanceof ApiError ? (e.status === 0 ? tr('Could not reach the server. Check your connection and try again.') : e.message) : tr('Something went wrong'))

const DemoBanner = () => { const { tr } = useS(); return <Ribbon><T size={13.5} color={C.amberInk}><T w="bold" size={13.5} color={C.amberInk}>{tr('Demo booking.')} </T>{tr('Not a valid ticket. No payment is taken. Fares and seat availability are placeholders until an operator partnership is in place.')}</T></Ribbon> }
const NeedServer = () => { const { tr } = useS(); return <Card><T w="bold">{tr('Booking needs the server.')}</T><Muted>{tr('Connect the app to the YatraSetu server to search trips and book.')}</Muted></Card> }
const Stepper = ({ step }: { step: number }) => { const { tr } = useS(); return <Row style={{ gap: 6 }}>{[tr('Seats'), tr('Passengers'), tr('Pay')].map((l, i) => <View key={l} style={{ flex: 1, gap: 4 }}><View style={{ height: 4, borderRadius: 2, backgroundColor: i <= step ? C.ink : C.chip }} /><Muted size={12}>{l}</Muted></View>)}</Row> }

/* 1. Trips for a day */
export function BookTrips({ id }: { id?: string }) {
  const { push } = useNav(); const { tr } = useS(); const { start } = useDraft(); const [from, to] = (id ?? 'out:noida:aligarh').split(':').slice(1)
  const [date, setDate] = useState(istDay(0)); const [res, setRes] = useState<{ from: string; to: string; trips: Trip[] } | null | undefined>(undefined); const [err, setErr] = useState('')
  useEffect(() => { let on = true; setRes(undefined); setErr(''); if (!apiBase()) { setRes(null); return } call(`/booking/trips?from=${from}&to=${to}&date=${date}`).then(r => on && setRes(r)).catch(e => { if (on) { setErr(errText(e, tr)); setRes(null) } }); return () => { on = false } }, [from, to, date])
  return <View style={{ flex: 1 }}><AppBar title={tr('Book a bus')} /><Page top={false}>
    <DemoBanner />
    <Row style={{ flexWrap: 'wrap' }}>{[0, 1, 2, 3, 4, 5, 6].map(o => <Pill key={o} label={o === 0 ? tr('Today') : o === 1 ? tr('Tomorrow') : dayLabel(istDay(o))} on={date === istDay(o)} onPress={() => setDate(istDay(o))} />)}</Row>
    {res === undefined && <Soft><T color={C.ink2}>…</T></Soft>}
    {res === null && (err ? <Card><T w="bold">{tr('Could not load trips')}</T><Muted>{err}</Muted></Card> : <NeedServer />)}
    {res && <><T w="bold" size={18}>{`${res.from} → ${res.to}`}</T>
      {res.trips.length === 0 ? <Card><T>{tr('No bookable departures on this day.')}</T></Card> : res.trips.map(t => <Card key={t.tripKey} style={{ padding: 14, gap: 10 }} onPress={() => { start({ kind: 'outstation', trip: t, date }); push({ name: 'seats', id: t.tripKey }) }} label={`${t.time} ${t.boardAt}`}>
        <Row style={{ justifyContent: 'space-between' }}><T w="bold" size={22}>{t.time}</T><T w="bold" size={18}>{rs(t.farePaise)}</T></Row>
        <T w="semi">{`${title(t.boardAt)} → ${title(t.arriveStop)}`}</T>
        <Row style={{ flexWrap: 'wrap' }}><Chip s="UNVERIFIED">{tr('Demo fare')}</Chip><Muted>{`${Math.floor(t.durationMin / 60)}h ${t.durationMin % 60}m${t.arriveTime ? ` · ${tr('arrives about')} ${t.arriveTime}` : ''} · ${tr('Bus')} ${t.route}`}</Muted></Row>
        {t.seatsLeft != null ? <Muted>{`${t.seatsLeft} ${tr('seats left (demo)')}`}</Muted> : null}</Card>)}</>}
  </Page></View>
}

/* 2. Seat map */
export function SeatPicker({ id }: { id: string }) {
  const { push } = useNav(); const { tr, requireAuth } = useS(); const { draft, set } = useDraft(); const [taken, setTaken] = useState<string[] | null>(null); const [err, setErr] = useState('')
  useEffect(() => { call<{ taken: string[] }>(`/booking/seats?tripKey=${encodeURIComponent(id)}`).then(r => setTaken(r.taken)).catch(e => setErr(errText(e, tr))) }, [id])
  if (!draft?.trip) return <View style={{ flex: 1 }}><AppBar title={tr('Select seats')} /><Page top={false}><Card><T>{tr('Start from the trip list to choose seats.')}</T></Card></Page></View>
  const sel = draft.seats; const t = draft.trip
  const toggle = (s: string) => set({ seats: sel.includes(s) ? sel.filter(x => x !== s) : sel.length < 6 ? [...sel, s] : sel })
  const seat = (s: string) => { const isTaken = taken?.includes(s); const on = sel.includes(s); return <Pressable key={s} disabled={!taken || isTaken} accessibilityRole="button" accessibilityLabel={`${tr('Seat')} ${s}${isTaken ? `, ${tr('taken')}` : ''}`} accessibilityState={{ selected: on, disabled: !!isTaken }} onPress={() => toggle(s)} style={{ width: 52, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : isTaken ? C.chip : '#fff', borderWidth: 1.5, borderColor: isTaken ? C.chip : C.ink }}><T w="semi" size={13} color={on ? '#fff' : isTaken ? C.ink2 : C.ink}>{s}</T></Pressable> }
  return <View style={{ flex: 1 }}><AppBar title={tr('Select seats')} /><Page top={false}>
    <Stepper step={0} /><DemoBanner />
    <Card style={{ gap: 4 }}><T w="bold">{`${title(t.boardAt)} → ${title(t.arriveStop)}`}</T><Muted>{`${dayLabel(draft.date)} · ${t.time} · ${tr('Bus')} ${t.route} · ${rs(t.farePaise)} ${tr('per seat')}`}</Muted></Card>
    {err ? <Card><Muted>{err}</Muted></Card> : null}
    <Card style={{ alignItems: 'center', gap: 8 }}>
      <Row style={{ gap: 14 }}>{[[tr('Free'), '#fff', C.ink], [tr('Selected'), C.ink, C.ink], [tr('Taken'), C.chip, C.chip]].map(([l, bg, bd]) => <Row key={l} style={{ gap: 6 }}><View style={{ width: 16, height: 16, borderRadius: 5, backgroundColor: bg, borderWidth: 1.5, borderColor: bd }} /><Muted size={12.5}>{l}</Muted></Row>)}</Row>
      {Array.from({ length: 10 }, (_, r) => <Row key={r} style={{ gap: 8 }}>{['A', 'B'].map(c => seat(`${r + 1}${c}`))}<View style={{ width: 22 }} />{['C', 'D'].map(c => seat(`${r + 1}${c}`))}</Row>)}</Card>
    <Card style={{ gap: 6 }}><Row style={{ justifyContent: 'space-between' }}><T w="semi">{sel.length ? `${tr('Seats')}: ${sel.join(', ')}` : tr('Choose up to 6 seats')}</T><T w="bold">{rs(t.farePaise * sel.length)}</T></Row>
      <Btn disabled={!sel.length} label={tr('Continue')} onPress={() => requireAuth(() => { set({ pax: sel.map((_, i) => draft.pax[i] ?? { name: '', age: '', gender: 'O' }) }); push({ name: 'passengers', id }) })} /></Card>
  </Page></View>
}

/* 3. Passenger details */
export function Passengers({ id }: { id: string }) {
  const { push } = useNav(); const { tr } = useS(); const { draft, set } = useDraft()
  if (!draft?.trip) return null
  const upd = (i: number, p: Partial<Pax>) => set({ pax: draft.pax.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const ok = draft.pax.length > 0 && draft.pax.every(p => p.name.trim().length >= 2 && Number(p.age) >= 1 && Number(p.age) <= 110)
  const input = { backgroundColor: C.chip, borderRadius: 14, paddingHorizontal: 14, height: 48, color: C.ink, fontSize: 15 } as const
  return <View style={{ flex: 1 }}><AppBar title={tr('Passenger details')} /><Page top={false}>
    <Stepper step={1} />
    {draft.pax.map((p, i) => <Card key={i} style={{ gap: 10 }}><Row style={{ justifyContent: 'space-between' }}><T w="bold">{`${tr('Passenger')} ${i + 1}`}</T><Chip s="SCHEDULED">{`${tr('Seat')} ${draft.seats[i]}`}</Chip></Row>
      <TextInput value={p.name} onChangeText={v => upd(i, { name: v })} placeholder={tr('Full name')} placeholderTextColor={C.ink2} accessibilityLabel={`${tr('Full name')} ${i + 1}`} style={input} autoCapitalize="words" />
      <TextInput value={p.age} onChangeText={v => upd(i, { age: v.replace(/\D/g, '').slice(0, 3) })} placeholder={tr('Age')} placeholderTextColor={C.ink2} keyboardType="number-pad" accessibilityLabel={`${tr('Age')} ${i + 1}`} style={input} />
      <Row>{([['F', 'Female'], ['M', 'Male'], ['O', 'Other']] as const).map(([g, l]) => <Pill key={g} label={tr(l)} on={p.gender === g} onPress={() => upd(i, { gender: g })} />)}</Row></Card>)}
    <Btn disabled={!ok} label={tr('Continue to payment')} onPress={() => push({ name: 'pay', id })} />
  </Page></View>
}

/* 4. Payment (test mode: no card details are collected and no money moves) */
const METHODS = [['upi', 'UPI', 'Pay with any UPI app'], ['card', 'Debit or credit card', 'Test mode: no card details are collected'], ['netbanking', 'Netbanking', 'Test mode: you are not sent to a bank']] as const
export function Pay({ id }: { id: string }) {
  const { push } = useNav(); const { tr } = useS(); const { draft } = useDraft(); const [m, setM] = useState<'upi' | 'card' | 'netbanking'>('upi'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  if (!draft) return null
  const city = draft.kind === 'city' ? draft.city! : null; const t = draft.trip
  const total = city ? cityFare(city.stops, city.ac) * city.count * 100 : (t?.farePaise ?? 0) * draft.seats.length
  const go = async () => { setBusy(true); setErr(''); try {
    const body = city ? { kind: 'city', city, payMethod: m, clientRef: draft.clientRef } : { kind: 'outstation', tripKey: t!.tripKey, seats: draft.seats, passengers: draft.pax.map(p => ({ name: p.name.trim(), age: Number(p.age), gender: p.gender })), payMethod: m, clientRef: draft.clientRef }
    const b = await call<Booking>('/booking', { json: body }); push({ name: 'ticket', id: b.ref }) } catch (e) { setErr(errText(e, tr)); setBusy(false) } }
  return <View style={{ flex: 1 }}><AppBar title={tr('Payment')} /><Page top={false}>
    <Stepper step={2} /><DemoBanner />
    <Card style={{ gap: 6 }}><T w="bold">{city ? `${tr('Bus')} ${city.route}${city.ac ? ' (AC)' : ''}` : `${title(t!.boardAt)} → ${title(t!.arriveStop)}`}</T>
      <Muted>{city ? `${city.from} → ${city.to} · ${city.count} ${tr('passengers')}` : `${dayLabel(draft.date)} · ${t!.time} · ${tr('Seats')} ${draft.seats.join(', ')}`}</Muted>
      <View style={{ height: 1, backgroundColor: C.chip, marginVertical: 6 }} /><Row style={{ justifyContent: 'space-between' }}><T w="semi">{tr('Total (demo fare)')}</T><T w="bold" size={20}>{rs(total)}</T></Row></Card>
    <Label>{tr('Payment method')}</Label>
    {METHODS.map(([k, l, s]) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: m === k }} onPress={() => setM(k)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: m === k ? C.ink : C.line, backgroundColor: '#fff' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>{m === k ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.ink }} /> : null}</View><View style={{ flex: 1 }}><T w="semi">{tr(l)}</T><Muted size={12.5}>{tr(s)}</Muted></View></Pressable>)}
    {err ? <Ribbon><T size={13.5} color={C.amberInk}>{err}</T></Ribbon> : null}
    <Btn disabled={busy} label={busy ? tr('Booking…') : `${tr('Confirm demo booking')} · ${rs(total)}`} onPress={go} />
    <Muted size={12.5} style={{ textAlign: 'center' }}>{tr('No money is taken. This creates a demo booking only.')}</Muted>
  </Page></View>
}

/* 5. Ticket */
export function TicketScreen({ id }: { id: string }) {
  const { pop, push } = useNav(); const { tr } = useS(); const [b, setB] = useState<Booking | null | undefined>(undefined); const [err, setErr] = useState(''); const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false)
  useEffect(() => { call<Booking>(`/booking/${id}`).then(setB).catch(e => { setErr(errText(e, tr)); setB(null) }) }, [id])
  const cancel = async () => { setBusy(true); setErr(''); try { setB(await call<Booking>(`/booking/${id}/cancel`, { method: 'POST', json: {} })); setAsk(false) } catch (e) { setErr(errText(e, tr)) } finally { setBusy(false) } }
  return <View style={{ flex: 1 }}><AppBar title={tr('Your ticket')} /><Page top={false}>
    {b === undefined && <Soft><T color={C.ink2}>…</T></Soft>}
    {b === null && <Card><T w="bold">{tr('Could not load this ticket')}</T><Muted>{err}</Muted></Card>}
    {b && <>
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 6 }}><CheckCircle2 size={38} color={b.status === 'confirmed' ? C.live : C.ink2} /><T w="bold" size={21}>{b.status === 'confirmed' ? tr('Demo booking confirmed') : tr('Booking cancelled')}</T></View>
      <View style={{ backgroundColor: '#FFF1E2', borderRadius: 16, padding: 12 }}><T w="bold" size={13.5} color={C.amberInk} style={{ textAlign: 'center' }}>{tr('DEMO ONLY · NOT VALID FOR TRAVEL · NO PAYMENT TAKEN')}</T></View>
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}><Label>{tr('Booking reference')}</Label><T w="bold" size={16}>{b.ref}</T></Row>
        <T w="bold" size={18}>{b.title}</T>
        <T w="semi">{`${title(b.from)} → ${title(b.to)}`}</T>
        <Muted>{`${dayLabel(b.date)}${b.departS != null ? ` · ${hhmm(b.departS)}` : ''}${b.seats.length ? ` · ${tr('Seats')} ${b.seats.join(', ')}` : ''}`}</Muted>
        <View style={{ height: 1, backgroundColor: C.chip }} />
        {b.passengers.map((p, i) => <Row key={i} style={{ justifyContent: 'space-between' }}><T>{p.name}</T>{b.seats[i] ? <Muted>{`${tr('Seat')} ${b.seats[i]}`}</Muted> : null}</Row>)}
        <View style={{ height: 1, backgroundColor: C.chip }} />
        <Row style={{ justifyContent: 'space-between' }}><T w="semi">{tr('Demo fare')}</T><T w="bold">{rs(b.amountPaise)}</T></Row>
        <Muted size={12.5}>{`${tr('Test payment method')}: ${b.payMethod.toUpperCase()}`}</Muted></Card>
      {b.kind === 'city' ? <Muted size={12.5}>{tr('City bus tickets cannot be cancelled.')}</Muted> : b.status === 'confirmed' ? (ask
        ? <Card style={{ gap: 10 }}><T w="bold">{tr('Cancel this booking?')}</T><Muted>{tr('Your seats will be released. Cancellation closes 2 hours before departure.')}</Muted>{err ? <T size={13.5} color={C.rose}>{err}</T> : null}<Btn disabled={busy} label={tr('Yes, cancel booking')} onPress={cancel} /><Btn alt label={tr('Keep booking')} onPress={() => setAsk(false)} /></Card>
        : <Btn alt label={tr('Cancel booking')} onPress={() => setAsk(true)} />) : null}
      <Btn label={tr('View my bookings')} onPress={() => push({ name: 'bookings' })} icon={<Ticket size={18} color="#fff" />} />
      <Btn alt label={tr('Back')} onPress={pop} /></>}
  </Page></View>
}

/* 6. My bookings */
export function MyBookings() {
  const { push } = useNav(); const { tr, user, requireAuth } = useS(); const [list, setList] = useState<Booking[] | null | undefined>(undefined); const [err, setErr] = useState('')
  useEffect(() => { if (!user) { setList(null); return } call<{ bookings: Booking[] }>('/booking').then(r => setList(r.bookings)).catch(e => { setErr(errText(e, tr)); setList(null) }) }, [user?.token])
  return <View style={{ flex: 1 }}><AppBar title={tr('My bookings')} /><Page top={false}>
    <DemoBanner />
    {!user ? <Card style={{ gap: 10 }}><T w="bold">{tr('Sign in to see your bookings')}</T><Btn label={tr('Sign in or create an account')} onPress={() => requireAuth(() => {})} /></Card>
      : list === undefined ? <Soft><T color={C.ink2}>…</T></Soft>
      : list === null ? <Card><T w="bold">{tr('Could not load bookings')}</T><Muted>{err || tr('Connect the app to the server to see your bookings.')}</Muted></Card>
      : list.length === 0 ? <Card><T w="bold">{tr('No bookings yet')}</T><Muted>{tr('Book a bus from a route or the Noida to Aligarh page.')}</Muted></Card>
      : list.map(b => <Card key={b.ref} style={{ gap: 6 }} onPress={() => push({ name: 'ticket', id: b.ref })} label={b.title}><Row style={{ justifyContent: 'space-between' }}><T w="bold" lines={1} style={{ flex: 1 }}>{b.title}</T><Chip s={b.status === 'confirmed' ? 'SCHEDULED' : 'UNAVAILABLE'}>{b.status === 'confirmed' ? tr('Demo confirmed') : tr('Cancelled')}</Chip></Row>
        <Muted>{`${dayLabel(b.date)}${b.departS != null ? ` · ${hhmm(b.departS)}` : ''} · ${rs(b.amountPaise)} · ${b.ref}`}</Muted></Card>)}
  </Page></View>
}

/* 7. City bus ticket: pick boarding and drop-off stops from dropdowns, passengers and Continue stay pinned at the bottom */
function StopPicker({ title: heading, stops, value, onPick }: { title: string; stops: { s: string; i: number }[]; value: number | null; onPick: (i: number) => void }) {
  const { closeSheet } = useNav(); const { tr } = useS(); const [q, setQ] = useState(''); const term = q.trim().toLowerCase()
  const list = term ? stops.filter(x => x.s.toLowerCase().includes(term)) : stops
  return <View style={{ gap: 10 }}>
    <T w="bold" size={20}>{heading}</T>
    <Row style={{ backgroundColor: C.chip, borderRadius: 99, paddingHorizontal: 16, height: 48, gap: 10 }}><Search size={18} color={C.ink2} /><TextInput value={q} onChangeText={setQ} placeholder={tr('Search stops')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Search stops')} style={{ flex: 1, fontSize: 15, color: C.ink }} />{q ? <Pressable accessibilityLabel={tr('Clear')} onPress={() => setQ('')} hitSlop={8}><X size={17} color={C.ink2} /></Pressable> : null}</Row>
    {list.length === 0 ? <Muted>{tr('No stop matches that name.')}</Muted> : list.map(x => { const on = x.i === value
      return <Pressable key={x.i} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { onPick(x.i); closeSheet() }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 14, backgroundColor: on ? C.soft : 'transparent' }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.chip, alignItems: 'center', justifyContent: 'center' }}><T size={11.5} color={C.ink2}>{x.i + 1}</T></View>
        <T w={on ? 'bold' : 'regular'} style={{ flex: 1 }}>{x.s}</T>{on ? <Check size={18} color={C.ink} /> : null}</Pressable> })}
  </View>
}
const StopField = ({ label, value, placeholder, onPress, disabled }: { label: string; value: string | null; placeholder: string; onPress: () => void; disabled?: boolean }) => <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? placeholder}`} disabled={disabled} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.5, borderColor: value ? C.ink : C.line, backgroundColor: disabled ? C.soft : '#fff', opacity: disabled ? 0.6 : 1 }}>
  <View style={{ flex: 1, gap: 2 }}><Muted size={12}>{label}</Muted><T w={value ? 'semi' : 'regular'} color={value ? C.ink : C.ink2} lines={1}>{value ?? placeholder}</T></View><ChevronDown size={20} color={C.ink} /></Pressable>

export function CityTicket({ id }: { id: string }) {
  const { push, openSheet } = useNav(); const { tr, requireAuth } = useS(); const { start } = useDraft(); const ins = useSafeAreaInsets(); const r = routeById(id)
  const [rev, setRev] = useState(false); const [a, setA] = useState<number | null>(null); const [b, setB] = useState<number | null>(null); const [count, setCount] = useState(1); const [ac, setAc] = useState(r?.busKind === 'ac' || r?.busKind === 'ev')
  if (!r) return null
  const stops = rev ? [...r.stops].reverse() : r.stops; const all = stops.map((s, i) => ({ s, i })); const n = stops.length
  const stopsN = a != null && b != null ? b - a : 0; const per = stopsN > 0 ? cityFare(stopsN, ac) : 0; const fare = per * count
  const setDir = (v: boolean) => { setRev(v); setA(null); setB(null) }
  const openFrom = () => openSheet(<StopPicker title={tr('Boarding stop')} stops={all.slice(0, n - 1)} value={a} onPick={i => { setA(i); if (b != null && b <= i) setB(null) }} />)
  const openTo = () => openSheet(<StopPicker title={tr('Drop-off stop')} stops={all.filter(x => a != null && x.i > a)} value={b} onPick={setB} />)
  const go = () => requireAuth(() => { start({ kind: 'city', date: istDay(0), city: { route: r.id, from: stops[a!], to: stops[b!], stops: stopsN, count, ac } }); push({ name: 'pay', id: r.id }) })
  return <View style={{ flex: 1 }}><AppBar title={`${tr('City ticket')} · ${tr('Bus')} ${r.id}`} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: ins.bottom + 290, gap: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <DemoBanner />
      <View style={{ gap: 8 }}><Label>{tr('Direction')}</Label>
        <Row><Pill flex label={tr('Outbound')} on={!rev} onPress={() => setDir(false)} /><Pill flex label={tr('Return')} on={rev} onPress={() => setDir(true)} /></Row>
        <Muted size={13}>{`${stops[0]} → ${stops[n - 1]} · ${n} ${tr('stops')}`}</Muted></View>
      <View style={{ gap: 10 }}><Label>{tr('Your journey')}</Label>
        <StopField label={tr('Boarding stop')} value={a != null ? stops[a] : null} placeholder={tr('Select boarding stop')} onPress={openFrom} />
        <StopField label={tr('Drop-off stop')} value={b != null ? stops[b] : null} placeholder={a == null ? tr('Choose boarding stop first') : tr('Select drop-off stop')} onPress={openTo} disabled={a == null} /></View>
      <View style={{ gap: 8 }}><Label>{tr('Bus type')}</Label>
        <Row><Pill flex label={tr('Non-AC bus')} on={!ac} onPress={() => setAc(false)} /><Pill flex label={tr('AC bus')} on={ac} onPress={() => setAc(true)} /></Row>
        <Muted size={12.5}>{tr('We do not know if this exact bus is AC, so please choose. Fares are placeholders.')}</Muted></View>
      {stopsN > 0 ? <Card style={{ gap: 6 }}><T w="bold">{tr('Fare summary')}</T><Row style={{ justifyContent: 'space-between' }}><Muted>{`${stopsN} ${tr('stops')} · ${ac ? tr('AC') : tr('Non-AC')}`}</Muted><T>{`₹${per} ${tr('per passenger')}`}</T></Row></Card> : null}
    </ScrollView>
    <View style={{ position: 'absolute', left: 12, right: 12, bottom: ins.bottom + 84, backgroundColor: '#fff', borderRadius: 26, padding: 14, gap: 12, borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}><View><T w="semi">{tr('Passengers')}</T>{fare ? <Muted size={12.5}>{`${tr('Total')} ₹${fare}`}</Muted> : null}</View>
        <Row style={{ gap: 14 }}><Pressable accessibilityRole="button" accessibilityLabel={tr('Fewer')} onPress={() => setCount(c => Math.max(1, c - 1))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Minus size={18} color={C.ink} /></Pressable><T w="bold" size={18}>{count}</T><Pressable accessibilityRole="button" accessibilityLabel={tr('More')} onPress={() => setCount(c => Math.min(6, c + 1))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={C.ink} /></Pressable></Row></Row>
      <Btn disabled={!fare} label={fare ? `${tr('Continue')} · ₹${fare}` : a == null ? tr('Choose boarding stop') : tr('Choose drop-off stop')} onPress={go} /></View>
  </View>
}
