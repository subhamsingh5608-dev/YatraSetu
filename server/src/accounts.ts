import { BadRequestException, Body, Controller, Get, HttpCode, Inject, Injectable, NotImplementedException, Post, Req, UnauthorizedException } from '@nestjs/common'
import crypto from 'node:crypto'
import type { Request } from 'express'
import { PgService } from './db'

/* ---- tokens: HS256 JWT built with node:crypto (no extra dependency) ---- */
const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url')
let devSecret: string | null = null
const secret = () => {
  const s = process.env.AUTH_JWT_SECRET
  if (s && s.length >= 32) return s
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_JWT_SECRET (32+ chars) is required in production')
  return (devSecret ??= crypto.randomBytes(32).toString('hex'))   // dev only: tokens die on restart
}
export const signToken = (uid: number, days = 30) => { const h = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' })), p = b64(JSON.stringify({ sub: uid, exp: Math.floor(Date.now() / 1000) + days * 86400 })); return `${h}.${p}.${crypto.createHmac('sha256', secret()).update(`${h}.${p}`).digest('base64url')}` }
export const verifyToken = (t: string): number | null => {
  const [h, p, s] = t.split('.'); if (!h || !p || !s) return null
  const good = crypto.createHmac('sha256', secret()).update(`${h}.${p}`).digest(); const got = Buffer.from(s, 'base64url')
  if (got.length !== good.length || !crypto.timingSafeEqual(got, good)) return null
  try { const j = JSON.parse(Buffer.from(p, 'base64url').toString()); return j.exp > Date.now() / 1000 ? Number(j.sub) : null } catch { return null }
}
/* ---- passwords: scrypt with a per-user salt ---- */
const hashPw = (pw: string) => { const salt = crypto.randomBytes(16); return `s1$${salt.toString('base64')}$${crypto.scryptSync(pw, salt, 32).toString('base64')}` }
const checkPw = (pw: string, stored: string | null) => { if (!stored) return false; const [v, s, h] = stored.split('$'); if (v !== 's1') return false; const a = crypto.scryptSync(pw, Buffer.from(s, 'base64'), 32), b = Buffer.from(h, 'base64'); return a.length === b.length && crypto.timingSafeEqual(a, b) }
/* ---- tiny in-memory rate limit for auth endpoints ---- */
const hits = new Map<string, number[]>()
const limit = (key: string, max = 10, windowMs = 60_000) => { const now = Date.now(), a = (hits.get(key) ?? []).filter(t => now - t < windowMs); a.push(now); hits.set(key, a); if (a.length > max) throw new BadRequestException('Too many attempts. Try again in a minute.') }
export const resetRateLimit = () => hits.clear()

export interface AuthUser { id: number; name: string; email: string | null; phone: string | null; method: string; created_at: string }
const pub = (u: AuthUser) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, method: u.method, since: u.created_at })

@Injectable()
export class AuthService {
  constructor(@Inject(PgService) private pg: PgService) {}
  async userFrom(req: Request): Promise<AuthUser | null> {
    const m = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? '')); if (!m) return null
    const id = verifyToken(m[1]); if (!id) return null
    return this.pg.one<AuthUser>('select id,name,email,phone,method,created_at from users where id=$1', [id])
  }
  async need(req: Request) { const u = await this.userFrom(req); if (!u) throw new UnauthorizedException('Sign in required'); return u }
  find(email: string) { return this.pg.one<AuthUser & { pw_hash: string | null }>('select * from users where email=$1', [email]) }
  create(v: { email?: string; phone?: string; name: string; hash?: string; method: string }) { return this.pg.one<AuthUser>('insert into users(email,phone,name,pw_hash,method) values ($1,$2,$3,$4,$5) returning id,name,email,phone,method,created_at', [v.email ?? null, v.phone ?? null, v.name, v.hash ?? null, v.method]) }
  byPhone(p: string) { return this.pg.one<AuthUser>('select id,name,email,phone,method,created_at from users where phone=$1', [p]) }
  pub = pub
}
const ip = (r: Request) => r.ip ?? 'x'
const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private a: AuthService) {}
  @Post('register') async register(@Req() req: Request, @Body() b: { email?: string; password?: string; name?: string }) {
    limit('reg:' + ip(req)); const email = String(b?.email ?? '').trim().toLowerCase(), pw = String(b?.password ?? '')
    if (!EMAIL.test(email)) throw new BadRequestException('Enter a valid email address'); if (pw.length < 8 || pw.length > 200) throw new BadRequestException('Password must be 8 to 200 characters')
    if (await this.a.find(email)) throw new BadRequestException('An account with this email already exists')
    const u = (await this.a.create({ email, name: String(b?.name ?? '').trim().slice(0, 60) || email.split('@')[0], hash: hashPw(pw), method: 'email' }))!
    return { token: signToken(u.id), user: this.a.pub(u) }
  }
  @Post('login') @HttpCode(200) async login(@Req() req: Request, @Body() b: { email?: string; password?: string }) {
    limit('login:' + ip(req)); const u = await this.a.find(String(b?.email ?? '').trim().toLowerCase())
    if (!checkPw(String(b?.password ?? ''), u?.pw_hash ?? null)) throw new UnauthorizedException('Email or password is incorrect')
    return { token: signToken(u!.id), user: this.a.pub(u!) }
  }
  /** SMS needs a provider (MSG91, Twilio...). Until one is wired, OTP_DEMO=1 enables the fixed dev code 123456. */
  @Post('phone/start') @HttpCode(200) phoneStart(@Req() req: Request, @Body() b: { phone?: string }) {
    limit('otp:' + ip(req)); if (!/^[6-9]\d{9}$/.test(String(b?.phone ?? ''))) throw new BadRequestException('Enter a valid 10-digit mobile number')
    if (process.env.OTP_DEMO !== '1') throw new NotImplementedException('SMS sign-in is not configured on this server')
    return { sent: true, demo: true }
  }
  @Post('phone/verify') @HttpCode(200) async phoneVerify(@Req() req: Request, @Body() b: { phone?: string; code?: string }) {
    limit('otpv:' + ip(req)); const phone = String(b?.phone ?? ''); if (process.env.OTP_DEMO !== '1') throw new NotImplementedException('SMS sign-in is not configured on this server')
    if (!/^[6-9]\d{9}$/.test(phone) || b?.code !== '123456') throw new UnauthorizedException('That code is not right')
    const u = (await this.a.byPhone(phone)) ?? (await this.a.create({ phone, name: 'Commuter', method: 'phone' }))!
    return { token: signToken(u.id), user: this.a.pub(u) }
  }
  @Get('me') async me(@Req() req: Request) { return { user: this.a.pub(await this.a.need(req)) } }
}
