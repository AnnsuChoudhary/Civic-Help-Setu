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
  const panel = '.fee-readiness'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.fee-readiness', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'oxford', 'taught', 'sbi', 'resident', 'invoice', 'clear'].entries()) await selects[i].select(value)
  assert.match(await content(), /Form A2/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.feeReadiness.v1')), null)
  assert.ok(await page.$eval('.fee-readiness li a', el => el.href.startsWith('https://www.rbi.org.in/')))
  await page.click(panel + ' input')
  await page.$eval('.fee-readiness input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await selects[5].select('funds')
  const button = i => page.click('.fr3935-actions button:nth-of-type(' + i + ')')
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
  assert.ok(await page.$eval('.fee-readiness fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.fr3935-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 10/)
  assert.equal(await page.$eval('.fee-readiness input[type=date]', el => el.value), '2028-02-29')
  await page.click(panel + ' input')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(6)
  assert.match(await page.evaluate(() => window.exported), /DTSTART;VALUE=DATE:20280229/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.fee-readiness > p[role=status]')
  const [origin, host, programme, funding, payer, stage, evidence] = await page.$$(panel + ' select')
  await origin.select('US')
  await funding.select('sponsor')
  await payer.select('institution')
  await programme.select('research')
  await host.select('stanford')
  await stage.select('receipt')
  assert.match(await content(), /third-party sponsors/)
  await evidence.select('fraud')
  assert.match(await content(), /Stop the transfer/)
  assert.doesNotMatch(await content(), /third-party sponsors/)
  await evidence.select('conflict')
  assert.match(await content(), /Verification needed/)
  assert.match(await content(), /Conflicting instructions/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('clear')
  assert.match(await content(), /Source review overdue/)
  assert.match(await content(), /Payment instructions paused/)
  await page.evaluate(() => sessionStorage.setItem('civic.feeReadiness.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.feeReadiness.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
