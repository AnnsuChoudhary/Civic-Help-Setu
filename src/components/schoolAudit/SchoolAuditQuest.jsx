import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Droplets,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DIMENSION_META,
  INSPECTION_DIMENSIONS,
  QUEST_MODES,
  SCHOOL_AUDIT_SCHEMA_VERSION,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/schoolAuditSchema';
import {
  advanceToNextStage,
  applyAuditDecision,
  buildStructuredObservationReport,
  computeOverallReadinessIndex,
  createAuditSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isAuditComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../../services/schoolAuditEngine';
import {
  deleteAllQuestData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/schoolAuditStorage';
import {
  ComplaintChannelsPanel,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  QuestEmptyState,
  QuestErrorState,
  QuestLoadingState,
  SourceReferenceCard,
  StructuredObservationReportCard,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './SchoolAuditBadges';

const DIMENSION_ICONS = {
  toilets: ShieldCheck,
  drinkingWater: Droplets,
  accessibility: Accessibility,
  safety: ShieldAlert,
  learningResources: BookOpen,
};

const OUTCOME_BADGE_MAP = {
  actionable_evidence: { label: 'Actionable Evidence', className: 'saq-pill--success' },
  partial_observation: { label: 'Partial Observation', className: 'saq-pill--warning' },
  weak_or_misrouted: { label: 'Weak or Misrouted', className: 'saq-pill--danger' },
};

export default function SchoolAuditQuest({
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
      scenarioPack.schemaVersion || SCHOOL_AUDIT_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || SCHOOL_AUDIT_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'schoolAudit.versionMismatchNotice',
        'Previously saved progress belonged to an older quest or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createAuditSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [statusMessage, setStatusMessage] = useState('');
  const [copyNotice, setCopyNotice] = useState('');

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || SCHOOL_AUDIT_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  const orderedLevels = useMemo(() => getOrderedLevels(scenarioPack), [scenarioPack]);
  const provenanceSummary = useMemo(
    () => (scenarioPack ? getPackProvenanceSummary(scenarioPack, effectiveRefDate) : null),
    [scenarioPack, effectiveRefDate]
  );

  if (loading) {
    return (
      <div
        className={`saq-shell ${reducedMotion ? 'saq-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <QuestLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`saq-shell ${reducedMotion ? 'saq-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <QuestErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    return (
      <div
        className={`saq-shell ${reducedMotion ? 'saq-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        {packValidation.isEmpty ? (
          <QuestEmptyState onResetPack={onResetPack} t={t} />
        ) : (
          <QuestErrorState
            error={packValidation.errors[0] || 'Invalid school audit scenario pack.'}
            onRetry={onResetPack}
            t={t}
          />
        )}
      </div>
    );
  }

  const activeScenario = scenarioPack.scenarios[session.scenarioId];
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentLevelIndex = orderedLevels.findIndex((lvl) => lvl.id === currentLevel?.id);
  const currentNode = currentLevel ? getNodeById(currentLevel, session.currentNodeId) : null;
  const isStageDone = Boolean(session.lastDecision?.stageCompleted || !currentNode);
  const questComplete = isAuditComplete(scenarioPack, session);
  const readinessIndex = computeOverallReadinessIndex(session.metrics);
  const liveReport = buildStructuredObservationReport({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });
  const debrief = getDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });

  const persistIfConsented = (nextSession) => {
    if (!consentGranted) return;
    const saved = saveProgressWithConsent(nextSession, { actor });
    if (saved.ok) {
      setSavedSnapshot(nextSession);
    }
  };

  const handleToggleConsent = () => {
    if (consentGranted) {
      deleteAllQuestData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t('schoolAudit.consentRevoked', 'Saved quest progress erased and consent revoked.')
      );
    } else {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const saved = saveProgressWithConsent(session, { actor });
      if (saved.ok) {
        setSavedSnapshot(session);
      }
      setStatusMessage(
        t(
          'schoolAudit.consentGranted',
          'Progress saving enabled for this browser profile with zero personal data.'
        )
      );
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly({ actor });
    setSavedSnapshot(null);
    const fresh = createAuditSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStatusMessage(t('schoolAudit.progressReset', 'Quest progress has been reset cleanly.'));
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(isAuditComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing');
    setStatusMessage(t('schoolAudit.resumedNotice', 'Resumed your saved school inspection quest.'));
  };

  const handleStartNew = () => {
    const fresh = createAuditSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    persistIfConsented(fresh);
    setStatusMessage(t('schoolAudit.startedNotice', 'Started Zone 1 of the school audit quest.'));
  };

  const handleScenarioChange = (scenarioId) => {
    const next = switchScenario({
      pack: scenarioPack,
      session,
      scenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setStatusMessage(t('schoolAudit.scenarioChanged', 'Switched fictional school context.'));
  };

  const handleModeChange = (mode) => {
    const next = switchMode({ session, mode });
    setSession(next);
    persistIfConsented(next);
    setStatusMessage(
      mode === QUEST_MODES.PRACTICE_UNTIMED
        ? t('schoolAudit.modePracticeNotice', 'Practice mode enabled (untimed, zero-penalty hints).')
        : t('schoolAudit.modeDrillNotice', 'Structured Audit Drill enabled (untimed, evidence focus).')
    );
  };

  const handleSelectOption = (optionId) => {
    const next = applyAuditDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    persistIfConsented(next);
    const chosen = next.lastDecision?.option;
    if (chosen) {
      setStatusMessage(
        `${resolveTextVariant(chosen.label, isPlainLanguage, t)} — ${resolveTextVariant(
          chosen.reasoning,
          isPlainLanguage,
          t
        )}`
      );
    }
  };

  const handleAdvance = () => {
    if (questComplete) {
      setScreenPhase('debrief');
      setStatusMessage(
        t('schoolAudit.debriefReady', 'All 5 inspection zones complete. Reviewing your observation report.')
      );
      return;
    }
    const next = advanceToNextStage({ pack: scenarioPack, session });
    setSession(next);
    persistIfConsented(next);
    setStatusMessage(t('schoolAudit.nextStageNotice', 'Advanced to next inspection zone.'));
  };

  const handleRestartStage = () => {
    const next = restartCurrentStage({ pack: scenarioPack, session });
    setSession(next);
    persistIfConsented(next);
    setStatusMessage(
      t('schoolAudit.stageRestarted', 'Current inspection zone reset to its starting state.')
    );
  };

  const handleRevealHint = (hintId) => {
    const next = revealHint({ session, hintId });
    setSession(next);
    persistIfConsented(next);
    setStatusMessage(t('schoolAudit.hintRevealed', 'Practice hint shown with zero score penalty.'));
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

  const handleCopySafeJson = async () => {
    const payload = JSON.stringify(liveReport, null, 2);
    try {
      if (globalThis.navigator?.clipboard?.writeText) {
        await globalThis.navigator.clipboard.writeText(payload);
      }
      setCopyNotice(
        t(
          'schoolAudit.copiedReportNotice',
          'Copied synthetic child-safe observation report JSON to clipboard.'
        )
      );
    } catch {
      setCopyNotice(
        t(
          'schoolAudit.copyFallbackNotice',
          'Clipboard unavailable in this browser context; report stays visible above.'
        )
      );
    }
  };

  const completedCount = session.completedLevelIds?.length || 0;
  const progressPct =
    orderedLevels.length > 0
      ? Math.round((completedCount / orderedLevels.length) * 100)
      : 0;

  return (
    <div
      className={`saq-shell ${reducedMotion ? 'saq-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <OfflineNoticeBanner isOnline={isOnline} t={t} />
      <SyntheticAndNonInferenceBanner
        childSafetyNotice={scenarioPack.childSafetyNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {loadNotice && (
        <div className="saq-notice saq-notice--warning" role="status">
          <div className="saq-notice__body">{loadNotice}</div>
        </div>
      )}

      <div className="saq-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {/* Consent & Persistence Control Bar */}
      <section className="saq-card saq-consent-bar" aria-label="Progress storage and reset controls">
        <div className="saq-consent-row">
          <div className="saq-consent-info">
            <Save size={16} aria-hidden="true" />
            <span>
              <strong>{t('schoolAudit.storageLabel', 'Progress Storage')}:</strong>{' '}
              {consentGranted
                ? `${t('schoolAudit.storageEnabled', 'Enabled (Consent Granted)')} • Scope: ${storageScope}`
                : t(
                    'schoolAudit.storageDisabled',
                    'Off by default (grant consent to save and resume across reloads)'
                  )}
            </span>
          </div>
          <div className="saq-action-cluster">
            <button
              type="button"
              className="saq-btn saq-btn--ghost"
              aria-pressed={consentGranted}
              onClick={handleToggleConsent}
            >
              {consentGranted
                ? t('schoolAudit.revokeConsentBtn', 'Delete Saved Data & Turn Off')
                : t('schoolAudit.grantConsentBtn', 'Allow Local Progress Save')}
            </button>
            <button
              type="button"
              className="saq-btn saq-btn--ghost"
              onClick={handleResetProgress}
            >
              <Trash2 size={15} aria-hidden="true" />
              {t('schoolAudit.resetProgressBtn', 'Reset Quest')}
            </button>
          </div>
        </div>
      </section>

      {/* Scenario & Mode Controls */}
      <section className="saq-card saq-controls-card" aria-label="School context and practice mode">
        <div className="saq-controls-row">
          <div className="saq-control-group">
            <label htmlFor="saq-scenario-select" className="saq-field-label">
              {t('schoolAudit.scenarioSelectLabel', 'Fictional School Sample')}
            </label>
            <select
              id="saq-scenario-select"
              className="saq-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {Object.values(scenarioPack.scenarios).map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {resolveTextVariant(sc.title, isPlainLanguage, t)}
                </option>
              ))}
            </select>
          </div>

          <div className="saq-control-group">
            <span className="saq-field-label">
              {t('schoolAudit.modeSelectLabel', 'Quest Mode (Always Untimed)')}
            </span>
            <div className="saq-mode-pills" role="group" aria-label="Quest mode">
              <button
                type="button"
                className={`saq-btn ${
                  session.mode === QUEST_MODES.PRACTICE_UNTIMED
                    ? 'saq-btn--primary'
                    : 'saq-btn--ghost'
                }`}
                aria-pressed={session.mode === QUEST_MODES.PRACTICE_UNTIMED}
                onClick={() => handleModeChange(QUEST_MODES.PRACTICE_UNTIMED)}
              >
                {t('schoolAudit.practiceModeBtn', 'Practice Mode (Hints & Reflection)')}
              </button>
              <button
                type="button"
                className={`saq-btn ${
                  session.mode === QUEST_MODES.STRUCTURED_AUDIT
                    ? 'saq-btn--primary'
                    : 'saq-btn--ghost'
                }`}
                aria-pressed={session.mode === QUEST_MODES.STRUCTURED_AUDIT}
                onClick={() => handleModeChange(QUEST_MODES.STRUCTURED_AUDIT)}
              >
                {t('schoolAudit.auditDrillBtn', 'Structured Audit Drill (Untimed)')}
              </button>
            </div>
          </div>
        </div>

        {activeScenario && (
          <div className="saq-school-profile">
            <p className="saq-school-profile__desc">
              {resolveTextVariant(activeScenario.schoolProfile, isPlainLanguage, t)}
            </p>
            <div className="saq-school-profile__meta">
              <span>{activeScenario.syntheticSchoolCode}</span>
              <span>•</span>
              <span>{activeScenario.jurisdiction}</span>
              <span>•</span>
              <span>Effective: {activeScenario.effectiveDate}</span>
            </div>
          </div>
        )}
      </section>

      {activeScenario?.availability === 'unavailable' ? (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          onSwitchToAvailable={() =>
            handleScenarioChange(getDefaultAvailableScenarioId(scenarioPack))
          }
          t={t}
        />
      ) : (
        <>
          {/* ENTRY SCREEN */}
          {screenPhase === 'entry' && (
            <section className="saq-card saq-entry-card" aria-labelledby="saq-entry-heading">
              <div className="saq-entry-header">
                <div>
                  <span className="saq-pill saq-pill--accent">
                    <Sparkles size={14} aria-hidden="true" />
                    {t('schoolAudit.untimedPill', 'Untimed • Non-Competitive • 5 Inspection Zones')}
                  </span>
                  <h2 id="saq-entry-heading" className="saq-section-title">
                    {t('schoolAudit.entryHeading', '5-Zone School Infrastructure Audit Briefing')}
                  </h2>
                  <p className="saq-muted-text">
                    {t(
                      'schoolAudit.entryIntro',
                      'Inspect toilets, safe drinking water, accessibility ramps, campus safety, and classrooms/learning resources. Turn every observation into child-safe, actionable evidence and learn which complaint channel fits best.'
                    )}
                  </p>
                </div>
              </div>

              <ol className="saq-briefing-stages">
                {orderedLevels.map((lvl) => (
                  <li key={lvl.id} className="saq-briefing-stage">
                    <span className="saq-stage-num">Zone {lvl.order}</span>
                    <strong>{resolveTextVariant(lvl.title, isPlainLanguage, t)}</strong>
                    <p>{resolveTextVariant(lvl.objective, isPlainLanguage, t)}</p>
                  </li>
                ))}
              </ol>

              <div className="saq-entry-actions">
                <button
                  type="button"
                  className="saq-btn saq-btn--primary"
                  onClick={handleStartNew}
                >
                  <Play size={16} aria-hidden="true" />
                  {t('schoolAudit.startQuestBtn', 'Start School Audit Quest')}
                </button>
                {savedSnapshot && (
                  <button
                    type="button"
                    className="saq-btn saq-btn--secondary"
                    onClick={handleResumeSaved}
                  >
                    {t('schoolAudit.resumeQuestBtn', 'Resume Saved Audit')} (
                    {savedSnapshot.completedLevelIds?.length || 0}/{orderedLevels.length}{' '}
                    {t('schoolAudit.zonesComplete', 'zones')})
                  </button>
                )}
              </div>
            </section>
          )}

          {/* PLAYING SCREEN */}
          {screenPhase === 'playing' && (
            <>
              {/* Progress & 5-Dimension Readiness Dashboard */}
              <section className="saq-card saq-dashboard-card" aria-label="Audit progress and readiness">
                <div className="saq-progress-top">
                  <div>
                    <span className="saq-pill saq-pill--accent">
                      <Layers size={14} aria-hidden="true" />
                      {t('schoolAudit.zoneLabel', 'Zone')} {currentLevelIndex + 1} of{' '}
                      {orderedLevels.length}
                    </span>
                    <h2 className="saq-section-title">
                      {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                    </h2>
                    <p className="saq-muted-text">
                      {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                    </p>
                  </div>
                  <div className="saq-score-box">
                    <span className="saq-score-label">
                      {t('schoolAudit.evidenceScoreLabel', 'Evidence Score (Educational)')}
                    </span>
                    <strong className="saq-score-val">
                      {session.score} / {session.maxPossibleScore || 200}
                    </strong>
                    <span className="saq-score-sub">
                      {t('schoolAudit.readinessIndexLabel', 'Simulated Readiness')}:{' '}
                      {readinessIndex}/100
                    </span>
                  </div>
                </div>

                <div
                  className="saq-progressbar"
                  role="progressbar"
                  aria-label="School audit zones completed"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPct}
                >
                  <div className="saq-progressbar__fill" style={{ width: `${progressPct}%` }} />
                </div>

                {/* Stage Stepper */}
                <ol className="saq-stepper-list" aria-label="Inspection zones">
                  {orderedLevels.map((lvl) => {
                    const isDone = (session.completedLevelIds || []).includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`saq-stepper-item ${isCurrent ? 'is-current' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="saq-stepper-badge">
                          {isDone ? <CheckCircle2 size={14} aria-hidden="true" /> : lvl.order}
                        </span>
                        <span className="saq-stepper-label">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                {/* 5 Infrastructure Dimensions */}
                <div className="saq-metrics-grid">
                  {INSPECTION_DIMENSIONS.map((dim) => {
                    const meta = DIMENSION_META[dim];
                    const Icon = DIMENSION_ICONS[dim] || ShieldCheck;
                    const value = session.metrics?.[dim] ?? 0;
                    return (
                      <div key={dim} className="saq-metric-card">
                        <div className="saq-metric-top">
                          <Icon size={16} aria-hidden="true" />
                          <span className="saq-metric-name">
                            {isPlainLanguage ? meta.plainLabel : meta.label}
                          </span>
                        </div>
                        <div className="saq-metric-val-row">
                          <strong className="saq-metric-value">{value}</strong>
                          <span className="saq-muted-text">/ 100</span>
                        </div>
                        <div className="saq-mini-bar" aria-hidden="true">
                          <div className="saq-mini-bar__fill" style={{ width: `${value}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Decision Node */}
              {currentNode && !isStageDone && (
                <section
                  className="saq-card saq-node-card"
                  aria-labelledby="saq-node-heading"
                >
                  <div className="saq-node-header">
                    <div>
                      <span className="saq-code-tag">{currentNode.id}</span>
                      <h3 id="saq-node-heading" className="saq-section-title">
                        {resolveTextVariant(currentNode.title, isPlainLanguage, t)}
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="saq-btn saq-btn--ghost"
                      onClick={handleRestartStage}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                      {t('schoolAudit.restartZoneBtn', 'Restart This Zone')}
                    </button>
                  </div>

                  <div className="saq-scene-box">
                    <p className="saq-scene-text">
                      {resolveTextVariant(currentNode.inspectionScene, isPlainLanguage, t)}
                    </p>
                  </div>

                  <p className="saq-prompt-text">
                    {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                  </p>

                  {/* Hints */}
                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="saq-hints-wrap">
                      {currentNode.hints.map((hint) => {
                        const revealed = (session.revealedHintIds || []).includes(hint.id);
                        return (
                          <div key={hint.id} className="saq-hint-item">
                            {!revealed ? (
                              <button
                                type="button"
                                className="saq-btn saq-btn--ghost"
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <HelpCircle size={15} aria-hidden="true" />
                                {t('schoolAudit.showHintBtn', 'Show Practice Hint (Zero Penalty)')}
                              </button>
                            ) : (
                              <div className="saq-hint-revealed" role="note">
                                <strong>
                                  {t('schoolAudit.hintLabel', 'Practice Hint (Zero Penalty):')}
                                </strong>{' '}
                                {resolveTextVariant(hint.text, isPlainLanguage, t)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Options */}
                  <div className="saq-options-list" role="group" aria-label="Inspection choices">
                    {(currentNode.options || []).map((opt, idx) => (
                      <button
                        key={opt.id}
                        ref={(el) => {
                          optionButtonRefs.current[idx] = el;
                        }}
                        type="button"
                        className="saq-option-btn"
                        onClick={() => handleSelectOption(opt.id)}
                        onKeyDown={(e) =>
                          handleOptionKeyDown(e, idx, currentNode.options.length)
                        }
                      >
                        <span className="saq-option-index">Option {idx + 1}</span>
                        <span className="saq-option-label">
                          {resolveTextVariant(opt.label, isPlainLanguage, t)}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Immediate Decision Feedback & Preferred Evidence */}
              {session.lastDecision && (
                <section
                  className="saq-card saq-feedback-card"
                  aria-labelledby="saq-feedback-heading"
                >
                  <div className="saq-feedback-header">
                    <div className="saq-feedback-title-wrap">
                      <span
                        className={`saq-pill ${
                          OUTCOME_BADGE_MAP[session.lastDecision.option.outcomeKind]?.className ||
                          'saq-pill--accent'
                        }`}
                      >
                        {OUTCOME_BADGE_MAP[session.lastDecision.option.outcomeKind]?.label ||
                          'Decision Recorded'}
                      </span>
                      <h3 id="saq-feedback-heading" className="saq-section-title">
                        {t('schoolAudit.whyOutcomeTitle', 'Why This Observation Outcome Occurred')}
                      </h3>
                    </div>
                    <span className="saq-points-chip">
                      +{session.lastDecision.option.points} pts
                    </span>
                  </div>

                  <p className="saq-feedback-reasoning">
                    {resolveTextVariant(
                      session.lastDecision.option.reasoning,
                      isPlainLanguage,
                      t
                    )}
                  </p>

                  {session.lastDecision.recommendedChannel && (
                    <div className="saq-channel-callout">
                      <strong>
                        {t('schoolAudit.routedChannelLabel', 'Recommended Complaint Channel:')}
                      </strong>{' '}
                      {resolveTextVariant(
                        session.lastDecision.recommendedChannel.name,
                        isPlainLanguage,
                        t
                      )}{' '}
                      ({session.lastDecision.recommendedChannel.expectedResponseWindow})
                    </div>
                  )}

                  <div className="saq-preferred-evidence">
                    <h4>
                      {t(
                        'schoolAudit.preferredEvidenceTitle',
                        'Evidence Supporting the Preferred Audit Strategy'
                      )}
                    </h4>
                    <p>
                      {resolveTextVariant(
                        session.lastDecision.preferredEvidenceSummary,
                        isPlainLanguage,
                        t
                      )}
                    </p>
                    <div className="saq-source-list">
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

                  {isStageDone && (
                    <div className="saq-next-actions">
                      <button
                        type="button"
                        className="saq-btn saq-btn--ghost"
                        onClick={handleRestartStage}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        {t('schoolAudit.redoZoneBtn', 'Retry This Zone')}
                      </button>
                      <button
                        type="button"
                        className="saq-btn saq-btn--primary"
                        onClick={handleAdvance}
                      >
                        {questComplete
                          ? t('schoolAudit.viewDebriefBtn', 'Finish & View Observation Report')
                          : t('schoolAudit.nextZoneBtn', 'Continue to Next Zone')}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Live Structured Observation Report Preview */}
              <StructuredObservationReportCard
                report={liveReport}
                complaintChannels={scenarioPack.complaintChannels}
                isPlainLanguage={isPlainLanguage}
                onCopyJson={handleCopySafeJson}
                copyNotice={copyNotice}
                t={t}
              />
            </>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <section className="saq-card saq-debrief-card" aria-labelledby="saq-debrief-heading">
              <div className="saq-debrief-header">
                <span className="saq-pill saq-pill--success">
                  <Award size={14} aria-hidden="true" />
                  {t('schoolAudit.debriefCompletePill', 'Educational Audit Debrief Complete')}
                </span>
                <h2 id="saq-debrief-heading" className="saq-section-title">
                  {t(
                    'schoolAudit.debriefHeading',
                    'School Infrastructure Evidence & Escalation Summary'
                  )}
                </h2>
                <p className="saq-muted-text">{debrief.disclaimer}</p>
              </div>

              <div className="saq-debrief-stats">
                <div className="saq-stat-tile">
                  <span>{t('schoolAudit.statScore', 'Evidence Score')}</span>
                  <strong>
                    {debrief.score} / {debrief.maxPossibleScore} ({debrief.decisionAccuracyPct}%)
                  </strong>
                </div>
                <div className="saq-stat-tile">
                  <span>{t('schoolAudit.statActionable', 'Actionable Entries')}</span>
                  <strong>
                    {debrief.actionableCount} / {debrief.totalDecisions}
                  </strong>
                </div>
                <div className="saq-stat-tile">
                  <span>{t('schoolAudit.statReadiness', 'Simulated Readiness')}</span>
                  <strong>{debrief.overallReadinessIndex} / 100</strong>
                </div>
                <div className="saq-stat-tile">
                  <span>{t('schoolAudit.statHints', 'Practice Hints Used')}</span>
                  <strong>{debrief.hintsViewed} (0 penalty)</strong>
                </div>
              </div>

              <StructuredObservationReportCard
                report={debrief.report}
                complaintChannels={scenarioPack.complaintChannels}
                isPlainLanguage={isPlainLanguage}
                onCopyJson={handleCopySafeJson}
                copyNotice={copyNotice}
                t={t}
              />

              <div className="saq-debrief-actions">
                <button
                  type="button"
                  className="saq-btn saq-btn--primary"
                  onClick={handleStartNew}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  {t('schoolAudit.replayBtn', 'Replay This School Audit')}
                </button>
                <button
                  type="button"
                  className="saq-btn saq-btn--ghost"
                  onClick={() => setScreenPhase('entry')}
                >
                  <ClipboardList size={16} aria-hidden="true" />
                  {t('schoolAudit.backToBriefingBtn', 'Back to Briefing & School Selector')}
                </button>
              </div>
            </section>
          )}

          {/* Complaint Channels Guide & Provenance Audit */}
          <ComplaintChannelsPanel
            complaintChannels={scenarioPack.complaintChannels}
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
