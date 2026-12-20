import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import PublicDataVizChallengePage from '../src/pages/PublicDataVizChallengePage.jsx';
import PublicDataVizChallenge from '../src/components/dataVizChallenge/PublicDataVizChallenge.jsx';
import { DATA_VIZ_SCENARIO_PACK } from '../src/data/dataVizChallengeScenarios.js';
import {
  advanceToNextLevel,
  applyChallengeDecision,
  createChallengeSession,
  revealChallengeHint,
  toggleDetectionCheck,
} from '../src/services/dataVizChallengeEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/dataVizChallengeStorage.js';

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

describe('Public Data Visualisation Challenge — Integration & Accessibility Tests (#3549)', () => {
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
            <PublicDataVizChallengePage
              referenceDate={new Date('2026-12-19T00:00:00Z')}
              {...props}
            />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders synthetic banners, non-inference notice, untimed mode, live SVG + accessible table, audit, provenance split, and zero sensitive inputs', () => {
    const html = renderPageHtml();

    expect(html).toContain('Public Data Visualisation Challenge');
    expect(html).toContain('SYNTHETIC PRACTICE DATA');
    expect(html).toContain('No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Untimed Practice Mode');
    expect(html).toContain('Interpretability:');
    expect(html).toContain('Statistical Honesty:');
    expect(html).toContain('Accessible Underlying Synthetic Data Table');
    expect(html).toContain('Automated Statistical Honesty Audit');
    expect(html).toContain('Verified Official Data Standards &amp; Laws');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('role="img"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('completes, saves with consent, resumes, and renders dual-dimension learning reflection summary', () => {
    let session = createChallengeSession({
      pack: DATA_VIZ_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    session = toggleDetectionCheck(session, 'level-1-chart-scale', 'det-l1-truncated');
    session = revealChallengeHint(session, 'l1-chart-and-scale', DATA_VIZ_SCENARIO_PACK);

    session = applyChallengeDecision(session, 'l1-opt-zero-bar', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l1-opt-dot-labelled', DATA_VIZ_SCENARIO_PACK);

    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l2-opt-per-10k-plus-raw', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l2-opt-testing-caveat', DATA_VIZ_SCENARIO_PACK);

    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l3-opt-disaggregate', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l3-opt-show-fraction-flag', DATA_VIZ_SCENARIO_PACK);

    session = advanceToNextLevel(session, DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l4-opt-full-single-axis', DATA_VIZ_SCENARIO_PACK);
    session = applyChallengeDecision(session, 'l4-opt-break-and-label', DATA_VIZ_SCENARIO_PACK);

    grantStorageConsent(memoryStorage);
    expect(saveProgressWithConsent(session, memoryStorage)).toEqual({ ok: true });
    const resumed = loadProgressIfConsented(
      DATA_VIZ_SCENARIO_PACK.dataVersion,
      DATA_VIZ_SCENARIO_PACK.schemaVersion,
      memoryStorage
    );
    expect(resumed.status).toBe('resumed');

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicDataVizChallenge
          scenarioPack={DATA_VIZ_SCENARIO_PACK}
          initialSession={resumed.session}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );

    expect(html).toContain('Challenge Learning Reflection:');
    expect(html).toContain('Statistically Honest Civic Storyteller');
    expect(html).toContain('400 / 400 practice points');
    expect(html).toContain('Reasoning:');
    expect(html).toContain('Reader Impact:');
  });

  it('renders branching remediation feedback and live SVG updates when misleading options are chosen', () => {
    let session = createChallengeSession({
      pack: DATA_VIZ_SCENARIO_PACK,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });
    session = applyChallengeDecision(session, 'l1-opt-pie-chart', DATA_VIZ_SCENARIO_PACK);

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicDataVizChallenge
          scenarioPack={DATA_VIZ_SCENARIO_PACK}
          initialSession={session}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );

    expect(html).toContain('Step 1.1b (Branch): Repair the Reader Misinterpretation');
    expect(html).toContain('Invalid Part-to-Whole Pie');
    expect(html).toContain('Misleading Visual Pattern');
  });

  it('renders loading, empty, offline, error, and unavailable-content states cleanly', () => {
    const loadingHtml = renderPageHtml({ loading: true });
    expect(loadingHtml).toContain('Loading data visualisation challenge');
    expect(loadingHtml).toContain('role="status"');

    const emptyHtml = renderPageHtml({
      scenarioPack: { ...DATA_VIZ_SCENARIO_PACK, levels: [] },
    });
    expect(emptyHtml).toContain('No challenge levels available yet');

    const errorHtml = renderPageHtml({
      error: 'Failed to load synthetic chart pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('Unable to load Data Visualisation Challenge');
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry');

    const unavailableHtml = renderPageHtml({ scenarioPack: null, onRetry: () => {} });
    expect(unavailableHtml).toContain('Scenario content unavailable');

    const offlineHtml = renderToStaticMarkup(
      <MemoryRouter>
        <PublicDataVizChallenge
          scenarioPack={DATA_VIZ_SCENARIO_PACK}
          isOnline={false}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );
    expect(offlineHtml).toContain('Offline Practice Mode Active');
    expect(offlineHtml).toContain('Offline — external reference link paused');
  });

  it('meets accessibility, keyboard focus, reduced-motion, plain-language, and route/navbar integration requirements', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicDataVizChallenge
          scenarioPack={DATA_VIZ_SCENARIO_PACK}
          isPlainLanguage={true}
          reducedMotion={true}
          referenceDate={new Date('2026-12-19T00:00:00Z')}
        />
      </MemoryRouter>
    );

    expect(html).toContain('dvc-reduced-motion');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('Level 1: Pick the Right Chart &amp; Start Number Lines Fairly');

    const css = readFileSync(
      new URL('../src/pages/PublicDataVizChallengePage.css', import.meta.url),
      'utf8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('@media (max-width: 900px)');

    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/public-data-viz-challenge']}>
        <ThemeProvider>
          <LanguageProvider>
            <NetworkProvider>
              <ToastProvider>
                <Navbar defaultOpen={true} />
              </ToastProvider>
            </NetworkProvider>
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(navHtml).toContain('href="/public-data-viz-challenge"');

    const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    expect(appSource).toContain('/public-data-viz-challenge');
    expect(appSource).toContain('/data-visualisation-challenge');
    expect(appSource).toContain('/data-viz-challenge');
  });
});
