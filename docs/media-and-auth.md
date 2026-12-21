# Media gallery and sign-in: what is real and what is a placeholder

## Sign-in (prototype)
- Guests can browse everything. Saving a depot, route or stop, or sharing media, asks the user to sign in (`mobile/src/account.tsx`, `AuthModal`).
- **Accounts are not verified by any server yet.** Email/password accepts any well-formed email and a password of 6+ characters; the password is never stored. Mobile uses a fixed demo code (123456); no SMS is sent. Google shows "Coming Soon".
- To make it real, pick one provider (Firebase Auth or Supabase Auth are the quickest) and replace `signIn` in `AuthModal`. Google sign-in additionally needs an OAuth client per platform.

## Media (photos and videos)
- Pick (expo-image-picker) -> tag -> review -> submit. Files: JPEG/PNG/MP4, up to 50 MB, 5 per submission.
- Submissions are stored **on the device** as `pending` and are visible only to their uploader. `POST /media` does not exist on the server yet: the app tries it when an API is configured, treats a 404 as "queue locally", and shows the "Upload failed, preserved" screen on real network errors.
- Backend still to build: `POST /media` (multipart to object storage), a `media` table (entity, kind, status pending/approved/rejected, reason, uploader, created_at), a moderation queue, and `GET /media?entity=`.
- "Preview approved state" and "Preview rejection" links on the confirmation screen are demo-only and mark the user's own items locally.
- Reports are stored locally (`ys.reports`) until a moderation backend exists.


## Update: real backend (server v1.1)

Implemented in `server/src/accounts.ts` and `server/src/media.ts`; tables `users`, `media`, `media_reports` in `db/schema.sql`.

| Endpoint | Purpose |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Email + password (8+ chars). Passwords hashed with scrypt and a per-user salt; session token is an HS256 JWT valid 30 days. |
| `GET /auth/me` | Current user from the Bearer token. |
| `POST /auth/phone/start`, `/verify` | Returns 501 unless `OTP_DEMO=1` (dev code 123456). Needs a real SMS provider before launch. |
| `POST /media` (multipart `file`, `entity`, `caption`) | Sign-in required. File type is checked from its first bytes (JPEG/PNG/WebP/MP4/MOV), photos max 15 MB, video max 50 MB, 20 pending items per user. Stored as pending. |
| `GET /media?entity=depot:noida` | Approved items for everyone, plus the caller's own pending/rejected ones. |
| `GET /media/file/:id` | Approved files are public; pending/rejected only to their uploader. |
| `POST /media/:id/report` | Sign-in required. |
| `GET /admin/media?status=pending`, `POST /admin/media/:id` `{status, reason}` | Moderation, header `x-admin-token`. Disabled (503) until `ADMIN_TOKEN` is set. |

Environment (never committed): `AUTH_JWT_SECRET` (32+ chars, required in production), `ADMIN_TOKEN` (16+ chars), optional `UPLOAD_DIR`, `OTP_DEMO`.

Moderation example (PowerShell):
`Invoke-RestMethod -Uri http://localhost:3000/admin/media -Headers @{ 'x-admin-token' = $env:ADMIN_TOKEN }`

Still to do before public launch: Google sign-in (needs an OAuth client), a real SMS OTP provider, password reset by email, an admin web page, image resizing and virus scanning, cloud storage (S3/R2) instead of the server disk, and secure token storage on the phone (expo-secure-store).
