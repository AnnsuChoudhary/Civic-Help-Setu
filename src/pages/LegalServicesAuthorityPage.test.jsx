// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import LegalServicesAuthorityPage from './LegalServicesAuthorityPage';
import { LegalServicesAuthorityStore } from '../services/legalServicesAuthorityService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const REF_DATE = '2026-12-19T12:00:00+05:30';

let root;
let host;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function renderPage(props = {}, openLegacy = true) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const store = props.store || new LegalServicesAuthorityStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(
      <LegalServicesAuthorityPage
        store={store}
        storage={storage}
        referenceDate={REF_DATE}
        {...props}
      />
    );
  });
  if (openLegacy) act(() => host.querySelector('#lsa-tab-eligibility').click());
  return { store, storage };
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('LegalServicesAuthorityPage (#3810)', () => {
  it('opens the sourced legal aid finder by default', () => {
    renderPage({}, false);
    expect(host.querySelector('#lsa-tab-caseGuide').getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#lsa-panel-caseGuide').hidden).toBe(false);
    expect(host.textContent).toContain('Legal aid finder and case follow-up');
  });
  it('renders accessible single h1, guardrails, stale/conflicting/incomplete/unknown indicators, and official links', () => {
    renderPage();

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain(
      'Legal Services Authority Eligibility & Free-Legal-Aid Case Progress Guide'
    );
    expect(host.textContent).toContain('Authoritative Source Guardrail:');
    expect(host.textContent).toContain('Zero-Credential Privacy Guard:');
    expect(host.textContent).toContain('STALE');
    expect(host.textContent).toContain('CONFLICTING');
    expect(host.textContent).toContain('INCOMPLETE');
    expect(host.textContent).toContain('UNAVAILABLE');
  });

  it('supports multilingual switching, plain-language toggle, and low-bandwidth mode', () => {
    renderPage();

    const langSelect = host.querySelector('#lsa-lang-select');
    act(() => setInputValue(langSelect, 'hi'));
    expect(host.querySelector('main').getAttribute('lang')).toBe('hi');
    expect(host.textContent).toContain('विधिक सेवा प्राधिकरण पात्रता');

    const lowBwBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('कम-बैंडविड्थ मोड')
    );
    expect(lowBwBtn).toBeDefined();
    act(() => lowBwBtn.click());
    expect(host.querySelector('main').className).toContain('lsa-page--low-bandwidth');
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports keyboard tablist navigation and shows offline snapshot banner when offline', () => {
    renderPage({ initialOnline: false });

    expect(host.textContent).toContain('Offline Snapshot Active');
    const firstTab = host.querySelector('#lsa-tab-eligibility');
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const dirTab = host.querySelector('#lsa-tab-directory');
    expect(dirTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('DLSA / SLSA / TLSC / NALSA Official Directory');

    act(() => {
      dirTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const guideTab = host.querySelector('#lsa-tab-guidance');
    expect(guideTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Plain-Language Application Steps');
    expect(host.textContent).toContain('Role-Specific Application Checklists');
    expect(host.textContent).toContain('Legal Aid Glossary');
  });

  it('refuses to infer eligibility for stale or unpopulated jurisdictions and shows clear non-inference banners', () => {
    renderPage();

    const stateSelect = host.querySelector('#lsa-check-state');
    const incomeInput = host.querySelector('#lsa-check-income');
    const form = stateSelect.closest('form');

    act(() => {
      setInputValue(stateSelect, 'Karnataka');
      setInputValue(incomeInput, '100000');
    });
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('CANNOT_INFER_STALE_SOURCE');
    expect(host.textContent).toContain('NO INFERENCE MADE');

    // Jurisdiction filter change to unpopulated state shows empty state
    const filterState = host.querySelector('#lsa-filter-state');
    const includeNationalCheckbox = host.querySelectorAll('.lsa-filter-checks input[type="checkbox"]')[0];
    act(() => {
      if (includeNationalCheckbox.checked) includeNationalCheckbox.click();
      setInputValue(filterState, 'Sikkim');
    });
    expect(host.textContent).toContain('No official eligibility rules match the selected jurisdiction');
  });

  it('surfaces PII rejection alert in private milestone logger and keeps observations private by default', () => {
    renderPage();

    // Open timeline tab
    act(() => host.querySelector('#lsa-tab-timeline').click());
    const caseInput = host.querySelector('#lsa-ms-case-title');
    const notesInput = host.querySelector('#lsa-ms-notes');
    const msForm = caseInput.closest('form');

    act(() => {
      setInputValue(caseInput, 'Wage Dispute');
      setInputValue(notesInput, 'My Aadhaar is 1234 5678 9012');
    });
    act(() => {
      msForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Rejected credentials or sensitive personal identifiers');

    // Valid milestone logs cleanly
    act(() => setInputValue(notesInput, 'Submitted application at Front Office'));
    act(() => {
      msForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('PRIVATE');
    expect(host.textContent).toContain('Wage Dispute');

    // Open observations tab and save a private observation
    act(() => host.querySelector('#lsa-tab-observations').click());
    const obsTitle = host.querySelector('#lsa-obs-title');
    const obsNotes = host.querySelector('#lsa-obs-notes');
    const obsForm = obsTitle.closest('form');

    act(() => {
      setInputValue(obsTitle, 'PLV desk open');
      setInputValue(obsNotes, 'Front Office counter open on ground floor.');
    });
    act(() => {
      obsForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Observation saved as PRIVATE');
  });

  it('supports human review queue duplicate detection, resolution, and audit history', () => {
    renderPage();

    act(() => host.querySelector('#lsa-tab-review').click());
    const targetInput = host.querySelector('#lsa-rq-target');
    const typeSelect = host.querySelector('#lsa-rq-type');
    const summaryInput = host.querySelector('#lsa-rq-summary');
    const rqForm = summaryInput.closest('form');

    // Submit a duplicate report matching existing pending KSLSA outdated report
    act(() => {
      setInputValue(targetInput, 'rule-ka-slsa-income-stale');
      setInputValue(typeSelect, 'DUPLICATE_REPORT');
      setInputValue(summaryInput, 'Duplicate outdated alert for Karnataka SLSA.');
    });
    act(() => {
      rqForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Duplicate pending report detected and merged');
    expect(host.textContent).toContain('Immutable Audit History');
  });
});
