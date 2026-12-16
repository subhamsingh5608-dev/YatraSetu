// End-to-end tests. Needs: the built app served (BASE_URL) and optionally the API (API_URL) loaded with `npm run setup:dummy`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4174'
const API = process.env.API_URL ?? ''
let browser
test.before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }) })
test.after(async () => { await browser.close() })
async function open(query, ctx) {
  const page = await (ctx ?? (await browser.newContext({ viewport: { width: 460, height: 900 } }))).newPage()
  const errors = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto(`${BASE}/?api=${query}`); await page.getByText('Skip for now').or(page.getByText('Good morning')).first().waitFor(); const skip = page.getByText('Skip for now'); if (await skip.isVisible()) await skip.click(); await page.waitForTimeout(300)   // returning visitors skip onboarding
  return { page, errors }
}
const tab = (p, name) => p.locator('.dock').getByRole('button', { name })
const back = p => p.getByRole('button', { name: 'Back' }).first().click()

test('sample mode: Aligarh journey from Home to depot, with the source conflict visible', async () => {
  const { page: p, errors } = await open('off')
  await p.getByText('Earliest bus to Aligarh').click(); await p.getByText('Buses to Aligarh').first().click()
  await p.getByText('Buses to Aligarh: what sources say').waitFor(); assert.ok(await p.locator('h1:visible', { hasText: 'Noida Bus Depot (UPSRTC)' }).isVisible())
  assert.ok(await p.locator('a[href^="tel:1800"]').first().isVisible())   // helpline is one tap away
  assert.deepEqual(errors, [])
})
test('no screen ever shows LIVE', async () => {
  const { page: p } = await open('off'); const t = await p.locator('body').innerText()
  assert.ok(!/\bLive\b/.test(t.replace('Live, Scheduled', ''))); await tab(p, /Explore/).click(); await p.locator('.board:visible').first().click()
  assert.equal(await p.locator('.chip.LIVE').count(), 0)
})
test('save a route, see it in Saved, remove with undo', async () => {
  const { page: p } = await open('off'); await tab(p, /Explore/).click(); await p.locator('.board:visible', { hasText: '73' }).first().click()
  await p.getByRole('button', { name: 'Save', exact: true }).click(); await tab(p, /Saved/).click()
  assert.ok(await p.locator('.board:visible', { hasText: '73' }).first().isVisible())
  await p.getByRole('button', { name: 'Remove', exact: true }).click(); await p.getByRole('button', { name: 'Undo' }).click()
  assert.ok(await p.locator('.board:visible', { hasText: '73' }).first().isVisible())
})
test('tabs remember where you were', async () => {
  const { page: p } = await open('off'); await tab(p, /Depots/).click(); await p.locator('h2:visible', { hasText: 'Kalkaji Depot' }).first().click()
  await tab(p, /Home/).click(); await tab(p, /Depots/).click(); assert.ok(await p.locator('b:visible', { hasText: 'Depot helpline' }).first().isVisible())
})
test('search tolerates typos and shows an empty state', async () => {
  const { page: p } = await open('off'); await p.getByRole('button', { name: 'Search' }).click(); await p.keyboard.type('Kalkaaji'); await p.waitForTimeout(400)
  assert.ok(await p.locator('b:visible', { hasText: 'Kalkaji' }).first().isVisible())
  await p.locator('input[aria-label="Search"]').fill('zzzzqq'); await p.waitForTimeout(400); assert.ok(await p.getByText('No matches for').isVisible())
})
test('report sheet needs text, then shows the moderation state', async () => {
  const { page: p } = await open('off'); await tab(p, /Depots/).click(); await p.locator('h2:visible', { hasText: 'Naraina Depot' }).first().click()
  await p.getByText('Add photo or report a problem').click(); const submit = p.getByRole('button', { name: 'Submit for review' }); assert.ok(await submit.isDisabled())
  await p.getByLabel('Details').fill('Helpline did not connect'); await submit.click(); assert.ok(await p.getByText('pending review').first().isVisible())
})
test('Hindi switch changes navigation labels', async () => {
  const { page: p } = await open('off'); await tab(p, /Profile/).click(); await p.getByRole('button', { name: 'हिन्दी' }).first().click()
  assert.ok(await p.locator('.dock').getByText('डिपो').isVisible())
})
test('high-contrast toggle sets the document flag', async () => {
  const { page: p } = await open('off'); await tab(p, /Profile/).click(); await p.getByRole('switch', { name: /High-contrast/ }).click()
  assert.equal(await p.evaluate(() => document.documentElement.dataset.hc), '1')
})
test('API mode: data from API, honest depot routes', { skip: !API }, async () => {
  const { page: p, errors } = await open(API); await tab(p, /Profile/).click(); await p.getByText('About & data labels').click()
  assert.match(await p.locator('.chip:visible', { hasText: /From API/ }).first().innerText(), /From API/)
  await back(p); await tab(p, /Depots/).click(); await p.locator('h2:visible', { hasText: 'Noida Depot (DTC)' }).first().click()
  assert.ok(await p.getByText('No routes loaded yet.').isVisible()); assert.deepEqual(errors, [])
})
test('offline: falls back to the saved copy and says so', { skip: !API }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 460, height: 900 } })
  await open(API, ctx); const { page: p } = await open('http://localhost:9', ctx)   // second visit: API unreachable
  assert.ok(await p.getByText('Offline.').isVisible()); await tab(p, /Profile/).click(); await p.getByText('About & data labels').click()
  assert.ok(await p.locator('.chip:visible', { hasText: 'Saved copy' }).first().isVisible())
})

test('Hindi: home and depot pages use Hindi for UI text', async () => {
  const { page: p } = await open('off'); await tab(p, /Profile/).click(); await p.getByRole('button', { name: 'हिन्दी' }).first().click(); await tab(p, /होम/).click()
  assert.ok(await p.getByText('सुप्रभात, यात्री').isVisible()); assert.ok(await p.getByText('Good morning').count() === 0)
  await tab(p, /डिपो/).click(); await p.locator('h2:visible', { hasText: 'कालकाजी डिपो' }).first().click()   // depot names switch language too
  assert.ok(await p.getByText('डिपो हेल्पलाइन').first().isVisible()); assert.equal(await p.getByText('Depot helpline').count(), 0)
})

test('accessibility: no serious or critical axe violations on key screens (normal and largest text)', async () => {
  const axeSrc = (await import('node:fs')).readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
  const ctx = await browser.newContext({ viewport: { width: 460, height: 900 } })
  await ctx.addInitScript(() => localStorage.setItem('ys.fs', '"xl"'))
  const { page: p } = await open('off', ctx)
  const bad = []
  const scan = async name => { await p.waitForTimeout(300); await p.evaluate(axeSrc)
    const r = await p.evaluate(async () => await axe.run(document, { resultTypes: ['violations'] }))
    for (const v of r.violations) if (v.impact === 'serious' || v.impact === 'critical') bad.push(`${name}: ${v.id} (${v.nodes[0].target.join(' ')})`) }
  await scan('home')
  await tab(p, /Depots/).click(); await scan('depots')
  await p.locator('h2:visible', { hasText: 'Kalkaji Depot' }).first().click(); await scan('depot detail')
  await tab(p, /Profile/).click(); await scan('profile')
  assert.deepEqual(bad, [])
})
