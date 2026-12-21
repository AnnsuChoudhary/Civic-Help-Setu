/**
 * @file MisinformationTriageArena.jsx
 * @description Main interactive UI for the Civic Misinformation Triage Arena (#3535).
 * Features entry briefing, timed (non-punitive) vs untimed practice mode, viral message
 * clue inspection (source, date, context, uncertainty), zero-penalty hints, immediate
 * evidence-backed feedback, consent-gated local/account persistence, and debrief.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  HelpCircle,
  Layers,
  MessageSquareWarning,
  PauseCircle,
  Play,
  RotateCcw,
  Save,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CLASSIFICATION_META,
  DIMENSION_META,
  TRIAGE_DIMENSIONS,
  TRIAGE_MODES,
  TRIAGE_SCHEMA_VERSION,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/misinformationTriageSchema.js';
import {
  advanceToNextStage,
  applyDecision,
  createTriageSession,
  formatTimerSeconds,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  inspectClue,
  isTriageComplete,
  restartCurrentStage,
  restartFullSession,
  revealHint,
  switchMode,
  switchScenario,
  tickTimer,
} from '../../services/misinformationTriageEngine.js';
import {
  deleteAllTriageData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/misinformationTriageStorage.js';
import {
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  TriageEmptyState,
  TriageErrorState,
  TriageLoadingState,
  UnavailableScenarioState,
} from './MisinformationTriageBadges.jsx';

const DIMENSION_ICONS = {
  sourceCheck: SearchCheck,
  dateContext: CalendarClock,
  uncertaintyClarity: HelpCircle,
  safeSharing: ShieldCheck,
};

const OUTCOME_BADGE_MAP = {
  verified_match: { label: 'Evidence-Aligned', className: 'mta-pill--success' },
  cautious_partial: { label: 'Cautious / Partial', className: 'mta-pill--warning' },
  unverified_risk: { label: 'Unverified Risk', className: 'mta-pill--danger' },
};

export default function MisinformationTriageArena({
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
      scenarioPack.schemaVersion || TRIAGE_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || TRIAGE_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_version_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'triageArena.versionMismatchNotice',
        'Previously saved progress came from a different scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createTriageSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || TRIAGE_SCHEMA_VERSION,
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

  const isTimedActive =
    screenPhase === 'playing' &&
    session.mode === TRIAGE_MODES.TIMED_TRIAGE &&
    !session.stageCompleted &&
    !session.lastDecision &&
    !session.softTimerExpired;

  // Non-punitive soft pacing timer: ticks once per second only during active decision prompt
  useEffect(() => {
    if (!isTimedActive) return undefined;
    const id = globalThis.setInterval(() => {
      setSession((prev) => tickTimer({ session: prev, secondsElapsed: 1 }));
    }, 1000);
    return () => globalThis.clearInterval(id);
  }, [isTimedActive]);

  if (loading) {
    return (
      <div
        className={`mta-shell ${reducedMotion ? 'mta-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <TriageLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`mta-shell ${reducedMotion ? 'mta-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <TriageErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div
          className={`mta-shell ${reducedMotion ? 'mta-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <TriageEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`mta-shell ${reducedMotion ? 'mta-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <TriageErrorState error={packValidation.errors.join(' ')} onRetry={onRetry} t={t} />
      </div>
    );
  }

  const orderedLevels = getOrderedLevels(scenarioPack);
  const scenariosList = Object.values(scenarioPack.scenarios || {});
  const activeScenario = scenarioPack.scenarios?.[session.scenarioId] || scenariosList[0];
  const isScenarioUnavailable = activeScenario?.availability === 'unavailable';
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId);
  const currentStageIndex = Math.max(
    0,
    orderedLevels.findIndex((lvl) => lvl.id === currentLevel?.id)
  );
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const debrief = getDebriefSummary(scenarioPack, session, effectiveRefDate);
  const allComplete = isTriageComplete(scenarioPack, session);

  const handleConsentGrant = () => {
    if (grantStorageConsent({ actor })) {
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t('triageArena.consentSavedMsg', 'Consent recorded. Local triage progress is now saved on this device.')
      );
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly({ actor });
    const fresh = createTriageSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setSavedSnapshot(null);
    setScreenPhase('entry');
    setStatusMessage(t('triageArena.progressResetMsg', 'Saved triage progress has been reset.'));
  };

  const handleDeleteAllData = () => {
    deleteAllTriageData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setSession(
      createTriageSession({
        pack: scenarioPack,
        scenarioId: getDefaultAvailableScenarioId(scenarioPack),
        mode: session.mode,
        referenceDate: effectiveRefDate,
      })
    );
    setScreenPhase('entry');
    setStatusMessage(
      t('triageArena.dataDeletedMsg', 'Consent withdrawn and all saved triage data deleted.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(isTriageComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing');
    setStatusMessage(t('triageArena.resumedMsg', 'Resumed your saved triage round.'));
  };

  const handleStartFresh = () => {
    const fresh = createTriageSession({
      pack: scenarioPack,
      scenarioId: isScenarioUnavailable
        ? getDefaultAvailableScenarioId(scenarioPack)
        : session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    setStatusMessage(
      t('triageArena.startedMsg', 'Started Stage 1 of the Civic Misinformation Triage Arena.')
    );
  };

  const handleSelectScenario = (scenarioId) => {
    const next = switchScenario({
      pack: scenarioPack,
      session,
      scenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setStatusMessage(
      `Selected scenario pack: ${resolveTextVariant(scenarioPack.scenarios[scenarioId], 'title', isPlainLanguage)}`
    );
  };

  const handleSelectMode = (mode) => {
    const next = switchMode({ session, mode });
    setSession(next);
    setStatusMessage(
      mode === TRIAGE_MODES.PRACTICE_UNTIMED
        ? 'Switched to Untimed Practice Mode (no timer pressure).'
        : 'Switched to Timed Triage Mode (90s non-punitive pacing).'
    );
  };

  const handleInspectClue = (clueId) => {
    const next = inspectClue({ session, clueId });
    setSession(next);
    setStatusMessage('Clue inspected and added to your verification evidence notes.');
  };

  const handleRevealHint = (hintId) => {
    const next = revealHint({ session, hintId });
    setSession(next);
    setStatusMessage('Practice hint revealed (zero point penalty).');
  };

  const handleApplyOption = (optionId) => {
    const next = applyDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setStatusMessage(
      next.lastDecision?.chosenWasPreferred
        ? 'Decision recorded: aligned with evidence-first verification.'
        : 'Decision recorded. Review the evidence and uncertainty notes below.'
    );
  };

  const handleContinueAfterFeedback = () => {
    if (session.stageCompleted) {
      if (isTriageComplete(scenarioPack, session)) {
        setScreenPhase('debrief');
        setStatusMessage('All 4 stages complete. Reviewing your educational triage debrief.');
      } else {
        const next = advanceToNextStage({ pack: scenarioPack, session });
        setSession(next);
        setStatusMessage(`Advanced to ${getLevelById(scenarioPack, next.currentLevelId)?.title || 'next stage'}.`);
      }
      return;
    }

    setSession((prev) => ({ ...prev, lastDecision: null }));
    setStatusMessage('Moved to next verification step.');
  };

  const handleRestartStage = () => {
    const next = restartCurrentStage({ pack: scenarioPack, session });
    setSession(next);
    setStatusMessage('Current stage restarted cleanly.');
  };

  const handleReplayFull = () => {
    const next = restartFullSession({
      pack: scenarioPack,
      session,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setScreenPhase('playing');
    setStatusMessage('Restarted triage arena from Stage 1.');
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

  const completedStagesCount = session.completedLevelIds.length;
  const progressPct =
    orderedLevels.length > 0
      ? Math.round((completedStagesCount / orderedLevels.length) * 100)
      : 0;

  return (
    <div
      className={`mta-shell ${reducedMotion ? 'mta-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        nonPartisanNotice={scenarioPack.nonPartisanNotice}
        nonInferenceNotice={scenarioPack.nonInferenceNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {statusMessage && (
        <div className="mta-sr-only" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {loadNotice && (
        <div className="mta-notice mta-notice--warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{loadNotice}</span>
        </div>
      )}

      {/* Top Navigation / Mode Strip */}
      <nav className="mta-card mta-top-bar" aria-label="Triage Arena controls">
        <div className="mta-top-bar__meta">
          <span className="mta-pill mta-pill--accent">
            {session.mode === TRIAGE_MODES.PRACTICE_UNTIMED
              ? t('triageArena.modePracticePill', 'Practice Mode (Untimed)')
              : t('triageArena.modeTimedPill', 'Timed Triage (Soft 90s)')}
          </span>
          <span className="mta-muted-text">
            {t('triageArena.packLabel', 'Scenario Pack')}:{' '}
            <strong>{resolveTextVariant(activeScenario, 'title', isPlainLanguage)}</strong>
          </span>
        </div>

        <div className="mta-top-bar__actions">
          <button
            type="button"
            className="mta-btn mta-btn--ghost"
            onClick={() =>
              handleSelectMode(
                session.mode === TRIAGE_MODES.TIMED_TRIAGE
                  ? TRIAGE_MODES.PRACTICE_UNTIMED
                  : TRIAGE_MODES.TIMED_TRIAGE
              )
            }
          >
            {session.mode === TRIAGE_MODES.TIMED_TRIAGE ? (
              <>
                <PauseCircle size={15} aria-hidden="true" />
                <span>{t('triageArena.switchPracticeBtn', 'Switch to Practice (No Timer)')}</span>
              </>
            ) : (
              <>
                <Clock size={15} aria-hidden="true" />
                <span>{t('triageArena.switchTimedBtn', 'Switch to Timed Triage')}</span>
              </>
            )}
          </button>

          {screenPhase !== 'entry' && (
            <button
              type="button"
              className="mta-btn mta-btn--ghost"
              onClick={() => setScreenPhase('entry')}
            >
              <Compass size={15} aria-hidden="true" />
              <span>{t('triageArena.backEntryBtn', 'Briefing & Packs')}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Unavailable Scenario Guard */}
      {isScenarioUnavailable && (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          t={t}
          onSwitchAvailable={() =>
            handleSelectScenario(getDefaultAvailableScenarioId(scenarioPack))
          }
        />
      )}

      {/* ENTRY PHASE */}
      {screenPhase === 'entry' && (
        <div className="mta-entry-layout">
          <section className="mta-card mta-briefing-card" aria-labelledby="mta-briefing-heading">
            <div className="mta-card-header-row">
              <div>
                <h2 id="mta-briefing-heading" className="mta-section-title">
                  {t('triageArena.briefingTitle', '4-Stage Civic Verification Briefing')}
                </h2>
                <p className="mta-muted-text">
                  {t(
                    'triageArena.briefingSubtitle',
                    'Inspect fictional viral forwards before sharing: check source domains, dates, missing context, and uncertainty without personal data or political persuasion.'
                  )}
                </p>
              </div>
              <span className="mta-pill mta-pill--neutral">
                {t('triageArena.schemaTag', 'Schema')} v{scenarioPack.schemaVersion} •{' '}
                {scenarioPack.dataVersion}
              </span>
            </div>

            {/* Scenario Pack Selector */}
            <div className="mta-fieldset">
              <label htmlFor="mta-scenario-select" className="mta-label">
                {t('triageArena.chooseScenarioLabel', 'Choose Fictional Message Pack')}
              </label>
              <select
                id="mta-scenario-select"
                className="mta-select"
                value={session.scenarioId}
                onChange={(e) => handleSelectScenario(e.target.value)}
              >
                {scenariosList.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {resolveTextVariant(sc, 'title', isPlainLanguage)}
                    {sc.availability === 'unavailable' ? ' (Unavailable)' : ''}
                  </option>
                ))}
              </select>
              {activeScenario && (
                <p className="mta-muted-text">
                  {resolveTextVariant(activeScenario, 'summary', isPlainLanguage)} (
                  {activeScenario.jurisdiction} • {activeScenario.effectiveDate})
                </p>
              )}
            </div>

            {/* Mode Selector */}
            <fieldset className="mta-mode-fieldset">
              <legend className="mta-label">
                {t('triageArena.chooseModeLegend', 'Choose Triage Mode')}
              </legend>
              <div className="mta-mode-grid">
                <button
                  type="button"
                  aria-pressed={session.mode === TRIAGE_MODES.TIMED_TRIAGE}
                  className={`mta-mode-card ${
                    session.mode === TRIAGE_MODES.TIMED_TRIAGE ? 'is-selected' : ''
                  }`}
                  onClick={() => handleSelectMode(TRIAGE_MODES.TIMED_TRIAGE)}
                >
                  <div className="mta-mode-card__title">
                    <Clock size={17} aria-hidden="true" />
                    <strong>{t('triageArena.modeTimedTitle', 'Timed Triage (Non-Punitive)')}</strong>
                  </div>
                  <p className="mta-muted-text">
                    {t(
                      'triageArena.modeTimedDesc',
                      '90-second gentle stage timer for realistic triage pacing. Reaching 0:00 deducts zero points and lets you finish calmly.'
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={session.mode === TRIAGE_MODES.PRACTICE_UNTIMED}
                  className={`mta-mode-card ${
                    session.mode === TRIAGE_MODES.PRACTICE_UNTIMED ? 'is-selected' : ''
                  }`}
                  onClick={() => handleSelectMode(TRIAGE_MODES.PRACTICE_UNTIMED)}
                >
                  <div className="mta-mode-card__title">
                    <PauseCircle size={17} aria-hidden="true" />
                    <strong>{t('triageArena.modePracticeTitle', 'Practice Mode (Untimed)')}</strong>
                  </div>
                  <p className="mta-muted-text">
                    {t(
                      'triageArena.modePracticeDesc',
                      'No timers and zero competitive pressure. Read every clue, hint, and dated source at your own pace.'
                    )}
                  </p>
                </button>
              </div>
            </fieldset>

            {/* Stage Roadmap */}
            <div className="mta-roadmap">
              <h3 className="mta-group-heading">
                <Layers size={16} aria-hidden="true" />{' '}
                {t('triageArena.roadmapHeading', 'Stages You Will Complete')}
              </h3>
              <ol className="mta-stage-list">
                {orderedLevels.map((lvl) => (
                  <li key={lvl.id} className="mta-stage-list__item">
                    <strong>{resolveTextVariant(lvl, 'title', isPlainLanguage, t, lvl.i18nTitleKey)}</strong>
                    <span className="mta-muted-text">
                      {resolveTextVariant(lvl, 'objective', isPlainLanguage)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mta-action-row">
              <button
                type="button"
                className="mta-btn mta-btn--primary"
                disabled={isScenarioUnavailable}
                onClick={handleStartFresh}
              >
                <Play size={16} aria-hidden="true" />
                <span>{t('triageArena.startBtn', 'Start Misinformation Triage Arena')}</span>
              </button>

              {savedSnapshot && (
                <button
                  type="button"
                  className="mta-btn mta-btn--secondary"
                  onClick={handleResumeSaved}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{t('triageArena.resumeBtn', 'Resume Saved Triage')}</span>
                </button>
              )}
            </div>
          </section>

          {/* Privacy-Safe Consent Storage Panel */}
          <section className="mta-card mta-storage-card" aria-labelledby="mta-storage-heading">
            <h2 id="mta-storage-heading" className="mta-section-title">
              <Save size={18} aria-hidden="true" />{' '}
              {t('triageArena.storageTitle', 'Optional Progress Saving (Consent-Gated)')}
            </h2>
            <p className="mta-muted-text">
              {t(
                'triageArena.storageDesc',
                'Progress is saved only with explicit consent under scope'
              )}{' '}
              <code>{storageScope}</code>.{' '}
              {t(
                'triageArena.storageNoPii',
                'No Aadhaar, bank details, passwords, OTPs, or real personal files are ever collected or saved.'
              )}
            </p>
            <div className="mta-action-row">
              {!consentGranted ? (
                <button type="button" className="mta-btn mta-btn--secondary" onClick={handleConsentGrant}>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{t('triageArena.grantConsentBtn', 'Enable Consent & Save Progress')}</span>
                </button>
              ) : (
                <>
                  <span className="mta-pill mta-pill--success">
                    {t('triageArena.consentActive', 'Consent Active — Auto-Saving')}
                  </span>
                  <button type="button" className="mta-btn mta-btn--ghost" onClick={handleResetProgress}>
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t('triageArena.resetProgressBtn', 'Reset Progress')}</span>
                  </button>
                  <button type="button" className="mta-btn mta-btn--danger" onClick={handleDeleteAllData}>
                    <Trash2 size={15} aria-hidden="true" />
                    <span>{t('triageArena.deleteDataBtn', 'Delete Data & Withdraw Consent')}</span>
                  </button>
                </>
              )}
            </div>
          </section>

          <ProvenanceAndSourcesPanel
            provenanceSummary={provenanceSummary}
            referenceDate={effectiveRefDate}
            isPlainLanguage={isPlainLanguage}
            t={t}
          />
        </div>
      )}

      {/* PLAYING PHASE */}
      {screenPhase === 'playing' && !isScenarioUnavailable && currentLevel && currentNode && (
        <div className="mta-play-layout">
          {/* Progress & Soft Timer Header */}
          <section className="mta-card mta-progress-card" aria-label="Round progress and pacing">
            <div className="mta-progress-top">
              <div>
                <span className="mta-eyebrow-sm">
                  Stage {currentStageIndex + 1} of {orderedLevels.length}
                </span>
                <h2 className="mta-section-title">
                  {resolveTextVariant(
                    currentLevel,
                    'title',
                    isPlainLanguage,
                    t,
                    currentLevel.i18nTitleKey
                  )}
                </h2>
              </div>

              <div className="mta-score-timer-group">
                <div className="mta-stat-box">
                  <span className="mta-stat-box__label">
                    {t('triageArena.scoreLabel', 'Educational Score')}
                  </span>
                  <strong className="mta-stat-box__value">
                    {session.score} / {session.maxPossibleScore}
                  </strong>
                </div>

                {session.mode === TRIAGE_MODES.TIMED_TRIAGE ? (
                  <div
                    className={`mta-stat-box ${
                      session.softTimerExpired ? 'mta-stat-box--soft-expired' : ''
                    }`}
                    role="timer"
                    aria-label="Soft stage timer"
                  >
                    <span className="mta-stat-box__label">
                      {t('triageArena.timerLabel', 'Soft Stage Timer')}
                    </span>
                    <strong className="mta-stat-box__value">
                      <Clock size={15} aria-hidden="true" />{' '}
                      {formatTimerSeconds(session.stageTimeRemainingSec)}
                    </strong>
                  </div>
                ) : (
                  <div className="mta-stat-box">
                    <span className="mta-stat-box__label">
                      {t('triageArena.timerLabel', 'Pacing')}
                    </span>
                    <strong className="mta-stat-box__value">
                      {t('triageArena.untimedValue', 'Untimed Practice')}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {session.mode === TRIAGE_MODES.TIMED_TRIAGE && session.softTimerExpired && (
              <div className="mta-notice mta-notice--warning" role="status" aria-live="polite">
                <Clock size={18} aria-hidden="true" />
                <div>
                  <strong>
                    {t(
                      'triageArena.softTimerHeading',
                      'Soft timer reached 0:00 — Zero points deducted!'
                    )}
                  </strong>{' '}
                  <span>
                    {t(
                      'triageArena.softTimerBody',
                      'Take your time to inspect clues carefully, or switch to Untimed Practice Mode anytime.'
                    )}
                  </span>
                </div>
              </div>
            )}

            <div
              className="mta-progressbar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              aria-label="Overall stage completion"
            >
              <div className="mta-progressbar__fill" style={{ width: `${progressPct}%` }} />
            </div>

            <ol className="mta-stage-pills" aria-label="Stage navigation status">
              {orderedLevels.map((lvl, idx) => {
                const isDone = session.completedLevelIds.includes(lvl.id);
                const isCurrent = lvl.id === currentLevel.id;
                return (
                  <li
                    key={lvl.id}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`mta-stage-pill ${isCurrent ? 'is-current' : ''} ${
                      isDone ? 'is-done' : ''
                    }`}
                  >
                    <span>
                      {idx + 1}. {lvl.domain.replace(/_/g, ' ')}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="mta-main-grid">
            {/* Left: Fictional Viral Message & Inspection + Decisions */}
            <div className="mta-play-column">
              {/* Fictional Viral Message Card */}
              <article className="mta-card mta-viral-card" aria-labelledby="mta-viral-heading">
                <div className="mta-viral-card__header">
                  <span className="mta-pill mta-pill--danger">
                    <MessageSquareWarning size={14} aria-hidden="true" />
                    <span>{t('triageArena.fictionalMsgBadge', 'FICTIONAL VIRAL MESSAGE')}</span>
                  </span>
                  <span className="mta-muted-text">{currentNode.viralMessage.channel}</span>
                </div>

                <h3 id="mta-viral-heading" className="mta-viral-card__sender">
                  {t('triageArena.senderLabel', 'Sender')}: {currentNode.viralMessage.senderLabel}
                </h3>

                <blockquote className="mta-viral-quote">
                  {resolveTextVariant(currentNode.viralMessage, 'messageText', isPlainLanguage)}
                </blockquote>

                <dl className="mta-viral-meta">
                  <div>
                    <dt>{t('triageArena.claimedJurisdiction', 'Claimed Jurisdiction')}</dt>
                    <dd>{currentNode.viralMessage.claimedJurisdiction}</dd>
                  </div>
                  <div>
                    <dt>{t('triageArena.claimedDate', 'Claimed Date')}</dt>
                    <dd>{currentNode.viralMessage.claimedDate}</dd>
                  </div>
                </dl>

                {/* Interactive Clue Inspection */}
                <div className="mta-clues-block">
                  <h4 className="mta-group-heading">
                    <Eye size={15} aria-hidden="true" />{' '}
                    {t('triageArena.inspectCluesHeading', 'Inspect Clues Before Deciding')}
                  </h4>
                  <div className="mta-clue-buttons">
                    {currentNode.viralMessage.clues.map((clue) => {
                      const inspected = session.inspectedClueIds.includes(clue.id);
                      return (
                        <div key={clue.id} className="mta-clue-item">
                          <button
                            type="button"
                            className={`mta-btn mta-btn--clue ${inspected ? 'is-inspected' : ''}`}
                            aria-expanded={inspected}
                            onClick={() => handleInspectClue(clue.id)}
                          >
                            <SearchCheck size={14} aria-hidden="true" />
                            <span>{clue.label}</span>
                          </button>
                          {inspected && (
                            <p className="mta-clue-detail">
                              {resolveTextVariant(clue, 'detail', isPlainLanguage)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>

              {/* Decision Card */}
              <section className="mta-card mta-decision-card" aria-labelledby="mta-prompt-heading">
                <h3 id="mta-prompt-heading" className="mta-section-title">
                  {resolveTextVariant(currentNode, 'prompt', isPlainLanguage)}
                </h3>

                {/* Hints */}
                {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                  <div className="mta-hints-wrap">
                    {currentNode.hints.map((hint) => {
                      const revealed = session.revealedHintIds.includes(hint.id);
                      return (
                        <div key={hint.id} className="mta-hint-box">
                          {!revealed ? (
                            <button
                              type="button"
                              className="mta-btn mta-btn--ghost"
                              onClick={() => handleRevealHint(hint.id)}
                            >
                              <Sparkles size={14} aria-hidden="true" />
                              <span>{t('triageArena.showHintBtn', 'Show Practice Hint (Zero Penalty)')}</span>
                            </button>
                          ) : (
                            <div className="mta-hint-revealed" role="note">
                              <strong>
                                {t('triageArena.hintPrefix', 'Practice Hint (Zero Penalty):')}
                              </strong>{' '}
                              {resolveTextVariant(hint, 'text', isPlainLanguage)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Decision Options or Feedback */}
                {!session.lastDecision ? (
                  <div
                    className="mta-options-list"
                    role="group"
                    aria-label="Triage classification and verification choices"
                  >
                    {currentNode.options.map((opt, idx) => {
                      const clsMeta = opt.classification
                        ? CLASSIFICATION_META[opt.classification]
                        : null;
                      return (
                        <button
                          key={opt.id}
                          ref={(el) => {
                            optionButtonRefs.current[idx] = el;
                          }}
                          type="button"
                          className="mta-option-btn"
                          onClick={() => handleApplyOption(opt.id)}
                          onKeyDown={(e) =>
                            handleOptionKeyDown(e, idx, currentNode.options.length)
                          }
                        >
                          {clsMeta && (
                            <span className="mta-pill mta-pill--neutral">
                              {isPlainLanguage ? clsMeta.plainLabel : clsMeta.label}
                            </span>
                          )}
                          <span className="mta-option-btn__label">
                            {resolveTextVariant(opt, 'label', isPlainLanguage)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mta-feedback-panel" role="region" aria-live="polite" aria-label="Decision feedback">
                    <div className="mta-feedback-header">
                      <span
                        className={`mta-pill ${
                          OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                          'mta-pill--neutral'
                        }`}
                      >
                        {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label || 'Reviewed'}
                      </span>
                      <strong>+{session.lastDecision.pointsEarned} pts</strong>
                    </div>

                    <h4>{t('triageArena.whyOutcomeHeading', 'Why This Matters')}</h4>
                    <p>
                      {isPlainLanguage
                        ? session.lastDecision.plainReasoning
                        : session.lastDecision.reasoning}
                    </p>

                    <div className="mta-uncertainty-callout">
                      <strong>
                        {t('triageArena.uncertaintyHeading', 'Uncertainty & Source Quality Note:')}
                      </strong>{' '}
                      <span>{session.lastDecision.uncertaintyNote}</span>
                    </div>

                    <div className="mta-preferred-evidence">
                      <h4>
                        {t(
                          'triageArena.preferredEvidenceHeading',
                          'Evidence Supporting Preferred Verification Answer'
                        )}
                      </h4>
                      <p>
                        <strong>
                          {isPlainLanguage
                            ? session.lastDecision.preferredPlainOptionLabel
                            : session.lastDecision.preferredOptionLabel}
                        </strong>
                      </p>
                      <p className="mta-muted-text">
                        {session.lastDecision.preferredEvidenceSummary}
                      </p>

                      {session.lastDecision.preferredEvidenceSources.length > 0 && (
                        <div className="mta-source-grid">
                          {session.lastDecision.preferredEvidenceSources.map(
                            ({ source, provenance }) => (
                              <SourceReferenceCard
                                key={source.id}
                                source={source}
                                provenance={provenance}
                                referenceDate={effectiveRefDate}
                                isPlainLanguage={isPlainLanguage}
                                t={t}
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mta-action-row">
                      <button
                        type="button"
                        className="mta-btn mta-btn--primary"
                        onClick={handleContinueAfterFeedback}
                      >
                        <span>
                          {session.stageCompleted
                            ? isTriageComplete(scenarioPack, session)
                              ? t('triageArena.viewDebriefBtn', 'Complete & View Debrief')
                              : t('triageArena.nextStageBtn', 'Continue to Next Stage')
                            : t('triageArena.nextStepBtn', 'Next Verification Step')}
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        className="mta-btn mta-btn--ghost"
                        onClick={handleRestartStage}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>{t('triageArena.restartStageBtn', 'Restart This Stage')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Right: 4 Verification Habits Dashboard */}
            <aside className="mta-habits-column" aria-label="Verification Habits Dashboard">
              <section className="mta-card">
                <h3 className="mta-section-title">
                  {t('triageArena.habitsTitle', 'Verification Habits (Educational)')}
                </h3>
                <p className="mta-muted-text">
                  {t(
                    'triageArena.habitsSubtitle',
                    'Tracks how consistently you check sources, dates, uncertainty, and safe sharing.'
                  )}
                </p>

                <ul className="mta-habits-list">
                  {TRIAGE_DIMENSIONS.map((dim) => {
                    const meta = DIMENSION_META[dim];
                    const Icon = DIMENSION_ICONS[dim] || ShieldCheck;
                    const val = session.metrics?.[dim] ?? 0;
                    return (
                      <li key={dim} className="mta-habit-item">
                        <div className="mta-habit-item__top">
                          <span className="mta-habit-item__label">
                            <Icon size={15} aria-hidden="true" />
                            <span>{isPlainLanguage ? meta.plainLabel : meta.label}</span>
                          </span>
                          <strong>{val}%</strong>
                        </div>
                        <div className="mta-habit-bar" aria-hidden="true">
                          <div className="mta-habit-bar__fill" style={{ width: `${val}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="mta-card">
                <h3 className="mta-section-title">
                  {t('triageArena.sessionControlsTitle', 'Session Controls')}
                </h3>
                <div className="mta-stack-buttons">
                  <button
                    type="button"
                    className="mta-btn mta-btn--ghost"
                    onClick={handleRestartStage}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t('triageArena.restartStageBtn', 'Restart This Stage')}</span>
                  </button>
                  {allComplete && (
                    <button
                      type="button"
                      className="mta-btn mta-btn--secondary"
                      onClick={() => setScreenPhase('debrief')}
                    >
                      <Award size={15} aria-hidden="true" />
                      <span>{t('triageArena.openDebriefBtn', 'View Debrief Summary')}</span>
                    </button>
                  )}
                </div>
              </section>
            </aside>
          </div>
        </div>
      )}

      {/* DEBRIEF PHASE */}
      {screenPhase === 'debrief' && !isScenarioUnavailable && (
        <section className="mta-debrief-layout" aria-labelledby="mta-debrief-heading">
          <div className="mta-card mta-debrief-hero">
            <div className="mta-debrief-hero__top">
              <span className="mta-pill mta-pill--success">
                <Award size={14} aria-hidden="true" />
                <span>{t('triageArena.debriefCompleteBadge', 'Educational Debrief Complete')}</span>
              </span>
              <span className="mta-pill mta-pill--neutral">{debrief.bandLabel}</span>
            </div>

            <h2 id="mta-debrief-heading" className="mta-section-title">
              {t(
                'triageArena.debriefTitle',
                'Verify Before You Share — Practice Debrief & Evidence Summary'
              )}
            </h2>

            <div className="mta-debrief-stats">
              <div className="mta-stat-box">
                <span className="mta-stat-box__label">
                  {t('triageArena.finalScoreLabel', 'Educational Score')}
                </span>
                <strong className="mta-stat-box__value">
                  {debrief.score} / {debrief.maxScore} ({debrief.percentage}%)
                </strong>
              </div>
              <div className="mta-stat-box">
                <span className="mta-stat-box__label">
                  {t('triageArena.cluesCheckedLabel', 'Clues Inspected')}
                </span>
                <strong className="mta-stat-box__value">{debrief.cluesInspectedCount}</strong>
              </div>
              <div className="mta-stat-box">
                <span className="mta-stat-box__label">
                  {t('triageArena.preferredMatchesLabel', 'Evidence-Aligned Steps')}
                </span>
                <strong className="mta-stat-box__value">
                  {debrief.preferredDecisionsCount} / {debrief.decisionsTotal}
                </strong>
              </div>
            </div>

            <div className="mta-notice mta-notice--non-inference">
              <ShieldAlert size={18} aria-hidden="true" />
              <p className="mta-notice__text">{debrief.nonInferenceDisclaimer}</p>
            </div>

            <div className="mta-action-row">
              <button type="button" className="mta-btn mta-btn--primary" onClick={handleReplayFull}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>{t('triageArena.replayBtn', 'Replay This Message Pack')}</span>
              </button>
              <button
                type="button"
                className="mta-btn mta-btn--secondary"
                onClick={() => setScreenPhase('entry')}
              >
                <Compass size={16} aria-hidden="true" />
                <span>{t('triageArena.chooseAnotherPackBtn', 'Choose Another Fictional Pack')}</span>
              </button>
            </div>
          </div>

          <div className="mta-card">
            <h3 className="mta-section-title">
              {t('triageArena.decisionLogTitle', 'Your Triage Decision Log')}
            </h3>
            <ol className="mta-decision-log">
              {session.history.map((entry, idx) => (
                <li key={`${entry.nodeId}-${idx}`} className="mta-decision-log__item">
                  <div className="mta-decision-log__top">
                    <strong>{entry.levelTitle}</strong>
                    <span
                      className={`mta-pill ${
                        OUTCOME_BADGE_MAP[entry.outcomeKind]?.className || 'mta-pill--neutral'
                      }`}
                    >
                      {OUTCOME_BADGE_MAP[entry.outcomeKind]?.label} (+{entry.pointsEarned} pts)
                    </span>
                  </div>
                  <p className="mta-muted-text">{entry.prompt}</p>
                  <p>
                    <strong>{t('triageArena.yourChoiceLabel', 'Your choice:')}</strong>{' '}
                    {isPlainLanguage ? entry.plainOptionLabel : entry.optionLabel}
                  </p>
                  <p className="mta-muted-text">{entry.uncertaintyNote}</p>
                </li>
              ))}
            </ol>
          </div>

          <ProvenanceAndSourcesPanel
            provenanceSummary={provenanceSummary}
            referenceDate={effectiveRefDate}
            isPlainLanguage={isPlainLanguage}
            t={t}
          />
        </section>
      )}
    </div>
  );
}
