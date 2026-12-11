// One command: schema + depots + dummy feed. usage: npm run setup:dummy
import { execSync } from 'node:child_process'
for (const c of ['tsx src/scripts/migrate.ts', 'tsx src/scripts/make-dummy-gtfs.ts', 'tsx src/scripts/seed-depots.ts', 'tsx src/scripts/import-gtfs.ts data/dummy-gtfs sample-fixture']) { console.log('>', c); execSync('npx ' + c, { stdio: 'inherit' }) }
