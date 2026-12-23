// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { AccessibilityProvider } from '../context/AccessibilityContext';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { ThemeProvider } from '../context/ThemeContext';
import { GHARAUNDA_STORAGE_KEY } from '../services/gharaundaGuideStorage';
import GharaundaGuidePage from './GharaundaGuidePage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');

let host;
let root;

function mountPage(props = {}, initialEntry = '/gharaunda-guide') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ThemeProvider>
          <AccessibilityProvider>
            <NetworkProvider>
              <LanguageProvider>
                <GharaundaGuidePage nowDate={FRESH_NOW} {...props} />
              </LanguageProvider>
            </NetworkProvider>
          </AccessibilityProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
  });
}

function setFieldValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('GharaundaGuidePage UI, Accessibility & Privacy (#3706)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-high-contrast');
    document.documentElement.removeAttribute('data-font-scale');
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
    }
    if (host) {
      host.remove();
    }
    vi.restoreAllMocks();
  });

  it('renders scheme rules, published costs, 20/26 capacity cap, official vs unverified separation, and accessibility controls', () => {
    mountPage();
    expect(host.textContent).toContain(
      'National Trust Gharaunda Group-Home Availability & Admission Guide'
    );
    expect(host.textContent).toContain('No Vacancy or Admission Guarantee');
    expect(host.textContent).toContain('20 PwDs');
    expect(host.textContent).toContain('26 PwDs');
    expect(host.textContent).toContain('₹2,90,000');
    expect(host.textContent).toContain('Official Registered Centre References');
    expect(host.textContent).toContain('Unverified Organisations & Unconfirmed State Rosters');
    expect(host.querySelectorAll('.gg-skip-link').length).toBeGreaterThanOrEqual(5);
    expect(host.querySelectorAll('[role="tab"]').length).toBeGreaterThanOrEqual(8);
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();

    // High contrast & font scale toggles update document accessibility attributes
    const contrastBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('High Contrast')
    );
    const textSizeBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Text Size')
    );
    act(() => {
      contrastBtn.click();
      textSizeBtn.click();
    });
    expect(document.documentElement.getAttribute('data-high-contrast')).toBe('true');
    expect(document.documentElement.getAttribute('data-font-scale')).toBe('large');
  });

  it('filters rules via category tabs, supports under-18 Samarth redirect, and recovers from empty directory search', () => {
    mountPage();
    const costTab = Array.from(host.querySelectorAll('[role="tab"]')).find((el) =>
      el.textContent.includes('Published Costs & Fees')
    );
    act(() => {
      costTab.click();
    });
    expect(costTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('Published National Trust Funding Norms');

    // Selecting under 18 in readiness check shows Samarth redirect guidance
    const ageSelect = host.querySelector('#gg-prep-age');
    act(() => {
      setFieldValue(ageSelect, 'under_18');
    });
    expect(host.textContent).toContain('Gharaunda Is for Adults (18+)');

    // Empty state + Reset Filters recovery
    const searchInput = host.querySelector('#gg-search-input');
    act(() => {
      setFieldValue(searchInput, 'zzznonexistentgharaunda');
    });
    expect(host.textContent).toContain('No matching Gharaunda listings');

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset Filters')
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.textContent).toContain('IN-CENTRAL');
  });

  it('shows loading state, offline notice, and recovers from failed live snapshot sync', async () => {
    const failingLoader = vi.fn().mockRejectedValue(new Error('Network down'));
    mountPage({ loadDirectorySnapshot: failingLoader, initialOffline: true });

    expect(host.textContent).toContain('Loading Gharaunda directory');
    expect(host.textContent).toContain('You are offline.');

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(host.textContent).toContain('Live Gharaunda directory sync is unavailable');
    expect(host.textContent).toContain('Retry Sync');
  });

  it('validates and records outdated or inaccessible listing reports transparently', async () => {
    const onSubmitListingReport = vi.fn().mockResolvedValue(undefined);
    mountPage({ onSubmitListingReport });

    const submitBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Submit Listing Report')
    );
    const summaryEl = host.querySelector('#gg-rep-summary');
    const noUrlCheckbox = host.querySelector('#gg-rep-no-url');

    // PII should be blocked in listing reports
    act(() => {
      setFieldValue(summaryEl, 'Call 9876543210 because gate has steps');
      noUrlCheckbox.click();
    });
    await act(async () => {
      submitBtn.click();
    });
    expect(host.textContent).toContain('Privacy block');
    expect(onSubmitListingReport).not.toHaveBeenCalled();

    // Valid accessibility barrier report succeeds and shows in queue
    act(() => {
      setFieldValue(
        summaryEl,
        'Main entrance has stairs with no ramp and inaccessible ground-floor toilet.'
      );
    });
    await act(async () => {
      submitBtn.click();
    });
    expect(onSubmitListingReport).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Submitted Listing Reports Queue (1)');
    expect(host.textContent).toContain('Awaiting Verification');

    const deleteRepBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete Report')
    );
    act(() => {
      deleteRepBtn.click();
    });
    expect(host.textContent).not.toContain('Submitted Listing Reports Queue');
  });

  it('enforces consent-gated storage, PII blocking, share link exclusion, JSON export, and full deletion', async () => {
    mountPage();

    const searchInput = host.querySelector('#gg-search-input');
    act(() => {
      setFieldValue(searchInput, '9876543210');
    });
    expect(host.textContent).toContain('Search blocked');

    const noteTextarea = host.querySelector('#gg-note-text');
    const saveBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Local Note')
    );
    const consentCheckbox = host.querySelector('#gg-storage-consent');

    // Blocked without consent
    act(() => {
      setFieldValue(noteTextarea, 'Check 10-year lease proof');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Enable local browser storage consent');

    // Enable consent, test PII block, then save valid note
    act(() => {
      consentCheckbox.click();
    });
    act(() => {
      setFieldValue(noteTextarea, 'Call 9876543210');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Blocked for family privacy');

    act(() => {
      setFieldValue(noteTextarea, 'Confirm 10-year lease and Therapist assessment');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Saved local family/guardian note');

    const shareBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Shareable Filter Link')
    );
    await act(async () => {
      shareBtn.click();
    });
    const shareStatus = Array.from(host.querySelectorAll('[role="status"]')).find((el) =>
      el.textContent.includes('private notes')
    );
    expect(shareStatus).toBeDefined();
    expect(shareStatus.textContent).not.toContain('Confirm 10-year lease');

    const exportBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Export Local Data (JSON)')
    );
    act(() => {
      exportBtn.click();
    });
    expect(host.querySelector('pre')?.textContent).toContain('Confirm 10-year lease');

    const deleteAllBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete All Data')
    );
    act(() => {
      deleteAllBtn.click();
    });
    expect(localStorage.getItem(GHARAUNDA_STORAGE_KEY)).toBeNull();
  });

  it('supports Hindi translations and clear English fallback badge for Tamil', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    mountPage();
    expect(host.textContent).toContain(
      'नेशनल ट्रस्ट घरौंदा समूह-गृह उपलब्धता एवं प्रवेश मार्गदर्शिका'
    );
    expect(host.textContent).toContain('Only interface labels are translated.');

    act(() => {
      root.unmount();
    });
    host.remove();

    localStorage.setItem('civicbridge_lang', 'ta');
    mountPage();
    expect(host.textContent).toContain(
      'National Trust Gharaunda Group-Home Availability & Admission Guide'
    );
    expect(host.textContent).toContain('Translation unavailable for "ta"');
    expect(host.textContent).toContain('Only interface labels are translated.');
  });
});
