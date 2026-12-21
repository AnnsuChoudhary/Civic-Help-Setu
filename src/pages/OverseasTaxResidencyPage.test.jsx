// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import OverseasTaxResidencyPage from './OverseasTaxResidencyPage';
import { OverseasTaxReviewStore } from '../services/overseasTaxResidencyService';
import { ROUTE_PATTERNS } from '../utils/diagnostics';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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

function renderPage(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const reviewStore = props.reviewStore || new OverseasTaxReviewStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(
      <OverseasTaxResidencyPage reviewStore={reviewStore} storage={storage} {...props} />
    );
  });
  return { reviewStore, storage };
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor.set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.restoreAllMocks();
});

describe('OverseasTaxResidencyPage E2E, Accessibility, Mobile, Offline & Error States (#3948)', () => {
  it('registers routes in App.jsx and ROUTE_PATTERNS, enforces 4-layer separation, and collects zero credentials', () => {
    expect(ROUTE_PATTERNS).toContain('/overseas-tax-residency');
    expect(ROUTE_PATTERNS).toContain('/dtaa-navigator');
    expect(ROUTE_PATTERNS).toContain('/services/overseas-tax-residency');

    const appSource = readFileSync(resolve(globalThis.process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('/overseas-tax-residency');
    expect(appSource).toContain('/dtaa-navigator');
    expect(appSource).toContain('/services/overseas-tax-residency');

    renderPage({ initialPairId: 'IN-US', initialStateCode: 'MH' });
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelectorAll('input[type="password"]').length).toBe(0);
    expect(host.querySelectorAll('input[type="file"]').length).toBe(0);

    expect(host.textContent).toContain('does NOT determine your legal tax residency status');
    expect(host.textContent).toContain('Zero-Credential & Data-Minimisation Policy');

    expect(host.querySelector('[data-testid="layer-INDIAN_CENTRAL_RULES"]').textContent).toContain(
      'Section 6'
    );
    expect(host.querySelector('[data-testid="layer-INDIAN_STATE_PROCEDURES"]').textContent).toContain(
      'Maharashtra'
    );
    expect(host.querySelector('[data-testid="layer-DESTINATION_COUNTRY_LAW"]').textContent).toContain(
      'Substantial Presence Test'
    );
    expect(host.querySelector('[data-testid="layer-PRIVATE_PROVIDER_POLICIES"]').textContent).toContain(
      'Non-Statutory Policy'
    );
    expect(host.querySelector('[data-testid="pathway-distinction"]').textContent).toContain(
      'Authentication Pathway'
    );
  });

  it('handles country-pair switching, unsupported jurisdiction, stale DE, conflicting CA, empty, offline, and error states', () => {
    renderPage({ initialPairId: 'IN-CA' });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'CONFLICTING_SOURCES'
    );
    expect(host.querySelector('[data-testid="conflict-panel"]').textContent).toContain(
      'NR73'
    );

    act(() => {
      setControlValue(host.querySelector('#otr-pair-select'), 'IN-DE');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'STALE_CONTENT'
    );
    expect(
      host.querySelector('[data-testid="actionable-rule-dest-de-stale-fixture"]').textContent
    ).toContain('Guidance Suppressed');

    act(() => {
      setControlValue(host.querySelector('#otr-pair-select'), 'IN-XX');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'UNSUPPORTED_COUNTRY'
    );
    expect(host.querySelector('[data-testid="empty-DESTINATION_COUNTRY_LAW"]').textContent).toContain(
      'Zero destination rules are fabricated'
    );

    act(() => {
      setControlValue(host.querySelector('#otr-pair-select'), 'IN-GB');
      setControlValue(host.querySelector('#otr-search-input'), 'unmatched-term-999');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain('EMPTY');

    // Invalid day input validation
    act(() => {
      setControlValue(host.querySelector('#otr-india-days'), '450');
    });
    expect(host.querySelector('[data-testid="day-validation-alert"]').textContent).toContain(
      '0 and 366'
    );

    // Offline state
    act(() => root.unmount());
    host.remove();
    renderPage({ initialOnline: false, initialPairId: 'IN-AE' });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'OFFLINE_CACHED'
    );
    expect(host.querySelector('[data-testid="network-status-pill"]').textContent).toContain(
      'Offline'
    );

    // Error state & recovery
    act(() => root.unmount());
    host.remove();
    renderPage({ initialError: 'Simulated tax navigator failure.' });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain('ERROR');
    expect(host.querySelector('[data-testid="banner-ERROR"]').textContent).toContain(
      'Simulated tax navigator failure.'
    );
  });

  it('supports keyboard tab navigation, checklists, timeline export, print, low-bandwidth, and responsive/print CSS', () => {
    const cssSource = readFileSync(
      resolve(globalThis.process.cwd(), 'src/pages/OverseasTaxResidencyPage.css'),
      'utf8'
    );
    expect(cssSource).toContain('@media (max-width: 640px)');
    expect(cssSource).toContain('@media print');
    expect(cssSource).toContain('min-height: 44px');
    expect(cssSource).toContain(':focus-visible');

    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    if (!URL.createObjectURL) URL.createObjectURL = () => 'blob:mock';
    if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-timeline');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    renderPage({ initialLowBandwidth: true });
    expect(host.querySelector('.otr-low-bw')).not.toBeNull();

    const printBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Print Checklist')
    );
    act(() => {
      printBtn.click();
    });
    expect(printSpy).toHaveBeenCalledTimes(1);

    const explorerTab = host.querySelector('#otr-tab-explorer');
    act(() => {
      explorerTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#otr-panel-checklists')).not.toBeNull();
    expect(host.querySelector('#otr-panel-checklists').textContent).toContain('Form 67');

    act(() => {
      host
        .querySelector('#otr-tab-checklists')
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#otr-panel-timeline')).not.toBeNull();

    act(() => {
      setControlValue(host.querySelector('#otr-milestone-title'), 'Prepare Form 10F declaration');
      host
        .querySelector('#otr-panel-timeline form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('#otr-panel-timeline').textContent).toContain(
      'Prepare Form 10F declaration'
    );

    const downloadJsonBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Download Timeline (JSON)')
    );
    act(() => {
      downloadJsonBtn.click();
    });
    expect(host.textContent).toContain('Exported JSON preparation timeline');

    act(() => {
      host
        .querySelector('#otr-tab-timeline')
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#otr-panel-glossary').textContent).toContain('RNOR');

    act(() => {
      host
        .querySelector('#otr-tab-glossary')
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#otr-panel-sources').textContent).toContain('Version History');
  });

  it('enforces consent-gated persistence, PII blocking, revocable sharing, and full purge in the UI', () => {
    const { storage } = renderPage();
    act(() => {
      host.querySelector('#otr-tab-privacy').click();
    });

    const saveBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save Progress Locally')
    );
    act(() => {
      saveBtn.click();
    });
    expect(host.querySelector('[data-testid="validation-alert"]').textContent).toContain(
      'consent is required'
    );

    const consentBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Enable Opt-In Save Consent')
    );
    act(() => {
      consentBtn.click();
    });

    act(() => {
      setControlValue(host.querySelector('#otr-prep-notes'), 'My PAN is ABCDE1234F');
      saveBtn.click();
    });
    expect(host.querySelector('[data-testid="validation-alert"]').textContent).toContain('PAN');

    act(() => {
      setControlValue(host.querySelector('#otr-prep-notes'), 'Ask CA about Rule 128 timing.');
      saveBtn.click();
    });
    expect(host.textContent).toContain('Minimised checklist and timeline progress saved locally.');

    const urlPreview = host.querySelector('[data-testid="sanitized-url-preview"]').textContent;
    expect(urlPreview).not.toContain('Ask CA about Rule 128 timing.');

    // Remount with the same storage to verify Save/Resume persistence across sessions
    act(() => root.unmount());
    host.remove();
    renderPage({ storage });
    act(() => {
      host.querySelector('#otr-tab-privacy').click();
    });
    expect(host.querySelector('#otr-prep-notes').value).toBe('Ask CA about Rule 128 timing.');

    const purgeBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Revoke Consent & Purge Data')
    );
    act(() => {
      purgeBtn.click();
    });
    expect(storage.getItem('chs_overseas_tax_residency_v1')).toBeNull();
  });
});
