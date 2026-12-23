// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import CaregiverBenefitsDirectory from './CaregiverBenefitsDirectory';
import { CAREGIVER_NOTES_STORAGE_KEY } from '../services/caregiverBenefitsDirectoryService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const REF_DATE = new Date('2026-12-23T12:00:00+05:30');

let host;
let root;

function mountPage(props = {}, initialEntry = '/caregiver-benefits') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory referenceDate={REF_DATE} {...props} />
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

describe('CaregiverBenefitsDirectory UI & Accessibility (#3693, #3713)', () => {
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

  it('renders semantic comparison table, skip links, per-rule provenance, related guides, and unverified transparency in SSR', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/caregiver-benefits']}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory referenceDate={REF_DATE} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('State-Wise Caregiver &amp; Personal Assistance Benefit Directory');
    expect(html).toContain('There is no universal all-India caregiver cash allowance');
    expect(html).toContain('Skip to filters');
    expect(html).toContain('Skip to state comparison');
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('Rule provenance:');
    expect(html).toContain('Not Found / Awaiting Verification');
    expect(html).toContain('Personal Assistance Allowance to Differently Abled Persons with High Support Need');
    expect(html).toContain('/caregiver-checklist');
    expect(html).toContain('/samarth-navigator');
    expect(html).toContain('States &amp; UTs tracked: 36');
  });

  it('shows Hindi UI translations and falls back cleanly to English with UntranslatedBadge in Hindi, Tamil, and Bengali', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    const hiHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/caregiver-benefits']}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory referenceDate={REF_DATE} />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(hiHtml).toContain('राज्य-वार देखभालकर्ता एवं व्यक्तिगत सहायता लाभ निर्देशिका');
    expect(hiHtml).toContain('Service guidance shown in English');
    expect(hiHtml).toContain('Only interface labels are translated. Service guides and official text stay in English.');

    for (const code of ['ta', 'bn']) {
      localStorage.setItem('civicbridge_lang', code);
      const html = renderToStaticMarkup(
        <MemoryRouter initialEntries={['/caregiver-benefits']}>
          <LanguageProvider>
            <CaregiverBenefitsDirectory referenceDate={REF_DATE} />
          </LanguageProvider>
        </MemoryRouter>
      );
      expect(html).toContain('State-Wise Caregiver &amp; Personal Assistance Benefit Directory');
      expect(html).toContain('Service guidance shown in English');
      expect(html).toContain('Only interface labels are translated. Service guides and official text stay in English.');
    }
  });

  it('handles loading, service-unavailable + retry recovery, and offline states', async () => {
    let resolveLoad;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            resolveLoad = () => reject(new Error('Network down'));
          })
      )
      .mockResolvedValueOnce([
        {
          id: 'dl-high-support-financial-assistance',
          jurisdictionCode: 'DL',
          jurisdictionName: 'Delhi',
          jurisdictionType: 'ut',
          schemeName: 'Financial Assistance Scheme for Persons with Benchmark Disabilities having High Support Needs',
          supportCategory: 'high_support_grant',
          status: 'active',
          issuingAuthority: 'Department of Social Welfare, Government of NCT of Delhi',
          officialSourceUrl: 'https://socialwelfare.delhi.gov.in/',
          publicationDate: null,
          publicationBasis: 'Published on Delhi portal.',
          effectiveDate: null,
          lastVerifiedDate: '2026-12-23',
          plainLanguageSummary: 'Delhi high support scheme.',
        },
      ]);

    mountPage({ loadDirectorySnapshot: loader });
    expect(host.querySelector('[aria-busy="true"]')?.textContent).toContain('Loading state-wise caregiver');

    await act(async () => {
      resolveLoad();
    });

    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Live directory sync is temporarily unavailable');
    expect(host.textContent).toContain('DEPwD');
    expect(host.textContent).toContain('The National Trust');

    const retryBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry Sync')
    );
    await act(async () => {
      retryBtn.click();
    });
    expect(host.querySelector('[role="alert"]')).toBeNull();

    await act(async () => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(host.textContent).toContain('Offline mode:');
  });

  it('supports jurisdiction filters, plain-language toggle, compare limits, empty state reset, and PII blocking in search', () => {
    mountPage();

    const plainBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Plain Language:')
    );
    expect(plainBtn?.getAttribute('aria-pressed')).toBe('false');
    act(() => {
      plainBtn.click();
    });
    expect(plainBtn?.getAttribute('aria-pressed')).toBe('true');

    const statusSelect = host.querySelector('#cb-status-select');
    act(() => {
      setInputValue(statusSelect, 'awaiting_verification');
    });
    expect(host.textContent).toContain('Karnataka (KA)');
    expect(host.textContent).toContain('Uttar Pradesh (UP)');

    const searchInput = host.querySelector('#cb-search-input');
    act(() => {
      setInputValue(searchInput, '9876543210');
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Personal identifiers');

    act(() => {
      setInputValue(searchInput, 'NonExistentStateXYZ');
    });
    expect(host.textContent).toContain('No directory records match your current search or filter settings');

    const resetBtn = [...host.querySelectorAll('button')].find(
      (b) => b.textContent.trim() === 'Reset Filters'
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.textContent).toContain('Aswasakiranam Caregiver Pension Scheme');

    // Default has 2 compared (DL, KL); adding 3 more reaches max 4 and raises validation alert
    const addButtons = [...host.querySelectorAll('button')].filter(
      (b) => b.textContent.startsWith('Add ') && b.textContent.endsWith(' to Compare')
    );
    act(() => {
      addButtons[0].click();
      addButtons[1].click();
    });
    act(() => {
      addButtons[2].click();
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('compare up to 4');
  });

  it('enforces private notes boundaries, corrupted storage warning, export, delete, and excludes notes from share links', async () => {
    localStorage.setItem(CAREGIVER_NOTES_STORAGE_KEY, '{broken');
    mountPage();
    expect(host.textContent).toContain('Saved private caregiver notes could not be read');

    const textarea = host.querySelector('#notes-textarea');
    const saveBtn = [...host.querySelectorAll('button')].find(
      (b) => b.textContent.trim() === 'Save Private Note'
    );

    act(() => {
      setInputValue(textarea, 'Aadhaar 1234 5678 9012');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Rejected:');

    act(() => {
      setInputValue(textarea, 'Visit DSWO office on Tuesday morning');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Private note saved locally for DL');

    const shareBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Copy Shareable Filter Link')
    );
    await act(async () => {
      shareBtn.click();
    });
    expect(host.textContent).toContain('private notes excluded');
    expect(host.textContent).not.toContain('/caregiver-benefits?.*Tuesday');

    const exportBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Export Private Notes')
    );
    act(() => {
      exportBtn.click();
    });
    const pre = host.querySelector('pre[aria-label="Exported private notes JSON preview"]');
    expect(pre?.textContent).toContain('Visit DSWO office on Tuesday morning');
    expect(pre?.textContent).toContain('"doNotSharePublicly": true');

    const deleteBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Delete State Note')
    );
    act(() => {
      deleteBtn.click();
    });
    expect(host.textContent).toContain('Deleted local note for DL');
    expect(localStorage.length).toBe(0);
  });

  it('provides high-contrast CSS rules, forced-colors support, and optional Read Aloud speech integration', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'src/pages/CaregiverBenefitsDirectory.css'),
      'utf8'
    );
    expect(css).toContain('html[data-high-contrast=\'true\']');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('overflow-wrap: anywhere');

    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    vi.stubGlobal('speechSynthesis', { speak: speakMock, cancel: cancelMock });
    vi.stubGlobal('SpeechSynthesisUtterance', function MockUtterance(text) {
      this.text = text;
    });

    mountPage();
    const readBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Read Aloud')
    );
    expect(readBtn).toBeTruthy();
    act(() => {
      readBtn.click();
    });
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(readBtn.getAttribute('aria-pressed')).toBe('true');

    act(() => {
      root.unmount();
      root = null;
    });
    vi.unstubAllGlobals();
  });
});
