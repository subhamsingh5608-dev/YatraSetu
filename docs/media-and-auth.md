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
