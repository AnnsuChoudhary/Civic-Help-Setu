import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CloudRain,
  Compass,
  Droplets,
  HelpCircle,
  Home,
  Layers,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import {
  DIMENSION_META,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  WATER_COMMONS_SCHEMA_VERSION,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/waterCommonsSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeWaterBalanceSnapshot,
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
} from '../../services/waterCommonsEngine';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/waterCommonsStorage';
import {
  AssumptionsPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  ReportingPathwaysPanel,
  SimulatorEmptyState,
  SimulatorErrorState,
  SimulatorLoadingState,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './WaterCommonsBadges';
import WaterCommonsMap from './WaterCommonsMap';

const DIMENSION_ICONS = {
  watershedRecharge: CloudRain,
  leakageControl: Wrench,
  waterQuality: Droplets,
  householdSupply: Home,
  accessEquity: Users,
};

const OUTCOME_BADGE_MAP = {
  optimal_balance: { label: 'Optimal Balance', className: 'wcs-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'wcs-pill--warning' },
  system_strain: { label: 'System Strain', className: 'wcs-pill--danger' },
};

export default function WaterCommonsSimulator({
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
      scenarioPack.schemaVersion || WATER_COMMONS_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || WATER_COMMONS_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'waterCommons.versionMismatchNotice',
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
  const [selectedZoneId, setSelectedZoneId] = useState(
    () => scenarioPack?.watershedZones?.[0]?.id || null
  );
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || WATER_COMMONS_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (screenPhase === 'entry' && session.history.length === 0) return;
    const result = saveProgressWithConsent(session, { actor });
    if (result.ok) {
      setSavedSnapshot(session);
    }
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  if (loading) {
    return (
      <div
        className={`wcs-shell ${reducedMotion ? 'wcs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <SimulatorLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`wcs-shell ${reducedMotion ? 'wcs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <SimulatorErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div
          className={`wcs-shell ${reducedMotion ? 'wcs-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <SimulatorEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`wcs-shell ${reducedMotion ? 'wcs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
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
  const balanceSnapshot = computeWaterBalanceSnapshot(session.metrics);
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
          'waterCommons.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllSimulatorData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'waterCommons.consentRevokedMsg',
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
      t('waterCommons.scenarioSwitchedMsg', 'Switched active synthetic watershed scenario.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t('waterCommons.practiceModeMsg', 'Guided Practice Mode enabled (untimed, preview cues on).')
        : t('waterCommons.reflectionModeMsg', 'Reflection Mode enabled (still untimed, no leaderboard).')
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
      t('waterCommons.startedMsg', 'Started Stage 1 of the Local Water Commons Simulation.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('waterCommons.resumedMsg', 'Resumed your saved watershed simulation.')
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
      t('waterCommons.decisionRecordedMsg', 'Decision applied. Review the reasoning and evidence below.')
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('waterCommons.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t('waterCommons.debriefReadyMsg', 'All stages complete. Viewing educational debrief.')
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setStatusMessage(t('waterCommons.nextStageMsg', 'Moved to the next watershed stage.'));
      }
      return;
    }
    setSession((prev) => ({ ...prev, lastDecision: null }));
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setScreenPhase('playing');
    setStatusMessage(
      t('waterCommons.stageRestartedMsg', 'Current stage restarted cleanly.')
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
      t('waterCommons.fullResetMsg', 'Simulator reset to the entry screen.')
    );
  };

  const handleDeleteSavedData = () => {
    deleteAllSimulatorData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('waterCommons.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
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
      className={`wcs-shell ${reducedMotion ? 'wcs-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader polite status region */}
      <div className="wcs-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonForecastNotice={scenarioPack.nonForecastNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar: Scenario, Mode, Consent & Reset */}
      <section className="wcs-card wcs-controls-bar" aria-label="Simulation configuration and save controls">
        <div className="wcs-controls-row">
          <div className="wcs-control-group">
            <label htmlFor="wcs-scenario-select" className="wcs-label">
              {t('waterCommons.scenarioLabel', 'Synthetic Watershed Scenario')}
            </label>
            <select
              id="wcs-scenario-select"
              className="wcs-select"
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

          <div className="wcs-control-group">
            <span className="wcs-label">
              {t('waterCommons.modeLabel', 'Play Style (Always Untimed • No Leaderboard)')}
            </span>
            <div className="wcs-mode-toggle" role="group" aria-label="Simulator mode selection">
              <button
                type="button"
                className={`wcs-btn ${
                  isPracticeMode ? 'wcs-btn--primary' : 'wcs-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('waterCommons.practiceModeBtn', 'Guided Practice (Untimed)')}
              </button>
              <button
                type="button"
                className={`wcs-btn ${
                  !isPracticeMode ? 'wcs-btn--primary' : 'wcs-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.CHALLENGE_REFLECTION)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('waterCommons.reflectionModeBtn', 'Reflection Mode (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="wcs-consent-row">
          <label className="wcs-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'waterCommons.consentLabel',
                'Save my simulation progress locally with explicit consent'
              )}{' '}
              <span className="wcs-muted-text">
                ({actor?.id
                  ? t('waterCommons.scopeSignedIn', 'Scoped to signed-in citizen profile')
                  : t('waterCommons.scopeGuest', 'Guest browser storage — no account required')}
                , {storageScope})
              </span>
            </span>
          </label>

          <div className="wcs-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="wcs-btn wcs-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />
                {t('waterCommons.resumeSavedBtn', 'Resume Saved Watershed')}
              </button>
            )}
            {screenPhase === 'playing' && (
              <button
                type="button"
                className="wcs-btn wcs-btn--ghost"
                onClick={handleRestartStage}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('waterCommons.restartStageBtn', 'Restart Stage')}
              </button>
            )}
            <button
              type="button"
              className="wcs-btn wcs-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('waterCommons.restartAllBtn', 'Reset Simulator')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="wcs-btn wcs-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />
                {t('waterCommons.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="wcs-muted-text wcs-inline-note" role="status">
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
          {/* Live 5-Dimension Watershed Balance & Illustrative Water Allocation */}
          <section
            className="wcs-card wcs-dashboard"
            aria-labelledby="wcs-dashboard-heading"
          >
            <div className="wcs-dashboard-header">
              <div>
                <h2 id="wcs-dashboard-heading" className="wcs-section-title">
                  {t(
                    'waterCommons.dashboardTitle',
                    'Watershed Commons & 5-Dimension System Balance'
                  )}
                </h2>
                <p className="wcs-muted-text">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)} •{' '}
                  {activeScenario.jurisdiction} • Effective: {activeScenario.effectiveDate}
                </p>
              </div>
              <div className="wcs-score-chip" aria-label="Educational score summary">
                <Droplets size={16} aria-hidden="true" />
                <span>
                  Commons Index: <strong>{balanceSnapshot.balanceIndex}/100</strong> • Practice Points:{' '}
                  <strong>{session.score}</strong>
                  {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''}
                </span>
              </div>
            </div>

            <div className="wcs-metrics-grid">
              {PLANNING_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || Droplets;
                const value = session.metrics?.[dim] ?? 0;
                const delta = session.lastDecision?.metricDeltas?.[dim];
                return (
                  <div key={dim} className="wcs-metric-tile">
                    <div className="wcs-metric-tile__top">
                      <span className="wcs-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="wcs-metric-val">
                        {value}
                        <span className="wcs-metric-unit">/100</span>
                        {typeof delta === 'number' && delta !== 0 && (
                          <span
                            className={`wcs-delta ${
                              delta > 0 ? 'wcs-delta--pos' : 'wcs-delta--neg'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="wcs-progress-track"
                      role="progressbar"
                      aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="wcs-progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Illustrative Stacked Water Balance Bar */}
            <div className="wcs-mix-block">
              <div className="wcs-mix-header">
                <span className="wcs-label">
                  {t(
                    'waterCommons.illustrativeBalanceLabel',
                    'Illustrative Synthetic Water Balance (Derived from Assumptions — Not a Hydrological Forecast)'
                  )}
                </span>
                <span className="wcs-pill wcs-pill--neutral">
                  {balanceSnapshot.alertBand} • {t('waterCommons.untimedPill', 'Untimed • Non-Competitive')}
                </span>
              </div>
              <div
                className="wcs-mix-bar"
                role="img"
                aria-label={`Illustrative synthetic water balance: Equitable Household Supply ${balanceSnapshot.equitableHouseholdPct}%, Ecological Reserve ${balanceSnapshot.ecologicalReservePct}%, Pipe Leakage Loss ${balanceSnapshot.distributionLossPct}%, Shared Aquifer Buffer ${balanceSnapshot.sharedBufferPct}%`}
              >
                <div
                  className="wcs-mix-seg wcs-mix-seg--household"
                  style={{ width: `${balanceSnapshot.equitableHouseholdPct}%` }}
                />
                <div
                  className="wcs-mix-seg wcs-mix-seg--ecological"
                  style={{ width: `${balanceSnapshot.ecologicalReservePct}%` }}
                />
                <div
                  className="wcs-mix-seg wcs-mix-seg--buffer"
                  style={{ width: `${balanceSnapshot.sharedBufferPct}%` }}
                />
                <div
                  className="wcs-mix-seg wcs-mix-seg--loss"
                  style={{ width: `${balanceSnapshot.distributionLossPct}%` }}
                />
              </div>
              <div className="wcs-mix-legend">
                <span>
                  <i className="wcs-dot wcs-dot--household" aria-hidden="true" />
                  Equitable Home Supply: {balanceSnapshot.equitableHouseholdPct}%
                </span>
                <span>
                  <i className="wcs-dot wcs-dot--ecological" aria-hidden="true" />
                  Aquifer &amp; Ecological Reserve: {balanceSnapshot.ecologicalReservePct}%
                </span>
                <span>
                  <i className="wcs-dot wcs-dot--buffer" aria-hidden="true" />
                  Shared Drought Buffer: {balanceSnapshot.sharedBufferPct}%
                </span>
                <span>
                  <i className="wcs-dot wcs-dot--loss" aria-hidden="true" />
                  Pipe Leakage Loss: {balanceSnapshot.distributionLossPct}%
                </span>
              </div>
            </div>
          </section>

          {/* Interactive Fictional Watershed Schematic */}
          <WaterCommonsMap
            zones={scenarioPack.watershedZones}
            metrics={session.metrics}
            activeStageId={screenPhase === 'playing' ? currentLevel?.id : null}
            selectedZoneId={selectedZoneId}
            onSelectZone={setSelectedZoneId}
            isPlainLanguage={isPlainLanguage}
            t={t}
          />

          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="wcs-card wcs-entry-card" aria-labelledby="wcs-entry-heading">
              <div className="wcs-entry-head">
                <span className="wcs-pill wcs-pill--accent">
                  {t('waterCommons.entryBadge', '4-Stage Watershed Briefing')}
                </span>
                <h2 id="wcs-entry-heading" className="wcs-hero-subtitle">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)}
                </h2>
                <p>{resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}</p>
              </div>

              {activeScenario.basinProfile && (
                <dl className="wcs-basin-profile">
                  <div>
                    <dt>{t('waterCommons.caseCodeLabel', 'Synthetic Case ID')}</dt>
                    <dd>{activeScenario.basinProfile.caseCode}</dd>
                  </div>
                  <div>
                    <dt>{t('waterCommons.householdsLabel', 'Basin Population')}</dt>
                    <dd>{activeScenario.basinProfile.populationServed}</dd>
                  </div>
                  <div>
                    <dt>{t('waterCommons.baselineLossLabel', 'Baseline Stress')}</dt>
                    <dd>{activeScenario.basinProfile.baselineLoss}</dd>
                  </div>
                  <div>
                    <dt>{t('waterCommons.tensionLabel', 'Core Commons Trade-off')}</dt>
                    <dd>{activeScenario.basinProfile.keyTension}</dd>
                  </div>
                </dl>
              )}

              <div className="wcs-entry-actions">
                <button
                  type="button"
                  className="wcs-btn wcs-btn--primary wcs-btn--lg"
                  onClick={handleStartFresh}
                >
                  <Play size={17} aria-hidden="true" />
                  {t('waterCommons.startSimulationBtn', 'Start Water Commons Simulation')}
                </button>
                {savedSnapshot && (
                  <button
                    type="button"
                    className="wcs-btn wcs-btn--secondary wcs-btn--lg"
                    onClick={handleResumeSaved}
                  >
                    <Save size={17} aria-hidden="true" />
                    {t('waterCommons.resumeSavedBtn', 'Resume Saved Watershed')}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* MULTI-STAGE GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <section className="wcs-card wcs-stage-card" aria-labelledby="wcs-stage-heading">
              <nav className="wcs-stepper" aria-label="Simulation stages">
                <ol className="wcs-stepper-list">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`wcs-step ${isCurrent ? 'is-current' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="wcs-step-num" aria-hidden="true">
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <span className="wcs-step-title">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="wcs-stage-header">
                <div className="wcs-stage-meta">
                  <span className="wcs-pill wcs-pill--accent">
                    <Layers size={14} aria-hidden="true" />
                    Stage {stageIndex + 1} of {orderedLevels.length}
                  </span>
                  <span className="wcs-pill wcs-pill--neutral">
                    {isPracticeMode
                      ? t('waterCommons.practiceModePill', 'Guided Practice Mode (Untimed)')
                      : t('waterCommons.reflectionModePill', 'Reflection Mode (Untimed)')}
                  </span>
                </div>
                <h2 id="wcs-stage-heading" className="wcs-stage-title">
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="wcs-stage-objective">
                  <strong>{t('waterCommons.objectiveLabel', 'Stage Objective:')}</strong>{' '}
                  {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                </p>
              </div>

              {!currentNode.isTerminal ? (
                <div className="wcs-decision-area">
                  <h3 className="wcs-prompt-heading">
                    {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                  </h3>

                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="wcs-hints-box">
                      {currentNode.hints.map((hint, hIdx) => {
                        const isRevealed =
                          isPracticeMode || session.revealedHintIds.includes(hint.id);
                        return (
                          <div key={hint.id} className="wcs-hint-item">
                            {!isRevealed ? (
                              <button
                                type="button"
                                className="wcs-btn wcs-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('waterCommons.revealHintBtn', 'Show Practice Hint')} #{hIdx + 1}{' '}
                                (No Penalty)
                              </button>
                            ) : (
                              <div className="wcs-hint-content">
                                <HelpCircle size={16} aria-hidden="true" />
                                <div>
                                  <strong>
                                    {t('waterCommons.hintLabel', 'Practice Hint (Zero Penalty):')}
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

                  <div
                    className="wcs-options-list"
                    role="group"
                    aria-label="Watershed governance and supply choices"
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
                          className={`wcs-option-btn ${isChosen ? 'is-chosen' : ''}`}
                          onKeyDown={(e) =>
                            handleOptionKeyDown(e, idx, currentNode.options.length)
                          }
                          onClick={() => handleSelectOption(opt.id)}
                        >
                          <span className="wcs-option-index" aria-hidden="true">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="wcs-option-content">
                            <span className="wcs-option-label">
                              {resolveTextVariant(opt.label, isPlainLanguage, t)}
                            </span>
                            {isPracticeMode && (
                              <span className="wcs-option-preview">
                                Practice trade-off preview: Recharge{' '}
                                {opt.metricDeltas.watershedRecharge >= 0 ? '+' : ''}
                                {opt.metricDeltas.watershedRecharge}, Leakage{' '}
                                {opt.metricDeltas.leakageControl >= 0 ? '+' : ''}
                                {opt.metricDeltas.leakageControl}, Quality{' '}
                                {opt.metricDeltas.waterQuality >= 0 ? '+' : ''}
                                {opt.metricDeltas.waterQuality}, Supply{' '}
                                {opt.metricDeltas.householdSupply >= 0 ? '+' : ''}
                                {opt.metricDeltas.householdSupply}, Equity{' '}
                                {opt.metricDeltas.accessEquity >= 0 ? '+' : ''}
                                {opt.metricDeltas.accessEquity}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="wcs-stage-complete-box" role="status" aria-live="polite">
                  <CheckCircle2 size={24} aria-hidden="true" />
                  <div>
                    <h3>{t('waterCommons.stageCompleteTitle', 'Stage Outcome Reached')}</h3>
                    <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                  </div>
                </div>
              )}

              {session.lastDecision && (
                <section
                  className="wcs-feedback-panel"
                  aria-label="Decision feedback and supporting evidence"
                  aria-live="polite"
                >
                  <div className="wcs-feedback-top">
                    <span
                      className={`wcs-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'wcs-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                        'Feedback'}
                    </span>
                    <span className="wcs-feedback-points">
                      +{session.lastDecision.pointsEarned} /{' '}
                      {session.lastDecision.maxNodePoints} practice points
                    </span>
                  </div>

                  <div className="wcs-feedback-block">
                    <h4>{t('waterCommons.whyHappenedHeading', 'Why This Outcome Occurred')}</h4>
                    <p>
                      {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                    </p>
                  </div>

                  <div className="wcs-feedback-preferred">
                    <div className="wcs-feedback-preferred__head">
                      <ShieldCheck size={17} aria-hidden="true" />
                      <h4>
                        {session.lastDecision.chosenWasPreferred
                          ? t(
                              'waterCommons.preferredMatchedHeading',
                              'Evidence Supporting Your Preferred Choice'
                            )
                          : t(
                              'waterCommons.preferredCompareHeading',
                              'Preferred Balanced Strategy & Supporting Evidence'
                            )}
                      </h4>
                    </div>
                    {!session.lastDecision.chosenWasPreferred &&
                      session.lastDecision.preferredOptionLabel && (
                        <p className="wcs-preferred-label">
                          <strong>
                            {t('waterCommons.preferredOptionLabel', 'Recommended Balanced Option:')}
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
                      <div className="wcs-evidence-grid">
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
                    <div className="wcs-next-actions">
                      <button
                        type="button"
                        className="wcs-btn wcs-btn--primary wcs-btn--lg"
                        onClick={handleNextStep}
                      >
                        {stageIndex >= orderedLevels.length - 1
                          ? t('waterCommons.viewDebriefBtn', 'View Final Debrief')
                          : t('waterCommons.nextStageBtn', 'Continue to Next Stage')}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              )}

              {currentNode.isTerminal && !session.lastDecision && (
                <div className="wcs-next-actions">
                  <button
                    type="button"
                    className="wcs-btn wcs-btn--primary wcs-btn--lg"
                    onClick={handleNextStep}
                  >
                    {stageIndex >= orderedLevels.length - 1 || allStagesComplete
                      ? t('waterCommons.viewDebriefBtn', 'View Final Debrief')
                      : t('waterCommons.nextStageBtn', 'Continue to Next Stage')}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="wcs-card wcs-debrief-card" aria-labelledby="wcs-debrief-heading">
              <div className="wcs-debrief-header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <span className="wcs-pill wcs-pill--success">
                    {t('waterCommons.debriefBadge', 'Educational Debrief Complete')}
                  </span>
                  <h2 id="wcs-debrief-heading" className="wcs-stage-title">
                    {t(
                      'waterCommons.debriefTitle',
                      'Local Water Commons Reflection & Equity Summary'
                    )}
                  </h2>
                </div>
              </div>

              <div className="wcs-debrief-stats">
                <div className="wcs-stat-box">
                  <span className="wcs-stat-label">
                    {t('waterCommons.debriefBalanceScore', '5-Dimension Commons Index')}
                  </span>
                  <strong className="wcs-stat-value">
                    {debriefSummary.balanceSnapshot.balanceIndex} / 100
                  </strong>
                </div>
                <div className="wcs-stat-box">
                  <span className="wcs-stat-label">
                    {t('waterCommons.debriefPoints', 'Practice Decision Score')}
                  </span>
                  <strong className="wcs-stat-value">
                    {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                    {debriefSummary.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="wcs-stat-box">
                  <span className="wcs-stat-label">
                    {t('waterCommons.debriefStrongest', 'Strongest Dimension')}
                  </span>
                  <strong className="wcs-stat-value">
                    {debriefSummary.strongestDimension.label} (
                    {debriefSummary.strongestDimension.value}/100)
                  </strong>
                </div>
                <div className="wcs-stat-box">
                  <span className="wcs-stat-label">
                    {t('waterCommons.debriefWeakest', 'Area to Strengthen')}
                  </span>
                  <strong className="wcs-stat-value">
                    {debriefSummary.weakestDimension.label} (
                    {debriefSummary.weakestDimension.value}/100)
                  </strong>
                </div>
              </div>

              <p className="wcs-debrief-disclaimer">{debriefSummary.disclaimer}</p>

              <div className="wcs-debrief-actions">
                <button
                  type="button"
                  className="wcs-btn wcs-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('waterCommons.replayScenarioBtn', 'Replay This Watershed Scenario')}
                </button>
                <button
                  type="button"
                  className="wcs-btn wcs-btn--secondary"
                  onClick={handleRestartAll}
                >
                  {t('waterCommons.backToEntryBtn', 'Back to Watershed Briefing')}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* Community Reporting Pathways */}
      <ReportingPathwaysPanel
        pathways={scenarioPack.reportingPathways}
        sourcesMap={scenarioPack.sources}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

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
