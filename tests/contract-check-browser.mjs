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
  const panel = '.contract-check'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'A')
  const content = () => page.$eval('.contract-check', el => el.innerText)
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
    await page.keyboard.press('ArrowDown')
    if (i === 2) await page.keyboard.press('ArrowDown')
  }
  await page.keyboard.press('Enter')
  assert.match(await content(), /Employment Act/)
  assert.match(await content(), /statement of particulars/)
  assert.equal(await page.$$eval(panel + ' fieldset', els => els.length), 10)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.contractCheck.v1')), null)
  assert.ok(await page.$eval('.contract-check a', el => el.href.startsWith('https://www.pib.gov.in/')))
  await page.focus(panel + ' fieldset select')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.type), 'checkbox')
  await page.keyboard.press('Space')
  assert.match(await content(), /Different terms/)
  assert.match(await content(), /minimum guaranteed/)
  assert.match(await content(), /1 of 10/)
  await page.$eval('.contract-check input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = i => page.click('.cc3922-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  assert.equal(await page.$eval('.cc3922-actions button:nth-of-type(5)', el => el.disabled), true)
  await page.click('.cc3922-consent input')
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /2028-02-29 · \[x\]/)
  await page.evaluate(() => {
    window.print = () => {}
    document.querySelector('.apostille').open = true
  })
  await button(4)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.contract-check fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.cc3922-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 10/)
  assert.equal(await page.$eval('.contract-check input[type=date]', el => el.value), '2028-02-29')
  await page.setViewport({ width: 1200, height: 900, isMobile: true })
  assert.ok(await page.$$eval('.contract-check fieldset:first-of-type select', controls => {
    const [a, b] = controls.map(control => control.getBoundingClientRect())
    return a.top === b.top && a.right < b.left
  }))
  await page.setOfflineMode(true)
  await page.waitForSelector('.contract-check > p[role=status]')
  const [country, service, , , salary] = await page.$$(panel + ' select')
  assert.equal(await page.$eval('.cc3922-consent input', el => el.checked), false)
  await salary.select('conflict')
  assert.match(await content(), /Resolve conflicting/)
  assert.match(await content(), /0 of 10/)
  assert.equal(await page.$eval('.contract-check input[type=date]', el => el.value), '')
  await service.select('domestic')
  assert.match(await content(), /separate arrangements/)
  assert.match(await content(), /Verified 2026-12-22/)
  assert.equal(new URL(page.url()).search, '')
  await country.select('conflict')
  assert.match(await content(), /Locations disagree/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await country.select('SG')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /separate arrangements/)
  await page.evaluate(() => sessionStorage.setItem('civic.contractCheck.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.contractCheck.v1')), null)
  assert.match(await content(), /Choose both workplaces/)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('blocked') }
  })
  const controls = await page.$$(panel + ' select')
  for (const [i, value] of ['SG', 'employee', 'GB', 'employee'].entries()) {
    await controls[i].select(value)
  }
  await button(1)
  assert.match(await content(), /Storage may be blocked/)
  assert.ok(await page.$(panel + ' fieldset'))
} finally {
  await browser.close()
}
