import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, TextInput, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as ImagePicker from 'expo-image-picker'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AlertTriangle, Camera, Check, ChevronLeft, ChevronRight, Clock, Film, Flag, ImagePlus, Play, RefreshCw, ShieldCheck, Upload, X } from 'lucide-react-native'
import { DEPOTS, depotById, routeById, stopImg } from '../../shared/core'
import { AppBar, Btn, Card, Chip, Label, Muted, Pill, Row, Soft, T } from './ui'
import { Block, HScroll, Page, Unavail, ViewAll } from './parts'
import { imgSrc } from './images'
import { useNav } from './nav'
import { useS } from './store'
import { ApiError, apiBase, authHeaders, call } from './api'
import { C } from './theme'

/* ---------- Types and storage ---------- */
export type EntityType = 'bus' | 'stop' | 'depot'
export type MediaStatus = 'approved' | 'pending' | 'rejected'
export interface MediaItem { id: string; kind: 'photo' | 'video'; uri: string; caption: string; entity: string; status: MediaStatus; at?: string; by: string; sizeMB?: number; durationS?: number; reason?: string; builtin?: boolean }
const TYPE_LABEL: Record<EntityType, string> = { bus: 'Bus', stop: 'Bus Stop', depot: 'Bus Depot' }
export const entityKey = (t: EntityType, id: string) => `${t}:${id}`
const parseKey = (k: string) => { const i = k.indexOf(':'); return { type: k.slice(0, i) as EntityType, id: k.slice(i + 1) } }
export const entityName = (k: string) => { const { type, id } = parseKey(k); return type === 'depot' ? depotById(id)?.name ?? id : type === 'bus' ? `Bus ${id}` : id }
const ago = (iso?: string) => { if (!iso) return ''; const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 10080 ? `${Math.round(m / 1440)} days ago` : `${Math.round(m / 10080)} weeks ago` }
const full = (iso?: string) => iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''

interface Report { mediaId: string; reason: string; details: string; at: string }
interface M { cancel(m: MediaItem): Promise<void>; load(key: string): Promise<void>; mine: MediaItem[]; reports: Report[]; itemsFor(key: string): MediaItem[]; add(items: MediaItem[]): void; setStatus(ids: string[], s: MediaStatus, reason?: string): void; report(r: Report): void }
const Ctx = createContext<M>(null as unknown as M); export const useMedia = () => useContext(Ctx)
export function MediaStore({ children }: { children: React.ReactNode }) {
  const [mine, setMine] = useState<MediaItem[]>([]); const [reports, setReports] = useState<Report[]>([]); const [ready, setReady] = useState(false); const [remote, setRemote] = useState<Record<string, MediaItem[]>>({})
  const { user } = useS()
  const load = useCallback(async (key: string) => {
    if (!apiBase()) return
    try { const rows = await call<any[]>(`/media?entity=${encodeURIComponent(key)}`); setRemote(r => ({ ...r, [key]: rows.map(x => ({ id: `s-${x.id}`, kind: x.kind, uri: apiBase() + x.url, caption: x.caption ?? (x.kind === 'video' ? 'Video' : 'Photo'), entity: key, status: x.status, at: x.createdAt, by: x.mine ? 'You' : x.by, reason: x.reason })) })) } catch { /* keep what we have */ }
  }, [user?.token])
  useEffect(() => { AsyncStorage.multiGet(['ys.media', 'ys.reports']).then(r => { try { setMine(JSON.parse(r[0][1] ?? '[]')); setReports(JSON.parse(r[1][1] ?? '[]')) } catch { /* ignore */ } }).finally(() => setReady(true)) }, [])
  useEffect(() => { if (ready) AsyncStorage.multiSet([['ys.media', JSON.stringify(mine)], ['ys.reports', JSON.stringify(reports)]]).catch(() => {}) }, [mine, reports, ready])
  const itemsFor = useCallback((key: string): MediaItem[] => {
    const { type, id } = parseKey(key); const base: string[] = type === 'depot' ? (() => { const d = depotById(id); return d ? [d.img, ...d.gallery] : [] })() : type === 'stop' ? [stopImg(id)] : routeById(id) ? [routeById(id)!.img] : []
    const builtin: MediaItem[] = base.map((k, i) => ({ id: `b-${key}-${i}`, kind: 'photo', uri: `key:${k}`, caption: i === 0 ? 'Main view' : `View ${i + 1}`, entity: key, status: 'approved', by: 'Illustrative', builtin: true }))
    return [...(remote[key] ?? []), ...mine.filter(m => m.entity === key).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')), ...builtin]
  }, [mine, remote])
  const cancel = async (m: MediaItem) => {
    if (m.id.startsWith('s-')) { await call(`/media/${m.id.slice(2)}`, { method: 'DELETE' }); setRemote(r => ({ ...r, [m.entity]: (r[m.entity] ?? []).filter(x => x.id !== m.id) })) }
    else setMine(x => x.filter(i => i.id !== m.id))
  }
  return <Ctx.Provider value={{ cancel, load, mine, reports, itemsFor, add: x => setMine(m => [...x, ...m]), setStatus: (ids, s, reason) => setMine(m => m.map(i => ids.includes(i.id) ? { ...i, status: s, reason } : i)), report: r => setReports(x => [r, ...x]) }}>{children}</Ctx.Provider>
}

/** With a server: real multipart upload (needs sign-in). Without one (sample/offline mode): queued on this device as pending.
 *  Returns true when the server stored the files. */
async function submitMedia(items: MediaItem[], onProgress: (done: number) => void): Promise<boolean> {
  if (!apiBase()) { for (let i = 0; i < items.length; i++) { await new Promise(r => setTimeout(r, 400)); onProgress(i + 1) } return false }
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; const form = new FormData()
    form.append('entity', it.entity); form.append('caption', it.caption)
    const ext = it.kind === 'video' ? 'mp4' : 'jpg'
    form.append('file', { uri: it.uri, name: `upload-${Date.now()}.${ext}`, type: it.kind === 'video' ? 'video/mp4' : 'image/jpeg' } as unknown as Blob)
    await call('/media', { form, timeoutMs: 120000 }); onProgress(i + 1)
  }
  return true
}

