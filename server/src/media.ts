import { BadRequestException, Body, Controller, Delete, Get, Inject, NotFoundException, Param, ParseIntPipe, Post, Query, Req, Res, ServiceUnavailableException, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import type { Request, Response } from 'express'
import { PgService } from './db'
import { AuthService } from './accounts'

export const UPLOAD_DIR = () => path.resolve(process.env.UPLOAD_DIR ?? path.join(__dirname, '../uploads'))
const MAX_MB = 50
const ENTITY = /^(bus|stop|depot):[^\n\r]{1,120}$/
/** Decide the real type from the first bytes, so a renamed file cannot slip through. */
export function sniff(b: Buffer): { kind: 'photo' | 'video'; mime: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'photo', mime: 'image/jpeg', ext: 'jpg' }
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { kind: 'photo', mime: 'image/png', ext: 'png' }
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return { kind: 'photo', mime: 'image/webp', ext: 'webp' }
  if (b.subarray(4, 8).toString() === 'ftyp') return b.subarray(8, 12).toString() === 'qt  ' ? { kind: 'video', mime: 'video/quicktime', ext: 'mov' } : { kind: 'video', mime: 'video/mp4', ext: 'mp4' }
  return null
}
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y) }

@Controller('media')
export class MediaController {
  constructor(@Inject(PgService) private pg: PgService, @Inject(AuthService) private auth: AuthService) {}
  @Post() @UseInterceptors(FileInterceptor('file', { storage: multer.memoryStorage(), limits: { fileSize: MAX_MB * 1048576, files: 1 } }))
  async upload(@Req() req: Request, @UploadedFile() file: Express.Multer.File | undefined, @Body() b: { entity?: string; caption?: string }) {
    const u = await this.auth.need(req)
    const entity = String(b?.entity ?? ''); if (!ENTITY.test(entity)) throw new BadRequestException('entity must look like depot:<id>, stop:<name> or bus:<route>')
    if (!file) throw new BadRequestException('file is required'); const t = sniff(file.buffer); if (!t) throw new BadRequestException('Only JPEG, PNG, WebP, MP4 or MOV files are accepted')
    if (t.kind === 'photo' && file.size > 15 * 1048576) throw new BadRequestException('Photos must be 15 MB or smaller')
    const open = await this.pg.one<{ n: string }>("select count(*) n from media where user_id=$1 and status='pending'", [u.id]); if (Number(open!.n) >= 20) throw new BadRequestException('You have 20 items waiting for review. Please wait for them to be reviewed.')
    fs.mkdirSync(UPLOAD_DIR(), { recursive: true }); const name = `${crypto.randomUUID()}.${t.ext}`; fs.writeFileSync(path.join(UPLOAD_DIR(), name), file.buffer, { mode: 0o640 })
    const row = await this.pg.one('insert into media(entity,kind,caption,file,mime,size_bytes,user_id) values ($1,$2,$3,$4,$5,$6,$7) returning id,entity,kind,caption,status,created_at', [entity, t.kind, String(b?.caption ?? '').trim().slice(0, 200) || null, name, t.mime, file.size, u.id])
    return { ...row, url: `/media/file/${row.id}` }
  }
  @Get() async list(@Req() req: Request, @Query('entity') entity = '') {
    if (!ENTITY.test(entity)) throw new BadRequestException('entity is required')
    const u = await this.auth.userFrom(req)
    const rows = await this.pg.q(`select m.id, m.kind, m.caption, m.status, m.created_at, m.user_id, m.reason, split_part(us.name,' ',1) by from media m join users us on us.id=m.user_id
      where m.entity=$1 and (m.status='approved' or m.user_id=$2) order by m.created_at desc limit 100`, [entity, u?.id ?? -1])
    return rows.map(r => ({ id: r.id, kind: r.kind, caption: r.caption, status: r.status, createdAt: r.created_at, by: r.by, mine: r.user_id === u?.id, reason: r.user_id === u?.id ? r.reason : undefined, url: `/media/file/${r.id}` }))
  }
  @Get('file/:id') async file(@Req() req: Request, @Res() res: Response, @Param('id', ParseIntPipe) id: number) {
    const m = await this.pg.one<{ file: string; mime: string; status: string; user_id: number }>('select file,mime,status,user_id from media where id=$1', [id]); if (!m) throw new NotFoundException()
    if (m.status !== 'approved') { const u = await this.auth.userFrom(req); if (!u || u.id !== m.user_id) throw new NotFoundException() }
    res.setHeader('Content-Type', m.mime); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', m.status === 'approved' ? 'public, max-age=86400' : 'private, no-store')
    res.sendFile(path.join(UPLOAD_DIR(), m.file))
  }
  /** The uploader can withdraw their own submission while it is pending or after it was rejected. */
  @Delete(':id') async cancel(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const u = await this.auth.need(req)
    const m = await this.pg.one<{ file: string; status: string; user_id: number }>('select file,status,user_id from media where id=$1', [id]); if (!m || m.user_id !== u.id) throw new NotFoundException()
    if (m.status === 'approved') throw new BadRequestException('Approved media cannot be withdrawn here. Use Report or contact support.')
    await this.pg.q('delete from media where id=$1', [id]); fs.rmSync(path.join(UPLOAD_DIR(), m.file), { force: true }); return { cancelled: true }
  }
  @Post(':id/report') async report(@Req() req: Request, @Param('id', ParseIntPipe) id: number, @Body() b: { reason?: string; details?: string }) {
    const u = await this.auth.need(req); const reason = String(b?.reason ?? '').trim().slice(0, 120); if (!reason) throw new BadRequestException('reason is required')
    if (!(await this.pg.one("select 1 from media where id=$1 and status='approved'", [id]))) throw new NotFoundException()
    await this.pg.q('insert into media_reports(media_id,user_id,reason,details) values ($1,$2,$3,$4)', [id, u.id, reason, String(b?.details ?? '').slice(0, 200) || null]); return { received: true }
  }
}

/** Moderation. Protected by ADMIN_TOKEN (header x-admin-token); disabled when the variable is unset. */
@Controller('admin/media')
export class MediaAdminController {
  constructor(@Inject(PgService) private pg: PgService) {}
  private guard(req: Request) { const t = process.env.ADMIN_TOKEN; if (!t || t.length < 16) throw new ServiceUnavailableException('Moderation is disabled: set ADMIN_TOKEN (16+ chars)'); if (!same(String(req.headers['x-admin-token'] ?? ''), t)) throw new UnauthorizedException() }
  @Get() queue(@Req() req: Request, @Query('status') status = 'pending') { this.guard(req); return this.pg.q("select m.id, m.entity, m.kind, m.caption, m.status, m.created_at, us.email, us.name, (select count(*)::int from media_reports r where r.media_id=m.id) reports from media m join users us on us.id=m.user_id where m.status=$1 order by m.created_at limit 200", [status]) }
  @Post(':id') async decide(@Req() req: Request, @Param('id', ParseIntPipe) id: number, @Body() b: { status?: string; reason?: string }) {
    this.guard(req); if (b?.status !== 'approved' && b?.status !== 'rejected') throw new BadRequestException("status must be 'approved' or 'rejected'")
    const r = await this.pg.one('update media set status=$2, reason=$3, reviewed_at=now() where id=$1 returning id,status', [id, b.status, b.status === 'rejected' ? String(b.reason ?? '').slice(0, 300) || 'Did not meet community guidelines.' : null]); if (!r) throw new NotFoundException(); return r
  }
}
