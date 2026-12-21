import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Globe2,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CLIMATE_PLANNER_SCHEMA_VERSION,
  GAME_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/climatePlannerSchema';
import { listClimateAdapters } from '../../services/climatePlannerAdapters';
import {
  advanceStage,
  applyStageDecision,
  clearAllPlacements,
  computePlacementSimulation,
  createPlannerSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getOrderedStages,
  getPackProvenanceSummary,
  getStageById,
  placeIntervention,
  removeIntervention,
  resolveAdaptedScenario,
  restartCurrentStage,
  restartFullScenario,
  revealHint,
  submitPlacementStage,
  switchAdapter,
  switchMode,
  switchScenario,
} from '../../services/climatePlannerEngine';
import {
  deleteAllPlannerData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../../services/climatePlannerStorage';
import {
  ConsentPrivacyBar,
  OfflineNoticeBanner,
  PlannerEmptyState,
  PlannerErrorState,
  PlannerLoadingState,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableContentState,
} from './ClimatePlannerBadges';
import WardGridPlanner from './WardGridPlanner';
import ScenarioReplayDebrief from './ScenarioReplayDebrief';

const OUTCOME_BADGES = {
  preferred_resilient: { label: 'Preferred Inclusive Choice', className: 'ctp-pill--success' },
  partial_tradeoff: { label: 'Partial Trade-Off', className: 'ctp-pill--warning' },
  maladaptation_risk: { label: 'Maladaptation / Exclusion Risk', className: 'ctp-pill--danger' },
};

export default function ClimateTownPlannerGame({
  scenarioPack,
  initialScenarioSlug = null,
  isPlainLanguage = false,
  onTogglePlainLanguage = null,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  onResetPack = null,
  actor = null,
  storage = undefined,
  t = (_key, fallback) => fallback,
  language = 'en',
  referenceDate = null,
  initialScreenPhase = 'entry',
  initialSession = null,
}) {
  const effectiveRefDate = useMemo(
    () => (referenceDate ? new Date(referenceDate) : new Date()),
    [referenceDate]
  );

  const packValidation = useMemo(() => {
    if (
      !scenarioPack ||
      !scenarioPack.scenarios ||
      Object.keys(scenarioPack.scenarios).length === 0
    ) {
      return { valid: false, isEmpty: true, errors: ['Empty scenario pack.'] };
    }
    const res = validateScenarioPack(scenarioPack);
    return { ...res, isEmpty: false };
  }, [scenarioPack]);

  const storageAvailable = useMemo(() => {
    if (storage !== undefined) return Boolean(storage);
    try {
      return typeof window !== 'undefined' && Boolean(window.localStorage);
    } catch {
      return false;
    }
  }, [storage]);

  const [consentGranted, setConsentGranted] = useState(() =>
    readStorageConsent({ storage, actor })
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || CLIMATE_PLANNER_SCHEMA_VERSION,
      { storage, actor }
    );
    return loaded.status === 'ok' ? loaded.session : null;
  });

  const [screenPhase, setScreenPhase] = useState(() =>
    initialScenarioSlug && scenarioPack?.scenarios?.[initialScenarioSlug]
      ? 'playing'
      : initialScreenPhase
  );

  const [session, setSession] = useState(() => {
    if (initialSession) return initialSession;
    return createPlannerSession({
      pack: scenarioPack,
      scenarioId: initialScenarioSlug,
      referenceDate: effectiveRefDate,
    });
  });

  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [placementMessage, setPlacementMessage] = useState('');
  const [storageStatusNote, setStorageStatusNote] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const stageHeadingRef = useRef(null);

  const adapters = useMemo(() => listClimateAdapters(), []);
  const scenariosList = useMemo(
    () => Object.values(scenarioPack?.scenarios || {}),
    [scenarioPack]
  );

  const provenanceSummary = useMemo(
    () => getPackProvenanceSummary(scenarioPack, { referenceDate: effectiveRefDate }),
    [scenarioPack, effectiveRefDate]
  );

  const adaptedResolution = useMemo(
    () => resolveAdaptedScenario(scenarioPack, session),
    [scenarioPack, session]
  );
  const activeScenario = adaptedResolution.adaptedScenario;
  const orderedStages = useMemo(() => getOrderedStages(activeScenario), [activeScenario]);
  const currentStage = useMemo(
    () => getStageById(activeScenario, session.currentStageId) || orderedStages[0] || null,
    [activeScenario, session.currentStageId, orderedStages]
  );

  const simulation = useMemo(
    () => computePlacementSimulation(scenarioPack, session),
    [scenarioPack, session]
  );

  const debrief = useMemo(
    () => getDebriefSummary(scenarioPack, session, { referenceDate: effectiveRefDate }),
    [scenarioPack, session, effectiveRefDate]
  );

  // Sync consent-gated save whenever session updates in playing phase
  useEffect(() => {
    if (screenPhase === 'playing' && consentGranted && storageAvailable) {
      const res = saveProgressWithConsent(session, { storage, actor });
      if (res.saved) {
        setSavedSnapshot(session);
      }
    }
  }, [session, screenPhase, consentGranted, storageAvailable, storage, actor]);

  // Keep selected zone valid for active scenario
  const activeZoneId = useMemo(() => {
    const zones = activeScenario?.zones || [];
    if (zones.some((z) => z.id === selectedZoneId)) return selectedZoneId;
    return zones[0]?.id || '';
  }, [activeScenario, selectedZoneId]);

  if (loading) {
    return (
      <div className={`ctp-shell ${reducedMotion ? 'ctp-reduced-motion' : ''}`}>
        <PlannerLoadingState />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`ctp-shell ${reducedMotion ? 'ctp-reduced-motion' : ''}`}>
        <PlannerErrorState message={String(error)} onRetry={onRetry} />
      </div>
    );
  }

  if (packValidation.isEmpty) {
    return (
      <div className={`ctp-shell ${reducedMotion ? 'ctp-reduced-motion' : ''}`}>
        <PlannerEmptyState onResetPack={onResetPack} />
      </div>
    );
  }

  if (!packValidation.valid) {
    return (
      <div className={`ctp-shell ${reducedMotion ? 'ctp-reduced-motion' : ''}`}>
        <PlannerErrorState
          message={`Scenario pack validation failed: ${packValidation.errors[0]}`}
          onRetry={onRetry || onResetPack}
        />
      </div>
    );
  }

  const handleToggleConsent = (nextGranted) => {
    const res = grantStorageConsent(nextGranted, { storage, actor });
    setConsentGranted(res.consentGranted);
    if (!nextGranted) {
      setSavedSnapshot(null);
      setStorageStatusNote('Consent withdrawn and local saved data removed.');
    } else {
      if (screenPhase === 'playing') {
        saveProgressWithConsent(session, { storage, actor });
        setSavedSnapshot(session);
      }
      setStorageStatusNote('Explicit consent granted. Practice progress will save locally.');
    }
  };

  const handleResetProgress = () => {
    const fresh = restartFullScenario(session, scenarioPack);
    setSession(fresh);
    setPlacementMessage('');
    if (consentGranted) {
      resetProgressOnly({ storage, actor });
      setSavedSnapshot(null);
    }
    setStorageStatusNote('Ward progress reset to baseline.');
    setLiveAnnouncement('Ward simulation reset to baseline.');
  };

  const handleDeleteAllData = () => {
    deleteAllPlannerData({ storage, actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStorageStatusNote('All saved planner progress and storage consent deleted.');
    setLiveAnnouncement('Saved planner data deleted.');
  };

  const handleStartScenario = (scenarioId) => {
    const next = switchScenario(session, scenarioPack, scenarioId);
    setSession(next);
    setPlacementMessage('');
    setScreenPhase('playing');
    setLiveAnnouncement(`Started scenario ${scenarioId}.`);
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setPlacementMessage('');
    setScreenPhase('playing');
    setLiveAnnouncement('Resumed saved practice session.');
  };

  const handleStageSelectOption = (optionId) => {
    const res = applyStageDecision(session, scenarioPack, optionId);
    if (res.error) {
      setLiveAnnouncement(res.error);
      return;
    }
    setSession(res.session);
    setLiveAnnouncement('Decision evaluated. Feedback and official evidence updated.');
  };

  const handlePlace = (zoneId, interventionId) => {
    const res = placeIntervention(session, scenarioPack, zoneId, interventionId);
    if (res.error) {
      setPlacementMessage(res.error);
      setLiveAnnouncement(res.error);
      return;
    }
    setPlacementMessage('');
    setSession(res.session);
    setLiveAnnouncement('Intervention placed on ward grid.');
  };

  const handleRemove = (zoneId, interventionId) => {
    setPlacementMessage('');
    setSession((prev) => removeIntervention(prev, zoneId, interventionId));
    setLiveAnnouncement('Intervention removed from ward zone.');
  };

  const handleLockPlacements = () => {
    const res = submitPlacementStage(session, scenarioPack);
    if (res.error) {
      setPlacementMessage(res.error);
      setLiveAnnouncement(res.error);
      return;
    }
    setPlacementMessage('');
    setSession(res.session);
    setLiveAnnouncement('Ward placement plan locked. Review trade-offs and advance when ready.');
  };

  const handleAdvance = () => {
    setPlacementMessage('');
    setSession((prev) => advanceStage(prev, scenarioPack));
    setLiveAnnouncement('Moved to next planning stage.');
    setTimeout(() => stageHeadingRef.current?.focus(), 0);
  };

  const currentStageIndex = orderedStages.findIndex((s) => s.id === currentStage?.id);
  const currentStageCompleted = currentStage
    ? session.completedStageIds?.includes(currentStage.id)
    : false;
  const isUnavailable =
    adaptedResolution.status === 'unavailable_scenario' ||
    adaptedResolution.status === 'unavailable_adapter';

  return (
    <div className={`ctp-shell ${reducedMotion ? 'ctp-reduced-motion' : ''}`}>
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Top Navigation & Mode Controls */}
      <div className="ctp-top-toolbar">
        <Link to="/learn" className="ctp-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Learning Tools</span>
        </Link>

        <div className="ctp-toolbar-controls">
          <div className="ctp-mode-group" role="group" aria-label="Simulation mode">
            <button
              type="button"
              className={`ctp-btn ctp-btn--sm ${
                session.mode === GAME_MODES.PRACTICE_UNTIMED
                  ? 'ctp-btn--primary'
                  : 'ctp-btn--secondary'
              }`}
              aria-pressed={session.mode === GAME_MODES.PRACTICE_UNTIMED}
              onClick={() => setSession((prev) => switchMode(prev, GAME_MODES.PRACTICE_UNTIMED))}
            >
              Practice Mode (Untimed)
            </button>
            <button
              type="button"
              className={`ctp-btn ctp-btn--sm ${
                session.mode === GAME_MODES.GUIDED_STUDIO
                  ? 'ctp-btn--primary'
                  : 'ctp-btn--secondary'
              }`}
              aria-pressed={session.mode === GAME_MODES.GUIDED_STUDIO}
              onClick={() => setSession((prev) => switchMode(prev, GAME_MODES.GUIDED_STUDIO))}
            >
              Guided Studio (Untimed)
            </button>
          </div>

          {typeof onTogglePlainLanguage === 'function' && (
            <button
              type="button"
              className="ctp-btn ctp-btn--secondary ctp-btn--sm"
              aria-pressed={isPlainLanguage}
              onClick={onTogglePlainLanguage}
            >
              {isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
            </button>
          )}
        </div>
      </div>

      <OfflineNoticeBanner isOnline={isOnline} />
      <SyntheticAndNonInferenceBanner
        pack={scenarioPack}
        isPlainLanguage={isPlainLanguage}
        t={t}
        language={language}
      />

      <ConsentPrivacyBar
        consentGranted={consentGranted}
        storageAvailable={storageAvailable}
        hasSavedSession={Boolean(savedSnapshot)}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleResetProgress}
        onDeleteAllData={handleDeleteAllData}
        statusNote={storageStatusNote}
      />

      {/* Localised Data Adapter Selector */}
      <section className="ctp-card ctp-adapter-bar" aria-label="Localised climate data adapter">
        <div className="ctp-adapter-bar__head">
          <h2 className="ctp-section-title">
            <Globe2 size={18} aria-hidden="true" />
            <span>Localised Climate &amp; Jurisdiction Adapter</span>
          </h2>
          <label className="ctp-adapter-select-label">
            <span className="sr-only">Choose regional climate adapter</span>
            <select
              value={session.adapterId}
              onChange={(e) => {
                setSession((prev) => switchAdapter(prev, e.target.value));
                setLiveAnnouncement(`Switched regional adapter to ${e.target.value}.`);
              }}
              aria-label="Regional climate data adapter"
              className="ctp-select"
            >
              {adapters.map((adapter) => (
                <option key={adapter.id} value={adapter.id}>
                  {resolveTextVariant(adapter.label, isPlainLanguage, t, language)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {adaptedResolution.adapter?.availability === 'available' && (
          <p className="ctp-small ctp-muted">
            <strong>{adaptedResolution.adapter.jurisdictionContext}:</strong>{' '}
            {resolveTextVariant(
              adaptedResolution.adapter.localGuidance,
              isPlainLanguage,
              t,
              language
            )}
          </p>
        )}
      </section>

      {/* Unavailable Scenario or Adapter State */}
      {isUnavailable && (
        <UnavailableContentState
          title={
            adaptedResolution.status === 'unavailable_adapter'
              ? 'Localised Climate Adapter Unavailable'
              : 'Ward Scenario Unavailable'
          }
          reason={resolveTextVariant(
            adaptedResolution.status === 'unavailable_adapter'
              ? adaptedResolution.adapter?.unavailableReason
              : activeScenario?.unavailableReason,
            isPlainLanguage,
            t,
            language
          )}
          actionLabel="Switch to Active Synthetic Ward & Adapter"
          onFallback={() => {
            const fallbackId = getDefaultAvailableScenarioId(scenarioPack);
            setSession((prev) =>
              switchAdapter(switchScenario(prev, scenarioPack, fallbackId), 'up-gangetic-plain')
            );
            setScreenPhase('playing');
          }}
        />
      )}

      {/* ENTRY SCREEN */}
      {!isUnavailable && screenPhase === 'entry' && (
        <div className="ctp-entry-layout">
          {savedSnapshot && (
            <div className="ctp-card ctp-resume-card" role="region" aria-label="Resume saved practice">
              <div>
                <h2>Resume Previous Practice Session</h2>
                <p className="ctp-muted ctp-small">
                  Saved ward: <strong>{savedSnapshot.scenarioId}</strong> • Completed stages:{' '}
                  {savedSnapshot.completedStageIds?.length || 0} • Score: {savedSnapshot.score || 0}
                </p>
              </div>
              <div className="ctp-resume-actions">
                <button
                  type="button"
                  className="ctp-btn ctp-btn--primary"
                  onClick={handleResumeSaved}
                >
                  <Play size={15} aria-hidden="true" />
                  <span>Resume Ward Plan</span>
                </button>
                <button
                  type="button"
                  className="ctp-btn ctp-btn--secondary"
                  onClick={handleResetProgress}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Start Fresh</span>
                </button>
              </div>
            </div>
          )}

          <section className="ctp-card" aria-label="Select a fictional ward scenario">
            <h2 className="ctp-section-title">
              <Compass size={18} aria-hidden="true" />
              <span>Choose a Fictional Ward Scenario to Plan</span>
            </h2>
            <p className="ctp-muted">
              Every scenario uses invented wards and budgets. Place shade, drainage, water points,
              accessible routes, and cooling spaces, then test your plan against extreme weather and
              replay every decision.
            </p>

            <div className="ctp-scenario-grid">
              {scenariosList.map((sc) => {
                const scTitle = resolveTextVariant(sc.title, isPlainLanguage, t, language);
                const scSummary = resolveTextVariant(sc.summary, isPlainLanguage, t, language);
                const isSelected = sc.id === session.scenarioId;

                return (
                  <article
                    key={sc.id}
                    className={`ctp-scenario-card ${isSelected ? 'ctp-scenario-card--selected' : ''}`}
                  >
                    <div className="ctp-scenario-card__badges">
                      <span className="ctp-pill ctp-pill--neutral">{sc.level || 'ward'}</span>
                      <span
                        className={`ctp-pill ${
                          sc.availability === 'available'
                            ? 'ctp-pill--success'
                            : 'ctp-pill--warning'
                        }`}
                      >
                        {sc.availability === 'available' ? 'Fictional Active Ward' : 'Unavailable Pilot'}
                      </span>
                    </div>
                    <h3>{scTitle}</h3>
                    <p className="ctp-small ctp-muted">{scSummary}</p>
                    {sc.availability === 'available' && (
                      <p className="ctp-small">
                        <strong>Budget:</strong> ₹{sc.budgetLakhs}L •{' '}
                        <strong>Zones:</strong> {sc.zones?.length || 0}
                      </p>
                    )}
                    <button
                      type="button"
                      className="ctp-btn ctp-btn--primary"
                      onClick={() => handleStartScenario(sc.id)}
                    >
                      <Play size={15} aria-hidden="true" />
                      <span>
                        {sc.availability === 'available'
                          ? 'Plan This Ward'
                          : 'Inspect Availability Notice'}
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          <ProvenanceAndSourcesPanel
            provenance={provenanceSummary}
            sources={scenarioPack.sources}
            referenceDate={effectiveRefDate}
          />
        </div>
      )}

      {/* ACTIVE GAMEPLAY FLOW */}
      {!isUnavailable && screenPhase === 'playing' && activeScenario && currentStage && (
        <div className="ctp-playing-layout">
          <div className="ctp-stage-header-card ctp-card">
            <div className="ctp-stage-header-card__top">
              <div>
                <span className="ctp-pill ctp-pill--accent">{activeScenario.fictionalLabel}</span>
                <h2 ref={stageHeadingRef} tabIndex={-1} className="ctp-stage-heading">
                  {resolveTextVariant(activeScenario.title, isPlainLanguage, t, language)}
                </h2>
              </div>
              <div className="ctp-stage-header-actions">
                <button
                  type="button"
                  className="ctp-btn ctp-btn--secondary ctp-btn--sm"
                  onClick={() => setScreenPhase('entry')}
                >
                  Change Ward
                </button>
                <button
                  type="button"
                  className="ctp-btn ctp-btn--secondary ctp-btn--sm"
                  onClick={() => {
                    setSession((prev) => restartCurrentStage(prev, scenarioPack));
                    setPlacementMessage('');
                    setLiveAnnouncement('Current stage restarted.');
                  }}
                >
                  Restart Stage
                </button>
              </div>
            </div>

            {/* Progress Stepper */}
            <nav aria-label="Simulation stages" className="ctp-stepper">
              {orderedStages.map((st, idx) => {
                const isActive = st.id === currentStage.id;
                const isDone = session.completedStageIds?.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    className={`ctp-step-btn ${isActive ? 'ctp-step-btn--active' : ''} ${
                      isDone ? 'ctp-step-btn--done' : ''
                    }`}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => {
                      setSession((prev) => ({ ...prev, currentStageId: st.id, lastFeedback: null }));
                    }}
                  >
                    <span className="ctp-step-num">{idx + 1}</span>
                    <span>
                      {resolveTextVariant(st.title, isPlainLanguage, t, language)}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Stage Objective + Hints */}
          {currentStage.domain !== 'debrief_replay' && (
            <section className="ctp-card ctp-stage-objective" aria-label="Current stage objective">
              <div className="ctp-stage-objective__head">
                <div>
                  <h3>
                    {resolveTextVariant(currentStage.title, isPlainLanguage, t, language)}
                  </h3>
                  <p className="ctp-muted">
                    {resolveTextVariant(currentStage.objective, isPlainLanguage, t, language)}
                  </p>
                </div>
                {Array.isArray(currentStage.hints) && currentStage.hints.length > 0 && (
                  <button
                    type="button"
                    className="ctp-btn ctp-btn--secondary ctp-btn--sm"
                    onClick={() =>
                      setSession((prev) => revealHint(prev, currentStage.hints[0].id))
                    }
                  >
                    <HelpCircle size={15} aria-hidden="true" />
                    <span>Show Practice Hint (No Penalty)</span>
                  </button>
                )}
              </div>

              {Array.isArray(currentStage.hints) &&
                currentStage.hints.some((h) => session.revealedHintIds?.includes(h.id)) && (
                  <div className="ctp-hint-box" role="note">
                    <Sparkles size={15} aria-hidden="true" />
                    <span>
                      <strong>Practice Hint: </strong>
                      {resolveTextVariant(currentStage.hints[0].text, isPlainLanguage, t, language)}
                    </span>
                  </div>
                )}
            </section>
          )}

          {/* Stage 1 & Stage 3: Branching Choice Cards */}
          {(currentStage.domain === 'hazard_audit' ||
            currentStage.domain === 'climate_stress_branch') && (
            <section className="ctp-card" aria-label="Planning decision options">
              <h3 className="ctp-section-title">Select Your Planning Decision</h3>
              <div className="ctp-options-list">
                {(currentStage.options || []).map((opt) => {
                  const historyEntry = session.history?.find(
                    (h) => h.stageId === currentStage.id
                  );
                  const isChosen = historyEntry?.choiceId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ctp-option-btn ${isChosen ? 'ctp-option-btn--chosen' : ''}`}
                      aria-pressed={isChosen}
                      onClick={() => handleStageSelectOption(opt.id)}
                    >
                      <span className="ctp-option-btn__label">
                        {resolveTextVariant(opt.label, isPlainLanguage, t, language)}
                      </span>
                      {isChosen && (
                        <span className="ctp-pill ctp-pill--accent">Selected</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Stage 2: Interactive Ward Intervention Placement Grid */}
          {currentStage.domain === 'intervention_placement' && (
            <div className="ctp-stage2-wrapper">
              <WardGridPlanner
                scenario={activeScenario}
                interventions={scenarioPack.interventions}
                placements={session.placements}
                simulation={simulation}
                selectedZoneId={activeZoneId}
                onSelectZone={(zid) => setSelectedZoneId(zid)}
                onPlaceIntervention={handlePlace}
                onRemoveIntervention={handleRemove}
                onClearAll={() => {
                  setPlacementMessage('');
                  setSession((prev) => clearAllPlacements(prev));
                }}
                placementMessage={placementMessage}
                isPlainLanguage={isPlainLanguage}
                t={t}
                language={language}
              />

              <div className="ctp-stage-footer-actions">
                <button
                  type="button"
                  className="ctp-btn ctp-btn--primary"
                  onClick={handleLockPlacements}
                >
                  <Layers size={16} aria-hidden="true" />
                  <span>Lock Ward Placement Plan &amp; Evaluate Trade-Offs</span>
                </button>
              </div>
            </div>
          )}

          {/* Immediate Decision Feedback + Preferred Answer & Supporting Official Evidence */}
          {session.lastFeedback && currentStage.domain !== 'debrief_replay' && (
            <section
              className="ctp-card ctp-feedback-panel"
              role="region"
              aria-label="Decision reasoning and official evidence"
            >
              <div className="ctp-feedback-panel__head">
                <span
                  className={`ctp-pill ${
                    OUTCOME_BADGES[session.lastFeedback.outcomeKind]?.className || 'ctp-pill--neutral'
                  }`}
                >
                  {OUTCOME_BADGES[session.lastFeedback.outcomeKind]?.label || 'Feedback'}
                </span>
                {typeof session.lastFeedback.points === 'number' && (
                  <span className="ctp-small">
                    <strong>+{session.lastFeedback.points} practice points</strong>
                  </span>
                )}
              </div>
              <h3>{session.lastFeedback.title}</h3>
              <p>
                <strong>Reasoning: </strong>
                {resolveTextVariant(session.lastFeedback.reasoning, isPlainLanguage, t, language)}
              </p>
              <p className="ctp-muted">
                <strong>Trade-Off: </strong>
                {resolveTextVariant(
                  session.lastFeedback.tradeoffSummary,
                  isPlainLanguage,
                  t,
                  language
                )}
              </p>
              {session.lastFeedback.preferredOptionLabel && (
                <p className="ctp-small">
                  <strong>Preferred Approach: </strong>
                  {resolveTextVariant(
                    session.lastFeedback.preferredOptionLabel,
                    isPlainLanguage,
                    t,
                    language
                  )}
                </p>
              )}

              {Array.isArray(session.lastFeedback.evidenceSourceIds) &&
                session.lastFeedback.evidenceSourceIds.length > 0 && (
                  <div className="ctp-inline-evidence">
                    <h4>Supporting Reference Evidence</h4>
                    <div className="ctp-sources-grid">
                      {session.lastFeedback.evidenceSourceIds
                        .map((id) => scenarioPack.sources?.[id])
                        .filter(Boolean)
                        .map((src) => (
                          <SourceReferenceCard
                            key={src.id}
                            source={src}
                            referenceDate={effectiveRefDate}
                          />
                        ))}
                    </div>
                  </div>
                )}

              {currentStageCompleted && currentStageIndex < orderedStages.length - 1 && (
                <div className="ctp-stage-footer-actions">
                  <button
                    type="button"
                    className="ctp-btn ctp-btn--primary"
                    onClick={handleAdvance}
                  >
                    <span>Continue to Next Stage</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Stage 4: Debrief & Scenario Replay */}
          {currentStage.domain === 'debrief_replay' && (
            <ScenarioReplayDebrief
              debrief={debrief}
              pack={scenarioPack}
              isPlainLanguage={isPlainLanguage}
              t={t}
              language={language}
              referenceDate={effectiveRefDate}
              onReplayFromStart={handleResetProgress}
              onSwitchToNextScenario={() => setScreenPhase('entry')}
            />
          )}
        </div>
      )}
    </div>
  );
}
