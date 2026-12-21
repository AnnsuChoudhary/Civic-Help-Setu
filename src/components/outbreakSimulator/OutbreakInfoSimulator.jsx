import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  COMMUNICATION_DIMENSIONS,
  DIMENSION_META,
  OUTBREAK_SIM_SCHEMA_VERSION,
  SIMULATOR_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/outbreakSimulatorSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeCommunicationSnapshot,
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
} from '../../services/outbreakSimulatorEngine';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/outbreakSimulatorStorage';
import {
  AssumptionsPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SignalFeedCard,
  SimulatorEmptyState,
  SimulatorErrorState,
  SimulatorLoadingState,
  SourceReferenceCard,
  SyntheticAndNonClinicalBanner,
  UnavailableScenarioState,
} from './OutbreakSimulatorBadges';

const DIMENSION_ICONS = {
  sourceVerification: ShieldCheck,
  uncertaintyClarity: Compass,
  rumourContainment: AlertCircle,
  publicTrust: Activity,
  nonClinicalSafety: Stethoscope,
};

const OUTCOME_BADGE_MAP = {
  verified_signal_action: {
    label: 'Verified Signal Action',
    className: 'ohs-pill--success',
  },
  caution_partial_verify: {
    label: 'Partial Verification Caution',
    className: 'ohs-pill--warning',
  },
  rumour_amplification: {
    label: 'Rumour / Safety Risk',
    className: 'ohs-pill--danger',
  },
};