/* ---------- Pieces ---------- */
export const MediaImg = ({ uri, style, contain }: { uri: string; style: object; contain?: boolean }) => <Image source={uri.startsWith('key:') ? imgSrc(uri.slice(4)) : uri.includes('/media/file/') ? { uri, headers: authHeaders() } : { uri }} style={style} resizeMode={contain ? 'contain' : 'cover'} accessibilityIgnoresInvertColors />
const StatusBadge = ({ s }: { s: MediaStatus }) => s === 'approved' ? null : <View style={{ position: 'absolute', top: 8, left: 8 }}><Chip s={s === 'pending' ? 'UNVERIFIED' : 'UNAVAILABLE'}>{s === 'pending' ? 'Pending review' : 'Not approved'}</Chip></View>
function Tile({ m, onPress }: { m: MediaItem; onPress: () => void }) {
  const { tr } = useS()
  return <Pressable accessibilityRole="button" accessibilityLabel={`${m.kind === 'video' ? tr('Video') : tr('Photo')}: ${m.caption}`} onPress={onPress} style={{ width: '48.5%', gap: 6 }}>
    <View style={{ height: 150, borderRadius: 20, overflow: 'hidden', backgroundColor: C.chip }}>
      {m.kind === 'photo' ? <MediaImg uri={m.uri} style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, backgroundColor: '#1b1b1f', alignItems: 'center', justifyContent: 'center' }}><Film size={30} color="#fff" /></View>}
      {m.kind === 'video' && <View style={{ position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 }}><Play size={11} color="#fff" fill="#fff" /><T size={11} color="#fff" w="semi">{m.durationS ? `0:${String(Math.round(m.durationS)).padStart(2, '0')}` : 'Video'}</T></View>}
      <StatusBadge s={m.status} /></View>
    <T w="semi" size={13.5} lines={1}>{m.caption}</T><Muted size={12}>{m.builtin ? tr('Illustrative photo') : `${tr('Uploaded')} ${ago(m.at)}`}</Muted></Pressable>
}

