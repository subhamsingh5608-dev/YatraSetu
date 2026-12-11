# YatraSetu API (NestJS + PostgreSQL)

Read-only API over imported GTFS plus depot records. Milestone 1 from the Data Sources directory.

    npm install
    npm run setup:dummy    # one command: schema + depots + an INVENTED sample feed (no download needed)
    export PGHOST=... PGDATABASE=yatrasetu   # or DATABASE_URL
    npm run migrate        # create tables (db/schema.sql)
    npm run seed           # source registry + 4 depots + helplines
    npm run import -- path/to/otd-gtfs.zip otd-delhi-gtfs --ncr
    npm run dev            # http://localhost:3000
    npm test               # 10 API/importer tests against a sample feed

## Endpoints (all GET)
`/bootstrap` (everything the app loads on start) · `/health` · `/sources` · `/imports` · `/search?q=` · `/routes?q=` · `/routes/:id?date=` · `/routes/:id/schedule?stop_id=&date=` · `/stops?q=` · `/stops/nearby?lat=&lon=&radius=` · `/stops/:id?date=&after=HH:MM` · `/depots?zone=` · `/depots/:id` · `/realtime/status`

## Honesty rules built in
- Timetable data is always `status: SCHEDULED`. `/realtime/status` and stop `live` return `UNAVAILABLE` until an authorised feed exists. Nothing is ever `LIVE`.
- A depot's routes are `link: confirmed` only if a row exists in `depot_routes` with evidence. Routes that merely call at a stop named like the depot are `serves-stop` + `UNVERIFIED`.
- Every import records counts and issues in `import_runs`; a failed import rolls back.
- Times can exceed 24:00 (GTFS after-midnight trips); they are returned as-is, e.g. `25:10`.

## Not done / not tested here
- No real OTD feed was imported (the dev sandbox could not download it). Tests use an invented sample feed in `test/fixtures/gtfs`.
- `db/postgis.sql` is an untested upgrade (the sandbox has no PostGIS). Nearby search uses a bounding box plus haversine.
- Depot routes for Kalkaji, Naraina and Noida still need depot-manager or RTI confirmation. Insert them into `depot_routes` with the evidence.
- No auth, rate limiting or caching yet.

## Dummy data
`npm run dummy` writes `data/dummy-gtfs` (6 routes, 15 stops, 147 trips). Route numbers and stop names echo the research report; coordinates, stop order and times are invented. The source is registered as `sample-fixture` and is never marked verified. Replace it by importing the real OTD feed.
