import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 360, height: 780, isMobile: true })
  // Pin the review window so the fixture does not expire on CI.
  await page.evaluateOnNewDocument(() => {
    Date.now = () => Date.parse('2026-12-22')
  })
  await page.goto('http://127.0.0.1:4173/international-services')
  const panel = '.insurance-claim'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.insurance-claim', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['US', 'baggage', 'indian', 'prepare'].entries()) await selects[i].select(value)
  assert.match(await content(), /mishandled baggage/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.insuranceClaim.v1')), null)
  assert.ok(await page.$eval('.insurance-claim li a', el => el.href.startsWith('https://www.911.gov/')))
  await page.click(panel + ' input')
  await page.$eval('.insurance-claim input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.select(panel + ' [name=event]', 'Insurer notified')
  await page.select(panel + ' [name=channel]', 'Phone')
  await page.$eval('.insurance-claim form input', el => { el.value = '2027-04-03' })
  await page.click(panel + ' form button')
  await selects[3].select('dispute')
  assert.match(await content(), /Insurer notified · Phone/)
  assert.match(await content(), /Bima Bharosa/)
  const button = i => page.click('.ic3929-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /2028-02-29 · \[x\]/)
  await page.evaluate(() => {
    window.print = () => {}
    document.querySelector('.apostille').open = true
  })
  await button(4)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.insurance-claim fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.ic3929-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 9/)
  assert.equal(await page.$eval('.insurance-claim input[type=date]', el => el.value), '2028-02-29')
  await page.setOfflineMode(true)
  await page.waitForSelector('.insurance-claim > p[role=status]')
  assert.match(await content(), /Insurer notified · Phone/)
  const [origin, category, policy, stage] = await page.$$(panel + ' select')
  await origin.select('GB')
  assert.match(await content(), /Property Irregularity Report/)
  assert.doesNotMatch(await content(), /Insurer notified · Phone/)
  await policy.select('foreign')
  assert.doesNotMatch(await content(), /Bima Bharosa/)
  assert.equal(new URL(page.url()).search, '')
  assert.match(await content(), /Verified 2026-12-22/)
  await stage.select('conflict')
  assert.match(await content(), /Conflicting instructions/)
  assert.doesNotMatch(await content(), /Property Irregularity Report/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await stage.select('prepare')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /Property Irregularity Report/)
  await category.select('medical')
  assert.match(await content(), /Hospital/)
  await page.evaluate(() => sessionStorage.setItem('civic.insuranceClaim.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.insuranceClaim.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
