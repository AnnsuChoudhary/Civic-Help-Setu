// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import SamarthNavigatorPage from './SamarthNavigatorPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');

let host;
let root;

function mountPage(props = {}, initialEntry = '/samarth-navigator') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <LanguageProvider>
          <SamarthNavigatorPage nowDate={FRESH_NOW} {...props} />
        </LanguageProvider>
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
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

describe('SamarthNavigatorPage UI & Accessibility (#3705)', () => {
  beforeEach(() => {
    localStorage.clear();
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

  it('shows sourced district matches with uncertain availability and keyboard focus', () => {
    mountPage();
    const search = host.querySelector('input[type="search"]');
    search.focus();
    act(() => setInputValue(search, 'Cachar'));
    expect(document.activeElement).toBe(search);
    expect(host.textContent).toContain('Deshbandhu Club');
    expect(host.textContent).toContain('undated roster');
    expect(host.textContent).not.toContain('Jan Chetna Sansthan');
    expect(host.querySelector('a[href*="SAMARTH%20vacant.pdf"]')).toBeTruthy();
  });

  it('withholds old listings when offline and stale', () => {
    mountPage({ initialOffline: true, nowDate: new Date('2027-06-01') });
    expect(host.textContent).not.toContain('Deshbandhu Club');
    expect(host.textContent).toContain('Stale');
  });

  it('keeps the guide usable when browser storage is blocked', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('blocked'); });
    mountPage();
    act(() => host.querySelector('button[type="submit"]').click());
    expect(host.textContent).toContain('Browser storage is unavailable');
  });

  it('renders scheme rules, no-vacancy disclaimer, capacity disclosure, and accessible landmarks', () => {
    mountPage();
    expect(host.textContent).toContain('National Trust Samarth Residential & Respite-Care Navigator');
    expect(host.textContent).toContain('No Vacancy or Admission Guarantee');
    expect(host.textContent).toContain('maximum batch of 30');
    expect(host.textContent).toContain('extended limit of 39');
    expect(host.querySelectorAll('button[aria-pressed]').length).toBeGreaterThanOrEqual(7);
    expect(host.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  it('filters rules via category tabs and handles empty directory state with Reset Filters', () => {
    mountPage();
    const capacityTab = Array.from(host.querySelectorAll('button[aria-pressed]')).find((el) =>
      el.textContent.includes('Centre Capacity Disclosure')
    );
    act(() => {
      capacityTab.click();
    });
    expect(capacityTab.getAttribute('aria-pressed')).toBe('true');
    expect(host.textContent).toContain('Capacity and vacancies');

    const searchInput = host.querySelector('input[type="search"]');
    act(() => {
      setInputValue(searchInput, 'zzznonexistentjurisdiction');
    });
    expect(host.textContent).toContain('No matching jurisdiction records found');

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset Filters')
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.textContent).toContain('IN-CENTRAL');
  });

  it('shows offline banner and recovers from failed live snapshot sync', async () => {
    const failingLoader = vi.fn().mockRejectedValue(new Error('Network down'));
    mountPage({ loadDirectorySnapshot: failingLoader, initialOffline: true });

    expect(host.textContent).toContain('You are offline.');

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(host.textContent).toContain('Live directory sync is unavailable');
    expect(host.textContent).toContain('Retry Sync');
  });

  it('blocks PII in search & private notes, and supports export/delete without leaking into share URL', () => {
    mountPage();

    const searchInput = host.querySelector('input[type="search"]');
    act(() => {
      setInputValue(searchInput, '9876543210');
    });
    expect(host.textContent).toContain('Search blocked');

    const textarea = host.querySelector('textarea');
    const saveBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Local Note')
    );

    act(() => {
      setInputValue(textarea, 'Call 9876543210 for slot');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Blocked for family privacy');

    act(() => {
      setInputValue(textarea, 'Ask centre about respite stay duration');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Saved local enquiry note');

    const shareBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Shareable Filter Link')
    );
    act(() => {
      shareBtn.click();
    });
    const shareStatus = Array.from(host.querySelectorAll('[role="status"]')).find((el) =>
      el.textContent.includes('private notes excluded')
    );
    expect(shareStatus).toBeDefined();
    expect(shareStatus.textContent).not.toContain('Ask centre about respite stay duration');

    const exportBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Export Notes (JSON)')
    );
    act(() => {
      exportBtn.click();
    });
    const pre = host.querySelector('pre');
    expect(pre?.textContent).toContain('Ask centre about respite stay duration');

    const deleteAllBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete All Notes')
    );
    act(() => {
      deleteAllBtn.click();
    });
    expect(localStorage.getItem('civicbridge_samarth_care_notes_v1')).toBeNull();
  });

  it('supports Hindi UI labels and shows UntranslatedBadge fallback for Tamil', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    mountPage();
    expect(host.textContent).toContain('नेशनल ट्रस्ट समर्थ आवासीय एवं विश्राम-देखभाल नेविगेटर');
    expect(host.textContent).toContain('Only interface labels are translated.');

    act(() => {
      root.unmount();
    });
    host.remove();

    localStorage.setItem('civicbridge_lang', 'ta');
    mountPage();
    expect(host.textContent).toContain('National Trust Samarth Residential & Respite-Care Navigator');
    expect(host.textContent).toContain('Only interface labels are translated.');
  });
});
