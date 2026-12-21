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
  const panel = '.poa-guide'
  await page.waitForSelector(panel, { timeout: 15000 })
  await page.focus(panel + ' summary')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  const selects = await page.$$(panel + ' select')
  for (const [i, value] of ['nri', 'GB', 'KL', 'property', 'checked'].entries()) await selects[i].select(value)
  const content = () => page.$eval('.poa-guide', el => el.innerText)
  assert.match(await content(), /Article 44/)
  const links = await page.$$eval(".poa-guide li a", nodes => nodes.map(node => node.href))
  assert.equal(links.length, 7)
  assert.ok(links.every(link => link.startsWith("https://")))
  assert.ok(links.includes("https://www.gov.uk/get-document-legalised"))
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= 360))
  await page.click(panel + ' input')
  const exportText = await page.$eval('.poa3942-actions a', el => decodeURIComponent(el.href))
  assert.match(exportText, /1. \[x\]/)
  assert.match(exportText, /https:\/\/www.gov.uk\/get-document-legalised/)
  await page.emulateMediaType('print')
  assert.ok(await page.$eval('.poa-guide fieldset', el => el.offsetHeight > 0))
  assert.equal(await page.$eval('.poa3942-actions', el => el.offsetHeight), 0)
  await page.emulateMediaType('screen')
  await page.click('.poa3942-actions button')
  await page.reload()
  await page.waitForSelector(panel)
  await page.click(panel + ' summary')
  await page.click('.poa3942-actions button:nth-of-type(2)')
  assert.match(await content(), /1 of 12/)
  await page.setOfflineMode(true)
  await page.waitForSelector('.poa-guide > p[role=status]')
  const [, origin, state] = await page.$$(panel + ' select')
  await origin.select('AE')
  const checklist = () => page.$eval('.poa-guide fieldset', el => el.innerText)
  assert.match(await checklist(), /Dubai · Check/)
  assert.match(await content(), /0 of 10/)
  await page.evaluate(() => localStorage.setItem('civic.poa.v1', '{'))
  await page.click('.poa3942-actions button:nth-of-type(2)')
  assert.match(await content(), /damaged/)
  await state.select('MH')
  assert.match(await content(), /three months/)
  assert.doesNotMatch(await content(), /Article 44/)
  await page.evaluate(() => {
    Date.now = () => Date.parse('2027-04-01')
  })
  await state.select('KL')
  assert.match(await content(), /Source review overdue/)
  assert.doesNotMatch(await checklist(), /Dubai · Check/)
  assert.match(await content(), /Dubai · Attestation/)
} finally {
  await browser.close()
}
