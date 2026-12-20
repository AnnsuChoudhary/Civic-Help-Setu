import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  HardHat,
  HelpCircle,
  Layers,
  MapPin,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  DIMENSION_META,
  LABOUR_RIGHTS_SCHEMA_VERSION,
  SIMULATOR_MODES,
  WORKPLACE_DIMENSIONS,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/labourRightsSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeReadinessSnapshot,
  createSimulationSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getJurisdictionSources,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../../services/labourRightsEngine';
import {
  deleteAllScenarioData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/labourRightsStorage';
import {
  EducationalAndSyntheticBanner,
  JurisdictionSourcesPanel,
  OfflineNoticeBanner,
  ScenarioEmptyState,
  ScenarioErrorState,
  ScenarioLoadingState,
  SourceReferenceCard,
  UnavailableScenarioState,
} from './LabourRightsBadges';

const DIMENSION_ICONS = {
  wageProtection: Wallet,
  workplaceSafety: HardHat,
  contractClarity: Briefcase,
  documentationReadiness: FileCheck2,
  safeEscalation: ShieldCheck,
};

const OUTCOME_BADGE_MAP = {
  safe_preferred: { label: 'Safe Next Step', className: 'lrs-pill--success' },
  partial_caution: { label: 'Partial Precaution', className: 'lrs-pill--warning' },
  retaliation_or_evidence_risk: {
    label: 'Safety or Evidence Risk',
    className: 'lrs-pill--danger',
  },
};

export default function LabourRightsScenarioEngine({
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

  const initialLoadResult = useMemo(() => {
    if (!scenarioPack) return { status: 'empty', session: null };
    return loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || LABOUR_RIGHTS_SCHEMA_VERSION,
      { actor }
    );
  }, [actor, scenarioPack]);

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    initialLoadResult.status === 'loaded' ? initialLoadResult.session : null
  );

  const loadNotice = useMemo(() => {
    if (
      initialLoadResult.status === 'schema_mismatch' ||
      initialLoadResult.status === 'data_version_mismatch'
    ) {
      return t(
        'labourRights.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [initialLoadResult.status, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createSimulationSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  const persistIfAllowed = (nextSession, hasConsent = consentGranted) => {
    if (!hasConsent || !packValidation.valid) return;
    const res = saveProgressWithConsent(nextSession, { actor });
    if (res.ok) {
      setSavedSnapshot(nextSession);
    }
  };

  // Early edge states: loading, error, empty
  if (loading) {
    return (
      <div
        className={`lrs-shell ${reducedMotion ? 'lrs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <ScenarioLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`lrs-shell ${reducedMotion ? 'lrs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <ScenarioErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div
          className={`lrs-shell ${reducedMotion ? 'lrs-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <ScenarioEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`lrs-shell ${reducedMotion ? 'lrs-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <ScenarioErrorState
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
  const readiness = computeReadinessSnapshot(session.metrics);
  const jurisdictionSources = getJurisdictionSources(
    scenarioPack,
    session.scenarioId,
    effectiveRefDate
  );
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
  const currentStageComplete = Boolean(
    currentLevel && session.completedLevelIds.includes(currentLevel.id)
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
          'labourRights.consentEnabledMsg',
          'Consent saved. Local progress will persist for this browser profile.'
        )
      );
    } else {
      deleteAllScenarioData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'labourRights.consentRevokedMsg',
          'Consent revoked and saved progress deleted.'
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
    persistIfAllowed(nextSession);
    setStatusMessage(
      t('labourRights.scenarioSwitchedMsg', 'Switched active synthetic workplace scenario.')
    );
  };

  const handleModeChange = (nextMode) => {
    const nextSession = switchMode({ session, mode: nextMode });
    setSession(nextSession);
    persistIfAllowed(nextSession);
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t('labourRights.practiceModeMsg', 'Guided Practice Mode enabled (untimed, cues visible).')
        : t('labourRights.reflectionModeMsg', 'Reflection Mode enabled (untimed, no leaderboard).')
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
    persistIfAllowed(fresh);
    setStatusMessage(
      t('labourRights.startedMsg', 'Started Stage 1 of the Labour Rights Scenario Engine.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(t('labourRights.resumedMsg', 'Resumed your saved scenario progress.'));
  };

  const handleSelectOption = (optionId) => {
    const nextSession = applyDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(nextSession);
    persistIfAllowed(nextSession);
    setStatusMessage(
      t(
        'labourRights.decisionRecordedMsg',
        'Decision recorded. Review the reasoning and preferred safe-step evidence below.'
      )
    );
  };

  const handleRevealHint = (hintId) => {
    const nextSession = revealHint({ session, hintId });
    setSession(nextSession);
    persistIfAllowed(nextSession);
    setStatusMessage(
      t('labourRights.hintRevealedMsg', 'Practice hint revealed with zero penalty.')
    );
  };

  const handleContinueAfterDecision = () => {
    if (session.lastDecision?.reachedStageEnd || currentStageComplete) {
      if (stageIndex >= orderedLevels.length - 1 || allStagesComplete) {
        const cleaned = { ...session, lastDecision: null };
        setSession(cleaned);
        setScreenPhase('debrief');
        persistIfAllowed(cleaned);
        setStatusMessage(
          t('labourRights.debriefReadyMsg', 'All stages complete. Viewing educational debrief.')
        );
      } else {
        const advanced = advanceToNextStage({ pack: scenarioPack, session });
        setSession(advanced);
        persistIfAllowed(advanced);
        setStatusMessage(t('labourRights.nextStageMsg', 'Moved to the next workplace stage.'));
      }
      return;
    }

    const cleared = { ...session, lastDecision: null };
    setSession(cleared);
    persistIfAllowed(cleared);
    setStatusMessage(t('labourRights.nextNodeMsg', 'Showing next decision in this stage.'));
  };

  const handleRestartStage = () => {
    const restarted = restartCurrentStage({ pack: scenarioPack, session });
    setSession(restarted);
    setScreenPhase('playing');
    persistIfAllowed(restarted);
    setStatusMessage(t('labourRights.stageRestartedMsg', 'Current stage restarted cleanly.'));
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
    setStatusMessage(t('labourRights.fullResetMsg', 'Scenario engine reset to entry briefing.'));
  };

  const handleDeleteSavedData = () => {
    deleteAllScenarioData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('labourRights.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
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

  const showDecisionPrompt =
    screenPhase === 'playing' &&
    currentNode &&
    !currentNode.isTerminal &&
    !session.lastDecision &&
    !currentStageComplete;

  return (
    <div
      className={`lrs-shell ${reducedMotion ? 'lrs-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader polite announcement region */}
      <div className="lrs-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <EducationalAndSyntheticBanner
        educationalDisclaimer={scenarioPack.educationalDisclaimer}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar: Workplace Jurisdiction, Practice Mode, Consent & Reset */}
      <section
        className="lrs-card lrs-controls-bar"
        aria-label="Scenario configuration and save controls"
      >
        <div className="lrs-controls-row">
          <div className="lrs-control-group">
            <label htmlFor="lrs-scenario-select" className="lrs-label">
              {t('labourRights.scenarioLabel', 'Fictional Workplace & Jurisdiction')}
            </label>
            <select
              id="lrs-scenario-select"
              className="lrs-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {scenariosList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {resolveTextVariant(sc.title, isPlainLanguage, t)} — {sc.jurisdiction}
                  {sc.availability === 'unavailable' ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="lrs-control-group">
            <span className="lrs-label">
              {t('labourRights.modeLabel', 'Play Mode (Always Untimed • No Pressure)')}
            </span>
            <div className="lrs-mode-toggle" role="group" aria-label="Play mode selection">
              <button
                type="button"
                className={`lrs-btn ${
                  isPracticeMode ? 'lrs-btn--primary' : 'lrs-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('labourRights.practiceModeBtn', 'Guided Practice (Untimed)')}
              </button>
              <button
                type="button"
                className={`lrs-btn ${
                  !isPracticeMode ? 'lrs-btn--primary' : 'lrs-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.CHALLENGE_REFLECTION)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('labourRights.reflectionModeBtn', 'Self-Check Reflection (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="lrs-consent-row">
          <label className="lrs-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'labourRights.consentLabel',
                'Save my practice progress locally with explicit consent'
              )}{' '}
              <span className="lrs-muted-text">
                ({actor?.id
                  ? t('labourRights.scopeSignedIn', 'Scoped to signed-in profile')
                  : t('labourRights.scopeGuest', 'Guest browser storage — no login required')}
                , {storageScope})
              </span>
            </span>
          </label>

          <div className="lrs-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="lrs-btn lrs-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />
                {t('labourRights.resumeSavedBtn', 'Resume Saved Session')}
              </button>
            )}
            {screenPhase === 'playing' && (
              <button
                type="button"
                className="lrs-btn lrs-btn--ghost"
                onClick={handleRestartStage}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('labourRights.restartStageBtn', 'Restart Stage')}
              </button>
            )}
            <button
              type="button"
              className="lrs-btn lrs-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('labourRights.restartAllBtn', 'Reset All')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="lrs-btn lrs-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />
                {t('labourRights.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="lrs-muted-text lrs-inline-note" role="status">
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
          {/* Live 5-Dimension Workplace Protection Dashboard */}
          <section
            className="lrs-card lrs-dashboard"
            aria-labelledby="lrs-dashboard-heading"
          >
            <div className="lrs-dashboard-header">
              <div>
                <h2 id="lrs-dashboard-heading" className="lrs-section-title">
                  {t(
                    'labourRights.dashboardTitle',
                    'Workplace Protection & Documentation Readiness'
                  )}
                </h2>
                <p className="lrs-muted-text">
                  <MapPin size={14} aria-hidden="true" className="lrs-inline-icon" />
                  {resolveTextVariant(activeScenario.title, isPlainLanguage, t)} •{' '}
                  {activeScenario.jurisdiction} • Effective: {activeScenario.effectiveDate}
                </p>
              </div>
              <div className="lrs-score-chip" aria-label="Educational score summary">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  Readiness: <strong>{readiness.overallReadiness}/100</strong> • Practice Points:{' '}
                  <strong>{session.score}</strong>
                  {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''}
                </span>
              </div>
            </div>

            <div className="lrs-metrics-grid">
              {WORKPLACE_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || ShieldCheck;
                const value = session.metrics?.[dim] ?? 0;
                const delta = session.lastDecision?.metricDeltas?.[dim];
                return (
                  <div key={dim} className="lrs-metric-tile">
                    <div className="lrs-metric-tile__top">
                      <span className="lrs-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="lrs-metric-val">
                        {value}
                        <span className="lrs-metric-unit">/100</span>
                        {typeof delta === 'number' && delta !== 0 && (
                          <span
                            className={`lrs-delta ${
                              delta > 0 ? 'lrs-delta--pos' : 'lrs-delta--neg'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="lrs-progress-track"
                      role="progressbar"
                      aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="lrs-progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="lrs-card lrs-entry-card" aria-labelledby="lrs-entry-heading">
              <div className="lrs-entry-head">
                <span className="lrs-pill lrs-pill--accent">
                  {t('labourRights.entryBadge', '4-Stage Workplace Rights Briefing')}
                </span>
                <h2 id="lrs-entry-heading" className="lrs-hero-subtitle">
                  {resolveTextVariant(activeScenario.title, isPlainLanguage, t)}
                </h2>
                <p>{resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}</p>
                <p className="lrs-muted-text">
                  <strong>{t('labourRights.sectorLabel', 'Fictional Setting:')}</strong>{' '}
                  {resolveTextVariant(activeScenario.sector, isPlainLanguage, t)}
                </p>
              </div>

              <div className="lrs-entry-actions">
                <button
                  type="button"
                  className="lrs-btn lrs-btn--primary lrs-btn--lg"
                  onClick={handleStartFresh}
                >
                  <Play size={17} aria-hidden="true" />
                  {t('labourRights.startScenarioBtn', 'Start Workplace Scenario')}
                </button>
                {savedSnapshot && (
                  <button
                    type="button"
                    className="lrs-btn lrs-btn--secondary lrs-btn--lg"
                    onClick={handleResumeSaved}
                  >
                    <Save size={17} aria-hidden="true" />
                    {t('labourRights.resumeSavedBtn', 'Resume Saved Session')}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* MULTI-STAGE GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <section className="lrs-card lrs-stage-card" aria-labelledby="lrs-stage-heading">
              <nav className="lrs-stepper" aria-label="Workplace scenario stages">
                <ol className="lrs-stepper-list">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`lrs-step ${isCurrent ? 'is-current' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="lrs-step-num" aria-hidden="true">
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <span className="lrs-step-title">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="lrs-stage-header">
                <div className="lrs-stage-meta">
                  <span className="lrs-pill lrs-pill--accent">
                    <Layers size={14} aria-hidden="true" />
                    Stage {stageIndex + 1} of {orderedLevels.length}
                  </span>
                  <span className="lrs-pill lrs-pill--neutral">
                    {isPracticeMode
                      ? t('labourRights.practiceModePill', 'Guided Practice Mode (Untimed)')
                      : t('labourRights.reflectionModePill', 'Self-Check Reflection (Untimed)')}
                  </span>
                </div>
                <h2 id="lrs-stage-heading" className="lrs-stage-title">
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="lrs-stage-objective">
                  <strong>{t('labourRights.objectiveLabel', 'Stage Objective:')}</strong>{' '}
                  {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                </p>
              </div>

              {/* Active Decision Prompt */}
              {showDecisionPrompt && (
                <div className="lrs-decision-area">
                  <h3 className="lrs-prompt-heading">
                    {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                  </h3>

                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="lrs-hints-box">
                      {currentNode.hints.map((hint, hIdx) => {
                        const isRevealed =
                          isPracticeMode || session.revealedHintIds.includes(hint.id);
                        return (
                          <div key={hint.id} className="lrs-hint-item">
                            {!isRevealed ? (
                              <button
                                type="button"
                                className="lrs-btn lrs-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('labourRights.revealHintBtn', 'Show Practice Hint')} #{hIdx + 1}{' '}
                                (No Penalty)
                              </button>
                            ) : (
                              <div className="lrs-hint-content">
                                <HelpCircle size={16} aria-hidden="true" />
                                <div>
                                  <strong>
                                    {t('labourRights.hintLabel', 'Practice Hint (Zero Penalty):')}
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
                    className="lrs-options-list"
                    role="group"
                    aria-label="Safe next step choices"
                  >
                    {currentNode.options.map((opt, idx) => (
                      <button
                        key={opt.id}
                        ref={(el) => {
                          optionButtonRefs.current[idx] = el;
                        }}
                        type="button"
                        className="lrs-option-btn"
                        onKeyDown={(e) =>
                          handleOptionKeyDown(e, idx, currentNode.options.length)
                        }
                        onClick={() => handleSelectOption(opt.id)}
                      >
                        <span className="lrs-option-index" aria-hidden="true">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="lrs-option-content">
                          <span className="lrs-option-label">
                            {resolveTextVariant(opt.label, isPlainLanguage, t)}
                          </span>
                          {isPracticeMode && (
                            <span className="lrs-option-preview">
                              Practice impact cue: Pay{' '}
                              {opt.metricDeltas.wageProtection >= 0 ? '+' : ''}
                              {opt.metricDeltas.wageProtection}, Safety{' '}
                              {opt.metricDeltas.workplaceSafety >= 0 ? '+' : ''}
                              {opt.metricDeltas.workplaceSafety}, Terms{' '}
                              {opt.metricDeltas.contractClarity >= 0 ? '+' : ''}
                              {opt.metricDeltas.contractClarity}, Records{' '}
                              {opt.metricDeltas.documentationReadiness >= 0 ? '+' : ''}
                              {opt.metricDeltas.documentationReadiness}, Safe Escalation{' '}
                              {opt.metricDeltas.safeEscalation >= 0 ? '+' : ''}
                              {opt.metricDeltas.safeEscalation}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Post-Decision Feedback, Reasoning & Evidence for Preferred Answer */}
              {session.lastDecision && (
                <section
                  className="lrs-feedback-panel"
                  aria-label="Decision feedback and supporting evidence"
                  aria-live="polite"
                >
                  <div className="lrs-feedback-top">
                    <span
                      className={`lrs-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'lrs-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                        'Feedback'}
                    </span>
                    <span className="lrs-feedback-points">
                      +{session.lastDecision.pointsEarned} /{' '}
                      {session.lastDecision.maxNodePoints} practice points
                    </span>
                  </div>

                  <div className="lrs-feedback-block">
                    <h4>{t('labourRights.whyHappenedHeading', 'Why This Outcome Occurred')}</h4>
                    <p>
                      {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                    </p>
                  </div>

                  {session.lastDecision.evidenceSources?.some(
                    (src) => src.provenance?.isUnverified || src.provenance?.isStale
                  ) && (
                    <div className="lrs-flagged-decision-sources">
                      <p className="lrs-muted-text">
                        <strong>
                          {t(
                            'labourRights.flaggedChoiceNotice',
                            'Caution — This choice reflects unverified or stale advice:'
                          )}
                        </strong>
                      </p>
                      <div className="lrs-evidence-grid">
                        {session.lastDecision.evidenceSources
                          .filter((src) => src.provenance?.isUnverified || src.provenance?.isStale)
                          .map((src) => (
                            <SourceReferenceCard
                              key={`chosen-${src.id}`}
                              source={src}
                              referenceDate={effectiveRefDate}
                              activeJurisdiction={activeScenario.jurisdictionCode}
                              t={t}
                            />
                          ))}
                      </div>
                    </div>
                  )}

                  <div className="lrs-feedback-preferred">
                    <div className="lrs-feedback-preferred__head">
                      <ShieldCheck size={17} aria-hidden="true" />
                      <h4>
                        {session.lastDecision.chosenWasPreferred
                          ? t(
                              'labourRights.preferredMatchedHeading',
                              'Evidence Supporting Your Preferred Choice'
                            )
                          : t(
                              'labourRights.preferredCompareHeading',
                              'Preferred Safe Next Step & Supporting Evidence'
                            )}
                      </h4>
                    </div>
                    {!session.lastDecision.chosenWasPreferred &&
                      session.lastDecision.preferredOptionLabel && (
                        <p className="lrs-preferred-label">
                          <strong>
                            {t('labourRights.preferredOptionLabel', 'Recommended Safe Step:')}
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
                      <div className="lrs-evidence-grid">
                        {session.lastDecision.preferredEvidenceSources.map((src) => (
                          <SourceReferenceCard
                            key={src.id}
                            source={src}
                            referenceDate={effectiveRefDate}
                            activeJurisdiction={activeScenario.jurisdictionCode}
                            t={t}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lrs-next-actions">
                    <button
                      type="button"
                      className="lrs-btn lrs-btn--primary lrs-btn--lg"
                      onClick={handleContinueAfterDecision}
                    >
                      {session.lastDecision.reachedStageEnd || currentStageComplete
                        ? stageIndex >= orderedLevels.length - 1 || allStagesComplete
                          ? t('labourRights.viewDebriefBtn', 'View Final Debrief')
                          : t('labourRights.nextStageBtn', 'Continue to Next Stage')
                        : t('labourRights.nextDecisionBtn', 'Continue to Next Step')}
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </section>
              )}

              {/* Resumed Stage Complete Fallback */}
              {!session.lastDecision && currentStageComplete && (
                <div className="lrs-stage-complete-box" role="status" aria-live="polite">
                  <CheckCircle2 size={24} aria-hidden="true" />
                  <div>
                    <h3>{t('labourRights.stageCompleteTitle', 'Stage Complete')}</h3>
                    <p>
                      {t(
                        'labourRights.stageCompleteBody',
                        'You have completed all decisions in this workplace stage.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="lrs-btn lrs-btn--primary"
                    onClick={handleContinueAfterDecision}
                  >
                    {stageIndex >= orderedLevels.length - 1 || allStagesComplete
                      ? t('labourRights.viewDebriefBtn', 'View Final Debrief')
                      : t('labourRights.nextStageBtn', 'Continue to Next Stage')}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="lrs-card lrs-debrief-card" aria-labelledby="lrs-debrief-heading">
              <div className="lrs-debrief-header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <span className="lrs-pill lrs-pill--success">
                    {t('labourRights.debriefBadge', 'Educational Debrief Complete')}
                  </span>
                  <h2 id="lrs-debrief-heading" className="lrs-stage-title">
                    {t(
                      'labourRights.debriefTitle',
                      'Workplace Safety & Documentation Practice Summary'
                    )}
                  </h2>
                </div>
              </div>

              <div className="lrs-debrief-stats">
                <div className="lrs-stat-box">
                  <span className="lrs-stat-label">
                    {t('labourRights.debriefReadiness', 'Overall Practice Readiness')}
                  </span>
                  <strong className="lrs-stat-value">
                    {debriefSummary.readiness.overallReadiness} / 100
                  </strong>
                </div>
                <div className="lrs-stat-box">
                  <span className="lrs-stat-label">
                    {t('labourRights.debriefPoints', 'Practice Decision Score')}
                  </span>
                  <strong className="lrs-stat-value">
                    {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                    {debriefSummary.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="lrs-stat-box">
                  <span className="lrs-stat-label">
                    {t('labourRights.debriefStrongest', 'Strongest Practice Area')}
                  </span>
                  <strong className="lrs-stat-value">
                    {debriefSummary.strongestDimension.label} (
                    {debriefSummary.strongestDimension.value}/100)
                  </strong>
                </div>
                <div className="lrs-stat-box">
                  <span className="lrs-stat-label">
                    {t('labourRights.debriefWeakest', 'Area to Review Next')}
                  </span>
                  <strong className="lrs-stat-value">
                    {debriefSummary.weakestDimension.label} (
                    {debriefSummary.weakestDimension.value}/100)
                  </strong>
                </div>
              </div>

              <p className="lrs-debrief-disclaimer">{debriefSummary.disclaimer}</p>

              <div className="lrs-debrief-actions">
                <button
                  type="button"
                  className="lrs-btn lrs-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('labourRights.replayScenarioBtn', 'Replay This Workplace Scenario')}
                </button>
                <button
                  type="button"
                  className="lrs-btn lrs-btn--secondary"
                  onClick={handleRestartAll}
                >
                  {t('labourRights.backToEntryBtn', 'Back to Scenario Briefing')}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* Jurisdiction-Aware Official References + Flagged Stale/Unverified Content */}
      <JurisdictionSourcesPanel
        jurisdictionSources={jurisdictionSources}
        provenanceSummary={provenanceSummary}
        activeScenario={activeScenario}
        referenceDate={effectiveRefDate}
        t={t}
      />
    </div>
  );
}
