# Information architecture

## Sitemap
- **Home**: search, categories, alerts, popular trip, nearest depots, pinned commute, popular stops
- **Explore**: Routes | Buses | Stops, operator filter
  - Route detail > Map view, Stop detail, Depot
  - Bus detail > Route, Depot
  - Stop detail > Routes passing, Report
- **Depots**: list with zone filter > Depot detail (address, helplines, buses, source comparison, report)
- **Saved**: Routes | Stops | Depots
- **Profile**: language, high contrast, reduced motion, About and data labels
- **Search** (from Home): recents, popular, All | Routes | Stops | Depots

## Content model
operator > depot > route > trip > stop. A depot has phones (each labelled), a zone, coordinates. A route has timetable status and stop-order status separately. A depot-route link is **confirmed** (evidence on file) or **serves-stop** (never proof).

## Labelling system
Live, Scheduled, Unverified, Unavailable. Used on times, stop orders, phone numbers and associations.

## Design decisions
- Depots are a top-level tab because the target user asks "what leaves from my depot", not "which route".
- Bus plates stay Unavailable until a vehicle feed exists; nothing is invented.
- Driver phone numbers are excluded by decision; the depot helpline is the support path.
