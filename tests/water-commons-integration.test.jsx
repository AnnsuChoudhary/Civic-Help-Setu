import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import WaterCommonsSimulatorPage from '../src/pages/WaterCommonsSimulatorPage.jsx';
import { WATER_COMMONS_SCHEMA_VERSION } from '../src/data/waterCommonsSchema.js';
import {
  WATER_COMMONS_DATA_VERSION,
  WATER_COMMONS_SCENARIO_PACK,
} from '../src/data/waterCommonsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createSimulationSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/waterCommonsEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/waterCommonsStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-water-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Local Water Commons Simulation — Integration & Accessibility Tests (#3538)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-water-1', role: 'citizen' };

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
            <WaterCommonsSimulatorPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, watershed schematic, reporting pathways, assumptions, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Local Water Commons Simulation: Demand, Quality &amp; Equity');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('4-Stage Watershed Briefing');
    expect(html).toContain('Start Water Commons Simulation');
    expect(html).toContain('Interactive Fictional Watershed Schematic');
    expect(html).toContain('Fictional Schematic (No Real GPS)');
    expect(html).toContain('Community Reporting Pathways (Privacy-Safe Civic Escalation)');
    expect(html).toContain('href="/water-standpost-repair"');
    expect(html).toContain('href="/water-quality"');
    expect(html).toContain('Model Assumptions (Transparent &amp; Non-Forecast)');
    expect(html).toContain('ASM-RECHARGE-RATE');
    expect(html).toContain('Educational Only — No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Water &amp; Sanitation References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-scenario edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic local water commons scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse watershed scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...WATER_COMMONS_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: WATER_COMMONS_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'BASIN-COASTAL-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Scenario Data Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Synthetic Watershed');
  });

  it('renders multi-stage gameplay with hints, reasoning & preferred-answer evidence, consent resume, and final debrief', () => {
    let session = createSimulationSession({
      pack: WATER_COMMONS_SCENARIO_PACK,
      scenarioId: 'BASIN-PERIURBAN-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: WATER_COMMONS_SCENARIO_PACK,
      session,
      optionId: 's1-desilt-trenches',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('Practice Hint (Zero Penalty):');
    expect(playingHtml).toContain('Why This Outcome Occurred');
    expect(playingHtml).toContain('Evidence Supporting Your Preferred Choice');
    expect(playingHtml).toContain('Atal Bhujal Yojana');

    const ordered = getOrderedLevels(WATER_COMMONS_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: WATER_COMMONS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: WATER_COMMONS_SCENARIO_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      WATER_COMMONS_DATA_VERSION,
      WATER_COMMONS_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Watershed');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Educational Debrief Complete');
    expect(debriefHtml).toContain('Local Water Commons Reflection &amp; Equity Summary');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Replay This Watershed Scenario');
  });

  it('supports Plain Language Mode copy across simulator screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Neerpur Town &amp; Fringe Colony (Sample #01)');
    expect(plainHtml).toContain('Practice Simulator Only:');
    expect(plainHtml).toContain('Underground Water &amp; Catchments');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/water-commons-simulator']}>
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

    expect(navHtml).toContain('href="/water-commons-simulator"');
    expect(navHtml).toContain('Local Water Commons Simulation');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/water-commons-simulator"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/water-commons-simulator');
    expect(appSource).toContain('/water-commons');
    expect(appSource).toContain('/watershed-simulation');

    const cssSource = readFileSync('src/pages/WaterCommonsSimulatorPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
