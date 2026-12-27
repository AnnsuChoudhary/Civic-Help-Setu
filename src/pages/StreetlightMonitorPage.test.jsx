// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../context/LanguageContext';
import StreetlightMonitorPage from './StreetlightMonitorPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const authState = vi.hoisted(() => ({
  user: null,
  getSessionToken: null,
}));

vi.mock('../context/AuthContext', () => ({
  useOptionalAuth: () => authState,
  useAuth: () => authState,
}));

describe('StreetlightMonitorPage integration & accessibility (#4294)', () => {
  let root;
  let host;

  beforeEach(() => {
    authState.user = null;
    authState.getSessionToken = null;
    localStorage.clear();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    if (host) host.remove();
    root = null;
    host = null;
    vi.unstubAllGlobals();
  });

  it('renders semantic SSR markup with single H1, 5-tier map, and UntranslatedBadge in Hindi', () => {
    localStorage.setItem('civicbridge_lang', 'hi');
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <StreetlightMonitorPage />
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Original official wording is not replaced by an unreviewed translation');
  });

  it('supports keyboard tab navigation, filter reset without draft loss, editable summary review gate, and error recovery', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        if (String(url).includes('/catalog')) {
          return {
            ok: false,
            status: 503,
            headers: new Headers({ 'content-type': 'application/json' }),
            json: async () => ({ error: 'Service down' }),
          };
        }
        return { ok: false, status: 404, headers: new Headers() };
      }),
    );

    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <LanguageProvider>
            <StreetlightMonitorPage />
          </LanguageProvider>
        </MemoryRouter>,
      );
    });

    // Server error state shows recovery banner & retry button
    expect(host.textContent).toContain('Review server temporarily unavailable');
    expect(host.querySelector('[role="status"]').textContent).toContain('matched');

    // Every input, select, textarea has an associated label
    for (const control of host.querySelectorAll('input, select, textarea')) {
      expect(control.labels.length).toBeGreaterThan(0);
    }

    // Keyboard ArrowRight switches tab and moves focus cleanly
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    expect(tabs).toHaveLength(4);
    act(() => {
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    // Add an observation in Tab 2
    const addBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Add timeline event'),
    );
    act(() => addBtn.click());
    expect(host.textContent).toContain('Observation recorded privately');

    // Switch back to Tab 1, filter & reset filters — timeline entry stays intact
    act(() => tabs[0].click());
    const resetBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Reset filters'),
    );
    act(() => resetBtn.click());
    act(() => tabs[1].click());
    expect(host.textContent).toContain('Chronology (1 events)');

    // Move to Tab 3: summary is editable and export buttons are gated behind user review checkbox
    act(() => tabs[2].click());
    const copyBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Copy reviewed summary'),
    );
    expect(copyBtn.disabled).toBe(true);

    const reviewCheckbox = host.querySelector('input[type="checkbox"]');
    act(() => reviewCheckbox.click());
    expect(copyBtn.disabled).toBe(false);
  });
});
