import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import ForestCommonsGamePage from '../src/pages/ForestCommonsGamePage.jsx';
import { FOREST_GAME_SCHEMA_VERSION } from '../src/data/forestCommonsSchema.js';
import {
  FOREST_COMMONS_DATA_VERSION,
  FOREST_COMMONS_SCENARIO_PACK,
} from '../src/data/forestCommonsScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createGameSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/forestCommonsEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/forestCommonsStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-forest-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Forest Commons Stewardship Game — Integration & Accessibility Tests (#3544)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-forest-1', role: 'citizen' };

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
            <ForestCommonsGamePage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, rights-vs-duties legend, interactive commons map, dated/flagged sources, and zero PII inputs', () => {
    const html = renderPage();

    expect(html).toContain('Forest Commons Stewardship Game: Map Rights, Duties and Ecology');
    expect(html).toContain('FICTIONAL VILLAGE SCENARIOS');
    expect(html).toContain('4-Stage Collaborative Briefing');
    expect(html).toContain('Start Forest Stewardship Game');
    expect(html).toContain('Forest Commons Key: Rights vs. Ecological Duties');
    expect(html).toContain('Interactive Fictional Commons Map: Zones, Rights &amp; Safeguards');
    expect(html).toContain('Educational Only — No Legal Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Forest &amp; Biodiversity References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged:');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    // Never renders Aadhaar, password, or document upload fields
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-scenario states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading fictional forest commons scenarios');

    const errorHtml = renderPage({
      error: 'Unable to validate forest commons scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Game');

    const emptyHtml = renderPage({
      scenarioPack: { ...FOREST_COMMONS_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Forest Village Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'VILLAGE-MANGROVE-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Village Scenario Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Fictional Village');
  });

  it('renders full multi-stage gameplay with hints, preferred-answer evidence, consent resume, and final debrief', () => {
    let session = createGameSession({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      scenarioId: 'VILLAGE-SAL-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: FOREST_COMMONS_SCENARIO_PACK,
      session,
      optionId: 's1-opt-cr-shared',
      referenceDate: refDate,
    });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('Practice Hint (Zero Penalty):');
    expect(playingHtml).toContain('Why This Outcome Occurred');
    expect(playingHtml).toContain('Evidence Supporting Your Preferred Choice');
    expect(playingHtml).toContain('Ministry of Tribal Affairs (MoTA)');

    const ordered = getOrderedLevels(FOREST_COMMONS_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: FOREST_COMMONS_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: FOREST_COMMONS_SCENARIO_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      FOREST_COMMONS_DATA_VERSION,
      FOREST_GAME_SCHEMA_VERSION,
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
    expect(debriefHtml).toContain('Forest Commons Stewardship Reflection &amp; Rights-Duties Balance');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Replay This Fictional Village');
  });

  it('supports Plain Language Mode copy across entry and gameplay screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Salban Village Forest (Fictional Practice Village #01)');
    expect(plainHtml).toContain('Practice Game Only:');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/forest-commons-game']}>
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

    expect(navHtml).toContain('href="/forest-commons-game"');
    expect(navHtml).toContain('Forest Commons Game');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/forest-commons-game"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/forest-commons-game');
    expect(appSource).toContain('/forest-commons-stewardship');
    expect(appSource).toContain('/forest-rights-map-game');

    const cssSource = readFileSync('src/pages/ForestCommonsGamePage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
