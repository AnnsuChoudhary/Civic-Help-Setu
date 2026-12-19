import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import SiteDiaryInvestigatorPage from '../src/pages/SiteDiaryInvestigatorPage.jsx';
import SiteDiaryInvestigator from '../src/components/siteDiary/SiteDiaryInvestigator.jsx';
import { SITE_DIARY_SCENARIO_PACK } from '../src/data/siteDiaryScenarios.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
  AuthProvider: ({ children }) => children,
}));

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Works Site Diary Investigator — Integration & Accessibility Tests (#3552)', () => {
  let memoryStorage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderPageHtml = (props = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <NetworkProvider>
            <SiteDiaryInvestigatorPage
              referenceDate={new Date('2026-12-19T00:00:00Z')}
              {...props}
            />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  const renderNavHtml = (path) =>
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[path]}>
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

  it('registers Navbar Explore entry and marks all alias routes as active', () => {
    const routes = [
      '/site-diary-investigator',
      '/public-works-investigator',
      '/site-diary-game',
    ];
    for (const route of routes) {
      const html = renderNavHtml(route);
      const match = html.match(
        /<a\b[^>]*href="\/site-diary-investigator"[^>]*>[\s\S]*?<\/a>/
      );
      expect(match, `expected nav link for ${route}`).not.toBeNull();
      expect(match[0]).toContain('aria-current="page"');
      expect(match[0]).toContain('is-active');
    }
  });

  it('renders full page with design system header, synthetic banner, provenance, evidence cards, and zero sensitive inputs', () => {
    const html = renderPageHtml();

    expect(html).toContain('Public Works Site Diary Investigator');
    expect(html).toContain('Synthetic Training Exercise');
    expect(html).toContain('Source Provenance, Jurisdiction &amp; Review Status');
    expect(html).toContain('Verified Official &amp; Measurement Sources');
    expect(html).toContain('Unverified Contractor &amp; Citizen Observations');
    expect(html).toContain('STALE_SOURCE');
    expect(html).toContain('UNVERIFIED_SOURCE');
    expect(html).toContain('Untimed • Non-Competitive');
    expect(html).toContain('Save my practice progress locally in this browser');
    expect(html).toContain('Reset Progress');
    expect(html).toContain('Delete Saved Data');

    // Never request Aadhaar, bank details, passwords, OTPs, or file uploads
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-worksite edge states', () => {
    const loadingHtml = renderPageHtml({ loading: true });
    expect(loadingHtml).toContain('Loading Public Works Investigation Pack');

    const errorHtml = renderPageHtml({
      error: 'Corrupted pack payload',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('Unable to Load Investigation Scenario');
    expect(errorHtml).toContain('Corrupted pack payload');
    expect(errorHtml).toContain('Retry');

    const emptyHtml = renderPageHtml({
      scenarioPack: { ...SITE_DIARY_SCENARIO_PACK, levels: [] },
    });
    expect(emptyHtml).toContain('No Investigation Levels Available');

    const offlineHtml = renderToStaticMarkup(
      <MemoryRouter>
        <SiteDiaryInvestigator
          scenarioPack={SITE_DIARY_SCENARIO_PACK}
          isOnline={false}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(offlineHtml).toContain('Offline Mode Active');
    expect(offlineHtml).toContain('Level 1: Dated Site Photos vs. Contractor Daily Diary');

    const unavailablePack = {
      ...SITE_DIARY_SCENARIO_PACK,
      worksites: SITE_DIARY_SCENARIO_PACK.worksites.filter(
        (w) => w.availability === 'unavailable'
      ),
    };
    const unavailableHtml = renderPageHtml({ scenarioPack: unavailablePack });
    expect(unavailableHtml).toContain('Selected Worksite Records Unavailable');
    expect(unavailableHtml).toContain('will not guess missing records');
  });

  it('supports plain-language mode and Level 4 chronology builder markup', () => {
    const plainHtml = renderToStaticMarkup(
      <MemoryRouter>
        <SiteDiaryInvestigator
          scenarioPack={SITE_DIARY_SCENARIO_PACK}
          isPlainLanguage
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(plainHtml).toContain('Plain Language: On');
    expect(plainHtml).toContain('Level 1: Check Photo Dates Against Contractor Notes');

    // Render with Level 4 first to verify Chronology Builder accessibility controls
    const lvl4FirstPack = {
      ...SITE_DIARY_SCENARIO_PACK,
      levels: [SITE_DIARY_SCENARIO_PACK.levels[3]],
    };
    const lvl4Html = renderToStaticMarkup(
      <MemoryRouter>
        <SiteDiaryInvestigator
          scenarioPack={lvl4FirstPack}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(lvl4Html).toContain('Build Chronology: Promises vs. Field Evidence');
    expect(lvl4Html).toContain('Check Chronology Order');
    expect(lvl4Html).toContain('Move ');
    expect(lvl4Html).toContain('Promise / Claim:');
    expect(lvl4Html).toContain('Field Evidence:');
  });

  it('enforces accessibility landmarks, ARIA attributes, reduced motion, and mobile responsive CSS', () => {
    const html = renderPageHtml({ reducedMotion: true });

    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-pressed=');
    expect(html).toContain('aria-expanded=');
    expect(html).toContain('for="sdi-worksite-select"');
    expect(html).toContain('role="img"');
    expect(html).toContain('sdi-reduced-motion');

    const css = readFileSync('src/pages/SiteDiaryInvestigatorPage.css', 'utf8');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 768px)');
  });
});
