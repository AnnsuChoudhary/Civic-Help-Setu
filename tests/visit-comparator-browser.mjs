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
  const panel = '.visit-comparator'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.visit-comparator', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['voting', 'nri', 'GB', 'KL', 'checked'].entries()) await selects[i].select(value)
  assert.match(await content(), /Form 6A/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visit.v1')), null)
  assert.ok(await page.$eval('.visit-comparator li a', el => el.href === 'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf'))
  await page.click(panel + ' input')
  const button = i => page.click('.vc3940-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /1. \[x\]/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.visit-comparator fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.vc3940-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 5/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.visit-comparator > p[role=status]')
  const [domain, status, origin, state, evidence] = await page.$$(panel + ' select')
  await origin.select('AE')
  await state.select('MH')
  await status.select('oci')
  await domain.select('documents')
  assert.match(await content(), /Aaple Sarkar/)
  await evidence.select('conflict')
  assert.match(await content(), /182-day/)
  assert.match(await content(), /Conflicting instructions/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('checked')
  assert.match(await content(), /Source review overdue/)
  assert.match(await content(), /Comparison paused/)
  await page.evaluate(() => sessionStorage.setItem('civic.visit.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visit.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
