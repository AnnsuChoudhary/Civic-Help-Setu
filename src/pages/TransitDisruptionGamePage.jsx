import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  HelpCircle,
  Play,
  Radio,
  RotateCcw,
  Route,
  Shield,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  TRANSIT_LEVEL_CATALOG,
  findTransitDisruptionScenario,
  loadTransitDisruptionScenarios,
} from '../data/transitDisruptionScenarios/index.js';
import {
  GAME_MODES,
  LIVE_VS_SIMULATED_NOTICE,
  NON_DETERMINATION_NOTICE,
  PLAIN_LIVE_VS_SIMULATED_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  PLAIN_SIMULATION_ONLY_BANNER,
  PRIVACY_NOTICE,
  SIMULATION_ONLY_BANNER,
  STAGE_LABELS,
  STAGE_ORDER,
  computeTransitDebrief,
  evaluateAlertsStage,
  evaluateBranchChoice,
  evaluateRerouteStage,
  resolveActiveBranch,
  selectPlainOrStandard,
  summarizeSourceHealth,
  validateScenario,
} from '../services/transitDisruptionGameService.js';
import {
  clearAllTransitProgress,
  getTransitStorageConsent,
  loadTransitProgressEnvelope,
  loadTransitScenarioProgress,
  resetTransitScenarioProgress,
  saveTransitScenarioProgress,
  setTransitStorageConsent,
} from '../services/transitDisruptionStorage.js';
import TransitProvenancePanel from '../components/transitDisruption/TransitProvenancePanel.jsx';
import TransitAlertsStage from '../components/transitDisruption/TransitAlertsStage.jsx';
import TransitReroutePlannerStage from '../components/transitDisruption/TransitReroutePlannerStage.jsx';
import TransitBranchingStage from '../components/transitDisruption/TransitBranchingStage.jsx';
import TransitDebriefPanel from '../components/transitDisruption/TransitDebriefPanel.jsx';
import './TransitDisruptionGamePage.css';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function createInitialSession(scenario, mode = GAME_MODES.PRACTICE) {
  return {
    scenarioSlug: scenario?.slug || '',
    mode,
    stage: 'alerts',
    alertAnswers: {},
    selectedRouteId: '',
    selectedBackupId: scenario?.backupContingencies?.[0]?.id || '',
    branchChoiceId: '',
    checklistState: {},
    reflectionNote: '',
    hintsViewed: 0,
    completed: false,
    lastScore: null,
  };
}

