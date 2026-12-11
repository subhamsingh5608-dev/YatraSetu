import { makePool } from '../db'; import { DEPOTS, OUTSTATION, SOURCES } from '../seed-data'
;(async () => { const p = makePool()
  for (const s of SOURCES) await p.query('INSERT INTO sources(id,name,url,category,access_method,auth,licence,verification,refresh) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,url=EXCLUDED.url', [s.id, s.name, s.url, s.category, s.access_method, s.auth, s.licence, s.verification, s.refresh])
  for (const d of DEPOTS) { await p.query('INSERT INTO depots(id,name,name_hi,operator,zone,address,lat,lon,stop_name_match,note,source_id,verification) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,address=EXCLUDED.address,note=EXCLUDED.note', [d.id, d.name, d.name_hi, d.operator, d.zone, d.address, d.lat, d.lon, d.stop_name_match, d.note, d.source_id, d.verification])
    await p.query('DELETE FROM depot_phones WHERE depot_id=$1', [d.id]); for (const [l, n, st] of d.phones) await p.query('INSERT INTO depot_phones(depot_id,label,number,status) VALUES ($1,$2,$3,$4)', [d.id, l, n, st]) }
  await p.query("DELETE FROM depot_routes WHERE route_id IS NULL")
  for (const o of OUTSTATION) await p.query('INSERT INTO depot_routes(depot_id,label,first_bus,last_bus,timing_status,evidence) VALUES ($1,$2,$3,$4,$5,$6)', [o.depot_id, o.label, o.first_bus, o.last_bus, o.timing_status, o.evidence])
  console.log('seeded', DEPOTS.length, 'depots'); await p.end() })()
