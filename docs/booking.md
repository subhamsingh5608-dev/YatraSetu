# Ticket booking (demo provider)

**Status: demo only.** No operator or aggregator agreement and no payment account exist yet, so nothing here sells a real ticket or moves money. Every API response carries `demo: true` and the notice "Demo booking. Not a valid ticket. No payment is taken." Every screen and every ticket repeats it.

## What is built
- **Outstation seat booking** (Noida to Aligarh, from the unofficial UPSRTC timetable): pick a day, pick a departure, pick seats (2+2 layout, up to 6), passenger details, test payment, ticket, cancel (until 2 hours before departure).
- **City bus ticket** (DTC/cluster routes): pick boarding and destination stop, passengers, AC or non-AC, test payment, ticket. Not cancellable.
- **My bookings** in Profile.
- Payment methods shown: UPI, card, netbanking, all in test mode. **No card, UPI or bank details are collected or stored**; only the chosen method name is kept.

## API (all need sign-in except trips/seats)
| Endpoint | Purpose |
|---|---|
| `GET /booking/trips?from&to&date` | Bookable departures for a day (next 30 days). Departures flagged suspect in the timetable are not offered. |
| `GET /booking/seats?tripKey` | Seat map: taken seats. |
| `POST /booking` | Create. Retry-safe through `clientRef`. Seats are reserved with a unique database constraint, so two people cannot get the same seat (409). |
| `GET /booking`, `GET /booking/:ref` | Your bookings only. |
| `POST /booking/:ref/cancel` | Releases the seats. |

## Placeholders to replace
- **Fares:** outstation fare is derived from journey time, city fare from stop count. Both are placeholders.
- **Seat availability:** about a quarter of seats are shown as taken by a deterministic stand-in plus real demo bookings.
- **City bus type:** the feeds do not say AC or non-AC, so the rider chooses.

## To make it real
1. A signed agreement with an operator (UPSRTC, state corporations) or a booking aggregator, with API access and the right to resell seats.
2. A payment gateway (Razorpay, Cashfree, PhonePe etc.): server-created orders, webhook confirmation, refunds. Add a `payments` table and only mark a booking confirmed after the webhook.
3. Replace the demo provider in `server/src/booking.ts` with the partner API behind the same endpoints; set `demo:false` only for real inventory.
4. Real ticket artefact (operator PNR or QR) and email/SMS confirmation.
5. Terms, refund policy, GST invoice and consumer-law review before charging anyone.
