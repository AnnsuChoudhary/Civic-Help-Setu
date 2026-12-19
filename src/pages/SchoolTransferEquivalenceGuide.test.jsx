// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import SchoolTransferEquivalenceGuide from './SchoolTransferEquivalenceGuide.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import { SCHOOL_TRANSFER_STORAGE_KEY } from '../services/schoolTransferEquivalenceStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 15)); });

const renderGuide = async ({ initialEntry = '/school-transfer-guide', fetchImpl } = {}) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <SchoolTransferEquivalenceGuide fetchImpl={fetchImpl} />
          </LanguageProvider>
        </NetworkProvider>
      </MemoryRouter>
    );
  });
  await flush();
};

const setControlValue = async (el, value) => {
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
};

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  vi.restoreAllMocks();
});

describe('SchoolTransferEquivalenceGuide page (#3831)', () => {
  it('renders accessible labels, visible jurisdiction & exam year, non-guarantee disclaimer, and safe links', async () => {
    const okFetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    await renderGuide({ fetchImpl: okFetch });

    expect(container.querySelector('h1').textContent).toContain('Government School Transfer Certificate');
    expect(container.textContent).toContain('never guarantees school admission');
    expect(container.textContent).toContain('2026–27 Academic / Exam Cycle');
    expect(container.textContent).toContain('Conflicting Rules Across Boards/States');
    expect(container.textContent).toContain('Changed Notice (Updated Circular)');
    expect(container.textContent).toContain('Expired (>180 days — Re-verify)');

    for (const control of container.querySelectorAll('input, select, textarea')) {
      expect(container.querySelector(`label[for="${control.id}"]`), control.id).toBeTruthy();
    }
    for (const anchor of container.querySelectorAll('a[target="_blank"]')) {
      expect(anchor.rel).toContain('noopener');
      expect(anchor.rel).toContain('noreferrer');
    }
  });

  it('recovers from 503 unavailable service and supports low-bandwidth mode', async () => {
    const flakyFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    await renderGuide({ fetchImpl: flakyFetch });
    expect(container.textContent).toContain('Live verification sync is temporarily unavailable');

    const retryBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry live sync')
    );
    expect(retryBtn).toBeTruthy();
    await act(async () => {
      retryBtn.click();
    });
    await flush();
    expect(flakyFetch).toHaveBeenCalledTimes(2);

    const lowBwBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Low-Bandwidth Text Mode')
    );
    await act(async () => {
      lowBwBtn.click();
    });
    expect(container.textContent).toContain('Low-bandwidth mode active');
  });

  it('enforces consent-gated local progress, blocks OTPs/PII, and updates printable summary', async () => {
    const okFetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    await renderGuide({ fetchImpl: okFetch });

    const noteInput = container.querySelector('#st-private-notes');
    await setControlValue(noteInput, 'OTP 992211');
    expect(container.textContent).toContain('Blocked sensitive input (OTP_OR_PASSCODE)');

    await setControlValue(noteInput, 'Visited DEO counter on Wednesday.');
    const consentBox = container.querySelector('#st-storage-consent');
    await act(async () => {
      consentBox.click();
    });
    await flush();
    expect(localStorage.getItem(SCHOOL_TRANSFER_STORAGE_KEY)).toContain('Visited DEO counter');
    expect(container.querySelector('.st-print-summary').textContent).toContain('Visited DEO counter');

    const clearBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Clear All Saved Progress')
    );
    await act(async () => {
      clearBtn.click();
    });
    expect(localStorage.getItem(SCHOOL_TRANSFER_STORAGE_KEY)).toBeNull();
  });

  it('separates user reports from official rules and validates correction submissions', async () => {
    const postFetch = vi.fn(async (_url, opts) => {
      if (opts?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ id: 'rep-99', message: 'Report queued for human verification.' }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    await renderGuide({ fetchImpl: postFetch });

    await setControlValue(container.querySelector('#st-report-state'), 'Delhi');
    await setControlValue(
      container.querySelector('#st-report-url'),
      'https://www.edudel.nic.in/circular-2026.pdf'
    );
    await setControlValue(
      container.querySelector('#st-report-change'),
      'DoE published revised 2026–27 non-plan admission cycle dates for inter-state TCs.'
    );

    const submitBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Submit Report for Human Verification')
    );
    await act(async () => {
      submitBtn.click();
    });
    await flush();

    expect(container.textContent).toContain('Report queued for human verification.');
    expect(container.textContent).toContain('Unverified User Report');
  });
});
