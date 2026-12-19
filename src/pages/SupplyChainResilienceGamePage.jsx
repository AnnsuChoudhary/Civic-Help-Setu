import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  HelpCircle,
  Package,
  Play,
  Radio,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  SUPPLY_CHAIN_LEVEL_CATALOG,
  findSupplyChainScenario,
  loadSupplyChainScenarios,
} from '../data/supplyChainResilienceScenarios/index.js';
import {
  GAME_MODES,
  LIVE_VS_SIMULATED_NOTICE,
  NON_CLINICAL_BOUNDARY_NOTICE,
  NON_DETERMINATION_NOTICE,
  PLAIN_LIVE_VS_SIMULATED_NOTICE,
  PLAIN_NON_CLINICAL_BOUNDARY_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  PLAIN_SIMULATION_ONLY_BANNER,
  PRIVACY_NOTICE,
  SIMULATION_ONLY_BANNER,
  STAGE_LABELS,
  STAGE_ORDER,
  computeSupplyChainDebrief,
  detectSensitiveInput,
  evaluateBranchChoice,
  evaluateCoordinationChecklist,
  evaluateDistributionStage,
  evaluateSignalsStage,
  normalizeAllocations,
  resolveActiveBranch,
  selectPlainOrStandard,
  summarizeSourceHealth,
  validateScenario,
} from '../services/supplyChainResilienceService.js';
import {
  clearAllSupplyChainProgress,
  getSupplyChainStorageConsent,
  loadSupplyChainProgressEnvelope,
  loadSupplyChainScenarioProgress,
  resetSupplyChainScenarioProgress,
  saveSupplyChainScenarioProgress,
  setSupplyChainStorageConsent,
} from '../services/supplyChainResilienceStorage.js';
import SupplyChainProvenancePanel from '../components/supplyChainResilience/SupplyChainProvenancePanel.jsx';
import SupplyChainInventoryStage from '../components/supplyChainResilience/SupplyChainInventoryStage.jsx';
import SupplyChainDistributionStage from '../components/supplyChainResilience/SupplyChainDistributionStage.jsx';
import SupplyChainBranchingStage from '../components/supplyChainResilience/SupplyChainBranchingStage.jsx';
import SupplyChainDebriefPanel from '../components/supplyChainResilience/SupplyChainDebriefPanel.jsx';
import './SupplyChainResilienceGamePage.css';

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
    stage: 'inventory',
    signalAnswers: {},
    allocations: normalizeAllocations(scenario, {}),
    selectedEscalationId: '',
    branchChoiceId: '',
    checklistState: {},
    reflectionNote: '',
    hintsViewed: 0,
    completed: false,
    lastScore: null,
  };
}

