// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import WeighbridgeMeasurementGuidePage from './WeighbridgeMeasurementGuidePage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

const FIXED_DATE = new Date('2026-12-18T10:00:00.000Z');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function renderPage(props = {}) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(<WeighbridgeMeasurementGuidePage referenceDate={FIXED_DATE} {...props} />);
  });
}

function setFieldValue(node, value) {
  act(() => {
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value');
    descriptor.set.call(node, value);
    node.dispatchEvent(new Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

function clickButton(button) {
  act(() => {
    button.click();
  });
}

describe('WeighbridgeMeasurementGuidePage (#3612)', () => {
  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    if (host) {
      host.remove();
      host = null;
    }
  });

  it('renders official sources, jurisdiction, verification date, non-confrontation notice, and accessible form labels', () => {
    renderPage({ storage: createMemoryStorage() });

    expect(host.querySelector('main')).not.toBeNull();
    expect(host.textContent).toContain('Public Weighbridge and Municipal Market Measurement Complaint Guide');
    expect(host.textContent).toContain('2026-12-18');
    expect(host.textContent).toContain('https://consumeraffairs.gov.in');
    expect(host.textContent).toContain('https://consumerhelpline.gov.in');
    expect(host.textContent).toContain('Unknown / State-specific (unverified)');
    expect(host.textContent).toContain('Do not confront or tamper');
    expect(host.textContent).toContain('Do not infer fraud from an estimate');

    // Every input, select, and textarea has an associated label
    const controls = [...host.querySelectorAll('input, select, textarea')];
    expect(controls.length).toBeGreaterThanOrEqual(8);
    for (const control of controls) {
      const hasExplicitLabel = Boolean(control.id && host.querySelector(`label[for="${control.id}"]`));
      const hasWrappedLabel = Boolean(control.closest('label'));
      expect(hasExplicitLabel || hasWrappedLabel).toBe(true);
    }

    // Empty state for saved drafts
    expect(host.textContent).toContain('No local observation drafts saved yet');
  });

  it('renders loading, error with retry, and state-search empty states', () => {
    renderPage({ initialLoading: true, storage: createMemoryStorage() });
    expect(host.textContent).toContain('Loading saved observation drafts');

    act(() => root.unmount());
    host.remove();

    const retryStorage = createMemoryStorage();
    renderPage({ initialError: 'Storage read failed.', storage: retryStorage });
    const alert = host.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Storage read failed.');
    const retryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Retry');
    clickButton(retryBtn);
    expect(host.textContent).toContain('No local observation drafts saved yet');

    // Filter state search to trigger empty state, then reset
    const searchInput = host.querySelector('#wm-channel-search');
    setFieldValue(searchInput, 'Atlantis');
    expect(host.textContent).toContain('No State or UT matched');
    const resetBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Reset state filter');
    clickButton(resetBtn);
    expect(host.textContent).not.toContain('No State or UT matched');
  });

  it('validates PII and accusatory language, tracks safety checklist, and generates neutral summary', () => {
    const storage = createMemoryStorage();
    renderPage({ storage });

    // Toggle a safety checklist item
    const checkboxes = [...host.querySelectorAll('input[type="checkbox"]')];
    expect(checkboxes).toHaveLength(5);
    clickButton(checkboxes[0]);
    expect(host.textContent).toContain('1 of 5 safety checks confirmed');

    // Submit empty form -> validation errors
    const submitBtn = host.querySelector('button[type="submit"]');
    clickButton(submitBtn);
    expect(host.querySelector('[role="alert"]').textContent).toContain('Please fix the following');

    // Fill with PII -> blocked
    setFieldValue(host.querySelector('#wm-facility-location'), 'Main Market Gate 2');
    setFieldValue(host.querySelector('#wm-obs-details'), 'Contact me at 9876543210 for weighbridge issue.');
    clickButton(submitBtn);
    expect(host.querySelector('[role="alert"]').textContent).toContain('Remove personal data');

    // Fill valid neutral observation + unverified estimate
    setFieldValue(
      host.querySelector('#wm-obs-details'),
      'Digital readout faced away and verification certificate was not visible from public area.'
    );
    setFieldValue(
      host.querySelector('#wm-resident-estimate'),
      'Personal scale showed approx. 1.8 kg vs 2.0 kg billed'
    );
    clickButton(submitBtn);

    const preview = host.querySelector('pre');
    expect(preview).not.toBeNull();
    expect(preview.textContent).toContain('RESIDENT REFERENCE ESTIMATE (UNVERIFIED)');
    expect(preview.textContent).toContain('does not establish defect, fraud, or tampering');
    expect(preview.textContent).toContain('No allegation of intent, fraud, or tampering is asserted');
  });

  it('supports saving, correcting, deleting individual drafts, and deleting all saved data', () => {
    const storage = createMemoryStorage();
    renderPage({ storage });

    setFieldValue(host.querySelector('#wm-facility-location'), 'Municipal Market Yard 3');
    setFieldValue(
      host.querySelector('#wm-obs-details'),
      'Zero reading was not displayed prior to placing produce on the platform scale.'
    );

    const saveBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Save Draft Locally');
    clickButton(saveBtn);
    expect(host.textContent).toContain('Municipal Market Yard 3');

    // Edit / Correct flow
    const editBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Edit / Correct');
    clickButton(editBtn);
    expect(host.textContent).toContain('Correcting saved draft');

    setFieldValue(host.querySelector('#wm-facility-location'), 'Municipal Market Yard 3 (Corrected)');
    const saveCorrectedBtn = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Save Corrected Draft'
    );
    clickButton(saveCorrectedBtn);
    expect(host.textContent).toContain('Municipal Market Yard 3 (Corrected)');
    expect(host.textContent).toContain('Corrected 1×');

    // Delete single draft
    const deleteBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Delete');
    clickButton(deleteBtn);
    expect(host.textContent).toContain('No local observation drafts saved yet');

    // Save again and test Delete All Saved Data
    setFieldValue(host.querySelector('#wm-facility-location'), 'Highway Weighbridge North');
    setFieldValue(
      host.querySelector('#wm-obs-details'),
      'Weighbridge slip omitted tare weight and certificate date was not legible.'
    );
    const saveAgainBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Save Draft Locally');
    clickButton(saveAgainBtn);
    expect(host.textContent).toContain('Highway Weighbridge North');

    const clearAllBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Delete All Saved Data');
    clickButton(clearAllBtn);
    expect(host.textContent).toContain('No local observation drafts saved yet');
  });
});
