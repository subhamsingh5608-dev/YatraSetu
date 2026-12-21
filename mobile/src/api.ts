import { DATA } from '../../shared/core'

/** Session token lives in memory for requests; the store persists it with the user. */
let token: string | null = null
export const setToken = (t: string | null) => { token = t }
export const getToken = () => token
export const apiBase = () => (DATA.mode === 'api' ? DATA.apiBase : '')
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {})
export class ApiError extends Error { constructor(public status: number, msg: string) { super(msg) } }

export async function call<T = any>(path: string, init: { method?: string; json?: unknown; form?: FormData; timeoutMs?: number } = {}): Promise<T> {
  const base = apiBase(); if (!base) throw new ApiError(0, 'offline')
  const c = new AbortController(); const t = setTimeout(() => c.abort(), init.timeoutMs ?? 8000)
  try {
    const r = await fetch(base + path, { method: init.method ?? (init.json || init.form ? 'POST' : 'GET'), headers: { ...authHeaders(), ...(init.json ? { 'content-type': 'application/json' } : {}) }, body: init.form ?? (init.json ? JSON.stringify(init.json) : undefined), signal: c.signal })
    const body = await r.json().catch(() => ({}))
    if (!r.ok) throw new ApiError(r.status, Array.isArray(body?.message) ? body.message.join(', ') : body?.message ?? `Error ${r.status}`)
    return body as T
  } catch (e) { if (e instanceof ApiError) throw e; throw new ApiError(0, 'Could not reach the server') } finally { clearTimeout(t) }
}
