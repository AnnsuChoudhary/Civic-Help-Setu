import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Copy,
  FileSearch,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CONTRACT_MONITOR_SCHEMA_VERSION,
  DIMENSION_META,
  MONITOR_DIMENSIONS,
  SIMULATOR_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/municipalContractSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeContractParitySnapshot,
  createMonitorSession,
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
  toggleAnomalyFlag,
} from '../../services/municipalContractEngine';
import {
  deleteAllMonitorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/municipalContractStorage';
import ContractComparisonLedger from './ContractComparisonLedger';
import {
  AssumptionsPanel,
  MonitorEmptyState,
  MonitorErrorState,
  MonitorLoadingState,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './ContractMonitorBadges';

const OUTCOME_BADGE_MAP = {
  strong_evidence: { label: 'Strong Audit Signal', className: 'mcm-pill--success' },
  needs_verification: { label: 'Needs Verification', className: 'mcm-pill--warning' },
  unverified_premise: { label: 'Unverified Premise', className: 'mcm-pill--danger' },
};

export default function MunicipalContractMonitor({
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
    consentByScope[storageScope] ?? readStorageConsent({ actor });

  const initialLoadResult = useMemo(() => {
    if (!scenarioPack) return { status: 'empty', session: null };
    return loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || CONTRACT_MONITOR_SCHEMA_VERSION,
      { actor }
    );
  }, [actor, scenarioPack]);

  const [savedSnapshotOverride, setSavedSnapshotOverride] = useState(undefined);
  const savedSnapshot =
    savedSnapshotOverride !== undefined
      ? savedSnapshotOverride
      : initialLoadResult.status === 'loaded'
        ? initialLoadResult.session
        : null;

  const loadNotice = useMemo(() => {
    if (
      initialLoadResult.status === 'schema_mismatch' ||
      initialLoadResult.status === 'data_version_mismatch'
    ) {
      return t(
        'contractMonitor.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [initialLoadResult.status, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createMonitorSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [showAssumptions, setShowAssumptions] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);

  const optionButtonRefs = useRef([]);

  // Persist whenever playing/debrief and consent is granted
  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (screenPhase === 'entry' && session.history.length === 0) return;
    saveProgressWithConsent(session, { actor });
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  // Early edge states
  if (loading) {
    return (
      <div className={`mcm-shell ${reducedMotion ? 'mcm-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <MonitorLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`mcm-shell ${reducedMotion ? 'mcm-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <MonitorErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div className={`mcm-shell ${reducedMotion ? 'mcm-reduced-motion' : ''}`}>
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <MonitorEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div className={`mcm-shell ${reducedMotion ? 'mcm-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <MonitorErrorState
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
  const paritySnapshot = computeContractParitySnapshot({
    pack: scenarioPack,
    scenarioId: session.scenarioId,
    metrics: session.metrics,
    flaggedAnomalyIds: session.flaggedAnomalyIds,
  });
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const debriefSummary = getDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
    isPlainLanguage,
    t,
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
      if (res.ok) setSavedSnapshotOverride(session);
      setStatusMessage(
        t(
          'contractMonitor.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllMonitorData({ actor });
      setConsentByScope((prev) => ({ ...prev, [storageScope]: false }));
      setSavedSnapshotOverride(null);
      setStatusMessage(
        t(
          'contractMonitor.consentRevokedMsg',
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
      t('contractMonitor.scenarioSwitchedMsg', 'Switched active synthetic contract dossier.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t('contractMonitor.practiceModeMsg', 'Guided Practice Mode enabled (untimed, preview cues on).')
        : t('contractMonitor.reflectionModeMsg', 'Challenge Reflection Mode enabled (still untimed, no leaderboard).')
    );
  };

  const handleStartFresh = () => {
    const fresh = createMonitorSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    setStatusMessage(
      t('contractMonitor.startedMsg', 'Started Stage 1 of the Municipal Contract Monitor.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('contractMonitor.resumedMsg', 'Resumed your saved contract monitor session.')
    );
  };

  const handleToggleAnomaly = (signalId) => {
    setSession((prev) => toggleAnomalyFlag({ pack: scenarioPack, session: prev, signalId }));
    setStatusMessage(
      t('contractMonitor.anomalyToggledMsg', 'Updated flagged anomalies for your follow-up brief.')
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
      t('contractMonitor.decisionRecordedMsg', 'Decision recorded. Review the reasoning and evidence below.')
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('contractMonitor.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t('contractMonitor.debriefReadyMsg', 'All stages complete. Viewing educational debrief and neutral follow-up brief.')
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setStatusMessage(t('contractMonitor.nextStageMsg', 'Moved to the next audit stage.'));
      }
      return;
    }
    setSession((prev) => ({ ...prev, lastDecision: null }));
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setScreenPhase('playing');
    setStatusMessage(
      t('contractMonitor.stageRestartedMsg', 'Current audit stage restarted cleanly.')
    );
  };

  const handleRestartAll = () => {
    const fresh = createMonitorSession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    if (consentGranted) {
      resetProgressOnly({ actor });
      setSavedSnapshotOverride(null);
    }
    setStatusMessage(
      t('contractMonitor.fullResetMsg', 'Contract monitor reset to the entry screen.')
    );
  };

  const handleDeleteSavedData = () => {
    deleteAllMonitorData({ actor });
    setConsentByScope((prev) => ({ ...prev, [storageScope]: false }));
    setSavedSnapshotOverride(null);
    setStatusMessage(
      t('contractMonitor.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
    );
  };

  const handleCopyFollowUpBrief = async () => {
    const text = debriefSummary.followUpBrief?.plainTextBrief;
    if (!text) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedBrief(true);
        setStatusMessage(
          t('contractMonitor.briefCopiedMsg', 'Neutral follow-up brief copied to clipboard.')
        );
      }
    } catch {
      setStatusMessage(
        t('contractMonitor.briefCopyFallbackMsg', 'Copy unavailable in this browser; you can select and copy the brief text directly.')
      );
    }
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
      className={`mcm-shell ${reducedMotion ? 'mcm-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader polite status region */}
      <div className="mcm-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonForecastNotice={scenarioPack.nonForecastNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar: Scenario, Mode, Consent & Reset */}
      <section className="mcm-card mcm-controls-bar" aria-label="Contract monitor configuration and save controls">
        <div className="mcm-controls-row">
          <div className="mcm-control-group">
            <label htmlFor="mcm-scenario-select" className="mcm-label">
              {t('contractMonitor.scenarioLabel', 'Synthetic Municipal Contract')}
            </label>
            <select
              id="mcm-scenario-select"
              className="mcm-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {scenariosList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mcm-control-group">
            <span className="mcm-label" id="mcm-mode-label">
              {t('contractMonitor.modeLabel', 'Simulation Mode (Always Untimed)')}
            </span>
            <div className="mcm-mode-toggle" role="group" aria-labelledby="mcm-mode-label">
              <button
                type="button"
                className={`mcm-btn ${
                  isPracticeMode ? 'mcm-btn--primary' : 'mcm-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('contractMonitor.practiceModeBtn', 'Practice (Untimed)')}
              </button>
              <button
                type="button"
                className={`mcm-btn ${
                  !isPracticeMode ? 'mcm-btn--primary' : 'mcm-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.CHALLENGE_REFLECTION)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('contractMonitor.reflectionModeBtn', 'Reflection (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="mcm-consent-row">
          <label className="mcm-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'contractMonitor.saveConsentLabel',
                'Save my progress locally (explicit consent; scope:'
              )}{' '}
              <code>{storageScope}</code>)
            </span>
          </label>

          <div className="mcm-consent-actions">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="mcm-btn mcm-btn--accent"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />{' '}
                {t('contractMonitor.resumeSavedBtn', 'Resume Saved Session')}
              </button>
            )}
            <button
              type="button"
              className="mcm-btn mcm-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />{' '}
              {t('contractMonitor.resetAllBtn', 'Reset Monitor')}
            </button>
            {(consentGranted || savedSnapshot) && (
              <button
                type="button"
                className="mcm-btn mcm-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />{' '}
                {t('contractMonitor.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="mcm-inline-notice" role="status">
            {loadNotice}
          </p>
        )}
      </section>

      {/* Unavailable Scenario Gate */}
      {isScenarioUnavailable ? (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          onSelectAvailable={() =>
            handleScenarioChange(getDefaultAvailableScenarioId(scenarioPack))
          }
          t={t}
        />
      ) : (
        <>
          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="mcm-card mcm-entry-card" aria-labelledby="mcm-entry-heading">
              <div className="mcm-entry-grid">
                <div className="mcm-entry-main">
                  <span className="mcm-pill mcm-pill--accent">
                    {activeScenario.jurisdiction} • Effective {activeScenario.effectiveDate}
                  </span>
                  <h2 id="mcm-entry-heading" className="mcm-entry-title">
                    {activeScenario.label}
                  </h2>
                  <p className="mcm-entry-summary">
                    {resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}
                  </p>

                  <div className="mcm-stage-preview-list">
                    <h3 className="mcm-subheading">
                      {t('contractMonitor.stagesOverviewTitle', '4-Stage Contract Audit Flow')}
                    </h3>
                    <ol className="mcm-stage-ol">
                      {orderedLevels.map((lvl) => (
                        <li key={lvl.id}>
                          <strong>{resolveTextVariant(lvl.title, isPlainLanguage, t)}</strong>
                          <span> — {resolveTextVariant(lvl.objective, isPlainLanguage, t)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mcm-entry-actions">
                    <button
                      type="button"
                      className="mcm-btn mcm-btn--primary mcm-btn--lg"
                      onClick={handleStartFresh}
                    >
                      <Play size={16} aria-hidden="true" />{' '}
                      {t('contractMonitor.startSimulationBtn', 'Start Contract Audit')}
                    </button>
                    {savedSnapshot && (
                      <button
                        type="button"
                        className="mcm-btn mcm-btn--ghost mcm-btn--lg"
                        onClick={handleResumeSaved}
                      >
                        {t('contractMonitor.resumeSavedBtn', 'Resume Saved Session')}
                      </button>
                    )}
                  </div>
                </div>

                <aside className="mcm-entry-aside" aria-label="Synthetic baseline parity snapshot">
                  <h3 className="mcm-subheading">
                    {t('contractMonitor.baselineTitle', 'Baseline Contract Parity')}
                  </h3>
                  <div className="mcm-mix-bar-wrap">
                    <div className="mcm-mix-header">
                      <span>Audit Parity Index (Synthetic)</span>
                      <strong>{paritySnapshot.auditReadinessIndex} / 100</strong>
                    </div>
                  </div>
                  <ul className="mcm-baseline-list">
                    {MONITOR_DIMENSIONS.map((dim) => (
                      <li key={dim}>
                        <span>
                          {isPlainLanguage
                            ? DIMENSION_META[dim].plainLabel
                            : DIMENSION_META[dim].label}
                        </span>
                        <strong>{session.metrics[dim]} / 100</strong>
                      </li>
                    ))}
                  </ul>
                </aside>
              </div>
            </section>
          )}

          {/* GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && (
            <div className="mcm-play-layout">
              {/* Progress Bar & Stage Stepper */}
              <nav className="mcm-card mcm-progress-card" aria-label="Audit stage progress">
                <div className="mcm-progress-top">
                  <span>
                    Stage {stageIndex + 1} of {orderedLevels.length}:{' '}
                    <strong>
                      {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                    </strong>
                  </span>
                  <span className="mcm-pill mcm-pill--neutral">
                    Educational Score: {session.score} pts • {isPracticeMode ? 'Practice (Untimed)' : 'Reflection (Untimed)'}
                  </span>
                </div>
                <div
                  className="mcm-progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={orderedLevels.length}
                  aria-valuenow={session.completedLevelIds.length}
                  aria-label="Completed audit stages"
                >
                  <div
                    className="mcm-progress-fill"
                    style={{
                      width: `${Math.round(
                        (session.completedLevelIds.length / orderedLevels.length) * 100
                      )}%`,
                    }}
                  />
                </div>
                <ol className="mcm-stepper">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`mcm-step ${isCurrent ? 'mcm-step--current' : ''} ${
                          isDone ? 'mcm-step--done' : ''
                        }`}
                      >
                        <span className="mcm-step-num">{isDone ? '✓' : idx + 1}</span>
                        <span className="mcm-step-label">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              {/* 5-Dimension Parity Dashboard */}
              <section
                className="mcm-card mcm-dashboard"
                aria-labelledby="mcm-dashboard-heading"
              >
                <div className="mcm-dashboard-header">
                  <div>
                    <h2 id="mcm-dashboard-heading" className="mcm-section-title">
                      {t(
                        'contractMonitor.dashboardHeading',
                        '5-Dimension Contract Parity Dashboard'
                      )}
                    </h2>
                    <p className="mcm-muted-text">
                      {t(
                        'contractMonitor.dashboardSubtitle',
                        'Tracks how your audit decisions strengthen cost alignment, delay verification, scope control, payment parity, and neutral reporting.'
                      )}
                    </p>
                  </div>
                  <div className="mcm-balance-badge">
                    <span>Audit Parity Index</span>
                    <strong>{paritySnapshot.auditReadinessIndex}/100</strong>
                  </div>
                </div>

                <div className="mcm-dimensions-grid">
                  {MONITOR_DIMENSIONS.map((dim) => {
                    const val = session.metrics[dim] ?? 0;
                    return (
                      <div key={dim} className="mcm-dim-card">
                        <div className="mcm-dim-card__head">
                          <span className="mcm-dim-card__icon" aria-hidden="true">
                            <Scale size={16} />
                          </span>
                          <span className="mcm-dim-card__label">
                            {isPlainLanguage
                              ? DIMENSION_META[dim].plainLabel
                              : DIMENSION_META[dim].label}
                          </span>
                        </div>
                        <div className="mcm-dim-card__val">{val}/100</div>
                        <div className="mcm-dim-bar">
                          <div className="mcm-dim-bar__fill" style={{ width: `${val}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Contract Comparison Dossier & Anomaly Flagger */}
              <ContractComparisonLedger
                scenario={activeScenario}
                paritySnapshot={paritySnapshot}
                flaggedAnomalyIds={session.flaggedAnomalyIds}
                onToggleAnomalyFlag={handleToggleAnomaly}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />

              {/* Active Stage Objective & Decision Card */}
              <section
                className="mcm-card mcm-decision-card"
                aria-labelledby="mcm-node-heading"
              >
                <div className="mcm-stage-objective">
                  <span className="mcm-pill mcm-pill--accent">
                    <FileSearch size={13} aria-hidden="true" /> Stage Objective
                  </span>
                  <p>{resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}</p>
                </div>

                {currentNode && (
                  <>
                    <h2 id="mcm-node-heading" className="mcm-node-prompt">
                      {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                    </h2>

                    {/* Hints */}
                    {!currentNode.isTerminal &&
                      Array.isArray(currentNode.hints) &&
                      currentNode.hints.length > 0 && (
                        <div className="mcm-hints-box">
                          {currentNode.hints.map((hint) => {
                            const isRevealed = session.revealedHintIds.includes(hint.id);
                            return (
                              <div key={hint.id} className="mcm-hint-item">
                                {!isRevealed ? (
                                  <button
                                    type="button"
                                    className="mcm-btn mcm-btn--ghost"
                                    onClick={() => handleRevealHint(hint.id)}
                                  >
                                    <HelpCircle size={15} aria-hidden="true" />{' '}
                                    {t(
                                      'contractMonitor.showHintBtn',
                                      'Show Practice Hint (No Penalty)'
                                    )}
                                  </button>
                                ) : (
                                  <div className="mcm-hint-revealed" role="note">
                                    <strong>Practice Hint:</strong>{' '}
                                    {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {/* Decision Options */}
                    {!currentNode.isTerminal && (
                      <div
                        className="mcm-options-list"
                        role="group"
                        aria-label="Available audit actions"
                      >
                        {(currentNode.options || []).map((opt, idx) => (
                          <button
                            key={opt.id}
                            ref={(el) => {
                              optionButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            className="mcm-option-btn"
                            onClick={() => handleSelectOption(opt.id)}
                            onKeyDown={(e) =>
                              handleOptionKeyDown(e, idx, currentNode.options.length)
                            }
                          >
                            <div className="mcm-option-btn__title">
                              <span className="mcm-option-index">{idx + 1}</span>
                              <span>{resolveTextVariant(opt.label, isPlainLanguage, t)}</span>
                            </div>
                            {isPracticeMode && (
                              <div className="mcm-option-preview">
                                Preview Cue:{' '}
                                {opt.dimensionDeltas.evidenceNeutrality >= 0
                                  ? 'Builds verifiable trail'
                                  : 'Check evidence / neutrality risk'}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Decision Feedback Panel */}
                    {session.lastDecision && (
                      <div
                        className="mcm-feedback-panel"
                        role="region"
                        aria-label="Decision reasoning and evidence"
                      >
                        <div className="mcm-feedback-header">
                          <span
                            className={`mcm-pill ${
                              OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]
                                ?.className || 'mcm-pill--neutral'
                            }`}
                          >
                            {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                              'Feedback'}
                          </span>
                          <span className="mcm-feedback-score">
                            +{session.lastDecision.scoreDelta} educational pts
                          </span>
                        </div>

                        <p className="mcm-feedback-reasoning">
                          <strong>Reasoning:</strong>{' '}
                          {resolveTextVariant(
                            session.lastDecision.reasoning,
                            isPlainLanguage,
                            t
                          )}
                        </p>

                        <p className="mcm-feedback-evidence">
                          <strong>Supporting Evidence:</strong>{' '}
                          {resolveTextVariant(
                            session.lastDecision.preferredEvidence,
                            isPlainLanguage,
                            t
                          )}
                        </p>

                        {!session.lastDecision.isPreferred && (
                          <p className="mcm-feedback-preferred">
                            <strong>Preferred Audit Path:</strong>{' '}
                            {resolveTextVariant(
                              session.lastDecision.preferredLabel,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Stage Navigation Actions */}
                    <div className="mcm-stage-actions">
                      <button
                        type="button"
                        className="mcm-btn mcm-btn--ghost"
                        onClick={handleRestartStage}
                      >
                        <RotateCcw size={15} aria-hidden="true" />{' '}
                        {t('contractMonitor.restartStageBtn', 'Restart This Stage')}
                      </button>

                      {currentNode.isTerminal && (
                        <button
                          type="button"
                          className="mcm-btn mcm-btn--primary"
                          onClick={handleNextStep}
                        >
                          {stageIndex >= orderedLevels.length - 1 ? (
                            <>
                              <Award size={16} aria-hidden="true" />{' '}
                              {t('contractMonitor.viewDebriefBtn', 'View Debrief & Follow-Up Brief')}
                            </>
                          ) : (
                            <>
                              {t('contractMonitor.nextStageBtn', 'Continue to Next Stage')}{' '}
                              <ArrowRight size={16} aria-hidden="true" />
                            </>
                          )}
                        </button>
                      )}

                      {allStagesComplete && !currentNode.isTerminal && (
                        <button
                          type="button"
                          className="mcm-btn mcm-btn--accent"
                          onClick={() => setScreenPhase('debrief')}
                        >
                          <Award size={16} aria-hidden="true" />{' '}
                          {t('contractMonitor.jumpDebriefBtn', 'Open Debrief Summary')}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="mcm-debrief-stack" aria-labelledby="mcm-debrief-heading">
              <div className="mcm-card mcm-debrief-card">
                <div className="mcm-debrief-top">
                  <div>
                    <span className="mcm-pill mcm-pill--success">
                      <CheckCircle2 size={14} aria-hidden="true" /> Simulation Debrief
                    </span>
                    <h2 id="mcm-debrief-heading" className="mcm-entry-title">
                      {t(
                        'contractMonitor.debriefTitle',
                        'Municipal Contract Audit Debrief & Neutral Follow-Up'
                      )}
                    </h2>
                    <p className="mcm-muted-text">{debriefSummary.disclaimer}</p>
                  </div>
                  <div className="mcm-debrief-scorebox">
                    <span>Educational Score</span>
                    <strong>
                      {debriefSummary.score} / {debriefSummary.maxPossibleScore || 200}
                    </strong>
                    <small>
                      {debriefSummary.preferredCount} of {debriefSummary.totalDecisions}{' '}
                      preferred evidence paths
                    </small>
                  </div>
                </div>

                <div className="mcm-dimensions-grid">
                  {debriefSummary.dimensionSummaries.map((dim) => (
                    <div key={dim.id} className="mcm-dim-card">
                      <div className="mcm-dim-card__label">
                        {isPlainLanguage ? dim.plainLabel : dim.label}
                      </div>
                      <div className="mcm-dim-card__val">{dim.value} / 100</div>
                      <div className="mcm-dim-bar">
                        <div className="mcm-dim-bar__fill" style={{ width: `${dim.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Neutral Evidence-Backed Follow-Up Brief */}
                {debriefSummary.followUpBrief && (
                  <section
                    className="mcm-followup-box"
                    aria-labelledby="mcm-followup-heading"
                  >
                    <div className="mcm-followup-header">
                      <div>
                        <span className="mcm-pill mcm-pill--accent">
                          <ClipboardCheck size={13} aria-hidden="true" /> Evidence-Backed & Non-Accusatory
                        </span>
                        <h3 id="mcm-followup-heading" className="mcm-section-title">
                          {debriefSummary.followUpBrief.subject}
                        </h3>
                        <p className="mcm-muted-text">
                          {debriefSummary.followUpBrief.usedDefaultSignalsFallback
                            ? t(
                                'contractMonitor.briefDefaultNote',
                                'Includes all synthetic contract anomaly signals from this dossier because no custom flags were toggled.'
                              )
                            : t(
                                'contractMonitor.briefCustomNote',
                                'Compiled from your selected contract anomaly flags and verified official references.'
                              )}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="mcm-btn mcm-btn--ghost"
                        onClick={handleCopyFollowUpBrief}
                      >
                        <Copy size={15} aria-hidden="true" />{' '}
                        {copiedBrief ? 'Copied Brief' : 'Copy Follow-Up Text'}
                      </button>
                    </div>

                    <ul className="mcm-followup-list">
                      {debriefSummary.followUpBrief.items.map((item) => (
                        <li key={item.id}>
                          <span className="mcm-code-tag">{item.artifactRef}</span>{' '}
                          <strong>{item.categoryLabel}:</strong> {item.summaryText}{' '}
                          <span className="mcm-muted-text">({item.neutralRequest})</span>
                        </li>
                      ))}
                    </ul>

                    <pre className="mcm-followup-pre" aria-label="Formatted neutral follow-up brief">
                      {debriefSummary.followUpBrief.plainTextBrief}
                    </pre>
                  </section>
                )}

                <div className="mcm-stage-actions">
                  <button
                    type="button"
                    className="mcm-btn mcm-btn--primary"
                    onClick={handleStartFresh}
                  >
                    <RotateCcw size={15} aria-hidden="true" />{' '}
                    {t('contractMonitor.replayScenarioBtn', 'Replay This Contract')}
                  </button>
                  <button
                    type="button"
                    className="mcm-btn mcm-btn--ghost"
                    onClick={() => setScreenPhase('entry')}
                  >
                    <Layers size={15} aria-hidden="true" />{' '}
                    {t('contractMonitor.backToEntryBtn', 'Back to Scenarios')}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Always-visible Assumptions & Dated Source Provenance */}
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
            t={t}
          />
        </>
      )}
    </div>
  );
}
