import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  HelpCircle,
  Info,
  LifeBuoy,
  Lightbulb,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/safeMigrationSchema.js';
import {
  NON_INFERENCE_DISCLAIMER,
  SIMULATOR_MODES,
  advanceToNextLevel,
  applyDecision,
  changeSessionCorridor,
  createGameSession,
  getCorridorProvenanceBreakdown,
  getDataVersionStatus,
  getLevelById,
  getNodeById,
  getSessionSummary,
  restartCurrentLevel,
  restartGame,
  revealHint,
} from '../../services/safeMigrationEngine.js';
import {
  deleteAllGameData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  revokeStorageConsent,
  saveProgressWithConsent,
} from '../../services/safeMigrationStorage.js';
import {
  ConsentPrivacyBar,
  EmergencyHelplinesPanel,
  EmergencySafeExitBar,
  GameStateNotice,
  ProvenanceBanner,
} from './MigrationGameBadges.jsx';

const OUTCOME_BADGE_META = {
  safe_verified: { label: 'Safe Verified Choice', tone: 'verified' },
  partial_caution: { label: 'Partial Precaution', tone: 'warning' },
  risk_warning: { label: 'Safety Risk Identified', tone: 'danger' },
  safe_exit_activated: { label: 'Emergency-Safe Exit Used', tone: 'safety' },
};

