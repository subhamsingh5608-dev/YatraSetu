import fs from 'node:fs'; import path from 'node:path'; import { makePool } from '../db'
;(async () => { const p = makePool(); await p.query(fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8')); console.log('schema ok'); await p.end() })()
