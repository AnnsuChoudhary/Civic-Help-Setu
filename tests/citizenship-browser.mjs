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
  const panel = '.citizenship-guide'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  const content = () => page.$eval('.citizenship-guide', el => el.innerText)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'acquired', 'none', 'clear'].entries()) await selects[i].select(value)
  assert.match(await content(), /Passport Seva/)
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.citizenship.v1')), null)
  assert.ok(await page.$eval('.citizenship-guide li a', el => el.href === 'https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf'))
  await page.click(panel + ' input')
  const button = i => page.click('.cg3939-actions button:nth-of-type(' + i + ')')
  await page.evaluate(() => {
    URL.createObjectURL = file => { window.exported = file.text(); return 'blob:test' }
    HTMLAnchorElement.prototype.click = () => {}
  })
  await button(5)
  assert.match(await page.evaluate(() => window.exported), /1. \[x\]/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.citizenship-guide fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.cg3939-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await button(1)
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await button(2)
  assert.match(await content(), /1 of 7/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.citizenship-guide > p[role=status]')
  const [origin, stage, exception, evidence] = await page.$$(panel + ' select')
  await origin.select('US')
  assert.match(await content(), /15 working days/)
  await stage.select('declare')
  assert.match(await content(), /60 days/)
  await exception.select('minor')
  await evidence.select('conflict')
  assert.match(await content(), /attaining full age/)
  assert.match(await content(), /Conflicting dates/)
  await page.evaluate(() => { Date.now = () => Date.parse('2027-04-01') })
  await evidence.select('clear')
  await exception.select('none')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /60 days/)
  await page.evaluate(() => sessionStorage.setItem('civic.citizenship.v1', '{'))
  await button(2)
  assert.match(await content(), /damaged/)
  await button(3)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('civic.citizenship.v1')), null)
  assert.match(await content(), /Choose all options/)
} finally {
  await browser.close()
}
