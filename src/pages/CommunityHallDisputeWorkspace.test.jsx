// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import CommunityHallDisputeWorkspace from './CommunityHallDisputeWorkspace';
import { LanguageProvider } from '../context/LanguageContext';
import {
  DISGUISED_EXECUTABLE_BYTES,
  PNG_WITH_TEXT_CHUNK_BYTES,
} from '../data/__fixtures__/communityHallDisputeFixtures';

const mockAuthState = { user: null };

vi.mock('../context/AuthContext', () => ({
  useOptionalAuth: () => mockAuthState,
  useAuth: () => mockAuthState,
  AuthProvider: ({ children }) => children,
}));

function createMockStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    clear: () => data.clear(),
  };
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

let host;
let root;

function mountWorkspace(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root.render(
      <LanguageProvider>
        <CommunityHallDisputeWorkspace {...props} />
      </LanguageProvider>
    );
  });
  return host;
}

describe('CommunityHallDisputeWorkspace UI, Accessibility & Workflows (#4347)', () => {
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

  it('renders offline, loading, partial, error+retry, and empty filter states cleanly', async () => {
    mountWorkspace({ initialOffline: true, loadInitialData: () => new Promise(() => {}) });
    expect(host.querySelector('[data-testid="chd-offline-banner"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="chd-loading-banner"]')).not.toBeNull();

    act(() => root.unmount());
    host.remove();

    let attempt = 0;
    mountWorkspace({
      loadInitialData: async () => {
        attempt += 1;
        if (attempt === 1) throw new Error('Simulated municipal circular timeout');
        return { partial: true, partialMessage: 'Zonal circular snapshot delayed.' };
      },
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(host.querySelector('[data-testid="chd-error-banner"]')).not.toBeNull();

    const retryBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Retry'));
    await act(async () => {
      retryBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(host.querySelector('[data-testid="chd-partial-banner"]')).not.toBeNull();

    // Empty filter state and one-step reset
    act(() => host.querySelector('#chd-tab-sources').click());
    act(() => setControlValue(host.querySelector('#chd-filter-query'), 'zzzznonexistenthall999'));
    expect(host.querySelector('[data-testid="chd-empty-sources"]')).not.toBeNull();

    const resetBtn = [...host.querySelectorAll('button')].find((b) => b.textContent.includes('Reset All Filters'));
    act(() => resetBtn.click());
    expect(host.querySelector('[data-testid="chd-empty-sources"]')).toBeNull();
  });

  it('supports keyboard tab navigation, validation focus, local metadata stripping, and review-before-copy gate', async () => {
    mountWorkspace({ storage: createMockStorage() });

    const tab1 = host.querySelector('#chd-tab-check');
    const tab2 = host.querySelector('#chd-tab-evidence');
    const tab5 = host.querySelector('#chd-tab-moderation');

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

    act(() => {
      tab5.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(document.activeElement).toBe(tab1);

    // Validation error moves focus to alert summary when cancellation date is missing for cancellation dispute
    act(() => setControlValue(host.querySelector('#chd-dispute-type'), 'cancellation_refund_dispute'));
    const form = host.querySelector('#chd-panel-check form');
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Provide the cancellation acknowledgement date');
    expect(document.activeElement).toBe(
      host.querySelector('[aria-label="Community hall dispute intake validation errors"]')
    );

    // Valid cancellation & fee analysis
    act(() => setControlValue(host.querySelector('#chd-booking-date'), '2026-10-01'));
    act(() => setControlValue(host.querySelector('#chd-event-date'), '2026-12-20'));
    act(() => setControlValue(host.querySelector('#chd-cancellation-date'), '2026-11-10'));
    act(() => setControlValue(host.querySelector('#chd-quoted-tariff'), '15000'));
    act(() => setControlValue(host.querySelector('#chd-paid-tariff'), '20000'));
    act(() => setControlValue(host.querySelector('#chd-deposit-paid'), '10000'));
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

    const analysisEl = host.querySelector('[data-testid="chd-analysis-result"]');
    expect(analysisEl).not.toBeNull();
    expect(analysisEl.textContent).toContain('80%');
    expect(analysisEl.textContent).toContain('5,000');

    // Tab 2: Upload disclosure gate, invalid exe rejection & valid PNG stripping
    act(() => host.querySelector('#chd-tab-evidence').click());
    const fileInput = host.querySelector('#chd-evidence-file');
    expect(fileInput.disabled).toBe(true);

    act(() => host.querySelector('#chd-disclosure-confirm').click());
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
    expect(host.querySelector('[data-testid="chd-upload-error"]')).not.toBeNull();

    const goodFile = {
      name: 'hall_receipt.png',
      type: 'image/png',
      arrayBuffer: async () => PNG_WITH_TEXT_CHUNK_BYTES.buffer,
    };
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { configurable: true, value: [goodFile] });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 35));
    });
    expect(host.textContent).toContain('hall_receipt.png');
    expect(host.textContent).toContain('text notes');

    // Tab 4: Summary generation & mandatory review check before copy
    act(() => host.querySelector('#chd-tab-summary').click());
    const buttons = [...host.querySelectorAll('#chd-panel-summary button')];
    const genBtn = buttons.find((b) => b.textContent.includes('Generate Structured Summary'));
    const copyBtn = buttons.find((b) => b.textContent.includes('Copy Reviewed Summary'));
    act(() => genBtn.click());
    act(() => copyBtn.click());
    expect(host.querySelector('[data-testid="chd-summary-error"]')).not.toBeNull();

    act(() => host.querySelector('#chd-summary-review-confirm').click());
    await act(async () => copyBtn.click());
    expect(host.querySelector('[data-testid="chd-summary-error"]')).toBeNull();
  });

  it('prevents cross-account draft leakage and restricts moderation controls to reviewer/admin roles', () => {
    const sharedStorage = createMockStorage();
    mockAuthState.user = { id: 'citizen-1', role: 'citizen' };
    mountWorkspace({ storage: sharedStorage });

    act(() => host.querySelector('#chd-storage-consent').click());
    act(() => setControlValue(host.querySelector('#chd-hall-name'), 'Citizen One Barat Ghar'));
    expect(host.querySelector('#chd-hall-name').value).toBe('Citizen One Barat Ghar');

    act(() => host.querySelector('#chd-tab-moderation').click());
    expect(host.textContent).toContain('Reviewer or Administrator sign-in is required');

    act(() => root.unmount());
    host.remove();
    mockAuthState.user = { id: 'admin-1', role: 'admin' };
    mountWorkspace({ storage: sharedStorage });
    expect(host.querySelector('#chd-hall-name').value).toBe('');

    act(() => host.querySelector('#chd-tab-moderation').click());
    act(() => setControlValue(host.querySelector('#chd-mod-reason'), 'Verified against state urban circular'));
    const modForm = [...host.querySelectorAll('#chd-panel-moderation form')][0];
    act(() => modForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Append-Only Moderation Audit Trail (1)');
  });

  it('includes responsive mobile/tablet/desktop breakpoints, visible focus rings, and print citation rules', () => {
    const css = readFileSync(path.resolve('src/pages/CommunityHallDisputeWorkspace.css'), 'utf8');
    expect(css).toContain('@media (max-width: 992px)');
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('@media print');
    expect(css).toContain('outline: 3px solid var(--accent-main);');
    expect(css).toContain('minmax(0, 1fr)');
  });
});
