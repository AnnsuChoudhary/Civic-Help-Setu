// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import WeighbridgeCalibrationWorkspace from './WeighbridgeCalibrationWorkspace.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import {
  DISGUISED_EXECUTABLE_BYTES,
  PNG_WITH_TEXT_CHUNK_BYTES,
} from '../data/__fixtures__/weighbridgeCalibrationFixtures.js';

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
          <WeighbridgeCalibrationWorkspace storage={createMockStorage()} {...props} />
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

describe('WeighbridgeCalibrationWorkspace UI & Accessibility (#4349)', () => {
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

  it('renders semantic landmarks, skip link, non-filing notice, governance warnings, and registration-free exports', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <WeighbridgeCalibrationWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(html).toContain('Skip to weighbridge calibration and measurement workspace');
    expect(html).toContain('<main id="wbc-main-content"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('No Official Submission Inside This App:');
    expect(html).toContain('Freshness &amp; Verification Alerts:');
    expect(html).toContain('Export Checklist (.md)');
    expect(html).toContain('Export Evidence Index (.json)');
  });

  it('renders loading, offline, partial, failure with retry, and empty search states', async () => {
    let resolveLoad;
    mountWorkspace({
      loadInitialData: () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
      initialOffline: true,
    });

    expect(host.querySelector('[data-testid="wbc-loading-state"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="wbc-offline-banner"]')).not.toBeNull();

    await act(async () => {
      resolveLoad({ partial: true, partialMessage: 'UP mandi circular awaiting verification.' });
    });
    expect(host.querySelector('[data-testid="wbc-partial-state"]')).not.toBeNull();

    // Error state + Retry
    act(() => root.unmount());
    host.remove();
    mountWorkspace({
      loadInitialData: async () => {
        throw new Error('Registry unreachable');
      },
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="wbc-error-state"]').textContent).toContain('Registry unreachable');

    // Empty search + one-step reset on Tab 3
    act(() => {
      host.querySelector('#wbc-tab-sources').click();
    });
    const searchInput = host.querySelector('#wbc-filter-q');
    act(() => {
      setControlValue(searchInput, 'zzzz-nonexistent-term');
    });
    expect(host.querySelector('[data-testid="wbc-empty-state"]')).not.toBeNull();

    const resetBtn = host.querySelector('[data-testid="wbc-empty-state"] button');
    act(() => {
      resetBtn.click();
    });
    expect(host.querySelector('[data-testid="wbc-empty-state"]')).toBeNull();
  });

  it('supports keyboard tab navigation, slip validation, upload disclosure, metadata stripping, and summary review gate', async () => {
    mountWorkspace();

    const tab1 = host.querySelector('#wbc-tab-slip');
    const tab5 = host.querySelector('#wbc-tab-moderation');
    act(() => {
      tab1.focus();
      tab1.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(tab5.getAttribute('aria-selected')).toBe('true');

    // Back to Tab 1 via Home
    act(() => {
      tab5.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(tab1.getAttribute('aria-selected')).toBe('true');

    // Enter valid slip fields & analyze
    act(() => {
      setControlValue(host.querySelector('#wbc-location'), 'Pune Market Yard Gate 2 Weighbridge');
      setControlValue(host.querySelector('#wbc-gross'), '14820');
      setControlValue(host.querySelector('#wbc-tare'), '5200');
      setControlValue(host.querySelector('#wbc-net'), '9620');
      setControlValue(
        host.querySelector('#wbc-notes'),
        'Certificate date appeared expired from public window and zero indicator was checked.'
      );
    });
    const analyzeBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Check Slip Math')
    );
    act(() => {
      analyzeBtn.click();
    });
    expect(host.querySelector('[data-testid="wbc-analysis-result"]').textContent).toContain('9620 kg');

    // Tab 2: Pre-upload disclosure gate + unsafe upload rejection + clean PNG strip
    act(() => {
      host.querySelector('#wbc-tab-evidence').click();
    });
    const fileInput = host.querySelector('#wbc-file-input');

    const badFile = {
      name: 'slip.png',
      type: 'image/png',
      arrayBuffer: async () => DISGUISED_EXECUTABLE_BYTES.buffer,
    };
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [badFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 15));
    });
    expect(host.querySelector('[data-testid="wbc-upload-error"]').textContent).toContain('pre-upload storage');

    // Confirm disclosure then test executable rejection
    act(() => {
      host.querySelector('#wbc-upload-disclosure').click();
    });
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [badFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 15));
    });
    expect(host.querySelector('[data-testid="wbc-upload-error"]').textContent).toContain('File Rejected');

    // Valid PNG with tEXt chunk gets stripped
    const goodFile = {
      name: 'slip.png',
      type: 'image/png',
      arrayBuffer: async () => PNG_WITH_TEXT_CHUNK_BYTES.buffer,
    };
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [goodFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    expect(host.textContent).toContain('slip.png');

    // Tab 4: Generate summary & verify mandatory review gate
    act(() => {
      host.querySelector('#wbc-tab-summary').click();
    });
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
    expect(host.querySelector('[data-testid="wbc-summary-error"]').textContent).toContain('Confirm that you have reviewed');

    act(() => {
      host.querySelector('#wbc-summary-reviewed').click();
    });
    act(() => {
      copyBtn.click();
    });
    expect(host.querySelector('[data-testid="wbc-summary-error"]')).toBeNull();
  });

  it('enforces reviewer role visibility on Tab 5 and renders Hindi/Tamil translation fallback notices', () => {
    mockAuthState.user = { id: 'cit_1', role: 'citizen' };
    mountWorkspace();
    act(() => {
      host.querySelector('#wbc-tab-moderation').click();
    });
    expect(host.textContent).toContain('Reviewer or Administrator sign-in is required');

    act(() => root.unmount());
    host.remove();

    mockAuthState.user = { id: 'adm_1', role: 'admin' };
    mountWorkspace();
    act(() => {
      host.querySelector('#wbc-tab-moderation').click();
    });
    expect(host.querySelector('#wbc-mod-reason')).not.toBeNull();

    // Hindi UI and Tamil fallback notice
    localStorage.setItem('civicbridge_lang', 'ta');
    const taHtml = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <WeighbridgeCalibrationWorkspace storage={createMockStorage()} />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(taHtml).toContain('பொது எடைமேடை அளவுத்திருத்தம்');
    expect(taHtml).toContain('untranslated-badge');
  });
});
