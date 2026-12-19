// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { ROUTE_PATTERNS } from '../utils/diagnostics';
import { SCHOLARSHIP_WORKFLOW_RECORDS } from '../services/scholarshipReconciliationService';
import ScholarshipReconciliationWorkspace from './ScholarshipReconciliationWorkspace';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function mountPage(props = {}, initialEntry = '/scholarship-reconciliation') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <LanguageProvider>
          <ScholarshipReconciliationWorkspace {...props} />
        </LanguageProvider>
      </MemoryRouter>
    );
  });
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

describe('ScholarshipReconciliationWorkspace (#3832)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    if (host) {
      host.remove();
      host = null;
    }
    vi.restoreAllMocks();
  });

  it('registers workspace routes in ROUTE_PATTERNS and renders SSR provenance, disclaimer, and tables', () => {
    expect(ROUTE_PATTERNS).toContain('/scholarship-reconciliation');
    expect(ROUTE_PATTERNS).toContain('/scholarship-verification');

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/scholarship-reconciliation']}>
        <LanguageProvider>
          <ScholarshipReconciliationWorkspace />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Scholarship Disbursement Reconciliation &amp; Institution Verification');
    expect(html).toContain('No Outcome Guaranteed:');
    expect(html).toContain('Privacy-by-Default:');
    expect(html).toContain('Official Record');
    expect(html).toContain('Unverified User Report');
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('Auditable Correction History');
  });

  it('supports Hindi UI translations and falls back cleanly to English in Tamil with UntranslatedBadge', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    const hiHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/scholarship-reconciliation']}>
        <LanguageProvider>
          <ScholarshipReconciliationWorkspace />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(hiHtml).toContain('छात्रवृत्ति वितरण मिलान एवं संस्थान सत्यापन');
    expect(hiHtml).toContain('English only, not translated');

    localStorage.setItem('civicbridge_lang', 'ta');
    const taHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/scholarship-reconciliation']}>
        <LanguageProvider>
          <ScholarshipReconciliationWorkspace />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(taHtml).toContain('Scholarship Disbursement Reconciliation &amp; Institution Verification');
    expect(taHtml).toContain('Only interface labels are translated.');
  });

  it('handles unavailable live feed gracefully and recovers on retry', async () => {
    let failFirst;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            failFirst = () => reject(new Error('Service down'));
          })
      )
      .mockResolvedValueOnce(SCHOLARSHIP_WORKFLOW_RECORDS);

    mountPage({ loadWorkflowSnapshot: loader });
    expect(host.textContent).toContain('Loading official scholarship workflow records');

    await act(async () => {
      failFirst();
    });

    expect(host.textContent).toContain('Live scholarship source feed is unavailable');
    const retryBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry Live Sync')
    );
    expect(retryBtn).toBeTruthy();

    await act(async () => {
      retryBtn.click();
    });

    expect(host.textContent).not.toContain('Live scholarship source feed is unavailable');
  });

  it('supports keyboard navigation across workflow tabs and low-bandwidth toggle', () => {
    mountPage();

    const tabs = [...host.querySelectorAll('[role="tab"]')];
    expect(tabs).toHaveLength(4);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    const lowBwBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Low-Bandwidth Mode')
    );
    act(() => {
      lowBwBtn.click();
    });
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.sch-low-bandwidth')).toBeTruthy();
  });

  it('submits user report to human verification queue, processes approval, and logs auditable correction history', () => {
    mountPage();

    const summaryArea = host.querySelector('#rep-summary');
    const urlInput = host.querySelector('#rep-url');
    const reportForm = summaryArea.closest('form');

    act(() => {
      setControlValue(summaryArea, 'Updated scholarship verification notice published on portal.');
      setControlValue(urlInput, 'https://scholarships.gov.in/');
    });
    act(() => {
      reportForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(host.textContent).toContain('Report queued in Human Verification Queue');

    const revUrl = host.querySelector('#rev-url');
    const revNote = host.querySelector('#rev-note');
    act(() => {
      setControlValue(revUrl, 'https://scholarships.gov.in/');
      setControlValue(revNote, 'Verified revised circular on scholarships.gov.in.');
    });

    const approveBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Approve Official Correction')
    );
    act(() => {
      approveBtn.click();
    });

    expect(host.textContent).toContain('approved_official_correction');
    expect(host.textContent).toContain('Verified revised circular on scholarships.gov.in.');
  });

  it('rejects PII in grievance chronology and generates printable evidence summary', () => {
    mountPage();

    const tabs = [...host.querySelectorAll('[role="tab"]')];
    act(() => {
      tabs[3].click();
    });

    const refInput = host.querySelector('#chron-ref');
    const chronForm = refInput.closest('form');

    act(() => {
      setControlValue(refInput, '1234 5678 9012');
    });
    act(() => {
      chronForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.textContent).toContain('Rejected: Do not enter Aadhaar');

    act(() => {
      setControlValue(refInput, 'NSP-2026-XXXX-999');
    });
    act(() => {
      chronForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(host.textContent).toContain('Applicant-Recorded (Unverified)');
    const printPreview = host.querySelector('pre[aria-label="Printable Evidence and Request Summary"]');
    expect(printPreview.textContent).toContain('NSP-2026-XXXX-999');
    expect(printPreview.textContent).toContain('2026-27');
  });
});