/* ---------- Gallery (01, 10, 11, 13) ---------- */
export function MediaGallery({ keyId }: { keyId: string }) {
  const { push, openSheet } = useNav(); const { tr, requireAuth } = useS(); const { itemsFor, load } = useMedia(); useEffect(() => { load(keyId) }, [keyId, load]); const [f, setF] = useState<'all' | 'photo' | 'video'>('all'); const [view, setView] = useState<number | null>(null)
  const all = itemsFor(keyId); const real = all.filter(m => !m.builtin); const items = all.filter(m => f === 'all' || m.kind === f)
  const counts = { all: all.length, photo: all.filter(m => m.kind === 'photo').length, video: all.filter(m => m.kind === 'video').length }
  const share = () => requireAuth(() => push({ name: 'upload', id: keyId }))
  const open = (i: number) => { const m = items[i]; if (m.status === 'rejected') openSheet(<Rejected m={m} />); else setView(i) }
  return <View style={{ flex: 1 }}><AppBar title={tr('Photos & Videos')} /><Page top={false}>
    <View><T w="bold" size={22} h>{entityName(keyId)}</T><Muted>{`${counts.all} ${tr('assets')} · ${tr(TYPE_LABEL[parseKey(keyId).type])}`}</Muted></View>
    <Row>{(['all', 'photo', 'video'] as const).map(k => <Pill key={k} label={`${tr(k === 'all' ? 'All' : k === 'photo' ? 'Photos' : 'Videos')} (${counts[k]})`} on={f === k} onPress={() => setF(k)} />)}</Row>
    {real.length === 0 && all.length === 0 ? <Soft style={{ alignItems: 'center', gap: 8, paddingVertical: 30 }}><Camera size={32} color={C.ink2} /><T w="bold" size={17}>{tr('No photos or videos yet')}</T><Muted style={{ textAlign: 'center' }}>{tr('Help other commuters by sharing a glimpse of this location. Show shelter, signage, or bus bay conditions.')}</Muted></Soft>
      : items.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>{items.map((m, i) => <Tile key={m.id} m={m} onPress={() => open(i)} />)}</View>
      : <Unavail soon text={f === 'video' ? 'No videos yet. Videos shared by commuters will appear here after review.' : 'No photos yet.'} />}
    <Btn label={tr('Share Photos or Videos')} onPress={share} icon={<Upload size={18} color="#fff" />} />
    <Muted size={12.5}>{tr('Submissions are reviewed by our community team before appearing publicly.')}</Muted>
  </Page>{view !== null && <Viewer items={items} start={view} onClose={() => setView(null)} />}</View>
}
/** Ask first, then withdraw an upload that is pending or was not approved. */
/** In-app confirmation (Alert.alert does not run its buttons on the web build, and a second Modal cannot open over the viewer on iOS). */
function ConfirmCancel({ m, onDone, onKeep }: { m: MediaItem; onDone: () => void; onKeep: () => void }) {
  const { tr, showToast } = useS(); const { cancel } = useMedia(); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const go = async () => { setBusy(true); setErr(''); try { await cancel(m); showToast(tr('Upload cancelled')); onDone() } catch (e) { setBusy(false); setErr(e instanceof ApiError && e.status === 0 ? tr('Could not reach the server. Check your connection and try again.') : String((e as Error)?.message ?? tr('Could not cancel. Try again.'))) } }
  return <View style={{ gap: 12 }}><T w="bold" size={20}>{tr('Cancel this upload?')}</T><Muted>{tr('It will be removed and will not be published. You can upload again any time.')}</Muted>
    {err ? <T size={13.5} color={C.rose}>{err}</T> : null}
    <Btn disabled={busy} label={busy ? tr('Cancelling…') : tr('Yes, cancel upload')} onPress={go} /><Btn alt disabled={busy} label={tr('Keep it')} onPress={onKeep} /></View>
}
function Rejected({ m }: { m: MediaItem }) {
  const { closeSheet, push, openSheet } = useNav(); const { tr } = useS()
  return <View style={{ gap: 12 }}><Chip s="UNAVAILABLE">{tr('Not approved')}</Chip><T w="bold" size={20} h>{tr('Media could not be published')}</T>
    <MediaImg uri={m.uri} style={{ height: 160, borderRadius: 20, width: '100%' }} />
    <Soft><Label>{tr('Reason')}</Label><T>{m.reason ?? tr('Did not meet community guidelines.')}</T></Soft>
    <Muted>{tr('You can retake or crop the image and submit again anytime. Please blur number plates and faces.')}</Muted>
    <Btn label={tr('Re-upload photo')} onPress={() => { closeSheet(); push({ name: 'upload', id: m.entity }) }} /><Btn alt label={tr('Cancel upload')} onPress={() => openSheet(<ConfirmCancel m={m} onDone={closeSheet} onKeep={closeSheet} />)} /><Btn alt label={tr('Dismiss')} onPress={closeSheet} /></View>
}

