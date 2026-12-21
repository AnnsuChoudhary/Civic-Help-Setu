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
  const panel = '.oci-navigator'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.oci-navigator', el => el.innerText)
  for (let i = 0; i < 2; i++) await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'former', 'none', 'ready'].entries()) await selects[i].select(value)
  assert.match(await content(), /Section 8/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.oci.v1')), null)
  assert.ok(await page.$eval('.oci-navigator li a', el => el.href === 'https://www.ociservices.gov.in/onlineOCI/onlineOCI/faq'))
  await page.click(panel + ' input')
  const button = i => page.click('.oci3938-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /1. \[x\]/)
  await page.evaluate(() => {
    document.querySelector('.apostille').open = true
    document.querySelector('.marriage-guide').open = true
    window.print = () => {}
  })
  await button(4)
  await page.emulateMediaType('print')
  assert.equal(await page.$eval('.apostille', el => el.offsetHeight), 0)
  assert.ok(await page.$eval('.oci-navigator fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.oci3938-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 8/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.oci-navigator > p[role=status]')
  const [origin, stage, review, evidence] = await page.$$(panel + ' select')
  await origin.select('US')
  await stage.select('partner')
  assert.match(await content(), /joint declaration/)
  await review.select('service')
  await evidence.select('conflict')
  assert.match(await content(), /conscription/)
  assert.match(await content(), /Conflicting instructions/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('ready')
  await review.select('none')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /joint declaration/)
  await page.evaluate(() => sessionStorage.setItem('civic.oci.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.oci.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
