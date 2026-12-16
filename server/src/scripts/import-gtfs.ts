import { makePool } from '../db'; import { importGtfs } from '../gtfs-import'
// usage: npm run import -- <feed.zip|dir> [sourceId] [--ncr]
;(async () => { const [feed, sid = 'otd-delhi-gtfs'] = process.argv.slice(2).filter(a => !a.startsWith('--')); if (!feed) { console.error('usage: import <feed.zip|dir> [sourceId] [--ncr] [--prefix=up:]'); process.exit(1) }
  const ncr: [number, number, number, number] | undefined = process.argv.includes('--ncr') ? [27.9, 76.7, 29.1, 77.9] : undefined // rough Delhi NCR box; adjust
  const p = makePool(); const r = await importGtfs(p, feed, { sourceId: sid, bbox: ncr, idPrefix: process.argv.find(a => a.startsWith('--prefix='))?.slice(9) }); console.log(JSON.stringify(r, null, 2)); await p.end() })().catch(e => { console.error(e); process.exit(1) })
