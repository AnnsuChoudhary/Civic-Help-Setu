// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ExamAccommodationPlannerPage from './ExamAccommodationPlannerPage.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 15)); });

async function renderPage({ initialEntry = '/exam-accommodation-planner', fetchImpl } = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <ExamAccommodationPlannerPage fetchImpl={fetchImpl} />
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
  await flush();
}

async function setControlValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  vi.restoreAllMocks();
});

describe('ExamAccommodationPlannerPage (#3833)', () => {
  it('renders jurisdiction, exam year, provenance statuses, changed notice, conflict, and unavailable gaps', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    await renderPage({ fetchImpl: fetchMock });

    expect(container.querySelector('h1').textContent).toContain('Public Examination Accommodation');
    expect(container.textContent).toContain('does not guarantee');
    expect(container.textContent).toContain('Changed Notice');
    expect(container.textContent).toContain('Conflicting Rule Notice');
    expect(container.textContent).toContain('Unavailable / Coverage Gap');
    expect(container.textContent).toContain('Auditable Correction History');
  });

  it('supports keyboard tab navigation, low-bandwidth mode toggle, and printable summary', async () => {
    const printSpy = vi.fn();
    vi.stubGlobal('print', printSpy);
    await renderPage({ fetchImpl: vi.fn(async () => ({ ok: true, json: async () => ({}) })) });

    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs.length).toBe(5);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    await act(async () => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    const lowBwBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Low-Bandwidth')
    );
    await act(async () => {
      lowBwBtn.click();
    });
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.eap-lowbw-pre').textContent).toContain('LOW-BANDWIDTH TEXT');

    const printBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Print Request & Evidence Summary')
    );
    await act(async () => {
      printBtn.click();
    });
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('handles service unavailable and offline fallback cleanly without losing bundled guidance', async () => {
    const failingFetch = vi.fn(async () => {
      throw new Error('503');
    });
    await renderPage({ fetchImpl: failingFetch });
    expect(container.textContent).toContain('temporarily unavailable');
    expect(container.textContent).toContain('CBSE CWSN Portal');
  });

  it('blocks OTP/PII in private tracker and submits valid community reports to verification queue', async () => {
    const fetchMock = vi.fn(async (_url, opts) => {
      if (opts?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            id: 'rep-99',
            record: {
              id: 'rep-99',
              examBoard: 'CBSE Board Exams (Class X / XII)',
              examYear: '2026-27',
              status: 'pending_review',
              proposedChange: 'Updated CBSE CWSN portal window dates published.',
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    await renderPage({ fetchImpl: fetchMock });

    const consentCheckbox = container.querySelector('#eap-tracker-consent');
    await act(async () => {
      consentCheckbox.click();
    });

    const notesArea = container.querySelector('#eap-case-notes');
    await setControlValue(notesArea, 'OTP 991122 for login');
    const saveBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save Progress Locally')
    );
    await act(async () => {
      saveBtn.click();
    });
    expect(container.textContent).toContain('cannot store OTPs, passwords');

    const reportDetails = container.querySelector('#eap-rep-details');
    const reportUrl = container.querySelector('#eap-rep-url');
    await setControlValue(reportUrl, 'https://www.cbse.gov.in/cwsn-2026.pdf');
    await setControlValue(reportDetails, 'Updated CBSE CWSN portal window dates published.');

    const submitReportBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Submit to Human Verification Queue')
    );
    await act(async () => {
      submitReportBtn.click();
    });
    await flush();

    expect(container.textContent).toContain('Submitted for human moderation');
    expect(container.textContent).toContain('[UNVERIFIED: pending_review]');
  });
});
