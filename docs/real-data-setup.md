# Running YatraSetu on the real Delhi data

## 1. Static timetable (GTFS)
The Delhi Buses static feed (DTC + DIMTS, v32: 2,574 routes, 6,862 stops, 80k trips, 2.7M stop times) is too big for git. Keep the zip outside the repo.

```bash
cd server
createdb yatrasetu && PGDATABASE=yatrasetu npm run migrate && PGDATABASE=yatrasetu npm run seed
PGDATABASE=yatrasetu npm run import -- /path/to/delhi_buses_static_gtfs_v1.zip otd-delhi-gtfs
```
The import streams `stop_times`, so memory stays low; it takes a few minutes. It never marks the source "verified": that is a human decision.
This feed covers Delhi city buses only. It has no UPSRTC / outstation (e.g. Noida to Aligarh); those stay UNVERIFIED rows from `seed-data.ts` until an official source confirms them.

### UPSRTC intercity (Noida to Aligarh and more)
Source: `uttar-pradesh/upsrtc/bus.zip` in <https://github.com/reclaimchennai/India_GTFS> (13.5 MB; 7,230 routes, 50,789 trips, daily service to 2027-12-31). It is an **unofficial** rebuild by reclaim.city of UPSRTC's Margdarshi route timetables, licence "none stated by the source". Credit reclaim.city and UPSRTC, keep the zip out of git, and confirm terms before any public or commercial launch.
```bash
PGDATABASE=yatrasetu npm run import -- /path/to/upsrtc/bus.zip upsrtc-reclaim --prefix=up:
```
The `--prefix` keeps its ids apart from the Delhi feed, and each import replaces only its own source's rows. Then:
- `GET /outstation/departures?from=noida&to=aligarh&date=YYYY-MM-DD` returns every departure (earliest first), always `UNVERIFIED`. Runs whose duration is under 1 h or over 6 h are flagged `suspect: true` (shown as "Check this time" in the app), not hidden.
- The app's Aligarh screen (Home card, or search "Aligarh") uses it when connected to the API; offline it falls back to the sourced-estimates table on the depot page.
- The intercity feed is kept out of `/bootstrap`; it only serves `/outstation/*` and search.
Known limits: the feed has no fares or bus types, no depot assignment, and its boarding point is mostly "Noida Sector 62" (buses that start at Anand Vihar), with fewer from Noida Bus Station.

## 2. Live vehicle positions (GTFS-RT)
Approved access: "Delhi Buses: GTFS-RT feed" (VehiclePositions.pb). Put the key in `server/.env` as `OTD_API_KEY` (see `.env.example`); the file is git-ignored.
- `GET /realtime/status`: LIVE or UNAVAILABLE, feed age, vehicle count.
- `GET /realtime/vehicles?route=319UP&bbox=minLat,minLon,maxLat,maxLon`: vehicles, matched to route short names.
- A snapshot is LIVE only if the feed's own timestamp is under 2 minutes old (`OTD_RT_MAX_AGE_S`). Stale, future-dated, garbled, refused or unreachable feeds are UNAVAILABLE with a plain reason. Responses are cached 15 s so the app cannot hammer the feed.
- The route screen shows "N buses reporting live now" only in API mode and only when LIVE.

Limits: this is vehicle positions, not arrival predictions. Per-stop arrival estimates would need a TripUpdates feed (not part of this approval) or our own estimate from position + schedule, to be labelled as an estimate.

## Security notes
- The API key was pasted into a chat. It is not in the repo, and the repo scan in CI-friendly form is `git grep -n "x-api-key"` (only the header name appears). If you want to be safe, ask the data provider to rotate it and update `server/.env`.
- Never put the key in `app/` code or a `VITE_` variable: anything in the app is public.
