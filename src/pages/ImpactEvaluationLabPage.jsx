import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  FlaskConical,
  PauseCircle,
  RotateCcw,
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
  applyStageDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  getStageById,
  LAB_MODES,
  latestVerified,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  selectEvaluationDesign,
  summarizeSourceHealth,
  toggleConfounderSelection,
  toggleInspectedRow,
  toggleLimitationSelection,
} from '../services/civicImpactEvaluationService';
import {
  clearAllImpactLabProgress,
  getStorageConsent,
  listSavedImpactLabProgress,
  loadImpactLabProgress,
  resetImpactLabProgress,
  saveImpactLabProgress,
  setStorageConsent,
} from '../services/civicImpactEvaluationStorage';
import DatasetComparisonExplorer from '../components/impactEvaluation/DatasetComparisonExplorer';
import ImpactBranchingStage from '../components/impactEvaluation/ImpactBranchingStage';
import ImpactDebriefPanel from '../components/impactEvaluation/ImpactDebriefPanel';
import SourceProvenancePanel from '../components/impactEvaluation/SourceProvenancePanel';
import './ImpactEvaluationLabPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function ImpactEvaluationLabIndex({
  scenarios = [],
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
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
  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedImpactLabProgress(scenarios, { storage, actorId })
  );
  const [statusMessage, setStatusMessage] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getStorageConsent(storage, actorId));
    setSavedMap(listSavedImpactLabProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (sc.status === 'unavailable' || sc.status === 'archived') return false;
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.plainLanguageTitle.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q)
      );
    });
  }, [levelFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedImpactLabProgress(scenarios, { storage, actorId }));
    setStatusMessage(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and saved evaluation progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllImpactLabProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusMessage('All saved evaluation progress and storage consent records have been deleted.');
  };

  return (
    <div className={`section iel-page ${reducedMotion ? 'is-reduced-motion' : ''}`}>
      <div className="container iel-container">
        <p className="iel-breadcrumb">
          <Link to="/learn" className="iel-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('impactEvalLab.backToLearn', 'All learning tools')}</span>
          </Link>
        </p>

        <header className="iel-hero">
          <div className="iel-hero-badges">
            <span className="iel-badge-accent">
              <FlaskConical size={14} aria-hidden="true" />
              <span>{t('impactEvalLab.badge', 'Impact Evaluation Lab')}</span>
            </span>
            <span className="iel-badge-neutral">
              <Clock size={14} aria-hidden="true" />
              <span>Untimed Practice · Non-Competitive</span>
            </span>
          </div>
          <h1>{t('impactEvalLab.title', 'Civic Impact Evaluation Lab')}</h1>
          <p className="iel-subtitle">
            {t(
              'impactEvalLab.subtitle',
              'Design before/after and comparison evaluations on synthetic civic datasets, spot confounders, audit reproducible math, and pass anti-overclaim checks.'
            )}
          </p>

          <div className="iel-hero-controls">
            <button
              type="button"
              className="iel-btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Plain Language: On' : 'Switch to Plain Language'}</span>
            </button>
          </div>
        </header>

        <div className="iel-notice-stack">
          <div className="iel-notice-box" role="note">
            <strong>Synthetic Practice Only:</strong> {NOT_LIVE_NOTICE} Never enter real Aadhaar, PAN, OTPs, passwords, or bank details.
          </div>
          <div className="iel-disclaimer-box" role="note">
            <Shield size={16} aria-hidden="true" />
            <span>{EDUCATIONAL_DISCLAIMER}</span>
          </div>
        </div>

        {!isOnline && (
          <div className="iel-alert-banner" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              <strong>Offline Mode Active:</strong> Bundled synthetic evaluation scenarios continue to work offline. External government reference links require an internet connection.
            </span>
          </div>
        )}

        {error && (
          <div className="iel-alert-banner" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>Unable to load evaluation scenarios: {error}</span>
          </div>
        )}

        {/* Consent-gated storage controls */}
        <section className="iel-card iel-consent-card" aria-labelledby="consent-heading">
          <div className="iel-consent-row">
            <div>
              <h2 id="consent-heading" className="iel-h3">Device Progress Saving (Opt-In Only)</h2>
              <p className="iel-muted">
                Progress is never saved automatically. Enable opt-in device storage if you want to pause and resume later.
              </p>
            </div>
            <div className="iel-actions-row">
              {!consent ? (
                <button
                  type="button"
                  className="iel-btn-primary"
                  onClick={() => handleConsentToggle(true)}
                >
                  Enable Progress Saving
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="iel-btn-secondary"
                    onClick={() => handleConsentToggle(false)}
                  >
                    Withdraw Consent & Delete
                  </button>
                  <button
                    type="button"
                    className="iel-btn-secondary"
                    onClick={handleClearAll}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Reset All Progress</span>
                  </button>
                </>
              )}
            </div>
          </div>
          {statusMessage && (
            <p className="iel-muted" role="status" aria-live="polite" style={{ marginTop: '0.5rem' }}>
              {statusMessage}
            </p>
          )}
        </section>

        {/* Search & Level Filter */}
        <div className="iel-toolbar" role="search">
          <label htmlFor="iel-search-input" className="iel-sr-only">Search evaluation scenarios</label>
          <input
            id="iel-search-input"
            type="search"
            className="iel-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scenarios by civic intervention or bias..."
          />
          <div className="iel-filter-bar" role="group" aria-label="Filter by difficulty level">
            {[
              { id: 'all', label: 'All Levels' },
              { id: 'foundational', label: 'Foundational' },
              { id: 'intermediate', label: 'Intermediate' },
              { id: 'advanced', label: 'Advanced' },
            ].map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                className={`iel-chip-btn ${levelFilter === lvl.id ? 'is-active' : ''}`}
                aria-pressed={levelFilter === lvl.id}
                onClick={() => setLevelFilter(lvl.id)}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {/* States: Loading / Empty / Scenario Cards */}
        {isLoading ? (
          <div className="iel-card" role="status" aria-live="polite">
            <p>Loading synthetic impact evaluation scenarios...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="iel-card" role="status">
            <h2>No matching evaluation scenarios</h2>
            <p className="iel-muted">
              No evaluation scenarios are currently available for this filter.
            </p>
            {(query || levelFilter !== 'all') && (
              <button
                type="button"
                className="iel-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setLevelFilter('all');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="iel-scenario-grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              const sourceHealth = summarizeSourceHealth(sc);
              return (
                <li key={sc.slug} className="iel-card iel-scenario-card">
                  <div className="iel-card-badges">
                    <span className="iel-badge-accent">{sc.level}</span>
                    <span className="iel-badge-neutral">~{sc.estimatedMinutes} min · Untimed</span>
                    {sourceHealth.hasWarnings && (
                      <span className="iel-badge-warn">Includes stale/unverified demo source</span>
                    )}
                  </div>
                  <h2 className="iel-h2">
                    <Link to={`/learn/impact-evaluation-lab/${sc.slug}`}>
                      {isPlainLanguage ? sc.plainLanguageTitle : sc.title}
                    </Link>
                  </h2>
                  <p className="iel-muted">
                    {isPlainLanguage ? sc.plainLanguageSummary : sc.summary}
                  </p>
                  <p className="iel-meta-line">
                    Jurisdiction: {sc.jurisdiction} · Version: {sc.sourceVersion} · Verified: {latestVerified(sc)}
                  </p>
                  <div className="iel-card-footer">
                    <Link
                      to={`/learn/impact-evaluation-lab/${sc.slug}`}
                      className="iel-btn-primary"
                    >
                      {saved
                        ? saved.completed
                          ? 'Review or Replay Lab'
                          : `Resume Lab (${saved.stagesAnswered}/${saved.totalStages})`
                        : 'Open Evaluation Lab'}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ImpactEvaluationScenarioView({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const stageHeadingRef = useRef(null);
  const [shouldFocusStage, setShouldFocusStage] = useState(false);

  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [mode, setMode] = useState(LAB_MODES.PRACTICE);
  const initialLoaded = useMemo(() => {
    if (!scenario || scenario.status === 'unavailable') return null;
    return loadImpactLabProgress(scenario, { storage, actorId });
  }, [scenario, storage, actorId]);

  const [session, setSession] = useState(() => {
    if (!scenario || scenario.status === 'unavailable') return null;
    return initialLoaded?.session || createSessionState(scenario, LAB_MODES.PRACTICE);
  });
  const [saveNotice, setSaveNotice] = useState(() => {
    if (initialLoaded?.status === 'loaded') return 'Resumed saved evaluation progress from this device.';
    if (initialLoaded?.status === 'migrated_reset') return 'Scenario data updated since last visit; started a fresh session.';
    return '';
  });

  const [prevKey, setPrevKey] = useState(`${scenario?.slug || 'none'}:${actorId}`);
  const currentKey = `${scenario?.slug || 'none'}:${actorId}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    const nextConsent = getStorageConsent(storage, actorId);
    setConsent(nextConsent);
    if (scenario && scenario.status !== 'unavailable') {
      const loaded = loadImpactLabProgress(scenario, { storage, actorId });
      setSession(loaded.session || createSessionState(scenario, mode));
      setSaveNotice(
        loaded.status === 'loaded'
          ? 'Resumed saved evaluation progress from this device.'
          : loaded.status === 'migrated_reset'
            ? 'Scenario data updated since last visit; started a fresh session.'
            : ''
      );
    } else {
      setSession(null);
    }
  }

  useEffect(() => {
    if (shouldFocusStage && stageHeadingRef.current) {
      stageHeadingRef.current.focus();
      setShouldFocusStage(false);
    }
  }, [shouldFocusStage, session?.currentStageId, session?.completed]);

  if (isLoading) {
    return (
      <div className="section iel-page">
        <div className="container iel-container" role="status" aria-live="polite">
          <h1>Loading Evaluation Scenario</h1>
          <p>Preparing synthetic dataset and calculation ledger...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section iel-page">
        <div className="container iel-container">
          <h1>Evaluation Scenario Error</h1>
          <div className="iel-alert-banner" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <p><Link to="/learn/impact-evaluation-lab" className="iel-btn-secondary">Back to all scenarios</Link></p>
        </div>
      </div>
    );
  }

  if (!scenario || scenario.status === 'unavailable') {
    return (
      <div className="section iel-page">
        <div className="container iel-container">
          <h1>Scenario Unavailable</h1>
          <div className="iel-card" role="status">
            <p>The requested impact evaluation scenario could not be found or is currently unavailable.</p>
            <p>
              <Link to="/learn/impact-evaluation-lab" className="iel-btn-primary">
                Return to Civic Impact Evaluation Lab
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const persistIfConsented = (nextState) => {
    if (consent) {
      saveImpactLabProgress(scenario, nextState, { storage, actorId });
    }
  };

  const updateSession = (updater) => {
    setSession((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      persistIfConsented(next);
      return next;
    });
  };

  const handleToggleConsent = (grant) => {
    const res = setStorageConsent(grant, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted && session) {
      saveImpactLabProgress(scenario, session, { storage, actorId });
      setSaveNotice('Progress saving enabled on this device.');
    } else {
      setSaveNotice('Storage consent withdrawn and saved progress cleared.');
    }
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, mode);
    setSession(fresh);
    if (consent) {
      resetImpactLabProgress(scenario.slug, { storage, actorId });
    }
    setSaveNotice('Scenario restarted from Step 1.');
    setShouldFocusStage(true);
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    updateSession((prev) => ({ ...prev, mode: nextMode }));
  };

  const currentStage = session && !session.completed
    ? getStageById(scenario, session.currentStageId)
    : null;

  const answeredCount = Object.keys(session?.answers || {}).length;
  const totalMainStages = scenario.stages.filter((s) => !s.isRemedialBranch).length;

  return (
    <div className={`section iel-page ${reducedMotion ? 'is-reduced-motion' : ''}`}>
      <div className="container iel-container">
        <p className="iel-breadcrumb">
          <Link to="/learn/impact-evaluation-lab" className="iel-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>All Evaluation Scenarios</span>
          </Link>
        </p>

        <header className="iel-hero">
          <div className="iel-hero-badges">
            <span className="iel-badge-accent">{scenario.level}</span>
            <span className="iel-badge-neutral">
              <Clock size={14} aria-hidden="true" />
              <span>Untimed Practice · ~{scenario.estimatedMinutes} min</span>
            </span>
            <span className="iel-badge-neutral">
              Progress: {session.completed ? totalMainStages : answeredCount} / {totalMainStages} steps
            </span>
          </div>
          <h1>{isPlainLanguage ? scenario.plainLanguageTitle : scenario.title}</h1>
          <p className="iel-subtitle">
            {isPlainLanguage ? scenario.plainLanguageSubtitle : scenario.subtitle}
          </p>

          <div className="iel-hero-controls">
            <button
              type="button"
              className="iel-btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Plain Language: On' : 'Plain Language'}</span>
            </button>

            <div className="iel-mode-switch" role="group" aria-label="Lab reflection mode">
              <button
                type="button"
                className={`iel-chip-btn ${mode === LAB_MODES.PRACTICE ? 'is-active' : ''}`}
                aria-pressed={mode === LAB_MODES.PRACTICE}
                onClick={() => handleModeChange(LAB_MODES.PRACTICE)}
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>Untimed Practice</span>
              </button>
              <button
                type="button"
                className={`iel-chip-btn ${mode === LAB_MODES.GUIDED_LAB ? 'is-active' : ''}`}
                aria-pressed={mode === LAB_MODES.GUIDED_LAB}
                onClick={() => handleModeChange(LAB_MODES.GUIDED_LAB)}
              >
                <FlaskConical size={14} aria-hidden="true" />
                <span>Guided Lab Check</span>
              </button>
            </div>

            <button type="button" className="iel-btn-secondary" onClick={handleRestart}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>
        </header>

        <div className="iel-notice-stack">
          <div className="iel-notice-box" role="note">
            <strong>Practice Only:</strong> {scenario.fictionalNotice} {NOT_LIVE_NOTICE}
          </div>
          <div className="iel-disclaimer-box" role="note">
            <Shield size={16} aria-hidden="true" />
            <span>{EDUCATIONAL_DISCLAIMER}</span>
          </div>
        </div>

        {!isOnline && (
          <div className="iel-alert-banner" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              <strong>Offline Mode:</strong> Synthetic dataset and calculation lab work offline. External portal links require connectivity.
            </span>
          </div>
        )}

        {/* Consent & Resume Bar */}
        <div className="iel-card iel-consent-bar">
          <div className="iel-consent-row">
            <span>
              <PauseCircle size={15} aria-hidden="true" />{' '}
              {consent
                ? 'Progress saving is ON (consent granted on this device).'
                : 'Progress is NOT saved until you opt in.'}
            </span>
            <div className="iel-actions-row">
              {!consent ? (
                <button
                  type="button"
                  className="iel-btn-secondary"
                  onClick={() => handleToggleConsent(true)}
                >
                  Save Progress (Consent)
                </button>
              ) : (
                <button
                  type="button"
                  className="iel-btn-secondary"
                  onClick={() => handleToggleConsent(false)}
                >
                  Delete Saved Progress & Withdraw Consent
                </button>
              )}
            </div>
          </div>
          {saveNotice && (
            <p className="iel-muted" role="status" aria-live="polite" style={{ marginTop: '0.4rem' }}>
              {saveNotice}
            </p>
          )}
        </div>

        {/* Dataset Explorer & Reproducible Calculation Ledger */}
        <DatasetComparisonExplorer
          scenario={scenario}
          selectedDesign={session.selectedDesign}
          inspectedRowIds={session.inspectedRowIds}
          isPlainLanguage={isPlainLanguage}
          onSelectDesign={(design) => updateSession((prev) => selectEvaluationDesign(prev, design))}
          onToggleInspectRow={(rowId) => updateSession((prev) => toggleInspectedRow(prev, rowId))}
        />

        {/* Active Branching Stage or Debrief */}
        {currentStage && (
          <ImpactBranchingStage
            scenario={scenario}
            stage={currentStage}
            session={session}
            isPlainLanguage={isPlainLanguage}
            headingRef={stageHeadingRef}
            onToggleConfounder={(cid) => updateSession((prev) => toggleConfounderSelection(prev, cid))}
            onToggleLimitation={(lid) => updateSession((prev) => toggleLimitationSelection(prev, lid))}
            onUpdateCustomNote={(note) => updateSession((prev) => ({ ...prev, customNote: note }))}
            onRevealHint={(sid) => updateSession((prev) => revealHint(prev, scenario, sid))}
            onSubmitOption={(sid, oid) =>
              updateSession((prev) => applyStageDecision(prev, scenario, sid, oid))
            }
            onAdvance={() => {
              updateSession((prev) => advanceStage(prev, scenario));
              setShouldFocusStage(true);
            }}
          />
        )}

        {session.completed && (
          <ImpactDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            headingRef={stageHeadingRef}
            onRestart={handleRestart}
          />
        )}

        <SourceProvenancePanel scenario={scenario} isPlainLanguage={isPlainLanguage} />
      </div>
    </div>
  );
}

export default function ImpactEvaluationLabPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (!slug) {
    return <ImpactEvaluationLabIndex scenarios={scenarios} />;
  }

  const scenario = findScenario(slug, scenarios);
  return <ImpactEvaluationScenarioView scenario={scenario} />;
}