/* ---------- Viewer (02, 03, 04, 05) + Report (14) ---------- */
function VideoPane({ uri }: { uri: string }) {
  const { tr } = useS(); const [status, setStatus] = useState('loading'); const [nonce, setNonce] = useState(0)
  const player = useVideoPlayer(uri, p => { p.loop = false; p.play() })
  useEffect(() => { const s = player.addListener('statusChange', e => setStatus(e.status)); return () => s.remove() }, [player])
  return <View style={{ flex: 1, justifyContent: 'center' }}>
    <VideoView key={nonce} player={player} style={{ width: '100%', height: 300 }} nativeControls contentFit="contain" />
    {status === 'loading' && <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', alignItems: 'center', gap: 8 }}><ActivityIndicator color="#fff" /><T color="#fff" w="semi">{tr('Buffering...')}</T><T color="rgba(255,255,255,0.7)" size={13}>{tr('Optimizing for current network speed')}</T></View>}
    {status === 'error' && <View style={{ ...{ position: 'absolute', left: 20, right: 20, alignSelf: 'center' }, backgroundColor: '#1b1b1f', borderRadius: 24, padding: 20, gap: 10, alignItems: 'center' }}><AlertTriangle size={30} color={C.amber} /><T w="bold" size={18} color="#fff">{tr('Unable to play video')}</T><T color="rgba(255,255,255,0.75)" style={{ textAlign: 'center' }}>{tr('The video could not be loaded. Check your connection and try again.')}</T>
      <Btn label={tr('Retry playback')} onPress={() => { player.replace(uri); player.play(); setStatus('loading'); setNonce(n => n + 1) }} icon={<RefreshCw size={18} color="#fff" />} /></View>}</View>
}
const REASONS = ['Outdated timetable or misleading route info', 'Privacy concern (shows commuter faces/plates)', 'Obscene, offensive or irrelevant content', 'Poor quality / blurry / unhelpful']
function Viewer({ items, start, onClose }: { items: MediaItem[]; start: number; onClose: () => void }) {
  const ins = useSafeAreaInsets(); const { tr } = useS(); const { report } = useMedia(); const [conf, setConf] = useState(false); const [i, setI] = useState(start); const [rep, setRep] = useState(false); const [reason, setReason] = useState(''); const [det, setDet] = useState(''); const [sent, setSent] = useState(false)
  const m = items[i]; const n = items.filter(x => x.kind === m.kind); const pos = n.findIndex(x => x.id === m.id) + 1
  const go = (d: number) => { const j = i + d; if (j >= 0 && j < items.length) setI(j) }
  return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: '#0b0b0d', paddingTop: ins.top + 8, paddingBottom: ins.bottom + 8 }}>
    <Row style={{ paddingHorizontal: 16, justifyContent: 'space-between' }}><T w="semi" color="#fff">{`${tr(m.kind === 'photo' ? 'Photo' : 'Video')} ${pos} ${tr('of')} ${n.length}`}</T><Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={onClose} hitSlop={12}><X size={24} color="#fff" /></Pressable></Row>
    <View style={{ flex: 1, justifyContent: 'center' }}>{m.kind === 'photo' ? <MediaImg uri={m.uri} contain style={{ width: '100%', height: '100%' }} /> : <VideoPane key={m.id} uri={m.uri} />}
      {i > 0 && <Pressable accessibilityRole="button" accessibilityLabel={tr('Previous')} onPress={() => go(-1)} style={{ position: 'absolute', left: 8, top: '45%', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 99, padding: 8 }}><ChevronLeft size={24} color="#fff" /></Pressable>}
      {i < items.length - 1 && <Pressable accessibilityRole="button" accessibilityLabel={tr('Next')} onPress={() => go(1)} style={{ position: 'absolute', right: 8, top: '45%', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 99, padding: 8 }}><ChevronRight size={24} color="#fff" /></Pressable>}</View>
    <View style={{ padding: 20, gap: 6 }}><T w="bold" size={17} color="#fff">{m.caption}</T><T color="rgba(255,255,255,0.75)" size={13.5}>{`${entityName(m.entity)} • ${tr('Contributed by')} ${m.builtin ? tr('YatraSetu (illustrative)') : m.by}`}</T>
      {m.at && <T color="rgba(255,255,255,0.75)" size={13.5}>{`${tr('Uploaded on')}: ${full(m.at)}`}</T>}
      <Row style={{ marginTop: 4 }}><ShieldCheck size={15} color="rgba(255,255,255,0.7)" /><T size={12.5} color="rgba(255,255,255,0.7)" style={{ flex: 1 }}>{m.builtin ? tr('Placeholder image. Real photos replace it as they are verified.') : m.status === 'approved' ? tr('Approved under community guidelines.') : tr('Pending community review. Only you can see this.')}</T></Row>
      <Row style={{ marginTop: 10 }}>{!m.builtin && (m.status === 'approved' ? <View style={{ flex: 1 }}><Btn alt small label={tr('Report')} onPress={() => { setRep(true); setSent(false) }} icon={<Flag size={16} color={C.ink} />} /></View> : <View style={{ flex: 1 }}><Btn alt small label={tr('Cancel request')} onPress={() => setConf(true)} icon={<X size={16} color={C.ink} />} /></View>)}<View style={{ flex: 1 }}><Btn small label={tr('Back to gallery')} onPress={onClose} /></View></Row></View>
    {conf && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: ins.bottom + 20 }}><ConfirmCancel m={m} onDone={onClose} onKeep={() => setConf(false)} /></View>}
    {rep && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: ins.top + 60, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 10 }}>
      {sent ? <View style={{ gap: 12, alignItems: 'center', paddingTop: 30 }}><Check size={34} color={C.live} /><T w="bold" size={19}>{tr('Report received')}</T><Muted style={{ textAlign: 'center' }}>{tr('Thank you. Reports are confidential and never shown to the uploader.')}</Muted><Btn label={tr('Done')} onPress={() => setRep(false)} /></View>
        : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}><T w="bold" size={20}>{tr('Report inappropriate media')}</T><Label>{tr('Select violation reason')}</Label>
          {REASONS.map(r => <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: reason === r }} onPress={() => setReason(r)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: reason === r ? C.ink : C.line }}><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>{reason === r && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.ink }} />}</View><T style={{ flex: 1 }} size={14.5}>{tr(r)}</T></Pressable>)}
          <Label>{tr('Additional details (optional)')}</Label><TextInput value={det} onChangeText={t => setDet(t.slice(0, 200))} multiline placeholder={tr('Explain the issue...')} placeholderTextColor={C.ink2} style={{ backgroundColor: C.chip, borderRadius: 16, padding: 14, minHeight: 80, color: C.ink, fontSize: 15 }} /><Muted size={12}>{`${det.length}/200`}</Muted>
          <Row><View style={{ flex: 1 }}><Btn alt label={tr('Cancel')} onPress={() => setRep(false)} /></View><View style={{ flex: 1 }}><Btn disabled={!reason} label={tr('Submit report')} onPress={() => { report({ mediaId: m.id, reason, details: det, at: new Date().toISOString() }); if (m.id.startsWith('s-')) call(`/media/${m.id.slice(2)}/report`, { json: { reason, details: det } }).catch(() => {}); setSent(true); setReason(''); setDet('') }} /></View></Row></ScrollView>}</View>}
  </View></Modal>
}

