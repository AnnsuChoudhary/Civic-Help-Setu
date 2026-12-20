import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  HelpCircle,
  Layers,
  MapPin,
  Navigation,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Signpost,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  ACCESS_DIMENSIONS,
  DIMENSION_META,
  GAME_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/accessibilityRouteSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeMapState,
  createChallengeSession,
  evaluateAllAccessNeeds,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isChallengeComplete,
  restartCurrentStage,
  revealHint,
  switchAccessProfile,
  switchMode,
  switchScenario,
} from '../../services/accessibilityRouteEngine';
import {
  deleteAllChallengeData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/accessibilityRouteStorage';
import {
  AssumptionsPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  RouteBuilderEmptyState,
  RouteBuilderErrorState,
  RouteBuilderLoadingState,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './AccessibilityRouteBadges';
import AccessibilityRouteMap from './AccessibilityRouteMap';

const DIMENSION_ICONS = {
  stepFreeAccess: Accessibility,
  crossingSafety: Navigation,
  wayfindingClarity: Signpost,
  restContinuity: MapPin,
};

const OUTCOME_BADGE_MAP = {
  optimal_accessible: { label: 'Accessible Repair Complete', className: 'arb-pill--success' },
  partial_tradeoff: { label: 'Partial Trade-off', className: 'arb-pill--warning' },
  barrier_persists: { label: 'Barrier Persists', className: 'arb-pill--danger' },
};

export default function AccessibilityRouteBuilderGame({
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
      scenarioPack.schemaVersion || ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'routeBuilder.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createChallengeSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [showAssumptions, setShowAssumptions] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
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
        className={`arb-shell ${reducedMotion ? 'arb-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <RouteBuilderLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`arb-shell ${reducedMotion ? 'arb-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <RouteBuilderErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div
          className={`arb-shell ${reducedMotion ? 'arb-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <RouteBuilderEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`arb-shell ${reducedMotion ? 'arb-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <RouteBuilderErrorState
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
  const mapState = computeMapState({ pack: scenarioPack, session });
  const profileEvaluations = evaluateAllAccessNeeds({ pack: scenarioPack, session });
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const debriefSummary = getDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });
  const isPracticeMode = session.mode === GAME_MODES.PRACTICE_UNTIMED;
  const stageIndex = Math.max(
    0,
    orderedLevels.findIndex((lvl) => lvl.id === currentLevel?.id)
  );
  const allStagesComplete = isChallengeComplete(scenarioPack, session);

  const handleConsentToggle = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'routeBuilder.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllChallengeData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'routeBuilder.consentRevokedMsg',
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
      t('routeBuilder.scenarioSwitchedMsg', 'Switched active fictional corridor map.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === GAME_MODES.PRACTICE_UNTIMED
        ? t(
            'routeBuilder.practiceModeMsg',
            'Guided Practice Mode enabled (untimed, impact previews on).'
          )
        : t(
            'routeBuilder.reflectionModeMsg',
            'Challenge Reflection Mode enabled (untimed, zero competitive pressure).'
          )
    );
  };

  const handleProfileSelect = (profileId) => {
    setSession((prev) => switchAccessProfile({ session: prev, profileId }));
    setStatusMessage(
      t('routeBuilder.profileSwitchedMsg', 'Updated active access-need journey test profile.')
    );
  };

  const handleStartFresh = () => {
    const fresh = createChallengeSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      selectedProfileId: session.selectedProfileId,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    setStatusMessage(
      t(
        'routeBuilder.startedMsg',
        'Started Stage 1 of the Accessibility Route Builder Challenge.'
      )
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isChallengeComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('routeBuilder.resumedMsg', 'Resumed your saved route repair challenge.')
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
      t(
        'routeBuilder.decisionRecordedMsg',
        'Repair decision applied. Map status, reasoning, and supporting standards updated.'
      )
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('routeBuilder.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t('routeBuilder.debriefReadyMsg', 'All stages complete. Viewing educational debrief.')
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setStatusMessage(t('routeBuilder.nextStageMsg', 'Moved to the next repair stage.'));
      }
      return;
    }
    setSession((prev) => ({ ...prev, lastDecision: null }));
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setScreenPhase('playing');
    setStatusMessage(
      t('routeBuilder.stageRestartedMsg', 'Current stage restarted cleanly.')
    );
  };

  const handleRestartAll = () => {
    const fresh = createChallengeSession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      mode: session.mode,
      selectedProfileId: session.selectedProfileId,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    if (consentGranted) {
      resetProgressOnly({ actor });
      setSavedSnapshot(null);
    }
    setStatusMessage(
      t('routeBuilder.fullResetMsg', 'Challenge reset to the entry screen.')
    );
  };

  const handleDeleteSavedData = () => {
    deleteAllChallengeData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('routeBuilder.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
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
      className={`arb-shell ${reducedMotion ? 'arb-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader polite status region */}
      <div className="arb-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonForecastNotice={scenarioPack.nonForecastNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Controls Bar */}
      <section
        className="arb-card arb-controls-bar"
        aria-label="Route builder configuration and save controls"
      >
        <div className="arb-controls-row">
          <div className="arb-control-group">
            <label htmlFor="arb-scenario-select" className="arb-label">
              {t('routeBuilder.scenarioLabel', 'Fictional Ward Corridor')}
            </label>
            <select
              id="arb-scenario-select"
              className="arb-select"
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

          <div className="arb-control-group">
            <span className="arb-label">
              {t('routeBuilder.modeLabel', 'Play Style (Untimed • Zero Competitive Pressure)')}
            </span>
            <div className="arb-mode-toggle" role="group" aria-label="Challenge mode selection">
              <button
                type="button"
                className={`arb-btn ${
                  isPracticeMode ? 'arb-btn--primary' : 'arb-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(GAME_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('routeBuilder.practiceModeBtn', 'Practice Mode (Untimed)')}
              </button>
              <button
                type="button"
                className={`arb-btn ${
                  !isPracticeMode ? 'arb-btn--primary' : 'arb-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(GAME_MODES.REFLECTION_UNTIMED)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('routeBuilder.reflectionModeBtn', 'Reflection Mode (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="arb-consent-row">
          <label className="arb-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'routeBuilder.consentLabel',
                'Save my challenge progress locally with explicit consent'
              )}{' '}
              <span className="arb-muted-text">
                ({actor?.id
                  ? t('routeBuilder.scopeSignedIn', 'Scoped to signed-in profile')
                  : t('routeBuilder.scopeGuest', 'Guest browser storage — no login required')}
                , {storageScope})
              </span>
            </span>
          </label>

          <div className="arb-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="arb-btn arb-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />
                {t('routeBuilder.resumeSavedBtn', 'Resume Saved Journey')}
              </button>
            )}
            {screenPhase === 'playing' && (
              <button
                type="button"
                className="arb-btn arb-btn--ghost"
                onClick={handleRestartStage}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('routeBuilder.restartStageBtn', 'Restart Stage')}
              </button>
            )}
            <button
              type="button"
              className="arb-btn arb-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('routeBuilder.restartAllBtn', 'Reset Challenge')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="arb-btn arb-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />
                {t('routeBuilder.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="arb-muted-text arb-inline-note" role="status">
            {loadNotice}
          </p>
        )}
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
          {/* 4-Dimension Corridor Accessibility Dashboard */}
          <section
            className="arb-card arb-dashboard"
            aria-labelledby="arb-dashboard-heading"
          >
            <div className="arb-dashboard-header">
              <div>
                <h2 id="arb-dashboard-heading" className="arb-section-title">
                  {t(
                    'routeBuilder.dashboardTitle',
                    'Corridor Accessibility Readiness (4 Dimensions)'
                  )}
                </h2>
                <p className="arb-muted-text">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)} •{' '}
                  {activeScenario.jurisdiction} • Effective: {activeScenario.effectiveDate}
                </p>
              </div>
              <div className="arb-score-chip" aria-label="Educational score summary">
                <Accessibility size={16} aria-hidden="true" />
                <span>
                  Readiness: <strong>{mapState.overallReadinessIndex}/100</strong> • Practice Points:{' '}
                  <strong>{session.score}</strong>
                  {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''}
                </span>
              </div>
            </div>

            <div className="arb-metrics-grid">
              {ACCESS_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || Accessibility;
                const value = session.metrics?.[dim] ?? 0;
                const delta = session.lastDecision?.metricDeltas?.[dim];
                return (
                  <div key={dim} className="arb-metric-tile">
                    <div className="arb-metric-tile__top">
                      <span className="arb-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="arb-metric-val">
                        {value}
                        <span className="arb-metric-unit">/100</span>
                        {typeof delta === 'number' && delta !== 0 && (
                          <span
                            className={`arb-delta ${
                              delta > 0 ? 'arb-delta--pos' : 'arb-delta--neg'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="arb-progress-track"
                      role="progressbar"
                      aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="arb-progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Map + Access-Need Journey Tester */}
          <AccessibilityRouteMap
            mapState={mapState}
            accessProfiles={scenarioPack.accessProfiles}
            profileEvaluations={profileEvaluations}
            selectedProfileId={session.selectedProfileId}
            onSelectProfile={handleProfileSelect}
            isPlainLanguage={isPlainLanguage}
            reducedMotion={reducedMotion}
            t={t}
          />

          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="arb-card arb-entry-card" aria-labelledby="arb-entry-heading">
              <div className="arb-entry-head">
                <span className="arb-pill arb-pill--accent">
                  {t('routeBuilder.entryBadge', '4-Stage Repair Briefing')}
                </span>
                <h2 id="arb-entry-heading" className="arb-hero-subtitle">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)}
                </h2>
                <p>{resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}</p>
              </div>

              {activeScenario.corridorProfile && (
                <dl className="arb-corridor-profile">
                  <div>
                    <dt>{t('routeBuilder.caseCodeLabel', 'Synthetic Case ID')}</dt>
                    <dd>{activeScenario.corridorProfile.caseCode}</dd>
                  </div>
                  <div>
                    <dt>{t('routeBuilder.lengthLabel', 'Corridor Span')}</dt>
                    <dd>{activeScenario.corridorProfile.corridorLength}</dd>
                  </div>
                  <div>
                    <dt>{t('routeBuilder.facilitiesLabel', 'Fictional Stops')}</dt>
                    <dd>{activeScenario.corridorProfile.facilitiesCount}</dd>
                  </div>
                  <div>
                    <dt>{t('routeBuilder.challengeLabel', 'Core Barriers to Fix')}</dt>
                    <dd>{activeScenario.corridorProfile.keyChallenge}</dd>
                  </div>
                </dl>
              )}

              <div className="arb-entry-actions">
                <button
                  type="button"
                  className="arb-btn arb-btn--primary arb-btn--lg"
                  onClick={handleStartFresh}
                >
                  <Play size={17} aria-hidden="true" />
                  {t('routeBuilder.startChallengeBtn', 'Start Accessibility Route Challenge')}
                </button>
                {savedSnapshot && (
                  <button
                    type="button"
                    className="arb-btn arb-btn--secondary arb-btn--lg"
                    onClick={handleResumeSaved}
                  >
                    <Save size={17} aria-hidden="true" />
                    {t('routeBuilder.resumeSavedBtn', 'Resume Saved Journey')}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* MULTI-STAGE GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <section className="arb-card arb-stage-card" aria-labelledby="arb-stage-heading">
              <nav className="arb-stepper" aria-label="Route repair stages">
                <ol className="arb-stepper-list">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`arb-step ${isCurrent ? 'is-current' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="arb-step-num" aria-hidden="true">
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <span className="arb-step-title">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="arb-stage-header">
                <div className="arb-stage-meta">
                  <span className="arb-pill arb-pill--accent">
                    <Layers size={14} aria-hidden="true" />
                    Stage {stageIndex + 1} of {orderedLevels.length}
                  </span>
                  <span className="arb-pill arb-pill--neutral">
                    {isPracticeMode
                      ? t('routeBuilder.practiceModePill', 'Practice Mode (Untimed)')
                      : t('routeBuilder.reflectionModePill', 'Reflection Mode (Untimed)')}
                  </span>
                </div>
                <h2 id="arb-stage-heading" className="arb-stage-title">
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="arb-stage-objective">
                  <strong>{t('routeBuilder.objectiveLabel', 'Stage Objective:')}</strong>{' '}
                  {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                </p>
              </div>

              {!currentNode.isTerminal ? (
                <div className="arb-decision-area">
                  <h3 className="arb-prompt-heading">
                    {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                  </h3>

                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="arb-hints-box">
                      {currentNode.hints.map((hint, hIdx) => {
                        const isRevealed =
                          isPracticeMode || session.revealedHintIds.includes(hint.id);
                        return (
                          <div key={hint.id} className="arb-hint-item">
                            {!isRevealed ? (
                              <button
                                type="button"
                                className="arb-btn arb-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('routeBuilder.revealHintBtn', 'Show Practice Hint')} #{hIdx + 1}{' '}
                                (No Penalty)
                              </button>
                            ) : (
                              <div className="arb-hint-content">
                                <HelpCircle size={16} aria-hidden="true" />
                                <div>
                                  <strong>
                                    {t('routeBuilder.hintLabel', 'Practice Hint (Zero Penalty):')}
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
                    className="arb-options-list"
                    role="group"
                    aria-label="Accessibility repair choices"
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
                          className={`arb-option-btn ${isChosen ? 'is-chosen' : ''}`}
                          onKeyDown={(e) =>
                            handleOptionKeyDown(e, idx, currentNode.options.length)
                          }
                          onClick={() => handleSelectOption(opt.id)}
                        >
                          <span className="arb-option-index" aria-hidden="true">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="arb-option-content">
                            <span className="arb-option-label">
                              {resolveTextVariant(opt.label, isPlainLanguage, t)}
                            </span>
                            {isPracticeMode && (
                              <span className="arb-option-preview">
                                Practice impact preview: Ramps{' '}
                                {opt.metricDeltas.stepFreeAccess >= 0 ? '+' : ''}
                                {opt.metricDeltas.stepFreeAccess}, Crossings{' '}
                                {opt.metricDeltas.crossingSafety >= 0 ? '+' : ''}
                                {opt.metricDeltas.crossingSafety}, Signage{' '}
                                {opt.metricDeltas.wayfindingClarity >= 0 ? '+' : ''}
                                {opt.metricDeltas.wayfindingClarity}, Rest{' '}
                                {opt.metricDeltas.restContinuity >= 0 ? '+' : ''}
                                {opt.metricDeltas.restContinuity}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="arb-stage-complete-box" role="status" aria-live="polite">
                  <CheckCircle2 size={24} aria-hidden="true" />
                  <div>
                    <h3>{t('routeBuilder.stageCompleteTitle', 'Stage Outcome Reached')}</h3>
                    <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                  </div>
                </div>
              )}

              {session.lastDecision && (
                <section
                  className="arb-feedback-panel"
                  aria-label="Decision feedback and supporting evidence"
                  aria-live="polite"
                >
                  <div className="arb-feedback-top">
                    <span
                      className={`arb-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'arb-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                        'Feedback'}
                    </span>
                    <span className="arb-feedback-points">
                      +{session.lastDecision.pointsEarned} /{' '}
                      {session.lastDecision.maxNodePoints} practice points
                    </span>
                  </div>

                  <div className="arb-feedback-block">
                    <h4>{t('routeBuilder.whyHappenedHeading', 'Why This Outcome Occurred')}</h4>
                    <p>
                      {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                    </p>
                  </div>

                  <div className="arb-feedback-preferred">
                    <div className="arb-feedback-preferred__head">
                      <ShieldCheck size={17} aria-hidden="true" />
                      <h4>
                        {session.lastDecision.chosenWasPreferred
                          ? t(
                              'routeBuilder.preferredMatchedHeading',
                              'Evidence Supporting Your Preferred Choice'
                            )
                          : t(
                              'routeBuilder.preferredCompareHeading',
                              'Preferred Accessible Repair & Supporting Evidence'
                            )}
                      </h4>
                    </div>
                    {!session.lastDecision.chosenWasPreferred &&
                      session.lastDecision.preferredOptionLabel && (
                        <p className="arb-preferred-label">
                          <strong>
                            {t('routeBuilder.preferredOptionLabel', 'Recommended Accessible Fix:')}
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
                      <div className="arb-evidence-grid">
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
                    <div className="arb-next-actions">
                      <button
                        type="button"
                        className="arb-btn arb-btn--primary arb-btn--lg"
                        onClick={handleNextStep}
                      >
                        {stageIndex >= orderedLevels.length - 1
                          ? t('routeBuilder.viewDebriefBtn', 'View Final Debrief')
                          : t('routeBuilder.nextStageBtn', 'Continue to Next Stage')}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              )}

              {currentNode.isTerminal && !session.lastDecision && (
                <div className="arb-next-actions">
                  <button
                    type="button"
                    className="arb-btn arb-btn--primary arb-btn--lg"
                    onClick={handleNextStep}
                  >
                    {stageIndex >= orderedLevels.length - 1 || allStagesComplete
                      ? t('routeBuilder.viewDebriefBtn', 'View Final Debrief')
                      : t('routeBuilder.nextStageBtn', 'Continue to Next Stage')}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="arb-card arb-debrief-card" aria-labelledby="arb-debrief-heading">
              <div className="arb-debrief-header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <span className="arb-pill arb-pill--success">
                    {t('routeBuilder.debriefBadge', 'Educational Debrief Complete')}
                  </span>
                  <h2 id="arb-debrief-heading" className="arb-stage-title">
                    {t(
                      'routeBuilder.debriefTitle',
                      'Accessible Journey Audit & Repair Reflection Summary'
                    )}
                  </h2>
                </div>
              </div>

              <div className="arb-debrief-stats">
                <div className="arb-stat-box">
                  <span className="arb-stat-label">
                    {t('routeBuilder.debriefReadinessScore', 'Corridor Readiness Index')}
                  </span>
                  <strong className="arb-stat-value">
                    {debriefSummary.mapState.overallReadinessIndex} / 100
                  </strong>
                </div>
                <div className="arb-stat-box">
                  <span className="arb-stat-label">
                    {t('routeBuilder.debriefPoints', 'Practice Decision Score')}
                  </span>
                  <strong className="arb-stat-value">
                    {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                    {debriefSummary.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="arb-stat-box">
                  <span className="arb-stat-label">
                    {t('routeBuilder.debriefProfiles', 'Access Needs Unlocked')}
                  </span>
                  <strong className="arb-stat-value">
                    {debriefSummary.fullyAccessibleProfilesCount} /{' '}
                    {debriefSummary.totalProfilesCount} profiles pass
                  </strong>
                </div>
                <div className="arb-stat-box">
                  <span className="arb-stat-label">
                    {t('routeBuilder.debriefStrongest', 'Strongest Dimension')}
                  </span>
                  <strong className="arb-stat-value">
                    {debriefSummary.strongestDimension.label} (
                    {debriefSummary.strongestDimension.value}/100)
                  </strong>
                </div>
              </div>

              <p className="arb-debrief-disclaimer">{debriefSummary.disclaimer}</p>

              <div className="arb-debrief-actions">
                <button
                  type="button"
                  className="arb-btn arb-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('routeBuilder.replayScenarioBtn', 'Replay This Corridor')}
                </button>
                <button
                  type="button"
                  className="arb-btn arb-btn--secondary"
                  onClick={handleRestartAll}
                >
                  {t('routeBuilder.backToEntryBtn', 'Back to Corridor Briefing')}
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
        t={t}
      />
    </div>
  );
}
