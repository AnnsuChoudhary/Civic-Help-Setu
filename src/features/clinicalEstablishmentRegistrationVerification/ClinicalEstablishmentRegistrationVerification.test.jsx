// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import ClinicalEstablishmentRegistrationVerification from './ClinicalEstablishmentRegistrationVerification.jsx';
import { clearWorkspaceState } from './storage.js';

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
        <ClinicalEstablishmentRegistrationVerification {...props} />
      </MemoryRouter>,
    );
  });
}

function setSelectValue(element, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  act(() => {
    setter.call(element, value);
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function setTextareaValue(element, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  act(() => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

beforeEach(() => {
  window.localStorage.clear();
  clearWorkspaceState();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
});

describe('ClinicalEstablishmentRegistrationVerification UI', () => {
  it('renders non-affiliation, emergency, live-registry-unavailable notices and point-of-use sources', () => {
    renderWorkspace();
    expect(host.textContent).toContain('Not a Government Service');
    expect(host.textContent).toContain('112');
    expect(host.textContent).toContain('Live Registration Registry Lookup: UNAVAILABLE');
    expect(host.textContent).toContain('https://www.clinicalestablishments.gov.in/');
    expect(host.textContent).toContain('Last Verified Date');
    expect(host.textContent).toContain('Rule Version');
  });

  it('supports loading and error states with retry recovery', () => {
    renderWorkspace({ initialViewState: 'loading' });
    expect(host.textContent).toContain('Loading jurisdiction rules');
    act(() => root.unmount());
    host.remove();

    renderWorkspace({ initialViewState: 'error' });
    expect(host.textContent).toContain('Unable to load reference view');
    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Retry'),
    );
    act(() => retryBtn.click());
    expect(host.textContent).toContain('Guided Decision Inputs');
  });

  it('switches to Delhi outpatient conflict and other_india jurisdiction gap notice', () => {
    renderWorkspace();
    const stateSelect = host.querySelector('#ce-state');
    const facilitySelect = host.querySelector('#ce-facility');

    setSelectValue(stateSelect, 'DL');
    setSelectValue(facilitySelect, 'outpatient_clinic');
    expect(host.textContent).toContain('Conflicting Scope Coverage for Outpatient Clinics');

    setSelectValue(stateSelect, 'other_india');
    expect(host.textContent).toContain('Jurisdiction Gap Notice');
  });

  it('supports keyboard navigation across ARIA tabs and bilingual toggle', () => {
    renderWorkspace();
    const routeTab = host.querySelector('#ce-tab-route');
    routeTab.focus();
    act(() => {
      routeTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(host.querySelector('#ce-tab-stages').getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('What Registration & Complaint Statuses Mean');

    act(() => {
      host.querySelector('#ce-tab-stages').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
      );
    });
    expect(host.querySelector('#ce-tab-glossary').getAttribute('aria-selected')).toBe('true');

    const hiBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('हिन्दी'),
    );
    act(() => hiBtn.click());
    expect(host.textContent).toContain('सरकारी सेवा नहीं');
  });

  it('auto-redacts sensitive text and triggers scope guard in Evidence & Draft tab', () => {
    renderWorkspace({ initialTab: 'evidence' });
    const textarea = host.querySelector('#ce-draft-summary');
    setTextareaValue(
      textarea,
      'Patient name: Meera Nair phone 9876543210; is this medical negligence?',
    );
    expect(host.textContent).toContain('Sensitive data auto-redacted');
    expect(host.textContent).toContain('Scope Boundary Notice');
    expect(host.querySelector('pre').textContent).not.toContain('Meera Nair');
    expect(host.querySelector('pre').textContent).not.toContain('9876543210');
  });

  it('validates local tracker form, loads illustrative samples, deletes, and clears local data', () => {
    renderWorkspace({ initialTab: 'tracker' });
    expect(host.textContent).toContain('No local evidence entries yet');

    const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Entry Locally'),
    );
    act(() => submitBtn.click());
    expect(host.textContent).toContain('Provide a brief label');

    const loadBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Load Illustrative Samples'),
    );
    act(() => loadBtn.click());
    expect(host.textContent).toContain('Saved Local Entries (2)');

    const deleteBtn = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent === 'Delete',
    );
    act(() => deleteBtn.click());
    expect(host.textContent).toContain('Saved Local Entries (1)');

    const clearBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Clear All Local Data'),
    );
    act(() => clearBtn.click());
    expect(host.textContent).toContain('Saved Local Entries (0)');
  });

  it('disables clickable external links when offline', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    renderWorkspace();
    expect(host.textContent).toContain('You are offline');
    expect(host.querySelectorAll('a.ce-source-link')).toHaveLength(0);
    expect(host.textContent).toContain('(link disabled while offline)');
  });

  it('validates correction reporter and renders empty state when source search misses', () => {
    renderWorkspace({ initialTab: 'correction' });
    const genBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Generate Sanitized Report Draft'),
    );
    act(() => genBtn.click());
    expect(host.textContent).toContain('Describe the factual gap');

    act(() => host.querySelector('#ce-tab-sources').click());
    const search = host.querySelector('#ce-src-search');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(search, 'zzznonexistentquery');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('No matching sources found');
  });
});