export default function SafeMigrationGame({
  scenarioPack,
  initialCorridorCode = 'IN-UP-TO-MH',
  initialHelplinesOpen = false,
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  onQuickExit = null,
  t = (_key, fallback) => fallback,
  referenceDate = null,
}) {
  const [defaultReferenceDate] = useState(() => new Date());
  const effectiveReferenceDate = referenceDate ?? defaultReferenceDate;

  const [consentGranted, setConsentGranted] = useState(() => readStorageConsent());
  const [storageMessage, setStorageMessage] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [helplinesOpen, setHelplinesOpen] = useState(initialHelplinesOpen);

  const [session, setSession] = useState(() => {
    if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0) {
      return null;
    }
    const resumed = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion
    );
    if (resumed.status === 'resumed' && resumed.session?.packId === scenarioPack.id) {
      return resumed.session;
    }
    return createGameSession({
      pack: scenarioPack,
      corridorCode: initialCorridorCode,
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: effectiveReferenceDate,
    });
  });

  useEffect(() => {
    if (!helplinesOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setHelplinesOpen(false);
        setAnnouncement('Closed safety plan and emergency helplines panel.');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helplinesOpen]);

  const commitSession = (nextSession, explicitConsent = consentGranted) => {
    setSession(nextSession);
    if (!nextSession || !explicitConsent) return;
    const saved = saveProgressWithConsent(nextSession);
    if (!saved.ok && saved.reason === 'sensitive_data_rejected') {
      setStorageMessage('Blocked saving: sensitive personal data is never allowed.');
    }
  };

  const versionStatus = useMemo(
    () =>
      scenarioPack
        ? getDataVersionStatus({
            pack: scenarioPack,
            corridorCode: session?.corridorCode || initialCorridorCode,
            referenceDate: effectiveReferenceDate,
          })
        : null,
    [scenarioPack, session?.corridorCode, initialCorridorCode, effectiveReferenceDate]
  );

  const corridorProvenance = useMemo(
    () =>
      scenarioPack && session
        ? getCorridorProvenanceBreakdown(
            scenarioPack,
            session.corridorCode,
            effectiveReferenceDate
          )
        : null,
    [scenarioPack, session, effectiveReferenceDate]
  );

  const handleQuickExit = () => {
    if (typeof onQuickExit === 'function') {
      onQuickExit({ wiped: false });
    }
  };

  const handleQuickExitAndWipe = () => {
    deleteAllGameData();
    setConsentGranted(false);
    setStorageMessage('Saved progress and consent cleared before exit.');
    if (typeof onQuickExit === 'function') {
      onQuickExit({ wiped: true });
    } else if (scenarioPack?.levels?.length) {
      setSession(
        createGameSession({
          pack: scenarioPack,
          corridorCode: initialCorridorCode,
          mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
          referenceDate: effectiveReferenceDate,
        })
      );
    }
  };

  // Edge state: loading
  if (loading) {
    return (
      <div className={`smg-root ${reducedMotion ? 'smg-reduced-motion' : ''}`}>
        <EmergencySafeExitBar
          onOpenHelplines={() => setHelplinesOpen((prev) => !prev)}
          onQuickExit={onQuickExit ? handleQuickExit : null}
          onQuickExitAndWipe={handleQuickExitAndWipe}
          helplinesOpen={helplinesOpen}
          t={t}
        />
        <EmergencyHelplinesPanel
          isOpen={helplinesOpen}
          onClose={() => setHelplinesOpen(false)}
          helplines={scenarioPack?.helplines}
          t={t}
        />
        <GameStateNotice
          stateKind="loading"
          title={t('safeMigration.loadingTitle', 'Loading Safe Migration Planning Game…')}
          message={t(
            'safeMigration.loadingMessage',
            'Preparing synthetic pre-travel scenarios, corridor rules, and official helpline provenance.'
          )}
        />
      </div>
    );
  }

  // Edge state: error
  if (error) {
    return (
      <div className={`smg-root ${reducedMotion ? 'smg-reduced-motion' : ''}`}>
        <EmergencySafeExitBar
          onOpenHelplines={() => setHelplinesOpen((prev) => !prev)}
          onQuickExit={onQuickExit ? handleQuickExit : null}
          onQuickExitAndWipe={handleQuickExitAndWipe}
          helplinesOpen={helplinesOpen}
          t={t}
        />
        <EmergencyHelplinesPanel
          isOpen={helplinesOpen}
          onClose={() => setHelplinesOpen(false)}
          helplines={scenarioPack?.helplines}
          t={t}
        />
        <GameStateNotice
          stateKind="error"
          title={t('safeMigration.errorTitle', 'Unable to load scenario data')}
          message={
            typeof error === 'string'
              ? error
              : error?.message || 'An unexpected error occurred while loading the practice scenarios.'
          }
          actionLabel={onRetry ? t('safeMigration.retryLabel', 'Try Again') : undefined}
          onAction={onRetry}
          secondaryActionLabel={t('safeMigration.openHelplines', 'Safety Plan & Helplines')}
          onSecondaryAction={() => setHelplinesOpen(true)}
        />
      </div>
    );
  }

  // Edge state: empty / unavailable pack
  if (
    !scenarioPack ||
    !Array.isArray(scenarioPack.levels) ||
    scenarioPack.levels.length === 0 ||
    !session
  ) {
    return (
      <div className={`smg-root ${reducedMotion ? 'smg-reduced-motion' : ''}`}>
        <EmergencySafeExitBar
          onOpenHelplines={() => setHelplinesOpen((prev) => !prev)}
          onQuickExit={onQuickExit ? handleQuickExit : null}
          onQuickExitAndWipe={handleQuickExitAndWipe}
          helplinesOpen={helplinesOpen}
          t={t}
        />
        <EmergencyHelplinesPanel
          isOpen={helplinesOpen}
          onClose={() => setHelplinesOpen(false)}
          t={t}
        />
        <GameStateNotice
          stateKind="empty"
          title={t('safeMigration.emptyTitle', 'No migration practice scenarios available')}
          message={t(
            'safeMigration.emptyMessage',
            'No validated scenario levels are loaded right now. You can still review the offline emergency helplines above.'
          )}
          secondaryActionLabel={t('safeMigration.openHelplines', 'Safety Plan & Helplines')}
          onSecondaryAction={() => setHelplinesOpen(true)}
        />
      </div>
    );
  }

  const orderedLevels = [...scenarioPack.levels].sort((a, b) => a.order - b.order);
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId);
  const currentLevelIdx = orderedLevels.findIndex((lvl) => lvl.id === currentLevel.id);
  const hasNextLevel = currentLevelIdx >= 0 && currentLevelIdx + 1 < orderedLevels.length;
  const summary = getSessionSummary({ pack: scenarioPack, session });
  const corridorConfig = scenarioPack.corridorRules?.[session.corridorCode];
  const isCorridorUnavailable = corridorConfig?.availability === 'unavailable';

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent();
      setConsentGranted(true);
      const saved = saveProgressWithConsent(session);
      setStorageMessage(
        saved.ok
          ? 'Consent granted. Your synthetic practice progress is saved locally.'
          : 'Consent granted, waiting to save progress.'
      );
      setAnnouncement('Local progress saving enabled.');
    } else {
      revokeStorageConsent();
      setConsentGranted(false);
      setStorageMessage('Saving paused. Existing data will not be updated without consent.');
      setAnnouncement('Local progress saving disabled.');
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly();
    const fresh = restartGame({
      pack: scenarioPack,
      session,
      referenceDate: effectiveReferenceDate,
    });
    commitSession(fresh);
    setStorageMessage('Progress reset to Level 1.');
    setAnnouncement('Game progress reset to Level 1.');
  };

  const handleDeleteAll = () => {
    deleteAllGameData();
    setConsentGranted(false);
    const fresh = restartGame({
      pack: scenarioPack,
      session,
      referenceDate: effectiveReferenceDate,
    });
    setSession(fresh);
    setStorageMessage('All locally saved progress and consent preferences deleted.');
    setAnnouncement('All saved game data deleted from this device.');
  };

  const handleSelectCorridor = (nextCorridor) => {
    const next = changeSessionCorridor({
      pack: scenarioPack,
      session,
      corridorCode: nextCorridor,
    });
    commitSession(next);
    setAnnouncement(`Switched corridor reference to ${nextCorridor}.`);
  };

  const handleToggleMode = (mode) => {
    const next = { ...session, mode };
    commitSession(next);
    setAnnouncement(
      mode === SIMULATOR_MODES.CORRIDOR_REFERENCE
        ? 'Switched to Corridor Safety Reference mode.'
        : 'Switched to Untimed Practice mode.'
    );
  };

  const handleSelectLevel = (levelId) => {
    const targetLevel = getLevelById(scenarioPack, levelId);
    if (!targetLevel) return;
    const next = {
      ...session,
      currentLevelId: targetLevel.id,
      currentNodeId: targetLevel.entryNodeId,
      lastDecision: null,
    };
    commitSession(next);
    setAnnouncement(`Opened ${resolveTextVariant(targetLevel.title, isPlainLanguage, t)}.`);
  };

  const handleChooseOption = (optionId) => {
    const next = applyDecision({ pack: scenarioPack, session, optionId });
    commitSession(next);
    const earned = next.lastDecision?.pointsEarned ?? 0;
    setAnnouncement(
      `Decision recorded. Earned ${earned} practice points. Review the reasoning and official evidence below.`
    );
  };

  const handleRevealHint = (hintId) => {
    const next = revealHint({ pack: scenarioPack, session, hintId });
    commitSession(next);
    setAnnouncement('Hint revealed.');
  };

  const handleNextLevel = () => {
    const next = advanceToNextLevel({ pack: scenarioPack, session });
    commitSession(next);
    const nextLvl = getLevelById(scenarioPack, next.currentLevelId);
    if (nextLvl) {
      setAnnouncement(`Advanced to ${resolveTextVariant(nextLvl.title, isPlainLanguage, t)}.`);
    }
  };

  const handleRestartLevel = () => {
    const next = restartCurrentLevel({ pack: scenarioPack, session });
    commitSession(next);
    setAnnouncement('Current level restarted.');
  };

  const corridorHighlight =
    currentNode?.corridorHighlightField && corridorConfig?.[currentNode.corridorHighlightField]
      ? corridorConfig[currentNode.corridorHighlightField]
      : null;

  return (
    <div className={`smg-root ${reducedMotion ? 'smg-reduced-motion' : ''}`}>
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Emergency-Safe Exit & Offline Helplines */}
      <EmergencySafeExitBar
        onOpenHelplines={() => setHelplinesOpen((prev) => !prev)}
        onQuickExit={onQuickExit ? handleQuickExit : null}
        onQuickExitAndWipe={handleQuickExitAndWipe}
        helplinesOpen={helplinesOpen}
        t={t}
      />

      <EmergencyHelplinesPanel
        isOpen={helplinesOpen}
        onClose={() => setHelplinesOpen(false)}
        helplines={scenarioPack.helplines}
        t={t}
      />

      {/* Offline non-blocking state notice */}
      {!isOnline && (
        <GameStateNotice
          compact
          stateKind="offline"
          title={t('safeMigration.offlineTitle', 'You are currently offline')}
          message={t(
            'safeMigration.offlineMessage',
            'Practice scenarios, local consented progress, and emergency helpline numbers remain available offline. External official portal links require internet connectivity.'
          )}
        />
      )}

      {/* Synthetic Data & Non-Inference Guardrails */}
      <section className="smg-guardrails" aria-label="Practice data and non-inference notices">
        <div className="smg-banner smg-banner--synthetic">
          <Sparkles size={16} aria-hidden="true" />
          <p>{scenarioPack.syntheticNotice}</p>
        </div>
        <div className="smg-banner smg-banner--non-inference">
          <Info size={16} aria-hidden="true" />
          <p>
            <strong>No Eligibility, Legal, or Risk Inference:</strong>{' '}
            {scenarioPack.nonInferenceNotice || NON_INFERENCE_DISCLAIMER}
          </p>
        </div>
      </section>

      {/* Explicit Consent & Data Controls */}
      <ConsentPrivacyBar
        consentGranted={consentGranted}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleResetProgress}
        onDeleteAll={handleDeleteAll}
        storageMessage={storageMessage}
        t={t}
      />

      {/* Controls Bar: Corridor Selector, Practice/Reference Mode, Score Summary */}
      <section className="smg-controls" aria-label="Migration corridor and mode controls">
        <div className="smg-controls__group">
          <label htmlFor="smg-corridor-select" className="smg-label">
            <MapPin size={15} aria-hidden="true" />
            <span>{t('safeMigration.corridorLabel', 'Sample Migration Corridor')}</span>
          </label>
          <select
            id="smg-corridor-select"
            className="smg-select"
            value={session.corridorCode}
            onChange={(e) => handleSelectCorridor(e.target.value)}
          >
            {Object.values(scenarioPack.corridorRules).map((corridor) => (
              <option key={corridor.corridorCode} value={corridor.corridorCode}>
                {corridor.corridorLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="smg-controls__group">
          <span className="smg-label">
            <Compass size={15} aria-hidden="true" />
            <span>{t('safeMigration.modeLabel', 'Learning Mode (Always Untimed)')}</span>
          </span>
          <div className="smg-mode-tabs" role="group" aria-label="Learning mode">
            <button
              type="button"
              className={`smg-tab-btn ${session.mode === SIMULATOR_MODES.PRACTICE_UNTIMED ? 'is-active' : ''}`}
              aria-pressed={session.mode === SIMULATOR_MODES.PRACTICE_UNTIMED}
              onClick={() => handleToggleMode(SIMULATOR_MODES.PRACTICE_UNTIMED)}
            >
              Untimed Practice Game
            </button>
            <button
              type="button"
              className={`smg-tab-btn ${session.mode === SIMULATOR_MODES.CORRIDOR_REFERENCE ? 'is-active' : ''}`}
              aria-pressed={session.mode === SIMULATOR_MODES.CORRIDOR_REFERENCE}
              onClick={() => handleToggleMode(SIMULATOR_MODES.CORRIDOR_REFERENCE)}
            >
              Corridor Checklist View
            </button>
          </div>
        </div>

        <div className="smg-score-chip" aria-label="Non-competitive learning progress">
          <Award size={18} aria-hidden="true" />
          <div>
            <span className="smg-score-chip__value">
              {summary.score} / {summary.maxPossibleScore || 0} pts ({summary.percent}%)
            </span>
            <span className="smg-score-chip__label">
              {summary.learningBand} • Untimed • Non-competitive
            </span>
          </div>
        </div>
      </section>

      {/* Edge state: Corridor Unavailable Notice */}
      {isCorridorUnavailable && (
        <GameStateNotice
          compact
          stateKind="unavailable"
          title={`Corridor guidance unavailable for ${corridorConfig.corridorLabel}`}
          message={corridorConfig.unavailableReason}
          actionLabel="Switch to UP -> Maharashtra Sample Corridor"
          onAction={() => handleSelectCorridor('IN-UP-TO-MH')}
          secondaryActionLabel={t('safeMigration.openHelplines', 'Safety Plan & Helplines')}
          onSecondaryAction={() => setHelplinesOpen(true)}
        />
      )}

      {/* Level Stepper */}
      <nav className="smg-stepper" aria-label="Migration planning levels">
        <ol className="smg-stepper__list">
          {orderedLevels.map((lvl) => {
            const isActive = lvl.id === currentLevel.id;
            const isDone = session.completedLevelIds.includes(lvl.id);
            return (
              <li key={lvl.id} className="smg-stepper__item">
                <button
                  type="button"
                  onClick={() => handleSelectLevel(lvl.id)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`smg-stepper__btn ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                >
                  <span className="smg-stepper__num">
                    {isDone ? <CheckCircle2 size={16} aria-hidden="true" /> : lvl.order}
                  </span>
                  <span className="smg-stepper__title">
                    {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Corridor Reference View OR Active Game Level */}
      {session.mode === SIMULATOR_MODES.CORRIDOR_REFERENCE ? (
        <section className="smg-card" aria-labelledby="smg-reference-heading">
          <div className="smg-card__header">
            <h2 id="smg-reference-heading" className="smg-card__title">
              <BookOpen size={20} aria-hidden="true" />
              <span>Pre-Travel Corridor Safety Reference</span>
            </h2>
            <button
              type="button"
              className="btn btn-primary smg-btn"
              onClick={() => handleToggleMode(SIMULATOR_MODES.PRACTICE_UNTIMED)}
            >
              Return to Interactive Game
            </button>
          </div>
          {isCorridorUnavailable ? (
            <p className="smg-muted">{corridorConfig.unavailableReason}</p>
          ) : (
            <div className="smg-reference-grid">
              <div className="smg-ref-box">
                <h3>1. Work &amp; Contract Check</h3>
                <p>{corridorConfig.contractPortalLabel}</p>
              </div>
              <div className="smg-ref-box">
                <h3>2. Housing &amp; Deposit Check</h3>
                <p>{corridorConfig.housingStandardNote}</p>
              </div>
              <div className="smg-ref-box">
                <h3>3. Official Registration &amp; Documents</h3>
                <p>{corridorConfig.registrationWindow}</p>
              </div>
              <div className="smg-ref-box">
                <h3>4. Helplines &amp; Safe Exit</h3>
                <p>{corridorConfig.helplineChannel}</p>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="smg-stage" aria-labelledby="smg-level-title">
          {/* Active Level Card */}
          <article className="smg-card">
            <div className="smg-card__header">
              <div>
                <span className="smg-pill smg-pill--verified">
                  Level {currentLevel.order} of {orderedLevels.length} • Untimed Practice
                </span>
                <h2 id="smg-level-title" className="smg-card__title">
                  {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                </h2>
                <p className="smg-card__summary">
                  {resolveTextVariant(currentLevel.summary, isPlainLanguage, t)}
                </p>
              </div>
              <div className="smg-card__header-actions">
                <button
                  type="button"
                  className="btn btn-secondary smg-btn"
                  onClick={handleRestartLevel}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{t('safeMigration.restartLevel', 'Restart Level')}</span>
                </button>
              </div>
            </div>

            {currentNode?.isTerminal ? (
              <div className="smg-terminal">
                <div className="smg-terminal__banner">
                  <CheckCircle2 size={24} aria-hidden="true" />
                  <div>
                    <h3>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</h3>
                    <p>
                      Levels completed: {summary.completedCount} of {summary.totalLevels}. Practice score: {summary.score} / {summary.maxPossibleScore} ({summary.learningBand}).
                    </p>
                  </div>
                </div>

                <div className="smg-terminal__actions">
                  {hasNextLevel && (
                    <button
                      type="button"
                      className="btn btn-primary smg-btn"
                      onClick={handleNextLevel}
                    >
                      <span>{t('safeMigration.nextLevel', 'Continue to Next Level')}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary smg-btn"
                    onClick={handleRestartLevel}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t('safeMigration.replayLevel', 'Replay This Level')}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary smg-btn"
                    onClick={handleResetProgress}
                  >
                    <span>{t('safeMigration.restartWholeGame', 'Restart Full Journey')}</span>
                  </button>
                </div>
              </div>
            ) : (
              currentNode && (
                <div className="smg-node">
                  <div className="smg-prompt-box">
                    <h3 className="smg-prompt-box__heading">Decision Checkpoint</h3>
                    <p className="smg-prompt-box__text">
                      {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                    </p>
                  </div>

                  {corridorHighlight && (
                    <div className="smg-corridor-note">
                      <MapPin size={15} aria-hidden="true" />
                      <div>
                        <strong>Corridor Note ({corridorConfig.corridorLabel}):</strong>{' '}
                        <span>{corridorHighlight}</span>
                      </div>
                    </div>
                  )}

                  {/* Verified vs Unverified Context Split */}
                  {(currentNode.verifiedRequirementSummary || currentNode.userReportedSummary) && (
                    <div className="smg-context-split">
                      {currentNode.verifiedRequirementSummary && (
                        <div className="smg-context-box smg-context-box--verified">
                          <h4>
                            <ShieldCheck size={15} aria-hidden="true" />
                            <span>Verified Official Safeguard</span>
                          </h4>
                          <p>
                            {resolveTextVariant(
                              currentNode.verifiedRequirementSummary,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        </div>
                      )}
                      {currentNode.userReportedSummary && (
                        <div className="smg-context-box smg-context-box--unverified">
                          <h4>
                            <AlertTriangle size={15} aria-hidden="true" />
                            <span>Community Report (Unverified)</span>
                          </h4>
                          <p>
                            {resolveTextVariant(
                              currentNode.userReportedSummary,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Hints */}
                  {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                    <div className="smg-hints" aria-label="Practice hints">
                      <div className="smg-hints__buttons">
                        {currentNode.hints.map((hint, idx) => {
                          const isRevealed = session.revealedHintIds.includes(hint.id);
                          return (
                            <button
                              key={hint.id}
                              type="button"
                              className="btn btn-secondary smg-btn smg-btn--hint"
                              aria-expanded={isRevealed}
                              onClick={() => handleRevealHint(hint.id)}
                              disabled={isRevealed}
                            >
                              <Lightbulb size={15} aria-hidden="true" />
                              <span>
                                {isRevealed ? `Hint ${idx + 1} Shown` : `Show Hint ${idx + 1} (No Penalty)`}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {currentNode.hints.some((h) => session.revealedHintIds.includes(h.id)) && (
                        <ul className="smg-hints__list">
                          {currentNode.hints
                            .filter((h) => session.revealedHintIds.includes(h.id))
                            .map((h) => (
                              <li key={h.id} className="smg-hint-item">
                                <HelpCircle size={15} aria-hidden="true" />
                                <span>{resolveTextVariant(h.text, isPlainLanguage, t)}</span>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Branching Options */}
                  <fieldset className="smg-options-fieldset">
                    <legend className="smg-options-legend">
                      Choose your next pre-travel or safety action:
                    </legend>
                    <div className="smg-options-list">
                      {(currentNode.options || []).map((option, idx) => (
                        <button
                          key={option.id}
                          type="button"
                          className="smg-option-btn"
                          onClick={() => handleChooseOption(option.id)}
                        >
                          <span className="smg-option-btn__index" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span className="smg-option-btn__text">
                            {resolveTextVariant(option.label, isPlainLanguage, t)}
                          </span>
                          <ArrowRight size={16} className="smg-option-btn__arrow" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
              )
            )}

            {/* Reasoning & Evidence Feedback for Last Decision */}
            {session.lastDecision && (
              <section
                className="smg-feedback"
                aria-labelledby="smg-feedback-heading"
                aria-live="polite"
              >
                <div className="smg-feedback__top">
                  <h3 id="smg-feedback-heading" className="smg-feedback__title">
                    Why This Matters &amp; Official Evidence
                  </h3>
                  <div className="smg-feedback__badges">
                    <span
                      className={`smg-pill smg-pill--${
                        OUTCOME_BADGE_META[session.lastDecision.outcomeKind]?.tone || 'verified'
                      }`}
                    >
                      {OUTCOME_BADGE_META[session.lastDecision.outcomeKind]?.label ||
                        session.lastDecision.outcomeKind}
                    </span>
                    <span className="smg-pill smg-pill--neutral">
                      +{session.lastDecision.pointsEarned} / {session.lastDecision.maxNodePoints} pts
                    </span>
                  </div>
                </div>

                <p className="smg-feedback__reasoning">
                  {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                </p>

                <div className="smg-feedback__sources">
                  <h4>Supporting Sources &amp; Provenance:</h4>
                  <ul className="smg-source-list">
                    {(session.lastDecision.evidenceSources || []).map((src) => {
                      const prov = evaluateSourceProvenance(src, {
                        referenceDate: effectiveReferenceDate,
                      });
                      return (
                        <li key={src.id} className="smg-source-item">
                          <div className="smg-source-item__top">
                            <strong>{src.title}</strong>
                            <div className="smg-source-item__badges">
                              <span
                                className={`smg-pill ${
                                  prov.isVerified ? 'smg-pill--verified' : 'smg-pill--warning'
                                }`}
                              >
                                {prov.isVerified ? 'Verified Official' : 'Unverified Field Report'}
                              </span>
                              {prov.isStale && (
                                <span className="smg-pill smg-pill--warning">STALE_SOURCE</span>
                              )}
                            </div>
                          </div>
                          <p className="smg-source-item__meta">
                            Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} • Reviewed: {src.reviewedAt}
                          </p>
                          {src.url && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="smg-source-link"
                            >
                              <span>{src.url}</span>
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            )}
          </article>

          {/* All-Levels Summary Card when complete */}
          {summary.isAllLevelsComplete && (
            <section className="smg-summary-card" aria-labelledby="smg-summary-heading">
              <div className="smg-summary-card__header">
                <Award size={26} aria-hidden="true" />
                <div>
                  <h2 id="smg-summary-heading">Journey Practice Summary: {summary.learningBand}</h2>
                  <p>{summary.learningGuidance}</p>
                </div>
              </div>
              <dl className="smg-summary-stats">
                <div>
                  <dt>Practice Score (Untimed)</dt>
                  <dd>
                    {summary.score} / {summary.maxPossibleScore} ({summary.percent}%)
                  </dd>
                </div>
                <div>
                  <dt>Levels Completed</dt>
                  <dd>
                    {summary.completedCount} / {summary.totalLevels}
                  </dd>
                </div>
                <div>
                  <dt>Safe-Exit Checks Practised</dt>
                  <dd>{summary.safeExitActivations}</dd>
                </div>
                <div>
                  <dt>Competitive Ranking</dt>
                  <dd>Disabled (Non-competitive Learning)</dd>
                </div>
              </dl>
              <p className="smg-summary-card__disclaimer">
                <LifeBuoy size={15} aria-hidden="true" />
                <span>{summary.disclaimer}</span>
              </p>
            </section>
          )}
        </section>
      )}

      {/* Provenance & Stale/Unverified Source Registry */}
      <ProvenanceBanner
        versionStatus={versionStatus}
        corridorProvenance={corridorProvenance}
        t={t}
      />
    </div>
  );
}
