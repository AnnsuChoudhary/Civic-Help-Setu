import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  GitCompare,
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
} from '../services/wardBoundarySimulatorService';
import {
  clearAllBoundarySimProgress,
  getBoundarySimConsent,
  listSavedBoundarySimProgress,
  loadBoundarySimProgress,
  resetBoundarySimProgress,
  saveBoundarySimProgress,
  setBoundarySimConsent,
} from '../services/wardBoundaryStorage';
import BeforeAfterMapComparison from '../components/wardBoundary/BeforeAfterMapComparison';
import BranchingDecisionStage from '../components/wardBoundary/BranchingDecisionStage';
import ImpactMappingStage from '../components/wardBoundary/ImpactMappingStage';
import SimulationDebriefPanel from '../components/wardBoundary/SimulationDebriefPanel';
import SourceProvenancePanel from '../components/wardBoundary/SourceProvenancePanel';
import './WardBoundarySimulatorPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function WardBoundarySimulatorIndex({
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
  const [consent, setConsent] = useState(() => getBoundarySimConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedBoundarySimProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getBoundarySimConsent(storage, actorId));
    setSavedMap(listSavedBoundarySimProgress(scenarios, { storage, actorId }));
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
        (sc.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [levelFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setBoundarySimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedBoundarySimProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved boundary simulator progress deleted.'
    );
  };

  const handleDeleteAll = () => {
    clearAllBoundarySimProgress({ storage, actorId, withdrawConsent: true });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved ward boundary simulation progress deleted from this device.');
  };

  return (
    <main className={`wb-page ${reducedMotion ? 'wb-reduced-motion' : ''}`}>
      <div className="wb-container">
        <nav className="wb-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn">{t('wardBoundarySimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true">/</span>
          <span>{t('wardBoundarySimulator.breadcrumb', 'Ward Boundary Simulator')}</span>
        </nav>

        <header className="wb-hero">
          <div className="wb-hero-top">
            <span className="wb-badge">
              <GitCompare size={14} aria-hidden="true" />
              {t('wardBoundarySimulator.badge', 'Civic Learning Simulation · Untimed & Non-Competitive')}
            </span>
            <button
              type="button"
              className="wb-btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              {isPlainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}
            </button>
          </div>
          <h1 className="wb-title">
            {isPlainLanguage
              ? t('wardBoundarySimulator.plainTitle', 'Ward Boundary Change Practice Game')
              : t(
                  'wardBoundarySimulator.title',
                  'Municipal Boundary Change Impact Simulator: Track Services After Ward Reorganisation'
                )}
          </h1>
          <p className="wb-subtitle">
            {isPlainLanguage
              ? t(
                  'wardBoundarySimulator.plainSubtitle',
                  'Practise checking how fictional ward line changes affect offices, voting booths, garbage pickup, and open complaints.'
                )
              : t(
                  'wardBoundarySimulator.subtitle',
                  'Explore fictional ward splits, mergers, and peri-urban annexations with Before/After map comparisons, service mapping, branching handoff choices, and rule citations.'
                )}
          </p>
        </header>

        {!isOnline && (
          <div className="wb-alert wb-alert-offline" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline Mode Active:</strong> Live municipal portal lookups are unavailable offline, but all bundled synthetic ward boundary scenarios work completely offline.
            </div>
          </div>
        )}

        <div className="wb-notices-grid">
          <div className="wb-alert wb-alert-info" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{t('wardBoundarySimulator.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}
            </div>
          </div>
          <div className="wb-alert wb-alert-warning" role="note">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>{t('wardBoundarySimulator.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
            </div>
          </div>
        </div>

        <section className="wb-card wb-consent-card" aria-labelledby="wb-consent-heading">
          <div className="wb-consent-row">
            <div>
              <h2 id="wb-consent-heading" className="wb-section-heading">
                {t('wardBoundarySimulator.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="wb-muted-sm">
                Progress is saved on this device only with your explicit opt-in consent. We never ask for Aadhaar, EPIC/Voter ID numbers, OTPs, credentials, or financial details.
              </p>
            </div>
            <div className="wb-consent-actions">
              <label className="wb-consent-toggle">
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
                  className="wb-btn-danger"
                  onClick={handleDeleteAll}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete Saved Progress
                </button>
              )}
            </div>
          </div>
          {statusNote && (
            <p className="wb-status-note" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        {isLoading && (
          <div className="wb-card wb-state-box" role="status" aria-live="polite">
            <p>Loading synthetic ward boundary scenarios…</p>
          </div>
        )}

        {!isLoading && error && (
          <div className="wb-card wb-alert wb-alert-error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="wb-error-body">
              <strong>Unable to load ward boundary scenarios:</strong> {String(error)}
              {onRetry && (
                <button type="button" className="wb-btn-secondary" onClick={onRetry}>
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        {!isLoading && !error && (
          <>
            <section className="wb-filter-bar" aria-label="Filter scenarios">
              <div className="wb-search-wrap">
                <label htmlFor="wb-scenario-search" className="wb-sr-only">
                  Search ward boundary scenarios
                </label>
                <input
                  id="wb-scenario-search"
                  type="search"
                  className="wb-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by municipality, split/merger, or service…"
                />
              </div>
              <div className="wb-segmented" role="group" aria-label="Filter by difficulty level">
                <button
                  type="button"
                  className={`wb-seg-btn ${levelFilter === 'all' ? 'is-active' : ''}`}
                  aria-pressed={levelFilter === 'all'}
                  onClick={() => setLevelFilter('all')}
                >
                  All Levels
                </button>
                {levels.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`wb-seg-btn ${levelFilter === lvl.id ? 'is-active' : ''}`}
                    aria-pressed={levelFilter === lvl.id}
                    onClick={() => setLevelFilter(lvl.id)}
                  >
                    {isPlainLanguage ? lvl.plainLabel : lvl.label}
                  </button>
                ))}
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="wb-card wb-state-box" role="status">
                <h2>No ward boundary scenarios match your filters</h2>
                <p className="wb-muted-sm">
                  Try clearing your search or switching back to All Levels.
                </p>
                {(query || levelFilter !== 'all') && (
                  <button
                    type="button"
                    className="wb-btn-secondary"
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
              <div className="wb-scenario-grid">
                {filtered.map((sc) => {
                  const health = summarizeSourceHealth(sc);
                  const saved = savedMap[sc.id];
                  return (
                    <article key={sc.id} className="wb-card wb-scenario-card">
                      <div className="wb-card-badges">
                        <span className="wb-badge">{sc.levelLabel}</span>
                        <span className="wb-status-tag tag-synthetic">Synthetic</span>
                        {health.hasUnverified && (
                          <span className="wb-status-tag tag-unverified">Unverified Draft</span>
                        )}
                        {health.hasStale && (
                          <span className="wb-status-tag tag-stale">Stale Reference</span>
                        )}
                      </div>
                      <h2 className="wb-card-title">
                        {isPlainLanguage ? sc.plainTitle : sc.title}
                      </h2>
                      <p className="wb-card-summary">
                        {isPlainLanguage ? sc.plainSummary : sc.summary}
                      </p>
                      <dl className="wb-meta-list">
                        <div>
                          <dt>Jurisdiction</dt>
                          <dd>{sc.jurisdiction}</dd>
                        </div>
                        <div>
                          <dt>Version & Effective Date</dt>
                          <dd>
                            {sc.sourceVersion} · {sc.effectiveDate}
                          </dd>
                        </div>
                      </dl>
                      {saved && (
                        <p className="wb-saved-pill">
                          {saved.completed
                            ? `Completed (${saved.alignmentScore} pts)`
                            : `In Progress (${saved.alignmentScore} pts)`}
                        </p>
                      )}
                      <div className="wb-card-footer">
                        <span className="wb-muted-sm">~{sc.estimatedMinutes} min · Untimed</span>
                        <Link
                          to={`/learn/ward-boundary-simulator/${sc.slug}`}
                          className="wb-btn-primary"
                        >
                          <Play size={15} aria-hidden="true" />
                          {saved && !saved.completed ? 'Resume Practice' : 'Start Simulation'}
                        </Link>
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

export function WardBoundarySimulatorScenario({
  scenario: providedScenario,
  storage = browserStorage(),
  isOnlineOverride = null,
}) {
  const { slug } = useParams();
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const scenario = useMemo(
    () => (providedScenario !== undefined ? providedScenario : findScenario(slug)),
    [providedScenario, slug]
  );

  const stageHeadingRef = useRef(null);

  const [consent, setConsent] = useState(() => getBoundarySimConsent(storage, actorId));
  const [session, setSession] = useState(() => {
    if (!scenario) return null;
    const loaded = loadBoundarySimProgress(scenario, { storage, actorId });
    return loaded.status === 'loaded' && loaded.session
      ? loaded.session
      : createSessionState(scenario);
  });
  const [resumedBanner, setResumedBanner] = useState(() => {
    if (!scenario) return false;
    const loaded = loadBoundarySimProgress(scenario, { storage, actorId });
    return loaded.status === 'loaded';
  });
  const [prevKey, setPrevKey] = useState(`${actorId}:${scenario?.id || 'none'}`);
  const [storageNotice, setStorageNotice] = useState('');

  const currentKey = `${actorId}:${scenario?.id || 'none'}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    setConsent(getBoundarySimConsent(storage, actorId));
    if (scenario) {
      const loaded = loadBoundarySimProgress(scenario, { storage, actorId });
      setSession(
        loaded.status === 'loaded' && loaded.session
          ? loaded.session
          : createSessionState(scenario)
      );
      setResumedBanner(loaded.status === 'loaded');
    } else {
      setSession(null);
      setResumedBanner(false);
    }
  }

  useEffect(() => {
    if (!scenario || !session || !consent) return;
    saveBoundarySimProgress(scenario, session, { storage, actorId });
  }, [actorId, consent, scenario, session, storage]);

  if (!scenario || !session) {
    return (
      <main className="wb-page">
        <div className="wb-container">
          <div className="wb-card wb-state-box" role="alert">
            <h1>Scenario Unavailable</h1>
            <p className="wb-muted-sm">
              This municipal boundary simulation scenario could not be found or is unavailable.
            </p>
            <Link to="/learn/ward-boundary-simulator" className="wb-btn-primary">
              {t('wardBoundarySimulator.allScenarios', 'All Ward Boundary Scenarios')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const currentStage = getStageById(scenario, session.currentStageId) || scenario.stages[0];
  const progress = computeProgressMetrics(session, scenario);
  const sourceHealth = summarizeSourceHealth(scenario);

  const handleConsentChange = (nextGranted) => {
    const res = setBoundarySimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveBoundarySimProgress(scenario, session, { storage, actorId });
      setStorageNotice('Progress saving enabled for this device.');
    } else {
      setResumedBanner(false);
      setStorageNotice('Consent withdrawn and saved progress deleted.');
    }
  };

  const handleRestart = () => {
    const fresh = restartSession(scenario, { mode: session.mode });
    setSession(fresh);
    setResumedBanner(false);
    if (consent) {
      resetBoundarySimProgress(scenario.id, { storage, actorId });
      saveBoundarySimProgress(scenario, fresh, { storage, actorId });
    }
    setStorageNotice('Scenario restarted from Step 1.');
  };

  const handleAdvance = () => {
    setSession((prev) => advanceStage(prev, scenario));
    if (!reducedMotion && stageHeadingRef.current?.focus) {
      stageHeadingRef.current.focus();
    }
  };

  return (
    <main className={`wb-page ${reducedMotion ? 'wb-reduced-motion' : ''}`}>
      <div className="wb-container">
        <nav className="wb-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn">{t('wardBoundarySimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true">/</span>
          <Link to="/learn/ward-boundary-simulator">
            {t('wardBoundarySimulator.allScenarios', 'Ward Boundary Simulator')}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{scenario.levelLabel}</span>
        </nav>

        <header className="wb-hero">
          <div className="wb-hero-top">
            <span className="wb-badge">{scenario.syntheticBadge}</span>
            <div className="wb-hero-controls">
              <button
                type="button"
                className="wb-btn-secondary"
                aria-pressed={isPlainLanguage}
                onClick={togglePlainLanguage}
              >
                <Sparkles size={15} aria-hidden="true" />
                {isPlainLanguage ? 'Plain Language: On' : 'Plain Language Mode'}
              </button>
              <div className="wb-segmented" role="group" aria-label="Simulation mode">
                <button
                  type="button"
                  className={`wb-seg-btn ${session.mode === GAME_MODES.PRACTICE ? 'is-active' : ''}`}
                  aria-pressed={session.mode === GAME_MODES.PRACTICE}
                  onClick={() => setSession((p) => setGameMode(p, GAME_MODES.PRACTICE))}
                >
                  <Compass size={14} aria-hidden="true" /> Practice
                </button>
                <button
                  type="button"
                  className={`wb-seg-btn ${session.mode === GAME_MODES.GUIDED ? 'is-active' : ''}`}
                  aria-pressed={session.mode === GAME_MODES.GUIDED}
                  onClick={() => setSession((p) => setGameMode(p, GAME_MODES.GUIDED))}
                >
                  <BookOpen size={14} aria-hidden="true" /> Guided
                </button>
              </div>
            </div>
          </div>

          <h1 className="wb-title" ref={stageHeadingRef} tabIndex={-1}>
            {isPlainLanguage ? scenario.plainTitle : scenario.title}
          </h1>
          <p className="wb-subtitle">
            {isPlainLanguage ? scenario.plainSummary : scenario.summary}
          </p>
        </header>

        {!isOnline && (
          <div className="wb-alert wb-alert-offline" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline Mode:</strong> Running bundled fictional data offline. Live municipal APIs are not used.
            </div>
          </div>
        )}

        {(sourceHealth.hasUnverified || sourceHealth.hasStale) && (
          <div className="wb-alert wb-alert-warning" role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Source Caution:</strong>{' '}
              {sourceHealth.hasUnverified
                ? 'This scenario contains unverified or draft boundary notices. '
                : ''}
              {sourceHealth.hasStale
                ? 'At least one cited reference is older than 180 days (stale). '
                : ''}
              Inspect the provenance panel below before finalizing decisions.
            </div>
          </div>
        )}

        <div className="wb-notices-grid">
          <div className="wb-alert wb-alert-info" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{t('wardBoundarySimulator.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}
            </div>
          </div>
          <div className="wb-alert wb-alert-warning" role="note">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>{t('wardBoundarySimulator.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
            </div>
          </div>
        </div>

        <section className="wb-card wb-progress-card" aria-label="Simulation progress and save controls">
          <div className="wb-progress-top">
            <div>
              <strong>
                Step {progress.currentOrder} of {progress.totalSteps} · {progress.percent}% Complete
              </strong>
              <span className="wb-muted-sm">
                {' '}
                · Untimed Practice · Alignment Score: {session.alignmentScore} /{' '}
                {session.maxAlignmentScore}
              </span>
            </div>
            <div className="wb-progress-actions">
              <label className="wb-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentChange(e.target.checked)}
                />
                <span>Save progress locally</span>
              </label>
              <button type="button" className="wb-btn-secondary" onClick={handleRestart}>
                <RotateCcw size={14} aria-hidden="true" />
                Restart Scenario
              </button>
            </div>
          </div>
          <div
            className="wb-progress-track"
            role="progressbar"
            aria-label="Simulation completion percentage"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="wb-progress-fill" style={{ width: `${progress.percent}%` }} />
          </div>
          {resumedBanner && (
            <p className="wb-status-note" role="status">
              Resumed your saved session from local browser storage.
            </p>
          )}
          {storageNotice && (
            <p className="wb-status-note" role="status" aria-live="polite">
              {storageNotice}
            </p>
          )}
        </section>

        <BeforeAfterMapComparison
          scenario={scenario}
          isPlainLanguage={isPlainLanguage}
          reducedMotion={reducedMotion}
        />

        {(currentStage.kind === 'map_audit' || currentStage.kind === 'branching_decision') && (
          <BranchingDecisionStage
            key={currentStage.id}
            stage={currentStage}
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onConfirmDecision={(stageId, optionId) =>
              setSession((prev) => applyBranchDecision(prev, scenario, stageId, optionId))
            }
            onRevealHint={(hintId) =>
              setSession((prev) => revealHint(prev, scenario, hintId))
            }
            onAdvance={handleAdvance}
          />
        )}

        {currentStage.kind === 'impact_mapping' && (
          <ImpactMappingStage
            key={currentStage.id}
            stage={currentStage}
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onSelectTarget={(stageId, itemId, targetId) =>
              setSession((prev) => setImpactMappingAnswer(prev, stageId, itemId, targetId))
            }
            onSubmit={(stageId) =>
              setSession((prev) => submitImpactMappingStage(prev, scenario, stageId))
            }
            onRevealHint={(hintId) =>
              setSession((prev) => revealHint(prev, scenario, hintId))
            }
            onAdvance={handleAdvance}
          />
        )}

        {currentStage.kind === 'debrief' && (
          <SimulationDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onRestart={handleRestart}
            onReflectionChange={(note) =>
              setSession((prev) => updateReflectionNote(prev, note))
            }
          />
        )}

        <SourceProvenancePanel scenario={scenario} isPlainLanguage={isPlainLanguage} />
      </div>
    </main>
  );
}

export default function WardBoundarySimulatorPage(props) {
  const { slug } = useParams();
  if (slug) {
    return <WardBoundarySimulatorScenario {...props} />;
  }
  return <WardBoundarySimulatorIndex {...props} />;
}
