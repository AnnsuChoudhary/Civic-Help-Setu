import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import SafeMigrationGamePage from '../src/pages/SafeMigrationGamePage.jsx';
import SafeMigrationGame from '../src/components/safeMigration/SafeMigrationGame.jsx';
import { SAFE_MIGRATION_SCENARIO_PACK } from '../src/data/safeMigrationScenarios.js';
import {
  SIMULATOR_MODES,
  advanceToNextLevel,
  applyDecision,
  createGameSession,
  revealHint,
} from '../src/services/safeMigrationEngine.js';
import {
  deleteAllGameData,
  grantStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../src/services/safeMigrationStorage.js';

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

describe('Safe Migration Planning Game — Integration & Accessibility Tests (#3553)', () => {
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
            <SafeMigrationGamePage
              referenceDate={new Date('2026-12-19T00:00:00Z')}
              {...props}
            />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders initial game page with synthetic banner, non-inference notice, safe-exit bar, provenance split, and zero sensitive inputs', () => {
    const html = renderPageHtml();

    expect(html).toContain('Safe Migration Planning Game');
    expect(html).toContain('SYNTHETIC PRACTICE DATA');
    expect(html).toContain('No Eligibility, Legal, or Risk Inference:');
    expect(html).toContain('Emergency-Safe Exit &amp; Support');
    expect(html).toContain('Verified Statutory &amp; Official Sources');
    expect(html).toContain('User-Reported Experiences (Unverified)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('Level 1: Work Offer &amp; Contract Verification');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('resumes a complete 4-level consented journey and renders hints, evidence reasoning, and non-competitive summary', () => {
    let session = createGameSession({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      corridorCode: 'IN-OD-TO-TN',
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });

    session = revealHint({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, hintId: 'l1-h1' });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l1-opt-written-verify' });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l1-opt-safe-exit-l1' });
    expect(session.completedLevelIds).toContain('level-1-work-contract');

    session = advanceToNextLevel({ pack: SAFE_MIGRATION_SCENARIO_PACK, session });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l2-opt-verify-address-receipt' });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l2-opt-reject-locked-hostel' });
    expect(session.completedLevelIds).toContain('level-2-housing-safety');

    session = advanceToNextLevel({ pack: SAFE_MIGRATION_SCENARIO_PACK, session });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l3-opt-free-eshram' });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l3-opt-custody-masked-onorc' });
    expect(session.completedLevelIds).toContain('level-3-registration-docs');

    session = advanceToNextLevel({ pack: SAFE_MIGRATION_SCENARIO_PACK, session });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l4-opt-safe-exit-helplines' });
    session = applyDecision({ pack: SAFE_MIGRATION_SCENARIO_PACK, session, optionId: 'l4-opt-factual-dossier' });
    expect(session.completedLevelIds).toHaveLength(4);

    grantStorageConsent();
    saveProgressWithConsent(session);

    const html = renderPageHtml();
    expect(html).toContain('Journey Practice Summary: Safety-First Journey Planner');
    expect(html).toContain('Disabled (Non-competitive Learning)');
    expect(html).toContain('4 / 4');
    expect(html).toContain('STALE_SOURCE');
    expect(html).toContain('Why This Matters &amp; Official Evidence');

    // Reset and full delete cleanly restore initial state
    resetProgressOnly();
    const afterResetHtml = renderPageHtml();
    expect(afterResetHtml).toContain('Level 1: Work Offer &amp; Contract Verification');
    expect(afterResetHtml).not.toContain('Journey Practice Summary');

    deleteAllGameData();
    const afterDeleteHtml = renderPageHtml();
    expect(afterDeleteHtml).not.toContain('checked=""');
  });

  it('renders offline Emergency-Safe Exit checklist, toll-free dial links, and Corridor Checklist View', () => {
    const helplineHtml = renderToStaticMarkup(
      <SafeMigrationGame
        scenarioPack={SAFE_MIGRATION_SCENARIO_PACK}
        initialHelplinesOpen
        referenceDate={new Date('2026-12-19T00:00:00Z')}
      />
    );

    expect(helplineHtml).toContain('Emergency-Safe Exit Steps &amp; Official Helplines');
    expect(helplineHtml).toContain('4 Immediate Safe-Exit Steps');
    expect(helplineHtml).toContain('href="tel:112"');
    expect(helplineHtml).toContain('href="tel:14434"');
    expect(helplineHtml).toContain('href="tel:15100"');
    expect(helplineHtml).toContain('href="tel:181"');
    expect(helplineHtml).toContain('href="tel:1098"');
    expect(helplineHtml).toContain('href="tel:1930"');

    let refSession = createGameSession({
      pack: SAFE_MIGRATION_SCENARIO_PACK,
      corridorCode: 'IN-BR-TO-KA',
      mode: SIMULATOR_MODES.CORRIDOR_REFERENCE,
      referenceDate: new Date('2026-12-19T00:00:00Z'),
    });
    grantStorageConsent();
    saveProgressWithConsent(refSession);

    const refHtml = renderPageHtml();
    expect(refHtml).toContain('Pre-Travel Corridor Safety Reference');
    expect(refHtml).toContain('1. Work &amp; Contract Check');
    expect(refHtml).toContain('4. Helplines &amp; Safe Exit');
  });

  it('renders plain-language variants when Plain Language Mode is enabled', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const html = renderPageHtml();
    expect(html).toContain('Level 1: Check Your Job Offer Before You Travel');
    expect(html).toContain('The agent promises ₹18,000 a month on a voice message');
  });

  it('renders loading, empty, error, offline, and unavailable corridor states cleanly', () => {
    const loadingHtml = renderPageHtml({ loading: true });
    expect(loadingHtml).toContain('Loading Safe Migration Planning Game');
    expect(loadingHtml).toContain('role="status"');

    const errorHtml = renderPageHtml({ error: new Error('Scenario bundle failed') });
    expect(errorHtml).toContain('Unable to load scenario data');
    expect(errorHtml).toContain('Scenario bundle failed');
    expect(errorHtml).toContain('role="alert"');

    const emptyHtml = renderPageHtml({
      scenarioPack: { ...SAFE_MIGRATION_SCENARIO_PACK, levels: [] },
    });
    expect(emptyHtml).toContain('No migration practice scenarios available');

    const offlineHtml = renderToStaticMarkup(
      <SafeMigrationGame
        scenarioPack={SAFE_MIGRATION_SCENARIO_PACK}
        isOnline={false}
        reducedMotion
        referenceDate={new Date('2026-12-19T00:00:00Z')}
      />
    );
    expect(offlineHtml).toContain('You are currently offline');
    expect(offlineHtml).toContain('smg-reduced-motion');

    const unavailableHtml = renderToStaticMarkup(
      <SafeMigrationGame
        scenarioPack={SAFE_MIGRATION_SCENARIO_PACK}
        initialCorridorCode="IN-AS-TO-KL"
        referenceDate={new Date('2026-12-19T00:00:00Z')}
      />
    );
    expect(unavailableHtml).toContain('Corridor guidance unavailable for Assam -&gt; Kerala');
  });

  it('integrates with Navbar drawer and highlights active route', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/safe-migration-game']}>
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
    expect(navHtml).toContain('href="/safe-migration-game"');
    expect(navHtml).toContain('Safe Migration Planning Game');
    expect(navHtml).toContain('aria-current="page"');
  });

  it('satisfies accessibility, keyboard landmark, focus-visible, and reduced-motion requirements', () => {
    const html = renderPageHtml();
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('<fieldset class="smg-options-fieldset">');
    expect(html).toContain('<legend class="smg-options-legend">');

    const reducedHtml = renderToStaticMarkup(
      <SafeMigrationGame
        scenarioPack={SAFE_MIGRATION_SCENARIO_PACK}
        reducedMotion
        referenceDate={new Date('2026-12-19T00:00:00Z')}
      />
    );
    expect(reducedHtml).toContain('smg-reduced-motion');

    const css = readFileSync('src/pages/SafeMigrationGamePage.css', 'utf8');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('@media (max-width: 640px)');
  });
});
