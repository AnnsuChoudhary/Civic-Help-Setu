import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import PublicHearingRoleplayStudioPage from '../src/pages/PublicHearingRoleplayStudioPage.jsx';
import { PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION } from '../src/data/publicHearingRoleplaySchema.js';
import {
  PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
  PUBLIC_HEARING_ROLEPLAY_PACK,
} from '../src/data/publicHearingRoleplayScenarios.js';
import {
  advanceToNextStage,
  applyDecision,
  createRoleplaySession,
  getOrderedLevels,
  revealHint,
  selectPlayerRole,
  switchScenario,
  toggleEvidenceSubmission,
} from '../src/services/publicHearingRoleplayEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/publicHearingRoleplayStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-test-3536', role: 'citizen' }, logout: vi.fn() }),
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

describe('Public Hearing Roleplay Studio — Integration & Accessibility Tests (#3536)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-test-3536', role: 'citizen' };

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
            <PublicHearingRoleplayStudioPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, all 5 stakeholder roles, proposal clauses, synthetic/non-inference banners, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('Public Hearing Roleplay Studio: Negotiate a Community Decision');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('Select Your Lead Stakeholder Role (Multi-Role Hearing)');
    expect(html).toContain('Residents Association');
    expect(html).toContain('Municipal Official');
    expect(html).toContain('Disability Advocate');
    expect(html).toContain('Street Vendors Collective');
    expect(html).toContain('Environmental Group');
    expect(html).toContain('SYNTH-PROP-W14-2026');
    expect(html).toContain('Open Public Hearing Session');
    expect(html).toContain('Fairness Model Assumptions (Transparent &amp; Non-Binding)');
    expect(html).toContain('Educational Only — No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Statutory &amp; Consultation References');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-proposal edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic public hearing scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse public hearing scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Scenarios');

    const emptyHtml = renderPage({
      scenarioPack: { ...PUBLIC_HEARING_ROLEPLAY_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Scenarios Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session: unavailableSession,
      scenarioId: 'WARD-TRANSIT-HUB-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('Proposal Data Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Synthetic Proposal');
  });

  it('completes full multi-role journey with evidence submission, hints, reasoning, consent resume, and documented outcome debrief', () => {
    let session = createRoleplaySession({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      scenarioId: 'WARD-MARKET-PLAZA-01',
      selectedRoleId: 'disability_advocate',
      referenceDate: refDate,
    });
    session = selectPlayerRole({ session, roleId: 'vendor' });
    session = toggleEvidenceSubmission({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      evidenceId: 'ev-tvc-survey',
    });
    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyDecision({
      pack: PUBLIC_HEARING_ROLEPLAY_PACK,
      session,
      optionId: 's1-accessible-30day',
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
    expect(playingHtml).toContain('Submit Evidence to the Hearing Record');
    expect(playingHtml).toContain('Submitted (Remove from Record)');

    // Complete all 4 stages
    const ordered = getOrderedLevels(PUBLIC_HEARING_ROLEPLAY_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyDecision({
          pack: PUBLIC_HEARING_ROLEPLAY_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: PUBLIC_HEARING_ROLEPLAY_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
      PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Hearing');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Documented Outcome Ready');
    expect(debriefHtml).toContain('Documented Community Decision &amp; Fairness Debrief');
    expect(debriefHtml).toContain('Documented Community Hearing Outcome Record (Educational)');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('Replay This Hearing Proposal');
  });

  it('supports Plain Language Mode copy across studio screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Ward 14 Market Street &amp; Accessible Walkways Plan (Practice)');
    expect(plainHtml).toContain('Practice Simulation Only:');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/public-hearing-roleplay-studio']}>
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

    expect(navHtml).toContain('href="/public-hearing-roleplay-studio"');
    expect(navHtml).toContain('Public Hearing Roleplay Studio');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/public-hearing-roleplay-studio"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/public-hearing-roleplay-studio');
    expect(appSource).toContain('/public-hearing-studio');
    expect(appSource).toContain('/community-decision-roleplay');

    const cssSource = readFileSync('src/pages/PublicHearingRoleplayStudioPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