export function SupplyChainResilienceGameIndex({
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
    () => (providedScenarios !== undefined ? providedScenarios : loadSupplyChainScenarios()),
    [providedScenarios]
  );

  const [levelFilter, setLevelFilter] = useState('all');
  const [envelopeState, setEnvelopeState] = useState(() => loadSupplyChainProgressEnvelope(storage));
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
    const res = setSupplyChainStorageConsent(nextGranted, storage);
    setEnvelopeState(loadSupplyChainProgressEnvelope(storage));
    if (res.ok) {
      setStatusMessage(
        nextGranted
          ? 'Local progress saving enabled with explicit consent.'
          : 'Consent withdrawn and all saved supply-chain simulation progress deleted from this device.'
      );
    }
  };

  const handleDeleteAll = () => {
    clearAllSupplyChainProgress(storage);
    setEnvelopeState(loadSupplyChainProgressEnvelope(storage));
    setStatusMessage('All saved supply-chain resilience game data deleted from this device.');
  };

  return (
    <div className={`section scrg-page ${reducedMotion ? 'scrg-reduced-motion' : ''}`}>
      <div className="container scrg-container">
        <p className="scrg-breadcrumb">
          <Link to="/learn">{t('supplyChainResilienceGame.backToLearn', 'All learning tools')}</Link>
        </p>

        <header className="scrg-header">
          <div className="scrg-title-row">
            <h1 className="scrg-title">
              <Package size={26} aria-hidden="true" />
              {isPlainLanguage
                ? t(
                    'supplyChainResilienceGame.plainTitle',
                    'Supply Chain Resilience Game: Keep Water, Medicine & Sanitation Moving'
                  )
                : t(
                    'supplyChainResilienceGame.title',
                    'Civic Supply Chain Resilience Game: Keep Essential Services Running'
                  )}
            </h1>
            <button
              type="button"
              className="btn btn-secondary scrg-btn scrg-btn--sm"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              {isPlainLanguage ? 'Standard Language' : 'Plain Language'}
            </button>
          </div>
          <p className="scrg-subtitle">
            {isPlainLanguage
              ? t(
                  'supplyChainResilienceGame.plainSubtitle',
                  'Untimed practice using made-up towns to share drinking water, clinic cold-box kits, and flood sanitation supplies fairly without medical advice.'
                )
              : t(
                  'supplyChainResilienceGame.subtitle',
                  'Untimed systems simulation modeling medicine cold-chain buffers, potable water continuity, and sanitation consumables across disruptions—using fictional data with zero clinical recommendations.'
                )}
          </p>
        </header>

        <div className="scrg-banner scrg-banner--warning" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>
              {selectPlainOrStandard(
                SIMULATION_ONLY_BANNER,
                PLAIN_SIMULATION_ONLY_BANNER,
                isPlainLanguage
              )}
            </strong>
            <p className="scrg-meta-line">
              {selectPlainOrStandard(
                NON_CLINICAL_BOUNDARY_NOTICE,
                PLAIN_NON_CLINICAL_BOUNDARY_NOTICE,
                isPlainLanguage
              )}
            </p>
            <p className="scrg-meta-line">
              {selectPlainOrStandard(
                LIVE_VS_SIMULATED_NOTICE,
                PLAIN_LIVE_VS_SIMULATED_NOTICE,
                isPlainLanguage
              )}
            </p>
          </div>
        </div>

        <div className="scrg-banner scrg-banner--info" role="note">
          <Shield size={18} aria-hidden="true" />
          <div>
            <span>
              {selectPlainOrStandard(
                NON_DETERMINATION_NOTICE,
                PLAIN_NON_DETERMINATION_NOTICE,
                isPlainLanguage
              )}
            </span>
            <p className="scrg-meta-line">{PRIVACY_NOTICE}</p>
          </div>
        </div>

        {!isOnline && (
          <div className="scrg-banner scrg-banner--info" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              Offline mode detected: all synthetic supply-chain levels run offline without live network feeds.
            </span>
          </div>
        )}

        {!envelopeState.ok && (
          <div className="scrg-banner scrg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <span>{envelopeState.error}</span>{' '}
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={handleDeleteAll}
              >
                Reset Saved Data
              </button>
            </div>
          </div>
        )}

        <section className="scrg-card scrg-consent-card" aria-labelledby="scrg-consent-heading">
          <div className="scrg-consent-row">
            <div>
              <h2 id="scrg-consent-heading" className="scrg-subheading">
                <ShieldCheck size={18} aria-hidden="true" />
                {t('supplyChainResilienceGame.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="scrg-meta-line">
                Progress is never saved on this device unless you opt in. Completed levels:{' '}
                <strong>
                  {completedCount} / {scenarios.length}
                </strong>
              </p>
            </div>
            <div className="scrg-consent-actions">
              <label className="scrg-check-inline">
                <input
                  type="checkbox"
                  checked={consentGranted}
                  onChange={(e) => handleConsentChange(e.target.checked)}
                />
                <span>Save my practice progress locally</span>
              </label>
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={handleDeleteAll}
              >
                <Trash2 size={14} aria-hidden="true" /> Delete Saved Data
              </button>
            </div>
          </div>
          {statusMessage && (
            <p className="scrg-status-line" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        <div className="scrg-filter-bar" role="group" aria-label="Filter scenarios by level">
          <button
            type="button"
            className={`scrg-filter-btn ${levelFilter === 'all' ? 'scrg-filter-btn--active' : ''}`}
            aria-pressed={levelFilter === 'all'}
            onClick={() => setLevelFilter('all')}
          >
            All Levels ({scenarios.length})
          </button>
          {SUPPLY_CHAIN_LEVEL_CATALOG.map((lvl) => (
            <button
              key={lvl.level}
              type="button"
              className={`scrg-filter-btn ${
                String(levelFilter) === String(lvl.level) ? 'scrg-filter-btn--active' : ''
              }`}
              aria-pressed={String(levelFilter) === String(lvl.level)}
              onClick={() => setLevelFilter(String(lvl.level))}
            >
              {selectPlainOrStandard(lvl.label, lvl.plainLabel, isPlainLanguage)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="scrg-card" aria-busy="true" role="status">
            <p className="scrg-body-text">
              Loading synthetic supply chain resilience scenarios…
            </p>
          </div>
        ) : error ? (
          <div className="scrg-banner scrg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load scenarios:</strong> {error}{' '}
              {typeof onRetry === 'function' && (
                <button
                  type="button"
                  className="btn btn-secondary scrg-btn scrg-btn--sm"
                  onClick={onRetry}
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="scrg-card" role="status">
            <h2 className="scrg-subheading">No supply-chain scenarios match this level filter</h2>
            <p className="scrg-muted">
              Select All Levels to view all synthetic water, medicine, and sanitation disruption exercises.
            </p>
            {levelFilter !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={() => setLevelFilter('all')}
              >
                Show All Levels
              </button>
            )}
          </div>
        ) : (
          <div className="scrg-level-grid">
            {filtered.map((scenario) => {
              const saved = savedByScenario[scenario.slug];
              return (
                <article key={scenario.id} className="scrg-card scrg-level-card">
                  <div className="scrg-level-top">
                    <span className="scrg-badge scrg-badge--ok">
                      {selectPlainOrStandard(
                        scenario.levelLabel,
                        scenario.plainLevelLabel,
                        isPlainLanguage
                      )}
                    </span>
                    <span className="scrg-muted-inline">
                      Synthetic · {scenario.domain.toUpperCase()}
                    </span>
                  </div>
                  <h2 className="scrg-level-title">
                    {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
                  </h2>
                  <p className="scrg-body-text">
                    {selectPlainOrStandard(scenario.summary, scenario.plainSummary, isPlainLanguage)}
                  </p>
                  <p className="scrg-meta-line">
                    <strong>Authority (Fictional):</strong> {scenario.fictionalAuthority} ·{' '}
                    <strong>Effective:</strong> {scenario.effectiveDate}
                  </p>
                  {saved && (
                    <p className="scrg-meta-line">
                      <strong>Saved Progress:</strong> Stage {saved.stage}
                      {saved.completed && saved.lastScore !== null
                        ? ` · Completed (${saved.lastScore}/100 practice indicator)`
                        : ' · In progress'}
                    </p>
                  )}
                  <div className="scrg-actions">
                    <Link
                      to={`/learn/supply-chain-resilience-game/${scenario.slug}`}
                      className="btn btn-primary scrg-btn"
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

export default function SupplyChainResilienceGamePage({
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
    () => (providedScenarios !== undefined ? providedScenarios : loadSupplyChainScenarios()),
    [providedScenarios]
  );

  if (!scenarioId) {
    return (
      <SupplyChainResilienceGameIndex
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
      : findSupplyChainScenario(scenarioId);

  return (
    <SupplyChainResilienceRunner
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

function SupplyChainResilienceRunner({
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

  const [consentGranted, setConsentGranted] = useState(() => getSupplyChainStorageConsent(storage));
  const [savedNotice, setSavedNotice] = useState(() => {
    if (!scenario) return { ok: true, data: null };
    return loadSupplyChainScenarioProgress(scenario.slug, storage);
  });
  const [session, setSession] = useState(() => {
    if (!scenario) return createInitialSession(null);
    const loaded = loadSupplyChainScenarioProgress(scenario.slug, storage);
    if (loaded.ok && loaded.data) {
      return {
        ...loaded.data,
        allocations: normalizeAllocations(scenario, loaded.data.allocations),
      };
    }
    return createInitialSession(scenario, GAME_MODES.PRACTICE);
  });
  const [showHints, setShowHints] = useState(false);
  const [revealedHintCount, setRevealedHintCount] = useState(1);
  const [liveStatus, setLiveStatus] = useState('');
  const [noteValidationError, setNoteValidationError] = useState('');

  const schemaValidation = useMemo(
    () => (scenario ? validateScenario(scenario) : { valid: false, errors: [] }),
    [scenario]
  );

  const sourceHealth = useMemo(
    () => (scenario ? summarizeSourceHealth(scenario) : null),
    [scenario]
  );

  const signalsEval = useMemo(
    () => (scenario ? evaluateSignalsStage(scenario, session.signalAnswers, isPlainLanguage) : null),
    [scenario, session.signalAnswers, isPlainLanguage]
  );

  const distributionEval = useMemo(
    () =>
      scenario
        ? evaluateDistributionStage(
            scenario,
            session.allocations,
            session.selectedEscalationId,
            isPlainLanguage
          )
        : null,
    [scenario, session.allocations, session.selectedEscalationId, isPlainLanguage]
  );

  const activeBranch = useMemo(
    () =>
      scenario
        ? resolveActiveBranch(scenario, session.allocations, session.selectedEscalationId)
        : null,
    [scenario, session.allocations, session.selectedEscalationId]
  );

  const branchEval = useMemo(
    () => evaluateBranchChoice(activeBranch, session.branchChoiceId, isPlainLanguage),
    [activeBranch, session.branchChoiceId, isPlainLanguage]
  );

  const checklistEval = useMemo(
    () => (scenario ? evaluateCoordinationChecklist(scenario, session.checklistState) : null),
    [scenario, session.checklistState]
  );

  const debrief = useMemo(
    () =>
      scenario && session.stage === 'debrief'
        ? computeSupplyChainDebrief(scenario, session, '2026-12-19', isPlainLanguage)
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
    if (detectSensitiveInput(session.reflectionNote).hasSensitive) return;
    const payload =
      session.stage === 'debrief' && debrief
        ? { ...session, completed: true, lastScore: debrief.overallScore }
        : session;
    saveSupplyChainScenarioProgress(scenario.slug, payload, storage);
  }, [scenario, consentGranted, session, debrief, storage]);

  if (isLoading) {
    return (
      <div className="section scrg-page">
        <div className="container scrg-container" aria-busy="true" role="status">
          <h1>Loading Supply Chain Simulation…</h1>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section scrg-page">
        <div className="container scrg-container">
          <h1>Simulation Unavailable</h1>
          <div className="scrg-banner scrg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Link to="/learn/supply-chain-resilience-game" className="btn btn-secondary scrg-btn">
            Back to all levels
          </Link>
        </div>
      </div>
    );
  }

  if (!scenario || !schemaValidation.valid) {
    return (
      <div className="section scrg-page">
        <div className="container scrg-container">
          <h1>Supply Chain Scenario Not Found</h1>
          <div className="scrg-banner scrg-banner--error" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>Unavailable Content:</strong> The requested synthetic scenario does not exist or failed schema validation.
            </div>
          </div>
          <Link to="/learn/supply-chain-resilience-game" className="btn btn-primary scrg-btn">
            Return to Supply Chain Levels
          </Link>
        </div>
      </div>
    );
  }

  const stageHints = scenario.hints?.[session.stage] || [];

  const goToStage = (nextStage) => {
    setSession((prev) => ({ ...prev, stage: nextStage }));
    setShowHints(false);
    setRevealedHintCount(1);
    const label = isPlainLanguage ? STAGE_LABELS[nextStage].plain : STAGE_LABELS[nextStage].standard;
    setLiveStatus(`Moved to ${label}`);
    requestAnimationFrame(() => {
      const target = stageHeadingRef.current?.querySelector('h2.scrg-section-title');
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
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToStage(STAGE_ORDER[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToStage(STAGE_ORDER[STAGE_ORDER.length - 1]);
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
    const res = setSupplyChainStorageConsent(nextGranted, storage);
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
      resetSupplyChainScenarioProgress(scenario.slug, storage);
    }
    setNoteValidationError('');
    setSession(createInitialSession(scenario, session.mode));
    setShowHints(false);
    setRevealedHintCount(1);
    setLiveStatus('Simulation restarted cleanly.');
  };

  const handleChangeReflectionNote = (value) => {
    const check = detectSensitiveInput(value);
    if (check.hasSensitive) {
      const msg = check.violations.map((v) => v.message).join(' ');
      setNoteValidationError(msg);
      setLiveStatus(`Sensitive input blocked: ${msg}`);
      return;
    }
    setNoteValidationError('');
    setSession((prev) => ({ ...prev, reflectionNote: value }));
  };

  return (
    <div className={`section scrg-page ${reducedMotion ? 'scrg-reduced-motion' : ''}`}>
      <div className="container scrg-container">
        <nav aria-label="Breadcrumb" className="scrg-breadcrumb">
          <Link to="/learn">All learning tools</Link>
          {' / '}
          <Link to="/learn/supply-chain-resilience-game">Supply Chain Resilience Game</Link>
          {' / '}
          <span aria-current="page">
            {selectPlainOrStandard(scenario.levelLabel, scenario.plainLevelLabel, isPlainLanguage)}
          </span>
        </nav>

        <header className="scrg-header">
          <div className="scrg-title-row">
            <h1 className="scrg-title">
              <Package size={24} aria-hidden="true" />
              {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
            </h1>
            <button
              type="button"
              className="btn btn-secondary scrg-btn scrg-btn--sm"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              {isPlainLanguage ? 'Standard Language' : 'Plain Language'}
            </button>
          </div>
          <p className="scrg-subtitle">
            {selectPlainOrStandard(scenario.summary, scenario.plainSummary, isPlainLanguage)}
          </p>

          <div className="scrg-mode-bar">
            <div className="scrg-mode-group" role="group" aria-label="Simulation mode">
              <button
                type="button"
                className={`scrg-filter-btn ${
                  session.mode === GAME_MODES.PRACTICE ? 'scrg-filter-btn--active' : ''
                }`}
                aria-pressed={session.mode === GAME_MODES.PRACTICE}
                onClick={() => setSession((prev) => ({ ...prev, mode: GAME_MODES.PRACTICE }))}
              >
                Untimed Practice Mode (Instant Coaching)
              </button>
              <button
                type="button"
                className={`scrg-filter-btn ${
                  session.mode === GAME_MODES.GUIDED ? 'scrg-filter-btn--active' : ''
                }`}
                aria-pressed={session.mode === GAME_MODES.GUIDED}
                onClick={() => setSession((prev) => ({ ...prev, mode: GAME_MODES.GUIDED }))}
              >
                Self-Check Guided Mode (Debrief Review)
              </button>
            </div>

            <div className="scrg-mode-group">
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                aria-expanded={showHints}
                onClick={handleToggleHints}
              >
                <HelpCircle size={15} aria-hidden="true" /> {showHints ? 'Hide Hints' : 'Show Hint'}
              </button>
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={handleRestart}
              >
                <RotateCcw size={15} aria-hidden="true" /> Restart Level
              </button>
            </div>
          </div>
        </header>

        <div className="scrg-banner scrg-banner--warning" role="note">
          <Radio size={18} aria-hidden="true" />
          <div>
            <strong>
              {selectPlainOrStandard(
                SIMULATION_ONLY_BANNER,
                PLAIN_SIMULATION_ONLY_BANNER,
                isPlainLanguage
              )}
            </strong>
            <p className="scrg-meta-line">
              {selectPlainOrStandard(
                NON_CLINICAL_BOUNDARY_NOTICE,
                PLAIN_NON_CLINICAL_BOUNDARY_NOTICE,
                isPlainLanguage
              )}
            </p>
            <p className="scrg-meta-line">
              {selectPlainOrStandard(
                NON_DETERMINATION_NOTICE,
                PLAIN_NON_DETERMINATION_NOTICE,
                isPlainLanguage
              )}
            </p>
          </div>
        </div>

        {!isOnline && (
          <div className="scrg-banner scrg-banner--info" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              Offline fallback active: synthetic inventory, equity scoring, and branching continue seamlessly offline.
            </span>
          </div>
        )}

        {!savedNotice.ok && (
          <div className="scrg-banner scrg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <span>{savedNotice.error}</span>{' '}
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={() => {
                  clearAllSupplyChainProgress(storage);
                  setSavedNotice({ ok: true, data: null });
                }}
              >
                Delete Corrupted Data
              </button>
            </div>
          </div>
        )}

        <div className="scrg-consent-mini">
          <label className="scrg-check-inline">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>Consent to save progress on this device</span>
          </label>
          {consentGranted && (
            <button
              type="button"
              className="btn btn-secondary scrg-btn scrg-btn--sm"
              onClick={() => handleConsentToggle(false)}
            >
              <Trash2 size={14} aria-hidden="true" /> Withdraw Consent & Delete
            </button>
          )}
        </div>

        <div className="scrg-stepper-nav" role="tablist" aria-label="Simulation stages">
          {STAGE_ORDER.map((stageKey, idx) => {
            const active = session.stage === stageKey;
            const label = isPlainLanguage
              ? STAGE_LABELS[stageKey].plain
              : STAGE_LABELS[stageKey].standard;
            return (
              <button
                key={stageKey}
                type="button"
                role="tab"
                aria-selected={active}
                className={`scrg-step-btn ${active ? 'scrg-step-btn--active' : ''}`}
                onClick={() => goToStage(stageKey)}
                onKeyDown={(e) => handleStageKeyDown(e, idx)}
              >
                {label}
              </button>
            );
          })}
        </div>

        {showHints && stageHints.length > 0 && (
          <aside className="scrg-card scrg-hint-box" aria-label="Stage hints">
            <h3 className="scrg-subheading">
              <HelpCircle size={16} aria-hidden="true" /> Untimed Stage Hints
            </h3>
            <ul className="scrg-evidence-list">
              {stageHints.slice(0, revealedHintCount).map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
            {revealedHintCount < stageHints.length && (
              <button
                type="button"
                className="btn btn-secondary scrg-btn scrg-btn--sm"
                onClick={handleShowMoreHints}
              >
                Show Next Hint ({revealedHintCount}/{stageHints.length})
              </button>
            )}
          </aside>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {liveStatus}
        </p>

        <div ref={stageHeadingRef}>
          {session.stage === 'inventory' && (
            <SupplyChainInventoryStage
              scenario={scenario}
              signalAnswers={session.signalAnswers}
              signalsEval={signalsEval}
              mode={session.mode}
              isPlainLanguage={isPlainLanguage}
              onSelectSignal={(signalId, classification) =>
                setSession((prev) => ({
                  ...prev,
                  signalAnswers: { ...prev.signalAnswers, [signalId]: classification },
                }))
              }
              onContinue={() => goToStage('distribution')}
            />
          )}

          {session.stage === 'distribution' && (
            <SupplyChainDistributionStage
              scenario={scenario}
              allocations={session.allocations}
              selectedEscalationId={session.selectedEscalationId}
              distributionEval={distributionEval}
              mode={session.mode}
              isPlainLanguage={isPlainLanguage}
              onAdjustZone={(zoneId, nextValue) =>
                setSession((prev) => ({
                  ...prev,
                  allocations: normalizeAllocations(scenario, {
                    ...prev.allocations,
                    [zoneId]: nextValue,
                  }),
                }))
              }
              onApplyPreset={(presetAllocations) =>
                setSession((prev) => ({
                  ...prev,
                  allocations: normalizeAllocations(scenario, presetAllocations),
                }))
              }
              onSelectEscalation={(escId) =>
                setSession((prev) => ({ ...prev, selectedEscalationId: escId }))
              }
              onBack={() => goToStage('inventory')}
              onContinue={() => goToStage('branching')}
            />
          )}

          {session.stage === 'branching' && (
            <SupplyChainBranchingStage
              scenario={scenario}
              activeBranch={activeBranch}
              branchChoiceId={session.branchChoiceId}
              branchEval={branchEval}
              checklistState={session.checklistState}
              checklistEval={checklistEval}
              reflectionNote={session.reflectionNote}
              noteValidationError={noteValidationError}
              mode={session.mode}
              isPlainLanguage={isPlainLanguage}
              onSelectBranchChoice={(optId) =>
                setSession((prev) => ({ ...prev, branchChoiceId: optId }))
              }
              onToggleChecklist={(itemId, checked) =>
                setSession((prev) => ({
                  ...prev,
                  checklistState: { ...prev.checklistState, [itemId]: checked },
                }))
              }
              onChangeReflectionNote={handleChangeReflectionNote}
              onBack={() => goToStage('distribution')}
              onContinue={() => goToStage('debrief')}
            />
          )}

          {session.stage === 'debrief' && (
            <SupplyChainDebriefPanel
              debrief={debrief}
              nextScenario={nextScenario}
              hintsViewed={session.hintsViewed}
              isPlainLanguage={isPlainLanguage}
              onRestart={handleRestart}
            />
          )}
        </div>

        <SupplyChainProvenancePanel
          scenario={scenario}
          sourceHealth={sourceHealth}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
        />
      </div>
    </div>
  );
}