export default function OutbreakInfoSimulator({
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
  const [consentByScope, setConsentByScope] = useState({});
  const consentGranted =
    consentByScope[storageScope] !== undefined
      ? consentByScope[storageScope]
      : readStorageConsent({ actor });

  const initialLoaded = useMemo(() => {
    if (!scenarioPack) return { status: 'empty', session: null };
    return loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || OUTBREAK_SIM_SCHEMA_VERSION,
      { actor }
    );
  }, [actor, scenarioPack]);

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    initialLoaded.status === 'loaded' ? initialLoaded.session : null
  );

  const loadNotice =
    initialLoaded.status === 'schema_mismatch' ||
    initialLoaded.status === 'data_version_mismatch'
      ? t(
          'outbreakSim.versionMismatchNotice',
          'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
        )
      : null;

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

  const stageHeadingRef = useRef(null);

  const persistIfConsented = (nextSession, hasConsent = consentGranted) => {
    if (!hasConsent || !packValidation.valid || !nextSession) return;
    const res = saveProgressWithConsent(nextSession, { actor });
    if (res.ok) {
      setSavedSnapshot(nextSession);
    }
  };

  if (loading) {
    return (
      <div
        className={`ohs-shell ${reducedMotion ? 'ohs-reduced-motion' : ''}`}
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
        className={`ohs-shell ${reducedMotion ? 'ohs-reduced-motion' : ''}`}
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
          className={`ohs-shell ${reducedMotion ? 'ohs-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <SimulatorEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`ohs-shell ${reducedMotion ? 'ohs-reduced-motion' : ''}`}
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
  const snapshot = computeCommunicationSnapshot(session.metrics);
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
      setConsentByScope((prev) => ({ ...prev, [storageScope]: true }));
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'outbreakSim.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllSimulatorData({ actor });
      setConsentByScope((prev) => ({ ...prev, [storageScope]: false }));
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'outbreakSim.consentRevokedMsg',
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
      t('outbreakSim.scenarioSwitchedMsg', 'Switched active fictional outbreak drill.')
    );
  };

  const handleModeChange = (nextMode) => {
    const nextSession = switchMode({ session, mode: nextMode });
    setSession(nextSession);
    if (screenPhase !== 'entry' || nextSession.history.length > 0) {
      persistIfConsented(nextSession);
    }
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t('outbreakSim.practiceModeMsg', 'Guided Practice Mode enabled (untimed, zero pressure).')
        : t('outbreakSim.reviewModeMsg', 'Self-Paced Scenario Review enabled (untimed, no leaderboard).')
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
    persistIfConsented(fresh);
    setStatusMessage(
      t('outbreakSim.startedMsg', 'Started Stage 1 of the Public Health Outbreak Information Simulator.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('outbreakSim.resumedMsg', 'Resumed your saved outbreak simulator session.')
    );
  };

  const handleSelectOption = (optionId) => {
    const nextSession = applyDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(nextSession);
    persistIfConsented(nextSession);
    setStatusMessage(
      t(
        'outbreakSim.decisionRecordedMsg',
        'Decision recorded. Review the verification reasoning and source evidence below.'
      )
    );
  };

  const handleRevealHint = () => {
    if (!currentNode) return;
    const nextSession = revealHint({
      pack: scenarioPack,
      session,
      nodeId: currentNode.id,
    });
    setSession(nextSession);
    persistIfConsented(nextSession);
    setStatusMessage(
      t('outbreakSim.hintRevealedMsg', 'Verification hint revealed with zero score penalty.')
    );
  };

  const handleAdvanceStage = () => {
    const ordered = getOrderedLevels(scenarioPack);
    const isLastStage = stageIndex >= ordered.length - 1;
    const next = advanceToNextStage({ pack: scenarioPack, session });
    setSession(next);
    persistIfConsented(next);
    if (isLastStage) {
      setScreenPhase('debrief');
      setStatusMessage(
        t('outbreakSim.completedMsg', 'All stages completed. Viewing educational debrief.')
      );
    } else {
      setStatusMessage(
        t('outbreakSim.nextStageMsg', 'Advanced to the next outbreak communication stage.')
      );
      if (stageHeadingRef.current && typeof stageHeadingRef.current.focus === 'function') {
        stageHeadingRef.current.focus();
      }
    }
  };

  const handleRestartStage = () => {
    const nextSession = restartCurrentStage({ pack: scenarioPack, session });
    setSession(nextSession);
    persistIfConsented(nextSession);
    setStatusMessage(
      t('outbreakSim.stageRestartedMsg', 'Current stage restarted.')
    );
  };

  const handleManualSave = () => {
    if (!consentGranted) {
      grantStorageConsent({ actor });
      setConsentByScope((prev) => ({ ...prev, [storageScope]: true }));
    }
    const res = saveProgressWithConsent(session, { actor });
    if (res.ok) {
      setSavedSnapshot(session);
      setStatusMessage(t('outbreakSim.manualSaveOk', 'Progress saved locally.'));
    }
  };

  const handleResetSaved = () => {
    resetProgressOnly({ actor });
    setSavedSnapshot(null);
    const fresh = createSimulationSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStatusMessage(
      t('outbreakSim.progressClearedMsg', 'Saved progress cleared and simulator reset.')
    );
  };

  const handleDeleteAllData = () => {
    deleteAllSimulatorData({ actor });
    setConsentByScope((prev) => ({ ...prev, [storageScope]: false }));
    setSavedSnapshot(null);
    const fresh = createSimulationSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStatusMessage(
      t('outbreakSim.allDataDeletedMsg', 'All saved simulator data and consent deleted.')
    );
  };

  const revealedIds = currentNode
    ? session.revealedHintsByNode?.[currentNode.id] || []
    : [];
  const revealedHints = currentNode
    ? (currentNode.hints || []).filter((h) => revealedIds.includes(h.id))
    : [];
  const hasMoreHints = currentNode
    ? revealedHints.length < (currentNode.hints || []).length
    : false;

  const totalProgressPct =
    screenPhase === 'debrief' || allStagesComplete
      ? 100
      : Math.round(
          ((session.completedLevelIds.length + (session.awaitingStageAdvance ? 0 : 0.25)) /
            Math.max(1, orderedLevels.length)) *
            100
        );

  return (
    <div
      className={`ohs-shell ${reducedMotion ? 'ohs-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <div className="ohs-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {loadNotice && (
        <div className="ohs-notice ohs-notice--offline" role="status">
          <InfoIconFallback />
          <span>{loadNotice}</span>
        </div>
      )}

      <SyntheticAndNonClinicalBanner
        nonClinicalNotice={scenarioPack.nonClinicalNotice}
        nonInferenceNotice={scenarioPack.nonInferenceNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar */}
      <section className="ohs-card ohs-controls-bar" aria-label="Simulator configuration">
        <div className="ohs-controls-row">
          <div className="ohs-control-group">
            <label htmlFor="ohs-scenario-select" className="ohs-label">
              {t('outbreakSim.scenarioLabel', 'Fictional Outbreak Drill')}
            </label>
            <select
              id="ohs-scenario-select"
              className="ohs-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {scenariosList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {resolveTextVariant(sc.title, isPlainLanguage, t)}
                </option>
              ))}
            </select>
          </div>

          <div className="ohs-control-group">
            <span className="ohs-label">
              {t('outbreakSim.modeLabel', 'Learning Mode (Always Untimed)')}
            </span>
            <div className="ohs-mode-toggle" role="group" aria-label="Learning mode">
              <button
                type="button"
                className={`ohs-btn ${
                  isPracticeMode ? 'ohs-btn--primary' : 'ohs-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                {t('outbreakSim.modePractice', 'Practice Mode (Untimed)')}
              </button>
              <button
                type="button"
                className={`ohs-btn ${
                  !isPracticeMode ? 'ohs-btn--primary' : 'ohs-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.SELF_PACED_REVIEW)}
              >
                {t('outbreakSim.modeSelfPaced', 'Self-Paced Review')}
              </button>
            </div>
          </div>
        </div>

        <div className="ohs-consent-row">
          <label className="ohs-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'outbreakSim.consentLabel',
                'Allow local progress saving (consent required • profile:'
              )}{' '}
              <span className="ohs-code-tag">{storageScope}</span>)
            </span>
          </label>

          <div className="ohs-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="ohs-btn ohs-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Play size={15} aria-hidden="true" />
                {t('outbreakSim.resumeSavedBtn', 'Resume Saved Session')}
              </button>
            )}
            <button
              type="button"
              className="ohs-btn ohs-btn--ghost"
              onClick={handleResetSaved}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('outbreakSim.resetBtn', 'Reset Progress')}
            </button>
            <button
              type="button"
              className="ohs-btn ohs-btn--ghost"
              onClick={handleDeleteAllData}
            >
              <Trash2 size={15} aria-hidden="true" />
              {t('outbreakSim.deleteAllBtn', 'Delete Saved Data')}
            </button>
          </div>
        </div>
      </section>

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
          {/* Entry Briefing */}
          {screenPhase === 'entry' && (
            <section className="ohs-card ohs-entry-card" aria-labelledby="ohs-entry-heading">
              <div className="ohs-entry-header">
                <span className="ohs-pill ohs-pill--accent">
                  <Sparkles size={14} aria-hidden="true" />
                  {t('outbreakSim.entryBadge', '4-Stage Verification Drill • Untimed')}
                </span>
                <h2 id="ohs-entry-heading" className="ohs-section-title">
                  {resolveTextVariant(activeScenario.title, isPlainLanguage, t)}
                </h2>
                <p className="ohs-muted-text">
                  {resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}
                </p>
              </div>

              <div className="ohs-district-profile">
                <div>
                  <span className="ohs-meta-label">
                    {t('outbreakSim.jurisdictionLabel', 'Fictional Jurisdiction')}
                  </span>
                  <strong>{activeScenario.jurisdiction}</strong>
                </div>
                <div>
                  <span className="ohs-meta-label">
                    {t('outbreakSim.effectiveDateLabel', 'Scenario Effective Date')}
                  </span>
                  <strong>{activeScenario.effectiveDate}</strong>
                </div>
                <div>
                  <span className="ohs-meta-label">
                    {t('outbreakSim.reportingUnitsLabel', 'Reporting Units')}
                  </span>
                  <strong>{activeScenario.districtProfile?.reportingUnits}</strong>
                </div>
              </div>

              <div className="ohs-stage-preview">
                <h3 className="ohs-subheading">
                  <Layers size={16} aria-hidden="true" />
                  {t('outbreakSim.roadmapTitle', '4-Stage Communication Roadmap')}
                </h3>
                <ol className="ohs-stepper-list">
                  {orderedLevels.map((lvl) => (
                    <li key={lvl.id} className="ohs-stepper-item">
                      <span className="ohs-stepper-num">{lvl.order}</span>
                      <div>
                        <strong>{resolveTextVariant(lvl.title, isPlainLanguage, t)}</strong>
                        <p className="ohs-muted-text">
                          {resolveTextVariant(lvl.objective, isPlainLanguage, t)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="ohs-entry-actions">
                <button
                  type="button"
                  className="ohs-btn ohs-btn--primary ohs-btn--lg"
                  onClick={handleStartFresh}
                >
                  <Play size={18} aria-hidden="true" />
                  {t('outbreakSim.startBtn', 'Start Verification Simulator')}
                </button>
              </div>
            </section>
          )}

          {/* Active Gameplay */}
          {screenPhase === 'playing' && (
            <>
              <section
                className="ohs-card ohs-progress-card"
                aria-label="Stage progress and objectives"
              >
                <div className="ohs-progress-top">
                  <div>
                    <span className="ohs-pill ohs-pill--accent">
                      {t('outbreakSim.stageLabel', 'Stage')} {stageIndex + 1}{' '}
                      {t('outbreakSim.ofLabel', 'of')} {orderedLevels.length}
                    </span>
                    <h2
                      ref={stageHeadingRef}
                      tabIndex={-1}
                      className="ohs-section-title ohs-stage-heading"
                    >
                      {resolveTextVariant(currentLevel?.title, isPlainLanguage, t)}
                    </h2>
                    <p className="ohs-muted-text">
                      {resolveTextVariant(currentLevel?.objective, isPlainLanguage, t)}
                    </p>
                  </div>

                  <div className="ohs-action-cluster">
                    <button
                      type="button"
                      className="ohs-btn ohs-btn--ghost"
                      onClick={handleRestartStage}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                      {t('outbreakSim.restartStageBtn', 'Restart Stage')}
                    </button>
                    <button
                      type="button"
                      className="ohs-btn ohs-btn--ghost"
                      onClick={handleManualSave}
                    >
                      <Save size={15} aria-hidden="true" />
                      {t('outbreakSim.saveProgressBtn', 'Save Progress')}
                    </button>
                    <button
                      type="button"
                      className="ohs-btn ohs-btn--ghost"
                      onClick={() => setScreenPhase('entry')}
                    >
                      {t('outbreakSim.backBriefingBtn', 'Briefing')}
                    </button>
                  </div>
                </div>

                <div
                  className="ohs-progressbar"
                  role="progressbar"
                  aria-label="Outbreak simulator stage progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={totalProgressPct}
                >
                  <div
                    className="ohs-progressbar__fill"
                    style={{ width: `${totalProgressPct}%` }}
                  />
                </div>
              </section>

              {/* 5-Dimension Dashboard */}
              <section
                className="ohs-card ohs-dashboard-card"
                aria-labelledby="ohs-dashboard-heading"
              >
                <div className="ohs-dashboard-header">
                  <h3 id="ohs-dashboard-heading" className="ohs-subheading">
                    {t(
                      'outbreakSim.dashboardTitle',
                      'Communication & Verification Readiness (Educational Only)'
                    )}
                  </h3>
                  <span className="ohs-pill ohs-pill--neutral">
                    {t('outbreakSim.readinessIndexLabel', 'Readiness Index')}:{' '}
                    {snapshot.readinessIndex}/100 •{' '}
                    {t('outbreakSim.pointsLabel', 'Points')}: {session.totalPoints}
                  </span>
                </div>

                <div className="ohs-metrics-grid">
                  {COMMUNICATION_DIMENSIONS.map((dim) => {
                    const meta = DIMENSION_META[dim];
                    const Icon = DIMENSION_ICONS[dim] || Activity;
                    const value = session.metrics?.[dim] ?? 0;
                    return (
                      <div key={dim} className="ohs-metric-tile">
                        <div className="ohs-metric-tile__top">
                          <span className="ohs-metric-tile__label">
                            <Icon size={15} aria-hidden="true" />
                            {isPlainLanguage ? meta.plainLabel : meta.label}
                          </span>
                          <strong className="ohs-metric-tile__val">{value}/100</strong>
                        </div>
                        <div className="ohs-meter" aria-hidden="true">
                          <div
                            className="ohs-meter__fill"
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Decision Card */}
              {currentNode && !session.awaitingStageAdvance && (
                <section
                  className="ohs-card ohs-decision-card"
                  aria-labelledby="ohs-node-heading"
                >
                  <div className="ohs-decision-header">
                    <h3 id="ohs-node-heading" className="ohs-section-title">
                      {resolveTextVariant(currentNode.title, isPlainLanguage, t)}
                    </h3>
                    <p className="ohs-decision-prompt">
                      {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                    </p>
                  </div>

                  {/* Anonymised Signal vs Rumour Feed */}
                  <div className="ohs-feed-section" aria-label="Incoming anonymised reports and messages">
                    <h4 className="ohs-subheading">
                      {t(
                        'outbreakSim.feedTitle',
                        'Incoming Anonymised Dossier (Separate Signal from Rumour)'
                      )}
                    </h4>
                    <div className="ohs-feed-grid">
                      {(currentNode.feedItems || []).map((item) => (
                        <SignalFeedCard
                          key={item.id}
                          item={item}
                          source={scenarioPack.sources?.[item.sourceId]}
                          isPlainLanguage={isPlainLanguage}
                          referenceDate={effectiveRefDate}
                          t={t}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Zero-Penalty Hints */}
                  {(currentNode.hints || []).length > 0 && (
                    <div className="ohs-hint-box">
                      <div className="ohs-hint-header">
                        <button
                          type="button"
                          className="ohs-btn ohs-btn--ghost"
                          onClick={handleRevealHint}
                          disabled={!hasMoreHints}
                        >
                          <HelpCircle size={15} aria-hidden="true" />
                          {hasMoreHints
                            ? t(
                                'outbreakSim.revealHintBtn',
                                'Show Verification Hint (Zero Penalty)'
                              )
                            : t('outbreakSim.allHintsShownBtn', 'All Hints Shown')}
                        </button>
                      </div>
                      {revealedHints.length > 0 && (
                        <ul className="ohs-hint-list">
                          {revealedHints.map((hint) => (
                            <li key={hint.id}>
                              {resolveTextVariant(hint.text, isPlainLanguage, t)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Options */}
                  <div className="ohs-options-list" role="group" aria-label="Response options">
                    {(currentNode.options || []).map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="ohs-option-btn"
                        onClick={() => handleSelectOption(opt.id)}
                      >
                        <span className="ohs-option-index">{idx + 1}</span>
                        <span className="ohs-option-text">
                          {resolveTextVariant(opt.label, isPlainLanguage, t)}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Immediate Decision Feedback & Preferred Evidence */}
              {session.lastFeedback && (
                <section
                  className="ohs-card ohs-feedback-card"
                  aria-labelledby="ohs-feedback-heading"
                >
                  <div className="ohs-feedback-top">
                    <span
                      className={`ohs-pill ${
                        OUTCOME_BADGE_MAP[session.lastFeedback.outcomeKind]?.className ||
                        'ohs-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastFeedback.outcomeKind]?.label ||
                        'Decision Feedback'}
                    </span>
                    <span className="ohs-code-tag">
                      +{session.lastFeedback.pointsEarned} pts
                    </span>
                  </div>

                  <h3 id="ohs-feedback-heading" className="ohs-section-title">
                    {session.lastFeedback.isPreferred
                      ? t(
                          'outbreakSim.preferredSelectedTitle',
                          'Preferred Verification Response Selected'
                        )
                      : t(
                          'outbreakSim.alternativeSelectedTitle',
                          'Decision Reasoning & Preferred Strategy Comparison'
                        )}
                  </h3>

                  <p className="ohs-feedback-reasoning">
                    {resolveTextVariant(session.lastFeedback.reasoning, isPlainLanguage, t)}
                  </p>

                  <div className="ohs-preferred-evidence">
                    <h4>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {t(
                        'outbreakSim.preferredEvidenceHeading',
                        'Evidence Supporting the Preferred Answer'
                      )}
                    </h4>
                    <p>
                      {resolveTextVariant(
                        session.lastFeedback.preferredEvidenceSummary,
                        isPlainLanguage,
                        t
                      )}
                    </p>
                  </div>

                  <div className="ohs-delta-row">
                    {COMMUNICATION_DIMENSIONS.map((dim) => {
                      const delta = session.lastFeedback.metricDeltas?.[dim] || 0;
                      const label = isPlainLanguage
                        ? DIMENSION_META[dim].plainLabel
                        : DIMENSION_META[dim].label;
                      return (
                        <span
                          key={dim}
                          className={`ohs-pill ${
                            delta > 0
                              ? 'ohs-pill--success'
                              : delta < 0
                              ? 'ohs-pill--danger'
                              : 'ohs-pill--neutral'
                          }`}
                        >
                          {label}: {delta > 0 ? `+${delta}` : delta}
                        </span>
                      );
                    })}
                  </div>

                  {(session.lastFeedback.evidenceSources || []).length > 0 && (
                    <div className="ohs-feedback-sources">
                      <h4 className="ohs-subheading">
                        {t('outbreakSim.citedSourcesHeading', 'Traceable Sources Cited')}
                      </h4>
                      <div className="ohs-source-list">
                        {session.lastFeedback.evidenceSources.map((entry) => (
                          <SourceReferenceCard
                            key={entry.source.id}
                            source={entry.source}
                            referenceDate={effectiveRefDate}
                            isPlainLanguage={isPlainLanguage}
                            t={t}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {session.awaitingStageAdvance && (
                    <div className="ohs-next-actions">
                      <button
                        type="button"
                        className="ohs-btn ohs-btn--primary ohs-btn--lg"
                        onClick={handleAdvanceStage}
                      >
                        {stageIndex >= orderedLevels.length - 1
                          ? t('outbreakSim.finishDebriefBtn', 'Complete & View Debrief')
                          : t('outbreakSim.nextStageBtn', 'Continue to Next Stage')}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              )}
            </>
          )}

          {/* Final Educational Debrief */}
          {screenPhase === 'debrief' && (
            <section className="ohs-card ohs-debrief-card" aria-labelledby="ohs-debrief-heading">
              <div className="ohs-debrief-header">
                <span className="ohs-pill ohs-pill--success">
                  <Award size={14} aria-hidden="true" />
                  {t('outbreakSim.debriefBadge', 'Simulation Debrief • Educational & Untimed')}
                </span>
                <h2 id="ohs-debrief-heading" className="ohs-section-title">
                  {t(
                    'outbreakSim.debriefTitle',
                    'Signal Verification & Risk Communication Summary'
                  )}
                </h2>
                <p className="ohs-muted-text">{debriefSummary.nonClinicalDisclaimer}</p>
                <p className="ohs-muted-text">{debriefSummary.nonInferenceDisclaimer}</p>
              </div>

              <div className="ohs-debrief-stats">
                <div className="ohs-stat-box">
                  <span className="ohs-meta-label">
                    {t('outbreakSim.debriefPoints', 'Educational Score')}
                  </span>
                  <strong>{debriefSummary.totalPoints} pts</strong>
                </div>
                <div className="ohs-stat-box">
                  <span className="ohs-meta-label">
                    {t('outbreakSim.debriefPreferred', 'Preferred Evidence Choices')}
                  </span>
                  <strong>
                    {debriefSummary.preferredChoicesCount} / {debriefSummary.totalDecisions}
                  </strong>
                </div>
                <div className="ohs-stat-box">
                  <span className="ohs-meta-label">
                    {t('outbreakSim.debriefReadiness', 'Communication Readiness')}
                  </span>
                  <strong>{debriefSummary.communicationSnapshot.readinessIndex}/100</strong>
                </div>
                <div className="ohs-stat-box">
                  <span className="ohs-meta-label">
                    {t('outbreakSim.debriefSafety', 'Non-Clinical Safety')}
                  </span>
                  <strong>{debriefSummary.metrics.nonClinicalSafety}/100</strong>
                </div>
              </div>

              <div className="ohs-debrief-trail">
                <h3 className="ohs-subheading">
                  {t('outbreakSim.decisionTrailTitle', 'Your Decision & Evidence Trail')}
                </h3>
                <ol className="ohs-trail-list">
                  {debriefSummary.decisionsTrail.map((item, idx) => (
                    <li key={`${item.nodeId}-${idx}`} className="ohs-trail-item">
                      <div className="ohs-trail-item__top">
                        <strong>
                          {resolveTextVariant(item.nodeTitle, isPlainLanguage, t)}
                        </strong>
                        <span
                          className={`ohs-pill ${
                            item.isPreferred ? 'ohs-pill--success' : 'ohs-pill--warning'
                          }`}
                        >
                          {item.isPreferred
                            ? t('outbreakSim.preferredTag', 'Preferred Strategy')
                            : t('outbreakSim.alternativeTag', 'Alternative Path')}
                        </span>
                      </div>
                      <p className="ohs-muted-text">
                        {t('outbreakSim.chosenLabel', 'Selected')}:{' '}
                        {resolveTextVariant(item.selectedOptionLabel, isPlainLanguage, t)}
                      </p>
                      <p>{resolveTextVariant(item.preferredEvidenceSummary, isPlainLanguage, t)}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="ohs-debrief-actions">
                <button
                  type="button"
                  className="ohs-btn ohs-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('outbreakSim.replayBtn', 'Replay Fictional Drill')}
                </button>
                <button
                  type="button"
                  className="ohs-btn ohs-btn--ghost"
                  onClick={() => setScreenPhase('entry')}
                >
                  {t('outbreakSim.returnBriefingBtn', 'Return to Entry Briefing')}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      <AssumptionsPanel
        assumptions={scenarioPack.assumptions}
        isOpen={showAssumptions}
        onToggle={() => setShowAssumptions((prev) => !prev)}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      <ProvenanceAndSourcesPanel
        provenanceSummary={provenanceSummary}
        referenceDate={effectiveRefDate}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />
    </div>
  );
}

function InfoIconFallback() {
  return <AlertCircle size={18} aria-hidden="true" />;
}
