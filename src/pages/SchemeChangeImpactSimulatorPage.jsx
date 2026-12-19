import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FileDiff,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  GAME_MODES,
  NON_DETERMINATION_NOTICE,
  NOT_LIVE_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  PLAIN_NOT_LIVE_NOTICE,
  advanceStage,
  applyBranchDecision,
  computeProgressMetrics,
  createSessionState,
  findScenario,
  getLevelCatalog,
  getStageById,
  loadScenarios,
  restartSession,
  revealHint,
  setGameMode,
  setImpactMappingAnswer,
  submitImpactMappingStage,
  summarizeSourceHealth,
  updateReflectionNote,
} from '../services/schemeChangeImpactService';
import {
  clearAllSchemeSimProgress,
  getSchemeSimConsent,
  listSavedSchemeSimProgress,
  loadSchemeSimProgress,
  resetSchemeSimProgress,
  saveSchemeSimProgress,
  setSchemeSimConsent,
} from '../services/schemeChangeImpactStorage';
import VersionComparisonBoard from '../components/schemeChangeImpact/VersionComparisonBoard';
import ImpactMappingStage from '../components/schemeChangeImpact/ImpactMappingStage';
import BranchingDecisionStage from '../components/schemeChangeImpact/BranchingDecisionStage';
import SimulationDebriefPanel from '../components/schemeChangeImpact/SimulationDebriefPanel';
import SourceProvenancePanel from '../components/schemeChangeImpact/SourceProvenancePanel';
import './SchemeChangeImpactSimulatorPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function SchemeChangeImpactSimulatorIndex({
  scenarios: providedScenarios,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const scenarios = useMemo(
    () => (providedScenarios !== undefined ? providedScenarios : loadScenarios()),
    [providedScenarios]
  );
  const levels = getLevelCatalog();

  const [levelFilter, setLevelFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getSchemeSimConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedSchemeSimProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getSchemeSimConsent(storage, actorId));
    setSavedMap(listSavedSchemeSimProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q) ||
        sc.sourceVersion.toLowerCase().includes(q) ||
        (sc.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [levelFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setSchemeSimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedSchemeSimProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved scheme simulator progress deleted.'
    );
  };

  const handleDeleteAll = () => {
    clearAllSchemeSimProgress({ storage, actorId, withdrawConsent: true });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved scheme change-impact simulator progress deleted from this device.');
  };

  return (
    <main className={`sci-page ${reducedMotion ? 'sci-reduced-motion' : ''}`}>
      <div className="sci-container">
        <nav className="sci-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn">{t('schemeChangeImpactSimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true">/</span>
          <span>{t('schemeChangeImpactSimulator.breadcrumb', 'Scheme Change-Impact Simulator')}</span>
        </nav>

        <header className="sci-hero">
          <div className="sci-hero-top">
            <span className="sci-badge">
              <FileDiff size={14} aria-hidden="true" />
              {t(
                'schemeChangeImpactSimulator.badge',
                'Civic Learning Simulation · Untimed & Non-Competitive'
              )}
            </span>
            <button
              type="button"
              className="sci-btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              {isPlainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}
            </button>
          </div>
          <h1 className="sci-title">
            {isPlainLanguage
              ? t(
                  'schemeChangeImpactSimulator.plainTitle',
                  'Scheme Rule Update Practice Simulator'
                )
              : t(
                  'schemeChangeImpactSimulator.title',
                  'Public Scheme Change-Impact Simulator: What Happens When Rules Are Updated?'
                )}
          </h1>
          <p className="sci-subtitle">
            {isPlainLanguage
              ? t(
                  'schemeChangeImpactSimulator.plainSubtitle',
                  'Practise checking how fictional rule updates change who qualifies, which papers are needed, deadlines, and waiting applications.'
                )
              : t(
                  'schemeChangeImpactSimulator.subtitle',
                  'Explore versioned fictional scheme amendments while preserving prior rules and effective dates across eligibility, documents, deadlines, and pending applications.'
                )}
          </p>
        </header>

        {!isOnline && (
          <div className="sci-alert sci-alert-offline" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline Mode Active:</strong> Live government portal checks are unavailable offline, while all bundled synthetic scheme amendment scenarios remain playable offline.
            </div>
          </div>
        )}

        <div className="sci-notices-grid">
          <div className="sci-alert sci-alert-info" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{t('schemeChangeImpactSimulator.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}
            </div>
          </div>
          <div className="sci-alert sci-alert-warning" role="note">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>{t('schemeChangeImpactSimulator.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
            </div>
          </div>
        </div>

        <section className="sci-card sci-consent-card" aria-labelledby="sci-consent-heading">
          <div className="sci-consent-row">
            <div>
              <h2 id="sci-consent-heading" className="sci-section-heading">
                {t('schemeChangeImpactSimulator.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="sci-muted-sm">
                Progress is stored on this device only after explicit opt-in consent. We never ask for real identity documents, credentials, OTPs, or financial details.
              </p>
            </div>
            <div className="sci-consent-actions">
              <label className="sci-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                <span>Save my practice progress on this device</span>
              </label>
              {(consent || Object.keys(savedMap).length > 0) && (
                <button
                  type="button"
                  className="sci-btn-danger"
                  onClick={handleDeleteAll}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete Saved Progress
                </button>
              )}
            </div>
          </div>
          {statusNote && (
            <p className="sci-status-note" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        {isLoading && (
          <div className="sci-card sci-state-box" role="status" aria-live="polite">
            <p>Loading synthetic scheme amendment scenarios…</p>
          </div>
        )}

        {!isLoading && error && (
          <div className="sci-card sci-alert sci-alert-error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="sci-error-body">
              <strong>Unable to load scheme amendment scenarios:</strong> {String(error)}
              {onRetry && (
                <button type="button" className="sci-btn-secondary" onClick={onRetry}>
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        {!isLoading && !error && (
          <>
            <section className="sci-filter-bar" aria-label="Filter scenarios">
              <div className="sci-search-wrap">
                <label htmlFor="sci-scenario-search" className="sci-sr-only">
                  Search scheme amendment scenarios
                </label>
                <input
                  id="sci-scenario-search"
                  type="search"
                  className="sci-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by scheme, version, jurisdiction, or tag…"
                />
              </div>
              <div className="sci-segmented" role="group" aria-label="Filter by difficulty level">
                <button
                  type="button"
                  className={`sci-seg-btn ${levelFilter === 'all' ? 'is-active' : ''}`}
                  aria-pressed={levelFilter === 'all'}
                  onClick={() => setLevelFilter('all')}
                >
                  All Levels
                </button>
                {levels.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`sci-seg-btn ${levelFilter === lvl.id ? 'is-active' : ''}`}
                    aria-pressed={levelFilter === lvl.id}
                    onClick={() => setLevelFilter(lvl.id)}
                  >
                    {isPlainLanguage ? lvl.plainLabel : lvl.label}
                  </button>
                ))}
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="sci-card sci-state-box" role="status">
                <h2>No scheme amendment scenarios match your filters</h2>
                <p className="sci-muted-sm">
                  Try clearing your search or switching back to All Levels.
                </p>
                {(query || levelFilter !== 'all') && (
                  <button
                    type="button"
                    className="sci-btn-secondary"
                    onClick={() => {
                      setQuery('');
                      setLevelFilter('all');
                    }}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="sci-scenarios-grid">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.id];
                  const health = summarizeSourceHealth(sc);
                  return (
                    <article key={sc.id} className="sci-card sci-scenario-card">
                      <div className="sci-card-top">
                        <span className="sci-level-pill">
                          {isPlainLanguage ? sc.plainLevelLabel || sc.levelLabel : sc.levelLabel}
                        </span>
                        <span className="sci-synthetic-tag">Fictional Scenario</span>
                      </div>
                      <h2 className="sci-card-title">
                        {isPlainLanguage ? sc.plainTitle : sc.title}
                      </h2>
                      <p className="sci-muted-sm">
                        {isPlainLanguage ? sc.plainSummary : sc.summary}
                      </p>
                      <dl className="sci-meta-list">
                        <div>
                          <dt>Jurisdiction</dt>
                          <dd>{sc.jurisdiction}</dd>
                        </div>
                        <div>
                          <dt>Prior → Amended</dt>
                          <dd>
                            {sc.versions?.prior?.versionCode} ({sc.versions?.prior?.effectiveDate}) →{' '}
                            {sc.versions?.amended?.versionCode} ({sc.versions?.amended?.effectiveDate})
                          </dd>
                        </div>
                      </dl>
                      <div className="sci-card-flags">
                        {health.hasUnverified && (
                          <span className="sci-status-tag tag-unverified">
                            Includes Unverified Draft
                          </span>
                        )}
                        {health.hasStale && (
                          <span className="sci-status-tag tag-stale">
                            Stale Reference (&gt;180d)
                          </span>
                        )}
                        {saved && (
                          <span className="sci-status-tag tag-saved">
                            {saved.completed ? 'Completed (Saved)' : 'In Progress (Saved)'}
                          </span>
                        )}
                      </div>
                      <div className="sci-card-actions">
                        <Link
                          to={`/learn/scheme-change-impact-simulator/${sc.slug}`}
                          className="sci-btn-primary"
                        >
                          <Play size={15} aria-hidden="true" />
                          {saved && !saved.completed ? 'Resume Scenario' : 'Start Simulation'}
                        </Link>
                        {saved && (
                          <button
                            type="button"
                            className="sci-btn-secondary"
                            onClick={() => {
                              resetSchemeSimProgress(sc.id, { storage, actorId });
                              setSavedMap(listSavedSchemeSimProgress(scenarios, { storage, actorId }));
                              setStatusNote(`Reset saved progress for ${sc.title}.`);
                            }}
                          >
                            <RotateCcw size={14} aria-hidden="true" /> Reset
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export function SchemeChangeImpactSimulatorScenario({
  scenario: providedScenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { slug } = useParams();
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const scenario = useMemo(() => {
    if (providedScenario !== undefined) return providedScenario;
    return findScenario(slug, loadScenarios());
  }, [providedScenario, slug]);

  const [prevSessionKey, setPrevSessionKey] = useState(
    () => `${actorId}:${scenario?.id || 'none'}`
  );
  const [consent, setConsent] = useState(() => getSchemeSimConsent(storage, actorId));
  const [session, setSession] = useState(() => {
    if (!scenario) return null;
    const saved = loadSchemeSimProgress(scenario, { storage, actorId });
    return saved || createSessionState(scenario);
  });
  const [resumedFromSaved, setResumedFromSaved] = useState(() => {
    if (!scenario) return false;
    return Boolean(loadSchemeSimProgress(scenario, { storage, actorId }));
  });
  const [announcement, setAnnouncement] = useState('');
  const lastStageRef = useRef(session?.currentStageId || '');

  const sessionKey = `${actorId}:${scenario?.id || 'none'}`;
  if (prevSessionKey !== sessionKey) {
    setPrevSessionKey(sessionKey);
    const nextConsent = getSchemeSimConsent(storage, actorId);
    setConsent(nextConsent);
    if (scenario) {
      const saved = loadSchemeSimProgress(scenario, { storage, actorId });
      setSession(saved || createSessionState(scenario));
      setResumedFromSaved(Boolean(saved));
    } else {
      setSession(null);
      setResumedFromSaved(false);
    }
  }

  useEffect(() => {
    if (!session || session.currentStageId === lastStageRef.current) return;
    lastStageRef.current = session.currentStageId;
    const heading = document.getElementById('sci-stage-heading');
    if (heading && typeof heading.focus === 'function') {
      heading.focus();
    }
  }, [session]);

  const persistIfConsented = (nextSession, nextConsent = consent) => {
    if (scenario && nextConsent && nextSession) {
      saveSchemeSimProgress(scenario.id, nextSession, { storage, actorId });
    }
  };

  if (isLoading) {
    return (
      <main className={`sci-page ${reducedMotion ? 'sci-reduced-motion' : ''}`}>
        <div className="sci-container">
          <div className="sci-card sci-state-box" role="status" aria-live="polite">
            <p>Loading scheme change-impact scenario…</p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={`sci-page ${reducedMotion ? 'sci-reduced-motion' : ''}`}>
        <div className="sci-container">
          <div className="sci-card sci-alert sci-alert-error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load scenario:</strong> {String(error)}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!scenario || !session) {
    return (
      <main className={`sci-page ${reducedMotion ? 'sci-reduced-motion' : ''}`}>
        <div className="sci-container">
          <div className="sci-card sci-state-box" role="status">
            <h1>Scenario Unavailable</h1>
            <p className="sci-muted-sm">
              The requested synthetic scheme amendment scenario could not be found or is unavailable.
            </p>
            <Link to="/learn/scheme-change-impact-simulator" className="sci-btn-primary">
              {t('schemeChangeImpactSimulator.allScenarios', 'All Scheme Amendment Scenarios')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const currentStage = getStageById(scenario, session.currentStageId);
  const metrics = computeProgressMetrics(scenario, session);

  const handleConsentChange = (nextGranted) => {
    const res = setSchemeSimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      persistIfConsented(session, true);
      setAnnouncement('Local device progress saving enabled.');
    } else {
      setResumedFromSaved(false);
      setAnnouncement('Storage consent withdrawn and saved progress deleted.');
    }
  };

  const handleModeToggle = (mode) => {
    const next = setGameMode(session, mode);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement(`Switched to ${mode === GAME_MODES.GUIDED ? 'Guided' : 'Practice'} mode.`);
  };

  const handleRevealHint = (stageId) => {
    const next = revealHint(scenario, session, stageId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement('Practice hint revealed.');
  };

  const handleSelectDecision = (stageId, optionId) => {
    const next = applyBranchDecision(scenario, session, stageId, optionId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement('Decision recorded with supporting rule citation.');
  };

  const handleImpactAnswer = (itemId, targetId) => {
    const next = setImpactMappingAnswer(session, itemId, targetId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleImpactSubmit = (stageId) => {
    const next = submitImpactMappingStage(scenario, session, stageId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement('Impact mapping evaluated.');
  };

  const handleAdvance = () => {
    const next = advanceStage(scenario, session);
    setSession(next);
    persistIfConsented(next);
    const nextStage = getStageById(scenario, next.currentStageId);
    setAnnouncement(`Moved to ${nextStage?.title || 'next step'}.`);
  };

  const handleSaveNote = (noteText) => {
    const res = updateReflectionNote(session, noteText);
    if (res.ok) {
      setSession(res.session);
      persistIfConsented(res.session);
    }
    return res;
  };

  const handleRestart = () => {
    const next = restartSession(scenario, session);
    setSession(next);
    setResumedFromSaved(false);
    if (consent) {
      resetSchemeSimProgress(scenario.id, { storage, actorId });
      saveSchemeSimProgress(scenario.id, next, { storage, actorId });
    }
    setAnnouncement('Scenario restarted at Step 1.');
  };

  return (
    <main className={`sci-page ${reducedMotion ? 'sci-reduced-motion' : ''}`}>
      <div className="sci-container">
        <nav className="sci-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn">{t('schemeChangeImpactSimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true">/</span>
          <Link to="/learn/scheme-change-impact-simulator">
            {t('schemeChangeImpactSimulator.allScenarios', 'Scheme Change-Impact Simulator')}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{isPlainLanguage ? scenario.plainTitle : scenario.title}</span>
        </nav>

        <header className="sci-hero">
          <div className="sci-hero-top">
            <span className="sci-badge">
              <Compass size={14} aria-hidden="true" />
              {scenario.syntheticBadge}
            </span>
            <div className="sci-hero-controls">
              <button
                type="button"
                className="sci-btn-secondary"
                aria-pressed={isPlainLanguage}
                onClick={togglePlainLanguage}
              >
                <Sparkles size={15} aria-hidden="true" />
                {isPlainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}
              </button>
              <div className="sci-segmented" role="group" aria-label="Simulation assistance mode">
                <button
                  type="button"
                  className={`sci-seg-btn ${session.mode === GAME_MODES.PRACTICE ? 'is-active' : ''}`}
                  aria-pressed={session.mode === GAME_MODES.PRACTICE}
                  onClick={() => handleModeToggle(GAME_MODES.PRACTICE)}
                >
                  Practice Mode
                </button>
                <button
                  type="button"
                  className={`sci-seg-btn ${session.mode === GAME_MODES.GUIDED ? 'is-active' : ''}`}
                  aria-pressed={session.mode === GAME_MODES.GUIDED}
                  onClick={() => handleModeToggle(GAME_MODES.GUIDED)}
                >
                  Guided Mode
                </button>
              </div>
            </div>
          </div>
          <h1 className="sci-title">{isPlainLanguage ? scenario.plainTitle : scenario.title}</h1>
          <p className="sci-subtitle">
            {isPlainLanguage ? scenario.plainSummary : scenario.summary}
          </p>
        </header>

        {!isOnline && (
          <div className="sci-alert sci-alert-offline" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline Mode:</strong> Playing bundled synthetic scheme scenario offline. Live portal sync is disabled.
            </div>
          </div>
        )}

        {resumedFromSaved && (
          <div className="sci-alert sci-alert-info" role="status">
            <BookOpen size={18} aria-hidden="true" />
            <div>
              <strong>Resumed your saved session</strong> from Step {metrics.currentStepNumber} of{' '}
              {metrics.totalSteps}.
            </div>
          </div>
        )}

        <section className="sci-card sci-progress-card" aria-label="Simulation progress and controls">
          <div className="sci-progress-top">
            <div>
              <strong>
                Step {metrics.currentStepNumber} of {metrics.totalSteps}
              </strong>{' '}
              · Practice Alignment: <strong>{metrics.currentScore}</strong> / {metrics.maxScore}
              <span className="sci-muted-inline"> (Untimed · Non-Competitive)</span>
            </div>
            <div className="sci-progress-actions">
              <label className="sci-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentChange(e.target.checked)}
                />
                <span>Save progress locally</span>
              </label>
              <button type="button" className="sci-btn-secondary sci-btn-sm" onClick={handleRestart}>
                <RotateCcw size={14} aria-hidden="true" /> Restart Scenario
              </button>
            </div>
          </div>
          <div
            className="sci-progressbar"
            role="progressbar"
            aria-label="Scenario completion progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={metrics.percentComplete}
          >
            <div className="sci-progressbar-fill" style={{ width: `${metrics.percentComplete}%` }} />
          </div>
          <div className="sci-sr-only" aria-live="polite">
            {announcement}
          </div>
        </section>

        <div className="sci-notices-grid">
          <div className="sci-alert sci-alert-info" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>Synthetic Practice Only:</strong>{' '}
              {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}
            </div>
          </div>
          <div className="sci-alert sci-alert-warning" role="note">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>Non-Determination Policy:</strong>{' '}
              {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
            </div>
          </div>
        </div>

        <SourceProvenancePanel scenario={scenario} isPlainLanguage={isPlainLanguage} />

        <VersionComparisonBoard scenario={scenario} isPlainLanguage={isPlainLanguage} />

        {(currentStage?.kind === 'diff_audit' || currentStage?.kind === 'branching_decision') && (
          <BranchingDecisionStage
            key={currentStage.id}
            scenario={scenario}
            stage={currentStage}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onSelectDecision={handleSelectDecision}
            onRevealHint={handleRevealHint}
            onAdvance={handleAdvance}
          />
        )}

        {currentStage?.kind === 'impact_mapping' && (
          <ImpactMappingStage
            scenario={scenario}
            stage={currentStage}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onSelectAnswer={handleImpactAnswer}
            onSubmitMapping={handleImpactSubmit}
            onRevealHint={handleRevealHint}
            onAdvance={handleAdvance}
          />
        )}

        {currentStage?.kind === 'debrief' && (
          <SimulationDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onSaveNote={handleSaveNote}
            onRestart={handleRestart}
          />
        )}
      </div>
    </main>
  );
}

export default function SchemeChangeImpactSimulatorPage() {
  const { slug } = useParams();
  if (slug) {
    return <SchemeChangeImpactSimulatorScenario />;
  }
  return <SchemeChangeImpactSimulatorIndex />;
}
