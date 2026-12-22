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
  const panel = '.medical-return'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.medical-return', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['US', 'hospital', 'confirmed'].entries()) await selects[i].select(value)
  assert.match(await content(), /HIPAA/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.medicalReturn.v1')), null)
  assert.ok(await page.$eval('.medical-return li a', el => el.href.startsWith('https://www.madad.gov.in/')))
  await page.click(panel + ' input')
  await page.$eval('.medical-return input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = i => page.click('.mr3928-actions button:nth-of-type(' + i + ')')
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
  assert.ok(await page.$eval('.medical-return fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.mr3928-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 7/)
  assert.equal(await page.$eval('.medical-return input[type=date]', el => el.value), '2028-02-29')
  await page.setOfflineMode(true)
  await page.waitForSelector('.medical-return > p[role=status]')
  const [origin, category, access] = await page.$$(panel + ' select')
  await category.select('discharge')
  assert.match(await content(), /1 of 9/)
  assert.match(await content(), /Receiving care/)
  await origin.select('GB')
  assert.match(await content(), /NHS discharge planning/)
  assert.match(await content(), /0 of 9/)
  await page.click(panel + ' input')
  await category.select('flight')
  assert.match(await content(), /Carrier requirements unknown/)
  await page.select('.mr3928-fields label:last-child select', 'airIndia')
  assert.match(await content(), /MEDIF/)
  assert.equal(await page.$eval(panel + ' input', el => el.checked), true)
  assert.match(await content(), /Verified 2026-12-22/)
  assert.equal(new URL(page.url()).search, '')
  await access.select('conflict')
  assert.match(await content(), /Conflicting instructions/)
  assert.doesNotMatch(await content(), /MEDIF/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await access.select('confirmed')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /MEDIF/)
  await page.evaluate(() => sessionStorage.setItem('civic.medicalReturn.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.medicalReturn.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
