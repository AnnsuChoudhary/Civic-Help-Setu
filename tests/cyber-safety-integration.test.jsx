import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import CyberSafetyEscapeRoomPage from '../src/pages/CyberSafetyEscapeRoomPage.jsx';
import {
  CYBER_ESCAPE_SCHEMA_VERSION,
  ESCAPE_MODES,
} from '../src/data/cyberSafetySchema.js';
import {
  CYBER_SAFETY_DATA_VERSION,
  CYBER_SAFETY_SCENARIO_PACK,
} from '../src/data/cyberSafetyScenarios.js';
import {
  advanceAfterDecision,
  applyDecision,
  createEscapeSession,
  getOrderedRooms,
  inspectClue,
  revealHint,
  switchScenario,
} from '../src/services/cyberSafetyEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/cyberSafetyStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-cyber-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Civic Cyber-Safety Escape Room — Integration & Accessibility Tests (#3539)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-cyber-1', role: 'citizen' };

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
            <CyberSafetyEscapeRoomPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, mock-screen & non-inference notices, 5 room previews, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Civic Cyber-Safety Escape Room: Defend a Fictional Service Account');
    expect(html).toContain('FICTIONAL MOCK SCREENS ONLY');
    expect(html).toContain(
      'Educational Only — No Legal Eligibility, Risk, Credibility, or Entitlement Inference:'
    );
    expect(html).toContain('5-Room Cyber-Safety Briefing');
    expect(html).toContain('Practice Mode (Untimed, No Score Pressure)');
    expect(html).toContain('Guided Escape Run (Untimed Educational Scoring)');
    expect(html).toContain('Room 1: Phishing Alert');
    expect(html).toContain('Room 5: Containment, Evidence &amp; Safe Reporting');
    expect(html).toContain('Verified Official Cyber-Safety References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Unverified Content (Flagged)');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    // Never collects real passwords, files, or Aadhaar
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-scenario states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading cyber-safety escape rooms');

    const errorHtml = renderPage({
      error: 'Unable to parse cyber-safety pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...CYBER_SAFETY_SCENARIO_PACK, rooms: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Escape Rooms Available');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Mode Active:');

    const unavailableSession = switchScenario(
      createEscapeSession({ pack: CYBER_SAFETY_SCENARIO_PACK, referenceDate: refDate }),
      CYBER_SAFETY_SCENARIO_PACK,
      'ACCT-REGIONAL-DRAFT-03',
      refDate
    );
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Switch to Available Scenario A');
  });

  it('renders active room gameplay with mock screens, clue inspection, hints, immediate evidence feedback, and completion debrief', () => {
    let session = createEscapeSession({
      pack: CYBER_SAFETY_SCENARIO_PACK,
      mode: ESCAPE_MODES.GUIDED_CHALLENGE,
      referenceDate: refDate,
    });
    session = inspectClue(session, 'clue-r1-shorturl');
    session = revealHint(session, 'hint-r1-n1-1');
    session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, 'r1-n1-opt-safe');

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });

    expect(playingHtml).toContain('MOCK SMS SCREEN');
    expect(playingHtml).toContain('Synthetic Display Only • No Credentials Collected');
    expect(playingHtml).toContain('Safe Containment');
    expect(playingHtml).toContain('Preferred Action &amp; Supporting Evidence');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('Official government portals use verified .gov.in');

    // Complete all 5 rooms and inspect debrief
    session = advanceAfterDecision(session, CYBER_SAFETY_SCENARIO_PACK);
    session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, 'r1-n2-opt-safe');
    session = advanceAfterDecision(session, CYBER_SAFETY_SCENARIO_PACK);

    const rooms = getOrderedRooms(CYBER_SAFETY_SCENARIO_PACK).slice(1);
    for (const room of rooms) {
      for (const node of room.nodes) {
        session = applyDecision(session, CYBER_SAFETY_SCENARIO_PACK, node.preferredOptionId);
        session = advanceAfterDecision(session, CYBER_SAFETY_SCENARIO_PACK);
      }
    }

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: session,
    });

    expect(debriefHtml).toContain('5-Room Escape Drill Complete');
    expect(debriefHtml).toContain('Debrief: Fictional Service Account Defense Summary');
    expect(debriefHtml).toContain('Score: 200/200 (Untimed)');
    expect(debriefHtml).toContain('5 / 5');
    expect(debriefHtml).toContain('10 / 10');
    expect(debriefHtml).toContain('Key Safe-Practice Takeaways');
  });

  it('supports untimed practice mode and consent-gated resume persistence', () => {
    let practiceSession = createEscapeSession({
      pack: CYBER_SAFETY_SCENARIO_PACK,
      mode: ESCAPE_MODES.PRACTICE_UNTIMED,
      referenceDate: refDate,
    });
    practiceSession = applyDecision(
      practiceSession,
      CYBER_SAFETY_SCENARIO_PACK,
      'r1-n1-opt-safe'
    );
    practiceSession = advanceAfterDecision(practiceSession, CYBER_SAFETY_SCENARIO_PACK);

    grantStorageConsent({ storage: memoryStorage, actor: testActor });
    const saveResult = saveProgressWithConsent(practiceSession, {
      storage: memoryStorage,
      actor: testActor,
    });
    expect(saveResult.ok).toBe(true);

    const loaded = loadProgressIfConsented(
      CYBER_SAFETY_DATA_VERSION,
      CYBER_ESCAPE_SCHEMA_VERSION,
      { storage: memoryStorage, actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Run');

    const practicePlayHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: practiceSession,
    });
    expect(practicePlayHtml).toContain('Practice Mode • Untimed');
  });

  it('integrates with Navbar Explore drawer and active route matching', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/cyber-safety-escape-room']}>
        <ThemeProvider>
          <LanguageProvider>
            <NetworkProvider>
              <ToastProvider>
                <Navbar initialOpen />
              </ToastProvider>
            </NetworkProvider>
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(navHtml).toContain('Cyber-Safety Escape Room');
    expect(navHtml).toContain('/cyber-safety-escape-room');
  });

  it('ships responsive, reduced-motion, and focus-visible CSS rules', () => {
    const css = readFileSync(
      new URL('../src/pages/CyberSafetyEscapeRoomPage.css', import.meta.url),
      'utf8'
    );
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.cse-reduced-motion');
    expect(css).toContain('@media (max-width: 640px)');
  });
});
