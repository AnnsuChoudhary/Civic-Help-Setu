import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  FileSearch,
  HelpCircle,
  Layers,
  MapPin,
  MessageSquare,
  Play,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  DIMENSION_META,
  PLANNING_DIMENSIONS,
  SIMULATOR_MODES,
  VENDOR_SIM_SCHEMA_VERSION,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/streetVendorSimulatorSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeLivelihoodBalanceIndex,
  createSimulationSession,
  gatherEvidence,
  getDebriefSummary,
  getDefaultAvailableUlbConfigId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  inspectDialogue,
  isSimulationComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchUlbConfig,
} from '../../services/streetVendorSimulatorEngine';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/streetVendorSimulatorStorage';
import {
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SimulatorEmptyState,
  SimulatorErrorState,
  SimulatorLoadingState,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableUlbScenarioState,
} from './VendorSimulatorBadges';

const DIMENSION_ICONS = {
  permitCompliance: ShieldCheck,
  livelihoodStability: Store,
  publicSpaceHarmony: Users,
  evictionProtection: Scale,
  incomeContinuity: TrendingUp,
};

const OUTCOME_BADGE_MAP = {
  optimal_balance: { label: 'Optimal Balance', className: 'svs-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'svs-pill--warning' },
  livelihood_strain: { label: 'Livelihood Strain', className: 'svs-pill--danger' },
};

const STAKEHOLDER_ROLE_LABELS = {
  tvc_member: 'TVC Member',
  ulb_officer: 'ULB Officer',
  vendor_union: 'Vendor Association',
  rwa_commuter: 'Commuter / Accessibility',
};

export default function StreetVendorSimulator({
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
      scenarioPack.schemaVersion || VENDOR_SIM_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || VENDOR_SIM_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'vendorSim.versionMismatchNotice',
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
  const [statusMessage, setStatusMessage] = useState('');
  const [expandedEvidenceId, setExpandedEvidenceId] = useState(null);
  const [expandedDialogueId, setExpandedDialogueId] = useState(null);

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || VENDOR_SIM_SCHEMA_VERSION,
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
      session.gatheredEvidenceIds.length === 0 &&
      session.inspectedDialogueIds.length === 0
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
      <div
        className={`svs-shell ${reducedMotion ? 'svs-reduced-motion' : ''}`}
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
        className={`svs-shell ${reducedMotion ? 'svs-reduced-motion' : ''}`}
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
          className={`svs-shell ${reducedMotion ? 'svs-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <SimulatorEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`svs-shell ${reducedMotion ? 'svs-reduced-motion' : ''}`}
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
  const ulbConfigsList = Object.values(scenarioPack.ulbConfigs || {});
  const activeUlbConfig =
    scenarioPack.ulbConfigs?.[session.ulbConfigId] || ulbConfigsList[0];
  const isUlbUnavailable = activeUlbConfig?.availability === 'unavailable';
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId);
  const hasPendingFeedback = Boolean(
    session.lastDecision && session.lastDecision.levelId === currentLevel?.id
  );
  const displayNode =
    (hasPendingFeedback
      ? getNodeById(currentLevel, session.lastDecision.nodeId)
      : null) || currentNode;
  const livelihoodIndex = computeLivelihoodBalanceIndex(session.metrics);
  const provenanceSummary = getPackProvenanceSummary(
    scenarioPack,
    effectiveRefDate,
    undefined,
    activeUlbConfig?.id
  );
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

  const nodeEvidenceItems = (displayNode?.evidenceIds || [])
    .map((id) => scenarioPack.evidenceItems?.[id])
    .filter(Boolean);
  const nodeDialogues = (displayNode?.dialogueIds || [])
    .map((id) => scenarioPack.dialogues?.[id])
    .filter(Boolean);

  const hasSubmittedCurrentNode = hasPendingFeedback;

  const handleConsentToggle = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'vendorSim.consentEnabledMsg',
          'Consent saved. Local progress will now persist for this profile.'
        )
      );
    } else {
      deleteAllSimulatorData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'vendorSim.consentRevokedMsg',
          'Consent revoked and locally saved progress cleared.'
        )
      );
    }
  };

  const handleStartFresh = () => {
    const fresh = createSimulationSession({
      pack: scenarioPack,
      ulbConfigId: isUlbUnavailable
        ? getDefaultAvailableUlbConfigId(scenarioPack)
        : session.ulbConfigId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setExpandedEvidenceId(null);
    setExpandedDialogueId(null);
    setScreenPhase('playing');
    setStatusMessage(
      t(
        'vendorSim.startedMsg',
        'Started untimed Street Vendor Livelihood Simulation.'
      )
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(isSimulationComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing');
    setStatusMessage(t('vendorSim.resumedMsg', 'Resumed saved simulator progress.'));
  };

  const handleResetAll = () => {
    resetProgressOnly({ actor });
    setSavedSnapshot(null);
    const fresh = createSimulationSession({
      pack: scenarioPack,
      ulbConfigId: session.ulbConfigId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setExpandedEvidenceId(null);
    setExpandedDialogueId(null);
    setScreenPhase('entry');
    setStatusMessage(
      t('vendorSim.resetMsg', 'Simulator progress has been reset to Stage 1.')
    );
  };

  const handleUlbChange = (nextUlbId) => {
    const next = switchUlbConfig({
      pack: scenarioPack,
      session,
      ulbConfigId: nextUlbId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setExpandedEvidenceId(null);
    setExpandedDialogueId(null);
    setStatusMessage(`Switched State/ULB configuration to ${nextUlbId}.`);
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? 'Switched to Practice Mode (Untimed, Guided Hints).'
        : 'Switched to Scenario Challenge Mode (Untimed, Non-Competitive).'
    );
  };

  const handleGatherEvidence = (evidenceId) => {
    setExpandedEvidenceId((prev) => (prev === evidenceId ? null : evidenceId));
    setSession((prev) => gatherEvidence({ session: prev, evidenceId }));
    setStatusMessage('Evidence artifact inspected and added to your case checklist.');
  };

  const handleInspectDialogue = (dialogueId) => {
    setExpandedDialogueId((prev) => (prev === dialogueId ? null : dialogueId));
    setSession((prev) => inspectDialogue({ session: prev, dialogueId }));
    setStatusMessage('Stakeholder perspective consulted.');
  };

  const handleSelectOption = (optionId) => {
    if (hasSubmittedCurrentNode) return;
    const next = applyDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setStatusMessage(
      next.lastDecision?.chosenWasPreferred
        ? 'Preferred livelihood & compliance balance recorded. Review the evidence below.'
        : 'Decision recorded. Compare your reasoning with the preferred evidence below.'
    );
  };

  const handleContinueAfterFeedback = () => {
    const lastNode = getNodeById(currentLevel, session.lastDecision?.nodeId);
    const chosenOpt = (lastNode?.options || []).find(
      (o) => o.id === session.lastDecision?.optionId
    );
    const nextNodeId = chosenOpt?.nextNodeId ?? null;

    setExpandedEvidenceId(null);
    setExpandedDialogueId(null);

    if (nextNodeId) {
      setSession((prev) => ({
        ...prev,
        lastDecision: null,
      }));
      setStatusMessage('Loaded next scenario decision.');
      return;
    }

    if (stageIndex < orderedLevels.length - 1) {
      const nextStageSession = advanceToNextStage({ pack: scenarioPack, session });
      setSession(nextStageSession);
      setStatusMessage('Advanced to next livelihood simulation stage.');
      return;
    }

    setScreenPhase('debrief');
    setStatusMessage('All 4 stages completed. Showing educational debrief.');
  };

  const handleRestartStage = () => {
    const restarted = restartCurrentStage({ pack: scenarioPack, session });
    setSession(restarted);
    setExpandedEvidenceId(null);
    setExpandedDialogueId(null);
    setStatusMessage('Restarted current stage.');
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage('Practice hint revealed (no score penalty).');
  };

  const handleOptionKeyDown = (event, index, count) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIdx = (index + 1) % count;
      optionButtonRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIdx = (index - 1 + count) % count;
      optionButtonRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div
      className={`svs-shell ${reducedMotion ? 'svs-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <div className="svs-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />
      <SyntheticAndNonInferenceBanner
        disclaimerNotice={scenarioPack.disclaimerNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {loadNotice && (
        <div className="svs-notice svs-notice--warning" role="status" aria-live="polite">
          <span>{loadNotice}</span>
        </div>
      )}

      {/* ENTRY BRIEFING SCREEN */}
      {screenPhase === 'entry' && (
        <div className="svs-stage-stack">
          <section className="svs-card svs-entry-card" aria-labelledby="svs-entry-heading">
            <div className="svs-entry-header">
              <div>
                <span className="svs-pill svs-pill--accent">
                  <Compass size={14} aria-hidden="true" />
                  {t(
                    'vendorSim.entryPill',
                    '4-Stage Untimed Livelihood & Permit Briefing'
                  )}
                </span>
                <h2 id="svs-entry-heading" className="svs-entry-title">
                  {t(
                    'vendorSim.entryHeading',
                    'Navigate Vendor Certificates, Zones, Renewals & Relocation'
                  )}
                </h2>
                <p className="svs-muted-text">
                  {t(
                    'vendorSim.entryLead',
                    'Gather case evidence, hear perspectives from TVC members, municipal officers, fellow vendors, and commuters, and weigh legal compliance against daily livelihood continuity.'
                  )}
                </p>
              </div>
              <div className="svs-mode-switch" role="group" aria-label="Simulation mode">
                <button
                  type="button"
                  className={`svs-btn ${
                    isPracticeMode ? 'svs-btn--primary' : 'svs-btn--ghost'
                  }`}
                  aria-pressed={isPracticeMode}
                  onClick={() => handleModeChange(SIMULATOR_MODES.PRACTICE_UNTIMED)}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  {t('vendorSim.practiceModeBtn', 'Practice Mode (Untimed)')}
                </button>
                <button
                  type="button"
                  className={`svs-btn ${
                    !isPracticeMode ? 'svs-btn--primary' : 'svs-btn--ghost'
                  }`}
                  aria-pressed={!isPracticeMode}
                  onClick={() => handleModeChange(SIMULATOR_MODES.GUIDED_CHALLENGE)}
                >
                  <Award size={15} aria-hidden="true" />
                  {t('vendorSim.challengeModeBtn', 'Self-Check Mode (Untimed)')}
                </button>
              </div>
            </div>

            {/* State/ULB Source Configuration Selector */}
            <div className="svs-controls-grid">
              <div className="svs-field-group">
                <label htmlFor="svs-ulb-select" className="svs-label">
                  <MapPin size={15} aria-hidden="true" />
                  {t(
                    'vendorSim.ulbSelectLabel',
                    'Select State / ULB Source Configuration (Synthetic Ward)'
                  )}
                </label>
                <select
                  id="svs-ulb-select"
                  className="svs-select"
                  value={activeUlbConfig?.id || ''}
                  onChange={(e) => handleUlbChange(e.target.value)}
                >
                  {ulbConfigsList.map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {resolveTextVariant(cfg.label, isPlainLanguage, t)}
                      {cfg.availability === 'unavailable' ? ' (Unavailable)' : ''}
                    </option>
                  ))}
                </select>
                <p className="svs-field-help">
                  {resolveTextVariant(activeUlbConfig?.summary, isPlainLanguage, t)}
                </p>
                {activeUlbConfig?.availability === 'available' && (
                  <div className="svs-ulb-meta-box">
                    <div className="svs-ulb-meta-pills">
                      <span className="svs-pill svs-pill--accent">
                        Jurisdiction: {activeUlbConfig.jurisdiction}
                      </span>
                      <span className="svs-pill svs-pill--success">
                        Effective: {activeUlbConfig.effectiveDate}
                      </span>
                    </div>
                    <p className="svs-ulb-rules-note">
                      <strong>ULB Rule Focus:</strong>{' '}
                      {resolveTextVariant(activeUlbConfig.ruleHighlights, isPlainLanguage, t)}
                    </p>
                  </div>
                )}
              </div>

              <div className="svs-consent-box">
                <div className="svs-consent-header">
                  <Save size={16} aria-hidden="true" />
                  <strong>
                    {t('vendorSim.storageTitle', 'Optional Progress Persistence')}
                  </strong>
                  <span className="svs-code-tag">Scope: {storageScope}</span>
                </div>
                <label className="svs-checkbox-label">
                  <input
                    type="checkbox"
                    checked={consentGranted}
                    onChange={(e) => handleConsentToggle(e.target.checked)}
                  />
                  <span>
                    {t(
                      'vendorSim.consentLabel',
                      'Save my synthetic simulation progress locally for this profile (no sensitive personal data stored).'
                    )}
                  </span>
                </label>
                <div className="svs-consent-actions">
                  {savedSnapshot && (
                    <button
                      type="button"
                      className="svs-btn svs-btn--secondary"
                      onClick={handleResumeSaved}
                    >
                      <Play size={15} aria-hidden="true" />
                      {t('vendorSim.resumeBtn', 'Resume Saved Progress')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="svs-btn svs-btn--ghost"
                    onClick={handleResetAll}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    {t('vendorSim.resetProgressBtn', 'Reset Progress')}
                  </button>
                  {consentGranted && (
                    <button
                      type="button"
                      className="svs-btn svs-btn--ghost"
                      onClick={() => handleConsentToggle(false)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      {t('vendorSim.deleteSavedBtn', 'Delete Saved Data')}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isUlbUnavailable ? (
              <UnavailableUlbScenarioState
                ulbConfig={activeUlbConfig}
                isPlainLanguage={isPlainLanguage}
                onSelectFallback={() =>
                  handleUlbChange(getDefaultAvailableUlbConfigId(scenarioPack))
                }
                t={t}
              />
            ) : (
              <>
                <div className="svs-stage-roadmap">
                  <h3 className="svs-subheading">
                    <Layers size={16} aria-hidden="true" />
                    {t('vendorSim.stagesOverview', '4-Stage Livelihood & Permit Journey')}
                  </h3>
                  <ol className="svs-stage-list">
                    {orderedLevels.map((lvl) => (
                      <li key={lvl.id} className="svs-stage-item">
                        <strong>{resolveTextVariant(lvl.title, isPlainLanguage, t)}</strong>
                        <p>{resolveTextVariant(lvl.objective, isPlainLanguage, t)}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="svs-entry-cta">
                  <button
                    type="button"
                    className="svs-btn svs-btn--primary svs-btn--lg"
                    onClick={handleStartFresh}
                  >
                    <Play size={18} aria-hidden="true" />
                    {t('vendorSim.startBtn', 'Start Street Vendor Livelihood Simulation')}
                  </button>
                </div>
              </>
            )}
          </section>

          <ProvenanceAndSourcesPanel
            provenanceSummary={provenanceSummary}
            referenceDate={effectiveRefDate}
            t={t}
          />
        </div>
      )}

      {/* GAMEPLAY WORKSPACE */}
      {screenPhase === 'playing' && (
        <div className="svs-stage-stack">
          {isUlbUnavailable ? (
            <UnavailableUlbScenarioState
              ulbConfig={activeUlbConfig}
              isPlainLanguage={isPlainLanguage}
              onSelectFallback={() =>
                handleUlbChange(getDefaultAvailableUlbConfigId(scenarioPack))
              }
              t={t}
            />
          ) : (
            <>
              {/* Progress & Action Bar */}
              <section className="svs-card svs-topbar" aria-label="Simulation progress">
                <div className="svs-topbar__meta">
                  <span className="svs-pill svs-pill--accent">
                    {activeUlbConfig.stateName} • {activeUlbConfig.ulbName}
                  </span>
                  <span className="svs-pill svs-pill--success">
                    {isPracticeMode ? 'Practice Mode • Untimed' : 'Self-Check Mode • Untimed'}
                  </span>
                  <span className="svs-muted-text">
                    Stage {stageIndex + 1} of {orderedLevels.length} • Score: {session.score}
                  </span>
                </div>

                <div
                  className="svs-progress-track"
                  role="progressbar"
                  aria-label="Simulation stage progress"
                  aria-valuemin={0}
                  aria-valuemax={orderedLevels.length}
                  aria-valuenow={
                    allStagesComplete ? orderedLevels.length : stageIndex + 1
                  }
                >
                  <div
                    className="svs-progress-fill"
                    style={{
                      width: `${Math.round(
                        (((allStagesComplete ? orderedLevels.length : stageIndex + 1)) /
                          Math.max(1, orderedLevels.length)) *
                          100
                      )}%`,
                    }}
                  />
                </div>

                <div className="svs-topbar__actions">
                  <button
                    type="button"
                    className="svs-btn svs-btn--ghost"
                    onClick={handleRestartStage}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    {t('vendorSim.restartStageBtn', 'Restart Stage')}
                  </button>
                  <button
                    type="button"
                    className="svs-btn svs-btn--ghost"
                    onClick={handleResetAll}
                  >
                    {t('vendorSim.backToBriefingBtn', 'Reset & Briefing')}
                  </button>
                </div>
              </section>

              {/* 5-Dimension Livelihood & Civic Balance Dashboard */}
              <section
                className="svs-card svs-metrics-card"
                aria-labelledby="svs-metrics-heading"
              >
                <div className="svs-metrics-header">
                  <h2 id="svs-metrics-heading" className="svs-section-title">
                    {t(
                      'vendorSim.metricsHeading',
                      'Livelihood, Permit & Public-Space Balance (Educational)'
                    )}
                  </h2>
                  <span className="svs-pill svs-pill--accent">
                    Livelihood Balance Index: {livelihoodIndex}/100
                  </span>
                </div>

                <div className="svs-metrics-grid">
                  {PLANNING_DIMENSIONS.map((dim) => {
                    const meta = DIMENSION_META[dim];
                    const Icon = DIMENSION_ICONS[dim] || ShieldCheck;
                    const value = session.metrics?.[dim] ?? 0;
                    const label = isPlainLanguage ? meta.plainLabel : meta.label;
                    return (
                      <div key={dim} className="svs-metric-tile">
                        <div className="svs-metric-tile__top">
                          <span className="svs-metric-tile__label">
                            <Icon size={15} aria-hidden="true" />
                            {label}
                          </span>
                          <span className="svs-metric-tile__val">{value}/100</span>
                        </div>
                        <div className="svs-meter-track" aria-hidden="true">
                          <div
                            className="svs-meter-fill"
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Case Evidence Locker + Stakeholder Dialogue Panel */}
              <div className="svs-investigation-grid">
                <section
                  className="svs-card svs-evidence-panel"
                  aria-labelledby="svs-evidence-heading"
                >
                  <div className="svs-panel-header">
                    <h2 id="svs-evidence-heading" className="svs-section-title">
                      <FileSearch size={18} aria-hidden="true" />
                      {t('vendorSim.evidenceHeading', 'Case Evidence Locker (Synthetic)')}
                    </h2>
                    <span className="svs-pill svs-pill--synthetic">
                      {session.gatheredEvidenceIds.length} gathered
                    </span>
                  </div>
                  <p className="svs-muted-text">
                    {t(
                      'vendorSim.evidenceHelp',
                      'Inspect synthetic permits, maps, and notices to uncover statutory clues before deciding.'
                    )}
                  </p>
                  <div className="svs-evidence-list">
                    {nodeEvidenceItems.map((ev) => {
                      const gathered = session.gatheredEvidenceIds.includes(ev.id);
                      const expanded = expandedEvidenceId === ev.id;
                      const linkedSource = ev.linkedSourceId
                        ? scenarioPack.sources?.[ev.linkedSourceId]
                        : null;
                      return (
                        <div
                          key={ev.id}
                          className={`svs-evidence-item ${
                            gathered ? 'svs-evidence-item--gathered' : ''
                          }`}
                        >
                          <div className="svs-evidence-item__top">
                            <div>
                              <span className="svs-code-tag">{ev.category}</span>
                              <h3 className="svs-item-title">
                                {resolveTextVariant(ev.title, isPlainLanguage, t)}
                              </h3>
                            </div>
                            <button
                              type="button"
                              className={`svs-btn ${
                                gathered ? 'svs-btn--secondary' : 'svs-btn--primary'
                              }`}
                              aria-expanded={expanded}
                              onClick={() => handleGatherEvidence(ev.id)}
                            >
                              {gathered
                                ? expanded
                                  ? 'Hide Clue'
                                  : 'Gathered ✓'
                                : 'Inspect Evidence'}
                            </button>
                          </div>
                          {(expanded || gathered) && (
                            <div className="svs-evidence-body">
                              <p>{resolveTextVariant(ev.summary, isPlainLanguage, t)}</p>
                              <p className="svs-clue-callout">
                                <strong>Clue:</strong>{' '}
                                {resolveTextVariant(ev.clueHighlight, isPlainLanguage, t)}
                              </p>
                              {linkedSource && (
                                <p className="svs-muted-text svs-source-inline">
                                  Ref: {linkedSource.title} ({linkedSource.jurisdiction},{' '}
                                  {linkedSource.effectiveDate})
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section
                  className="svs-card svs-dialogue-panel"
                  aria-labelledby="svs-dialogue-heading"
                >
                  <div className="svs-panel-header">
                    <h2 id="svs-dialogue-heading" className="svs-section-title">
                      <MessageSquare size={18} aria-hidden="true" />
                      {t('vendorSim.dialogueHeading', 'Stakeholder Dialogue')}
                    </h2>
                    <span className="svs-pill svs-pill--accent">
                      {session.inspectedDialogueIds.length} consulted
                    </span>
                  </div>
                  <p className="svs-muted-text">
                    {t(
                      'vendorSim.dialogueHelp',
                      'Hear how TVC members, municipal officers, fellow vendors, and commuters view this situation.'
                    )}
                  </p>
                  <div className="svs-dialogue-list">
                    {nodeDialogues.map((dlg) => {
                      const consulted = session.inspectedDialogueIds.includes(dlg.id);
                      const expanded = expandedDialogueId === dlg.id;
                      return (
                        <div
                          key={dlg.id}
                          className={`svs-dialogue-item ${
                            consulted ? 'svs-dialogue-item--consulted' : ''
                          }`}
                        >
                          <div className="svs-dialogue-item__top">
                            <div>
                              <span className="svs-pill svs-pill--accent">
                                {STAKEHOLDER_ROLE_LABELS[dlg.speakerRole] || dlg.speakerRole}
                              </span>
                              <h3 className="svs-item-title">{dlg.speakerName}</h3>
                              <p className="svs-muted-text">
                                {resolveTextVariant(dlg.stance, isPlainLanguage, t)}
                              </p>
                            </div>
                            <button
                              type="button"
                              className={`svs-btn ${
                                consulted ? 'svs-btn--secondary' : 'svs-btn--primary'
                              }`}
                              aria-expanded={expanded}
                              onClick={() => handleInspectDialogue(dlg.id)}
                            >
                              {consulted
                                ? expanded
                                  ? 'Hide Quote'
                                  : 'Consulted ✓'
                                : 'Hear Perspective'}
                            </button>
                          </div>
                          {(expanded || consulted) && (
                            <div className="svs-dialogue-body">
                              <blockquote className="svs-dialogue-quote">
                                {resolveTextVariant(dlg.line, isPlainLanguage, t)}
                              </blockquote>
                              <p className="svs-clue-callout">
                                <strong>Takeaway:</strong>{' '}
                                {resolveTextVariant(dlg.takeaway, isPlainLanguage, t)}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Active Decision Card */}
              {currentLevel && displayNode && (
                <section
                  className="svs-card svs-decision-card"
                  aria-labelledby="svs-node-heading"
                >
                  <div className="svs-decision-stage-meta">
                    <span className="svs-pill svs-pill--accent">
                      {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                    </span>
                    <p className="svs-muted-text">
                      <strong>Stage Objective:</strong>{' '}
                      {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                    </p>
                  </div>

                  <h2 id="svs-node-heading" className="svs-node-title">
                    {resolveTextVariant(displayNode.title, isPlainLanguage, t)}
                  </h2>
                  <p className="svs-node-prompt">
                    {resolveTextVariant(displayNode.prompt, isPlainLanguage, t)}
                  </p>

                  {/* Hints (zero penalty) */}
                  {Array.isArray(displayNode.hints) && displayNode.hints.length > 0 && (
                    <div className="svs-hints-box">
                      {displayNode.hints.map((hint) => {
                        const isRevealed =
                          isPracticeMode || session.revealedHintIds.includes(hint.id);
                        return (
                          <div key={hint.id} className="svs-hint-row">
                            {!isRevealed ? (
                              <button
                                type="button"
                                className="svs-btn svs-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('vendorSim.showHintBtn', 'Show Practice Hint (No Penalty)')}
                              </button>
                            ) : (
                              <div className="svs-hint-revealed">
                                <HelpCircle size={16} aria-hidden="true" />
                                <span>
                                  {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Options List */}
                  <div
                    className="svs-options-list"
                    role="group"
                    aria-label="Decision choices"
                  >
                    {(displayNode.options || []).map((opt, idx) => {
                      const isChosen =
                        hasSubmittedCurrentNode &&
                        session.lastDecision?.optionId === opt.id;
                      const isPreferred =
                        hasSubmittedCurrentNode &&
                        displayNode.preferredOptionId === opt.id;

                      return (
                        <button
                          key={opt.id}
                          ref={(el) => {
                            optionButtonRefs.current[idx] = el;
                          }}
                          type="button"
                          disabled={hasSubmittedCurrentNode}
                          className={`svs-option-btn ${
                            isChosen ? 'svs-option-btn--chosen' : ''
                          } ${isPreferred ? 'svs-option-btn--preferred' : ''}`}
                          onClick={() => handleSelectOption(opt.id)}
                          onKeyDown={(e) =>
                            handleOptionKeyDown(e, idx, displayNode.options.length)
                          }
                        >
                          <span className="svs-option-key">Option {idx + 1}</span>
                          <span className="svs-option-label">
                            {resolveTextVariant(opt.label, isPlainLanguage, t)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Post-Decision Feedback & Preferred-Answer Evidence */}
                  {hasSubmittedCurrentNode && session.lastDecision && (
                    <div
                      className="svs-feedback-panel"
                      role="region"
                      aria-label="Decision feedback and preferred evidence"
                    >
                      <div className="svs-feedback-header">
                        <span
                          className={`svs-pill ${
                            OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                            'svs-pill--accent'
                          }`}
                        >
                          {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                            'Recorded'}
                        </span>
                        <strong>
                          +{session.lastDecision.pointsEarned} /{' '}
                          {session.lastDecision.maxNodePoints} educational pts
                        </strong>
                      </div>

                      <div className="svs-feedback-block">
                        <h3>Your Decision Reasoning</h3>
                        <p>
                          {resolveTextVariant(
                            session.lastDecision.reasoning,
                            isPlainLanguage,
                            t
                          )}
                        </p>
                      </div>

                      <div className="svs-feedback-deltas">
                        {PLANNING_DIMENSIONS.map((dim) => {
                          const delta = session.lastDecision.metricDeltas?.[dim] ?? 0;
                          const label = isPlainLanguage
                            ? DIMENSION_META[dim].plainLabel
                            : DIMENSION_META[dim].label;
                          return (
                            <span
                              key={dim}
                              className={`svs-delta-chip ${
                                delta > 0
                                  ? 'svs-delta-chip--pos'
                                  : delta < 0
                                    ? 'svs-delta-chip--neg'
                                    : ''
                              }`}
                            >
                              {label}: {delta >= 0 ? `+${delta}` : delta}
                            </span>
                          );
                        })}
                      </div>

                      <div className="svs-feedback-preferred">
                        <h3>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {session.lastDecision.chosenWasPreferred
                            ? 'Preferred Strategy Confirmed & Supporting Evidence'
                            : 'Preferred Strategy Comparison & Supporting Evidence'}
                        </h3>
                        {session.lastDecision.preferredOptionLabel && (
                          <p className="svs-preferred-label">
                            <strong>Preferred Choice:</strong>{' '}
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

                        <div className="svs-feedback-sources">
                          {(session.lastDecision.preferredEvidenceSources || []).map((src) => (
                            <SourceReferenceCard
                              key={src.id}
                              source={src}
                              referenceDate={effectiveRefDate}
                              t={t}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="svs-feedback-next">
                        <button
                          type="button"
                          className="svs-btn svs-btn--primary"
                          onClick={handleContinueAfterFeedback}
                        >
                          <span>
                            {stageIndex === orderedLevels.length - 1 &&
                            !(
                              (displayNode.options || []).find(
                                (o) => o.id === session.lastDecision?.optionId
                              )?.nextNodeId
                            )
                              ? t('vendorSim.finishDebriefBtn', 'Finish & View Educational Debrief')
                              : t('vendorSim.continueBtn', 'Continue Livelihood Journey')}
                          </span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* DEBRIEF SCREEN */}
      {screenPhase === 'debrief' && (
        <div className="svs-stage-stack">
          <section
            className="svs-card svs-debrief-card"
            aria-labelledby="svs-debrief-heading"
          >
            <div className="svs-debrief-header">
              <div>
                <span className="svs-pill svs-pill--success">
                  <Award size={14} aria-hidden="true" />
                  {t(
                    'vendorSim.debriefBadge',
                    'Educational Debrief • Untimed & Non-Competitive'
                  )}
                </span>
                <h2 id="svs-debrief-heading" className="svs-entry-title">
                  {t(
                    'vendorSim.debriefTitle',
                    'Street Vendor Livelihood Simulation Debrief'
                  )}
                </h2>
                <p className="svs-muted-text">{debriefSummary.disclaimer}</p>
              </div>
              <div className="svs-debrief-score-box">
                <span className="svs-debrief-score-val">
                  {debriefSummary.score} / {debriefSummary.maxPossibleScore}
                </span>
                <span className="svs-muted-text">
                  Preferred choices: {debriefSummary.preferredChoicesCount} /{' '}
                  {debriefSummary.totalDecisions} ({debriefSummary.decisionAccuracyPct}%)
                </span>
              </div>
            </div>

            <div className="svs-debrief-stats-grid">
              <div className="svs-stat-card">
                <span className="svs-muted-text">Livelihood Balance Index</span>
                <strong>{debriefSummary.livelihoodIndex} / 100</strong>
              </div>
              <div className="svs-stat-card">
                <span className="svs-muted-text">Strongest Area</span>
                <strong>
                  {debriefSummary.strongestDimension.label} (
                  {debriefSummary.strongestDimension.value}/100)
                </strong>
              </div>
              <div className="svs-stat-card">
                <span className="svs-muted-text">Needs Most Attention</span>
                <strong>
                  {debriefSummary.weakestDimension.label} (
                  {debriefSummary.weakestDimension.value}/100)
                </strong>
              </div>
              <div className="svs-stat-card">
                <span className="svs-muted-text">Evidence & Stakeholders</span>
                <strong>
                  {debriefSummary.evidenceGatheredCount} evidence •{' '}
                  {debriefSummary.dialoguesConsultedCount} dialogues
                </strong>
              </div>
            </div>

            <div className="svs-history-review">
              <h3 className="svs-subheading">Decision-by-Decision Evidence Review</h3>
              <ol className="svs-history-list">
                {session.history.map((item, idx) => (
                  <li key={`${item.levelId}-${item.nodeId}-${idx}`} className="svs-history-item">
                    <div className="svs-history-item__top">
                      <strong>
                        #{idx + 1}: {resolveTextVariant(item.optionLabel, isPlainLanguage, t)}
                      </strong>
                      <span
                        className={`svs-pill ${
                          item.chosenWasPreferred
                            ? 'svs-pill--success'
                            : 'svs-pill--warning'
                        }`}
                      >
                        {item.chosenWasPreferred ? 'Preferred' : 'Alternative'}
                      </span>
                    </div>
                    <p>{resolveTextVariant(item.reasoning, isPlainLanguage, t)}</p>
                    <p className="svs-muted-text">
                      <strong>Preferred Evidence:</strong>{' '}
                      {resolveTextVariant(item.preferredEvidenceSummary, isPlainLanguage, t)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="svs-debrief-actions">
              <button
                type="button"
                className="svs-btn svs-btn--primary"
                onClick={handleStartFresh}
              >
                <RotateCcw size={16} aria-hidden="true" />
                {t('vendorSim.replayBtn', 'Replay Simulation')}
              </button>
              <button
                type="button"
                className="svs-btn svs-btn--secondary"
                onClick={handleResetAll}
              >
                {t('vendorSim.changeUlbBtn', 'Switch State / ULB Config')}
              </button>
              {consentGranted && (
                <button
                  type="button"
                  className="svs-btn svs-btn--ghost"
                  onClick={() => handleConsentToggle(false)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  {t('vendorSim.deleteSavedBtn', 'Delete Saved Data')}
                </button>
              )}
            </div>
          </section>

          <ProvenanceAndSourcesPanel
            provenanceSummary={debriefSummary.provenanceSummary}
            referenceDate={effectiveRefDate}
            t={t}
          />
        </div>
      )}
    </div>
  );
}
