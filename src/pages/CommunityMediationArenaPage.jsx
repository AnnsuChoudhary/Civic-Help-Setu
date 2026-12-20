import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  HeartHandshake,
  PauseCircle,
  RotateCcw,
  Scale,
  Shield,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  advanceTurnSpeaker,
  applyMediationDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findMediationScenario,
  getStageById,
  latestVerified,
  loadMediationScenarios,
  MEDIATION_LEVELS,
  NOT_LIVE_NOTICE,
  restartSession,
  revealHint,
  summarizeSourceHealth,
  toggleAccessibilityAccommodation,
  toggleAgreementClause,
  toggleGroundRule,
  togglePowerSafeguard,
  updateAgreementNote,
} from '../services/communityMediationService';
import {
  clearAllMediationProgress,
  getMediationStorageConsent,
  listSavedMediationProgress,
  loadMediationProgress,
  resetMediationProgress,
  saveMediationProgress,
  setMediationStorageConsent,
} from '../services/communityMediationStorage';
import MediationSetupPanel from '../components/communityMediation/MediationSetupPanel';
import MediationStageCard from '../components/communityMediation/MediationStageCard';
import MediationAgreementSummary from '../components/communityMediation/MediationAgreementSummary';
import MediationProvenancePanel from '../components/communityMediation/MediationProvenancePanel';
import './CommunityMediationArenaPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CommunityMediationArenaIndex({
  scenarios = [],
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  referenceDate,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [levelFilter, setLevelFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getMediationStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedMediationProgress(scenarios, { storage, actorId })
  );
  const [statusMessage, setStatusMessage] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getMediationStorageConsent(storage, actorId));
    setSavedMap(listSavedMediationProgress(scenarios, { storage, actorId }));
  }

  const availableScenarios = useMemo(
    () => scenarios.filter((sc) => sc.status !== 'unavailable' && sc.status !== 'archived'),
    [scenarios]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableScenarios.filter((sc) => {
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.plainLanguageTitle.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.plainLanguageSummary.toLowerCase().includes(q) ||
        sc.domainLabel.toLowerCase().includes(q)
      );
    });
  }, [availableScenarios, levelFilter, query]);

  const handleConsentToggle = (nextGranted) => {
    const res = setMediationStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedMediationProgress(scenarios, { storage, actorId }));
    setStatusMessage(
      nextGranted
        ? 'Local practice progress saving enabled for your profile. Only fictional mediation steps are stored.'
        : 'Storage consent withdrawn and all saved mediation progress deleted from this device.'
    );
  };

  const handleDeleteAll = () => {
    clearAllMediationProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusMessage('All saved mediation arena progress and consent records have been deleted.');
  };

  const handleResetScenario = (scenarioId, title) => {
    resetMediationProgress(scenarioId, { storage, actorId });
    setSavedMap(listSavedMediationProgress(scenarios, { storage, actorId }));
    setStatusMessage(`Saved progress reset for "${title}".`);
  };

  return (
    <div className={`section cma-page ${reducedMotion ? 'cma-reduced-motion' : ''}`}>
      <div className="container cma-container">
        <p className="cma-breadcrumb">
          <Link to="/learn" className="cma-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t('communityMediationArena.backToLearn', 'All learning tools')}</span>
          </Link>
        </p>

        <header className="cma-hero">
          <div className="cma-hero-badges">
            <span className="cma-pill cma-pill-accent">
              <HeartHandshake size={14} aria-hidden="true" />
              <span>{t('communityMediationArena.badge', 'Level 3 · Community Mediation Practice Arena')}</span>
            </span>
            <span className="cma-pill cma-pill-neutral">
              {isPlainLanguage ? 'Untimed practice · Non-binding' : 'Untimed · Non-competitive'}
            </span>
          </div>

          <h1>
            {isPlainLanguage
              ? t(
                  'communityMediationArena.plainTitle',
                  'Community Mediation Practice: Help Neighbours Reach a Fair Local Plan'
                )
              : t(
                  'communityMediationArena.title',
                  'Community Mediation Practice Arena: Reach a Documented Local Agreement'
                )}
          </h1>

          <p className="cma-subtitle">
            {isPlainLanguage
              ? t(
                  'communityMediationArena.plainSubtitle',
                  'Practise setting ground rules, taking fair turns, making meetings accessible, stopping unfair pressure, and writing a non-binding community plan using made-up stories.'
                )
              : t(
                  'communityMediationArena.subtitle',
                  'Structured fictional civic mediation exercises featuring ground rules, equitable turn-taking, accessibility accommodations, power-imbalance safeguards, and non-binding local agreement summaries.'
                )}
          </p>

          <div className="cma-hero-controls">
            <button
              type="button"
              className="btn btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>
                {isPlainLanguage ? 'Standard Mediation Terms' : 'Switch to Plain Language'}
              </span>
            </button>
          </div>
        </header>

        <div className="cma-notice-stack">
          <div className="cma-notice-box" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{isPlainLanguage ? 'Made-Up Practice Stories:' : 'Synthetic Data Only:'}</strong>{' '}
              {NOT_LIVE_NOTICE} Never enter real Aadhaar, bank details, passwords, OTPs, or private documents.
            </div>
          </div>

          <div className="cma-disclaimer-box" role="note">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>{isPlainLanguage ? 'Not Legal Decisions:' : 'Non-Inference & Non-Binding Boundary:'}</strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="cma-alert-banner is-warning" role="status" aria-live="polite">
              <WifiOff size={18} aria-hidden="true" />
              <div>
                <strong>{t('communityMediationArena.offlineTitle', 'Offline Mode:')}</strong>{' '}
                {t(
                  'communityMediationArena.offlineBody',
                  'Bundled synthetic mediation levels, scoring rubrics, and agreement builders work offline. External statutory links require connectivity.'
                )}
              </div>
            </div>
          )}
        </div>

        <section className="cma-card cma-consent-card" aria-labelledby="cma-consent-heading">
          <div className="cma-consent-row">
            <div>
              <h2 id="cma-consent-heading" className="cma-h3">
                {isPlainLanguage ? 'Save Progress on This Device?' : 'Optional Progress Saving (Explicit Consent)'}
              </h2>
              <p className="cma-muted">
                {consent
                  ? 'Consent granted: fictional mediation progress can be paused and resumed locally on this device.'
                  : 'Saving is OFF by default. Enable consent only if you want to save and resume practice levels on this device (zero personal data stored).'}
              </p>
            </div>
            <div className="cma-consent-actions">
              <label className="cma-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                <span>{consent ? 'Progress saving enabled' : 'Allow local progress saving'}</span>
              </label>
              <button
                type="button"
                className="btn btn-secondary cma-btn-sm"
                onClick={handleDeleteAll}
                disabled={!consent && Object.keys(savedMap).length === 0}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete All Saved Progress</span>
              </button>
            </div>
          </div>
          {statusMessage && (
            <p className="cma-status-msg" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        <section className="cma-card cma-filter-bar" aria-label="Filter mediation levels">
          <div className="cma-filter-controls">
            <div className="cma-search-wrap">
              <label htmlFor="cma-search-input" className="cma-sr-label">
                Search mediation levels
              </label>
              <input
                id="cma-search-input"
                type="search"
                className="cma-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isPlainLanguage
                    ? 'Search stories (water tap, sidewalk cart, apartment lift)...'
                    : 'Search scenarios (water timing, footpath vending, RWA caregiver)...'
                }
              />
            </div>

            <div className="cma-level-chips" role="group" aria-label="Filter by practice level">
              <button
                type="button"
                className={`cma-chip ${levelFilter === 'all' ? 'is-active' : ''}`}
                aria-pressed={levelFilter === 'all'}
                onClick={() => setLevelFilter('all')}
              >
                All Levels ({availableScenarios.length})
              </button>
              {Object.values(MEDIATION_LEVELS).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  className={`cma-chip ${levelFilter === lvl.id ? 'is-active' : ''}`}
                  aria-pressed={levelFilter === lvl.id}
                  onClick={() => setLevelFilter(lvl.id)}
                >
                  {isPlainLanguage ? lvl.plainLanguageLabel : lvl.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {isLoading ? (
          <section className="cma-card cma-state-card" role="status" aria-live="polite">
            <h2 className="cma-h3">Loading Mediation Scenarios...</h2>
            <p className="cma-muted">Preparing synthetic mediation exercises and rubric schemas.</p>
          </section>
        ) : error ? (
          <section className="cma-card cma-state-card is-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h2 className="cma-h3">Unable to Load Practice Arena</h2>
              <p className="cma-muted">{String(error)}</p>
            </div>
          </section>
        ) : filtered.length === 0 ? (
          <section className="cma-card cma-state-card" role="status">
            <h2 className="cma-h3">No Matching Mediation Exercises</h2>
            <p className="cma-muted">
              {availableScenarios.length === 0
                ? 'No mediation exercises are currently available in this workspace.'
                : 'Try clearing your search filter or selecting All Levels.'}
            </p>
            {availableScenarios.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary cma-btn-sm"
                onClick={() => {
                  setLevelFilter('all');
                  setQuery('');
                }}
              >
                Clear Filters
              </button>
            )}
          </section>
        ) : (
          <div className="cma-scenarios-grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.id];
              const health = summarizeSourceHealth(sc, referenceDate || new Date());
              return (
                <article key={sc.id} className="cma-card cma-scenario-card">
                  <div className="cma-card-badges">
                    <span className="cma-pill cma-pill-accent">
                      {isPlainLanguage ? sc.plainLanguageDifficultyLabel : sc.difficultyLabel}
                    </span>
                    <span className="cma-pill cma-pill-neutral">
                      {isPlainLanguage ? sc.plainLanguageDomainLabel : sc.domainLabel}
                    </span>
                    <span className="cma-pill cma-pill-tag">{sc.fictionalProfile?.caseCode}</span>
                  </div>

                  <h2 className="cma-h2">
                    {isPlainLanguage ? sc.plainLanguageTitle : sc.title}
                  </h2>

                  <p className="cma-muted">
                    {isPlainLanguage ? sc.plainLanguageSummary : sc.summary}
                  </p>

                  <div className="cma-card-meta">
                    <span>
                      <Clock size={14} aria-hidden="true" /> ~{sc.estimatedMinutes} min (untimed)
                    </span>
                    <span>Jurisdiction: {sc.jurisdiction.split('(')[0].trim()}</span>
                    <span>Last verified: {latestVerified(sc)}</span>
                  </div>

                  {health.hasWarnings && (
                    <p className="cma-warning-inline">
                      <AlertTriangle size={14} aria-hidden="true" /> Includes{' '}
                      {health.unverifiedCount > 0 ? 'unverified material' : 'stale reference'} flag for practice review
                    </p>
                  )}

                  {saved && (
                    <div className="cma-saved-indicator">
                      <PauseCircle size={15} aria-hidden="true" />
                      <span>
                        {saved.completed
                          ? 'Completed locally (can review or restart)'
                          : `In progress (${saved.decisionHistory?.length || 0} decisions saved)`}
                      </span>
                    </div>
                  )}

                  <div className="cma-room-actions">
                    <Link
                      to={`/learn/community-mediation-arena/${sc.slug}`}
                      className="btn btn-primary"
                    >
                      <Scale size={16} aria-hidden="true" />
                      <span>
                        {saved && !saved.completed
                          ? isPlainLanguage
                            ? 'Continue Practice'
                            : 'Resume Mediation'
                          : saved?.completed
                            ? isPlainLanguage
                              ? 'Review or Replay'
                              : 'Review Summary'
                            : isPlainLanguage
                              ? 'Start Practice'
                              : 'Enter Mediation Arena'}
                      </span>
                    </Link>
                    {saved && (
                      <button
                        type="button"
                        className="btn btn-secondary cma-btn-sm"
                        onClick={() => handleResetScenario(sc.id, sc.title)}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommunityMediationArenaWorkspace({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  referenceDate,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';
  const headingRef = useRef(null);

  const [prevKey, setPrevKey] = useState(`${actorId}:${scenario?.id || 'none'}`);
  const [consent, setConsent] = useState(() => getMediationStorageConsent(storage, actorId));
  const [sessionState, setSessionState] = useState(() => {
    if (!scenario) return null;
    const loaded = loadMediationProgress(scenario, { storage, actorId });
    return loaded.status === 'loaded' && loaded.session
      ? loaded.session
      : createSessionState(scenario);
  });
  const [storageFeedback, setStorageFeedback] = useState('');

  const currentKey = `${actorId}:${scenario?.id || 'none'}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    const nextConsent = getMediationStorageConsent(storage, actorId);
    setConsent(nextConsent);
    if (scenario) {
      const loaded = loadMediationProgress(scenario, { storage, actorId });
      setSessionState(
        loaded.status === 'loaded' && loaded.session
          ? loaded.session
          : createSessionState(scenario)
      );
    } else {
      setSessionState(null);
    }
  }

  const persistIfConsented = (nextState, activeConsent = consent) => {
    if (!scenario || !nextState) return;
    if (activeConsent) {
      saveMediationProgress(scenario, nextState, { storage, actorId });
    }
  };

  const commitState = (nextState) => {
    setSessionState(nextState);
    persistIfConsented(nextState);
  };

  const handleConsentToggle = (nextGranted) => {
    const res = setMediationStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted && sessionState && scenario) {
      saveMediationProgress(scenario, sessionState, { storage, actorId });
      setStorageFeedback('Progress saving enabled. Current mediation session saved locally.');
    } else {
      setStorageFeedback('Consent withdrawn and saved mediation progress deleted.');
    }
  };

  const handleRestart = () => {
    if (!scenario) return;
    const fresh = restartSession(scenario);
    setSessionState(fresh);
    if (consent) {
      saveMediationProgress(scenario, fresh, { storage, actorId });
    } else {
      resetMediationProgress(scenario.id, { storage, actorId });
    }
    setStorageFeedback('Exercise restarted cleanly from Step 1.');
    headingRef.current?.focus();
  };

  const handleAdvance = () => {
    if (!scenario || !sessionState) return;
    const next = advanceStage(scenario, sessionState);
    commitState(next);
    headingRef.current?.focus();
  };

  if (isLoading) {
    return (
      <div className="section cma-page">
        <div className="container cma-container">
          <section className="cma-card cma-state-card" role="status" aria-live="polite">
            <h1 className="cma-h2">Loading Mediation Exercise...</h1>
            <p className="cma-muted">Preparing fictional party dossiers and process rules.</p>
          </section>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section cma-page">
        <div className="container cma-container">
          <section className="cma-card cma-state-card is-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h1 className="cma-h2">Unable to Load Mediation Exercise</h1>
              <p className="cma-muted">{String(error)}</p>
              <Link to="/learn/community-mediation-arena" className="btn btn-secondary cma-btn-sm">
                Back to Mediation Arena
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (!scenario || scenario.status === 'unavailable' || scenario.status === 'archived') {
    return (
      <div className="section cma-page">
        <div className="container cma-container">
          <section className="cma-card cma-state-card" role="status">
            <h1 className="cma-h2">Mediation Exercise Unavailable</h1>
            <p className="cma-muted">
              This practice level does not exist or has been marked unavailable. Choose an active exercise from the Community Mediation Arena.
            </p>
            <Link to="/learn/community-mediation-arena" className="btn btn-primary cma-btn-sm">
              Return to Mediation Arena
            </Link>
          </section>
        </div>
      </div>
    );
  }

  const currentStage = getStageById(scenario, sessionState?.currentStageId);

  return (
    <div className={`section cma-page ${reducedMotion ? 'cma-reduced-motion' : ''}`}>
      <div className="container cma-container">
        <nav className="cma-breadcrumb-bar" aria-label="Mediation navigation">
          <Link to="/learn/community-mediation-arena" className="cma-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t('communityMediationArena.allScenarios', 'All Mediation Levels')}</span>
          </Link>

          <div className="cma-hero-controls">
            <button
              type="button"
              className="btn btn-secondary cma-btn-sm"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Standard Terms' : 'Plain Language'}</span>
            </button>
            <button type="button" className="btn btn-secondary cma-btn-sm" onClick={handleRestart}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>
        </nav>

        <header className="cma-hero">
          <div className="cma-hero-badges">
            <span className="cma-pill cma-pill-accent">
              {isPlainLanguage ? scenario.plainLanguageDifficultyLabel : scenario.difficultyLabel}
            </span>
            <span className="cma-pill cma-pill-neutral">Untimed Practice · Non-Binding</span>
            <span className="cma-pill cma-pill-tag">{scenario.fictionalProfile?.caseCode}</span>
          </div>
          <h1>{isPlainLanguage ? scenario.plainLanguageTitle : scenario.title}</h1>
          <p className="cma-subtitle">
            {isPlainLanguage ? scenario.plainLanguageSubtitle : scenario.subtitle}
          </p>
        </header>

        <div className="cma-notice-stack">
          <div className="cma-notice-box" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>Synthetic Practice Only:</strong> {scenario.fictionalNotice}
            </div>
          </div>
          <div className="cma-disclaimer-box" role="note">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Boundary Notice:</strong> {scenario.educationalDisclaimer}
            </div>
          </div>
          {!isOnline && (
            <div className="cma-alert-banner is-warning" role="status" aria-live="polite">
              <WifiOff size={18} aria-hidden="true" />
              <div>
                <strong>Offline Mode:</strong> This synthetic mediation scenario and non-binding summary generator continue working offline.
              </div>
            </div>
          )}
        </div>

        <section className="cma-card cma-resume-bar" aria-label="Progress persistence controls">
          <div className="cma-consent-row">
            <label className="cma-consent-toggle">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentToggle(e.target.checked)}
              />
              <span>
                {consent
                  ? 'Saving progress locally (consent granted)'
                  : 'Save progress locally to resume later (consent required; off by default)'}
              </span>
            </label>
            {consent && (
              <button
                type="button"
                className="btn btn-secondary cma-btn-sm"
                onClick={() => handleConsentToggle(false)}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete Saved Progress</span>
              </button>
            )}
          </div>
          {storageFeedback && (
            <p className="cma-status-msg" role="status" aria-live="polite">
              {storageFeedback}
            </p>
          )}
        </section>

        <div className="cma-workspace-grid">
          <main className="cma-main-col">
            {sessionState?.completed ? (
              <MediationAgreementSummary
                scenario={scenario}
                stage={currentStage}
                sessionState={sessionState}
                isPlainLanguage={isPlainLanguage}
                headingRef={headingRef}
                onToggleClause={(clauseId) =>
                  commitState(toggleAgreementClause(scenario, sessionState, clauseId))
                }
                onUpdateNote={(rawNote) => {
                  const res = updateAgreementNote(sessionState, rawNote);
                  if (res.accepted) commitState(res.state);
                  return res;
                }}
                onRestart={handleRestart}
              />
            ) : (
              <MediationStageCard
                scenario={scenario}
                stage={currentStage}
                sessionState={sessionState}
                isPlainLanguage={isPlainLanguage}
                headingRef={headingRef}
                onSelectOption={(optionId) =>
                  commitState(applyMediationDecision(scenario, sessionState, optionId))
                }
                onRevealHint={() => commitState(revealHint(scenario, sessionState))}
                onAdvance={handleAdvance}
              />
            )}

            <MediationProvenancePanel
              scenario={scenario}
              isPlainLanguage={isPlainLanguage}
              referenceDate={referenceDate}
            />
          </main>

          <MediationSetupPanel
            scenario={scenario}
            sessionState={sessionState}
            isPlainLanguage={isPlainLanguage}
            onToggleGroundRule={(ruleId) =>
              commitState(toggleGroundRule(scenario, sessionState, ruleId))
            }
            onToggleAccessibility={(accId) =>
              commitState(toggleAccessibilityAccommodation(scenario, sessionState, accId))
            }
            onToggleSafeguard={(safeguardId) =>
              commitState(togglePowerSafeguard(scenario, sessionState, safeguardId))
            }
            onAdvanceTurn={() => commitState(advanceTurnSpeaker(scenario, sessionState))}
          />
        </div>
      </div>
    </div>
  );
}

export default function CommunityMediationArenaPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadMediationScenarios(), []);

  if (!slug) {
    return <CommunityMediationArenaIndex scenarios={scenarios} />;
  }

  const scenario = findMediationScenario(slug, scenarios);
  return <CommunityMediationArenaWorkspace scenario={scenario} />;
}
