// Depot facts as verified in the research report (DTC pages, Dec 2026). Only helplines marked SCHEDULED came from an official DTC/UPSRTC page.
export const SOURCES = [
  { id: 'otd-delhi-gtfs', name: 'Open Transit Data Delhi: static GTFS', url: 'https://otd.delhi.gov.in/data/static/', category: 'bus', access_method: 'GTFS zip', auth: 'public', licence: 'Check OTD terms before display/redistribution', verification: 'unverified', refresh: 'Re-check monthly' },
  { id: 'dtc-depot-pages', name: 'DTC depot locator and directory', url: 'https://dtc.delhi.gov.in/depot-locator', category: 'depot', access_method: 'web page / manual', auth: 'public', licence: 'Government web content; confirm reuse', verification: 'verified', refresh: 'Quarterly' },
  { id: 'upsrtc-reclaim', name: 'UPSRTC intercity timetables (unofficial rebuild by reclaim.city from UPSRTC Margdarshi data)', url: 'https://github.com/reclaimchennai/India_GTFS/tree/main/uttar-pradesh/upsrtc', category: 'bus', access_method: 'GTFS zip', auth: 'public', licence: 'None stated by the source; credit reclaim.city and UPSRTC; confirm before public or commercial use', verification: 'unverified', refresh: 'Re-check monthly' },
  { id: 'upsrtc-third-party', name: 'UPSRTC contacts via third-party directory', url: 'https://upsrtc.up.gov.in/', category: 'depot', access_method: 'manual', auth: 'public', licence: 'Unknown', verification: 'unverified', refresh: 'Needs official confirmation' },
  { id: 'sample-fixture', name: 'Sample GTFS fixture (invented, for tests)', url: null, category: 'test', access_method: 'directory', auth: 'none', licence: 'n/a', verification: 'unverified', refresh: 'n/a' },
]
export const DEPOTS = [
  { id: 'kalkaji', name: 'Kalkaji Depot', name_hi: 'कालकाजी डिपो', operator: 'DTC', zone: 'South', address: 'Kalkaji Depot, Kalkaji, New Delhi', lat: 28.5388, lon: 77.2679, stop_name_match: '%kalkaji%depot%', source_id: 'dtc-depot-pages', verification: 'verified', note: null,
    phones: [['Depot manager line 1', '011-26384349', 'SCHEDULED'], ['Depot manager line 2', '011-26384939', 'SCHEDULED']] },
  { id: 'naraina', name: 'Naraina Depot', name_hi: 'नारायणा डिपो', operator: 'DTC', zone: 'West', address: 'Naraina Depot, Naraina, New Delhi', lat: 28.6492, lon: 77.1513, stop_name_match: '%naraina%depot%', source_id: 'dtc-depot-pages', verification: 'verified', note: null,
    phones: [['Depot manager line 1', '011-25704694', 'SCHEDULED'], ['Depot manager line 2', '011-25895850', 'SCHEDULED']] },
  { id: 'noida-dtc', name: 'Noida Depot (DTC)', name_hi: 'नोएडा डिपो (डीटीसी)', operator: 'DTC', zone: 'East', address: 'DTC Noida Depot, Noida, Uttar Pradesh', lat: 28.5766, lon: 77.3151, stop_name_match: '%noida%depot%', source_id: 'dtc-depot-pages', verification: 'unverified',
    note: 'The number printed on the DTC site looks incomplete. Use the DTC central helpline until it is confirmed.', phones: [['Depot line', '011-2510104', 'UNVERIFIED']] },
  { id: 'noida-upsrtc', name: 'Noida Bus Depot (UPSRTC)', name_hi: 'नोएडा बस डिपो (यूपीएसआरटीसी)', operator: 'UPSRTC', zone: 'East', address: 'UPSRTC Noida bus station, Noida, Uttar Pradesh', lat: 28.5707, lon: 77.326, stop_name_match: '%noida%bus%station%', source_id: 'upsrtc-third-party', verification: 'unverified',
    note: 'Outstation services (Aligarh, Mathura, Agra). The manager number comes from a third-party directory.', phones: [['UPSRTC toll-free', '1800 180 2877', 'SCHEDULED'], ['Noida regional manager', '8726005089', 'UNVERIFIED']] },
]
// Outstation services are not in GTFS. Timings are marked UNVERIFIED because booking sites disagree.
export const OUTSTATION = [{ depot_id: 'noida-upsrtc', label: 'Noida–Aligarh', first_bus: '00:01–09:20', last_bus: '15:01–23:41', timing_status: 'UNVERIFIED', evidence: 'Booking-site snapshots (Via, ixigo, Goibibo, Paytm), Aug–Nov 2026; sources conflict',
  from_name: 'Noida', to_name: 'Aligarh', operator: 'UPSRTC', stops: ['Noida Bus Station', 'Sector 62 Underpass', 'Sector 37 Botanical Garden', 'Chilla border', 'Aligarh'],
  note: 'Booking sites disagree on first bus, last bus and buses per day. See the source comparison.' }]
export const ROUTE_META = [
  { route_id: '73', times_status: 'SCHEDULED', stops_status: 'UNVERIFIED', note: null },
  { route_id: '753', times_status: 'SCHEDULED', stops_status: 'UNVERIFIED', note: null },
  { route_id: '319', times_status: 'SCHEDULED', stops_status: 'UNVERIFIED', note: 'Ends in Noida. Which depot runs it is not confirmed.' },
]
export const CENTRAL = { name: 'DTC central helpline', number: '011-41400400', complaint: '1800118181' }
