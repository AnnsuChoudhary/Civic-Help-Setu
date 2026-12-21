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
  const panel = '.family-support'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.family-support', el => el.innerText)
  assert.match(await content(), /112.*999.*000/s)
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'move', 'order'].entries()) await selects[i].select(value)
  assert.match(await content(), /HCCH table/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.resources.v1')), null)
  assert.ok(await page.$eval('.family-support li a', el => el.href === 'https://nalsa.gov.in/legal-aid/'))
  await page.click(panel + ' input')
  const button = i => page.click('.fs3943-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /1. \[x\]/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.family-support fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.fs3943-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 7/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.family-support > p[role=status]')
  const [origin, issue, evidence] = await page.$$(panel + ' select')
  await origin.select('AU')
  await issue.select('abuse')
  await evidence.select('conflict')
  assert.match(await content(), /1800RESPECT/)
  assert.match(await content(), /Conflicting directions/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('none')
  assert.match(await content(), /Source review overdue/)
  assert.match(await content(), /Triple Zero 000/)
  await page.evaluate(() => sessionStorage.setItem('civic.resources.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.resources.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