export function TransitDisruptionGameIndex({
  scenarios: providedScenarios,
  storage = defaultStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;

  const scenarios = useMemo(
    () => (providedScenarios !== undefined ? providedScenarios : loadTransitDisruptionScenarios()),
    [providedScenarios]
  );

  const [levelFilter, setLevelFilter] = useState('all');
  const [envelopeState, setEnvelopeState] = useState(() => loadTransitProgressEnvelope(storage));
  const [statusMessage, setStatusMessage] = useState('');

  const consentGranted = envelopeState.data?.consentGranted || false;
  const savedByScenario = useMemo(
    () => envelopeState.data?.byScenario || {},
    [envelopeState.data]
  );

  const filtered = useMemo(() => {
    if (levelFilter === 'all') return scenarios;
    return scenarios.filter((s) => String(s.level) === String(levelFilter));
  }, [levelFilter, scenarios]);

  const completedCount = useMemo(
    () => Object.values(savedByScenario).filter((s) => s?.completed).length,
    [savedByScenario]
  );

  const handleConsentChange = (nextGranted) => {
    const res = setTransitStorageConsent(nextGranted, storage);
    setEnvelopeState(loadTransitProgressEnvelope(storage));
    if (res.ok) {
      setStatusMessage(
        nextGranted
          ? 'Local progress saving enabled with explicit consent.'
          : 'Consent withdrawn and all saved transit simulation progress deleted from this device.'
      );
    }
  };

  const handleDeleteAll = () => {
    clearAllTransitProgress(storage);
    setEnvelopeState(loadTransitProgressEnvelope(storage));
    setStatusMessage('All saved transit disruption game data deleted from this device.');
  };

  return (
    <div className={`section tdg-page ${reducedMotion ? 'tdg-reduced-motion' : ''}`}>
      <div className="container tdg-container">
        <p className="tdg-breadcrumb">
          <Link to="/learn">{t('transitDisruptionGame.backToLearn', 'All learning tools')}</Link>
        </p>

        <header className="tdg-header">
          <div className="tdg-title-row">
            <h1 className="tdg-title">
              <Route size={26} aria-hidden="true" />
              {isPlainLanguage
                ? t(
                    'transitDisruptionGame.plainTitle',
                    'Public Transport Disruption Game: Help Vulnerable Riders Reroute'
                  )
                : t(
                    'transitDisruptionGame.title',
                    'Public Transport Disruption Response Game: Reroute Vulnerable Passengers'
                  )}
            </h1>
            <button
              type="button"
              className="btn btn-secondary tdg-btn"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Plain language: ON' : 'Plain language: OFF'}
            </button>
          </div>
          <p className="tdg-subtitle">
            {isPlainLanguage
              ? t(
                  'transitDisruptionGame.plainSubtitle',
                  'Practise helping wheelchair users, older adults, deaf riders, and pregnant commuters during made-up bus, metro, and train breakdowns.'
                )
              : t(
                  'transitDisruptionGame.subtitle',
                  'Untimed simulation featuring fictional service alerts, step-free accessible alternatives, fare/concession impacts, and missed-connection recovery.'
                )}
          </p>
        </header>

        <div className="tdg-banner tdg-banner--info" role="status">
          <Radio size={18} aria-hidden="true" />
          <div>
            <strong>{selectPlainOrStandard(SIMULATION_ONLY_BANNER, PLAIN_SIMULATION_ONLY_BANNER, isPlainLanguage)}</strong>
            <p className="tdg-block-muted">
              {selectPlainOrStandard(LIVE_VS_SIMULATED_NOTICE, PLAIN_LIVE_VS_SIMULATED_NOTICE, isPlainLanguage)}
            </p>
          </div>
        </div>

        <div className="tdg-banner tdg-banner--info" role="note">
          <Shield size={18} aria-hidden="true" />
          <div>
            {selectPlainOrStandard(NON_DETERMINATION_NOTICE, PLAIN_NON_DETERMINATION_NOTICE, isPlainLanguage)}{' '}
            <span>{PRIVACY_NOTICE}</span>
          </div>
        </div>

        {!isOnline && (
          <div className="tdg-banner tdg-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>{t('transitDisruptionGame.offlineTitle', 'Offline fallback active:')}</strong>{' '}
              {t(
                'transitDisruptionGame.offlineBody',
                'All synthetic transit scenarios, fare calculations, and debriefs work completely offline. Live transit feeds and external reference links are unavailable.'
              )}
            </div>
          </div>
        )}

        <section className="tdg-card" aria-labelledby="tdg-consent-heading">
          <div className="tdg-consent-row">
            <div>
              <h2 id="tdg-consent-heading" className="tdg-subheading">
                Consent-Gated Progress & Level Tracking
              </h2>
              <p className="tdg-meta-line">
                Saved scenarios completed: {completedCount} / {scenarios.length} · Progress is stored only on this device when you opt in.
              </p>
            </div>
            <div className="tdg-btn-group">
              <label className="tdg-checkbox-inline">
                <input
                  type="checkbox"
                  checked={consentGranted}
                  onChange={(e) => handleConsentChange(e.target.checked)}
                />
                <span>Save my practice progress on this device</span>
              </label>
              {(consentGranted || Object.keys(savedByScenario).length > 0 || !envelopeState.ok) && (
                <button
                  type="button"
                  className="btn btn-secondary tdg-btn"
                  onClick={handleDeleteAll}
                >
                  <Trash2 size={15} aria-hidden="true" /> Delete Saved Data
                </button>
              )}
            </div>
          </div>
          {!envelopeState.ok && (
            <p className="tdg-flag-note tdg-flag-note--danger" role="alert">
              {envelopeState.error}
            </p>
          )}
          {statusMessage && (
            <p className="tdg-block-muted" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        <div className="tdg-filter-bar">
          <label htmlFor="tdg-level-filter" className="tdg-label">
            {t('transitDisruptionGame.filterLevel', 'Filter scenarios by challenge level')}
          </label>
          <select
            id="tdg-level-filter"
            className="tdg-select"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="all">All levels ({scenarios.length})</option>
            {TRANSIT_LEVEL_CATALOG.map((lvl) => (
              <option key={lvl.level} value={String(lvl.level)}>
                {selectPlainOrStandard(lvl.label, lvl.plainLabel, isPlainLanguage)}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="tdg-card" aria-busy="true" role="status">
            <p>Loading synthetic public transport disruption scenarios…</p>
          </div>
        ) : error ? (
          <div className="tdg-banner tdg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load scenarios:</strong> {error}
              {onRetry && (
                <div style={{ marginTop: '0.5rem' }}>
                  <button type="button" className="btn btn-secondary tdg-btn" onClick={onRetry}>
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="tdg-card" role="status">
            <p>No transit disruption scenarios match this level filter.</p>
            {levelFilter !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary tdg-btn"
                onClick={() => setLevelFilter('all')}
              >
                Show all levels
              </button>
            )}
          </div>
        ) : (
          <div className="tdg-grid tdg-grid--cards">
            {filtered.map((sc) => {
              const saved = savedByScenario[sc.slug];
              return (
                <article key={sc.slug} className="tdg-card tdg-scenario-card">
                  <div className="tdg-source-top">
                    <span className="tdg-pill">
                      {selectPlainOrStandard(sc.levelLabel, sc.plainLevelLabel, isPlainLanguage)}
                    </span>
                    <span className="tdg-badge tdg-badge--info">Synthetic Offline</span>
                  </div>

                  <h2 className="tdg-card-title">
                    {selectPlainOrStandard(sc.title, sc.plainTitle, isPlainLanguage)}
                  </h2>
                  <p className="tdg-body-text">
                    {selectPlainOrStandard(sc.summary, sc.plainSummary, isPlainLanguage)}
                  </p>
                  <p className="tdg-meta-line">
                    <strong>Network:</strong> {sc.fictionalNetwork}
                  </p>
                  <p className="tdg-meta-line">
                    <strong>Jurisdiction:</strong> {sc.jurisdiction} · <strong>Effective:</strong> {sc.effectiveDate}
                  </p>

                  {saved && (
                    <p className="tdg-block-muted">
                      <strong>Saved progress:</strong> Stage {STAGE_ORDER.indexOf(saved.stage) + 1}/4
                      {saved.completed && saved.lastScore !== null ? ` · Last practice indicator: ${saved.lastScore}/100` : ''}
                    </p>
                  )}

                  <div className="tdg-card-actions">
                    <Link
                      to={`/learn/transit-disruption-game/${sc.slug}`}
                      className="btn btn-primary tdg-btn"
                    >
                      <Play size={16} aria-hidden="true" />
                      {saved ? 'Resume Simulation' : 'Start Simulation'}
                    </Link>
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

export default function TransitDisruptionGamePage({
  scenarios: providedScenarios,
  storage = defaultStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { scenarioId } = useParams();
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;

  const allScenarios = useMemo(
    () => (providedScenarios !== undefined ? providedScenarios : loadTransitDisruptionScenarios()),
    [providedScenarios]
  );

  if (!scenarioId) {
    return (
      <TransitDisruptionGameIndex
        scenarios={allScenarios}
        storage={storage}
        isLoading={isLoading}
        error={error}
        isOnlineOverride={isOnlineOverride}
      />
    );
  }

  const scenario =
    providedScenarios !== undefined
      ? allScenarios.find((s) => s.slug === scenarioId || s.id === scenarioId) || null
      : findTransitDisruptionScenario(scenarioId);

  return (
    <TransitDisruptionRunner
      key={scenario?.slug || scenarioId}
      scenario={scenario}
      allScenarios={allScenarios}
      storage={storage}
      isLoading={isLoading}
      error={error}
      isOnline={isOnline}
      isPlainLanguage={isPlainLanguage}
      togglePlainLanguage={togglePlainLanguage}
      reducedMotion={reducedMotion}
    />
  );
}

function TransitDisruptionRunner({
  scenario,
  allScenarios,
  storage,
  isLoading,
  error,
  isOnline,
  isPlainLanguage,
  togglePlainLanguage,
  reducedMotion,
}) {
  const stageHeadingRef = useRef(null);

  const [consentGranted, setConsentGranted] = useState(() => getTransitStorageConsent(storage));
  const [savedNotice, setSavedNotice] = useState(() => {
    if (!scenario) return { ok: true, data: null };
    return loadTransitScenarioProgress(scenario.slug, storage);
  });
  const [session, setSession] = useState(() => {
    if (!scenario) return createInitialSession(null);
    const loaded = loadTransitScenarioProgress(scenario.slug, storage);
    if (loaded.ok && loaded.data) return loaded.data;
    return createInitialSession(scenario, GAME_MODES.PRACTICE);
  });
  const [showHints, setShowHints] = useState(false);
  const [revealedHintCount, setRevealedHintCount] = useState(1);
  const [liveStatus, setLiveStatus] = useState('');

  const schemaValidation = useMemo(
    () => (scenario ? validateScenario(scenario) : { valid: false, errors: [] }),
    [scenario]
  );

  const sourceHealth = useMemo(
    () => (scenario ? summarizeSourceHealth(scenario) : null),
    [scenario]
  );

  const alertsEval = useMemo(
    () => (scenario ? evaluateAlertsStage(scenario, session.alertAnswers, isPlainLanguage) : null),
    [scenario, session.alertAnswers, isPlainLanguage]
  );

  const rerouteEval = useMemo(
    () =>
      scenario
        ? evaluateRerouteStage(
            scenario,
            session.selectedRouteId,
            session.selectedBackupId,
            isPlainLanguage
          )
        : null,
    [scenario, session.selectedRouteId, session.selectedBackupId, isPlainLanguage]
  );

  const activeBranch = useMemo(
    () => (scenario ? resolveActiveBranch(scenario, session.selectedRouteId) : null),
    [scenario, session.selectedRouteId]
  );

  const branchEval = useMemo(
    () => evaluateBranchChoice(activeBranch, session.branchChoiceId, isPlainLanguage),
    [activeBranch, session.branchChoiceId, isPlainLanguage]
  );

  const debrief = useMemo(
    () =>
      scenario && session.stage === 'debrief'
        ? computeTransitDebrief(scenario, session, '2026-12-18', isPlainLanguage)
        : null,
    [scenario, session, isPlainLanguage]
  );

  const nextScenario = useMemo(() => {
    if (!scenario) return null;
    const idx = allScenarios.findIndex((s) => s.slug === scenario.slug);
    return idx >= 0 && idx + 1 < allScenarios.length ? allScenarios[idx + 1] : null;
  }, [allScenarios, scenario]);

  useEffect(() => {
    if (!scenario || !consentGranted) return;
    const payload =
      session.stage === 'debrief' && debrief
        ? { ...session, completed: true, lastScore: debrief.overallScore }
        : session;
    saveTransitScenarioProgress(scenario.slug, payload, storage);
  }, [scenario, consentGranted, session, debrief, storage]);

  if (isLoading) {
    return (
      <div className="section tdg-page">
        <div className="container tdg-container" aria-busy="true" role="status">
          <h1>Loading Disruption Simulation…</h1>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section tdg-page">
        <div className="container tdg-container">
          <h1>Simulation Unavailable</h1>
          <div className="tdg-banner tdg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Link to="/learn/transit-disruption-game" className="btn btn-secondary tdg-btn">
            Back to all levels
          </Link>
        </div>
      </div>
    );
  }

  if (!scenario || !schemaValidation.valid) {
    return (
      <div className="section tdg-page">
        <div className="container tdg-container">
          <h1>Transit Disruption Scenario Not Found</h1>
          <div className="tdg-banner tdg-banner--error" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>Unavailable Content:</strong> The requested synthetic scenario does not exist or failed schema checks.
            </div>
          </div>
          <Link to="/learn/transit-disruption-game" className="btn btn-primary tdg-btn">
            Return to Disruption Scenarios
          </Link>
        </div>
      </div>
    );
  }

  const currentStageIdx = STAGE_ORDER.indexOf(session.stage);
  const stageHints = scenario.hints?.[session.stage] || [];

  const goToStage = (nextStage) => {
    setSession((prev) => ({ ...prev, stage: nextStage }));
    setShowHints(false);
    setRevealedHintCount(1);
    const label = isPlainLanguage ? STAGE_LABELS[nextStage].plain : STAGE_LABELS[nextStage].standard;
    setLiveStatus(`Moved to ${label}`);
    requestAnimationFrame(() => {
      const target = stageHeadingRef.current?.querySelector('h2.tdg-section-title');
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
    });
  };

  const handleStageKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' && idx + 1 < STAGE_ORDER.length) {
      e.preventDefault();
      goToStage(STAGE_ORDER[idx + 1]);
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      goToStage(STAGE_ORDER[idx - 1]);
    }
  };

  const handleToggleHints = () => {
    const nextOpen = !showHints;
    setShowHints(nextOpen);
    if (nextOpen) {
      setSession((prev) => ({ ...prev, hintsViewed: (prev.hintsViewed || 0) + 1 }));
    }
  };

  const handleShowMoreHints = () => {
    setRevealedHintCount((c) => Math.min(stageHints.length, c + 1));
    setSession((prev) => ({ ...prev, hintsViewed: (prev.hintsViewed || 0) + 1 }));
  };

  const handleConsentToggle = (nextGranted) => {
    const res = setTransitStorageConsent(nextGranted, storage);
    setConsentGranted(Boolean(res.consentGranted));
    setSavedNotice({ ok: true, data: null });
    setLiveStatus(
      nextGranted
        ? 'Progress saving enabled for this device.'
        : 'Saved progress deleted and local storage consent withdrawn.'
    );
  };

  const handleRestart = () => {
    if (consentGranted) {
      resetTransitScenarioProgress(scenario.slug, storage);
    }
    setSession(createInitialSession(scenario, session.mode));
    setShowHints(false);
    setRevealedHintCount(1);
    setLiveStatus('Scenario restarted from Stage 1.');
  };

  const handleDeleteSaved = () => {
    clearAllTransitProgress(storage);
    setConsentGranted(false);
    setSavedNotice({ ok: true, data: null });
    setLiveStatus('All saved transit simulation data deleted.');
  };

  return (
    <div className={`section tdg-page ${reducedMotion ? 'tdg-reduced-motion' : ''}`}>
      <div className="container tdg-container">
        <p className="tdg-breadcrumb">
          <Link to="/learn/transit-disruption-game">All Disruption Levels</Link> ·{' '}
          <Link to="/learn">All learning tools</Link>
        </p>

        <header className="tdg-header">
          <div className="tdg-title-row">
            <h1 className="tdg-title">
              <Route size={24} aria-hidden="true" />
              {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
            </h1>
            <div className="tdg-btn-group">
              <button
                type="button"
                className="btn btn-secondary tdg-btn"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                {isPlainLanguage ? 'Plain language: ON' : 'Plain language: OFF'}
              </button>
              <button
                type="button"
                className="btn btn-secondary tdg-btn"
                onClick={handleRestart}
              >
                <RotateCcw size={15} aria-hidden="true" /> Restart
              </button>
            </div>
          </div>

          <p className="tdg-subtitle">
            {selectPlainOrStandard(scenario.summary, scenario.plainSummary, isPlainLanguage)}
          </p>

          <div className="tdg-mode-bar">
            <span className="tdg-pill">
              {selectPlainOrStandard(scenario.levelLabel, scenario.plainLevelLabel, isPlainLanguage)}
            </span>
            <div className="tdg-btn-group" role="group" aria-label="Simulation mode">
              <button
                type="button"
                className={`tdg-choice-btn ${session.mode === GAME_MODES.PRACTICE ? 'is-selected' : ''}`}
                aria-pressed={session.mode === GAME_MODES.PRACTICE}
                onClick={() => setSession((prev) => ({ ...prev, mode: GAME_MODES.PRACTICE }))}
              >
                Untimed Practice Mode
              </button>
              <button
                type="button"
                className={`tdg-choice-btn ${session.mode === GAME_MODES.GUIDED ? 'is-selected' : ''}`}
                aria-pressed={session.mode === GAME_MODES.GUIDED}
                onClick={() => setSession((prev) => ({ ...prev, mode: GAME_MODES.GUIDED }))}
              >
                Guided Walkthrough Mode
              </button>
            </div>
          </div>
        </header>

        <div className="tdg-banner tdg-banner--info" role="status">
          <Radio size={18} aria-hidden="true" />
          <div>
            <strong>{selectPlainOrStandard(SIMULATION_ONLY_BANNER, PLAIN_SIMULATION_ONLY_BANNER, isPlainLanguage)}</strong>
            <p className="tdg-block-muted">
              {selectPlainOrStandard(LIVE_VS_SIMULATED_NOTICE, PLAIN_LIVE_VS_SIMULATED_NOTICE, isPlainLanguage)}
            </p>
          </div>
        </div>

        {!isOnline && (
          <div className="tdg-banner tdg-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              Offline fallback mode active: scenario logic and scoring run locally without live transit APIs.
            </span>
          </div>
        )}

        <div className="tdg-card tdg-consent-compact">
          <label className="tdg-checkbox-inline">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>Save progress on this device (explicit consent; untimed &amp; private)</span>
          </label>
          {consentGranted && (
            <button
              type="button"
              className="btn btn-secondary tdg-btn"
              onClick={handleDeleteSaved}
            >
              <Trash2 size={15} aria-hidden="true" /> Delete Saved Data
            </button>
          )}
          {!savedNotice.ok && (
            <p className="tdg-flag-note tdg-flag-note--danger" role="alert">
              {savedNotice.error}
            </p>
          )}
        </div>

        <nav className="tdg-stepper" aria-label="Simulation stages">
          {STAGE_ORDER.map((st, idx) => {
            const active = session.stage === st;
            const label = isPlainLanguage ? STAGE_LABELS[st].plain : STAGE_LABELS[st].standard;
            return (
              <button
                key={st}
                type="button"
                className={`tdg-step-btn ${active ? 'is-active' : ''} ${
                  idx < currentStageIdx ? 'is-done' : ''
                }`}
                aria-current={active ? 'step' : undefined}
                onClick={() => goToStage(st)}
                onKeyDown={(e) => handleStageKeyDown(e, idx)}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="tdg-hint-bar">
          <button
            type="button"
            className="btn btn-secondary tdg-btn"
            aria-expanded={showHints}
            aria-controls="tdg-hints-panel"
            onClick={handleToggleHints}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {showHints ? 'Hide Stage Hints' : `Show Hint (${stageHints.length} available)`}
          </button>
          <span className="tdg-meta-line" aria-live="polite">
            {liveStatus || `Untimed · Stage ${currentStageIdx + 1} of ${STAGE_ORDER.length}`}
          </span>
        </div>

        {showHints && (
          <aside id="tdg-hints-panel" className="tdg-card tdg-hints-panel" aria-label="Stage hints">
            <h2 className="tdg-subheading">
              {isPlainLanguage ? 'Helpful Hints (No Penalty)' : 'Learning Hints (Untimed, Zero Score Penalty)'}
            </h2>
            <ul className="tdg-evidence-list">
              {stageHints.slice(0, revealedHintCount).map((hint) => (
                <li key={hint.id}>
                  <strong>{hint.title}:</strong>{' '}
                  {selectPlainOrStandard(hint.body, hint.plainBody, isPlainLanguage)}
                </li>
              ))}
            </ul>
            {revealedHintCount < stageHints.length && (
              <button
                type="button"
                className="btn btn-secondary tdg-btn"
                onClick={handleShowMoreHints}
              >
                Reveal Next Hint
              </button>
            )}
          </aside>
        )}

        <div ref={stageHeadingRef}>
          {session.stage === 'alerts' && (
            <TransitAlertsStage
              scenario={scenario}
              alertAnswers={session.alertAnswers}
              onClassifyAlert={(alertId, clsId) =>
                setSession((prev) => ({
                  ...prev,
                  alertAnswers: { ...prev.alertAnswers, [alertId]: clsId },
                }))
              }
              evaluation={alertsEval}
              isPlainLanguage={isPlainLanguage}
              isPracticeMode={session.mode === GAME_MODES.PRACTICE}
              onContinue={() => goToStage('reroute')}
            />
          )}

          {session.stage === 'reroute' && (
            <TransitReroutePlannerStage
              scenario={scenario}
              selectedRouteId={session.selectedRouteId}
              selectedBackupId={session.selectedBackupId}
              onSelectRoute={(routeId) =>
                setSession((prev) => ({ ...prev, selectedRouteId: routeId, branchChoiceId: '' }))
              }
              onSelectBackup={(backupId) =>
                setSession((prev) => ({ ...prev, selectedBackupId: backupId }))
              }
              evaluation={rerouteEval}
              isPlainLanguage={isPlainLanguage}
              onBack={() => goToStage('alerts')}
              onContinue={() => goToStage('branching')}
            />
          )}

          {session.stage === 'branching' && (
            <TransitBranchingStage
              scenario={scenario}
              activeBranch={activeBranch}
              branchChoiceId={session.branchChoiceId}
              onSelectBranchChoice={(choiceId) =>
                setSession((prev) => ({ ...prev, branchChoiceId: choiceId }))
              }
              branchEvaluation={branchEval}
              checklistState={session.checklistState}
              onToggleChecklist={(itemId, checked) =>
                setSession((prev) => ({
                  ...prev,
                  checklistState: { ...prev.checklistState, [itemId]: checked },
                }))
              }
              reflectionNote={session.reflectionNote}
              onChangeReflectionNote={(val) =>
                setSession((prev) => ({ ...prev, reflectionNote: val }))
              }
              isPlainLanguage={isPlainLanguage}
              onBack={() => goToStage('reroute')}
              onComplete={() => goToStage('debrief')}
            />
          )}

          {session.stage === 'debrief' && (
            <TransitDebriefPanel
              debrief={debrief}
              nextScenario={nextScenario}
              hintsViewed={session.hintsViewed}
              isPlainLanguage={isPlainLanguage}
              onRestart={handleRestart}
            />
          )}
        </div>

        <TransitProvenancePanel
          scenario={scenario}
          sourceHealth={sourceHealth}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
        />
      </div>
    </div>
  );
}
