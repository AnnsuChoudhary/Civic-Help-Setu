// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { AccessibilityProvider } from '../context/AccessibilityContext';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import { DDRS_NOTES_STORAGE_KEY } from '../services/ddrsDirectoryStorage.js';
import { DDRS_DIRECTORY_RECORDS } from '../data/ddrsDirectoryData.js';
import DdrsDirectoryPage from './DdrsDirectoryPage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

function mount(ui, initialEntry = '/ddrs-directory') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ThemeProvider>
          <AccessibilityProvider>
            <NetworkProvider>
              <LanguageProvider>{ui}</LanguageProvider>
            </NetworkProvider>
          </AccessibilityProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
  });
}

function setInputValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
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

describe('DdrsDirectoryPage (#3709)', () => {
  it('registers routes in App.jsx and diagnostics ROUTE_PATTERNS and renders accessible structure', () => {
    const appSource = readFileSync(join(process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/ddrs-directory"');
    expect(appSource).toContain('path="/services/ddrs-directory"');
    expect(ROUTE_PATTERNS).toContain('/ddrs-directory');
    expect(ROUTE_PATTERNS).toContain('/services/ddrs-directory');

    mount(<DdrsDirectoryPage referenceDate="2026-12-23" />);

    expect(host.querySelector('h1').textContent).toContain('DDRS Service Provider Directory');
    expect(host.querySelector('.ddrs-skip-nav a[href="#ddrs-filters"]')).not.toBeNull();
    expect(host.querySelector('aside').textContent).toContain(
      'Funded NGO vs. Government Office'
    );
    expect(host.querySelector('aside').textContent).toContain(
      'Grant Listing Does Not Guarantee Quality or Vacancies'
    );
    expect(host.textContent).toContain('Active (Source Verified)');
    expect(host.textContent).toContain('Awaiting Verification');
    expect(host.textContent).toContain('Paused / Conditional');
    expect(host.textContent).toContain('Expired');
    expect(host.textContent).toContain('Unavailable');
    expect(host.textContent).toContain('Needs re-verification (> 180 days old)');
    expect(host.textContent).toContain('(opens in a new tab)');
  });

  it('filters by state, cascading district, entity type, and empty-state reset with focus recovery', () => {
    mount(<DdrsDirectoryPage referenceDate="2026-12-23" />);

    const stateSelect = host.querySelector('select[aria-label="State / Union Territory"]');
    setInputValue(stateSelect, 'Odisha');

    const districtSelect = host.querySelector('select[aria-label="District"]');
    expect(districtSelect.disabled).toBe(false);
    setInputValue(districtSelect, 'Subarnapur');

    const ngoTab = buttonByText('DDRS-Funded NGOs (Not Govt Offices)');
    act(() => ngoTab.click());
    expect(ngoTab.getAttribute('aria-pressed')).toBe('true');

    const cards = host.querySelectorAll('.ddrs-cards article');
    const providerCards = [...cards].filter((el) =>
      el.getAttribute('data-testid')?.startsWith('ddrs-card-')
    );
    expect(providerCards).toHaveLength(2);
    expect(host.textContent).toContain('National Rural Development Cooperation (NRDC)');

    const categorySelect = host.querySelector('select[aria-label="DDRS service category"]');
    setInputValue(categorySelect, 'halfway_home_psychosocial');
    expect(host.textContent).toContain('No DDRS providers or rules match the selected filters.');

    act(() => buttonByText('Reset all filters').click());
    expect(host.querySelector('[data-testid="ddrs-card-ddrs-tg-rangareddy-shanthiniketan-halfway"]')).not.toBeNull();
  });

  it('supports plain-language toggle, readiness checks, and referral/complaint route visibility', () => {
    mount(<DdrsDirectoryPage referenceDate="2026-12-23" />);

    const plainBtn = buttonByText('Plain-language summary mode');
    act(() => plainBtn.click());
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');

    const roleSelect = host.querySelector('select[aria-label="Readiness check role"]');
    setInputValue(roleSelect, 'ngo_applicant');
    const ngoTypeSelect = host.querySelector('select[aria-label="NGO entity type"]');
    setInputValue(ngoTypeSelect, 'individual_or_for_profit');
    expect(host.textContent).toContain('registered not-for-profit entities');

    expect(host.textContent).toContain('pgportal.gov.in');
    expect(host.textContent).toContain('ccdisabilities.nic.in');
    expect(host.textContent).toContain('112');
    expect(host.textContent).toContain('1098');
  });

  it('enforces privacy boundary on search, consent-gated local notes, export, delete, and safe URLs', async () => {
    mount(<DdrsDirectoryPage referenceDate="2026-12-23" />);

    const searchInput = host.querySelector('input[type="search"]');
    setInputValue(searchInput, '9876543210');
    expect(host.textContent).toContain('Blocked sensitive search input');
    expect(searchInput.value).toBe('');

    const noteTextarea = host.querySelector('textarea[placeholder*="e-Anudaan"]');
    const consentToggle = [...host.querySelectorAll('input[type="checkbox"]')].find((el) =>
      el.parentElement.textContent.includes('I consent to saving non-PII enquiry notes')
    );

    setInputValue(noteTextarea, 'Check Monday OPD timings.');
    act(() => buttonByText('Save private note locally').click());
    expect(host.querySelector('#ddrs-note-error').textContent).toContain('consent');

    act(() => consentToggle.click());
    setInputValue(noteTextarea, 'Aadhaar 1234 5678 9012');
    act(() => buttonByText('Save private note locally').click());
    expect(noteTextarea.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('#ddrs-note-error').getAttribute('role')).toBe('alert');

    setInputValue(noteTextarea, 'Check Tuesday verification desk timings.');
    act(() => buttonByText('Save private note locally').click());
    expect(localStorage.getItem(DDRS_NOTES_STORAGE_KEY)).toContain(
      'Check Tuesday verification desk timings.'
    );

    act(() => buttonByText('Export notes (JSON)').click());
    expect(host.querySelector('pre.ddrs-pre').textContent).toContain(
      'Check Tuesday verification desk timings.'
    );

    await act(async () => {
      buttonByText('Copy safe filter link').click();
      await Promise.resolve();
    });
    const filterSectionText = host.querySelector('#ddrs-filters').textContent;
    expect(filterSectionText).toContain('Excluded from link for privacy');
    expect(filterSectionText).not.toContain('Tuesday verification desk timings');

    act(() => buttonByText('Delete all saved notes').click());
    expect(localStorage.getItem(DDRS_NOTES_STORAGE_KEY)).toBeNull();
  });

  it('validates source-backed correction requests and generates review drafts', () => {
    mount(<DdrsDirectoryPage referenceDate="2026-12-23" />);

    act(() => buttonByText('Validate & prepare correction request').click());
    expect(host.querySelector('#ddrs-corr-url-err').getAttribute('role')).toBe('alert');
    expect(host.querySelector('#ddrs-corr-date-err').getAttribute('role')).toBe('alert');
    expect(host.querySelector('#ddrs-corr-text-err').getAttribute('role')).toBe('alert');

    const urlInput = host.querySelector('input[type="url"]');
    const dateInput = host.querySelector('input[type="date"]');
    const corrTextarea = host.querySelector('textarea[placeholder*="2024–25"]');
    setInputValue(urlInput, 'https://depwd.gov.in/en/ddrs/');
    setInputValue(dateInput, '2026-12-10');
    setInputValue(corrTextarea, 'DEPwD circular published 2026-12-10 updates centre status.');

    act(() => buttonByText('Validate & prepare correction request').click());
    expect(host.textContent).toContain('Validated correction request (pending_maintainer_review)');

    act(() => buttonByText('Discard draft').click());
    expect(host.textContent).toContain('Correction request draft discarded.');
  });

  it('handles loading, service-unavailable recovery, offline mode, and Indian language fallback', async () => {
    let rejectLoader;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectLoader = reject;
          })
      )
      .mockResolvedValueOnce(DDRS_DIRECTORY_RECORDS);

    mount(<DdrsDirectoryPage loadRecords={loader} offlineOverride referenceDate="2026-12-23" />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).toContain('Offline mode:');

    await act(async () => {
      rejectLoader(new Error('Service unreachable'));
    });

    const alert = host.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Directory service temporarily unavailable');

    await act(async () => {
      buttonByText('Retry loading directory').click();
      await Promise.resolve();
    });
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('#ddrs-directory-results'));
    expect(host.querySelector('[data-testid="ddrs-card-ddrs-od-subarnapur-nrdc-hi"]')).not.toBeNull();

    const langSelect = host.querySelector('#ddrs-lang-select');
    setInputValue(langSelect, 'hi');
    expect(host.querySelector('h1').textContent).toContain('DDRS सेवा प्रदाता निर्देशिका');
    expect(host.textContent).toContain('English fallback notice');

    setInputValue(langSelect, 'ta');
    expect(host.querySelector('h1').textContent).toContain('DDRS சேவை வழங்குநர் பட்டியல்');
    expect(host.textContent).toContain('Shown in English');
  });
});
