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
  const panel = '.marriage-guide'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['GB', 'local', 'passport', 'checked'].entries()) await selects[i].select(value)
  const content = () => page.$eval('.marriage-guide', el => el.innerText)
  assert.match(await content(), /paper apostille/)
  const links = await page.$$eval(".marriage-guide li a", nodes => nodes.map(node => node.href))
  assert.equal(links.length, 8)
  assert.ok(links.every(link => link.startsWith("https://")))
  assert.ok(links.includes("https://www.gov.uk/get-document-legalised"))
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  await page.click(panel + ' input')
  const exportText = await page.$eval('.mn-actions a', el => decodeURIComponent(el.href))
  assert.match(exportText, /1. \[x\]/)
  assert.match(exportText, /https:\/\/www.gov.uk\/get-document-legalised/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.marriage-guide fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.mn-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await page.click('.mn-actions button')
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await page.click('.mn-actions button:nth-of-type(2)')
  assert.match(await content(), /1 of 7/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.marriage-guide > p[role=status]')
  const [origin] = await page.$$(panel + ' select')
  await origin.select('AU')
  assert.match(await content(), /authorised celebrant/)
  assert.match(await content(), /0 of 7/)
  await page.evaluate(() => localStorage.setItem('civic.marriage.v1', '{'))
  await page.click('.mn-actions button:nth-of-type(2)')
  assert.match(await content(), /damaged/)
  const journey = (await page.$$(panel + ' select'))[1]
  await journey.select('registered')
  assert.match(await content(), /§17/)
  await page.evaluate(() => {
    Date.now = () => Date.parse('2027-04-01')
  })
  await journey.select('use')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await content(), /ask DFAT/)
} finally {
  await browser.close()
}
