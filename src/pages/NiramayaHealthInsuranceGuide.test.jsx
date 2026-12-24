// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AccessibilityProvider } from '../context/AccessibilityContext';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { ThemeProvider } from '../context/ThemeContext';
import { LANGUAGE_KEY } from '../utils/languagePreference';
import NiramayaHealthInsuranceGuide from './NiramayaHealthInsuranceGuide';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const setFieldValue = async (el, value) => {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

const renderGuide = async (props = {}, initialRoute = '/niramaya-guide') => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ThemeProvider>
          <AccessibilityProvider>
            <NetworkProvider>
              <LanguageProvider>
                <NiramayaHealthInsuranceGuide referenceDate="2026-12-23" {...props} />
              </LanguageProvider>
            </NetworkProvider>
          </AccessibilityProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
  });
};

describe('NiramayaHealthInsuranceGuide', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    container = null;
    root = null;
  });

  it('renders landmarks, skip links, non-guarantee disclaimer, and coverage table', async () => {
    await renderGuide();
    expect(container.querySelector('main')).not.toBeNull();
    expect(container.querySelectorAll('.niramaya-skip-link').length).toBeGreaterThanOrEqual(4);
    expect(container.textContent).toContain('does not enrol beneficiaries, process insurance claims, or promise reimbursement');
    expect(container.querySelectorAll('th[scope="col"]').length).toBe(3);
  });

  it('validates eligibility form and shows accessible status results', async () => {
    await renderGuide();
    const form = container.querySelector('#niramaya-eligibility form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.querySelector('.niramaya-alert[role="alert"]')?.textContent).toContain(
      'Select a disability category'
    );

    const catSelect = container.querySelector('#niramaya-disability-category');
    const udidSelect = container.querySelector('#niramaya-udid-status');
    expect(container.querySelector('#niramaya-income-tier')).toBeNull();
    await setFieldValue(catSelect, 'autism');
    await setFieldValue(udidSelect, 'yes');

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    const result = container.querySelector('.niramaya-result-box[role="status"]');
    expect(result?.textContent).toContain('Potentially eligible');
    expect(result?.textContent).not.toContain('₹');
  });

  it('supports empty state recovery, loading, offline, and service-unavailable states', async () => {
    await renderGuide({ loadingOverride: true, offlineOverride: true, serviceUnavailableOverride: true });
    expect(container.textContent).toContain('Loading Niramaya scheme rules');
    expect(container.textContent).toContain('Offline mode:');
    expect(container.textContent).toContain('Live portal sync unavailable:');

    const searchInput = container.querySelector('#niramaya-filter-query');
    await setFieldValue(searchInput, 'zzzznonexistentterm');
    expect(container.textContent).toContain('No matching Niramaya rules found');

    const resetBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset all filters')
    );
    await act(async () => {
      resetBtn.click();
    });
    expect(container.textContent).toContain('Eligible Disability Categories');
  });

  it('shows language fallback notice for non-English locales', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'hi');
    await renderGuide();
    expect(container.textContent).toContain('Language fallback active (hi)');
  });

  it('persists checklist ticks and rejects PII in local progress notes', async () => {
    await renderGuide();
    const firstCheckbox = container.querySelector('#check-claim_form_part_a');
    await act(async () => {
      firstCheckbox.click();
    });
    expect(container.textContent).toContain('1 of 9 ready');

    const textarea = container.querySelector('#niramaya-private-note');
    await setFieldValue(textarea, 'Call 9876543210');
    const notesForm = container.querySelector('#niramaya-notes form');
    await act(async () => {
      notesForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.querySelector('#niramaya-notes .niramaya-alert[role="alert"]')?.textContent).toContain(
      'Do not store Aadhaar, UDID numbers, phone numbers'
    );

    await setFieldValue(textarea, 'Need fresh 6-month prescription.');
    await act(async () => {
      notesForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.textContent).toContain('Private progress notes saved locally');

    const deleteBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete all local notes')
    );
    await act(async () => {
      deleteBtn.click();
    });
    expect(container.textContent).toContain('Deleted all local Niramaya progress notes');
  });

  it('hides stale limits, clinical paperwork and time-sensitive steps', async () => {
    await renderGuide({ referenceDate: '2027-07-01' });
    expect(container.textContent).toContain('Chart withheld');
    expect(container.textContent).not.toContain('₹');
    expect(container.textContent).not.toContain('30 days');
    expect(container.querySelector('#check-claim_form_part_a')).toBeNull();
  });

  it('keeps unsaved drafts out of checklist persistence', async () => {
    await renderGuide();
    const draft = container.querySelector('#niramaya-private-note');
    await setFieldValue(draft, 'Private draft');
    await act(async () => container.querySelector('#check-claim_form_part_a').click());
    expect(window.localStorage.getItem('civic_niramaya_guide_notes_v1')).not.toContain('Private draft');
    expect(draft.value).toBe('Private draft');
    expect(container.querySelector('#niramaya-coverage a').href).toContain('.pdf#page=9');
  });
});
