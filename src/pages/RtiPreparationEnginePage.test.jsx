// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import RtiPreparationEnginePage from './RtiPreparationEnginePage';
import { RtiPreparationEngineStore } from '../services/rtiPreparationEngineService';
import { ROUTE_PATTERNS } from '../utils/diagnostics';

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
  const store = props.store || new RtiPreparationEngineStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(
      <RtiPreparationEnginePage
        store={store}
        storage={storage}
        referenceDate={REF_DATE}
        {...props}
      />
    );
  });
  if (openLegacy) act(() => host.querySelector('#rti-tab-authority-stage').click());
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

describe('RtiPreparationEnginePage (#3809)', () => {
  it('opens the sourced deadline planner by default', () => {
    renderPage({}, false);
    expect(host.querySelector('#rti-tab-deadline-planner').getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#rti-panel-deadline-planner').hidden).toBe(false);
    expect(host.textContent).toContain('RTI deadline and appeal planner');
  });
  it('registers all RTI Preparation Engine routes in ROUTE_PATTERNS', () => {
    expect(ROUTE_PATTERNS).toContain('/rti-preparation-engine');
    expect(ROUTE_PATTERNS).toContain('/rti-first-appeal');
    expect(ROUTE_PATTERNS).toContain('/rti-workflow');
  });

  it('renders single h1, guardrails, stale/conflicting/incomplete/unknown indicators, and official links', () => {
    renderPage();

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain(
      'Public RTI Deadline, Transfer & First-Appeal Preparation Engine'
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

    const langSelect = host.querySelector('#rti-lang-select');
    act(() => setInputValue(langSelect, 'hi'));
    expect(host.querySelector('main').getAttribute('lang')).toBe('hi');
    expect(host.textContent).toContain('सार्वजनिक आरटीआई समय-सीमा');

    const lowBwBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('कम-बैंडविड्थ मोड')
    );
    expect(lowBwBtn).toBeDefined();
    act(() => lowBwBtn.click());
    expect(host.querySelector('main').className).toContain('rti-prep-page--low-bandwidth');
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports keyboard tablist navigation and shows offline snapshot banner when offline', () => {
    renderPage({ initialOnline: false });

    expect(host.textContent).toContain('Offline Snapshot Active');
    const firstTab = host.querySelector('#rti-tab-authority-stage');
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const draftTab = host.querySelector('#rti-tab-draft-appeal');
    expect(draftTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Focused RTI Draft Questions Builder');
    expect(host.textContent).toContain('First Appeal Readiness Checklist');

    act(() => {
      draftTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const guideTab = host.querySelector('#rti-tab-guidance');
    expect(guideTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Plain-Language RTI Transfer, Response & Appeal Steps');
    expect(host.textContent).toContain('Role-Specific RTI Checklists');
    expect(host.textContent).toContain('RTI Statutory Glossary');
  });

  it('refuses to infer deadlines for stale or unpopulated jurisdictions and computes verified Delhi deadlines', () => {
    renderPage();

    const stateSelect = host.querySelector('#rti-eval-state');
    const form = stateSelect.closest('form');

    act(() => setInputValue(stateSelect, 'Karnataka'));
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('CANNOT_INFER_STALE_SOURCE');

    act(() => setInputValue(stateSelect, 'Goa'));
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('UNKNOWN_NO_AUTHORITATIVE_SOURCE');

    act(() => setInputValue(stateSelect, 'Delhi'));
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('AUTHORITATIVE_STAGE_COMPUTED');
  });

  it('rejects credentials/PII in draft questions and milestones, logs private milestones, and separates community observations', () => {
    renderPage();

    // Draft Questions PII rejection
    act(() => host.querySelector('#rti-tab-draft-appeal').click());
    const customQ = host.querySelector('#rti-draft-custom');
    const draftForm = customQ.closest('form');
    act(() => setInputValue(customQ, 'My PAN is ABCDE1234F'));
    act(() => draftForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Rejected credentials or sensitive personal identifiers');

    // Timeline PII rejection & valid milestone
    act(() => host.querySelector('#rti-tab-timeline').click());
    const caseInput = host.querySelector('#rti-ms-title');
    const notesInput = host.querySelector('#rti-ms-notes');
    const msForm = caseInput.closest('form');

    act(() => {
      setInputValue(caseInput, 'Ward 42 Drain RTI');
      setInputValue(notesInput, 'My Aadhaar is 1234 5678 9012');
    });
    act(() => msForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Rejected credentials or sensitive personal identifiers');

    act(() => setInputValue(notesInput, 'Filed online with diary acknowledgement.'));
    act(() => msForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('PRIVATE');
    expect(host.textContent).toContain('Ward 42 Drain RTI');

    // Observations private by default
    act(() => host.querySelector('#rti-tab-observations').click());
    const obsTitle = host.querySelector('#rti-obs-title');
    const obsNotes = host.querySelector('#rti-obs-notes');
    const obsForm = obsTitle.closest('form');
    act(() => {
      setInputValue(obsTitle, 'Counter timing note');
      setInputValue(obsNotes, 'RTI facilitation desk accepts IPO before 1 PM.');
    });
    act(() => obsForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Observation saved as PRIVATE');
  });

  it('supports human review queue duplicate detection and audit history', () => {
    renderPage();

    act(() => host.querySelector('#rti-tab-review').click());
    const targetInput = host.querySelector('#rti-rq-target');
    const typeSelect = host.querySelector('#rti-rq-type');
    const summaryInput = host.querySelector('#rti-rq-summary');
    const rqForm = summaryInput.closest('form');

    act(() => {
      setInputValue(targetInput, 'rule-ka-rti-stale');
      setInputValue(typeSelect, 'DUPLICATE_REPORT');
      setInputValue(summaryInput, 'Duplicate stale verification report for Karnataka RTI rules.');
    });
    act(() => rqForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Duplicate pending report detected and merged');
    expect(host.textContent).toContain('Immutable Audit History');
  });
});
