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
  const panel = '.job-verification'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' > summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'A')
  const content = () => page.$eval('.job-verification', el => el.innerText)
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
    await page.keyboard.press('ArrowDown')
  }
  await page.keyboard.press('Enter')
  assert.match(await content(), /verify the offer reference/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.jobVerification.v1')), null)
  assert.ok(await page.$eval('.job-verification li a', el => el.href.startsWith('https://www.pib.gov.in/')))
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.type), 'checkbox')
  await page.keyboard.press('Space')
  assert.match(await content(), /1 of 7/)
  await page.$eval('.job-verification input[type=date]', el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2028-02-29')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = i => page.click('.jv3921-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  assert.equal(await page.$eval('.jv3921-actions button:nth-of-type(5)', el => el.disabled), true)
  await page.click('.jv3921-consent input')
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /2028-02-29 · \[x\]/)
  await page.evaluate(() => {
    window.print = () => {}
    document.querySelector('.apostille').open = true
  })
  await button(4)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.job-verification fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.jv3921-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' > summary')
  await button(2)
  assert.match(await content(), /1 of 7/)
  assert.equal(await page.$eval('.job-verification input[type=date]', el => el.value), '2028-02-29')
  await page.setOfflineMode(true)
  await page.waitForSelector('.job-verification > p[role=status]')
  const [country, agent, employer, offer, fees] = await page.$$(panel + ' select')
  assert.equal(await page.$eval('.jv3921-consent input', el => el.checked), false)
  await country.select('SG')
  assert.match(await content(), /Ministry of Manpower/)
  assert.match(await content(), /0 of 7/)
  assert.equal(new URL(page.url()).search, '')
  await fees.select('conflict')
  assert.match(await content(), /Payment risk/)
  await country.select('other')
  assert.match(await content(), /Destination guidance unavailable/)
  await country.select('conflict')
  assert.match(await content(), /Conflicting destinations/)
  assert.doesNotMatch(await content(), /Check application status/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await country.select('AE')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /verify the offer reference/)
  await page.evaluate(() => sessionStorage.setItem('civic.jobVerification.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.jobVerification.v1')), null)
  assert.match(await content(), /Choose all options/)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('blocked') }
  })
  for (const [i, value] of ['AE', 'match', 'match', 'match', 'match'].entries()) {
    await [country, agent, employer, offer, fees][i].select(value)
  }
  await button(1)
  assert.match(await content(), /Storage may be blocked/)
  assert.ok(await page.$(panel + ' fieldset'))
} finally {
  await browser.close()
}
