// Generates an INVENTED GTFS feed (data/dummy-gtfs) so the app can run end to end before the real OTD file is imported.
// Route numbers and stop names echo the research report; coordinates, stop order and times are illustrative.
import fs from 'node:fs'; import path from 'node:path'
const out = path.join(__dirname, '../../data/dummy-gtfs'); fs.mkdirSync(out, { recursive: true })
const P = (n: string) => String(n).padStart(2, '0'); const T = (s: number) => `${P(String(Math.floor(s / 3600)))}:${P(String(Math.floor(s % 3600 / 60)))}:00`
const STOPS: Record<string, [string, number, number]> = {
  tilak: ['Tilak Nagar', 28.6397, 77.087], naraina: ['Naraina Depot', 28.6492, 77.1513], dhaula: ['Dhaula Kuan', 28.5917, 77.1625], moti: ['Moti Bagh', 28.5812, 77.1760],
  lodhi: ['Lodhi Road', 28.5918, 77.2273], ito: ['ITO', 28.6285, 77.2410], anand: ['Anand Vihar ISBT', 28.6469, 77.3159], mori: ['Mori Gate', 28.667, 77.2275],
  kashmere: ['Kashmere Gate ISBT', 28.6676, 77.2284], uttam: ['Uttam Nagar', 28.619, 77.055], shahdara: ['Shahdara Terminal', 28.6735, 77.2897], n15: ['Noida Sector 15', 28.5855, 77.3115],
  n43: ['Noida Sector 43', 28.5640, 77.3560], kalkaji: ['Kalkaji Depot', 28.5388, 77.2679], noidadepot: ['Noida Depot', 28.5766, 77.3151] }
const ROUTES: { id: string; long: string; stops: string[]; first?: number; last?: number; every?: number; ride?: number }[] = [
  { id: '73', long: 'Tilak Nagar - Anand Vihar ISBT', stops: ['tilak', 'naraina', 'dhaula', 'moti', 'lodhi', 'ito', 'anand'], first: 5 * 3600 + 7 * 60, last: 20 * 3600 + 37 * 60, every: 600, ride: 4800 },
  { id: '753', long: 'Mori Gate - Uttam Nagar', stops: ['mori', 'kashmere', 'naraina', 'uttam'], first: 6 * 3600 + 10 * 60, last: 6 * 3600 + 10 * 60, every: 1800, ride: 4200 },
  { id: '319', long: 'Shahdara Terminal - Noida Sector 43', stops: ['shahdara', 'anand', 'n15', 'n43'], first: 5 * 3600, last: 22 * 3600, every: 1200, ride: 3600 },
  { id: '433', long: 'Kalkaji Depot', stops: ['kalkaji'] }, { id: '47B', long: 'Kalkaji Depot', stops: ['kalkaji'] }, { id: '411STL', long: 'Kalkaji Depot', stops: ['kalkaji'] }]
const w = (f: string, rows: string[][]) => fs.writeFileSync(path.join(out, f + '.txt'), rows.map(r => r.join(',')).join('\n') + '\n')
w('agency', [['agency_id', 'agency_name', 'agency_url', 'agency_timezone'], ['DTC', 'SAMPLE Delhi Transport (invented feed)', 'https://example.invalid', 'Asia/Kolkata']])
w('routes', [['route_id', 'agency_id', 'route_short_name', 'route_long_name', 'route_type'], ...ROUTES.map(r => [r.id, 'DTC', r.id, r.long, '3'])])
w('stops', [['stop_id', 'stop_code', 'stop_name', 'stop_lat', 'stop_lon'], ...Object.entries(STOPS).map(([k, v]) => [k, '', v[0], String(v[1]), String(v[2])])])
w('calendar', [['service_id', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'start_date', 'end_date'], ['ALL', '1', '1', '1', '1', '1', '1', '1', '20260101', '20271231']])
w('calendar_dates', [['service_id', 'date', 'exception_type']])
const trips = [['route_id', 'service_id', 'trip_id', 'trip_headsign', 'direction_id']], st = [['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence']]
for (const r of ROUTES) { const head = STOPS[r.stops[r.stops.length - 1]][0]
  if (r.first === undefined) { trips.push([r.id, 'ALL', `${r.id}_stub`, '', '0']); st.push([`${r.id}_stub`, '', '', r.stops[0], '1']); continue }   // stop known, no timetable
  for (let t = r.first, i = 0; t <= r.last!; t += r.every!, i++) { const id = `${r.id}_${i}`; trips.push([r.id, 'ALL', id, head, '0'])
    r.stops.forEach((s, k) => { const x = t + Math.round((r.ride! * k) / Math.max(r.stops.length - 1, 1)); st.push([id, T(x), T(x), s, String(k + 1)]) }) } }
w('trips', trips); w('stop_times', st); console.log('wrote', out, trips.length - 1, 'trips')
