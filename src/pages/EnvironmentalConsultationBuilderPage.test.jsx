// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import EnvironmentalConsultationBuilderPage from './EnvironmentalConsultationBuilderPage.jsx';
import { resetConsultationStorageForTesting } from '../services/environmentalConsultationStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderPage() {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<EnvironmentalConsultationBuilderPage />);
  });
}

function setValue(selector, value) {
  const el = host.querySelector(selector);
  expect(el).not.toBeNull();
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  act(() => {
    if (descriptor?.set) descriptor.set.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function clickTab(tabId) {
  const tab = host.querySelector(`#${tabId}`);
  expect(tab).not.toBeNull();
  act(() => {
    tab.click();
  });
}

describe('EnvironmentalConsultationBuilderPage (#3812)', () => {
  beforeEach(() => {
    resetConsultationStorageForTesting();
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
    }
    if (host && host.parentNode) {
      host.parentNode.removeChild(host);
    }
    root = null;
    host = null;
  });

  it('renders accessible landmarks, official provenance, and explicit non-inference banner', () => {
    renderPage();

    expect(host.querySelector('main')).not.toBeNull();
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(host.textContent).toContain('Environmental Public Consultation Impact Comment Builder');
    expect(host.textContent).toContain('Never infers legal outcomes, clearance eligibility, compensation amounts');
    expect(host.textContent).toContain('Official Verified Source');
  });

  it('supports keyboard navigation across tabs and toggles multilingual + low-bandwidth modes', () => {
    renderPage();

    const firstTab = host.querySelector('#tab-overview');
    act(() => {
      firstTab.focus();
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#tab-builder').getAttribute('aria-selected')).toBe('true');

    act(() => {
      host.querySelector('#tab-builder').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(host.querySelector('#tab-review').getAttribute('aria-selected')).toBe('true');

    setValue('#ecb-language-select', 'hi');
    expect(host.textContent).toContain('पर्यावरण जन सुनवाई प्रभाव टिप्पणी निर्माता');

    const lowBwToggle = host.querySelector('#ecb-low-bandwidth-toggle');
    act(() => {
      lowBwToggle.click();
    });
    expect(host.querySelector('main').className).toContain('ecb-low-bandwidth');
  });

  it('shows stale/conflict alerts for MH-SEIAA-MPCB and unavailable alerts for UK-UNVERIFIED-DRAFT', () => {
    renderPage();

    setValue('#ecb-jurisdiction-select', 'MH-SEIAA-MPCB');
    expect(host.textContent).toContain('Conflicting Official Notice Details');
    expect(host.textContent).toContain('Stale or Outdated Source Warning');

    setValue('#ecb-jurisdiction-select', 'UK-UNVERIFIED-DRAFT');
    expect(host.textContent).toContain('Unavailable / Unverified Information');
    expect(host.textContent).toContain('Incomplete citation');
  });

  it('builds citation-linked comments, records private observations & milestones, exports chronology, and handles human review', () => {
    renderPage();

    // 1. Save a private observation
    clickTab('tab-observations');
    setValue('#ecb-obs-title', 'Dry borewells near ash dyke');
    setValue('#ecb-obs-summary', 'Three community handpumps dried earlier than usual this winter.');
    act(() => {
      host.querySelector('#panel-observations form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Observation saved privately on this device only');
    expect(host.textContent).toContain('Dry borewells near ash dyke');

    // 2. Build an evidence-linked comment
    clickTab('tab-builder');
    setValue('#ecb-comment-title', 'Clarify groundwater recharge monitoring');
    setValue('#ecb-comment-body', 'Draft EIA page 118 buffer claim omits winter handpump readings.');
    act(() => {
      host.querySelector('#panel-builder form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Clarify groundwater recharge monitoring');

    // 3. Add a private milestone and generate downloadable chronology
    clickTab('tab-chronology');
    setValue('#ecb-ms-title', 'Collected signed village petition');
    act(() => {
      host.querySelector('#panel-chronology form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    const genBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Generate Chronology Preview')
    );
    act(() => {
      genBtn.click();
    });
    expect(host.textContent).toContain('[PRIVATE MILESTONE] Collected signed village petition');

    // 4. Verify review queue and audit history tab
    clickTab('tab-review');
    expect(host.textContent).toContain('Notice v1 lists comment deadline 2026-12-02');
    expect(host.textContent).toContain('IMPACT_COMMENT_DRAFT_CREATED');
  });
});
