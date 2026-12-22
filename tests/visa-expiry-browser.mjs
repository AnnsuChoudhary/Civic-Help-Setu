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
  const panel = '.visa-expiry'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.visa-expiry', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const select = async (index, value) => (await page.$$(panel + ' select'))[index].select(value)
  const setDate = value => page.$eval('.visa-expiry input[type=date]', (el, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
  const submit = () => page.click(panel + ' form button')
  const action = i => page.click('.ve-actions button:nth-of-type(' + i + ')')
  await select(0, 'US')
  await select(1, 'study')
  await setDate('2028-03-01')
  await submit()
  assert.match(await content(), /2028-01-31/)
  assert.match(await content(), /I-94/)
  assert.ok(await page.$eval('.ve-cards a', el => el.href.startsWith('https://travel.state.gov/')))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visaExpiry.v1')), null)
  await page.click('.ve-cards button')
  await setDate('2028-03-02')
  await submit()
  assert.match(await content(), /Change history \(2\)/)
  await page.click('.ve-cards input')
  await action(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await action(2)
  assert.equal(await page.$eval('.ve-cards input', el => el.checked), true)
  assert.match(await content(), /2028-02-01/)
  assert.equal(new URL(page.url()).search, '')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
    window.print = () => {}
  })
  await action(5)
  assert.match(await page.evaluate(() => window.exported), /2028-03-02/)
  await action(6)
  assert.match(await page.evaluate(() => window.exported), /DTSTART;VALUE=DATE:20280201/)
  await action(4)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.ve-cards', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.ve-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await page.setOfflineMode(true)
  await page.waitForFunction(() => document.querySelector('.visa-expiry').innerText.includes('Offline'))
  await select(0, 'GB')
  await select(1, 'work')
  assert.match(await content(), /Skilled Worker/)
  await select(3, 'conflict')
  await submit()
  assert.match(await content(), /Conflicting records/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  await page.evaluate(() => {
    Date.now = () => Date.parse('2027-04-01')
    window.dispatchEvent(new Event('focus'))
  })
  await page.waitForFunction(() => document.querySelector('.visa-expiry').innerText.includes('Source review overdue'))
  await page.evaluate(() => sessionStorage.setItem('civic.visaExpiry.v1', '{'))
  await action(2)
  assert.match(await content(), /damaged/)
  await action(3)
  assert.match(await content(), /Add a record to start/)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.visaExpiry.v1')), null)
} finally {
  await browser.close()
}
