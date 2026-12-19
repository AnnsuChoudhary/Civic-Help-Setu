import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BatteryCharging,
  CheckCircle2,
  Compass,
  HelpCircle,
  Layers,
  Leaf,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  DIMENSION_META,
  ENERGY_SIM_SCHEMA_VERSION,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/energyTransitionSchema';
import {
  advanceToNextStage,
  applyDecision,
  computePowerMixSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../../services/energyTransitionEngine';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/energyTransitionStorage';
import {
  AssumptionsPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SimulatorEmptyState,
  SimulatorErrorState,
  SimulatorLoadingState,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './EnergySimulatorBadges';

const DIMENSION_ICONS = {
  rooftopSolar: Sun,
  gridReliability: Zap,
  affordability: Wallet,
  landUse: Leaf,
  energyAccess: Users,
};

const OUTCOME_BADGE_MAP = {
  optimal_balance: { label: 'Optimal Balance', className: 'ces-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'ces-pill--warning' },
  system_strain: { label: 'System Strain', className: 'ces-pill--danger' },
};

export default function EnergyTransitionSimulator({
  scenarioPack,
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  onResetPack = null,
  actor = null,
  t = (_key, fallback) => fallback,
  referenceDate = null,
  initialScreenPhase = 'entry',
  initialSession = null,
}) {
  const effectiveRefDate = useMemo(
    () => (referenceDate ? new Date(referenceDate) : new Date()),
    [referenceDate]
  );

  const packValidation = useMemo(() => {
    if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0) {
      return { valid: false, isEmpty: true, errors: ['Empty scenario pack.'] };
    }
    const res = validateScenarioPack(scenarioPack);
    return { ...res, isEmpty: false };
  }, [scenarioPack]);

  const storageScope = useMemo(() => resolveStorageScope(actor), [actor]);
  const [consentGranted, setConsentGranted] = useState(() =>
    readStorageConsent({ actor })
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || ENERGY_SIM_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });
  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || ENERGY_SIM_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'energySim.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createSimulationSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [showAssumptions, setShowAssumptions] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  // Sync consent & resume availability when actor scope changes
  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || ENERGY_SIM_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  // Persist whenever playing/debrief and consent is granted
  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (screenPhase === 'entry' && session.history.length === 0) return;
    const result = saveProgressWithConsent(session, { actor });
    if (result.ok) {
      setSavedSnapshot(session);
    }
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  // Early edge states
  if (loading) {
    return (
      <div className={`ces-shell ${reducedMotion ? 'ces-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <SimulatorLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`ces-shell ${reducedMotion ? 'ces-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <SimulatorErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div className={`ces-shell ${reducedMotion ? 'ces-reduced-motion' : ''}`}>
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <SimulatorEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div className={`ces-shell ${reducedMotion ? 'ces-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <SimulatorErrorState
          error={packValidation.errors.join(' ')}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  const orderedLevels = getOrderedLevels(scenarioPack);
  const scenariosList = Object.values(scenarioPack.scenarios || {});
  const activeScenario = scenarioPack.scenarios?.[session.scenarioId] || scenariosList[0];
  const isScenarioUnavailable = activeScenario?.availability === 'unavailable';
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId);
  const mixSnapshot = computePowerMixSnapshot(session.metrics);
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const debriefSummary = getDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });
  const isPracticeMode = session.mode === SIMULATOR_MODES.PRACTICE_UNTIMED;
  const stageIndex = Math.max(
    0,
    orderedLevels.findIndex((lvl) => lvl.id === currentLevel?.id)
  );
  const allStagesComplete = isSimulationComplete(scenarioPack, session);

  const handleConsentToggle = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'energySim.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllSimulatorData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'energySim.consentRevokedMsg',
          'Consent revoked and locally saved progress cleared.'
        )
      );
    }
  };

  const handleScenarioChange = (nextScenarioId) => {
    const nextSession = switchScenario({
      pack: scenarioPack,
      session,
      scenarioId: nextScenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(nextSession);
    if (screenPhase === 'debrief') {
      setScreenPhase('entry');
    }
    setStatusMessage(
      t('energySim.scenarioSwitchedMsg', 'Switched active synthetic feeder scenario.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t('energySim.practiceModeMsg', 'Guided Practice Mode enabled (untimed, preview cues on).')
        : t('energySim.reflectionModeMsg', 'Challenge Reflection Mode enabled (still untimed, no leaderboard).')
    );
  };

  const handleStartFresh = () => {
    const fresh = createSimulationSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    setStatusMessage(
      t('energySim.startedMsg', 'Started Stage 1 of the Community Energy Transition Simulator.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('energySim.resumedMsg', 'Resumed your saved simulator session.')
    );
  };

  const handleSelectOption = (optionId) => {
    setSession((prev) =>
      applyDecision({
        pack: scenarioPack,
        session: prev,
        optionId,
        referenceDate: effectiveRefDate,
      })
    );
    setStatusMessage(
      t('energySim.decisionRecordedMsg', 'Decision applied. Review the reasoning and evidence below.')
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('energySim.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t('energySim.debriefReadyMsg', 'All stages complete. Viewing educational debrief.')
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setStatusMessage(t('energySim.nextStageMsg', 'Moved to the next planning stage.'));
      }
      return;
    }
    // Clear feedback banner when advancing to next decision node inside same stage
    setSession((prev) => ({ ...prev, lastDecision: null }));
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setScreenPhase('playing');
    setStatusMessage(
      t('energySim.stageRestartedMsg', 'Current stage restarted cleanly.')
    );
  };

  const handleRestartAll = () => {
    const fresh = createSimulationSession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    if (consentGranted) {
      resetProgressOnly({ actor });
      setSavedSnapshot(null);
    }
    setStatusMessage(
      t('energySim.fullResetMsg', 'Simulator reset to the entry screen.')
    );
  };

  const handleDeleteSavedData = () => {
    deleteAllSimulatorData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('energySim.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
    );
  };

  const handleOptionKeyDown = (event, index, total) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIdx = (index + 1) % total;
      optionButtonRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIdx = (index - 1 + total) % total;
      optionButtonRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div
      className={`ces-shell ${reducedMotion ? 'ces-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader polite status region */}
      <div className="ces-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonForecastNotice={scenarioPack.nonForecastNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar: Scenario, Mode, Consent & Reset */}
      <section className="ces-card ces-controls-bar" aria-label="Simulator configuration and save controls">
        <div className="ces-controls-row">
          <div className="ces-control-group">
            <label htmlFor="ces-scenario-select" className="ces-label">
              {t('energySim.scenarioLabel', 'Synthetic Feeder Scenario')}
            </label>
            <select
              id="ces-scenario-select"
              className="ces-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {scenariosList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {resolveTextVariant(sc.label, isPlainLanguage, t)}
                  {sc.availability === 'unavailable' ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="ces-control-group">
            <span className="ces-label">
              {t('energySim.modeLabel', 'Play Style (Always Untimed • No Leaderboard)')}
            </span>
            <div className="ces-mode-toggle" role="group" aria-label="Simulator mode selection">
              <button
                type="button"
                className={`ces-btn ${
                  isPracticeMode ? 'ces-btn--primary' : 'ces-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('energySim.practiceModeBtn', 'Guided Practice (Untimed)')}
              </button>
              <button
                type="button"
                className={`ces-btn ${
                  !isPracticeMode ? 'ces-btn--primary' : 'ces-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.CHALLENGE_REFLECTION)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('energySim.reflectionModeBtn', 'Reflection Mode (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="ces-consent-row">
          <label className="ces-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'energySim.consentLabel',
                'Save my simulation progress locally with explicit consent'
              )}{' '}
              <span className="ces-muted-text">
                ({actor?.id
                  ? t('energySim.scopeSignedIn', 'Scoped to signed-in citizen profile')
                  : t('energySim.scopeGuest', 'Guest browser storage — no account required')}
                , {storageScope})
              </span>
            </span>
          </label>

          <div className="ces-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="ces-btn ces-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />
                {t('energySim.resumeSavedBtn', 'Resume Saved Plan')}
              </button>
            )}
            {screenPhase === 'playing' && (
              <button
                type="button"
                className="ces-btn ces-btn--ghost"
                onClick={handleRestartStage}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('energySim.restartStageBtn', 'Restart Stage')}
              </button>
            )}
            <button
              type="button"
              className="ces-btn ces-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('energySim.restartAllBtn', 'Reset Simulator')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="ces-btn ces-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />
                {t('energySim.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="ces-muted-text ces-inline-note" role="status">
            {loadNotice}
          </p>
        )}
      </section>

      {/* Unavailable Scenario Guard */}
      {isScenarioUnavailable ? (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          onSelectFallback={() =>
            handleScenarioChange(getDefaultAvailableScenarioId(scenarioPack))
          }
          t={t}
        />
      ) : (
        <>
          {/* Live 5-Dimension Balance & Illustrative Power Mix Dashboard */}
          <section
            className="ces-card ces-dashboard"
            aria-labelledby="ces-dashboard-heading"
          >
            <div className="ces-dashboard-header">
              <div>
                <h2 id="ces-dashboard-heading" className="ces-section-title">
                  {t(
                    'energySim.dashboardTitle',
                    'Local Power Mix & 5-Dimension Balance'
                  )}
                </h2>
                <p className="ces-muted-text">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)} •{' '}
                  {activeScenario.jurisdiction} • Effective: {activeScenario.effectiveDate}
                </p>
              </div>
              <div className="ces-score-chip" aria-label="Educational score summary">
                <BatteryCharging size={16} aria-hidden="true" />
                <span>
                  Balance Index: <strong>{mixSnapshot.balanceIndex}/100</strong> • Practice Points:{' '}
                  <strong>{session.score}</strong>
                  {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''}
                </span>
              </div>
            </div>

            {/* Five Core Dimensions */}
            <div className="ces-metrics-grid">
              {PLANNING_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || Sun;
                const value = session.metrics?.[dim] ?? 0;
                const delta = session.lastDecision?.metricDeltas?.[dim];
                return (
                  <div key={dim} className="ces-metric-tile">
                    <div className="ces-metric-tile__top">
                      <span className="ces-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="ces-metric-val">
                        {value}
                        <span className="ces-metric-unit">/100</span>
                        {typeof delta === 'number' && delta !== 0 && (
                          <span
                            className={`ces-delta ${
                              delta > 0 ? 'ces-delta--pos' : 'ces-delta--neg'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="ces-progress-track"
                      role="progressbar"
                      aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="ces-progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Illustrative Stacked Power Mix Bar */}
            <div className="ces-mix-block">
              <div className="ces-mix-header">
                <span className="ces-label">
                  {t(
                    'energySim.illustrativeMixLabel',
                    'Illustrative Synthetic Local Power Mix (Derived from Assumptions — Not a Forecast)'
                  )}
                </span>
                <span className="ces-pill ces-pill--neutral">
                  {t('energySim.untimedPill', 'Untimed • Non-Competitive')}
                </span>
              </div>
              <div
                className="ces-mix-bar"
                role="img"
                aria-label={`Illustrative synthetic mix: Rooftop Solar ${mixSnapshot.rooftopSolarPct}%, Community Clean ${mixSnapshot.communityCleanPct}%, Storage Firming ${mixSnapshot.storageFirmingPct}%, Conventional Grid ${mixSnapshot.conventionalGridPct}%`}
              >
                <div
                  className="ces-mix-seg ces-mix-seg--solar"
                  style={{ width: `${mixSnapshot.rooftopSolarPct}%` }}
                />
                <div
                  className="ces-mix-seg ces-mix-seg--community"
                  style={{ width: `${mixSnapshot.communityCleanPct}%` }}
                />
                <div
                  className="ces-mix-seg ces-mix-seg--storage"
                  style={{ width: `${mixSnapshot.storageFirmingPct}%` }}
                />
                <div
                  className="ces-mix-seg ces-mix-seg--grid"
                  style={{ width: `${mixSnapshot.conventionalGridPct}%` }}
                />
              </div>
              <div className="ces-mix-legend">
                <span>
                  <i className="ces-dot ces-dot--solar" aria-hidden="true" />
                  Rooftop Solar: {mixSnapshot.rooftopSolarPct}%
                </span>
                <span>
                  <i className="ces-dot ces-dot--community" aria-hidden="true" />
                  Community Clean: {mixSnapshot.communityCleanPct}%
                </span>
                <span>
                  <i className="ces-dot ces-dot--storage" aria-hidden="true" />
                  Storage &amp; Shifting: {mixSnapshot.storageFirmingPct}%
                </span>
                <span>
                  <i className="ces-dot ces-dot--grid" aria-hidden="true" />
                  Conventional Grid: {mixSnapshot.conventionalGridPct}%
                </span>
              </div>
            </div>
          </section>

          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="ces-card ces-entry-card" aria-labelledby="ces-entry-heading">
              <div className="ces-entry-head">
                <span className="ces-pill ces-pill--accent">
                  {t('energySim.entryBadge', '4-Stage Strategy Briefing')}
                </span>
                <h2 id="ces-entry-heading" className="ces-hero-subtitle">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)}
                </h2>
                <p>{resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}</p>
              </div>

              {activeScenario.feederProfile && (
                <dl className="ces-feeder-profile">
                  <div>
                    <dt>{t('energySim.caseCodeLabel', 'Synthetic Case ID')}</dt>
                    <dd>{activeScenario.feederProfile.caseCode}</dd>
                  </div>
                  <div>
                    <dt>{t('energySim.householdsLabel', 'Feeder Mix')}</dt>
                    <dd>{activeScenario.feederProfile.households}</dd>
                  </div>
                  <div>
                    <dt>{t('energySim.peakDemandLabel', 'Synthetic Peak')}</dt>
                    <dd>{activeScenario.feederProfile.peakDemand}</dd>
                  </div>
                  <div>
                    <dt>{t('energySim.tensionLabel', 'Core Planning Trade-off')}</dt>
                    <dd>{activeScenario.feederProfile.keyTension}</dd>
                  </div>
                </dl>
              )}

              <div className="ces-entry-actions">
                <button
                  type="button"
                  className="ces-btn ces-btn--primary ces-btn--lg"
                  onClick={handleStartFresh}
                >
                  <Play size={17} aria-hidden="true" />
                  {t('energySim.startSimulationBtn', 'Start Energy Transition Plan')}
                </button>
                {savedSnapshot && (
                  <button
                    type="button"
                    className="ces-btn ces-btn--secondary ces-btn--lg"
                    onClick={handleResumeSaved}
                  >
                    <Save size={17} aria-hidden="true" />
                    {t('energySim.resumeSavedBtn', 'Resume Saved Plan')}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* MULTI-STAGE GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <section className="ces-card ces-stage-card" aria-labelledby="ces-stage-heading">
              {/* Stage Stepper */}
              <nav className="ces-stepper" aria-label="Simulation stages">
                <ol className="ces-stepper-list">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`ces-step ${isCurrent ? 'is-current' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="ces-step-num" aria-hidden="true">
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <span className="ces-step-title">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="ces-stage-header">
                <div className="ces-stage-meta">
                  <span className="ces-pill ces-pill--accent">
                    <Layers size={14} aria-hidden="true" />
                    Stage {stageIndex + 1} of {orderedLevels.length}
                  </span>
                  <span className="ces-pill ces-pill--neutral">
                    {isPracticeMode
                      ? t('energySim.practiceModePill', 'Guided Practice Mode (Untimed)')
                      : t('energySim.reflectionModePill', 'Reflection Mode (Untimed)')}
                  </span>
                </div>
                <h2 id="ces-stage-heading" className="ces-stage-title">
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="ces-stage-objective">
                  <strong>{t('energySim.objectiveLabel', 'Stage Objective:')}</strong>{' '}
                  {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                </p>
              </div>

              {/* Decision Node or Terminal Stage Completion */}
              {!currentNode.isTerminal ? (
                <div className="ces-decision-area">
                  <h3 className="ces-prompt-heading">
                    {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                  </h3>

                  {/* Hints (Untimed, zero penalty) */}
                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="ces-hints-box">
                      {currentNode.hints.map((hint, hIdx) => {
                        const isRevealed =
                          isPracticeMode || session.revealedHintIds.includes(hint.id);
                        return (
                          <div key={hint.id} className="ces-hint-item">
                            {!isRevealed ? (
                              <button
                                type="button"
                                className="ces-btn ces-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('energySim.revealHintBtn', 'Show Practice Hint')} #{hIdx + 1}{' '}
                                (No Penalty)
                              </button>
                            ) : (
                              <div className="ces-hint-content">
                                <HelpCircle size={16} aria-hidden="true" />
                                <div>
                                  <strong>
                                    {t('energySim.hintLabel', 'Practice Hint (Zero Penalty):')}
                                  </strong>{' '}
                                  {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Options List */}
                  <div
                    className="ces-options-list"
                    role="group"
                    aria-label="Policy and grid planning choices"
                  >
                    {currentNode.options.map((opt, idx) => {
                      const isChosen =
                        session.lastDecision?.nodeId === currentNode.id &&
                        session.lastDecision?.optionId === opt.id;
                      const isDisabled =
                        session.lastDecision?.nodeId === currentNode.id;

                      return (
                        <button
                          key={opt.id}
                          ref={(el) => {
                            optionButtonRefs.current[idx] = el;
                          }}
                          type="button"
                          disabled={isDisabled}
                          aria-pressed={isChosen}
                          className={`ces-option-btn ${isChosen ? 'is-chosen' : ''}`}
                          onKeyDown={(e) =>
                            handleOptionKeyDown(e, idx, currentNode.options.length)
                          }
                          onClick={() => handleSelectOption(opt.id)}
                        >
                          <span className="ces-option-index" aria-hidden="true">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="ces-option-content">
                            <span className="ces-option-label">
                              {resolveTextVariant(opt.label, isPlainLanguage, t)}
                            </span>
                            {isPracticeMode && (
                              <span className="ces-option-preview">
                                Practice trade-off preview: Solar{' '}
                                {opt.metricDeltas.rooftopSolar >= 0 ? '+' : ''}
                                {opt.metricDeltas.rooftopSolar}, Reliability{' '}
                                {opt.metricDeltas.gridReliability >= 0 ? '+' : ''}
                                {opt.metricDeltas.gridReliability}, Affordability{' '}
                                {opt.metricDeltas.affordability >= 0 ? '+' : ''}
                                {opt.metricDeltas.affordability}, Land{' '}
                                {opt.metricDeltas.landUse >= 0 ? '+' : ''}
                                {opt.metricDeltas.landUse}, Access{' '}
                                {opt.metricDeltas.energyAccess >= 0 ? '+' : ''}
                                {opt.metricDeltas.energyAccess}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="ces-stage-complete-box" role="status" aria-live="polite">
                  <CheckCircle2 size={24} aria-hidden="true" />
                  <div>
                    <h3>{t('energySim.stageCompleteTitle', 'Stage Outcome Reached')}</h3>
                    <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                  </div>
                </div>
              )}

              {/* Post-Decision Feedback, Reasoning & Evidence for Preferred Answer */}
              {session.lastDecision && (
                <section
                  className="ces-feedback-panel"
                  aria-label="Decision feedback and supporting evidence"
                  aria-live="polite"
                >
                  <div className="ces-feedback-top">
                    <span
                      className={`ces-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'ces-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                        'Feedback'}
                    </span>
                    <span className="ces-feedback-points">
                      +{session.lastDecision.pointsEarned} /{' '}
                      {session.lastDecision.maxNodePoints} practice points
                    </span>
                  </div>

                  <div className="ces-feedback-block">
                    <h4>{t('energySim.whyHappenedHeading', 'Why This Outcome Occurred')}</h4>
                    <p>
                      {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                    </p>
                  </div>

                  <div className="ces-feedback-preferred">
                    <div className="ces-feedback-preferred__head">
                      <ShieldCheck size={17} aria-hidden="true" />
                      <h4>
                        {session.lastDecision.chosenWasPreferred
                          ? t(
                              'energySim.preferredMatchedHeading',
                              'Evidence Supporting Your Preferred Choice'
                            )
                          : t(
                              'energySim.preferredCompareHeading',
                              'Preferred Balanced Strategy & Supporting Evidence'
                            )}
                      </h4>
                    </div>
                    {!session.lastDecision.chosenWasPreferred &&
                      session.lastDecision.preferredOptionLabel && (
                        <p className="ces-preferred-label">
                          <strong>
                            {t('energySim.preferredOptionLabel', 'Recommended Balanced Option:')}
                          </strong>{' '}
                          {resolveTextVariant(
                            session.lastDecision.preferredOptionLabel,
                            isPlainLanguage,
                            t
                          )}
                        </p>
                      )}
                    <p>
                      {resolveTextVariant(
                        session.lastDecision.preferredEvidenceSummary,
                        isPlainLanguage,
                        t
                      )}
                    </p>

                    {session.lastDecision.preferredEvidenceSources?.length > 0 && (
                      <div className="ces-evidence-grid">
                        {session.lastDecision.preferredEvidenceSources.map((src) => (
                          <SourceReferenceCard
                            key={src.id}
                            source={src}
                            referenceDate={effectiveRefDate}
                            t={t}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {currentNode.isTerminal && (
                    <div className="ces-next-actions">
                      <button
                        type="button"
                        className="ces-btn ces-btn--primary ces-btn--lg"
                        onClick={handleNextStep}
                      >
                        {stageIndex >= orderedLevels.length - 1
                          ? t('energySim.viewDebriefBtn', 'View Final Debrief')
                          : t('energySim.nextStageBtn', 'Continue to Next Stage')}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              )}

              {currentNode.isTerminal && !session.lastDecision && (
                <div className="ces-next-actions">
                  <button
                    type="button"
                    className="ces-btn ces-btn--primary ces-btn--lg"
                    onClick={handleNextStep}
                  >
                    {stageIndex >= orderedLevels.length - 1 || allStagesComplete
                      ? t('energySim.viewDebriefBtn', 'View Final Debrief')
                      : t('energySim.nextStageBtn', 'Continue to Next Stage')}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="ces-card ces-debrief-card" aria-labelledby="ces-debrief-heading">
              <div className="ces-debrief-header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <span className="ces-pill ces-pill--success">
                    {t('energySim.debriefBadge', 'Educational Debrief Complete')}
                  </span>
                  <h2 id="ces-debrief-heading" className="ces-stage-title">
                    {t(
                      'energySim.debriefTitle',
                      'Community Power Mix Reflection & Trade-Off Summary'
                    )}
                  </h2>
                </div>
              </div>

              <div className="ces-debrief-stats">
                <div className="ces-stat-box">
                  <span className="ces-stat-label">
                    {t('energySim.debriefBalanceScore', '5-Dimension Balance Index')}
                  </span>
                  <strong className="ces-stat-value">
                    {debriefSummary.mixSnapshot.balanceIndex} / 100
                  </strong>
                </div>
                <div className="ces-stat-box">
                  <span className="ces-stat-label">
                    {t('energySim.debriefPoints', 'Practice Decision Score')}
                  </span>
                  <strong className="ces-stat-value">
                    {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                    {debriefSummary.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="ces-stat-box">
                  <span className="ces-stat-label">
                    {t('energySim.debriefStrongest', 'Strongest Dimension')}
                  </span>
                  <strong className="ces-stat-value">
                    {debriefSummary.strongestDimension.label} (
                    {debriefSummary.strongestDimension.value}/100)
                  </strong>
                </div>
                <div className="ces-stat-box">
                  <span className="ces-stat-label">
                    {t('energySim.debriefWeakest', 'Area to Strengthen')}
                  </span>
                  <strong className="ces-stat-value">
                    {debriefSummary.weakestDimension.label} (
                    {debriefSummary.weakestDimension.value}/100)
                  </strong>
                </div>
              </div>

              <p className="ces-debrief-disclaimer">{debriefSummary.disclaimer}</p>

              <div className="ces-debrief-actions">
                <button
                  type="button"
                  className="ces-btn ces-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('energySim.replayScenarioBtn', 'Replay This Feeder Scenario')}
                </button>
                <button
                  type="button"
                  className="ces-btn ces-btn--secondary"
                  onClick={handleRestartAll}
                >
                  {t('energySim.backToEntryBtn', 'Back to Scenario Briefing')}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* Transparent Modeling Assumptions */}
      <AssumptionsPanel
        assumptions={scenarioPack.assumptions}
        isOpen={showAssumptions}
        onToggle={() => setShowAssumptions((prev) => !prev)}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Dated Official Sources + Flagged Stale/Unverified References */}
      <ProvenanceAndSourcesPanel
        provenanceSummary={provenanceSummary}
        referenceDate={effectiveRefDate}
        t={t}
      />
    </div>
  );
}
