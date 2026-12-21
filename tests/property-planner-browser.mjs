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
  const panel = '.property-planner'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.property-planner', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['nri', 'GB', 'KL', 'fraud', 'consistent'].entries()) await selects[i].select(value)
  assert.match(await content(), /Ente Bhoomi/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.property.v1')), null)
  assert.ok(await page.$eval('.property-planner li a', el => el.href === 'https://www.indiacode.nic.in/bitstream/123456789/1583/7/A1963-47.pdf'))
  await page.click(panel + ' fieldset input')
  await page.$eval('.pp3941-timeline input', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2024-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.click('.pp3941-timeline button')
  assert.match(await content(), /2024-02-29/)
  const button = i => page.click('.pp3941-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /2024-02-29 · Title deed/)
  assert.match(await page.evaluate(() => window.exported), /1. \[x\]/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.property-planner fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.pp3941-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /2024-02-29/)
  assert.match(await content(), /1 of 10/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.property-planner > p[role=status]')
  const [, origin, state, issue, evidence] = await page.$$(panel + ' select')
  await origin.select('AE')
  await state.select('MH')
  await issue.select('tenancy')
  assert.match(await content(), /Mahabhumi/)
  await evidence.select('conflict')
  assert.match(await content(), /Conflicting records/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('consistent')
  assert.match(await content(), /Source review overdue/)
  assert.match(await content(), /cannot adjudicate/)
  await page.evaluate(() => sessionStorage.setItem('civic.property.v1', '{'))
  await button(2)
  assert.match(await content(), /2024-02-29/)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.property.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
