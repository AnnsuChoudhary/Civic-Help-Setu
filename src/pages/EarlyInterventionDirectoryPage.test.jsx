// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import EarlyInterventionDirectoryPage from './EarlyInterventionDirectoryPage.jsx';
import { EARLY_INTERVENTION_NOTES_STORAGE_KEY } from '../services/earlyInterventionNotesStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;
const NOW_FRESH = Date.parse('2026-12-23T00:00:00Z');

function mount(ui, initialUrl = '/early-intervention-directory') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialUrl]}>
        <LanguageProvider>{ui}</LanguageProvider>
      </MemoryRouter>
    );
  });
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor.set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

function buttonByText(text) {
  return [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  if (root) act(() => root.unmount());
  host?.remove();
  vi.restoreAllMocks();
});

describe('EarlyInterventionDirectoryPage (#3700)', () => {
  it('renders informational boundary, medical vs scheme separation, and accessible controls', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);

    expect(host.querySelector('h1').textContent).toContain('Early Intervention');
    const aside = host.querySelector('aside');
    expect(aside.textContent).toContain('Not Medical Diagnosis or Screening');
    expect(aside.textContent).toContain('112');
    expect(aside.textContent).toContain('1098');
    expect(aside.textContent).toContain('Medical Care vs. Scheme Navigation');
    expect(aside.textContent).toContain('Child Privacy');

    expect(host.querySelector('select[aria-label="State / Union Territory"]')).not.toBeNull();
    expect(host.querySelector('select[aria-label="District"]')).not.toBeNull();
    expect(host.querySelector('button[aria-pressed="true"]').textContent).toContain('All');
    expect(host.textContent).toContain('Awaiting Verification');
    expect(host.textContent).toContain('Operational details withheld');
  });

  it('filters by stream and jurisdiction, shows empty state, and recovers on reset', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);

    const medicalBtn = buttonByText('Medical & Early-Intervention Care');
    act(() => medicalBtn.click());
    expect(medicalBtn.getAttribute('aria-pressed')).toBe('true');
    const cardsText = host.querySelector('.ei-cards').textContent;
    expect(cardsText).not.toContain('Unique Disability ID (UDID)');

    const stateSelect = host.querySelector('select[aria-label="State / Union Territory"]');
    act(() => setInputValue(stateSelect, 'Maharashtra'));
    expect(host.querySelector('.ei-cards').textContent).toContain('AYJNISHD');

    const searchInput = host.querySelector('input[type="search"]');
    act(() => setInputValue(searchInput, 'zzznonexistent999'));
    expect(host.textContent).toContain('No centres or scheme rules match these filters.');

    act(() => buttonByText('Reset all filters').click());
    expect(host.querySelector('.ei-cards').textContent).toContain('Unique Disability ID (UDID)');
  });

  it('handles loading, service-unavailable error recovery, and offline notice', async () => {
    let rejectFirst;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          })
      )
      .mockResolvedValueOnce([]);

    mount(<EarlyInterventionDirectoryPage loadRecords={loader} initialOffline />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).toContain('You appear to be offline');

    await act(async () => {
      rejectFirst(new Error('Network down'));
    });

    const alert = host.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Temporarily Unavailable');

    const retryBtn = buttonByText('Retry loading directory');
    await act(async () => {
      retryBtn.click();
    });

    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('section[tabindex="-1"]'));
  });

  it('enforces privacy validation on notes, supports JSON export and delete, and omits age/notes from share URLs', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);

    const textarea = host.querySelector('textarea[placeholder*="Monday morning"]');
    act(() => setInputValue(textarea, 'Child name is Rohan, Aadhaar 1234 5678 9012'));
    act(() => buttonByText('Save private note locally').click());

    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('#ei-note-error').textContent).toContain('Cannot save note');
    expect(localStorage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY)).toBeNull();

    act(() => setInputValue(textarea, 'Check DEIC speech desk hours before visit.'));
    act(() => buttonByText('Save private note locally').click());
    expect(localStorage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY)).toContain(
      'Check DEIC speech desk hours before visit.'
    );

    act(() => buttonByText('Export notes (JSON)').click());
    expect(host.querySelector('pre').textContent).toContain(
      'Check DEIC speech desk hours before visit.'
    );

    const ageInput = host.querySelector('input[type="number"]');
    act(() => setInputValue(ageInput, '4'));
    act(() => buttonByText('Copy shareable filter link').click());
    expect(host.textContent).toContain('Excluded from link for child privacy');
    expect(host.textContent).not.toContain('ageYears=4');

    act(() => buttonByText('Delete all saved notes').click());
    expect(localStorage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY)).toBeNull();
  });

  it('switches Indian languages and displays a transparent fallback notice when partial', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);

    const langSelect = host.querySelector('#ei-lang-select');
    act(() => setInputValue(langSelect, 'hi'));
    expect(host.querySelector('h1').textContent).toContain('प्रारंभिक हस्तक्षेप');
    expect(host.textContent).toContain('अंग्रेज़ी में दिखाए गए हैं');

    act(() => setInputValue(langSelect, 'bn'));
    expect(host.querySelector('h1').textContent).toContain('প্রারম্ভিক হস্তক্ষেপ');
    expect(host.textContent).toContain('ইংরেজিতে দেখানো হচ্ছে');
  });

  it('validates correction draft fields with accessible aria-invalid attributes', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);

    act(() => buttonByText('Validate & prepare correction draft').click());
    expect(host.querySelector('#ei-corr-url-err').getAttribute('role')).toBe('alert');
    expect(host.querySelector('#ei-corr-date-err').getAttribute('role')).toBe('alert');
    expect(host.querySelector('#ei-corr-text-err').getAttribute('role')).toBe('alert');
  });

  it('shows both sources for district guidance and retains filter focus', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={NOW_FRESH} />);
    const state = host.querySelector('select[aria-label="State / Union Territory"]');
    act(() => setInputValue(state, 'Kerala'));
    const district = host.querySelector('select[aria-label="District"]');
    district.focus();
    act(() => setInputValue(district, 'Kollam'));
    expect(document.activeElement).toBe(district);
    const card = host.querySelector('#ei-title-kl-deic-kollam').closest('article');
    expect(card.textContent).toContain('Victoria Hospital');
    expect(card.querySelector('a[href*="arogyakeralam.gov.in"]')).toBeTruthy();
    expect(card.querySelector('a[href*="nhm.gov.in"]')).toBeTruthy();
    expect(card.textContent).toContain('Local admission criteria are unverified');
    expect(host.querySelector('#ei-title-kl-deic-idukki')).toBeNull();
  });

  it('withholds stale operating instructions and avoids positive match messages', () => {
    mount(<EarlyInterventionDirectoryPage nowMs={Date.parse('2027-07-01')} />);
    expect(host.querySelector('.ei-rules-block')).toBeNull();
    expect(host.querySelector('.ei-cards').textContent).not.toContain('Active (Source Verified)');
  });
});
