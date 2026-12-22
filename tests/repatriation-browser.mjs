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
  const panel = '.repatriation'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const content = () => page.$eval('.repatriation', el => el.innerText)
  for (let i = 0; i < 3; i++) {
    if (i) await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
    await page.keyboard.press('ArrowDown')
    if (i === 0) assert.match(await content(), /call 995/)
  }
  await page.keyboard.press('Enter')
  assert.match(await content(), /registration is automatic/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.repatriation.v1')), null)
  assert.ok(await page.$eval('.repatriation li a', el => el.href.startsWith('https://www.scdf.gov.sg/')))
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.type), 'checkbox')
  await page.keyboard.press('Space')
  assert.match(await content(), /1 of 7/)
  await page.$eval('.repatriation input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = i => page.click('.rp3918-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  assert.equal(await page.$eval('.rp3918-actions button:nth-of-type(5)', el => el.disabled), true)
  await page.click('.rp3918-consent input')
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /2028-02-29 · \[x\]/)
  await page.evaluate(() => {
    window.print = () => {}
    document.querySelector('.apostille').open = true
  })
  await button(4)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.repatriation fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.rp3918-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 7/)
  assert.equal(await page.$eval('.repatriation input[type=date]', el => el.value), '2028-02-29')
  await page.setOfflineMode(true)
  await page.waitForSelector('.repatriation > p[role=status]')
  const [country, service, status] = await page.$$(panel + ' select')
  assert.equal(await page.$eval('.rp3918-consent input', el => el.checked), false)
  await country.select('GB')
  assert.match(await content(), /call 999/)
  assert.doesNotMatch(await content(), /call 995/)
  assert.match(await content(), /register office/)
  assert.match(await content(), /0 of 7/)
  await service.select('return')
  assert.match(await content(), /Air India Cargo/)
  await status.select('conflict')
  assert.doesNotMatch(await content(), /Air India Cargo/)
  assert.match(await content(), /Instructions disagree/)
  await country.select('other')
  assert.match(await content(), /Local route unavailable/)
  await country.select('conflict')
  assert.match(await content(), /Conflicting locations/)
  assert.doesNotMatch(await content(), /999/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await country.select('SG')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /call 995/)
  await page.evaluate(() => sessionStorage.setItem('civic.repatriation.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.repatriation.v1')), null)
  assert.match(await content(), /Choose all options/)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('blocked') }
  })
  for (const [i, value] of ['SG', 'local', 'confirmed'].entries()) {
    await [country, service, status][i].select(value)
  }
  await button(1)
  assert.match(await content(), /Storage may be blocked/)
  assert.ok(await page.$(panel + ' fieldset'))
} finally {
  await browser.close()
}
