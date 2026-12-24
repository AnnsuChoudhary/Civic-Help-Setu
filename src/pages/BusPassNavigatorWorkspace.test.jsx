// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import BusPassNavigatorWorkspace from './BusPassNavigatorWorkspace.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import {
  DISGUISED_EXECUTABLE_BYTES,
  PNG_WITH_TEXT_CHUNK_BYTES,
} from '../data/__fixtures__/busPassNavigatorFixtures.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockAuthState = { user: null };

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useOptionalAuth: () => ({ user: mockAuthState.user }),
  };
});

let root;
let host;

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function mountWorkspace(props = {}) {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => {
    root.render(
      <MemoryRouter>
        <LanguageProvider>
          <BusPassNavigatorWorkspace storage={createMockStorage()} {...props} />
        </LanguageProvider>
      </MemoryRouter>
    );
  });
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

describe('BusPassNavigatorWorkspace UI & Accessibility (#4348)', () => {
  beforeEach(() => {
    mockAuthState.user = null;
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
  });

  it('renders semantic landmarks, skip link, non-filing & Railway boundary notices, governance warnings, and no-login exports', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <BusPassNavigatorWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Skip to bus pass eligibility and concession navigator workspace');
    expect(html).toContain('<main id="bpn-main-content"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('No Official Submission Inside This App:');
    expect(html).toContain('Indian Railways');
    expect(html).toContain('Source Governance Alerts:');
    expect(html).toContain('Export Checklist (.md)');
    expect(html).toContain('Export Evidence Index (.json)');
  });

  it('renders loading, offline, partial, error-with-retry, and empty search states', async () => {
    let resolveLoad;
    mountWorkspace({
      loadInitialData: () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
      initialOffline: true,
    });

    expect(host.querySelector('[data-testid="bpn-loading-state"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="bpn-offline-banner"]')).not.toBeNull();

    await act(async () => {
      resolveLoad({ partial: true, partialMessage: 'Regional circular awaiting verification.' });
    });
    expect(host.querySelector('[data-testid="bpn-partial-state"]')).not.toBeNull();

    act(() => root.unmount());
    host.remove();
    mountWorkspace({
      loadInitialData: () => Promise.reject(new Error('Network timeout')),
    });

    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="bpn-error-state"]')).not.toBeNull();
    expect(host.textContent).toContain('Retry');

    const sourcesTab = host.querySelector('#bpn-tab-sources');
    act(() => sourcesTab.click());
    const searchInput = host.querySelector('#bpn-search-query');
    act(() => setControlValue(searchInput, 'zzznonexistentoperator999'));
    expect(host.querySelector('[data-testid="bpn-empty-sources"]')).not.toBeNull();
  });

  it('supports keyboard tablist navigation, form validation focus, disclosure-gated PNG metadata strip, and summary review gate', async () => {
    mountWorkspace();

    const tab1 = host.querySelector('#bpn-tab-eligibility');
    const tab2 = host.querySelector('#bpn-tab-evidence');
    const tab5 = host.querySelector('#bpn-tab-moderation');

    act(() => {
      tab1.focus();
      tab1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(document.activeElement).toBe(tab2);
    expect(tab2.getAttribute('aria-selected')).toBe('true');

    act(() => {
      tab2.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(document.activeElement).toBe(tab5);
    expect(tab5.getAttribute('aria-selected')).toBe('true');

    act(() => {
      tab5.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(document.activeElement).toBe(tab1);

    // Validation error focuses alert summary when dispute date is missing
    const stageSelect = host.querySelector('#bpn-stage');
    act(() => setControlValue(stageSelect, 'concession_dispute'));
    const form = host.querySelector('#bpn-panel-eligibility form');
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Provide the incident or refusal date');
    expect(document.activeElement).toBe(host.querySelector('[aria-label="Bus pass intake validation errors"]'));

    // Valid analysis run
    act(() => setControlValue(host.querySelector('#bpn-dispute-date'), '2026-12-19'));
    act(() =>
      setControlValue(
        host.querySelector('#bpn-notes'),
        'Conductor refused valid pass on ordinary city bus route without written remark.'
      )
    );
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.querySelector('[data-testid="bpn-analysis-result"]')).not.toBeNull();

    // Tab 2: Upload disclosure gate & local PNG stripping + disguised executable rejection
    act(() => host.querySelector('#bpn-tab-evidence').click());
    const fileInput = host.querySelector('#bpn-evidence-file');
    expect(fileInput.disabled).toBe(true);

    const disclosure = host.querySelector('#bpn-disclosure-confirm');
    act(() => disclosure.click());
    expect(fileInput.disabled).toBe(false);

    const badFile = {
      name: 'fake.png',
      type: 'image/png',
      arrayBuffer: async () => DISGUISED_EXECUTABLE_BYTES.buffer,
    };
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { configurable: true, value: [badFile] });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    expect(host.querySelector('[data-testid="bpn-upload-error"]')).not.toBeNull();

    const goodFile = {
      name: 'ticket_receipt.png',
      type: 'image/png',
      arrayBuffer: async () => PNG_WITH_TEXT_CHUNK_BYTES.buffer,
    };
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { configurable: true, value: [goodFile] });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 35));
    });
    expect(host.textContent).toContain('ticket_receipt.png');
    expect(host.textContent).toContain('text notes');

    // Tab 4: Summary generation & mandatory review confirmation before copy
    act(() => host.querySelector('#bpn-tab-summary').click());
    const buttons = [...host.querySelectorAll('#bpn-panel-summary button')];
    const genBtn = buttons.find((b) => b.textContent.includes('Generate Structured Summary'));
    const copyBtn = buttons.find((b) => b.textContent.includes('Copy Reviewed Summary'));
    act(() => genBtn.click());
    act(() => copyBtn.click());
    expect(host.querySelector('[data-testid="bpn-summary-error"]')).not.toBeNull();

    act(() => host.querySelector('#bpn-summary-review-confirm').click());
    await act(async () => copyBtn.click());
    expect(host.querySelector('[data-testid="bpn-summary-error"]')).toBeNull();
  });

  it('prevents draft leaks across account switches and restricts moderation audit view to reviewers/admins', () => {
    const sharedStorage = createMockStorage();
    mockAuthState.user = { id: 'citizen-1', role: 'citizen' };
    mountWorkspace({ storage: sharedStorage });

    act(() => host.querySelector('#bpn-storage-consent').click());
    act(() => setControlValue(host.querySelector('#bpn-city-depot'), 'Citizen One Depot'));
    expect(host.querySelector('#bpn-city-depot').value).toBe('Citizen One Depot');

    act(() => host.querySelector('#bpn-tab-moderation').click());
    expect(host.textContent).toContain('Reviewer or Administrator sign-in is required');

    act(() => root.unmount());
    host.remove();
    mockAuthState.user = { id: 'admin-1', role: 'admin' };
    mountWorkspace({ storage: sharedStorage });
    expect(host.querySelector('#bpn-city-depot').value).toBe('');

    act(() => host.querySelector('#bpn-tab-moderation').click());
    act(() => setControlValue(host.querySelector('#bpn-mod-reason'), 'Verified against official SRTC depot notice'));
    const modForm = [...host.querySelectorAll('#bpn-panel-moderation form')].pop();
    act(() => modForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Append-Only Moderation Audit Trail (1)');
  });
});
