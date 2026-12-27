// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { NetworkProvider } from '../../context/NetworkContext';
import Navigator from './Navigator';
import AnganwadiSourceReviewQueue from './AnganwadiSourceReviewQueue';

const mockAuth = vi.hoisted(() => ({
  user: null,
  getSessionToken: vi.fn(async () => null),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockAuth,
  useOptionalAuth: () => mockAuth,
  AuthProvider: ({ children }) => children,
}));

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <LanguageProvider>
        <NetworkProvider>
          <Navigator skipLiveFetch {...props} />
        </NetworkProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('Anganwadi Supply Navigator — integration, accessibility & recovery states', () => {
  let root;

  beforeEach(() => {
    mockAuth.user = null;
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    if (typeof localStorage !== 'undefined') localStorage.clear();
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it('renders single h1, non-submission/zero-child-PII notices, keyboard tablist, and external link disclosure', () => {
    const html = renderStatic({ initialTab: 'builder' });
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Anganwadi Service Delivery &amp; Nutrition Supply Monitoring Navigator');
    expect(html).toContain('does NOT submit complaints');
    expect(html).toContain('Zero child-health or personal data');
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) || []).length).toBe(4);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('leaves Civic Help Setu');
    expect(html).toContain('Reported observation (not a verified finding)');
  });

  it('pairs form labels cleanly and preserves separated source cards & appeal form on Sources tab', () => {
    const htmlBuilder = renderStatic({ initialTab: 'builder' });
    for (const id of [
      'awc-issue-type',
      'awc-state',
      'awc-beneficiary-group',
      'awc-schedule-source',
      'awc-observed-status',
      'awc-centre-account',
      'awc-observation-date',
    ]) {
      expect(htmlBuilder, `for="${id}"`).toContain(`for="${id}"`);
      expect(htmlBuilder, `id="${id}"`).toContain(`id="${id}"`);
    }

    const htmlSources = renderStatic({ initialTab: 'sources' });
    expect(htmlSources).toContain('Official requirement:');
    expect(htmlSources).toContain('Explanatory tip:');
    expect(htmlSources).toContain('Maintainer note:');
    expect(htmlSources).toContain('Match explanation:');
    expect(htmlSources).toContain('Report a Source Error or Appeal Automated Routing');
    expect(htmlSources).toContain('AWC-IN-NCPCR-007');
    expect(htmlSources).toContain('Outside routine supply scope');
  });

  it('explains retention & remaining exposure on Evidence tab and gates exports behind review on Summary tab', () => {
    const htmlEv = renderStatic({ initialTab: 'evidence' });
    expect(htmlEv).toContain('Retention &amp; Sharing Policy:');
    expect(htmlEv).toContain('visible pixels');
    expect(htmlEv).toContain('PDF internal metadata');
    expect(htmlEv).toContain('Preparation Checklist');
    expect(htmlEv).toContain('Save draft locally');

    const htmlSum = renderStatic({ initialTab: 'summary' });
    expect(htmlSum).toContain('Editable Preparation Summary');
    expect(htmlSum).toContain('I have reviewed this summary');
    expect(htmlSum).toContain('Maintainer Review Restricted');
    expect((htmlSum.match(/disabled=""/g) || []).length).toBeGreaterThanOrEqual(4);
  });

  it('denies Maintainer Review UI to citizens even with an admin-like email address', () => {
    mockAuth.user = { id: 'citizen-1', email: 'admin@wcd.gov.in', role: 'citizen' };
    const html = renderToStaticMarkup(<AnganwadiSourceReviewQueue />);
    expect(html).toContain('Maintainer Review Restricted');
    expect(html).not.toContain('Record review decision');
  });

  it('supports keyboard tablist navigation, empty/reset filter context preservation, and 503/network recovery states', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Store unavailable' }),
      }))
    );

    const host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <LanguageProvider>
            <NetworkProvider>
              <Navigator />
            </NetworkProvider>
          </LanguageProvider>
        </MemoryRouter>
      );
    });

    // 503 recovery banner remains usable with bundled catalog
    expect(host.querySelector('[role="status"]').textContent).toContain('server_error');

    // Keyboard ArrowRight switches tabs cleanly and moves focus
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    act(() => {
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    // Filter to empty state and reset without losing context
    const searchInput = host.querySelector('#awc-filter-query');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(searchInput, 'zzzznonexistentterm');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('No matching official records found');

    const resetBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Reset filters')
    );
    act(() => resetBtn.click());
    expect(host.querySelectorAll('article').length).toBeGreaterThan(5);
  });

  it('prevents cross-user access to saved drafts on the same browser profile', async () => {
    mockAuth.user = { id: 'user-one', role: 'citizen' };
    const host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <LanguageProvider>
            <NetworkProvider>
              <Navigator skipLiveFetch />
            </NetworkProvider>
          </LanguageProvider>
        </MemoryRouter>
      );
    });

    // Switch to Evidence tab and save a draft for user-one
    act(() => host.querySelector('#awc-tab-evidence').click());
    const notes = host.querySelector('#awc-user-notes');
    const setVal = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    act(() => {
      setVal.call(notes, 'Private user-one centre check note');
      notes.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const saveBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Save draft locally')
    );
    act(() => saveBtn.click());

    // Switch user to user-two
    mockAuth.user = { id: 'user-two', role: 'citizen' };
    await act(async () => {
      root.render(
        <MemoryRouter>
          <LanguageProvider>
            <NetworkProvider>
              <Navigator skipLiveFetch initialTab="evidence" />
            </NetworkProvider>
          </LanguageProvider>
        </MemoryRouter>
      );
    });

    expect(host.querySelector('#awc-user-notes').value).toBe('');
  });

  it('supports editing summary text, gates export buttons until reviewed, and handles network/offline recovery states', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('Network down');
      })
    );

    const host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <LanguageProvider>
            <NetworkProvider>
              <Navigator initialTab="summary" />
            </NetworkProvider>
          </LanguageProvider>
        </MemoryRouter>
      );
    });

    expect(host.querySelector('[role="status"]').textContent).toContain('network_error');

    const textarea = host.querySelector('#awc-summary-textarea');
    const setVal = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    act(() => {
      setVal.call(textarea, 'Edited summary with verified source context preserved.');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(textarea.value).toBe('Edited summary with verified source context preserved.');

    const copyBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Copy summary')
    );
    expect(copyBtn.disabled).toBe(true);

    const reviewCheckbox = host.querySelector('#awc-panel-summary input[type="checkbox"]');
    act(() => reviewCheckbox.click());
    expect(copyBtn.disabled).toBe(false);
  });
});
