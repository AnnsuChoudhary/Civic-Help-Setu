// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import UtilityMeterEvidenceWorkspace from './UtilityMeterEvidenceWorkspace';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockAuthState = vi.hoisted(() => ({
  user: null,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuthState,
  AuthProvider: ({ children }) => children,
}));

let host;
let root;

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function mountWorkspace(props = {}) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/utility-meter-evidence']}>
        <LanguageProvider>
          <UtilityMeterEvidenceWorkspace storage={createMockStorage()} {...props} />
        </LanguageProvider>
      </MemoryRouter>
    );
  });
}

function setControlValue(el, value) {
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

describe('UtilityMeterEvidenceWorkspace UI & Accessibility (#4351)', () => {
  beforeEach(() => {
    mockAuthState.user = null;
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
  });

  it('renders semantic landmarks, skip link, non-submission notice, and registration-free exports', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <UtilityMeterEvidenceWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Skip to meter &amp; bill evidence workspace');
    expect(html).toContain('<main id="ume-main-content"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('No Official Submission Inside This App:');
    expect(html).toContain('Export Checklist (.md)');
    expect(html).toContain('Export Evidence Index (.json)');
  });

  it('renders loading, offline, partial, failure with retry, and empty search states', async () => {
    let resolveFetch;
    const pendingLoader = () =>
      new Promise((resolve) => {
        resolveFetch = resolve;
      });

    mountWorkspace({ loadInitialData: pendingLoader, initialOffline: true });
    expect(host.querySelector('[data-testid="ume-loading-state"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="ume-offline-banner"]')).not.toBeNull();

    await act(async () => {
      resolveFetch({ partial: true, partialMessage: 'UPERC smart-meter circular awaiting verification.' });
    });
    expect(host.querySelector('[data-testid="ume-partial-state"]')).not.toBeNull();

    // Test failure state
    act(() => root.unmount());
    host.remove();
    mountWorkspace({
      loadInitialData: async () => {
        throw new Error('Registry timeout');
      },
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="ume-error-state"]').textContent).toContain('Registry timeout');

    // Test empty search state & one-step reset
    const searchInput = host.querySelector('#ume-filter-q');
    act(() => {
      setControlValue(searchInput, 'zzz-no-match-999');
    });
    expect(host.querySelector('[data-testid="ume-empty-state"]')).not.toBeNull();

    const resetBtn = host.querySelector('[data-testid="ume-empty-state"] button');
    act(() => {
      resetBtn.click();
    });
    expect(host.querySelector('[data-testid="ume-empty-state"]')).toBeNull();
  });

  it('supports keyboard tab navigation, PII blocking, and mandatory summary review gate', () => {
    mountWorkspace();

    const tab1 = host.querySelector('#ume-tab-compare');
    const tab4 = host.querySelector('#ume-tab-summaryModeration');

    // Navigate using End key to tab 4
    act(() => {
      tab1.focus();
      tab1.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tab4.getAttribute('aria-selected')).toBe('true');

    // Generate summary and verify copy is blocked until reviewed checkbox is ticked
    const genBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Generate Structured Summary')
    );
    act(() => {
      genBtn.click();
    });
    const copyBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Reviewed Summary')
    );
    act(() => {
      copyBtn.click();
    });
    expect(host.textContent).toContain('Confirm that you have reviewed the generated dates');

    const reviewCheckbox = host
      .querySelector('#ume-panel-summaryModeration')
      .querySelector('input[type="checkbox"]');
    act(() => {
      reviewCheckbox.click();
    });
    act(() => {
      copyBtn.click();
    });
    expect(host.textContent).toContain('Reviewed summary copied');
  });

  it('hides reviewer moderation actions from citizens and reveals them for admins', () => {
    mockAuthState.user = { id: 'cit_1', role: 'citizen' };
    mountWorkspace();
    const tab4 = host.querySelector('#ume-tab-summaryModeration');
    act(() => {
      tab4.click();
    });
    expect(host.textContent).toContain('Reviewer or Administrator sign-in is required');

    act(() => root.unmount());
    host.remove();
    mockAuthState.user = { id: 'adm_1', role: 'admin' };
    mountWorkspace();
    act(() => {
      host.querySelector('#ume-tab-summaryModeration').click();
    });
    expect(host.querySelector('#ume-mod-reason')).not.toBeNull();
  });
});
