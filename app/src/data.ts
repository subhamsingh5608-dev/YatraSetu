// Web adapter for the shared data layer (see ../../shared/core.ts)
import { configurePlatform } from '../../shared/core'
export * from '../../shared/core'
configurePlatform({
  img: n => `${import.meta.env.BASE_URL}img/${n}.jpg`,
  storage: { get: async k => { try { return localStorage.getItem(k) } catch { return null } }, set: async (k, v) => { try { localStorage.setItem(k, v) } catch { /* blocked */ } } },
  // ?api=URL is remembered; ?api=off forces the bundled sample
  apiBase: () => {
    try { const q = new URLSearchParams(location.search).get('api'); if (q !== null) localStorage.setItem('ys.api', q); const s = localStorage.getItem('ys.api'); if (s !== null) return s } catch { /* storage blocked */ }
    return (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'
  },
})