/* ---------- Upload flow (06, 07, 08, 09, 11, 12) ---------- */
interface Pick { uri: string; kind: 'photo' | 'video'; name: string; sizeMB: number; durationS?: number }
export function UploadFlow({ keyId: initial }: { keyId: string }) {
  const { pop } = useNav(); const { tr, user, showToast } = useS(); const { add, setStatus, load } = useMedia(); const [server, setServer] = useState(false); const [failMsg, setFailMsg] = useState('')
  const [step, setStep] = useState<'form' | 'review' | 'progress' | 'fail' | 'done' | 'approved'>('form'); const [picks, setPicks] = useState<Pick[]>([]); const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(0); const [ids, setIds] = useState<string[]>([])
  const [type, setType] = useState<EntityType>(parseKey(initial).type); const [pick, setPick] = useState(parseKey(initial).id)
  const keyId = pick ? entityKey(type, pick) : ''
  const chooseType = (t: EntityType) => { if (t === type) return; setType(t); setPick(t === parseKey(initial).type ? parseKey(initial).id : '') }
  const busOk = type !== 'bus' || !!routeById(pick); const where = keyId && busOk
  const choose = async () => {
    setErr('')
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: 5, quality: 0.7 }); if (r.canceled) return
      const next: Pick[] = []; let rejected = 0
      for (const a of r.assets) { const mb = (a.fileSize ?? 0) / 1048576; if (mb > 50) { rejected++; continue } next.push({ uri: a.uri, kind: a.type === 'video' ? 'video' : 'photo', name: a.fileName ?? (a.type === 'video' ? 'video.mp4' : 'photo.jpg'), sizeMB: Math.round(mb * 10) / 10, durationS: a.duration ? a.duration / 1000 : undefined }) }
      setPicks(p => [...p, ...next].slice(0, 5)); if (rejected) setErr(tr(`${rejected} file(s) skipped: files must be 50 MB or smaller.`))
    } catch { setErr(tr('Could not open your photo library. Check the app’s photo permission in Settings.')) }
  }
  const submit = async () => {
    setStep('progress'); setDone(0)
    const items: MediaItem[] = picks.map((p, i) => ({ id: `u-${Date.now()}-${i}`, kind: p.kind, uri: p.uri, caption: note.trim() || p.name, entity: keyId, status: 'pending', at: new Date().toISOString(), by: user?.name ?? 'You', sizeMB: p.sizeMB, durationS: p.durationS }))
    try { const stored = await submitMedia(items, setDone); setServer(stored); if (stored) await load(keyId); else add(items); setIds(items.map(i => i.id)); setStep('done') } catch (e) { setFailMsg(e instanceof ApiError && e.status !== 0 ? e.message : ''); setStep('fail') }
  }
  const head = <AppBar title={tr('Share media')} />
  const Footer = ({ children }: { children: React.ReactNode }) => <View style={{ gap: 10 }}>{children}</View>
  if (step === 'progress') return <View style={{ flex: 1 }}>{head}<Page top={false}><View style={{ alignItems: 'center', gap: 14, paddingVertical: 50 }}><ActivityIndicator size="large" color={C.ink} /><T w="bold" size={20}>{tr('Uploading your media')}</T><Muted>{`${tr('Uploading')} ${Math.min(done + 1, picks.length)} ${tr('of')} ${picks.length} ${tr('files')}`}</Muted>
    <View style={{ height: 8, alignSelf: 'stretch', backgroundColor: C.chip, borderRadius: 9, overflow: 'hidden' }}><View style={{ width: `${(done / picks.length) * 100}%`, height: 8, backgroundColor: C.ink }} /></View></View></Page></View>
  if (step === 'fail') return <View style={{ flex: 1 }}>{head}<Page top={false}><View style={{ alignItems: 'center', gap: 10, paddingTop: 30 }}><AlertTriangle size={40} color={C.rose} /><T w="bold" size={20}>{tr('Upload failed')}</T><Muted style={{ textAlign: 'center' }}>{failMsg || tr('Network connection interrupted. Your form data and images have been preserved.')}</Muted></View>
    <Card><Label>{tr('Preserved submission')}</Label><T w="semi">{entityName(keyId)}</T><Muted>{`${picks.length} ${tr('files ready')} • ${note ? tr('Caption intact') : tr('No caption')}`}</Muted></Card>
    <Btn label={tr('Retry upload')} onPress={submit} icon={<RefreshCw size={18} color="#fff" />} /><Btn alt label={tr('Edit details first')} onPress={() => setStep('form')} /></Page></View>
  if (step === 'done' || step === 'approved') { const ok = step === 'approved'
    return <View style={{ flex: 1 }}>{head}<Page top={false}><View style={{ alignItems: 'center', gap: 12, paddingTop: 30 }}><View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: ok ? C.greenSoft : C.amberSoft, alignItems: 'center', justifyContent: 'center' }}>{ok ? <Check size={34} color={C.live} /> : <Clock size={34} color={C.amber} />}</View>
      <T w="bold" size={22} h>{tr(ok ? 'Your media is now visible' : 'Submitted for review')}</T><Muted size={15} style={{ textAlign: 'center' }}>{ok ? `${tr('Other commuters can now view your contribution on')} ${entityName(keyId)}.` : tr('Thank you for contributing. Your media will be visible after approval to help fellow commuters make informed trips.')}</Muted></View>
      <Btn label={tr(ok ? 'View in gallery' : 'Done')} onPress={pop} />
      {!ok && !server && <T color={C.ink2} size={13} style={{ textAlign: 'center' }} onPress={() => { setStatus(ids, 'approved'); setStep('approved') }}>{tr('Preview approved state (demo, no moderator yet)')}</T>}
      {!ok && !server && <T color={C.ink2} size={13} style={{ textAlign: 'center' }} onPress={() => { setStatus(ids.slice(0, 1), 'rejected', 'Number plate visible without blur. Please blur plates and faces, then upload again.'); showToast(tr('Rejection preview set on your first file (demo)')); pop() }}>{tr('Preview rejection (demo)')}</T>}</Page></View> }
  if (step === 'review') return <View style={{ flex: 1 }}>{head}<Page top={false}><View><Label>{tr('Step 2 of 2')}</Label><T w="bold" size={22}>{tr('Review submission')}</T></View>
    <Card style={{ gap: 10 }}><Label>{`${tr('Media files')} (${picks.length})`}</Label><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{picks.map(p => <View key={p.uri} style={{ width: 96 }}>{p.kind === 'photo' ? <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: 16 }} /> : <View style={{ width: 96, height: 96, borderRadius: 16, backgroundColor: '#1b1b1f', alignItems: 'center', justifyContent: 'center' }}><Film size={26} color="#fff" /></View>}<Muted size={11}>{`${p.sizeMB} MB`}</Muted></View>)}</View></Card>
    <Card style={{ gap: 6 }}><Label>{tr('Confirmed location')}</Label><T w="semi">{entityName(keyId)}</T><Label>{tr('Entity type')}</Label><T>{tr(TYPE_LABEL[type])}</T><Label>{tr('Descriptive note')}</Label><T>{note || '—'}</T></Card>
    <Soft><T w="semi">{tr('Community moderation')}</T><Muted>{tr('Submissions are reviewed by our community team before appearing publicly.')}</Muted></Soft>
    <Footer><Btn alt label={tr('Back to edit details')} onPress={() => setStep('form')} /><Btn label={tr('Submit for review')} onPress={submit} /></Footer></Page></View>
  return <View style={{ flex: 1 }}>{head}<Page top={false}><View><Label>{tr('Step 1 of 2')}</Label><T w="bold" size={22}>{tr('Select & tag')}</T><Muted>{tr('Share recent photos or videos of buses, stops and depots to show real-world accessibility and crowding.')}</Muted></View>
    <Pressable accessibilityRole="button" onPress={choose} style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: C.ink2, borderRadius: 24, padding: 22, alignItems: 'center', gap: 6 }}><ImagePlus size={30} color={C.ink} /><T w="semi">{tr('Tap to select photos or videos')}</T><Muted size={12.5}>{tr('JPEG, PNG or MP4, up to 50 MB per file, 5 files')}</Muted></Pressable>
    {err ? <T color={C.rose} size={13.5}>{err}</T> : null}
    {picks.length > 0 && <Card style={{ gap: 8 }}><Label>{`${tr('Selected media')} (${picks.length})`}</Label>{picks.map(p => <Row key={p.uri} style={{ justifyContent: 'space-between' }}><T size={14} lines={1} style={{ flex: 1 }}>{`${p.name} (${p.sizeMB} MB)`}</T><Pressable accessibilityRole="button" accessibilityLabel={`${tr('Remove')} ${p.name}`} onPress={() => setPicks(x => x.filter(y => y.uri !== p.uri))} hitSlop={10}><X size={18} color={C.ink2} /></Pressable></Row>)}</Card>}
    <Card style={{ gap: 8 }}><Label>{tr('Where was this taken?')}</Label><Row>{(['bus', 'stop', 'depot'] as const).map(t => <Pill key={t} label={tr(TYPE_LABEL[t])} on={t === type} onPress={() => chooseType(t)} />)}</Row>
      {type === 'depot' ? <Row style={{ flexWrap: 'wrap' }}>{DEPOTS.map(d => <Pill key={d.id} label={d.name} on={pick === d.id} onPress={() => setPick(d.id)} />)}</Row>
        : <TextInput value={pick} onChangeText={setPick} placeholder={type === 'bus' ? tr('Route number, e.g. 433') : tr('Bus stop name')} placeholderTextColor={C.ink2} autoCapitalize="characters" accessibilityLabel={tr(type === 'bus' ? 'Route number' : 'Bus stop name')} style={{ backgroundColor: C.chip, borderRadius: 14, paddingHorizontal: 14, height: 46, color: C.ink, fontSize: 15 }} />}
      {type === 'bus' && pick && !routeById(pick) ? <T size={12.5} color={C.rose}>{tr('We do not have that route yet. Check the number.')}</T> : null}
      {where ? <T w="semi">{entityName(keyId)}</T> : <Muted>{tr('Choose where this was taken.')}</Muted>}</Card>
    <View style={{ gap: 6 }}><Label>{tr('Descriptive note')}</Label><TextInput value={note} onChangeText={t => setNote(t.slice(0, 200))} multiline placeholder={tr('Tell commuters what they are seeing (optional)')} placeholderTextColor={C.ink2} accessibilityLabel={tr('Descriptive note')} style={{ backgroundColor: C.chip, borderRadius: 16, padding: 14, minHeight: 90, color: C.ink, fontSize: 15, textAlignVertical: 'top' }} /></View>
    <Muted size={12.5}>{tr('Only upload media you have permission to share. Blur number plates and faces. Submissions are reviewed before appearing publicly.')}</Muted>
    <Row><View style={{ flex: 1 }}><Btn alt label={tr('Cancel')} onPress={pop} /></View><View style={{ flex: 1.4 }}><Btn disabled={!picks.length || !where} label={tr('Review submission')} onPress={() => setStep('review')} /></View></Row></Page></View>
}

