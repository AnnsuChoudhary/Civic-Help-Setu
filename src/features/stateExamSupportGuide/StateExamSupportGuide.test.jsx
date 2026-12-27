// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import StateExamSupportGuide from './StateExamSupportGuide.jsx';
import { clearDraft } from './storage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function renderComponent() {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <StateExamSupportGuide referenceDate="2026-12-27" />
      </MemoryRouter>,
    );
  });
}

function click(el) {
  act(() => {
    el.click();
  });
}

function setValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

beforeEach(() => {
  clearDraft();
});

afterEach(() => {
  if (root) {
    act(() => root.unmount());
  }
  if (host) {
    host.remove();
  }
  root = null;
  host = null;
  clearDraft();
});

describe('StateExamSupportGuide UI', () => {
  it('renders header, single h1, non-submission disclaimer, and accessible tablist', () => {
    renderComponent();
    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.textContent).toContain('not an official application portal');
    expect(host.textContent).toContain('does not submit requests');
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();
    expect(host.querySelectorAll('[role="tab"]').length).toBe(4);
  });

  it('updates authority, district variation, workflow, and cross-link dynamically', () => {
    renderComponent();

    setValue(host.querySelector('#sesg-exam-body'), 'kpsc');
    expect(host.textContent).toContain('Kerala Public Service Commission');
    setValue(host.querySelector('#sesg-district'), 'ernakulam');
    expect(host.textContent).toContain('KPSC District Office, Ernakulam');

    const admitBtn = Array.from(host.querySelectorAll('.sesg-workflow-pill')).find((b) =>
      b.textContent.includes('Admit-Card Correction'),
    );
    click(admitBtn);
    expect(
      host.querySelector('a[href*="government-exam-photo-signature-defect-correction"]'),
    ).not.toBeNull();
  });

  it('supports keyboard ArrowRight / Home / End navigation across tabs', () => {
    renderComponent();
    const tabs = host.querySelectorAll('[role="tab"]');
    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#sesg-panel-notices')).not.toBeNull();

    act(() => {
      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('#sesg-panel-sources')).not.toBeNull();

    act(() => {
      tabs[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });

  it('shows stale, superseded, unavailable notices plus loading, error, retry, and empty states', () => {
    renderComponent();
    click(host.querySelector('#sesg-tab-notices'));

    expect(host.textContent).toContain('Superseded');
    expect(host.textContent).toContain('Stale');
    expect(host.textContent).toContain('Source unavailable');
    expect(host.textContent).toContain('DEMO RECORD');

    setValue(host.querySelector('#sesg-notice-query'), 'zzzz-no-such-notice');
    expect(host.textContent).toContain('No notices match your filters');

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset notice filters'),
    );
    click(resetBtn);
    expect(host.textContent).toContain('DEPwD Scribe');

    setValue(host.querySelector('#sesg-feed-sim'), 'loading');
    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();

    setValue(host.querySelector('#sesg-feed-sim'), 'error');
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    expect(host.textContent).toContain('SOURCE_UNREACHABLE');

    const retryBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Restore local catalog'),
    );
    click(retryBtn);
    expect(host.textContent).toContain('DEPwD Scribe');
  });

  it('validates checklist fields, warns about sensitive data, and generates redacted summary', () => {
    renderComponent();
    const accBtn = Array.from(host.querySelectorAll('.sesg-workflow-pill')).find((b) =>
      b.textContent.includes('Accessibility / Scribe'),
    );
    click(accBtn);
    click(host.querySelector('#sesg-tab-checklist'));

    // Save without selecting disability band -> shows validation error
    const saveBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Redacted Draft Locally'),
    );
    click(saveBtn);
    expect(host.textContent).toContain('Select the guideline category');

    setValue(host.querySelector('#sesg-disability-band'), 'under-40-writing');
    setValue(host.querySelector('#sesg-ref-label'), 'MPSC202600442');
    setValue(host.querySelector('#sesg-notes'), 'Phone 9876543210 IFSC SBIN0001234');
    expect(host.textContent).toContain('Privacy warning');

    click(saveBtn);
    expect(host.textContent).toContain('Redacted draft saved only in this browser');
    expect(host.querySelector('#sesg-ref-label').value).toBe('••••-42');
    expect(host.querySelector('#sesg-notes').value).not.toContain('9876543210');

    const previewBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Preview Printable Redacted Summary'),
    );
    click(previewBtn);
    expect(host.querySelector('.sesg-summary-pre').textContent).toContain('NOT AN OFFICIAL SUBMISSION');
    expect(host.querySelector('.sesg-summary-pre').textContent).not.toContain('SBIN0001234');

    const clearBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Clear Draft'),
    );
    click(clearBtn);
    expect(host.textContent).toContain('Local draft cleared');
  });

  it('loads fictional sample case and displays urgent deadline warning', () => {
    renderComponent();
    setValue(host.querySelector('#sesg-sample-loader'), 'sample-kl-admit');
    expect(host.textContent).toContain('Kerala Public Service Commission');
    expect(host.textContent).toContain('Deadline warning:');
    expect(host.textContent).toContain('Urgent: indicative cutoff is in 0 day(s)');
  });

  it('renders official sources table and plain-language glossary', () => {
    renderComponent();
    click(host.querySelector('#sesg-tab-sources'));
    const table = host.querySelector('table');
    expect(table).not.toBeNull();
    expect(table.querySelector('a[href*="disabilityaffairs.gov.in"]')).not.toBeNull();
    expect(table.querySelector('a[href*="mpsc.gov.in"]')).not.toBeNull();
    expect(host.textContent).toContain('Plain-Language Glossary');
    expect(host.textContent).toContain('Benchmark Disability');
    expect(host.textContent).toContain('TA / DA');
  });
});
