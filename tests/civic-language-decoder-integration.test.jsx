import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import CivicLanguageDecoderPage from '../src/pages/CivicLanguageDecoderPage.jsx';
import { DECODER_SCHEMA_VERSION } from '../src/data/civicLanguageDecoderSchema.js';
import {
  CIVIC_LANGUAGE_DECODER_PACK,
  DECODER_DATA_VERSION,
} from '../src/data/civicLanguageDecoderScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createDecoderSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/civicLanguageDecoderEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/civicLanguageDecoderStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-decoder-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('Civic Language Decoder — Integration & Accessibility Tests (#3546)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-decoder-1', role: 'citizen' };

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
            <CivicLanguageDecoderPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry screen with fictional labels, non-inference notice, dated sources, reduced motion, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Civic Language Decoder');
    expect(html).toContain('FICTIONAL SAMPLE NOTICES');
    expect(html).toContain('FICTIONAL SAMPLE NOTICE — FOR PRACTICE ONLY');
    expect(html).toContain('Educational Practice Only — Zero Personal Data &amp; No Legal Eligibility Inference:');
    expect(html).toContain('Untimed Practice Mode (Recommended)');
    expect(html).toContain('Start Decoding Notice');
    expect(html).toContain('Verified Official References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified References Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-notice edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading Civic Language Decoder');

    const errorHtml = renderPage({
      error: 'Unable to parse notice pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Notices');

    const emptyHtml = renderPage({
      scenarioPack: { ...CIVIC_LANGUAGE_DECODER_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Notice Scenarios Available');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session: unavailableSession,
      scenarioId: 'NOTICE-PDS-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Notice Scenario Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Practice Notice');
  });

  it('renders active gameplay with hints, side-by-side reviewed comparison, consent resume, and final debrief', () => {
    let session = createDecoderSession({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      scenarioId: 'NOTICE-WARD-TAX-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-tax-s1-n1' });
    session = applyDecision({
      pack: CIVIC_LANGUAGE_DECODER_PACK,
      session,
      optionId: 'tax-s1-n1-opt-provisional',
      referenceDate: refDate,
    });
    session = revealHint({ session, hintId: 'hint-tax-s1-n2' });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Stage 1 of 4');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('aria-expanded="true"');
    expect(playingHtml).toContain('Hint Shown (No Penalty)');
    expect(playingHtml).toContain('Your Decoded Answer');
    expect(playingHtml).toContain('Reviewed Plain-Language Explanation');
    expect(playingHtml).toContain('Evidence Supporting Preferred Answer:');
    expect(playingHtml).toContain('Accurate Decode');

    // Complete remaining stages
    const levels = getOrderedLevels(CIVIC_LANGUAGE_DECODER_PACK, 'NOTICE-WARD-TAX-01');
    for (const level of levels) {
      let guard = 0;
      while (session.currentNodeId && guard < 10) {
        const node = level.nodes.find((n) => n.id === session.currentNodeId);
        session = applyDecision({
          pack: CIVIC_LANGUAGE_DECODER_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
        guard += 1;
      }
      if (session.pendingNextLevelId) {
        session = advanceToNextStage({
          pack: CIVIC_LANGUAGE_DECODER_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ storage: memoryStorage, actor: testActor });
    const saveResult = saveProgressWithConsent(session, {
      storage: memoryStorage,
      actor: testActor,
    });
    expect(saveResult.ok).toBe(true);

    const resumed = loadProgressIfConsented(
      DECODER_DATA_VERSION,
      DECODER_SCHEMA_VERSION,
      { storage: memoryStorage, actor: testActor }
    );
    expect(resumed.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Game');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: resumed.session,
    });
    expect(debriefHtml).toContain('Notice Decoding Complete');
    expect(debriefHtml).toContain('Your Decoded Answers vs Reviewed Plain-Language Guide');
    expect(debriefHtml).toContain('Clause-by-Clause Player vs Reviewed Plain-Language Comparison');
    expect(debriefHtml).toContain('No Legal Eligibility, Risk, Credibility, or Entitlement Inferred');
    expect(debriefHtml).toContain('Practice Another Notice');
  });

  it('supports Plain Language Mode copy across decoder screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Notice 1: City Tax Increase &amp; How to Reply Notice');
    expect(plainHtml).toContain('All letters here are pretend examples for practice.');
  });

  it('verifies accessibility CSS rules, Navbar navigation link, and existing App routes remain intact', () => {
    const cssSource = readFileSync('src/pages/CivicLanguageDecoderPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('data-reduced-motion');
    expect(cssSource).toContain('@media (max-width: 640px)');

    const navSource = readFileSync('src/components/Navbar.jsx', 'utf8');
    expect(navSource).toContain("to: '/civic-language-decoder'");
    expect(navSource).toContain("t('nav.civicLanguageDecoder', 'Civic Language Decoder')");
    expect(navSource).toContain("normalizedTarget === '/civic-language-decoder'");

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/civic-language-decoder');
    expect(appSource).toContain('/language-decoder');
    expect(appSource).toContain('/notice-decoder');
    expect(appSource).toContain('/services');
    expect(appSource).toContain('/eligibility');
    expect(appSource).toContain('/notice-explainer');
  });
});
