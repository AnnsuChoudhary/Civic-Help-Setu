// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import UnclaimedPropertyGuidePage from './UnclaimedPropertyGuidePage.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

function setNativeValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

describe('UnclaimedPropertyGuidePage (#3822)', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.stubGlobal('localStorage', createMockStorage());
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  const flushAsync = async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
    });
  };

  const renderGuide = async ({ fetchImpl, storage = createMockStorage() } = {}) => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/unclaimed-property-guide']}>
          <NetworkProvider>
            <LanguageProvider>
              <UnclaimedPropertyGuidePage
                fetchImpl={fetchImpl}
                storage={storage}
                referenceDate={new Date('2026-12-19T00:00:00Z')}
              />
            </LanguageProvider>
          </NetworkProvider>
        </MemoryRouter>
      );
    });
    await flushAsync();
  };

  it('handles failed lookups gracefully with error alert and bundled fallback records', async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error('Network down'));
    await renderGuide({ fetchImpl: failingFetch });

    const alerts = [...container.querySelectorAll('[role="alert"]')].map((el) => el.textContent);
    expect(alerts.some((t) => /lookup failed/i.test(t))).toBe(true);
    expect(container.textContent).toContain('RBI UDGAM Centralised Portal');
  });

  it('switches to immovable property, shows Tamil Nadu duplicate & conflict warnings, and blocks PII in notes', async () => {
    const store = createMockStorage();
    await renderGuide({ fetchImpl: null, storage: store });

    // Switch category to immovable_property
    const categorySelect = container.querySelector('#upg-category-select');
    await act(async () => {
      setNativeValue(categorySelect, 'immovable_property');
    });

    const stateSelect = container.querySelector('#upg-state-select');
    await act(async () => {
      setNativeValue(stateSelect, 'Tamil Nadu');
    });
    await flushAsync();

    expect(container.textContent).toContain('Conflicting Official Notices');
    expect(container.textContent).toContain('Duplicate notice record detected');

    // Attempt to save Aadhaar in private note -> rejected
    const noteArea = container.querySelector('#upg-private-note');
    await act(async () => {
      setNativeValue(noteArea, 'Aadhaar 1234 5678 9012');
    });
    const saveBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save Private Note Locally')
    );
    await act(async () => {
      saveBtn.click();
    });
    expect(container.textContent).toContain('12-digit Aadhaar numbers are prohibited');
  });

  it('runs anti-scam check, supports low-bandwidth toggle, and previews separated printable case summary', async () => {
    await renderGuide({ fetchImpl: null });

    const lowBwBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Low-Bandwidth Text View')
    );
    await act(async () => {
      lowBwBtn.click();
    });
    expect(lowBwBtn.getAttribute('aria-pressed')).toBe('true');

    const scamUrlInput = container.querySelector('#upg-scam-url');
    await act(async () => {
      setNativeValue(scamUrlInput, 'https://fake-udgam.example.com/claim');
    });
    const scamBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Run Anti-Scam Check')
    );
    await act(async () => {
      scamBtn.click();
    });
    expect(container.textContent).toContain('Outside Official Government / Regulator Domains');

    const previewBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Preview Case Summary')
    );
    await act(async () => {
      previewBtn.click();
    });
    expect(container.textContent).toContain('SECTION 2: OFFICIAL DATED SOURCE RECORDS');
    expect(container.textContent).toContain('SECTION 3: USER-SUBMITTED OBSERVATIONS & CHECKLIST (UNVERIFIED)');
  });
});
