import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import LabourRightsScenarioPage from '../src/pages/LabourRightsScenarioPage.jsx';
import { LABOUR_RIGHTS_SCHEMA_VERSION } from '../src/data/labourRightsSchema.js';
import {
  LABOUR_RIGHTS_DATA_VERSION,
  LABOUR_RIGHTS_SCENARIO_PACK,
} from '../src/data/labourRightsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createSimulationSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/labourRightsEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/labourRightsStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'worker-test-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Labour Rights Scenario Engine — Integration & Accessibility Tests (#3542)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'worker-test-1', role: 'citizen' };

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    const mockMatchMedia = vi.fn((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', mockMatchMedia);
    vi.stubGlobal('window', { matchMedia: mockMatchMedia });
    vi.stubGlobal('navigator', { onLine: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderPage = (props = {}) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LanguageProvider>
          <NetworkProvider>
            <LabourRightsScenarioPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, educational not-legal-advice notice, jurisdiction provenance, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Labour Rights Workplace Scenario Engine');
    expect(html).toContain('SYNTHETIC FICTIONAL WORKPLACE DATA');
    expect(html).toContain('Educational Only (Not Legal Advice) — Zero Sensitive Data Required:');
    expect(html).toContain('4-Stage Workplace Rights Briefing');
    expect(html).toContain('Start Workplace Scenario');
    expect(html).toContain('Jurisdiction-Aware Official References &amp; Freshness Audit');
    expect(html).toContain('Maharashtra Labour Department (Mahakamgar)');
    expect(html).toContain('Stale or Unverified Content (Visibly Flagged)');
    expect(html).toContain('Stale or Unverified Content Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-jurisdiction states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic workplace rights scenarios');

    const errorHtml = renderPage({
      error: 'Unable to validate workplace scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...LABOUR_RIGHTS_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'WORKPLACE-KA-SITE-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Jurisdiction Content Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Verified Synthetic Workplace');
  });

  it('renders full multi-stage journey with hints, reasoning, preferred-answer evidence, consent resume, and debrief', () => {
    let session = createSimulationSession({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      scenarioId: 'WORKPLACE-MH-GARMENT-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-w1-1' });
    session = applyDecision({
      pack: LABOUR_RIGHTS_SCENARIO_PACK,
      session,
      optionId: 'w1-opt-written-audit',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('Why This Outcome Occurred');
    expect(playingHtml).toContain('Evidence Supporting Your Preferred Choice');
    expect(playingHtml).toContain('Code on Wages');
    expect(playingHtml).toContain('Continue to Next Step');

    // Complete remaining decisions across all 4 stages
    const ordered = getOrderedLevels(LABOUR_RIGHTS_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (!session.completedLevelIds.includes(lvl.id) && guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: LABOUR_RIGHTS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: LABOUR_RIGHTS_SCENARIO_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      LABOUR_RIGHTS_DATA_VERSION,
      LABOUR_RIGHTS_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Session');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Educational Debrief Complete');
    expect(debriefHtml).toContain('Workplace Safety &amp; Documentation Practice Summary');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Replay This Workplace Scenario');
  });

  it('supports Plain Language Mode copy across scenario screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Sahyadri Garment Unit — Maharashtra Sample Workplace');
    expect(plainHtml).toContain('pretend workplace stories for learning only');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/labour-rights-scenario']}>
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

    expect(navHtml).toContain('href="/labour-rights-scenario"');
    expect(navHtml).toContain('Labour Rights Scenario Engine');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/labour-rights-scenario"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/labour-rights-scenario');
    expect(appSource).toContain('/labour-rights-game');
    expect(appSource).toContain('/workplace-rights-simulator');

    const cssSource = readFileSync('src/pages/LabourRightsScenarioPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
