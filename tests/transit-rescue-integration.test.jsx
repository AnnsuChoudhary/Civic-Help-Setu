import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import PublicTransitRescuePage from '../src/pages/PublicTransitRescuePage.jsx';
import { TRANSIT_RESCUE_SCHEMA_VERSION } from '../src/data/transitRescueSchema.js';
import {
  TRANSIT_RESCUE_DATA_VERSION,
  TRANSIT_RESCUE_SCENARIO_PACK,
} from '../src/data/transitRescueScenarios.js';
import {
  advanceTransitStage,
  applyTransitDecision,
  createTransitSession,
  getOrderedLevels,
  revealTransitHint,
  switchTransitScenario,
} from '../src/services/transitRescueEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/transitRescueStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-transit-1', role: 'citizen' }, logout: vi.fn() }),
  AuthProvider: ({ children }) => children,
}));
vi.mock('../src/components/common/PlainLanguageToggle', () => ({ default: () => null }));
vi.mock('../src/components/common/OfflineCacheStatusModal', () => ({ default: () => null }));
vi.mock('../src/components/emergency/EmergencyHelplineModal', () => ({ default: () => null }));
vi.mock('../src/components/common/VoiceSearchInput', () => ({ default: () => null }));
vi.mock('../src/components/navigation/MultilingualVoiceNavigationModal', () => ({ default: () => null }));

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Public Transit Network Rescue — Integration & Accessibility Tests (#3545)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-transit-1', role: 'citizen' };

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
            <PublicTransitRescuePage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, synthetic & non-inference banners, fictional bus/metro legs, assumptions, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Public Transit Network Rescue: Design an Equitable Last-Mile Journey');
    expect(html).toContain('FICTIONAL / SYNTHETIC SCENARIO DATA');
    expect(html).toContain('4-Stage Route &amp; Redressal Briefing');
    expect(html).toContain('Start Last-Mile Route Rescue');
    expect(html).toContain('Fictional Feeder Bus B-12');
    expect(html).toContain('Fictional Metro Line 2 (Blue)');
    expect(html).toContain('Puzzle Assumptions (Transparent &amp; Non-Forecast)');
    expect(html).toContain('ASM-TRANSFER-BUFFER');
    expect(html).toContain('Educational Only — No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Transport &amp; Accessibility References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-corridor edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic public transit corridors');

    const errorHtml = renderPage({
      error: 'Unable to parse corridor scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...TRANSIT_RESCUE_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Transit Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchTransitScenario({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'CORRIDOR-NIGHT-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Corridor Data Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Synthetic Corridor');
  });

  it('renders multi-stage gameplay with hints, reasoning & preferred-answer evidence, consent resume, complaint routes, and final debrief', () => {
    let session = createTransitSession({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      scenarioId: 'CORRIDOR-URBAN-01',
      referenceDate: refDate,
    });

    session = revealTransitHint({ session, hintId: 'hint-s1-1' });
    const hintPlayingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(hintPlayingHtml).toContain('Practice Hint (Zero Penalty):');

    session = applyTransitDecision({
      pack: TRANSIT_RESCUE_SCENARIO_PACK,
      session,
      optionId: 's1-lowfloor-feeder',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('Why This Outcome Occurred');
    expect(playingHtml).toContain('Evidence Supporting Your Preferred Choice');
    expect(playingHtml).toContain('Affordability');
    expect(playingHtml).toContain('Reliability &amp; Transfer Windows');
    expect(playingHtml).toContain('Accessibility &amp; Inclusion');

    // Complete remaining decisions across all 4 stages
    const ordered = getOrderedLevels(TRANSIT_RESCUE_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyTransitDecision({
          pack: TRANSIT_RESCUE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
        if (session.completedLevelIds.includes(lvl.id)) break;
      }
      if (i < ordered.length - 1) {
        session = advanceTransitStage({
          pack: TRANSIT_RESCUE_SCENARIO_PACK,
          session,
        });
      }
    }

    // Save with consent & verify resume button appears on entry screen
    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      TRANSIT_RESCUE_DATA_VERSION,
      TRANSIT_RESCUE_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Journey');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Educational Debrief Complete');
    expect(debriefHtml).toContain('Last-Mile Equity &amp; Complaint Readiness Reflection');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Service-Complaint &amp; Accessibility Escalation Routes');
    expect(debriefHtml).toContain('CMP-BUS-SKIP-OR-RAMP');
    expect(debriefHtml).toContain('Replay This Corridor Scenario');
  });

  it('supports Plain Language Mode copy across transit rescue screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Naya Nagar Bus + Metro Hospital Trip (Sample #01)');
    expect(plainHtml).toContain('Practice Game Only:');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/transit-rescue-game']}>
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

    expect(navHtml).toContain('href="/transit-rescue-game"');
    expect(navHtml).toContain('Transit Network Rescue');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/transit-rescue-game"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/transit-rescue-game');
    expect(appSource).toContain('/public-transit-rescue');
    expect(appSource).toContain('/last-mile-journey-puzzle');

    const cssSource = readFileSync('src/pages/PublicTransitRescuePage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
