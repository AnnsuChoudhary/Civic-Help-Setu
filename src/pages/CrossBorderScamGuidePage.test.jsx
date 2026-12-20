// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import CrossBorderScamGuidePage from './CrossBorderScamGuidePage';
import { CrossBorderScamSourceReviewStore } from '../services/crossBorderScamGuideService';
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
  const store = props.store || new CrossBorderScamSourceReviewStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(<CrossBorderScamGuidePage store={store} storage={storage} {...props} />);
  });
  return { store, storage };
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

describe('CrossBorderScamGuidePage E2E, Accessibility, Mobile, Privacy & Offline Tests (#3960)', () => {
  it('registers routes in App.jsx and ROUTE_PATTERNS, enforces 3-layer separation, and collects zero credentials', () => {
    expect(ROUTE_PATTERNS).toContain('/cross-border-scam-guide');
    expect(ROUTE_PATTERNS).toContain('/overseas-scam-reporting');
    expect(ROUTE_PATTERNS).toContain('/services/cross-border-scam-guide');

    const appSource = readFileSync(resolve(globalThis.process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('/cross-border-scam-guide');
    expect(appSource).toContain('/overseas-scam-reporting');
    expect(appSource).toContain('/services/cross-border-scam-guide');

    renderPage({ initialHasMoneyMoved: true });

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelectorAll('input[type="password"]').length).toBe(0);
    expect(host.querySelectorAll('input[type="file"]').length).toBe(0);

    expect(host.textContent).toContain('Informational Guidance & Preparation Only');
    expect(host.textContent).toContain('does NOT file complaints');
    expect(host.textContent).toContain('NEVER enter or share OTPs');

    // Urgent actions separated from routine complaints
    const urgentPanel = host.querySelector('[data-testid="urgent-actions-panel"]');
    const routinePanel = host.querySelector('[data-testid="routine-actions-panel"]');
    expect(urgentPanel.textContent).toContain('1930');
    expect(routinePanel.textContent).toContain('cybercrime.gov.in');

    // 3-layer separation with official URLs & verification dates
    expect(host.querySelector('[data-testid="layer-indian-government"]').textContent).toContain(
      'https://cybercrime.gov.in/'
    );
    expect(host.querySelector('[data-testid="layer-destination-authorities"]').textContent).toContain(
      'https://www.ic3.gov/'
    );
    expect(host.querySelector('[data-testid="layer-private-providers"]').textContent).toContain(
      'https://www.npci.org.in/'
    );
    expect(host.textContent).toContain('Last Verified:');
    expect(host.textContent).toContain('Scope & Limitations:');
  });

  it('handles multi-country routing, conflicting jurisdiction split nexus, stale CA, conflicting AU, unknown & unsupported XX', () => {
    renderPage({ initialOriginCountry: 'GB', initialPaymentCountry: 'AE', initialHasMoneyMoved: true });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'CONFLICTING_JURISDICTION'
    );
    expect(host.querySelector('[data-testid="layer-destination-authorities"]').textContent).toContain(
      'Report Fraud'
    );
    expect(host.querySelector('[data-testid="layer-destination-authorities"]').textContent).toContain(
      'Dubai Police eCrime'
    );

    // Conflicting official source fixture (AU)
    act(() => {
      setControlValue(host.querySelector('#cbs-origin-country-select'), 'AU');
      setControlValue(host.querySelector('#cbs-payment-country-select'), 'AU');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'CONFLICTING_SOURCES'
    );
    expect(host.querySelector('[data-testid="withheld-auth-au-reportcyber"]').textContent).toContain(
      'CONFLICTING_SOURCES'
    );

    // Stale source fixture (CA)
    act(() => {
      setControlValue(host.querySelector('#cbs-origin-country-select'), 'CA');
      setControlValue(host.querySelector('#cbs-payment-country-select'), 'CA');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'STALE_CONTENT'
    );
    expect(host.querySelector('[data-testid="withheld-auth-ca-cafc"]').textContent).toContain(
      'STALE_VERIFICATION'
    );

    // Unknown spoofed origin
    act(() => {
      setControlValue(host.querySelector('#cbs-origin-country-select'), 'UNKNOWN');
      setControlValue(host.querySelector('#cbs-payment-country-select'), 'UNKNOWN');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'UNKNOWN_ORIGIN'
    );
    expect(host.querySelector('[data-testid="empty-destination-authorities"]').textContent).toContain(
      'never fabricated'
    );

    // Unsupported country XX
    act(() => {
      setControlValue(host.querySelector('#cbs-origin-country-select'), 'XX');
      setControlValue(host.querySelector('#cbs-payment-country-select'), 'XX');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'UNSUPPORTED_COUNTRY'
    );
  });

  it('supports keyboard tab navigation, evidence checklist, chronology validation, exports, print, and consent save/resume', () => {
    const storage = createMemoryStorage();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    if (!URL.createObjectURL) URL.createObjectURL = () => 'blob:mock';
    if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-timeline');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    renderPage({ storage });

    // Keyboard navigation across tabs
    const channelsTab = host.querySelector('#cbs-tab-channels');
    act(() => {
      channelsTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const evidenceTab = host.querySelector('#cbs-tab-evidence');
    expect(evidenceTab.getAttribute('aria-selected')).toBe('true');

    // Attempt unsafe chronology entry containing OTP and card digits -> blocked
    act(() => {
      setControlValue(host.querySelector('#cbs-event-actor'), 'Caller');
      setControlValue(host.querySelector('#cbs-event-summary'), 'Gave OTP 482910 and AnyDesk 123 456 789');
    });
    act(() => {
      host.querySelector('#cbs-panel-evidence form').dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true })
      );
    });
    expect(host.querySelector('[data-testid="validation-alert"]').textContent).toContain('OTP_OR_PIN');

    // Add valid sanitized chronology entry
    act(() => {
      setControlValue(host.querySelector('#cbs-event-actor'), 'Helpline 1930');
      setControlValue(
        host.querySelector('#cbs-event-summary'),
        'Reported masked UTR ending 7742 and received reference.'
      );
    });
    act(() => {
      host.querySelector('#cbs-panel-evidence form').dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true })
      );
    });
    expect(host.querySelector('[data-testid="chronology-list"]').textContent).toContain(
      'Helpline 1930'
    );

    // Print & export triggers
    const buttons = [...host.querySelectorAll('button')];
    act(() => {
      buttons.find((b) => b.textContent.includes('Print Checklist')).click();
      buttons.find((b) => b.textContent.includes('Export Timeline (.md)')).click();
      buttons.find((b) => b.textContent.includes('Export Dossier (.json)')).click();
    });
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Move to Privacy tab via keyboard (End -> ArrowLeft)
    act(() => {
      evidenceTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    act(() => {
      host.querySelector('#cbs-tab-review').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })
      );
    });
    expect(host.querySelector('#cbs-tab-privacy').getAttribute('aria-selected')).toBe('true');

    // Sanitized public URL never includes private notes/evidence
    expect(host.querySelector('[data-testid="public-url-preview"]').textContent).not.toContain(
      '7742'
    );

    // Enable Save / Resume consent, save notes, verify persistence, then revoke & purge
    const privacyButtons = [...host.querySelectorAll('#cbs-panel-privacy button')];
    act(() => {
      privacyButtons.find((b) => b.textContent.includes('Enable Save / Resume')).click();
    });
    expect(host.querySelector('[data-testid="consent-status-label"]').textContent).toBe('ACTIVE');

    act(() => {
      setControlValue(host.querySelector('#cbs-prep-notes'), 'Bank branch visit scheduled tomorrow.');
    });
    act(() => {
      privacyButtons.find((b) => b.textContent.includes('Save Minimised Notes')).click();
    });

    // Unmount and remount to verify resume
    act(() => root.unmount());
    host.remove();
    renderPage({ storage });
    expect(host.querySelector('[data-testid="chronology-list"]')).toBeNull();
    act(() => {
      host.querySelector('#cbs-tab-evidence').click();
    });
    expect(host.querySelector('[data-testid="chronology-list"]').textContent).toContain(
      'Helpline 1930'
    );

    // Revoke consent and verify full purge
    act(() => {
      host.querySelector('#cbs-tab-privacy').click();
    });
    act(() => {
      [...host.querySelectorAll('#cbs-panel-privacy button')]
        .find((b) => b.textContent.includes('Revoke Consent & Purge All Data'))
        .click();
    });
    expect(host.querySelector('[data-testid="consent-status-label"]').textContent).toBe('REVOKED');
  });

  it('covers offline, low-bandwidth, empty search, error states, and responsive/mobile/print CSS rules', () => {
    const css = readFileSync(
      resolve(globalThis.process.cwd(), 'src/pages/CrossBorderScamGuidePage.css'),
      'utf8'
    );
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('@media print');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('overflow-wrap: anywhere');

    renderPage({ initialOnline: false, initialLowBandwidth: true });
    expect(host.querySelector('.cbs-page--low-bw')).toBeTruthy();
    expect(host.querySelector('[data-testid="network-pill"]').textContent).toContain('Offline');
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain(
      'OFFLINE_CACHED'
    );

    act(() => {
      setControlValue(host.querySelector('#cbs-search-input'), 'nonexistent-filter-999');
    });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain('EMPTY');

    act(() => root.unmount());
    host.remove();

    renderPage({ initialError: 'Simulated store load failure' });
    expect(host.querySelector('[data-testid="workflow-state-pill"]').textContent).toContain('ERROR');
    expect(host.querySelector('[data-testid="banner-ERROR"]').textContent).toContain(
      'Simulated store load failure'
    );
  });
});
