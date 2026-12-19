// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import ProcurementAccessibilityMonitorPage from './ProcurementAccessibilityMonitorPage.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../services/sensitiveStorageGuardService.js';
import { PROCUREMENT_MONITOR_STORAGE_KEY } from '../services/procurementMonitorStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderMonitorPage(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <NetworkProvider>
          <LanguageProvider>
            <ProcurementAccessibilityMonitorPage referenceDate="2026-12-19" {...props} />
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
}

function clickButton(textMatch) {
  const buttons = Array.from(host.querySelectorAll('button'));
  const target = buttons.find((b) => b.textContent.includes(textMatch));
  expect(target, `Button containing "${textMatch}" not found`).toBeTruthy();
  act(() => {
    target.click();
  });
  return target;
}

function setFieldValue(selector, value) {
  const el = host.querySelector(selector);
  expect(el, `Field ${selector} not found`).toBeTruthy();
  const proto =
    el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('ProcurementAccessibilityMonitorPage (#3826)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    localStorage.clear();
  });

  it('registers routes in ROUTE_PATTERNS and storage key in allowlist', () => {
    expect(ROUTE_PATTERNS).toContain('/procurement-monitor');
    expect(ROUTE_PATTERNS).toContain('/tender-accessibility-monitor');
    expect(STORAGE_INVENTORY_ALLOWLIST[PROCUREMENT_MONITOR_STORAGE_KEY]).toBeTruthy();
  });

  it('renders single h1, non-advisory banner, stale/duplicate/conflict flags, and contextual glossary', () => {
    renderMonitorPage();

    const headings = host.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(host.textContent).toContain('Non-Advisory Civic Tool');
    expect(host.textContent).toContain('Stale Verification');
    expect(host.textContent).toContain('Duplicate Record Detected');

    clickButton('Contextual Glossary');
    expect(host.querySelector('#pm-glossary-body')).toBeTruthy();
    expect(host.textContent).toContain('EMD (Earnest Money Deposit)');
    expect(host.textContent).toContain('A temporary deposit requested to show a bidder is serious');
  });

  it('supports multilingual switching, plain language, and low-bandwidth lite mode', () => {
    renderMonitorPage();

    setFieldValue('#pm-lang-select', 'hi');
    expect(host.textContent).toContain('लघु-आपूर्तिकर्ता निविदा मॉनिटर');

    clickButton('सरल भाषा');
    expect(host.textContent).toContain('Supply of solar vaccine fridges');

    clickButton('लो-बैंडविड्थ लाइट मोड');
    expect(host.querySelector('.pm-page--lite')).toBeTruthy();
  });

  it('displays explicit error alert on failed lookup without inventing rules', () => {
    renderMonitorPage();

    setFieldValue('#pm-lookup-input', 'NONEXISTENT/TENDER/000');
    const lookupForm = host.querySelector('.pm-lookup-bar');
    act(() => {
      lookupForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    const alert = host.querySelector('[role="alert"]');
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain('NOT_FOUND');
  });

  it('walks through extracted clauses, amendment diffs, checklist/printable summary, and human review separation', () => {
    const onPrintSummary = vi.fn();
    renderMonitorPage({ onPrintSummary });

    // Step 2: Extracted clauses
    clickButton('2. Extracted Clauses & Accessibility');
    expect(host.querySelector('[aria-current="step"]').textContent).toContain('2.');
    expect(host.textContent).toContain('EMD / Bid Security');
    expect(host.textContent).toContain('Annual Turnover');
    expect(host.textContent).toContain('Prior Experience');
    expect(host.textContent).toContain('Accessibility & Portal Support');

    // Step 3: Amendment Diff & Supersession
    clickButton('3. Amendment Diff & Supersession');
    expect(host.textContent).toContain('Corrigendum 1');
    expect(host.textContent).toContain('Insurance Surety Bond');

    // Step 4: Consent, Checklist, Private Notes & Printable Case Summary
    clickButton('4. Checklist, Private Notes & Print Summary');
    clickButton('Allow Local Saving');
    setFieldValue('#pm-private-notes', 'UDYAM NIC 2710 verified in office folder.');
    clickButton('Save Locally');
    expect(host.textContent).toContain('saved locally in this browser');

    clickButton('Print / Save PDF');
    expect(onPrintSummary).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.pm-print-preview').textContent).toContain('GEM/2026/B/910412');

    // Step 5: Official vs Observations & Human Review Quarantine
    clickButton('5. Observations & Human Review Queue');
    expect(host.textContent).toContain('Official Dated Record');
    expect(host.textContent).toContain('Unverified User Observation');

    setFieldValue('#pm-obs-text', 'My mobile is 9876543210 and otp=123456');
    const obsForm = host.querySelector('.pm-card--observation form');
    act(() => {
      obsForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('quarantined for safety review');
  });

  it('renders loading, empty, offline, and error async states cleanly', () => {
    renderMonitorPage({ statusOverride: 'loading' });
    expect(host.textContent).toContain('Loading procurement notices');
    act(() => root.unmount());
    host.remove();

    renderMonitorPage({ statusOverride: 'error' });
    expect(host.textContent).toContain('PROCUREMENT_LOAD_ERROR');
    act(() => root.unmount());
    host.remove();

    renderMonitorPage({ statusOverride: 'offline' });
    expect(host.textContent).toContain('Offline — official portal unreachable');
    act(() => root.unmount());
    host.remove();

    renderMonitorPage({ initialNotices: [] });
    expect(host.textContent).toContain('No official tender notices loaded');
  });
});
