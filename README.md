# YatraSetu prototype

React + TypeScript + Vite clickable prototype. 13 screens, 5-tab dock with per-tab stack retention (Stitch "Interactive Prototype Architecture"), visual system in DESIGN_GUIDELINES.md.

    cd app && npm install && npm run dev

Data lives in app/src/data.ts. Nothing is shown as LIVE; depot helplines are from DTC pages, routes/stops are samples, photos are placeholders.
Backend: see server/README.md (NestJS + PostgreSQL, GTFS importer, read-only API). Next: point the app at the API, then port to Expo.

## Run the whole thing locally (dummy data)

    # 1. API (needs Node 20+ and PostgreSQL)
    cd server && npm install
    export PGHOST=localhost PGUSER=postgres PGDATABASE=yatrasetu   # database must exist: createdb yatrasetu
    npm run setup:dummy && npm run dev                              # http://localhost:3000

    # 2. App (new terminal)
    cd app && npm install && npm run dev

The app asks the API for `/bootstrap` on start. If the API is unreachable it uses its bundled sample and says so under Profile > About.
Point it elsewhere with `?api=https://your-api` (remembered), `?api=off` to force the sample, or `VITE_API_URL` at build time.

## Docs for the case study
`docs/usability-test-plan.md` · `docs/user-flows.md` · `docs/information-architecture.md` · `docs/iteration-log.md` · `DESIGN_GUIDELINES.md`

## Tests
- Server: `cd server && npm test` (needs PostgreSQL)
- App end-to-end: `cd app && npm run build && npx vite preview --port 4174` then `BASE_URL=http://localhost:4174 API_URL=http://localhost:3055 npm run e2e`
- CI runs both on every push (`.github/workflows/ci.yml`).

## Mobile (Android)
See [mobile/README.md](mobile/README.md). The web and mobile apps share `shared/` (data layer, API client, Hindi strings).
