import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import Navbar from '../src/components/Navbar.jsx';
import SchoolAuditQuestPage from '../src/pages/SchoolAuditQuestPage.jsx';
import { SCHOOL_AUDIT_SCHEMA_VERSION } from '../src/data/schoolAuditSchema.js';
import {
  SCHOOL_AUDIT_DATA_VERSION,
  SCHOOL_AUDIT_SCENARIO_PACK,
} from '../src/data/schoolAuditScenarios.js';
import {
  advanceToNextStage,
  applyAuditDecision,
  createAuditSession,
  getOrderedLevels,
  revealHint,
  switchScenario,
} from '../src/services/schoolAuditEngine.js';
import {
  grantStorageConsent,
  loadProgressIfConsented,
  saveProgressWithConsent,
} from '../src/services/schoolAuditStorage.js';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'citizen-audit-1', role: 'citizen' }, logout: vi.fn() }),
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

describe('School Infrastructure Audit Quest — Integration & Accessibility Tests (#3541)', () => {
  let memoryStorage;
  const refDate = new Date('2026-12-20T00:00:00Z');
  const testActor = { id: 'citizen-audit-1', role: 'citizen' };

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
            <SchoolAuditQuestPage referenceDate={refDate} {...props} />
          </NetworkProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

  it('renders entry briefing, synthetic & child-safety banners, complaint channels, provenance split, and zero sensitive inputs', () => {
    const html = renderPage();

    expect(html).toContain('School Infrastructure Audit Quest');
    expect(html).toContain('SYNTHETIC SCENARIO DATA');
    expect(html).toContain('5-Zone School Infrastructure Audit Briefing');
    expect(html).toContain('Start School Audit Quest');
    expect(html).toContain('Appropriate School Complaint &amp; Escalation Channels');
    expect(html).toContain('School Management Committee (SMC)');
    expect(html).toContain('Educational Only — No Eligibility, Credibility, or Risk Inference:');
    expect(html).toContain('Verified Official Education &amp; Safety Norms');
    expect(html).toContain('Stale or Unverified References (Flagged)');
    expect(html).toContain('Stale or Unverified Material Flagged');
    expect(html).toContain('data-reduced-motion="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('Enter Aadhaar');
  });

  it('renders loading, error, empty, offline, and unavailable-scenario edge states', () => {
    const loadingHtml = renderPage({ loading: true });
    expect(loadingHtml).toContain('Loading synthetic school infrastructure audit scenarios');

    const errorHtml = renderPage({
      error: 'Unable to parse school scenario pack',
      onRetry: () => {},
    });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry Loading Quest');

    const emptyHtml = renderPage({
      scenarioPack: { ...SCHOOL_AUDIT_SCENARIO_PACK, levels: [] },
      onResetPack: () => {},
    });
    expect(emptyHtml).toContain('No Inspection Zones Loaded');

    vi.stubGlobal('navigator', { onLine: false });
    const offlineHtml = renderPage();
    expect(offlineHtml).toContain('Offline Practice Mode Active:');

    vi.stubGlobal('navigator', { onLine: true });
    let unavailableSession = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      referenceDate: refDate,
    });
    unavailableSession = switchScenario({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session: unavailableSession,
      scenarioId: 'SCH-SYNTH-03',
      referenceDate: refDate,
    });
    const unavailableHtml = renderPage({ initialSession: unavailableSession });
    expect(unavailableHtml).toContain('School Scenario Temporarily Unavailable');
    expect(unavailableHtml).toContain('Switch to Available Sample School');
  });

  it('renders multi-stage gameplay with hints, reasoning, preferred evidence, structured report, consent resume, and debrief', () => {
    let session = createAuditSession({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      scenarioId: 'SCH-SYNTH-01',
      referenceDate: refDate,
    });

    session = revealHint({ session, hintId: 'hint-s1-1' });
    session = applyAuditDecision({
      pack: SCHOOL_AUDIT_SCENARIO_PACK,
      session,
      optionId: 's1-n1-precise-log',
      referenceDate: refDate,
    });
    session = revealHint({ session, hintId: 'hint-s1-2' });

    const playingHtml = renderPage({
      initialScreenPhase: 'playing',
      initialSession: session,
    });
    expect(playingHtml).toContain('Zone 1 of 5');
    expect(playingHtml).toContain('role="progressbar"');
    expect(playingHtml).toContain('aria-current="step"');
    expect(playingHtml).toContain('Practice Hint (Zero Penalty):');
    expect(playingHtml).toContain('Why This Observation Outcome Occurred');
    expect(playingHtml).toContain('Evidence Supporting the Preferred Audit Strategy');
    expect(playingHtml).toContain('Structured Observation Report (Synthetic &amp; Child-Safe)');
    expect(playingHtml).toContain('OBS-1-1');

    // Complete remaining decisions across all 5 zones
    const ordered = getOrderedLevels(SCHOOL_AUDIT_SCENARIO_PACK);
    for (let i = 0; i < ordered.length; i += 1) {
      const lvl = ordered[i];
      let guard = 0;
      while (guard < 10) {
        guard += 1;
        const node = lvl.nodes.find((n) => n.id === session.currentNodeId);
        if (!node || node.isTerminal) break;
        session = applyAuditDecision({
          pack: SCHOOL_AUDIT_SCENARIO_PACK,
          session,
          optionId: node.preferredOptionId,
          referenceDate: refDate,
        });
      }
      if (i < ordered.length - 1) {
        session = advanceToNextStage({
          pack: SCHOOL_AUDIT_SCENARIO_PACK,
          session,
        });
      }
    }

    grantStorageConsent({ actor: testActor });
    const saved = saveProgressWithConsent(session, { actor: testActor });
    expect(saved.ok).toBe(true);
    const loaded = loadProgressIfConsented(
      SCHOOL_AUDIT_DATA_VERSION,
      SCHOOL_AUDIT_SCHEMA_VERSION,
      { actor: testActor }
    );
    expect(loaded.status).toBe('loaded');

    const entryWithResumeHtml = renderPage();
    expect(entryWithResumeHtml).toContain('Resume Saved Audit');

    const debriefHtml = renderPage({
      initialScreenPhase: 'debrief',
      initialSession: loaded.session,
    });
    expect(debriefHtml).toContain('Educational Audit Debrief Complete');
    expect(debriefHtml).toContain('School Infrastructure Evidence &amp; Escalation Summary');
    expect(debriefHtml).toContain('200 / 200 (100%)');
    expect(debriefHtml).toContain('10 / 10');
    expect(debriefHtml).toContain('Replay This School Audit');
  });

  it('supports Plain Language Mode copy across quest screens', () => {
    memoryStorage.setItem('civicbridge_plain_lang', 'true');
    const plainHtml = renderPage();
    expect(plainHtml).toContain('Suryapur Village Primary School (Practice Sample #01)');
    expect(plainHtml).toContain('Practice Game Only:');
  });

  it('integrates with Navbar active navigation, App routes, and accessibility CSS rules', () => {
    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/school-infrastructure-audit-quest']}>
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

    expect(navHtml).toContain('href="/school-infrastructure-audit-quest"');
    expect(navHtml).toContain('School Audit Quest');
    const linkMatch = navHtml.match(
      /<a\b[^>]*href="\/school-infrastructure-audit-quest"[^>]*>[\s\S]*?<\/a>/
    );
    expect(linkMatch).not.toBeNull();
    expect(linkMatch[0]).toContain('aria-current="page"');
    expect(linkMatch[0]).toContain('is-active');

    const appSource = readFileSync('src/App.jsx', 'utf8');
    expect(appSource).toContain('/school-infrastructure-audit-quest');
    expect(appSource).toContain('/school-audit-quest');
    expect(appSource).toContain('/school-infrastructure-quest');

    const cssSource = readFileSync('src/pages/SchoolAuditQuestPage.css', 'utf8');
    expect(cssSource).toContain(':focus-visible');
    expect(cssSource).toContain('prefers-reduced-motion: reduce');
    expect(cssSource).toContain('@media (max-width: 640px)');
  });
});
