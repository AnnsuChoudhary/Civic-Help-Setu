import assert from 'node:assert/strict'
import { createServer } from 'vite'
import puppeteer from 'puppeteer-core'
import { graph, sample } from '../src/components/admin/schemeRules/graph.js'

// Isolated component harness. No production session or Firestore credentials.
const server = await createServer({ plugins: [{
  name: 'review-harness',
  resolveId(id) { if (id === '/panel-entry.js') return id },
  load(id) {
    if (id === '/panel-entry.js') return `
      import { createElement } from 'react'
      import { createRoot } from 'react-dom/client'
      import Panel from '/src/components/admin/schemeRules/RuleConsole.jsx'
      createRoot(document.getElementById('root')).render(createElement(Panel,{getToken:async ()=>'fixture'}))
    `
  },
}], server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
let browser
try {
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 360, height: 780 })
  const group = graph(sample, Date.parse('2026-12-23'))[0]
  await page.setRequestInterception(true)
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (path === '/') return req.respond({ contentType: 'text/html', body: `
      <div id="root"></div><script type="module">
      import RefreshRuntime from '/@react-refresh'
      RefreshRuntime.injectIntoGlobalHook(window)
      window.$RefreshReg$ = () => {}
      window.$RefreshSig$ = () => type => type
      window.__vite_plugin_react_preamble_installed__ = true
      await import('/panel-entry.js')
      </script>` })
    if (path === '/api/scheme-rule-review') return req.respond({ contentType: 'application/json',
      body: JSON.stringify({ revision: 0, groups: [{ ...group, key: 'fixture', records: group.history, history: [] }] }) })
    return req.continue()
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('.scheme-review fieldset:not([disabled])', { timeout: 12000 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 360))
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.type), 'checkbox')
  await page.keyboard.press('Space')
  assert.ok(await page.evaluate(() => document.activeElement.checked))
  await page.select('.scheme-review select', 'hi')
  await page.waitForSelector('.scheme-review[lang=hi]')
  await page.setOfflineMode(true)
  await page.waitForSelector('.scheme-review fieldset[disabled]')
  assert.ok(await page.evaluate(() => document.querySelector('[role=status]').textContent.includes('ऑफ़लाइन')))
} finally {
  await browser?.close()
  await server.close()
}
