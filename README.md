# YatraSetu prototype

React + TypeScript + Vite clickable prototype. 13 screens, 5-tab dock with per-tab stack retention (Stitch "Interactive Prototype Architecture"), visual system in DESIGN_GUIDELINES.md.

    cd app && npm install && npm run dev

Data lives in app/src/data.ts. Nothing is shown as LIVE; depot helplines are from DTC pages, routes/stops are samples, photos are placeholders.
Backend: see server/README.md (NestJS + PostgreSQL, GTFS importer, read-only API). Next: point the app at the API, then port to Expo.
