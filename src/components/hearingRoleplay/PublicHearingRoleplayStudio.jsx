import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  Layers,
  Leaf,
  Play,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import {
  DIMENSION_META,
  PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
  SIMULATOR_MODES,
  STAKEHOLDER_DIMENSIONS,
  STAKEHOLDER_ROLES_META,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/publicHearingRoleplaySchema';
import {
  advanceToNextStage,
  applyDecision,
  computeFairnessSummary,
  createRoleplaySession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  selectPlayerRole,
  switchMode,
  switchScenario,
  toggleEvidenceSubmission,
} from '../../services/publicHearingRoleplayEngine';
import {
  deleteAllRoleplayData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/publicHearingRoleplayStorage';
import {
  AssumptionsPanel,
  EvidenceSubmissionPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  StakeholderRoleSelector,
  StudioEmptyState,
  StudioErrorState,
  StudioLoadingState,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './HearingRoleplayBadges';

const DIMENSION_ICONS = {
  residentVoice: Users,
  officialCompliance: Building2,
  disabilityAccess: Accessibility,
  vendorLivelihood: Store,
  environmentalStewardship: Leaf,
};

const OUTCOME_BADGE_MAP = {
  fair_consensus: { label: 'Fair Consensus', className: 'phr-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'phr-pill--warning' },
  equity_imbalance: { label: 'Equity Imbalance', className: 'phr-pill--danger' },
};

export default function PublicHearingRoleplayStudio({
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
      scenarioPack.schemaVersion || PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'hearingRoleplay.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createRoleplaySession({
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
        scenarioPack.schemaVersion || PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (
      screenPhase === 'entry' &&
      session.history.length === 0 &&
      session.submittedEvidenceIds.length === 0
    ) {
      return;
    }
    const result = saveProgressWithConsent(session, { actor });
    if (result.ok) {
      setSavedSnapshot(session);
    }
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  if (loading) {
    return (
      <div className={`phr-shell ${reducedMotion ? 'phr-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <StudioLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`phr-shell ${reducedMotion ? 'phr-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <StudioErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div className={`phr-shell ${reducedMotion ? 'phr-reduced-motion' : ''}`}>
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <StudioEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div className={`phr-shell ${reducedMotion ? 'phr-reduced-motion' : ''}`}>
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <StudioErrorState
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
  const fairnessSummary = computeFairnessSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });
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
  const activeRoleMeta =
    STAKEHOLDER_ROLES_META[session.selectedRoleId] || STAKEHOLDER_ROLES_META.resident;

  const handleConsentToggle = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'hearingRoleplay.consentEnabledMsg',
          'Consent saved. Local roleplay progress will now persist for this browser profile.'
        )
      );
    } else {
      deleteAllRoleplayData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'hearingRoleplay.consentRevokedMsg',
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
      t('hearingRoleplay.scenarioSwitchedMsg', 'Switched active fictional hearing proposal.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? t(
            'hearingRoleplay.practiceModeMsg',
            'Guided Practice Mode enabled (untimed, trade-off previews on).'
          )
        : t(
            'hearingRoleplay.reflectionModeMsg',
            'Reflection Mode enabled (still untimed, no leaderboard).'
          )
    );
  };

  const handleRoleSelect = (roleId) => {
    setSession((prev) => selectPlayerRole({ session: prev, roleId }));
    const roleLabel = STAKEHOLDER_ROLES_META[roleId]?.label || roleId;
    setStatusMessage(`Lead stakeholder role set to ${roleLabel}.`);
  };

  const handleToggleEvidence = (evidenceId) => {
    setSession((prev) =>
      toggleEvidenceSubmission({
        pack: scenarioPack,
        session: prev,
        evidenceId,
      })
    );
    setStatusMessage(
      t(
        'hearingRoleplay.evidenceUpdatedMsg',
        'Updated evidence items submitted to the hearing record.'
      )
    );
  };

  const handleStartFresh = () => {
    const fresh = createRoleplaySession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      selectedRoleId: session.selectedRoleId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    setStatusMessage(
      t('hearingRoleplay.startedMsg', 'Started Stage 1 of the Public Hearing Roleplay Studio.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('hearingRoleplay.resumedMsg', 'Resumed your saved public hearing session.')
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
        'hearingRoleplay.decisionRecordedMsg',
        'Negotiation choice recorded. Review the reasoning and supporting evidence below.'
      )
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('hearingRoleplay.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t(
            'hearingRoleplay.debriefReadyMsg',
            'All stages complete. Viewing documented outcome and educational debrief.'
          )
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setStatusMessage(t('hearingRoleplay.nextStageMsg', 'Moved to the next hearing stage.'));
      }
      return;
    }
    setSession((prev) => ({ ...prev, lastDecision: null }));
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setScreenPhase('playing');
    setStatusMessage(t('hearingRoleplay.stageRestartedMsg', 'Current stage restarted cleanly.'));
  };

  const handleRestartAll = () => {
    const fresh = createRoleplaySession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      selectedRoleId: session.selectedRoleId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    if (consentGranted) {
      resetProgressOnly({ actor });
      setSavedSnapshot(null);
    }
    setStatusMessage(t('hearingRoleplay.fullResetMsg', 'Roleplay studio reset to the entry screen.'));
  };

  const handleDeleteSavedData = () => {
    deleteAllRoleplayData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('hearingRoleplay.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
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
      className={`phr-shell ${reducedMotion ? 'phr-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <div className="phr-sr-only" role="status" aria-live="polite">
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
        className="phr-card phr-controls-bar"
        aria-label="Roleplay studio configuration and save controls"
      >
        <div className="phr-controls-row">
          <div className="phr-control-group">
            <label htmlFor="phr-scenario-select" className="phr-label">
              {t('hearingRoleplay.scenarioLabel', 'Fictional Hearing Proposal')}
            </label>
            <select
              id="phr-scenario-select"
              className="phr-select"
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

          <div className="phr-control-group">
            <span className="phr-label">
              {t('hearingRoleplay.modeLabel', 'Play Style (Always Untimed • No Leaderboard)')}
            </span>
            <div className="phr-mode-toggle" role="group" aria-label="Studio mode selection">
              <button
                type="button"
                className={`phr-btn ${isPracticeMode ? 'phr-btn--primary' : 'phr-btn--ghost'}`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('hearingRoleplay.practiceModeBtn', 'Guided Practice (Untimed)')}
              </button>
              <button
                type="button"
                className={`phr-btn ${!isPracticeMode ? 'phr-btn--primary' : 'phr-btn--ghost'}`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(SIMULATOR_MODES.CHALLENGE_REFLECTION)}
              >
                <Compass size={15} aria-hidden="true" />
                {t('hearingRoleplay.reflectionModeBtn', 'Reflection Mode (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        <div className="phr-consent-row">
          <label className="phr-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              {t(
                'hearingRoleplay.consentLabel',
                'Save my hearing roleplay progress locally with explicit consent'
              )}{' '}
              <span className="phr-muted-text">
                ({actor?.id
                  ? t('hearingRoleplay.scopeSignedIn', 'Scoped to signed-in citizen profile')
                  : t('hearingRoleplay.scopeGuest', 'Guest browser storage — no account required')}
                , {storageScope})
              </span>
            </span>
          </label>

          <div className="phr-action-cluster">
            {savedSnapshot && screenPhase === 'entry' && (
              <button
                type="button"
                className="phr-btn phr-btn--secondary"
                onClick={handleResumeSaved}
              >
                <Save size={15} aria-hidden="true" />
                {t('hearingRoleplay.resumeSavedBtn', 'Resume Saved Hearing')}
              </button>
            )}
            {screenPhase === 'playing' && (
              <button
                type="button"
                className="phr-btn phr-btn--ghost"
                onClick={handleRestartStage}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('hearingRoleplay.restartStageBtn', 'Restart Stage')}
              </button>
            )}
            <button
              type="button"
              className="phr-btn phr-btn--ghost"
              onClick={handleRestartAll}
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('hearingRoleplay.restartAllBtn', 'Reset Studio')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="phr-btn phr-btn--danger-ghost"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={15} aria-hidden="true" />
                {t('hearingRoleplay.deleteSavedBtn', 'Delete Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="phr-muted-text phr-inline-note" role="status">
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
          {/* Live 5-Stakeholder Fairness Dashboard */}
          <section
            className="phr-card phr-dashboard"
            aria-labelledby="phr-dashboard-heading"
          >
            <div className="phr-dashboard-header">
              <div>
                <h2 id="phr-dashboard-heading" className="phr-section-title">
                  {t(
                    'hearingRoleplay.dashboardTitle',
                    '5-Stakeholder Fairness Balance & Equity Floor'
                  )}
                </h2>
                <p className="phr-muted-text">
                  {resolveTextVariant(activeScenario.label, isPlainLanguage, t)} •{' '}
                  {activeScenario.jurisdiction} • Lead Role:{' '}
                  <strong>
                    {isPlainLanguage ? activeRoleMeta.plainLabel : activeRoleMeta.label}
                  </strong>
                </p>
              </div>
              <div className="phr-score-chip" aria-label="Educational fairness summary">
                <Scale size={16} aria-hidden="true" />
                <span>
                  Fairness Index: <strong>{fairnessSummary.overallFairnessIndex}/100</strong> •
                  Equity Floor: <strong>{fairnessSummary.equityFloor}/100</strong> • Evidence:{' '}
                  <strong>{fairnessSummary.evidenceGroundingScore}/100</strong>
                </span>
              </div>
            </div>

            <div className="phr-metrics-grid">
              {STAKEHOLDER_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const Icon = DIMENSION_ICONS[dim] || Users;
                const value = session.metrics?.[dim] ?? 0;
                const delta = session.lastDecision?.metricDeltas?.[dim];
                const isLeadDimension = activeRoleMeta.dimension === dim;

                return (
                  <div
                    key={dim}
                    className={`phr-metric-tile ${isLeadDimension ? 'is-lead' : ''}`}
                  >
                    <div className="phr-metric-tile__top">
                      <span className="phr-metric-label">
                        <Icon size={15} aria-hidden="true" />
                        {isPlainLanguage ? meta.plainLabel : meta.label}
                      </span>
                      <span className="phr-metric-val">
                        {value}
                        <span className="phr-metric-unit">/100</span>
                        {typeof delta === 'number' && delta !== 0 && (
                          <span
                            className={`phr-delta ${
                              delta > 0 ? 'phr-delta--pos' : 'phr-delta--neg'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="phr-progress-track"
                      role="progressbar"
                      aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="phr-progress-fill"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="phr-fairness-bar-meta">
              <span className="phr-pill phr-pill--accent">{fairnessSummary.fairnessBand}</span>
              <span className="phr-muted-text">
                Submitted Evidence: {fairnessSummary.verifiedEvidenceCount} verified official
                {fairnessSummary.flaggedEvidenceCount > 0
                  ? ` • ${fairnessSummary.flaggedEvidenceCount} flagged/unverified`
                  : ''}
              </span>
              <span className="phr-pill phr-pill--neutral">
                {t('hearingRoleplay.untimedPill', 'Untimed • Non-Competitive')}
              </span>
            </div>
          </section>

          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <>
              <StakeholderRoleSelector
                selectedRoleId={session.selectedRoleId}
                onSelectRole={handleRoleSelect}
                rolePriorities={activeScenario.proposalBrief?.rolePriorities}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />

              <section className="phr-card phr-entry-card" aria-labelledby="phr-entry-heading">
                <div className="phr-entry-head">
                  <span className="phr-pill phr-pill--accent">
                    {t('hearingRoleplay.entryBadge', '4-Stage Public Hearing Briefing')}
                  </span>
                  <h2 id="phr-entry-heading" className="phr-hero-subtitle">
                    {resolveTextVariant(activeScenario.label, isPlainLanguage, t)}
                  </h2>
                  <p>{resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}</p>
                </div>

                {activeScenario.proposalBrief && (
                  <div className="phr-proposal-brief">
                    <dl className="phr-proposal-meta">
                      <div>
                        <dt>{t('hearingRoleplay.proposalCodeLabel', 'Fictional Proposal ID')}</dt>
                        <dd>{activeScenario.proposalBrief.proposalCode}</dd>
                      </div>
                      <div>
                        <dt>{t('hearingRoleplay.affectedZoneLabel', 'Affected Area')}</dt>
                        <dd>{activeScenario.proposalBrief.affectedZone}</dd>
                      </div>
                      <div>
                        <dt>{t('hearingRoleplay.timelineLabel', 'Synthetic Timeline')}</dt>
                        <dd>{activeScenario.proposalBrief.estimatedTimeline}</dd>
                      </div>
                      <div>
                        <dt>{t('hearingRoleplay.effectiveDateLabel', 'Effective Reference Date')}</dt>
                        <dd>{activeScenario.effectiveDate}</dd>
                      </div>
                    </dl>

                    <div className="phr-contested-clauses">
                      <h3>{t('hearingRoleplay.contestedClausesHeading', 'Draft Clauses Under Community Review')}</h3>
                      <ul>
                        {activeScenario.proposalBrief.contestedClauses.map((clause, idx) => (
                          <li key={idx}>{clause}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="phr-entry-actions">
                  <button
                    type="button"
                    className="phr-btn phr-btn--primary phr-btn--lg"
                    onClick={handleStartFresh}
                  >
                    <Play size={17} aria-hidden="true" />
                    {t('hearingRoleplay.startSimulationBtn', 'Open Public Hearing Session')}
                  </button>
                  {savedSnapshot && (
                    <button
                      type="button"
                      className="phr-btn phr-btn--secondary phr-btn--lg"
                      onClick={handleResumeSaved}
                    >
                      <Save size={17} aria-hidden="true" />
                      {t('hearingRoleplay.resumeSavedBtn', 'Resume Saved Hearing')}
                    </button>
                  )}
                </div>
              </section>
            </>
          )}

          {/* MULTI-STAGE GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <>
              <section className="phr-card phr-stage-card" aria-labelledby="phr-stage-heading">
                <nav className="phr-stepper" aria-label="Public hearing stages">
                  <ol className="phr-stepper-list">
                    {orderedLevels.map((lvl, idx) => {
                      const isDone = session.completedLevelIds.includes(lvl.id);
                      const isCurrent = lvl.id === currentLevel.id;
                      return (
                        <li
                          key={lvl.id}
                          className={`phr-step ${isCurrent ? 'is-current' : ''} ${
                            isDone ? 'is-done' : ''
                          }`}
                          aria-current={isCurrent ? 'step' : undefined}
                        >
                          <span className="phr-step-num" aria-hidden="true">
                            {isDone ? '✓' : idx + 1}
                          </span>
                          <span className="phr-step-title">
                            {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </nav>

                <div className="phr-stage-header">
                  <div className="phr-stage-meta">
                    <span className="phr-pill phr-pill--accent">
                      <Layers size={14} aria-hidden="true" />
                      Stage {stageIndex + 1} of {orderedLevels.length}
                    </span>
                    <span className="phr-pill phr-pill--neutral">
                      {isPracticeMode
                        ? t('hearingRoleplay.practiceModePill', 'Guided Practice Mode (Untimed)')
                        : t('hearingRoleplay.reflectionModePill', 'Reflection Mode (Untimed)')}
                    </span>
                  </div>
                  <h2 id="phr-stage-heading" className="phr-stage-title">
                    {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                  </h2>
                  <p className="phr-stage-objective">
                    <strong>{t('hearingRoleplay.objectiveLabel', 'Stage Objective:')}</strong>{' '}
                    {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                  </p>
                </div>

                {!currentNode.isTerminal ? (
                  <div className="phr-decision-area">
                    <h3 className="phr-prompt-heading">
                      {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                    </h3>

                    {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                      <div className="phr-hints-box">
                        {currentNode.hints.map((hint, hIdx) => {
                          const isRevealed =
                            isPracticeMode || session.revealedHintIds.includes(hint.id);
                          return (
                            <div key={hint.id} className="phr-hint-item">
                              {!isRevealed ? (
                                <button
                                  type="button"
                                  className="phr-btn phr-btn--ghost"
                                  onClick={() => handleRevealHint(hint.id)}
                                >
                                  <HelpCircle size={15} aria-hidden="true" />
                                  {t('hearingRoleplay.revealHintBtn', 'Show Practice Hint')} #
                                  {hIdx + 1} (No Penalty)
                                </button>
                              ) : (
                                <div className="phr-hint-content">
                                  <HelpCircle size={16} aria-hidden="true" />
                                  <div>
                                    <strong>
                                      {t(
                                        'hearingRoleplay.hintLabel',
                                        'Practice Hint (Zero Penalty):'
                                      )}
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
                      className="phr-options-list"
                      role="group"
                      aria-label="Hearing negotiation options"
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
                            className={`phr-option-btn ${isChosen ? 'is-chosen' : ''}`}
                            onKeyDown={(e) =>
                              handleOptionKeyDown(e, idx, currentNode.options.length)
                            }
                            onClick={() => handleSelectOption(opt.id)}
                          >
                            <span className="phr-option-index" aria-hidden="true">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="phr-option-content">
                              <span className="phr-option-label">
                                {resolveTextVariant(opt.label, isPlainLanguage, t)}
                              </span>
                              {isPracticeMode && (
                                <span className="phr-option-preview">
                                  Stakeholder trade-off preview: Residents{' '}
                                  {opt.metricDeltas.residentVoice >= 0 ? '+' : ''}
                                  {opt.metricDeltas.residentVoice}, Officials{' '}
                                  {opt.metricDeltas.officialCompliance >= 0 ? '+' : ''}
                                  {opt.metricDeltas.officialCompliance}, Disability{' '}
                                  {opt.metricDeltas.disabilityAccess >= 0 ? '+' : ''}
                                  {opt.metricDeltas.disabilityAccess}, Vendors{' '}
                                  {opt.metricDeltas.vendorLivelihood >= 0 ? '+' : ''}
                                  {opt.metricDeltas.vendorLivelihood}, Environment{' '}
                                  {opt.metricDeltas.environmentalStewardship >= 0 ? '+' : ''}
                                  {opt.metricDeltas.environmentalStewardship}
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="phr-stage-complete-box" role="status" aria-live="polite">
                    <CheckCircle2 size={24} aria-hidden="true" />
                    <div>
                      <h3>{t('hearingRoleplay.stageCompleteTitle', 'Stage Outcome Reached')}</h3>
                      <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                    </div>
                  </div>
                )}

                {session.lastDecision && (
                  <section
                    className="phr-feedback-panel"
                    aria-label="Negotiation feedback and supporting evidence"
                    aria-live="polite"
                  >
                    <div className="phr-feedback-top">
                      <span
                        className={`phr-pill ${
                          OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                          'phr-pill--neutral'
                        }`}
                      >
                        {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label || 'Feedback'}
                      </span>
                      <span className="phr-feedback-points">
                        +{session.lastDecision.pointsEarned} /{' '}
                        {session.lastDecision.maxNodePoints} fairness points
                      </span>
                    </div>

                    <div className="phr-feedback-block">
                      <h4>
                        {t('hearingRoleplay.whyHappenedHeading', 'Why This Outcome Occurred')}
                      </h4>
                      <p>
                        {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                      </p>
                      <p className="phr-clause-logged">
                        <strong>{t('hearingRoleplay.loggedClauseLabel', 'Logged Clause:')}</strong>{' '}
                        {resolveTextVariant(
                          session.lastDecision.outcomeClause,
                          isPlainLanguage,
                          t
                        )}
                      </p>
                    </div>

                    <div className="phr-feedback-preferred">
                      <div className="phr-feedback-preferred__head">
                        <ShieldCheck size={17} aria-hidden="true" />
                        <h4>
                          {session.lastDecision.chosenWasPreferred
                            ? t(
                                'hearingRoleplay.preferredMatchedHeading',
                                'Evidence Supporting Your Preferred Choice'
                              )
                            : t(
                                'hearingRoleplay.preferredCompareHeading',
                                'Preferred Balanced Compromise & Supporting Evidence'
                              )}
                        </h4>
                      </div>
                      {!session.lastDecision.chosenWasPreferred &&
                        session.lastDecision.preferredOptionLabel && (
                          <p className="phr-preferred-label">
                            <strong>
                              {t(
                                'hearingRoleplay.preferredOptionLabel',
                                'Recommended Balanced Option:'
                              )}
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
                        <div className="phr-evidence-grid">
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
                      <div className="phr-next-actions">
                        <button
                          type="button"
                          className="phr-btn phr-btn--primary phr-btn--lg"
                          onClick={handleNextStep}
                        >
                          {stageIndex >= orderedLevels.length - 1
                            ? t(
                                'hearingRoleplay.viewDebriefBtn',
                                'View Documented Outcome & Debrief'
                              )
                            : t('hearingRoleplay.nextStageBtn', 'Continue to Next Stage')}
                          <ArrowRight size={17} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {currentNode.isTerminal && !session.lastDecision && (
                  <div className="phr-next-actions">
                    <button
                      type="button"
                      className="phr-btn phr-btn--primary phr-btn--lg"
                      onClick={handleNextStep}
                    >
                      {stageIndex >= orderedLevels.length - 1 || allStagesComplete
                        ? t(
                            'hearingRoleplay.viewDebriefBtn',
                            'View Documented Outcome & Debrief'
                          )
                        : t('hearingRoleplay.nextStageBtn', 'Continue to Next Stage')}
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </section>

              <EvidenceSubmissionPanel
                evidenceCatalog={activeScenario.evidenceCatalog}
                submittedEvidenceIds={session.submittedEvidenceIds}
                sourcesMap={scenarioPack.sources}
                onToggleEvidence={handleToggleEvidence}
                isPlainLanguage={isPlainLanguage}
                referenceDate={effectiveRefDate}
                t={t}
              />
            </>
          )}

          {/* DEBRIEF & DOCUMENTED OUTCOME SCREEN */}
          {screenPhase === 'debrief' && (
            <section
              className="phr-card phr-debrief-card"
              aria-labelledby="phr-debrief-heading"
            >
              <div className="phr-debrief-header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <span className="phr-pill phr-pill--success">
                    {t('hearingRoleplay.debriefBadge', 'Documented Outcome Ready')}
                  </span>
                  <h2 id="phr-debrief-heading" className="phr-stage-title">
                    {t(
                      'hearingRoleplay.debriefTitle',
                      'Documented Community Decision & Fairness Debrief'
                    )}
                  </h2>
                </div>
              </div>

              <div className="phr-debrief-stats">
                <div className="phr-stat-box">
                  <span className="phr-stat-label">
                    {t('hearingRoleplay.debriefFairnessIndex', '5-Role Fairness Index')}
                  </span>
                  <strong className="phr-stat-value">
                    {debriefSummary.fairness.overallFairnessIndex} / 100
                  </strong>
                </div>
                <div className="phr-stat-box">
                  <span className="phr-stat-label">
                    {t('hearingRoleplay.debriefEquityFloor', 'Lowest Group Equity Floor')}
                  </span>
                  <strong className="phr-stat-value">
                    {debriefSummary.fairness.equityFloor} / 100
                  </strong>
                </div>
                <div className="phr-stat-box">
                  <span className="phr-stat-label">
                    {t('hearingRoleplay.debriefPoints', 'Negotiation Points')}
                  </span>
                  <strong className="phr-stat-value">
                    {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                    {debriefSummary.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="phr-stat-box">
                  <span className="phr-stat-label">
                    {t('hearingRoleplay.debriefEvidenceScore', 'Evidence Grounding')}
                  </span>
                  <strong className="phr-stat-value">
                    {debriefSummary.fairness.evidenceGroundingScore} / 100
                  </strong>
                </div>
              </div>

              {/* Documented Community Outcome Record */}
              <div className="phr-documented-outcome">
                <div className="phr-documented-outcome__head">
                  <FileText size={18} aria-hidden="true" />
                  <h3>
                    {t(
                      'hearingRoleplay.documentedRecordHeading',
                      'Documented Community Hearing Outcome Record (Educational)'
                    )}
                  </h3>
                </div>
                <p className="phr-muted-text">
                  Proposal: <strong>{debriefSummary.outcomeRecord.proposalCode}</strong> •{' '}
                  {debriefSummary.outcomeRecord.jurisdiction} • Lead Role:{' '}
                  <strong>{debriefSummary.outcomeRecord.leadRole.label}</strong>
                </p>

                <ol className="phr-clause-list">
                  {debriefSummary.outcomeRecord.agreedClauses.map((item) => (
                    <li key={`${item.levelId}-${item.nodeId}`}>
                      {resolveTextVariant(item.clause, isPlainLanguage, t)}
                    </li>
                  ))}
                </ol>
              </div>

              <p className="phr-debrief-disclaimer">{debriefSummary.disclaimer}</p>

              <div className="phr-debrief-actions">
                <button
                  type="button"
                  className="phr-btn phr-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('hearingRoleplay.replayScenarioBtn', 'Replay This Hearing Proposal')}
                </button>
                <button
                  type="button"
                  className="phr-btn phr-btn--secondary"
                  onClick={handleRestartAll}
                >
                  {t('hearingRoleplay.backToEntryBtn', 'Back to Hearing Briefing')}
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
