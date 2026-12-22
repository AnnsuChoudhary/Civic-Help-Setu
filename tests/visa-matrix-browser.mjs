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
  const panel = '.visa-matrix'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.visa-matrix', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['US', 'tourism', 'check'].entries()) await selects[i].select(value)
  assert.match(await content(), /DS-160/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visaMatrix.v1')), null)
  assert.ok(await page.$eval('.visa-matrix li a', el => el.href.startsWith('https://travel.state.gov/')))
  await page.click('.vm3932-compare summary')
  assert.match(await content(), /Acceptance for Studies/)
  assert.equal(await page.$$eval('.vm3932-compare tbody tr', rows => rows.length), 8)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth))
  await page.click(panel + ' input')
  await page.$eval('.visa-matrix input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const [otherCountry, otherPurpose] = await page.$$('.vm3932-compare select')
  await otherPurpose.select('work')
  assert.match(await content(), /sponsorship reference/)
  await otherCountry.select('other')
  assert.match(await content(), /Unsupported destination/)
  assert.equal(await page.$('.vm3932-compare table'), null)
  assert.equal(await page.$eval(panel + ' input', el => el.checked), true)
  assert.equal(new URL(page.url()).search, '')
  const button = i => page.click('.vm3932-actions button:nth-of-type(' + i + ')')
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
  assert.ok(await page.$eval('.visa-matrix fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.vm3932-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 8/)
  assert.equal(await page.$eval('.visa-matrix input[type=date]', el => el.value), '2028-02-29')
  await page.click(panel + ' input')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(6)
  assert.match(await page.evaluate(() => window.exported), /DTSTART;VALUE=DATE:20280229/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.visa-matrix > p[role=status]')
  const [origin, category, status] = await page.$$(panel + ' select')
  await origin.select('GB')
  await category.select('work')
  assert.match(await content(), /Skilled Worker/)
  assert.match(await content(), /Verified 2026-12-22/)
  await status.select('conflict')
  assert.match(await content(), /Conflicting instructions/)
  assert.doesNotMatch(await content(), /sponsorship reference/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await status.select('check')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /sponsorship reference/)
  await page.evaluate(() => sessionStorage.setItem('civic.visaMatrix.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visaMatrix.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
