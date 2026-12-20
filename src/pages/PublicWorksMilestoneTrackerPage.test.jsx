// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import PublicWorksMilestoneTrackerPage from './PublicWorksMilestoneTrackerPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function renderTracker(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(<PublicWorksMilestoneTrackerPage referenceDate="2026-12-19" {...props} />);
  });
}

function setFieldValue(selector, value) {
  const el = host.querySelector(selector);
  expect(el, `Field ${selector} not found`).toBeTruthy();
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

function clickButtonContaining(text) {
  const btn = Array.from(host.querySelectorAll('button')).find((b) =>
    b.textContent.includes(text)
  );
  expect(btn, `Button "${text}" not found`).toBeTruthy();
  act(() => {
    btn.click();
  });
  return btn;
}

describe('PublicWorksMilestoneTrackerPage (#3827)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    localStorage.clear();
  });

  it('renders official ledger separated from citizen observations, supersession history, and glossary', () => {
    renderTracker();
    const text = host.textContent;
    expect(text).toContain('Public Works Tender-to-Completion Milestone Tracker');
    expect(text).toContain('Official Ledger: Tender Award, Work Order & Milestones');
    expect(text).toContain('Citizen Observations (User-Submitted — Separate from Official Ledger)');
    expect(text).toContain('Supersession & Amendment History');
    expect(text).toContain('Corrigendum-1');
    expect(text).toContain('Contextual Plain-Language Glossary');
  });

  it('supports keyboard arrow navigation across the 5-step citizen journey', () => {
    renderTracker();
    const stepButtons = host.querySelectorAll('.pwt-step-btn');
    expect(stepButtons.length).toBe(5);
    expect(stepButtons[0].getAttribute('aria-current')).toBe('step');

    act(() => {
      stepButtons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(stepButtons[1].getAttribute('aria-current')).toBe('step');

    act(() => {
      stepButtons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(stepButtons[4].getAttribute('aria-current')).toBe('step');
  });

  it('displays missing/stale warnings, failed lookup errors, and multilingual fallback notices', () => {
    renderTracker();

    // Exact lookup of missing ID shows structured alert & reset recovers
    setFieldValue('#pwt-search', 'NON-EXISTENT-999');
    clickButtonContaining('Lookup Exact ID');
    expect(host.textContent).toContain('Record Lookup Failed');

    clickButtonContaining('Retry / Show All Works');
    expect(host.textContent).toContain('PW-UP-LKO-2026-309');

    // Lookup incomplete UP record and inspect missing/stale warnings
    setFieldValue('#pwt-search', 'PW-UP-LKO-2026-309');
    clickButtonContaining('Lookup Exact ID');
    expect(host.textContent).toContain('Missing, Stale, Duplicate & Conflict Warnings');
    expect(host.textContent).toContain('Missing Work Order reference');
    expect(host.textContent).toContain('Completion deadline is not published');

    // Switch language to Hindi and Tamil
    setFieldValue('#pwt-lang-select', 'hi');
    expect(host.textContent).toContain('सार्वजनिक निर्माण निविदा-से-पूर्णता नागरिक माइलस्टोन ट्रैकर');

    setFieldValue('#pwt-lang-select', 'ta');
    expect(host.textContent).toContain('Some labels are unavailable in the selected language');
  });

  it('handles upstream lookup outages, low-bandwidth mode, private notes, human review, and printable summary', () => {
    renderTracker({ simulateLookupFailure: true });
    expect(host.textContent).toContain('Official public works lookup service is temporarily unavailable');

    act(() => root.unmount());
    host.remove();

    renderTracker();

    // Enable low-bandwidth mode
    const checkboxes = Array.from(host.querySelectorAll('input[type="checkbox"]'));
    const lowBwCheckbox = checkboxes.find((cb) =>
      cb.parentElement.textContent.includes('Low-bandwidth mode')
    );
    act(() => {
      lowBwCheckbox.click();
    });
    expect(host.textContent).toContain('Offline or low-bandwidth mode active');

    // Grant device consent and add private note + reject PII note
    const consentCheckbox = checkboxes.find((cb) =>
      cb.parentElement.textContent.includes('Save checklists and private notes')
    );
    act(() => {
      consentCheckbox.click();
    });

    setFieldValue('#pwt-private-note', 'My phone 9876543210');
    clickButtonContaining('Save Private Note');
    expect(host.textContent).toContain('prohibited phone number');

    setFieldValue('#pwt-private-note', 'Board checked near Bus Stop Junction A');
    clickButtonContaining('Save Private Note');
    expect(host.textContent).toContain('Board checked near Bus Stop Junction A');

    // Approve pending extracted clause in human review panel
    setFieldValue('#rationale-rev-seed-ka-clause', 'Verified against Sheet 3 engineering drawing.');
    clickButtonContaining('Approve Verified');
    expect(host.textContent).toContain('Recorded human review decision');

    // Open printable neutral case summary modal (excludes private note)
    clickButtonContaining('Printable Neutral Case Summary');
    const modal = host.querySelector('[role="dialog"]');
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('OFFICIAL RECORD & PROVENANCE');
    expect(modal.textContent).not.toContain('Board checked near Bus Stop Junction A');
  });
});
