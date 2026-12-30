// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import MiddayMealContinuityMonitor from './MiddayMealContinuityMonitor.jsx';
import { STORAGE_KEY, resetMemoryStoreForTests } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function renderMonitor(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <MiddayMealContinuityMonitor {...props} />
      </MemoryRouter>,
    );
  });
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('MiddayMealContinuityMonitor UI workflow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetMemoryStoreForTests();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
  });

  it('renders disclaimer, 4-tier authority chain, and supports keyboard tab navigation', () => {
    renderMonitor();
    expect(host.textContent).toContain('Public School Mid-Day Meal Quality & Service Continuity Monitor');
    expect(host.textContent).toContain('independent information and navigation aid only');
    expect(host.textContent).toContain('Tier 1 — School & Local Body');
    expect(host.textContent).toContain('Tier 4 — Central Oversight & Statutory Framework');

    const firstTab = host.querySelector('#mmc-tab-monitor');
    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#mmc-tab-evidence').getAttribute('aria-selected')).toBe('true');

    act(() => {
      host.querySelector('#mmc-tab-evidence').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
      );
    });
    expect(host.querySelector('#mmc-tab-escalation').getAttribute('aria-selected')).toBe('true');

    act(() => {
      host.querySelector('#mmc-tab-escalation').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
      );
    });
    expect(host.querySelector('#mmc-tab-monitor').getAttribute('aria-selected')).toBe('true');
  });

  it('displays immediate emergency alert banner when acute safety checkbox is toggled', () => {
    renderMonitor();
    const safetyCheckbox = host.querySelector('#mmc-acute-safety');
    act(() => safetyCheckbox.click());
    expect(host.textContent).toContain('Emergency — Do NOT rely on this web guide');
    expect(host.textContent).toContain('112 (Emergency)');
    expect(host.textContent).toContain('1098 (Childline)');
  });

  it('supports loading, error+retry, and offline states', () => {
    renderMonitor({ initialLoadState: 'loading' });
    expect(host.textContent).toContain('Loading meal continuity monitor');

    act(() => root.unmount());
    host.remove();

    renderMonitor({ simulateLoadError: true, simulateOffline: true });
    expect(host.textContent).toContain('Unable to load meal continuity monitor');

    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Retry'),
    );
    act(() => retryBtn.click());
    expect(host.textContent).toContain('You are offline.');
  });

  it('toggles Hindi copy cleanly', () => {
    renderMonitor();
    const hiBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('हिन्दी'),
    );
    act(() => hiBtn.click());
    expect(host.textContent).toContain('सरकारी विद्यालय मध्याह्न भोजन गुणवत्ता एवं सेवा निरंतरता मॉनिटर');
  });

  it('shows empty state, validates logbook form, redacts PII, and gates localStorage consent', () => {
    renderMonitor({ initialTab: 'logbook' });
    expect(host.textContent).toContain('No continuity observations saved yet');

    const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save to Local Logbook'),
    );
    act(() => submitBtn.click());
    expect(host.textContent).toContain('at least 4 characters');
    expect(host.textContent).toContain('exclude children’s faces');

    setInputValue(host.querySelector('#mmc-entry-title'), 'Rice stock break at cluster school');
    setInputValue(host.querySelector('#mmc-entry-school'), 'SCH-CODE-77');
    setInputValue(host.querySelector('#mmc-entry-missed'), '3');
    setInputValue(
      host.querySelector('#mmc-entry-notes'),
      'Contact 9876543210, student name: Priya Sharma',
    );
    act(() => host.querySelector('#mmc-entry-safety').click());
    act(() => submitBtn.click());

    expect(host.textContent).toContain('Rice stock break at cluster school');
    expect(host.textContent).toContain('[REDACTED-PHONE]');
    expect(host.textContent).not.toContain('9876543210');
    expect(host.textContent).not.toContain('Priya Sharma');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    const persistBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save locally on this device'),
    );
    act(() => persistBtn.click());
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    const wipeBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete all local data'),
    );
    act(() => wipeBtn.click());
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(host.textContent).toContain('No continuity observations saved yet');
  });

  it('filters sources and saves local correction draft without mutating catalog', () => {
    renderMonitor({ initialTab: 'sources' });
    setInputValue(host.querySelector('#mmc-filter-quality'), 'unavailable');
    expect(host.textContent).toContain('Live Daily School Meal Serving & Stock Feed');

    setInputValue(
      host.querySelector('#mmc-corr-summary'),
      'State circular link changed and should be reviewed by maintainers.',
    );
    const saveCorrBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Correction Draft'),
    );
    act(() => saveCorrBtn.click());
    expect(host.textContent).toContain('Saved Local Correction Drafts (1)');
    expect(host.textContent).toContain('not submitted externally');
  });
});
