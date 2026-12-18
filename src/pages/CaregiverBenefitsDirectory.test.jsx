// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import CaregiverBenefitsDirectory from './CaregiverBenefitsDirectory';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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
          <CaregiverBenefitsDirectory {...props} />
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

describe('CaregiverBenefitsDirectory UI & Accessibility (#3693)', () => {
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

  it('renders semantic comparison table, provenance, and unverified transparency in SSR', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/caregiver-benefits']}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('State-Wise Caregiver &amp; Personal Assistance Benefit Directory');
    expect(html).toContain('There is no universal all-India caregiver cash allowance');
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('Awaiting Verification');
    expect(html).toContain('Official Source');
    expect(html).toContain('Last Verified');
  });

  it('shows Hindi UI translations and falls back cleanly to English with UntranslatedBadge in Tamil', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    const hiHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/caregiver-benefits']}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(hiHtml).toContain('राज्य-वार देखभालकर्ता एवं व्यक्तिगत सहायता लाभ निर्देशिका');
    expect(hiHtml).toContain('English only, not translated');

    localStorage.setItem('civicbridge_lang', 'ta');
    const taHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/caregiver-benefits']}>
        <LanguageProvider>
          <CaregiverBenefitsDirectory />
        </LanguageProvider>
      </MemoryRouter>
    );
    // Tamil lacks caregiverBenefits keys, so it falls back cleanly to English + shows fallback note
    expect(taHtml).toContain('State-Wise Caregiver &amp; Personal Assistance Benefit Directory');
    expect(taHtml).toContain('Only interface labels are translated. Service guides and official text stay in English.');
  });

  it('handles loading, service-unavailable + retry recovery, and offline states', async () => {
    let resolveLoad;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve, reject) => {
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
          lastVerifiedDate: '2026-12-18',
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

    // Retry Sync clears error alert
    const retryBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry Sync')
    );
    await act(async () => {
      retryBtn.click();
    });
    expect(host.querySelector('[role="alert"]')).toBeNull();

    // Trigger offline event
    await act(async () => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(host.textContent).toContain('Offline mode:');
  });

  it('shows empty filter state with reset recovery and rejects PII in search', () => {
    mountPage();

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
  });

  it('enforces private notes boundaries, export, delete, and excludes notes from share links', () => {
    mountPage();

    const textarea = host.querySelector('#notes-textarea');
    const saveBtn = [...host.querySelectorAll('button')].find(
      (b) => b.textContent.trim() === 'Save Private Note'
    );

    // Reject PII in private note
    act(() => {
      setInputValue(textarea, 'Aadhaar 1234 5678 9012');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Rejected:');

    // Save clean note
    act(() => {
      setInputValue(textarea, 'Visit DSWO office on Tuesday morning');
    });
    act(() => {
      saveBtn.click();
    });
    expect(host.textContent).toContain('Private note saved locally for DL');

    // Shareable link must NOT contain the private note
    const shareBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Copy Shareable Filter Link')
    );
    act(() => {
      shareBtn.click();
    });
    expect(host.textContent).toContain('private notes excluded');
    expect(host.textContent).not.toContain('/caregiver-benefits?.*Tuesday');

    // Export preview
    const exportBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Export Private Notes')
    );
    act(() => {
      exportBtn.click();
    });
    const pre = host.querySelector('pre[aria-label="Exported private notes JSON preview"]');
    expect(pre?.textContent).toContain('Visit DSWO office on Tuesday morning');
    expect(pre?.textContent).toContain('"doNotSharePublicly": true');

    // Delete note
    const deleteBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Delete State Note')
    );
    act(() => {
      deleteBtn.click();
    });
    expect(host.textContent).toContain('Deleted local note for DL');
    expect(localStorage.length).toBe(0);
  });
});
