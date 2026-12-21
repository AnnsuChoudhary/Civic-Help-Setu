import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import OutbreakInfoSimulatorPage from '../src/pages/OutbreakInfoSimulatorPage.jsx';
import { OUTBREAK_SIM_SCHEMA_VERSION } from '../src/data/outbreakSimulatorSchema.js';
import {
  OUTBREAK_SIM_DATA_VERSION,
  OUTBREAK_SIM_SCENARIO_PACK,
} from '../src/data/outbreakSimulatorScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createSimulationSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/outbreakSimulatorEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/outbreakSimulatorStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-test-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Public Health Outbreak Information Simulator — Integration & Accessibility Tests (#3540)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-19T00:00:00Z');
  const testActor = { id: 'citizen-test-1', role: 'citizen' };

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
            <OutbreakInfoSimulatorPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, non-clinical & synthetic banners, assumptions, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Public Health Outbreak Information Simulator: Separate Signal from Rumour');
    expect(html).toContain('FICTIONAL &amp; ANONYMISED DATA');
    expect(html).toContain('NO DIAGNOSIS OR TREATMENT ADVICE');
    expect(html).toContain('4-Stage Verification Drill • Untimed');
    expect(html).toContain('Start Verification Simulator');
    expect(html).toContain('Simulator Rules &amp; Transparency Assumptions');
    expect(html).toContain('ASM-NON-CLINICAL');
    expect(html).toContain('Verified Official Health References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('STALE_SOURCE');
    expect(html).toContain('UNVERIFIED_SOURCE');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-scenario edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic outbreak communication scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse outbreak scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...OUTBREAK_SIM_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Practice Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    const unavailableSession = switchScenario({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session: createSimulationSession({
        pack: OUTBREAK_SIM_SCENARIO_PACK,
        referenceDate: refDate,
      }),
      scenarioId: 'DISTRICT-PENDING-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Scenario Content Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Fictional Drill');
  });

  it('renders active gameplay with anonymised dossier feed, hints, feedback evidence, and final debrief journey', () => {
    let session = createSimulationSession({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      scenarioId: 'DISTRICT-NANDIPUR-01',
      referenceDate: refDate,
    });
    session = revealHint({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      nodeId: 's1-voice-note-triage',
    });
    session = applyDecision({
      pack: OUTBREAK_SIM_SCENARIO_PACK,
      session,
      optionId: 'opt-s1-verify-and-label',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });

    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('Incoming Anonymised Dossier (Separate Signal from Rumour)');
    expect(playingHtml).toContain('Preferred Verification Response Selected');
    expect(playingHtml).toContain('Evidence Supporting the Preferred Answer');
    expect(playingHtml).toContain('Traceable Sources Cited');
    expect(playingHtml).toContain('Restart Stage');

    // Complete remaining decisions to inspect debrief rendering and persisted resume
    const ordered = getOrderedLevels(OUTBREAK_SIM_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      while (!session.awaitingStageAdvance && session.currentNodeId) {
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        session = applyDecision({
          pack: OUTBREAK_SIM_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      session = advanceToNextStage({ pack: OUTBREAK_SIM_SCENARIO_PACK, session });
    }

    grantStorageConsent({ storage: memoryStorage, actor: testActor });
    const saveRes = saveProgressWithConsent(session, {
      storage: memoryStorage,
      actor: testActor,
    });
    expect(saveRes.ok).toBe(true);

    const loaded = loadProgressIfConsented(
      OUTBREAK_SIM_DATA_VERSION,
      OUTBREAK_SIM_SCHEMA_VERSION,
      { storage: memoryStorage, actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Signal Verification &amp; Risk Communication Summary');
    expect(debriefHtml).toContain('200 pts');
    expect(debriefHtml).toContain('8 / 8');
    expect(debriefHtml).toContain('Non-Clinical Educational Tool:');
    expect(debriefHtml).toContain('Replay Fictional Drill');
  });

  it('meets CSS accessibility, focus-visible, reduced-motion, and mobile responsiveness checks', () => {
    const css = readFileSync(
      new URL('../src/pages/OutbreakInfoSimulatorPage.css', import.meta.url),
      'utf8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.ohs-reduced-motion');
    expect(css).toContain('@media (max-width: 640px)');
  });

  it('exposes the Outbreak Info Simulator in Navbar Explore drawer and active route matching', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/signal-vs-rumour']}>
        <ThemeProvider>
          <LanguageProvider>
            <NetworkProvider>
              <ToastProvider>
                <Navbar defaultOpen />
              </ToastProvider>
            </NetworkProvider>
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(navHtml).toContain('href="/outbreak-info-simulator"');
    expect(navHtml).toContain('Outbreak Info Simulator');
    expect(navHtml).toContain('aria-current="page"');

    const appSource = readFileSync(
      new URL('../src/App.jsx', import.meta.url),
      'utf8'
    );
    expect(appSource).toContain('/outbreak-info-simulator');
    expect(appSource).toContain('/public-health-outbreak-simulator');
    expect(appSource).toContain('/signal-vs-rumour');
  });
});
