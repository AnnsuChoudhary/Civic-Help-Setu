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
  const panel = '.apostille'
  await page.waitForSelector(panel, { timeout: 6000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'birth', 'state', 'yes'].entries()) await selects[i].select(value)
  const content = () => page.$eval('.apostille', el => el.innerText)
  assert.match(await content(), /paper apostille/)
  const links = await page.$$eval(".apostille li a", nodes => nodes.map(node => node.href))
  assert.equal(links.length, 5)
  assert.ok(links.every(link => link.startsWith("https://")))
  assert.ok(links.includes("https://www.gov.uk/get-document-legalised"))
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  await page.click(panel + ' input')
  const exportText = await page.$eval('.ap-actions a', el => decodeURIComponent(el.href))
  assert.match(exportText, /1. \[x\]/)
  assert.match(exportText, /https:\/\/www.gov.uk\/get-document-legalised/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.apostille fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.ap-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await page.click('.ap-actions button')
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await page.click('.ap-actions button:nth-of-type(2)')
  assert.match(await content(), /1 of 6/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.apostille > p[role=status]')
  const [origin] = await page.$$(panel + ' select')
  await origin.select('DE')
  assert.match(await content(), /consular legalisation/)
  assert.match(await content(), /0 of 6/)
  await page.evaluate(() => localStorage.setItem('civic.apostille.v1', '{'))
  await page.click('.ap-actions button:nth-of-type(2)')
  assert.match(await content(), /damaged/)
} finally {
  await browser.close()
}
