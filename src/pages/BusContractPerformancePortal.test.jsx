// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import BusContractPerformancePortal from './BusContractPerformancePortal.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import { LanguageProvider } from '../context/LanguageContext.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

let root;
let host;

function mountPortal(props = {}, withLanguageProvider = false) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const content = (
    <MemoryRouter>
      <BusContractPerformancePortal todayIso="2026-12-19" {...props} />
    </MemoryRouter>
  );
  act(() => {
    root.render(withLanguageProvider ? <LanguageProvider>{content}</LanguageProvider> : content);
  });
}

function setField(el, value) {
  act(() => {
    const proto =
      el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : el.tagName === 'TEXTAREA'
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

function clickButton(label) {
  const btn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes(label));
  expect(btn, `Expected button containing "${label}"`).toBeTruthy();
  act(() => {
    btn.click();
  });
  return btn;
}

describe('BusContractPerformancePortal (#3825)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('registers all portal routes in ROUTE_PATTERNS and renders accessible landmarks', () => {
    expect(ROUTE_PATTERNS).toContain('/bus-contract-performance');
    expect(ROUTE_PATTERNS).toContain('/services/bus-contract-performance');
    expect(ROUTE_PATTERNS).toContain('/bus-missed-trip-evidence');

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <BusContractPerformancePortal todayIso="2026-12-19" storage={storage} />
      </MemoryRouter>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('for="bcp-state-select"');
    expect(html).toContain('Supersession &amp; Amendment History');
  });

  it('shows jurisdiction differences, stale/conflict/incomplete uncertainty, and failed-lookup recovery', () => {
    mountPortal({ storage });

    // Switch to incomplete record and verify non-inference
    clickButton('CITY-UNVERIFIED');
    expect(host.textContent).toContain('Incomplete / Unverified Record');

    clickButton('Continue to Rules & Checklist');
    expect(host.textContent).toContain('No headway, fee, deadline, or entitlement has been inferred');

    // Return to Step 1 and simulate failed lookup
    clickButton('1. Jurisdiction & Official Source');
    clickButton('Simulate Lookup Failure');
    expect(host.textContent).toContain('Lookup Failed (LOOKUP_FAILED)');
    clickButton('Retry Lookup');
    expect(host.textContent).toContain('DTC-534');
  });

  it('detects duplicates, blocks PII in private notes, and prints anonymised case summary', () => {
    const onPrint = vi.fn();
    mountPortal({ storage, onPrint });

    clickButton('Allow Local Save');
    expect(host.textContent).toContain('Enabled on this device');

    // Test PII guard on private notes
    clickButton('2. Rules, Checklist & Notes');
    const notesBox = host.querySelector('#bcp-private-notes');
    setField(notesBox, 'Call 9876543210');
    expect(host.textContent).toContain('Remove phone number');

    // Test duplicate observation warning + corroboration
    clickButton('3. Log Missed Trip');
    setField(host.querySelector('#bcp-obs-stop'), 'AIIMS Gate 1 Stop (Southbound)');
    setField(host.querySelector('#bcp-obs-date'), '2026-12-16');
    setField(host.querySelector('#bcp-obs-time'), '08:45');
    clickButton('Log Observation');
    expect(host.textContent).toContain('Duplicate Protection Triggered');

    clickButton('Corroborate Existing Observation (+1)');
    expect(host.textContent).toContain('Corroborated existing observation cluster (+1)');

    // Step 4 printable case summary
    clickButton('View Anonymised Gap Summary');
    clickButton('Print Case Summary');
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(onPrint.mock.calls[0][0]).toContain('PUBLIC BUS SERVICE CONTRACT PERFORMANCE');
  });

  it('supports contextual glossary, plain-language/low-bandwidth toggles, human review, and multilingual context', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    mountPortal({ storage }, true);

    expect(host.textContent).toContain('सार्वजनिक परिवहन जवाबदेही');
    clickButton('Plain Language Mode');
    expect(host.textContent).toContain('बस समय-सारिणी जांचें');
    clickButton('Low-Bandwidth Mode');
    expect(host.querySelector('.bcp-low-bandwidth')).toBeTruthy();

    // Open glossary and close with Escape
    clickButton('संदर्भ शब्दावली');
    expect(host.querySelector('[role="dialog"]')).toBeTruthy();
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(host.querySelector('[role="dialog"]')).toBeNull();

    // Step 5 Human review queue approval (localized step label in Hindi)
    clickButton('5. मानवीय समीक्षा एवं ऑडिट');
    clickButton('Switch to Human Reviewer Role');
    const noteInput = host.querySelector('#dec-note-rev-seed-conflict-best');
    setField(noteInput, 'Reconciled against official BEST circular.');
    clickButton('Approve & Record Supersession');
    expect(host.textContent).toContain('Recorded human review decision');
    expect(host.textContent).toContain('HUMAN_REVIEW_RESOLVE_CONFLICT');
    localStorage.removeItem('civicbridge_lang');
  });
});
