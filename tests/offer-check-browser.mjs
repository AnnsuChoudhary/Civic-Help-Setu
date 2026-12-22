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
  const panel = '.offer-check'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.offer-check', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'oxford', 'engineering', 'nos', 'match', 'direct', 'verified'].entries()) await selects[i].select(value)
  assert.match(await content(), /Engineering Council/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.offerCheck.v1')), null)
  assert.ok(await page.$eval('.offer-check li a', el => el.href.startsWith('https://www.ugc.gov.in/')))
  await page.click(panel + ' input')
  await page.$eval('.offer-check input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = i => page.click('.oc3934-actions button:nth-of-type(' + i + ')')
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
  assert.ok(await page.$eval('.offer-check fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.oc3934-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 11/)
  assert.equal(await page.$eval('.offer-check input[type=date]', el => el.value), '2028-02-29')
  await page.click(panel + ' input')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(6)
  assert.match(await page.evaluate(() => window.exported), /DTSTART;VALUE=DATE:20280229/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.offer-check > p[role=status]')
  const [origin, host, , , campus, , payment] = await page.$$(panel + ' select')
  await origin.select('US')
  assert.match(await content(), /destination mismatch/)
  await host.select('stanford')
  assert.match(await content(), /ABET/)
  await campus.select('conflict')
  await payment.select('risk')
  assert.match(await content(), /Possible fraud/)
  assert.match(await content(), /Conflicting records/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await campus.select('match')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /ABET accredits/)
  await page.evaluate(() => sessionStorage.setItem('civic.offerCheck.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.offerCheck.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
