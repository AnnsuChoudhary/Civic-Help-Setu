import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Award,
  Bus,
  CheckCircle2,
  Clock,
  HelpCircle,
  Layers,
  MapPin,
  Megaphone,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  TrainFront,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  DIMENSION_META,
  GAME_MODES,
  TRANSIT_RESCUE_SCHEMA_VERSION,
  TRANSIT_SCORE_DIMENSIONS,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/transitRescueSchema';
import {
  advanceTransitStage,
  applyTransitDecision,
  computeJourneySnapshot,
  createTransitSession,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getTransitDebriefSummary,
  getTransitProvenanceSummary,
  isTransitJourneyComplete,
  restartTransitStage,
  revealTransitHint,
  switchTransitMode,
  switchTransitScenario,
} from '../../services/transitRescueEngine';
import {
  deleteAllTransitData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/transitRescueStorage';
import {
  AssumptionsPanel,
  ComplaintRoutesPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  TransitEmptyState,
  TransitErrorState,
  TransitLoadingState,
  UnavailableScenarioState,
} from './TransitRescueBadges';

const DIMENSION_ICONS = {
  affordability: Wallet,
  reliability: Clock,
  inclusion: Accessibility,
};

const OUTCOME_BADGE_MAP = {
  optimal_equitable: { label: 'Optimal Equitable Route', className: 'ptr-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'ptr-pill--warning' },
  barrier_failure: { label: 'Access / Equity Barrier', className: 'ptr-pill--danger' },
};

export default function TransitNetworkRescueGame({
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
      scenarioPack.schemaVersion || TRANSIT_RESCUE_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });
  const [storageStatusMsg, setStorageStatusMsg] = useState('');

  const [session, setSession] = useState(() => {
    if (initialSession) return initialSession;
    if (!scenarioPack) return null;
    return createTransitSession({
      pack: scenarioPack,
      referenceDate: effectiveRefDate,
    });
  });

  const [screenPhase, setScreenPhase] = useState(() => {
    if (
      initialSession &&
      initialScreenPhase === 'debrief' &&
      scenarioPack &&
      isTransitJourneyComplete(scenarioPack, initialSession)
    ) {
      return 'debrief';
    }
    return initialScreenPhase;
  });

  const [showAssumptions, setShowAssumptions] = useState(true);
  const [showComplaintsGuide, setShowComplaintsGuide] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const stageHeadingRef = useRef(null);

  useEffect(() => {
    const consented = readStorageConsent({ actor });
    setConsentGranted(consented);
    if (scenarioPack && consented) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || TRANSIT_RESCUE_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    } else {
      setSavedSnapshot(null);
    }
  }, [actor, scenarioPack]);

  useEffect(() => {
    if (!consentGranted || !session || !scenarioPack) return;
    if (session.history.length > 0 || screenPhase !== 'entry') {
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) {
        setSavedSnapshot(session);
      }
    }
  }, [consentGranted, session, screenPhase, actor, scenarioPack]);

  const orderedLevels = useMemo(
    () => (scenarioPack ? getOrderedLevels(scenarioPack) : []),
    [scenarioPack]
  );

  const provenanceSummary = useMemo(
    () => (scenarioPack ? getTransitProvenanceSummary(scenarioPack, effectiveRefDate) : null),
    [scenarioPack, effectiveRefDate]
  );

  if (loading) {
    return (
      <div className={`ptr-shell ${reducedMotion ? 'ptr-reduced-motion' : ''}`} data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <TransitLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`ptr-shell ${reducedMotion ? 'ptr-reduced-motion' : ''}`} data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <TransitErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (packValidation.isEmpty) {
    return (
      <div className={`ptr-shell ${reducedMotion ? 'ptr-reduced-motion' : ''}`} data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <TransitEmptyState onReset={onResetPack} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    return (
      <div className={`ptr-shell ${reducedMotion ? 'ptr-reduced-motion' : ''}`} data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <TransitErrorState
          error={`Scenario pack validation failed: ${packValidation.errors[0]}`}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  const activeScenario = scenarioPack.scenarios?.[session?.scenarioId];
  const isScenarioUnavailable = activeScenario?.availability === 'unavailable';
  const currentLevel = getLevelById(scenarioPack, session?.currentLevelId);
  const currentNode = getNodeById(currentLevel, session?.currentNodeId);
  const currentStageIndex = orderedLevels.findIndex((l) => l.id === currentLevel?.id);
  const journeySnapshot = computeJourneySnapshot(session || {});
  const debriefSummary = getTransitDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });

  const isCurrentStageComplete =
    currentLevel && session?.completedLevelIds?.includes(currentLevel.id);
  const hasJustAnsweredCurrentNode =
    Boolean(session?.lastDecision) &&
    session?.lastDecision?.levelId === currentLevel?.id;

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      if (session) {
        saveProgressWithConsent(session, { actor });
        setSavedSnapshot(session);
      }
      setStorageStatusMsg(
        t('transitRescue.consentEnabledMsg', `Progress saving enabled for ${storageScope}.`)
      );
    } else {
      deleteAllTransitData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStorageStatusMsg(
        t('transitRescue.consentRevokedMsg', 'Saved progress deleted and storage consent withdrawn.')
      );
    }
  };

  const handleResetSavedOnly = () => {
    resetProgressOnly({ actor });
    setSavedSnapshot(null);
    const fresh = createTransitSession({
      pack: scenarioPack,
      scenarioId: session?.scenarioId,
      mode: session?.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStorageStatusMsg(t('transitRescue.progressClearedMsg', 'Saved journey progress cleared.'));
  };

  const handleStartFresh = () => {
    const fresh = createTransitSession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      mode: session?.mode || GAME_MODES.PRACTICE_UNTIMED,
      referenceDate: effectiveRefDate,
    });
    const targetScenarioId =
      activeScenario?.availability === 'available'
        ? activeScenario.id
        : getDefaultAvailableScenarioId(scenarioPack);
    const started = switchTransitScenario({
      pack: scenarioPack,
      session: fresh,
      scenarioId: targetScenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(started);
    setScreenPhase('playing');
    setLiveAnnouncement('Started Stage 1 of 4 in untimed last-mile transit planning mode.');
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    const done = isTransitJourneyComplete(scenarioPack, savedSnapshot);
    setScreenPhase(done ? 'debrief' : 'playing');
    setLiveAnnouncement('Resumed saved transit rescue journey.');
  };

  const handleScenarioSelect = (scenarioId) => {
    const next = switchTransitScenario({
      pack: scenarioPack,
      session,
      scenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setLiveAnnouncement(`Switched corridor to ${scenarioId}.`);
  };

  const handleModeSelect = (mode) => {
    const next = switchTransitMode({ session, mode });
    setSession(next);
    setLiveAnnouncement(
      mode === GAME_MODES.PRACTICE_UNTIMED
        ? 'Practice mode active: untimed with hints.'
        : 'Guided challenge active: untimed reflection mode.'
    );
  };

  const handleSelectOption = (optionId) => {
    const next = applyTransitDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    if (next.lastDecision) {
      setLiveAnnouncement(
        `Decision recorded. Earned ${next.lastDecision.pointsEarned} points. Estimated fare ₹${next.estimatedFareInr}, transfer window ${next.transferWindowMinutes} minutes.`
      );
    }
  };

  const handleRevealHint = (hintId) => {
    const next = revealTransitHint({ session, hintId });
    setSession(next);
    setLiveAnnouncement('Practice hint revealed with zero score penalty.');
  };

  const handleRestartStage = () => {
    const next = restartTransitStage({ pack: scenarioPack, session });
    setSession(next);
    setLiveAnnouncement('Current stage restarted cleanly.');
    stageHeadingRef.current?.focus?.();
  };

  const handleAdvanceOrDebrief = () => {
    if (isTransitJourneyComplete(scenarioPack, session)) {
      setScreenPhase('debrief');
      setLiveAnnouncement('All 4 stages completed. Viewing educational debrief.');
      return;
    }
    const next = advanceTransitStage({ pack: scenarioPack, session });
    setSession(next);
    setLiveAnnouncement('Advanced to next journey stage.');
    stageHeadingRef.current?.focus?.();
  };

  return (
    <div
      className={`ptr-shell ${reducedMotion ? 'ptr-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <div className="ptr-sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonForecastNotice={scenarioPack.nonForecastNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {isScenarioUnavailable && (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          onSelectFallback={() =>
            handleScenarioSelect(getDefaultAvailableScenarioId(scenarioPack))
          }
          t={t}
        />
      )}

      {screenPhase === 'entry' && !isScenarioUnavailable && (
        <section className="ptr-card ptr-entry-card" aria-labelledby="ptr-entry-heading">
          <div className="ptr-entry-header">
            <div>
              <span className="ptr-pill ptr-pill--accent">
                {t('transitRescue.entryPill', '4-Stage Route & Redressal Briefing')}
              </span>
              <h2 id="ptr-entry-heading" className="ptr-section-title">
                {t(
                  'transitRescue.entryHeading',
                  'Choose a Fictional Corridor & Untimed Mode'
                )}
              </h2>
            </div>
            <span className="ptr-meta-chip">
              {t('transitRescue.dataVersionLabel', 'Data Pack:')} v{scenarioPack.dataVersion}
            </span>
          </div>

          <div className="ptr-controls-row">
            <div className="ptr-control-group">
              <label htmlFor="ptr-scenario-select" className="ptr-label">
                {t('transitRescue.selectScenarioLabel', 'Synthetic Transit Corridor')}
              </label>
              <select
                id="ptr-scenario-select"
                className="ptr-select"
                value={session?.scenarioId || ''}
                onChange={(e) => handleScenarioSelect(e.target.value)}
              >
                {Object.values(scenarioPack.scenarios || {}).map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {resolveTextVariant(sc.label, isPlainLanguage, t)}
                    {sc.availability === 'unavailable' ? ' (Unavailable Preview)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="ptr-control-group">
              <span className="ptr-label" id="ptr-mode-label">
                {t('transitRescue.selectModeLabel', 'Gameplay Mode (Always Untimed)')}
              </span>
              <div className="ptr-mode-group" role="group" aria-labelledby="ptr-mode-label">
                <button
                  type="button"
                  className={`ptr-mode-btn ${
                    session?.mode === GAME_MODES.PRACTICE_UNTIMED ? 'is-selected' : ''
                  }`}
                  aria-pressed={session?.mode === GAME_MODES.PRACTICE_UNTIMED}
                  onClick={() => handleModeSelect(GAME_MODES.PRACTICE_UNTIMED)}
                >
                  {t('transitRescue.modePractice', 'Practice Mode (Untimed, Hints)')}
                </button>
                <button
                  type="button"
                  className={`ptr-mode-btn ${
                    session?.mode === GAME_MODES.GUIDED_CHALLENGE ? 'is-selected' : ''
                  }`}
                  aria-pressed={session?.mode === GAME_MODES.GUIDED_CHALLENGE}
                  onClick={() => handleModeSelect(GAME_MODES.GUIDED_CHALLENGE)}
                >
                  {t('transitRescue.modeChallenge', 'Guided Reflection (Untimed)')}
                </button>
              </div>
            </div>
          </div>

          {activeScenario && (
            <div className="ptr-corridor-profile">
              <div className="ptr-corridor-meta">
                <div>
                  <span className="ptr-meta-label">
                    {t('transitRescue.jurisdictionLabel', 'Corridor Scope')}
                  </span>
                  <strong>{activeScenario.jurisdiction}</strong>
                </div>
                <div>
                  <span className="ptr-meta-label">
                    {t('transitRescue.effectiveDateLabel', 'Reference Date')}
                  </span>
                  <strong>{activeScenario.effectiveDate}</strong>
                </div>
                <div>
                  <span className="ptr-meta-label">
                    {t('transitRescue.baselineFareLabel', 'Baseline Uncapped Fare')}
                  </span>
                  <strong>₹{activeScenario.baselineFareInr} one-way</strong>
                </div>
                <div>
                  <span className="ptr-meta-label">
                    {t('transitRescue.baselineTransferLabel', 'Baseline Transfer Window')}
                  </span>
                  <strong>{activeScenario.baselineTransferMinutes} min</strong>
                </div>
              </div>

              <p className="ptr-corridor-summary">
                {resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}
              </p>
              <p className="ptr-commuter-profile">
                <Accessibility size={16} aria-hidden="true" />
                <span>
                  {resolveTextVariant(activeScenario.commuterProfile, isPlainLanguage, t)}
                </span>
              </p>

              <div className="ptr-legs-strip" aria-label="Synthetic bus and metro route legs">
                {(activeScenario.transitLegs || []).map((leg) => (
                  <div key={leg.legCode} className="ptr-leg-card">
                    <div className="ptr-leg-card__top">
                      <span className="ptr-code-tag">{leg.legCode}</span>
                      <span className="ptr-leg-fare">₹{leg.baseFareInr} • {leg.scheduledMinutes}m</span>
                    </div>
                    <strong className="ptr-leg-mode">
                      {leg.mode.toLowerCase().includes('metro') ? (
                        <TrainFront size={15} aria-hidden="true" />
                      ) : (
                        <Bus size={15} aria-hidden="true" />
                      )}
                      {leg.mode}
                    </strong>
                    <span className="ptr-leg-stops">
                      {leg.fromStop} → {leg.toStop}
                    </span>
                    <span className="ptr-leg-access">{leg.accessibilityNote}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="ptr-consent-box">
            <label className="ptr-checkbox-label">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => handleToggleConsent(e.target.checked)}
              />
              <span>
                {t(
                  'transitRescue.consentToggleLabel',
                  `Save my educational route progress locally (${storageScope}) without collecting personal documents.`
                )}
              </span>
            </label>
            <div className="ptr-consent-actions">
              {savedSnapshot && (
                <button
                  type="button"
                  className="ptr-btn ptr-btn--ghost"
                  onClick={handleResetSavedOnly}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {t('transitRescue.clearSavedBtn', 'Reset Saved Progress')}
                </button>
              )}
            </div>
            {storageStatusMsg && (
              <p className="ptr-muted-text" role="status" aria-live="polite">
                {storageStatusMsg}
              </p>
            )}
          </div>

          <div className="ptr-entry-actions">
            <button
              type="button"
              className="ptr-btn ptr-btn--primary"
              onClick={handleStartFresh}
            >
              <Play size={16} aria-hidden="true" />
              {t('transitRescue.startJourneyBtn', 'Start Last-Mile Route Rescue')}
            </button>

            {savedSnapshot && (
              <button
                type="button"
                className="ptr-btn ptr-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={16} aria-hidden="true" />
                {t('transitRescue.resumeJourneyBtn', 'Resume Saved Journey')}
              </button>
            )}
          </div>
        </section>
      )}

      {screenPhase === 'playing' && !isScenarioUnavailable && currentLevel && (
        <div className="ptr-play-layout">
          {/* 4-Stage Progress Bar */}
          <nav className="ptr-card ptr-stepper" aria-label="Transit rescue journey stages">
            <div
              className="ptr-stepper-top"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={orderedLevels.length}
              aria-valuenow={Math.max(1, currentStageIndex + 1)}
              aria-label="Stage progress"
            >
              <span className="ptr-stepper-count">
                Stage {currentStageIndex + 1} of {orderedLevels.length}
              </span>
              <span className="ptr-pill ptr-pill--accent">
                {session?.mode === GAME_MODES.PRACTICE_UNTIMED
                  ? t('transitRescue.badgeUntimedPractice', 'Untimed Practice Mode')
                  : t('transitRescue.badgeUntimedReflection', 'Untimed Reflection Mode')}
              </span>
            </div>
            <ol className="ptr-stepper-list">
              {orderedLevels.map((lvl, idx) => {
                const isDone = session?.completedLevelIds?.includes(lvl.id);
                const isCurrent = lvl.id === currentLevel.id;
                return (
                  <li
                    key={lvl.id}
                    className={`ptr-step-item ${isCurrent ? 'is-current' : ''} ${
                      isDone ? 'is-done' : ''
                    }`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="ptr-step-num">{isDone ? '✓' : idx + 1}</span>
                    <span className="ptr-step-title">
                      {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* 3-Dimension Equity Dashboard & Illustrative Route Snapshot */}
          <section className="ptr-card ptr-dashboard" aria-labelledby="ptr-dashboard-heading">
            <div className="ptr-dashboard-header">
              <h2 id="ptr-dashboard-heading" className="ptr-section-title">
                <Layers size={18} aria-hidden="true" />
                {t('transitRescue.dashboardHeading', 'Route Equity & Transfer Scorecard (Synthetic)')}
              </h2>
              <span className="ptr-score-pill">
                {t('transitRescue.pointsLabel', 'Educational Points')}: {session?.score || 0} /{' '}
                {scenarioPack.scoringRubric?.totalPossiblePoints || 200}
              </span>
            </div>

            <div className="ptr-metrics-grid">
              {TRANSIT_SCORE_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || Sparkles;
                const val = journeySnapshot[dim];
                const lastDelta = session?.lastDecision?.metricDeltas?.[dim];
                return (
                  <div key={dim} className="ptr-metric-tile">
                    <div className="ptr-metric-tile__head">
                      <span className="ptr-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="ptr-metric-val">
                        {val}/100
                        {typeof lastDelta === 'number' && lastDelta !== 0 && (
                          <span
                            className={`ptr-delta ${
                              lastDelta > 0 ? 'ptr-delta--pos' : 'ptr-delta--neg'
                            }`}
                          >
                            {lastDelta > 0 ? `+${lastDelta}` : lastDelta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="ptr-meter-track" aria-hidden="true">
                      <div className="ptr-meter-fill" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ptr-ops-strip">
              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.estimatedFareLabel', 'Illustrative One-Way Fare')}
                </span>
                <strong className="ptr-ops-val">₹{journeySnapshot.estimatedFareInr}</strong>
                <span className="ptr-muted-text">
                  {journeySnapshot.estimatedFareInr <= 40
                    ? t('transitRescue.fareWithinBudget', 'Within ₹40 target budget')
                    : t('transitRescue.fareOverBudget', 'Exceeds ₹40 target budget')}
                </span>
              </div>

              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.transferWindowLabel', 'Transfer Buffer Window')}
                </span>
                <strong className="ptr-ops-val">
                  {journeySnapshot.transferWindowMinutes} min
                </strong>
                <span className="ptr-muted-text">{journeySnapshot.transferSafetyStatus}</span>
              </div>

              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.equityBalanceLabel', 'Equity Balance Index')}
                </span>
                <strong className="ptr-ops-val">{journeySnapshot.equityBalanceIndex} / 100</strong>
                <span className="ptr-muted-text">
                  {t('transitRescue.illustrativeOnlyNote', 'Illustrative educational index')}
                </span>
              </div>
            </div>
          </section>

          {/* Active Stage Decision Card */}
          <section className="ptr-card ptr-stage-card" aria-labelledby="ptr-stage-heading">
            <div className="ptr-stage-header">
              <div>
                <h2
                  id="ptr-stage-heading"
                  ref={stageHeadingRef}
                  tabIndex={-1}
                  className="ptr-section-title"
                >
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="ptr-stage-objective">
                  {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                </p>
              </div>
              <div className="ptr-stage-actions">
                <button
                  type="button"
                  className="ptr-btn ptr-btn--ghost"
                  onClick={() => setShowComplaintsGuide((prev) => !prev)}
                  aria-expanded={showComplaintsGuide}
                >
                  <Megaphone size={15} aria-hidden="true" />
                  {showComplaintsGuide
                    ? t('transitRescue.hideComplaintGuideBtn', 'Hide Complaint Routes')
                    : t('transitRescue.showComplaintGuideBtn', 'View Complaint Routes')}
                </button>
                <button
                  type="button"
                  className="ptr-btn ptr-btn--ghost"
                  onClick={handleRestartStage}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  {t('transitRescue.restartStageBtn', 'Restart Stage')}
                </button>
              </div>
            </div>

            {showComplaintsGuide && (
              <ComplaintRoutesPanel
                complaintRoutes={scenarioPack.complaintRoutes}
                sourcesMap={scenarioPack.sources}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            )}

            {currentNode && !isCurrentStageComplete && !hasJustAnsweredCurrentNode && (
              <div className="ptr-node-body">
                <p className="ptr-node-prompt">
                  {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                </p>

                {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                  <div className="ptr-hint-box">
                    {currentNode.hints.map((hint) => {
                      const revealed = session?.revealedHintIds?.includes(hint.id);
                      return (
                        <div key={hint.id}>
                          {!revealed ? (
                            <button
                              type="button"
                              className="ptr-btn ptr-btn--ghost"
                              onClick={() => handleRevealHint(hint.id)}
                            >
                              <HelpCircle size={15} aria-hidden="true" />
                              {t('transitRescue.revealHintBtn', 'Show Practice Hint (Zero Penalty)')}
                            </button>
                          ) : (
                            <div className="ptr-hint-revealed" role="note">
                              <strong>
                                {t('transitRescue.hintPrefix', 'Practice Hint (Zero Penalty):')}
                              </strong>{' '}
                              {resolveTextVariant(hint.text, isPlainLanguage, t)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="ptr-options-list" role="group" aria-label="Route planning choices">
                  {(currentNode.options || []).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="ptr-option-btn"
                      onClick={() => handleSelectOption(opt.id)}
                    >
                      <span className="ptr-option-label">
                        {resolveTextVariant(opt.label, isPlainLanguage, t)}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {session?.lastDecision &&
              session.lastDecision.levelId === currentLevel.id && (
                <div className="ptr-feedback-panel" role="status" aria-live="polite">
                  <div className="ptr-feedback-head">
                    <span
                      className={`ptr-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'ptr-pill--accent'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                        'Decision Evaluated'}
                    </span>
                    <span className="ptr-score-pill">
                      +{session.lastDecision.pointsEarned} / {session.lastDecision.maxNodePoints}{' '}
                      pts
                    </span>
                  </div>

                  <div className="ptr-feedback-block">
                    <h3>{t('transitRescue.whyOutcomeHeading', 'Why This Outcome Occurred')}</h3>
                    <p>
                      {resolveTextVariant(
                        session.lastDecision.reasoning,
                        isPlainLanguage,
                        t
                      )}
                    </p>
                  </div>

                  <div className="ptr-feedback-block ptr-feedback-block--preferred">
                    <h3>
                      {session.lastDecision.chosenWasPreferred
                        ? t(
                            'transitRescue.evidencePreferredChosen',
                            'Evidence Supporting Your Preferred Choice'
                          )
                        : t(
                            'transitRescue.evidencePreferredAlt',
                            'Preferred Equitable Choice & Supporting Evidence'
                          )}
                    </h3>
                    {!session.lastDecision.chosenWasPreferred &&
                      session.lastDecision.preferredOptionLabel && (
                        <p className="ptr-preferred-callout">
                          <strong>Preferred option:</strong>{' '}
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
                  </div>

                  {Array.isArray(session.lastDecision.preferredEvidenceSources) &&
                    session.lastDecision.preferredEvidenceSources.length > 0 && (
                      <div className="ptr-feedback-sources">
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

                  <div className="ptr-next-actions">
                    {!isCurrentStageComplete && currentNode && !currentNode.isTerminal ? (
                      <button
                        type="button"
                        className="ptr-btn ptr-btn--primary"
                        onClick={() =>
                          setSession((prev) => ({ ...prev, lastDecision: null }))
                        }
                      >
                        {t('transitRescue.continueStageBtn', 'Continue Stage')}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ptr-btn ptr-btn--primary"
                        onClick={handleAdvanceOrDebrief}
                      >
                        {isTransitJourneyComplete(scenarioPack, session)
                          ? t('transitRescue.viewDebriefBtn', 'Complete & View Debrief')
                          : t('transitRescue.nextStageBtn', 'Advance to Next Stage')}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )}
          </section>
        </div>
      )}

      {screenPhase === 'debrief' && (
        <section className="ptr-debrief-stack" aria-labelledby="ptr-debrief-heading">
          <div className="ptr-card ptr-debrief-hero">
            <div className="ptr-debrief-top">
              <span className="ptr-pill ptr-pill--success">
                <Award size={15} aria-hidden="true" />
                {t('transitRescue.debriefBadge', 'Educational Debrief Complete')}
              </span>
              <span className="ptr-score-pill">
                {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                {debriefSummary.decisionAccuracyPct}%)
              </span>
            </div>

            <h2 id="ptr-debrief-heading" className="ptr-section-title">
              {t(
                'transitRescue.debriefTitle',
                'Last-Mile Equity & Complaint Readiness Reflection'
              )}
            </h2>
            <p className="ptr-muted-text">{debriefSummary.disclaimer}</p>

            <div className="ptr-debrief-stats">
              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.preferredAlignment', 'Preferred Route Choices')}
                </span>
                <strong className="ptr-ops-val">
                  {debriefSummary.preferredChoicesCount} / {debriefSummary.totalDecisions}
                </strong>
              </div>
              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.finalFareLabel', 'Final Illustrative Fare')}
                </span>
                <strong className="ptr-ops-val">
                  ₹{debriefSummary.journeySnapshot.estimatedFareInr}
                </strong>
              </div>
              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.finalTransferLabel', 'Final Transfer Buffer')}
                </span>
                <strong className="ptr-ops-val">
                  {debriefSummary.journeySnapshot.transferWindowMinutes} min
                </strong>
              </div>
              <div className="ptr-ops-tile">
                <span className="ptr-meta-label">
                  {t('transitRescue.strongestDimLabel', 'Strongest Equity Area')}
                </span>
                <strong className="ptr-ops-val">
                  {debriefSummary.strongestDimension.label} (
                  {debriefSummary.strongestDimension.value}/100)
                </strong>
              </div>
            </div>

            <div className="ptr-debrief-actions">
              <button
                type="button"
                className="ptr-btn ptr-btn--primary"
                onClick={() => {
                  const replayed = createTransitSession({
                    pack: scenarioPack,
                    scenarioId: session?.scenarioId,
                    mode: session?.mode,
                    referenceDate: effectiveRefDate,
                  });
                  setSession(replayed);
                  setScreenPhase('playing');
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                {t('transitRescue.replayCorridorBtn', 'Replay This Corridor Scenario')}
              </button>
              <button
                type="button"
                className="ptr-btn ptr-btn--secondary"
                onClick={() => setScreenPhase('entry')}
              >
                <MapPin size={16} aria-hidden="true" />
                {t('transitRescue.backToBriefingBtn', 'Return to Corridor Briefing')}
              </button>
              {consentGranted && (
                <button
                  type="button"
                  className="ptr-btn ptr-btn--ghost"
                  onClick={handleResetSavedOnly}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {t('transitRescue.resetSavedBtn', 'Clear Saved Progress')}
                </button>
              )}
            </div>
          </div>

          {/* Decision Trace */}
          <section className="ptr-card" aria-labelledby="ptr-trace-heading">
            <h2 id="ptr-trace-heading" className="ptr-section-title">
              <CheckCircle2 size={18} aria-hidden="true" />
              {t('transitRescue.decisionTraceTitle', 'Stage-by-Stage Route Decisions')}
            </h2>
            <ol className="ptr-trace-list">
              {(session?.history || []).map((entry, idx) => (
                <li key={`${entry.levelId}-${entry.nodeId}-${idx}`} className="ptr-trace-item">
                  <div className="ptr-trace-top">
                    <strong>
                      {idx + 1}. {resolveTextVariant(entry.optionLabel, isPlainLanguage, t)}
                    </strong>
                    <span
                      className={`ptr-pill ${
                        OUTCOME_BADGE_MAP[entry.outcomeKind]?.className || 'ptr-pill--accent'
                      }`}
                    >
                      +{entry.pointsEarned} pts
                    </span>
                  </div>
                  <p className="ptr-muted-text">
                    {resolveTextVariant(entry.reasoning, isPlainLanguage, t)}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <ComplaintRoutesPanel
            complaintRoutes={scenarioPack.complaintRoutes}
            sourcesMap={scenarioPack.sources}
            isPlainLanguage={isPlainLanguage}
            t={t}
          />
        </section>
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
