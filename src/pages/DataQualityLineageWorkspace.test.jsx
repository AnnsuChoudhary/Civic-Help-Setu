// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { LanguageProvider } from '../context/LanguageContext';
import DataQualityLineageWorkspace from './DataQualityLineageWorkspace';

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
      <MemoryRouter initialEntries={['/data-quality-lineage']}>
        <LanguageProvider>
          <DataQualityLineageWorkspace storage={createMockStorage()} {...props} />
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

describe('DataQualityLineageWorkspace UI & Accessibility (#4906)', () => {
  beforeEach(() => {
    mockAuthState.user = null;
    vi.stubGlobal('localStorage', createMockStorage());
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
    vi.unstubAllGlobals();
  });

  it('renders semantic landmarks, provenance details, non-endorsement notice, and registration-free exports', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <DataQualityLineageWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Skip to public data quality workspace');
    expect(html).toContain('<main id="chs-dqp-main"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Read-Only Source Provenance &amp; Non-Endorsement Guarantee');
    expect(html).toContain('never automatically labelled as fraud or misconduct');
    expect(html).toContain('GODL-India');
    expect(html).toContain('Validation Report (.json)');
    expect(html).toContain('Evidence Bundle (.md)');
  });

  it('renders loading, offline, partial, failure with retry, and empty filter states', async () => {
    let resolveFetch;
    const pendingLoader = () =>
      new Promise((resolve) => {
        resolveFetch = resolve;
      });

    mountWorkspace({ loadInitialData: pendingLoader, initialOffline: true });
    expect(host.querySelector('[data-testid="chs-dqp-loading"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="chs-dqp-offline-banner"]')).not.toBeNull();

    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      resolveFetch({ partial: true, partialMessage: 'Mirror snapshot pending refresh.' });
    });
    expect(host.querySelector('[data-testid="chs-dqp-partial-banner"]')).not.toBeNull();

    act(() => root.unmount());
    host.remove();
    mountWorkspace({
      loadInitialData: async () => {
        throw new Error('Upstream catalogue timeout');
      },
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="chs-dqp-failure-banner"]')).not.toBeNull();

    act(() => root.unmount());
    host.remove();
    mountWorkspace();
    const searchInput = host.querySelector('#chs-dqp-search-q');
    act(() => {
      setControlValue(searchInput, 'zzzz-nonexistent-dataset');
    });
    expect(host.querySelector('[data-testid="chs-dqp-empty-state"]')).not.toBeNull();

    const resetBtn = host.querySelector('[data-testid="chs-dqp-reset-filters"]');
    act(() => {
      resetBtn.click();
    });
    expect(host.querySelector('[data-testid="chs-dqp-empty-state"]')).toBeNull();
    expect(host.querySelector('[data-testid="chs-dqp-live-region"]').textContent).toContain('reset');
  });

  it('supports keyboard tab navigation, validation visual summaries, version comparison, PII blocking, and review gate', () => {
    mountWorkspace();
    const tabs = host.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(4);

    // Tab 2: Validation & Visual Summaries
    act(() => {
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('[data-testid="chs-dqp-visual-summary"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="chs-dqp-confirmed-errors-panel"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="chs-dqp-anomalies-panel"]')).not.toBeNull();

    // Tab 3: Version Lineage & Comparison
    act(() => {
      tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('[data-testid="chs-dqp-version-comparison"]')).not.toBeNull();

    // End key -> Tab 4: Correction Prep & Governance
    act(() => {
      tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tabs[3].getAttribute('aria-selected')).toBe('true');

    const copyBtn = host.querySelector('[data-testid="chs-dqp-copy-notice"]');
    const printBtn = host.querySelector('[data-testid="chs-dqp-print-notice"]');
    expect(copyBtn.disabled).toBe(true);
    expect(printBtn.disabled).toBe(true);

    const reviewCheckbox = host.querySelector('[data-testid="chs-dqp-review-confirm"]');
    act(() => {
      reviewCheckbox.click();
    });
    expect(copyBtn.disabled).toBe(false);
    expect(printBtn.disabled).toBe(false);

    // PII input triggers real-time alert and disables export/copy
    const summaryInput = host.querySelector('#chs-dqp-corr-summary');
    act(() => {
      setControlValue(summaryInput, 'Citizen phone 9876543210 reported error');
    });
    expect(host.querySelector('[data-testid="chs-dqp-pii-alert"]')).not.toBeNull();
    expect(copyBtn.disabled).toBe(true);
  });

  it('shows governance moderation panel only for admin/reviewer, warns on unofficial translations, and satisfies responsive CSS rules', () => {
    mountWorkspace();
    act(() => host.querySelector('#chs-dqp-tab-correction').click());
    expect(host.querySelector('[data-testid="chs-dqp-moderation-panel"]')).toBeNull();

    act(() => root.unmount());
    host.remove();
    mockAuthState.user = { id: 'adm-1', role: 'admin', username: 'Admin' };
    mountWorkspace();
    act(() => host.querySelector('#chs-dqp-tab-correction').click());
    expect(host.querySelector('[data-testid="chs-dqp-moderation-panel"]')).not.toBeNull();

    const storageWithHi = createMockStorage();
    storageWithHi.setItem('civicbridge_lang', 'hi');
    vi.stubGlobal('localStorage', storageWithHi);
    const hiHtml = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <DataQualityLineageWorkspace storage={storageWithHi} />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(hiHtml).toContain('Unofficial UI translation active (hi)');
    expect(hiHtml).toContain('Service guidance shown in English');

    const css = readFileSync(path.resolve('src/pages/DataQualityLineageWorkspace.css'), 'utf8');
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('@media print');
  });
});
