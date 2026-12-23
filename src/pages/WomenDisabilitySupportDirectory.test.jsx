// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AccessibilityProvider } from '../context/AccessibilityContext';
import { NetworkProvider } from '../context/NetworkContext';
import WomenDisabilitySupportDirectory from './WomenDisabilitySupportDirectory';
import { WOMEN_DISABILITY_SUPPORT_RECORDS } from '../data/womenDisabilitySupportDirectory';
import { LANGUAGE_KEY } from '../utils/languagePreference';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const setInputValue = async (el, value) => {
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

const renderPage = async (props = {}, initialRoute = '/women-disability-support') => {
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
                <WomenDisabilitySupportDirectory
                  referenceDate="2026-12-18"
                  {...props}
                />
              </LanguageProvider>
            </NetworkProvider>
          </AccessibilityProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
  });
};

describe('WomenDisabilitySupportDirectory integration & accessibility flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    container?.remove();
    container = null;
    root = null;
    vi.restoreAllMocks();
  });

  it('renders separate tracks, all lifecycle statuses, provenance fields, and accessible controls', async () => {
    await renderPage();

    expect(container.querySelector('#wds-disability-specific-section')).not.toBeNull();
    expect(container.querySelector('#wds-general-women-section')).not.toBeNull();
    expect(container.textContent).toContain('Disability-specific benefits & facilities');
    expect(container.textContent).toContain('General women schemes & services (inclusive of disabled applicants)');
    expect(container.textContent).toContain('Expired');
    expect(container.textContent).toContain('Paused');
    expect(container.textContent).toContain('Unavailable');
    expect(container.textContent).toContain('Unverified / Awaiting verification');
    expect(container.textContent).toContain('Stale source');
    expect(container.textContent).toContain('Issuing authority:');
    expect(container.textContent).toContain('Last verified:');
    expect(container.textContent).toContain('Rule source');
    expect(container.textContent).toContain('(opens in a new tab)');
    expect(container.querySelector('a[href="/niramaya-guide"]')).not.toBeNull();

    const nhfdcCard = container.querySelector('[data-testid="support-card-nhfdc-swavalamban-livelihood-women"]');
    expect(nhfdcCard.textContent).toContain('Cautioned / withheld: source verification is stale (>180 days)');
  });

  it('filters by state jurisdiction, surfaces unverified state-coverage notice, and validates age input', async () => {
    await renderPage();

    const stateSelect = container.querySelector('#wds-state');
    await setInputValue(stateSelect, 'Tamil Nadu');

    expect(container.querySelector('[data-testid="support-card-state-tamil-nadu-differently-abled-assistance"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="support-card-state-uttar-pradesh-divyangjan-pension"]')).toBeNull();

    await setInputValue(stateSelect, 'Kerala');
    expect(container.textContent).toContain('State coverage note (Kerala)');

    const ageInput = container.querySelector('#wds-age-input');
    await setInputValue(ageInput, '150');
    const ageError = container.querySelector('#wds-age-error');
    expect(ageError).not.toBeNull();
    expect(ageError.getAttribute('role')).toBe('alert');
    expect(ageInput.getAttribute('aria-invalid')).toBe('true');
  });

  it('detects duplicate-benefit overlaps when user selects conflicting schemes', async () => {
    await renderPage();

    const sakshamCard = container.querySelector('[data-testid="support-card-aicte-saksham-specially-abled"]');
    const pragatiCard = container.querySelector('[data-testid="support-card-aicte-pragati-girl-students"]');
    const sakshamBtn = Array.from(sakshamCard.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Compare for duplicate-benefit check')
    );
    const pragatiBtn = Array.from(pragatiCard.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Compare for duplicate-benefit check')
    );

    await act(async () => {
      sakshamBtn.click();
      pragatiBtn.click();
    });

    const checker = container.querySelector('#wds-duplicate-checker');
    expect(checker.textContent).toContain('Potential duplicate-benefit overlap detected');
    expect(checker.textContent).toContain('AICTE Saksham');
    expect(checker.textContent).toContain('AICTE Pragati');
    expect(checker.textContent).toContain('Source rule');
  });

  it('enforces PII privacy boundary in search, share link, and private notes, and supports delete/export', async () => {
    await renderPage();

    const searchInput = container.querySelector('#wds-search');
    await setInputValue(searchInput, '9876543210');
    expect(container.textContent).toContain('Sensitive text was blocked');
    expect(searchInput.value).toBe('');

    const card = container.querySelector('[data-testid="support-card-depwd-post-matric-scholarship-swd"]');
    const noteToggle = Array.from(card.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Private application note')
    );
    await act(async () => {
      noteToggle.click();
    });

    const textarea = container.querySelector('#note-text-depwd-post-matric-scholarship-swd');
    await setInputValue(textarea, 'My email is test@example.com');
    const saveBtn = Array.from(card.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save private note')
    );
    await act(async () => {
      saveBtn.click();
    });
    expect(card.textContent).toContain('Do not enter Aadhaar, PAN, UDID numbers');

    await setInputValue(textarea, 'Verify NSP portal opening in July');
    await act(async () => {
      saveBtn.click();
    });
    expect(container.textContent).toContain('Private application note saved locally');

    const shareBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy safe filter link')
    );
    await act(async () => {
      shareBtn.click();
    });
    expect(container.textContent).toContain('private application notes and checklists');

    const exportBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Export private notes (JSON)')
    );
    await act(async () => {
      exportBtn.click();
    });
    expect(container.textContent).toContain('Private notes exported as JSON');
    const preview = container.querySelector('pre[aria-label="Exported private notes JSON preview"]');
    expect(preview).not.toBeNull();
    expect(preview.textContent).toContain('Verify NSP portal opening in July');

    const deleteAllBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Delete all saved notes')
    );
    await act(async () => {
      deleteAllBtn.click();
    });
    expect(container.textContent).toContain('All saved application notes deleted');
    expect(container.querySelector('pre[aria-label="Exported private notes JSON preview"]')).toBeNull();
  });

  it('renders loading, service-unavailable with retry recovery, empty, offline, and language fallback states', async () => {
    await renderPage({ initialDirectoryState: 'loading' });
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.textContent).toContain('Loading financial support directory');

    await act(async () => root.unmount());
    container.remove();

    const loadRecords = vi.fn().mockResolvedValueOnce(WOMEN_DISABILITY_SUPPORT_RECORDS);
    await renderPage({ initialDirectoryState: 'error', loadRecords });
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.textContent).toContain('Directory service temporarily unavailable');
    expect(container.textContent).toContain('National Scholarship Portal');

    const retryBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Retry loading directory')
    );
    await act(async () => {
      retryBtn.click();
    });
    expect(loadRecords).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-testid="support-card-depwd-post-matric-scholarship-swd"]')).not.toBeNull();

    await act(async () => root.unmount());
    container.remove();

    await renderPage({ offlineOverride: true }, '/women-disability-support?q=nonexistenttermxyz');
    expect(container.textContent).toContain('Offline mode:');
    expect(container.textContent).toContain('No matching schemes or facilities in this view');

    await act(async () => root.unmount());
    container.remove();

    localStorage.setItem(LANGUAGE_KEY, 'ta');
    await renderPage();
    expect(container.textContent).toContain('Service guidance shown in English');
    expect(container.textContent).toContain('Only interface labels are translated');
    expect(container.textContent).toContain('Shown in English (official translation unavailable in selected language).');
  });

  it('surfaces corrupted local notes error and supports one-click recovery', async () => {
    localStorage.setItem('civic_women_disability_support_notes_v1', '{invalid-json');
    await renderPage();

    expect(container.textContent).toContain('corrupted and could not be read');
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Clear corrupted local notes')
    );
    expect(clearBtn).not.toBeNull();

    await act(async () => {
      clearBtn.click();
    });
    expect(container.textContent).toContain('All saved application notes deleted');
  });
});
