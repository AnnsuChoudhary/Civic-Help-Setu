// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../../context/LanguageContext';
import { NetworkProvider } from '../../context/NetworkContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { ToastProvider } from '../../context/ToastContext';
import Navbar from '../../components/Navbar';

let mockUser = null;
vi.mock('../../context/AuthContext', () => ({
  useOptionalAuth: () => ({ user: mockUser }),
  useAuth: () => ({ user: mockUser, logout: vi.fn() }),
  AuthProvider: ({ children }) => children,
}));

import OfficeTokenDisruptionMonitor from './OfficeTokenDisruptionMonitor.jsx';
import { createInitialMonitorState } from './officeTokenMonitorService.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function renderWithProviders(ui, { language = 'en' } = {}) {
  const store = new Map([['civicbridge_lang', language]]);
  vi.stubGlobal('localStorage', {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  });
  return renderToStaticMarkup(
    <MemoryRouter>
      <NetworkProvider>
        <LanguageProvider>{ui}</LanguageProvider>
      </NetworkProvider>
    </MemoryRouter>
  );
}

describe('OfficeTokenDisruptionMonitor UI & Accessibility (#4353)', () => {
  beforeEach(() => {
    mockUser = null;
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
  });

  it('renders semantic landmarks, uncertainty/conflict/stale banners, and official handoff links without registration', () => {
    const html = renderWithProviders(<OfficeTokenDisruptionMonitor />);
    expect(html).toContain('<main');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Conflicting primary sources');
    expect(html).toContain('Stale source');
    expect(html).toContain('Missing fields:');
    expect(html).toContain('Binding requirements (Primary source)');
    expect(html).toContain('Explanatory notes (Non-binding)');
    expect(html).toContain('Official next-step links');
  });

  it('renders loading, offline, partial, failure, and translation fallback notices cleanly', () => {
    const loadingHtml = renderWithProviders(<OfficeTokenDisruptionMonitor initialLoading />);
    expect(loadingHtml).toContain('aria-busy="true"');

    const offlineHtml = renderWithProviders(<OfficeTokenDisruptionMonitor offlineOverride />);
    expect(offlineHtml).toContain('Offline mode');

    const partialHtml = renderWithProviders(<OfficeTokenDisruptionMonitor initialPartial />);
    expect(partialHtml).toContain('Partial availability');

    const errorHtml = renderWithProviders(
      <OfficeTokenDisruptionMonitor initialError="Unable to fetch live office notices." />
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry');

    const hindiHtml = renderWithProviders(<OfficeTokenDisruptionMonitor />, { language: 'hi' });
    expect(hindiHtml).toContain('Translation notice:');
    expect(hindiHtml).toContain('कार्यालय समय एवं सूचनाएँ');
  });

  it('supports keyboard tab navigation, filter reset, PII warning, and mandatory review before export', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const bag = new Map();
    const memoryStorage = {
      getItem: (k) => bag.get(k) ?? null,
      setItem: (k, v) => bag.set(k, v),
      removeItem: (k) => bag.delete(k),
    };

    await act(async () => {
      root.render(
        <MemoryRouter>
          <NetworkProvider>
            <LanguageProvider>
              <OfficeTokenDisruptionMonitor
                initialState={createInitialMonitorState()}
                storage={memoryStorage}
              />
            </LanguageProvider>
          </NetworkProvider>
        </MemoryRouter>
      );
    });

    // Keyboard ArrowRight on active tab moves to Report Disruption tab
    const browseTab = container.querySelector('#otm-tab-browse');
    await act(async () => {
      browseTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.querySelector('#otm-tab-report')?.getAttribute('aria-selected')).toBe('true');

    // Privacy & retention disclosure appears before upload
    expect(container.textContent).toContain('Storage, Retention & Sharing Disclosure');
    const textarea = container.querySelector('textarea');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      setter.call(textarea, 'Contact 9876543210 for issue');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.textContent).toContain('Remove personal details before submitting');

    // Switch to Checklist tab and verify export buttons remain disabled until reviewed checkbox is ticked
    const checklistTab = container.querySelector('#otm-tab-checklist');
    await act(async () => {
      checklistTab.click();
    });
    const copyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Copy Summary')
    );
    expect(copyBtn.disabled).toBe(true);

    const reviewCheckbox = container.querySelector('input[type="checkbox"]');
    await act(async () => {
      reviewCheckbox.click();
    });
    expect(copyBtn.disabled).toBe(false);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('includes responsive mobile/tablet/desktop, print, and focus-visible rules in CSS', () => {
    const css = readFileSync(
      resolve('src/features/4353-office-token-disruption-monitor/OfficeTokenDisruptionMonitor.css'),
      'utf8'
    );
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('@media print');
  });

  it('integrates with Navbar drawer and marks /office-token-monitor as active', () => {
    const store = new Map([['civicbridge_lang', 'en']]);
    vi.stubGlobal('localStorage', {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    });
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/office-token-monitor']}>
        <ToastProvider>
          <ThemeProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Navbar initialOpen />
              </LanguageProvider>
            </NetworkProvider>
          </ThemeProvider>
        </ToastProvider>
      </MemoryRouter>
    );
    expect(navHtml).toContain('href="/office-token-monitor"');
    expect(navHtml).toContain('aria-current="page"');
    expect(navHtml).toContain('href="/nearby"');
  });
});
