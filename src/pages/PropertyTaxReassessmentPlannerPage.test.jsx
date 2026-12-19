// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import PropertyTaxReassessmentPlannerPage from './PropertyTaxReassessmentPlannerPage.jsx';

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

function mountPage(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <PropertyTaxReassessmentPlannerPage todayIso="2026-12-19" {...props} />
      </MemoryRouter>
    );
  });
}

function setFieldValue(el, value) {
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

describe('PropertyTaxReassessmentPlannerPage (#3828)', () => {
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

  it('registers its routes in ROUTE_PATTERNS and renders accessible landmarks, data separation, and glossary', () => {
    expect(ROUTE_PATTERNS).toContain('/property-tax-reassessment-planner');
    expect(ROUTE_PATTERNS).toContain('/services/property-tax-reassessment-planner');

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PropertyTaxReassessmentPlannerPage todayIso="2026-12-19" storage={storage} />
      </MemoryRouter>
    );
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Data Separation Notice');
    expect(html).toContain('No legal conclusion, entitlement, fee, or statutory deadline is invented');
  });

  it('supports multilingual switching, low-bandwidth toggle, keyboard step navigation, and failed lookup handling', () => {
    mountPage({ storage });

    // Switch language to Hindi
    const langSelect = host.querySelector('#ptax-lang-select');
    setFieldValue(langSelect, 'hi');
    expect(host.textContent).toContain('नगर निगम संपत्ति कर मूल्यांकन आपत्ति');

    // Toggle low-bandwidth mode
    clickButton('लो-बैंडविड्थ');
    expect(host.querySelector('.ptax-planner--low-bw')).toBeTruthy();

    // Open contextual glossary
    clickButton('सरल शब्दावली');
    expect(host.querySelector('#ptax-glossary-drawer')).toBeTruthy();

    // Simulate failed jurisdiction lookup without inventing defaults
    const authSelect = host.querySelector('#ptax-authority');
    setFieldValue(authSelect, 'IN-XX-UNKNOWN');
    expect(host.textContent).toContain('JURISDICTION_NOT_FOUND');

    // Keyboard ArrowRight on step 1 moves to step 2
    const step1Tab = host.querySelector('#step-1-tab');
    act(() => {
      step1Tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#step-2-panel')).toBeTruthy();
  });

  it('runs worksheet, blocks credentials in private notes, manages human review, and prints separated summary', () => {
    const onPrint = vi.fn();
    mountPage({ storage, onPrint });

    // Load BBMP amended notice fixture (includes missing amended service date)
    clickButton('BBMP Amended Notice');

    // Navigate to Step 3 Worksheet
    clickButton('3. Worksheet');
    expect(host.textContent).toContain('Rule-Based Worksheet Breakdown');
    expect(host.textContent).toContain('UAV Gross Value');

    // Navigate to Step 4 Checklist & Human Review
    clickButton('4. Checklist & Review');
    setFieldValue(host.querySelector('#ptax-note-title'), 'Portal credentials');
    setFieldValue(host.querySelector('#ptax-note-body'), 'My password is 12345');
    clickButton('Add Private Evidence Note');
    expect(host.textContent).toContain('Blocked: Private evidence notes must not include passwords');

    setFieldValue(host.querySelector('#ptax-note-title'), 'Plinth measurement sketch');
    setFieldValue(host.querySelector('#ptax-note-body'), 'Verified 1184 sq.ft on site');
    clickButton('Add Private Evidence Note');
    expect(host.textContent).toContain('Plinth measurement sketch');

    // Navigate to Step 5 Tracker & Print Summary
    clickButton('5. Tracker & Print');
    expect(host.textContent).toContain('BBMP/2026/SN-109-AMEND');
    clickButton('Save Progress Locally');
    expect(host.textContent).toContain('Saved locally in this browser');

    clickButton('Print / Preview Case Summary');
    expect(onPrint).toHaveBeenCalledTimes(1);
    const summaryText = onPrint.mock.calls[0][0];
    expect(summaryText).toContain('OFFICIAL VERIFIED SOURCES & RULES');
    expect(summaryText).toContain('USER-SUBMITTED WORKSHEET OBSERVATIONS');
    expect(summaryText).toContain('Plinth measurement sketch');
  });
});
