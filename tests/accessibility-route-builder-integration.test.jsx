import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import AccessibilityRouteBuilderPage from '../src/pages/AccessibilityRouteBuilderPage.jsx';
import { ACCESSIBILITY_ROUTE_SCHEMA_VERSION } from '../src/data/accessibilityRouteSchema.js';
import {
  ACCESSIBILITY_ROUTE_DATA_VERSION,
  ACCESSIBILITY_ROUTE_SCENARIO_PACK,
} from '../src/data/accessibilityRouteScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createChallengeSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/accessibilityRouteEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/accessibilityRouteStorage.js';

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

describe('Accessibility Route Builder Challenge — Integration & Accessibility Tests (#3537)', () => {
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
            <AccessibilityRouteBuilderPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, interactive map, access-need tester, banners, assumptions, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Accessibility Route Builder Challenge');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('Interactive Fictional Corridor Map &amp; Access-Need Journey Tester');
    expect(html).toContain('Wheelchair &amp; Mobility-Aid User');
    expect(html).toContain('Blind / Low-Vision &amp; Tactile User');
    expect(html).toContain('Deaf / Hard-of-Hearing User');
    expect(html).toContain('Older Adult / Caregiver with Stroller');
    expect(html).toContain('4-Stage Repair Briefing');
    expect(html).toContain('Start Accessibility Route Challenge');
    expect(html).toContain('Accessibility Model Assumptions');
    expect(html).toContain('ASM-RAMP-SLOPE');
    expect(html).toContain('Educational Only — No Eligibility, Risk, Credibility, or Entitlement Inference:');
    expect(html).toContain('Verified Official Accessibility Standards');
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
    expect(loadingHtml).toContain('Loading fictional accessibility route scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse route builder scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...ACCESSIBILITY_ROUTE_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'WARD-MEERA-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Corridor Data Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Fictional Corridor');
  });

  it('renders full multi-stage journey with hints, reasoning & preferred evidence, consent resume, and final debrief', () => {
    let session = createChallengeSession({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      scenarioId: 'WARD-SURYA-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
      session,
      optionId: 's1-ramp-compliant',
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
    expect(playingHtml).toContain('Harmonised Guidelines');

    const ordered = getOrderedLevels(ACCESSIBILITY_ROUTE_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: ACCESSIBILITY_ROUTE_SCENARIO_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      ACCESSIBILITY_ROUTE_DATA_VERSION,
      ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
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
    expect(debriefHtml).toContain('Accessible Journey Audit &amp; Repair Reflection Summary');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('4 / 4 profiles pass');
    expect(debriefHtml).toContain('Replay This Corridor');
  });

  it('supports Plain Language Mode copy across route builder screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Suryanagar Bus Stop to Citizen Office (Practice Map #01)');
    expect(plainHtml).toContain('Practice Map Only:');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/accessibility-route-builder']}>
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

    expect(navHtml).toContain('href="/accessibility-route-builder"');
    expect(navHtml).toContain('Accessibility Route Builder');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/accessibility-route-builder"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/accessibility-route-builder');
    expect(appSource).toContain('/accessibility-route-challenge');
    expect(appSource).toContain('/repair-public-journey');

    const cssSource = readFileSync('src/pages/AccessibilityRouteBuilderPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
