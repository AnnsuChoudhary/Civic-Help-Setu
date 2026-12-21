// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import IndianPccOverseasWorkflow from './IndianPccOverseasWorkflow.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const REF_DATE = new Date(Date.UTC(2026, 11, 21))

describe('IndianPccOverseasWorkflow UI (#3947)', () => {
  let container
  let root

  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('renders disclaimers, skip link, empty state, and all 4 separated rule layers', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow referenceDate={REF_DATE} />)
    })

    const text = container.textContent
    expect(text).toContain('Indian Police Clearance Certificate (PCC) for Overseas Use')
    expect(text).toContain('does not file applications')
    expect(text).toContain('never promises PCC issuance')
    expect(text).toContain('No destination selected yet')
    expect(text).toContain('Indian Central Government Rule')
    expect(text).toContain('Indian State Police Procedure')
    expect(text).toContain('Destination-Country Receiving Requirement')
    expect(text).toContain('Private Provider Policy (Non-Law)')
    expect(container.querySelector('.pcc-skip-link')).not.toBeNull()
  })

  it('displays conflicting-source warning for Germany (DE) and stale-source warning', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow initialDestination="DE" referenceDate={REF_DATE} />)
    })

    const text = container.textContent
    expect(text).toContain('Conflicting-source nuance detected')
    expect(text).toContain('Stale-content warning')
    expect(text).toContain('Route: IN → Germany (IN-DE)')
  })

  it('displays unsupported-country banner without fabricating rules for JP', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow initialDestination="JP" referenceDate={REF_DATE} />)
    })

    const text = container.textContent
    expect(text).toContain('Unsupported destination (JP)')
    expect(text).toContain('do not fabricate')
  })

  it('supports keyboard tab navigation and toggles glossary and low-bandwidth mode', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow referenceDate={REF_DATE} />)
    })

    const tabs = container.querySelectorAll('[role="tab"]')
    expect(tabs.length).toBe(6)

    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    })
    expect(tabs[1].getAttribute('aria-selected')).toBe('true')
    expect(container.textContent).toContain('Address History Preparation')

    const buttons = Array.from(container.querySelectorAll('button'))
    const glossaryBtn = buttons.find((b) => b.textContent.trim() === 'Glossary')
    act(() => {
      glossaryBtn.click()
    })
    expect(container.textContent).toContain('Plain-Language Glossary')
    expect(container.textContent).toContain('e-Sanad')

    const lowBwBtn = buttons.find((b) => b.textContent.trim() === 'Low-bandwidth mode')
    act(() => {
      lowBwBtn.click()
    })
    expect(container.querySelector('.pcc-low-bandwidth')).not.toBeNull()
  })

  it('shows offline banner when the browser goes offline', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow referenceDate={REF_DATE} />)
    })

    act(() => {
      window.dispatchEvent(new Event('offline'))
    })
    expect(container.textContent).toContain('Offline mode')
  })

  it('uses rel="noopener noreferrer" and https:// on all rendered official external links', () => {
    act(() => {
      root.render(<IndianPccOverseasWorkflow initialDestination="US" referenceDate={REF_DATE} />)
    })

    const links = Array.from(container.querySelectorAll('a[target="_blank"]'))
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link.getAttribute('href').startsWith('https://')).toBe(true)
      expect(link.getAttribute('rel')).toContain('noopener')
      expect(link.getAttribute('rel')).toContain('noreferrer')
    }
  })
})
