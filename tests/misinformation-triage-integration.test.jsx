import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import MisinformationTriageArenaPage from '../src/pages/MisinformationTriageArenaPage.jsx';
import {
  TRIAGE_MODES,
  TRIAGE_SCHEMA_VERSION,
} from '../src/data/misinformationTriageSchema.js';
import {
  TRIAGE_DATA_VERSION,
  TRIAGE_SCENARIO_PACK,
} from '../src/data/misinformationTriageScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createTriageSession,
  getOrderedLevels,
  inspectClue,
  revealHint,
  switchScenario,
  tickTimer,
} from '../src/services/misinformationTriageEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/misinformationTriageStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-triage-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Civic Misinformation Triage Arena — Integration & Accessibility Tests (#3535)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-triage-1', role: 'citizen' };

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
            <MisinformationTriageArenaPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, fictional/non-inference banners, mode choices, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Civic Misinformation Triage Arena: Verify Before You Share');
    expect(html).toContain('FICTIONAL &amp; SYNTHETIC SCENARIO DATA');
    expect(html).toContain('4-Stage Civic Verification Briefing');
    expect(html).toContain('Timed Triage (Non-Punitive)');
    expect(html).toContain('Practice Mode (Untimed)');
    expect(html).toContain('Start Misinformation Triage Arena');
    expect(html).toContain('Educational Only — No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Dated References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('data-reduced-motion="true"');

    // Never prompt for real Aadhaar, password, or uploaded documents
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-content states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading Fictional Civic Message Scenarios...');
    expect(loadingHtml).toContain('role="status"');

    const errorHtml = renderPage({
      error: 'Corrupted triage pack payload',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...TRIAGE_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Triage Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: TRIAGE_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'MSG-PACK-OFFLINE-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Scenario Pack Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Fictional Pack');
  });

  it('renders full player journey across clue inspection, soft-timer expiry, feedback, resume, and debrief', () => {
    let session = createTriageSession({
      pack: TRIAGE_SCENARIO_PACK,
      scenarioId: 'MSG-PACK-SUBSIDY-01',
      mode: TRIAGE_MODES.TIMED_TRIAGE,
      referenceDate: refDate,
    });

    session = tickTimer({ session, secondsElapsed: 90 });
    session = inspectClue({ session, clueId: 'clue-s1-source' });
    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: TRIAGE_SCENARIO_PACK,
      session,
      optionId: 's1-opt-misleading',
      referenceDate: refDate,
    });
    session = revealHint({ session, hintId: 'hint-s1-2' });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('role="timer"');
    expect(playingHtml).toContain('Soft timer reached 0:00 — Zero points deducted!');
    expect(playingHtml).toContain('Practice Hint (Zero Penalty):');
    expect(playingHtml).toContain('Evidence Supporting Preferred Verification Answer');
    expect(playingHtml).toContain('Uncertainty &amp; Source Quality Note:');

    // Complete remaining stages
    const ordered = getOrderedLevels(TRIAGE_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal || session.stageCompleted) break;
        session = applyDecision({
          pack: TRIAGE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({ pack: TRIAGE_SCENARIO_PACK, session });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      TRIAGE_DATA_VERSION,
      TRIAGE_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Triage');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Educational Debrief Complete');
    expect(debriefHtml).toContain('Verify Before You Share — Practice Debrief &amp; Evidence Summary');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Replay This Message Pack');
  });

  it('supports Plain Language Mode copy across screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Fake Cash Grant &amp; Old Ration Forward (Sample #01)');
    expect(plainHtml).toContain('Stage 1: Check Who Sent It, When, and Where the Link Goes');
  });

  it('integrates with Navbar active state, App routes, and accessible CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/misinformation-triage-arena']}>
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

    expect(navHtml).toContain('href="/misinformation-triage-arena"');
    expect(navHtml).toContain('Misinformation Triage Arena');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/misinformation-triage-arena"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/misinformation-triage-arena');
    expect(appSource).toContain('/civic-misinformation-triage');
    expect(appSource).toContain('/verify-before-you-share');

    const cssSource = readFileSync('src/pages/MisinformationTriageArenaPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
