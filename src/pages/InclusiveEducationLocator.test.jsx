// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import InclusiveEducationLocator from './InclusiveEducationLocator.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import { LANGUAGE_KEY } from '../utils/languagePreference.js';
import { INCLUSIVE_EDU_NOTES_STORAGE_KEY } from '../services/inclusiveEducationLocatorStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;
const NOW_FRESH_MS = Date.parse('2026-12-23T12:00:00.000Z');
const NOW_STALE_MS = Date.parse('2027-07-15T12:00:00.000Z');

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 10)); });

const renderLocator = async ({ initialEntry = '/inclusive-education-locator', fetchImpl, nowMs = NOW_FRESH_MS } = {}) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <NetworkProvider>
          <LanguageProvider>
            <InclusiveEducationLocator fetchImpl={fetchImpl} nowMs={nowMs} />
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

describe('InclusiveEducationLocator page (#3699, #3719)', () => {
  it('shows loading state before directory sync resolves, renders lifecycle labels, provenance, and accessible controls', async () => {
    let resolveFetch;
    const deferredFetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <NetworkProvider>
            <LanguageProvider>
              <InclusiveEducationLocator fetchImpl={deferredFetch} nowMs={NOW_FRESH_MS} />
            </LanguageProvider>
          </NetworkProvider>
        </MemoryRouter>
      );
    });

    expect(container.querySelector('[aria-busy="true"]').textContent).toContain('Loading inclusive education');

    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({}),
      });
    });
    await flush();

    expect(container.querySelector('h1').textContent).toContain('Inclusive Education Resource Centre');
    expect(container.textContent).toContain('Active (Verified)');
    expect(container.textContent).toContain('Expired (>180 days — Re-verify)');
    expect(container.textContent).toContain('Paused (Temporarily Suspended)');
    expect(container.textContent).toContain('Unavailable / Coverage Gap');
    expect(container.textContent).toContain('Awaiting Verification');
    expect(container.textContent).toContain('Ministry of Education, Project Approval Board');
    expect(container.querySelector('a[href*="haridwar.nic.in"]')).toBeTruthy();

    for (const control of container.querySelectorAll('input, select, textarea')) {
      expect(container.querySelector(`label[for="${control.id}"]`), control.id).toBeTruthy();
    }
    for (const anchor of container.querySelectorAll('a[target="_blank"]')) {
      expect(anchor.rel).toContain('noopener');
      expect(anchor.rel).toContain('noreferrer');
    }
  });

  it('supports jurisdiction filtering, empty state recovery, and non-overlapping district coverage view', async () => {
    const okFetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    await renderLocator({ fetchImpl: okFetch });

    await setControlValue(container.querySelector('#iel-state'), 'Goa');
    expect(container.textContent).toContain('No facility records match your current filters');

    const resetBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Reset all filters')
    );
    await act(async () => { resetBtn.click(); });
    expect(container.querySelectorAll('[data-testid="facility-card"]').length).toBe(16);

    await setControlValue(container.querySelector('#iel-state'), 'Uttarakhand');
    await setControlValue(container.querySelector('#iel-district'), 'Haridwar');
    expect(container.querySelectorAll('[data-testid="facility-card"]').length).toBe(6);

    const schematicBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('District Coverage View')
    );
    await act(async () => { schematicBtn.click(); });
    expect(schematicBtn.getAttribute('aria-pressed')).toBe('true');
    const coverageMap = container.querySelector('.iel-schematic-map');
    expect(coverageMap.textContent).toContain('no private notes or student data');
    const firstPin = coverageMap.querySelector('.iel-schematic-pin');
    await act(async () => { firstPin.click(); });
    expect(firstPin.getAttribute('aria-pressed')).toBe('true');
  });

  it('withholds operational schedules for stale (>180 days) sources and shows English fallback banner in Hindi', async () => {
    localStorage.setItem(LANGUAGE_KEY, 'hi');
    const okFetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    await renderLocator({ fetchImpl: okFetch, nowMs: NOW_STALE_MS });

    expect(container.textContent).toContain('समावेशी शिक्षा संसाधन केंद्र');
    expect(container.textContent).toContain('अंग्रेज़ी');
    expect(container.textContent).toContain('Withheld — re-verify current schedule');
  });

  it('handles offline and service-unavailable states with retry recovery', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    await renderLocator();
    expect(container.textContent).toContain('You are offline');

    act(() => root.unmount());
    container.remove();

    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    let shouldFail = true;
    const flakyFetch = vi.fn(async () => {
      if (shouldFail) return { ok: false, status: 503, json: async () => ({}) };
      return { ok: true, json: async () => ({}) };
    });

    await renderLocator({ fetchImpl: flakyFetch });
    expect(container.querySelector('[role="alert"]').textContent).toContain('temporarily unavailable');

    shouldFail = false;
    const retryBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry live sync')
    );
    await act(async () => { retryBtn.click(); });
    await flush();
    expect(container.textContent).not.toContain('temporarily unavailable');
  });

  it('enforces child-privacy boundaries in search, private notes export/delete, and correction validation', async () => {
    const postFetch = vi.fn(async (_url, opts) => {
      if (opts?.method === 'POST') {
        return { ok: true, status: 201, json: async () => ({ id: 'c-1', status: 'pending_review' }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    await renderLocator({ fetchImpl: postFetch });

    // Search blocks child/PII text
    await setControlValue(container.querySelector('#iel-query'), 'child name Aarav');
    expect(container.textContent).toContain('Search blocked');
    expect(container.querySelector('#iel-query').value).toBe('');

    // Private notes reject child diagnosis/UDID, accept safe note, export JSON, and delete
    await setControlValue(container.querySelector('#iel-note-text'), 'UDID no 12345 diagnosis');
    const saveNoteBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save Private Note Locally')
    );
    await act(async () => { saveNoteBtn.click(); });
    expect(container.textContent).toContain('cannot include');

    await setControlValue(container.querySelector('#iel-note-text'), 'Check BRC ground-floor desk hours');
    await act(async () => { saveNoteBtn.click(); });
    expect(localStorage.getItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY)).toContain('Check BRC ground-floor desk hours');

    const exportBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Export Notes (JSON)')
    );
    await act(async () => { exportBtn.click(); });
    expect(container.querySelector('.iel-export-preview').textContent).toContain('Check BRC ground-floor desk hours');

    const deleteAllBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Delete All Saved Notes')
    );
    await act(async () => { deleteAllBtn.click(); });
    expect(localStorage.getItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY)).toBeNull();
    expect(container.querySelector('.iel-export-preview')).toBeNull();

    // Validation alert renders on empty correction submit (noValidate)
    const submitCorrBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Submit Correction for Review')
    );
    await act(async () => { submitCorrBtn.click(); });
    expect(container.querySelector('#iel-correction-errors').textContent).toContain('Select a valid State');

    // Correction form submission
    await setControlValue(container.querySelector('#iel-corr-state'), 'Bihar');
    await setControlValue(container.querySelector('#iel-corr-district'), 'Patna');
    await setControlValue(container.querySelector('#iel-corr-change'), 'Requesting verification of BRC resource room.');
    const gapConfirm = container.querySelector('#iel-corr-gap-confirm');
    await act(async () => { gapConfirm.click(); });

    await act(async () => { submitCorrBtn.click(); });
    await flush();

    expect(postFetch).toHaveBeenCalledWith(
      '/api/inclusive-education-locator',
      expect.objectContaining({ method: 'POST' })
    );
    expect(container.textContent).toContain('Correction queued for human review');
  });
});
