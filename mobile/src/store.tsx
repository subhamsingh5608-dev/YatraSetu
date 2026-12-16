import React, { createContext, useContext, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { HI } from '../../shared/hi'

type Lang = 'en' | 'hi'; export type TextSize = 1 | 1.15 | 1.3
interface S { lang: Lang; setLang(l: Lang): void; size: TextSize; setSize(s: TextSize): void; tr(k: string): string; fs(n: number): number }
const Ctx = createContext<S>(null as unknown as S)
export const useS = () => useContext(Ctx)
export function Store({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en'); const [size, setSize] = useState<TextSize>(1)
  useEffect(() => { AsyncStorage.multiGet(['ys.lang', 'ys.size']).then(r => { if (r[0][1] === 'hi') setLang('hi'); const n = Number(r[1][1]); if (n === 1.15 || n === 1.3) setSize(n) }).catch(() => {}) }, [])
  useEffect(() => { AsyncStorage.multiSet([['ys.lang', lang], ['ys.size', String(size)]]).catch(() => {}) }, [lang, size])
  const tr = (k: string) => (lang === 'hi' ? (HI as Record<string, string>)[k] ?? k : k)
  return <Ctx.Provider value={{ lang, setLang, size, setSize, tr, fs: n => Math.round(n * size) }}>{children}</Ctx.Provider>
}
