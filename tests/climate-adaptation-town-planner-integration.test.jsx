import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import LearnRoutes from '../src/learn/LearnRoutes.jsx';
import ClimateTownPlannerGame from '../src/components/climatePlanner/ClimateTownPlannerGame.jsx';
import ClimateAdaptationTownPlannerPage from '../src/pages/ClimateAdaptationTownPlannerPage.jsx';
import { CLIMATE_PLANNER_SCENARIO_PACK } from '../src/data/climatePlannerScenarios.js';
import {
  advanceStage,
  applyStageDecision,
  createPlannerSession,
  placeIntervention,
  submitPlacementStage,
} from '../src/services/climatePlannerEngine.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-test-3534', role: 'citizen' }, logout: vi.fn() }),
  useOptionalAuth: () => ({ user: { id: 'citizen-test-3534', role: 'citizen' } }),
  AuthProvider: ({ children }) => children,
}));

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Climate Adaptation Town Planner — Integration & Accessibility Tests (#3534)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-21T00:00:00Z');

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    const matchMediaFn = vi.fn((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaFn);
    vi.stubGlobal('window', { matchMedia: matchMediaFn, localStorage: memoryStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderPlanner(props = {}, initialRoute = '/learn/climate-adaptation-town-planner') {
    return renderToStaticMarkup(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ThemeProvider>
          <NetworkProvider>
            <ToastProvider>
              <LanguageProvider>
                <ClimateAdaptationTownPlannerPage
                  referenceDate={refDate}
                  storage={memoryStorage}
                  {...props}
                />
              </LanguageProvider>
            </ToastProvider>
          </NetworkProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
  }

  it('renders entry screen with synthetic disclaimers, official/stale/unverified sources, and single h1', () => {
    const html = renderPlanner();

    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect(html).toContain('Climate Adaptation Town Planner');
    expect(html).toContain('Synthetic Data Only');
    expect(html).toContain('Never enter Aadhaar, bank details, passwords, OTPs');
    expect(html).toContain('Educational Practice — Not a Legal Assessment');
    expect(html).toContain('STALE_SOURCE');
    expect(html).toContain('UNVERIFIED_SOURCE');
    expect(html).toContain('National (India)');
    expect(html).toContain('2024-03-15');
    expect(html).toContain('ctp-reduced-motion');
  });

  it('renders Stage 2 interactive ward grid with all 5 interventions, budget telemetry, and ARIA progressbars', () => {
    let session = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-surajpur-canal',
      referenceDate: refDate,
    });
    session = applyStageDecision(session, CLIMATE_PLANNER_SCENARIO_PACK, 'opt_w14_s1_integrated').session;
    session = advanceStage(session, CLIMATE_PLANNER_SCENARIO_PACK);
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_shade_canopy').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_water_standpost').session;

    const html = renderPlanner({
      initialScreenPhase: 'playing',
      initialSession: session,
    });

    expect(html).toContain('Native Shade Canopy');
    expect(html).toContain('Permeable Paving &amp; Bioswale Trench');
    expect(html).toContain('Accessible Drinking Water Standpost');
    expect(html).toContain('Step-Free Tactile &amp; Shaded Corridor');
    expect(html).toContain('Community Cooling Shelter');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('₹7L / ₹22L');
  });

  it('completes full 4-stage player journey through debrief & scenario replay with non-determination guarantees', () => {
    let session = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-surajpur-canal',
      referenceDate: refDate,
    });
    session = applyStageDecision(session, CLIMATE_PLANNER_SCENARIO_PACK, 'opt_w14_s1_integrated').session;
    session = advanceStage(session, CLIMATE_PLANNER_SCENARIO_PACK);
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_shade_canopy').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_market_chowk', 'int_water_standpost').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_canal_basti', 'int_bioswale_drainage').session;
    session = placeIntervention(session, CLIMATE_PLANNER_SCENARIO_PACK, 'zone_health_corridor', 'int_accessible_route').session;
    session = submitPlacementStage(session, CLIMATE_PLANNER_SCENARIO_PACK).session;
    session = advanceStage(session, CLIMATE_PLANNER_SCENARIO_PACK);
    session = applyStageDecision(session, CLIMATE_PLANNER_SCENARIO_PACK, 'opt_w14_s3_hybrid_resilience').session;
    session = advanceStage(session, CLIMATE_PLANNER_SCENARIO_PACK);

    const html = renderPlanner({
      initialScreenPhase: 'playing',
      initialSession: session,
    });

    expect(html).toContain('Untimed Practice Complete');
    expect(html).toContain('Scenario Replay: Step-by-Step Decision');
    expect(html).toContain('Frame 4 of 4');
    expect(html).toContain('never infer a person’s legal eligibility');
  });

  it('renders loading, empty, error, offline, and unavailable content states cleanly', () => {
    const loadingHtml = renderPlanner({ loading: true });
    expect(loadingHtml).toContain('Loading Climate Adaptation Town Planner');
    expect(loadingHtml).toContain('aria-busy="true"');

    const emptyHtml = renderPlanner({
      scenarioPack: { ...CLIMATE_PLANNER_SCENARIO_PACK, scenarios: {} },
    });
    expect(emptyHtml).toContain('No Ward Scenarios Loaded');

    const errorHtml = renderPlanner({ error: 'Network read failure' });
    expect(errorHtml).toContain('Unable to Load Town Planner');
    expect(errorHtml).toContain('role="alert"');

    const unavailableSession = createPlannerSession({
      pack: CLIMATE_PLANNER_SCENARIO_PACK,
      scenarioId: 'ward-himalayan-pilot',
    });
    const unavailableHtml = renderPlanner({
      initialScreenPhase: 'playing',
      initialSession: unavailableSession,
    });
    expect(unavailableHtml).toContain('Ward Scenario Unavailable');
    expect(unavailableHtml).toContain('Switch to Active Synthetic Ward');

    const offlineHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ClimateTownPlannerGame
          scenarioPack={CLIMATE_PLANNER_SCENARIO_PACK}
          isOnline={false}
          reducedMotion
          storage={memoryStorage}
          referenceDate={refDate}
        />
      </MemoryRouter>
    );
    expect(offlineHtml).toContain('Offline Mode Active');
    expect(offlineHtml).toContain('ctp-reduced-motion');
  });

  it('integrates with Civic Help Setu Navbar, LearnRoutes, and responsive reduced-motion CSS', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/learn/climate-adaptation-town-planner']}>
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
    expect(navHtml).toContain('/learn/climate-adaptation-town-planner');
    expect(navHtml).toContain('Climate Adaptation Town Planner');
    expect(navHtml).toContain('aria-current="page"');

    const routeFile = readFileSync(
      'src/learn/routes/climate-adaptation-town-planner.js',
      'utf8'
    );
    expect(routeFile).toContain('climate-adaptation-town-planner');
    expect(LearnRoutes).toBeTypeOf('function');

    const css = readFileSync('src/pages/ClimateAdaptationTownPlannerPage.css', 'utf8');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (min-width: 720px)');
    expect(css).toContain('min-height: 44px');
  });
});