/** Photos & videos block shared by the depot, bus stop and bus detail screens: thumbnails, View all, share, report. */
export function MediaSection({ entity, reportLabel, onReport }: { entity: string; reportLabel: string; onReport: () => void }) {
  const { push } = useNav(); const { tr, requireAuth } = useS(); const { itemsFor, load } = useMedia(); useEffect(() => { load(entity) }, [entity, load])
  const items = itemsFor(entity); const open = () => push({ name: 'media', id: entity }); const real = items.filter(i => !i.builtin).length
  return <Block title={tr('Photos & videos')} right={<ViewAll onPress={open} />}>
    {items.length ? <HScroll>{items.slice(0, 8).map(m => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.caption || tr('Open gallery')} onPress={open} style={{ width: 150, height: 150, borderRadius: 22, overflow: 'hidden', backgroundColor: C.chip }}>
      <MediaImg uri={m.uri} style={{ width: 150, height: 150 }} />
      {m.kind === 'video' ? <View style={{ position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}><Play size={14} color="#fff" /></View> : null}
      {m.status !== 'approved' ? <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: '#FFF1E2', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 }}><T w="semi" size={11.5} color={C.amberInk}>{tr(m.status === 'pending' ? 'Pending review' : 'Not approved')}</T></View> : null}</Pressable>)}</HScroll>
      : <Soft><Muted>{tr('No photos yet. Be the first to share one.')}</Muted></Soft>}
    <Row style={{ justifyContent: 'space-between' }}>{real === 0 && items.length ? <Muted size={12.5}>{tr('Illustrative photos')}</Muted> : <View />}<Muted size={12.5}>{tr('Videos: Coming Soon')}</Muted></Row>
    <Btn alt label={tr('Share photos or videos')} onPress={() => requireAuth(() => push({ name: 'upload', id: entity }))} icon={<Camera size={18} color={C.ink} />} />
    <T w="semi" size={13.5} color={C.blue} style={{ textAlign: 'center' }} onPress={onReport}>{reportLabel}</T></Block>
}
