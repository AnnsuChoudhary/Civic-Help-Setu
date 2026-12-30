// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import EssentialMedicineStockOutReporting from './EssentialMedicineStockOutReporting.jsx';
import { STORAGE_KEY } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function renderWorkspace(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <EssentialMedicineStockOutReporting {...props} />
      </MemoryRouter>,
    );
  });
}

function setValue(el, value) {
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

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('EssentialMedicineStockOutReporting UI', () => {
  it('renders scope notice, clinical safety boundary, and live-stock unavailable label', () => {
    renderWorkspace();
    expect(host.textContent).toContain('Not a Government Service');
    expect(host.textContent).toContain('Clinical & Emergency Boundary');
    expect(host.textContent).toContain('Live Counter Stock Status: UNAVAILABLE');
    expect(host.textContent).toContain('Rule v2026.12.1');
  });

  it('supports keyboard tab navigation and bilingual switcher', () => {
    renderWorkspace();
    const tabs = host.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(8);

    act(() => {
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    const hiBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('हिन्दी'),
    );
    act(() => hiBtn.click());
    expect(host.textContent).toContain('केवल सूचना एवं मार्गदर्शन');
  });

  it('displays stale notice for UP and jurisdiction gap for other_india', () => {
    renderWorkspace();
    const stateSelect = host.querySelector('#em-state-select');
    setValue(stateSelect, 'UP');
    expect(host.textContent).toContain('Stale (>180 Days)');

    setValue(stateSelect, 'other_india');
    expect(host.textContent).toContain('Jurisdiction Gap Notice');
  });

  it('renders loading, error/retry, and offline states cleanly', () => {
    renderWorkspace({ initialViewState: 'loading' });
    expect(host.textContent).toContain('Loading medicine guidance');
    act(() => root.unmount());
    host.remove();

    renderWorkspace({ initialViewState: 'error' });
    expect(host.textContent).toContain('EM-LOAD-ERR');
    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Retry'),
    );
    act(() => retryBtn.click());
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(host.textContent).toContain('Offline mode:');
  });

  it('redacts sensitive notes and blocks clinical substitution requests in draft panel', () => {
    renderWorkspace({ initialTab: 'checklist' });
    const textarea = host.querySelector('#em-draft-notes');
    setValue(
      textarea,
      'Phone 9876543210, which substitute medicine can I take instead?',
    );
    expect(host.textContent).toContain('Clinical Safety Refusal');
    expect(host.textContent).toContain('Sensitive Data Redacted');
    expect(host.querySelector('pre').textContent).not.toContain('9876543210');
  });

  it('handles empty tracker state, validation errors, sample load, and clear local data', () => {
    renderWorkspace({ initialTab: 'tracker' });
    expect(host.textContent).toContain('No local follow-up notes yet');

    const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Local Note'),
    );
    act(() => submitBtn.click());
    expect(host.textContent).toContain('at least 3 characters');

    const sampleBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Load Illustrative Samples'),
    );
    act(() => sampleBtn.click());
    expect(host.textContent).toContain('Illustrative Sample');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy();

    const clearBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Clear all local data'),
    );
    act(() => clearBtn.click());
    expect(host.textContent).toContain('No local follow-up notes yet');
  });

  it('disables non-HTTPS unavailable links in Official Sources directory', () => {
    renderWorkspace({ initialTab: 'sources' });
    expect(host.textContent).toContain('Unavailable / Non-HTTPS');
    expect(host.textContent).toContain('External link disabled');
    expect(host.querySelector('a[href^="http://"]')).toBeNull();
  });

  it('validates and generates sanitized correction report Markdown', () => {
    renderWorkspace({ initialTab: 'correction' });
    const form = host.querySelector('form');
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('at least 10 characters');

    setValue(
      host.querySelector('#em-corr-summary'),
      'Updated state drug warehouse circular posted with contact 9876543210.',
    );
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('pre').textContent).toContain('Issue #6932');
    expect(host.querySelector('pre').textContent).not.toContain('9876543210');
  });
});
