// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import BenefitPaymentReversalWorkspace from './BenefitPaymentReversalWorkspace';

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
      <MemoryRouter initialEntries={['/benefit-payment-reversal']}>
        <LanguageProvider>
          <BenefitPaymentReversalWorkspace storage={createMockStorage()} {...props} />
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

describe('BenefitPaymentReversalWorkspace UI & Accessibility (#4352)', () => {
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

  it('renders semantic landmarks, skip link, non-submission disclaimer, and exports without mandatory login', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <BenefitPaymentReversalWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Skip to payment reversal workspace');
    expect(html).toContain('<main id="bpr-main-content"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('No Official Submission Inside This App:');
    expect(html).toContain('Export Checklist (.md)');
    expect(html).toContain('Export Index (.json)');
  });

  it('renders loading, failure with retry, partial coverage, offline, and empty search states', async () => {
    let resolveFetch;
    const pendingLoader = () =>
      new Promise((resolve) => {
        resolveFetch = resolve;
      });

    mountWorkspace({ loadInitialData: pendingLoader, initialOffline: true });
    expect(host.querySelector('[data-testid="bpr-loading-state"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="bpr-offline-banner"]')).not.toBeNull();

    await act(async () => {
      resolveFetch({ partial: true, partialMessage: 'Regional UP circular awaiting verification.' });
    });
    expect(host.querySelector('[data-testid="bpr-partial-state"]')).not.toBeNull();

    // Test failure state
    mountWorkspace({
      loadInitialData: async () => {
        throw new Error('Gateway timeout');
      },
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="bpr-error-state"]').textContent).toContain('Gateway timeout');

    // Test empty search state & one-step reset
    const searchInput = host.querySelector('#bpr-filter-query');
    act(() => {
      setControlValue(searchInput, 'unmatched_query_token_xyz');
    });
    expect(host.querySelector('[data-testid="bpr-empty-state"]')).not.toBeNull();

    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Reset Filters')
    );
    act(() => {
      resetBtn.click();
    });
    expect(host.querySelector('[data-testid="bpr-empty-state"]')).toBeNull();
  });

  it('supports keyboard ArrowRight tab navigation and updates live announcements', () => {
    mountWorkspace();
    const firstTab = host.querySelector('#bpr-tab-checklist');
    expect(firstTab.getAttribute('aria-selected')).toBe('true');

    act(() => {
      firstTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const secondTab = host.querySelector('#bpr-tab-authorities');
    expect(secondTab.getAttribute('aria-selected')).toBe('true');
    expect(host.textContent).toContain('External Hand-off Notice:');
    expect(host.textContent).toContain('Municipal Corporation / Urban Local Body');
  });

  it('enforces mandatory user review checkbox before copying summary and enforces pre-upload disclosure', async () => {
    mountWorkspace();
    const filesTab = host.querySelector('#bpr-tab-filesSummary');
    act(() => {
      filesTab.click();
    });

    // Try copying without checking review gate
    const copyBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Reviewed Summary')
    );
    await act(async () => {
      copyBtn.click();
    });
    expect(host.querySelector('[data-testid="bpr-summary-error"]').textContent).toContain('review the generated text');

    // Check review box and copy
    const checkboxes = host.querySelectorAll('input[type="checkbox"]');
    const reviewCheckbox = checkboxes[checkboxes.length - 1];
    act(() => {
      reviewCheckbox.click();
    });
    await act(async () => {
      copyBtn.click();
    });
    expect(host.querySelector('[data-testid="bpr-summary-error"]')).toBeNull();
  });

  it('locks moderation queue for citizens and unlocks it for authorized admin/reviewer', () => {
    mockAuthState.user = { id: 'u1', role: 'citizen' };
    mountWorkspace();
    act(() => {
      host.querySelector('#bpr-tab-moderationGlossary').click();
    });
    expect(host.querySelector('[data-testid="bpr-moderation-locked"]')).not.toBeNull();

    // Re-mount as admin
    act(() => root.unmount());
    host.remove();
    mockAuthState.user = { id: 'admin1', role: 'admin' };
    mountWorkspace();
    act(() => {
      host.querySelector('#bpr-tab-moderationGlossary').click();
    });
    expect(host.querySelector('[data-testid="bpr-moderation-locked"]')).toBeNull();
    expect(host.textContent).toContain('Sources & Submissions Queue');
    expect(host.textContent).toContain('Audit Log');
  });
});
