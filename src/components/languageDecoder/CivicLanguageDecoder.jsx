import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileText,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DECODER_MODES,
  DECODER_SCHEMA_VERSION,
  DECODER_SKILLS,
  SKILL_META,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/civicLanguageDecoderSchema';
import {
  advanceToNextStage,
  applyDecision,
  createDecoderSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isDecoderComplete,
  restartCurrentStage,
  revealHint,
  switchMode,
  switchScenario,
} from '../../services/civicLanguageDecoderEngine';
import {
  deleteAllDecoderData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/civicLanguageDecoderStorage';
import {
  DecoderEmptyState,
  DecoderErrorState,
  DecoderLoadingState,
  FictionalAndNonInferenceBanner,
  NoticeDocumentCard,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  UnavailableScenarioState,
} from './DecoderBadges';

const SKILL_ICONS = {
  jargonTranslation: FileText,
  deadlineExtraction: CalendarClock,
  requiredActionMapping: ClipboardCheck,
  appealRouteVerification: Scale,
};

const OUTCOME_BADGE_MAP = {
  accurate_decode: { label: 'Accurate Decode', className: 'cld-pill--success' },
  partial_decode: { label: 'Partial Decode', className: 'cld-pill--warning' },
  misread_notice: { label: 'Misread Notice', className: 'cld-pill--danger' },
};

export default function CivicLanguageDecoder({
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
      scenarioPack.schemaVersion || DECODER_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || DECODER_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'languageDecoder.versionMismatchNotice',
        'Saved progress from an older notice pack or schema version was cleared safely.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createDecoderSession({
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
        scenarioPack.schemaVersion || DECODER_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  useEffect(() => {
    if (!consentGranted || !scenarioPack || screenPhase === 'entry') return;
    const res = saveProgressWithConsent(session, { actor });
    if (res.ok) {
      setSavedSnapshot(session);
    }
  }, [actor, consentGranted, scenarioPack, screenPhase, session]);

  const scenariosList = useMemo(
    () => Object.values(scenarioPack?.scenarios || {}),
    [scenarioPack]
  );

  const activeScenario = scenarioPack?.scenarios?.[session?.scenarioId] || null;
  const orderedLevels = useMemo(
    () => getOrderedLevels(scenarioPack, session?.scenarioId),
    [scenarioPack, session?.scenarioId]
  );
  const currentLevel = useMemo(
    () => getLevelById(scenarioPack, session?.currentLevelId, session?.scenarioId),
    [scenarioPack, session?.currentLevelId, session?.scenarioId]
  );
  const currentNode = useMemo(
    () => getNodeById(currentLevel, session?.currentNodeId),
    [currentLevel, session?.currentNodeId]
  );

  const provenanceSummary = useMemo(
    () => getPackProvenanceSummary(scenarioPack, effectiveRefDate),
    [scenarioPack, effectiveRefDate]
  );

  const debrief = useMemo(
    () => getDebriefSummary(scenarioPack, session, effectiveRefDate),
    [scenarioPack, session, effectiveRefDate]
  );

  if (loading) {
    return (
      <div className="cld-shell" data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <DecoderLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="cld-shell" data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <DecoderErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (packValidation.isEmpty) {
    return (
      <div className="cld-shell" data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <DecoderEmptyState onResetPack={onResetPack} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    return (
      <div className="cld-shell" data-reduced-motion={reducedMotion ? 'true' : 'false'}>
        <DecoderErrorState error={packValidation.errors.join(' ')} onRetry={onRetry} t={t} />
      </div>
    );
  }

  const currentStageIndex = orderedLevels.findIndex((l) => l.id === currentLevel?.id);
  const progressPercent = isDecoderComplete(scenarioPack, session)
    ? 100
    : Math.round(
        ((session?.completedLevelIds?.length || 0) / Math.max(1, orderedLevels.length)) * 100
      );

  const handleToggleConsent = () => {
    if (consentGranted) {
      deleteAllDecoderData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'languageDecoder.consentRevokedMsg',
          'Progress saving turned off and saved browser data cleared.'
        )
      );
      return;
    }
    const ok = grantStorageConsent({ actor });
    if (ok) {
      setConsentGranted(true);
      const saved = saveProgressWithConsent(session, { actor });
      if (saved.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'languageDecoder.consentGrantedMsg',
          'Progress saving enabled for this device with explicit consent.'
        )
      );
    }
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(
      isDecoderComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(t('languageDecoder.resumedMsg', 'Resumed saved notice decoding progress.'));
  };

  const handleResetProgress = () => {
    resetProgressOnly({ actor });
    setSavedSnapshot(null);
    const fresh = createDecoderSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStatusMessage(t('languageDecoder.resetDoneMsg', 'Decoding progress reset cleanly.'));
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
      t('languageDecoder.scenarioChangedMsg', 'Selected practice notice updated.')
    );
  };

  const handleSelectMode = (mode) => {
    setSession((prev) => switchMode({ session: prev, mode }));
    setStatusMessage(
      mode === DECODER_MODES.PRACTICE_UNTIMED
        ? t('languageDecoder.practiceModeMsg', 'Untimed Practice Mode selected.')
        : t('languageDecoder.guidedModeMsg', 'Guided Challenge Mode selected (also untimed).')
    );
  };

  const handleStartGame = () => {
    if (activeScenario?.availability === 'unavailable') {
      setScreenPhase('playing');
      return;
    }
    setScreenPhase('playing');
    setStatusMessage(
      t('languageDecoder.startedMsg', 'Decoding started at Stage 1.')
    );
  };

  const handleChooseOption = (optionId) => {
    const updated = applyDecision({
      pack: scenarioPack,
      session,
      optionId,
      referenceDate: effectiveRefDate,
    });
    setSession(updated);
    const outcomeText = updated.lastDecision?.chosenWasPreferred
      ? t('languageDecoder.preferredOutcomeStatus', 'Accurate decode recorded.')
      : t('languageDecoder.reviewedOutcomeStatus', 'Decision recorded; compare with reviewed plain explanation.');
    setStatusMessage(outcomeText);
  };

  const handleOptionKeyDown = (event, index, optionsLength) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIndex = (index + 1) % optionsLength;
      optionButtonRefs.current[nextIndex]?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIndex = (index - 1 + optionsLength) % optionsLength;
      optionButtonRefs.current[prevIndex]?.focus();
    }
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(t('languageDecoder.hintRevealedMsg', 'Hint revealed with zero point penalty.'));
  };

  const handleAdvanceStage = () => {
    if (isDecoderComplete(scenarioPack, session)) {
      setScreenPhase('debrief');
      setStatusMessage(
        t('languageDecoder.debriefReadyMsg', 'All stages completed. Reviewed comparison ready.')
      );
      return;
    }
    const next = advanceToNextStage({ pack: scenarioPack, session });
    setSession(next);
    setStatusMessage(t('languageDecoder.nextStageMsg', 'Advanced to next decoding stage.'));
  };

  const handleRestartStage = () => {
    const restarted = restartCurrentStage({ pack: scenarioPack, session });
    setSession(restarted);
    setStatusMessage(t('languageDecoder.stageRestartedMsg', 'Current stage restarted.'));
  };

  const handleSwitchToAvailable = () => {
    const fallbackId = getDefaultAvailableScenarioId(scenarioPack);
    if (!fallbackId) return;
    const next = switchScenario({
      pack: scenarioPack,
      session,
      scenarioId: fallbackId,
      referenceDate: effectiveRefDate,
    });
    setSession(next);
    setScreenPhase('entry');
  };

  const activeClauseId =
    session?.lastDecision?.clauseId || currentNode?.clauseId || null;

  return (
    <div
      className="cld-shell"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen reader live status */}
      <div className="cld-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {!isOnline && <OfflineNoticeBanner t={t} />}

      <FictionalAndNonInferenceBanner
        educationalDisclaimer={scenarioPack.educationalDisclaimer}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {loadNotice && (
        <div className="cld-notice cld-notice--offline" role="status">
          <div className="cld-notice__body">
            <span>{loadNotice}</span>
          </div>
        </div>
      )}

      {/* Consent & Persistence Toolbar */}
      <section
        className="cld-card cld-storage-bar"
        aria-label="Local progress and consent controls"
      >
        <div className="cld-storage-bar__info">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <strong>
              {t('languageDecoder.storageTitle', 'Optional Progress Saving')}
            </strong>{' '}
            <span className="cld-code-tag">{storageScope}</span>
            <p className="cld-muted-text">
              {consentGranted
                ? t(
                    'languageDecoder.storageEnabledDesc',
                    'Saving enabled locally on this device with your consent. Zero personal documents or IDs are stored.'
                  )
                : t(
                    'languageDecoder.storageDisabledDesc',
                    'Progress stays in memory only until you explicitly opt in to save.'
                  )}
            </p>
          </div>
        </div>

        <div className="cld-storage-bar__actions">
          <button
            type="button"
            className={`cld-btn ${consentGranted ? 'cld-btn--ghost' : 'cld-btn--secondary'}`}
            onClick={handleToggleConsent}
          >
            <Save size={15} aria-hidden="true" />
            <span>
              {consentGranted
                ? t('languageDecoder.disableAndClear', 'Stop Saving & Delete Data')
                : t('languageDecoder.enableSaving', 'Save Progress (Consent)')}
            </span>
          </button>

          {savedSnapshot && screenPhase === 'entry' && (
            <button
              type="button"
              className="cld-btn cld-btn--primary"
              onClick={handleResumeSaved}
            >
              <Play size={15} aria-hidden="true" />
              <span>{t('languageDecoder.resumeSavedBtn', 'Resume Saved Game')}</span>
            </button>
          )}

          <button
            type="button"
            className="cld-btn cld-btn--ghost"
            onClick={handleResetProgress}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>{t('languageDecoder.resetProgressBtn', 'Reset Progress')}</span>
          </button>
        </div>
      </section>

      {/* ENTRY PHASE */}
      {screenPhase === 'entry' && (
        <>
          <section
            className="cld-card cld-entry-card"
            aria-labelledby="cld-entry-heading"
          >
            <div className="cld-entry-header">
              <div>
                <span className="cld-pill cld-pill--accent">
                  {t('languageDecoder.stagesBadge', '4-Stage Notice Decoder')}
                </span>
                <h2 id="cld-entry-heading" className="cld-section-title" style={{ marginTop: '0.5rem' }}>
                  {t(
                    'languageDecoder.entryHeading',
                    'Choose a Fictional Notice & Practice Mode'
                  )}
                </h2>
                <p className="cld-muted-text">
                  {t(
                    'languageDecoder.entrySubheading',
                    'Decode bureaucratic clauses, pinpoint statutory deadlines, pick safe required actions, verify appeal routes, and compare every answer against a reviewed plain-language guide.'
                  )}
                </p>
              </div>
            </div>

            {/* Mode Selection */}
            <div className="cld-mode-section">
              <h3 className="cld-subsection-title">
                {t('languageDecoder.modeHeading', 'Gameplay Mode (All Modes Untimed)')}
              </h3>
              <div className="cld-mode-grid" role="group" aria-label="Decoder gameplay modes">
                <button
                  type="button"
                  className={`cld-choice-card ${
                    session.mode === DECODER_MODES.PRACTICE_UNTIMED
                      ? 'cld-choice-card--selected'
                      : ''
                  }`}
                  aria-pressed={session.mode === DECODER_MODES.PRACTICE_UNTIMED}
                  onClick={() => handleSelectMode(DECODER_MODES.PRACTICE_UNTIMED)}
                >
                  <div className="cld-choice-card__title">
                    <Compass size={16} aria-hidden="true" />
                    <span>
                      {t(
                        'languageDecoder.practiceModeTitle',
                        'Untimed Practice Mode (Recommended)'
                      )}
                    </span>
                  </div>
                  <p className="cld-muted-text">
                    {t(
                      'languageDecoder.practiceModeDesc',
                      'Zero timers, zero competitive ranking, and free hints so you can read every clause calmly.'
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  className={`cld-choice-card ${
                    session.mode === DECODER_MODES.GUIDED_CHALLENGE
                      ? 'cld-choice-card--selected'
                      : ''
                  }`}
                  aria-pressed={session.mode === DECODER_MODES.GUIDED_CHALLENGE}
                  onClick={() => handleSelectMode(DECODER_MODES.GUIDED_CHALLENGE)}
                >
                  <div className="cld-choice-card__title">
                    <Sparkles size={16} aria-hidden="true" />
                    <span>
                      {t(
                        'languageDecoder.guidedModeTitle',
                        'Guided Decoder Reflection'
                      )}
                    </span>
                  </div>
                  <p className="cld-muted-text">
                    {t(
                      'languageDecoder.guidedModeDesc',
                      'Track educational skill growth across all 4 notice-reading dimensions without timers.'
                    )}
                  </p>
                </button>
              </div>
            </div>

            {/* Scenario Selection */}
            <div className="cld-scenario-section">
              <h3 className="cld-subsection-title">
                {t('languageDecoder.scenarioHeading', 'Select a Fictional Government Notice')}
              </h3>
              <div className="cld-scenario-grid" role="group" aria-label="Fictional notice scenarios">
                {scenariosList.map((sc) => {
                  const selected = sc.id === session.scenarioId;
                  const unavailable = sc.availability === 'unavailable';
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      className={`cld-choice-card ${
                        selected ? 'cld-choice-card--selected' : ''
                      } ${unavailable ? 'cld-choice-card--unavailable' : ''}`}
                      aria-pressed={selected}
                      onClick={() => handleSelectScenario(sc.id)}
                    >
                      <div className="cld-choice-card__top">
                        <span className="cld-code-tag">{sc.id}</span>
                        <span
                          className={`cld-pill ${
                            unavailable ? 'cld-pill--warning' : 'cld-pill--fictional'
                          }`}
                        >
                          {unavailable
                            ? t('languageDecoder.unavailableTag', 'Unavailable')
                            : t('languageDecoder.fictionalTag', 'Fictional')}
                        </span>
                      </div>
                      <h4 className="cld-choice-card__heading">
                        {resolveTextVariant(sc.title, isPlainLanguage, t)}
                      </h4>
                      <p className="cld-muted-text">
                        {resolveTextVariant(sc.summary, isPlainLanguage, t)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeScenario?.availability === 'unavailable' ? (
              <UnavailableScenarioState
                scenario={activeScenario}
                onSwitchAvailable={handleSwitchToAvailable}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            ) : (
              <div className="cld-entry-actions">
                <button
                  type="button"
                  className="cld-btn cld-btn--primary cld-btn--lg"
                  onClick={handleStartGame}
                >
                  <Play size={17} aria-hidden="true" />
                  <span>
                    {t('languageDecoder.startDecodingBtn', 'Start Decoding Notice')}
                  </span>
                </button>
              </div>
            )}
          </section>

          <NoticeDocumentCard
            scenario={activeScenario}
            showReviewedClauses={false}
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

      {/* PLAYING PHASE */}
      {screenPhase === 'playing' && (
        <>
          {activeScenario?.availability === 'unavailable' ? (
            <UnavailableScenarioState
              scenario={activeScenario}
              onSwitchAvailable={handleSwitchToAvailable}
              isPlainLanguage={isPlainLanguage}
              t={t}
            />
          ) : (
            <>
              {/* Stage Progress & Educational Skill Meter */}
              <section
                className="cld-card cld-hud"
                aria-label="Decoding progress and educational skills"
              >
                <div className="cld-hud__top">
                  <div>
                    <span className="cld-pill cld-pill--accent">
                      <Layers size={13} aria-hidden="true" />
                      <span>
                        Stage {Math.max(1, currentStageIndex + 1)} of {orderedLevels.length}
                      </span>
                    </span>
                    <h2 className="cld-section-title" style={{ marginTop: '0.45rem' }}>
                      {resolveTextVariant(currentLevel?.title, isPlainLanguage, t)}
                    </h2>
                    <p className="cld-muted-text">
                      {resolveTextVariant(currentLevel?.objective, isPlainLanguage, t)}
                    </p>
                  </div>

                  <div className="cld-hud__stats">
                    <div className="cld-stat-box">
                      <span className="cld-stat-label">
                        {t('languageDecoder.practicePoints', 'Practice Score')}
                      </span>
                      <strong className="cld-stat-value">{session.score}</strong>
                    </div>
                    <div className="cld-stat-box">
                      <span className="cld-stat-label">
                        {t('languageDecoder.modeLabel', 'Mode')}
                      </span>
                      <strong className="cld-stat-value cld-stat-value--sm">
                        {session.mode === DECODER_MODES.PRACTICE_UNTIMED
                          ? t('languageDecoder.untimedShort', 'Untimed Practice')
                          : t('languageDecoder.guidedShort', 'Guided Reflection')}
                      </strong>
                    </div>
                  </div>
                </div>

                <div
                  className="cld-progress-wrap"
                  role="progressbar"
                  aria-label="Notice decoding stage progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                >
                  <div
                    className="cld-progress-fill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div className="cld-skills-grid">
                  {DECODER_SKILLS.map((skillKey) => {
                    const meta = SKILL_META[skillKey];
                    const Icon = SKILL_ICONS[skillKey] || FileText;
                    const value = session.skills?.[skillKey] ?? 50;
                    return (
                      <div key={skillKey} className="cld-skill-chip">
                        <div className="cld-skill-chip__head">
                          <Icon size={14} aria-hidden="true" />
                          <span>
                            {isPlainLanguage ? meta.plainLabel : meta.label}
                          </span>
                          <strong>{value}/100</strong>
                        </div>
                        <div className="cld-mini-bar" aria-hidden="true">
                          <div
                            className="cld-mini-bar__fill"
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Two-Column Workspace: Fictional Notice Reference + Active Puzzle Decision */}
              <div className="cld-workspace-grid">
                <NoticeDocumentCard
                  scenario={activeScenario}
                  activeClauseId={activeClauseId}
                  showReviewedClauses={Boolean(session.lastDecision)}
                  isPlainLanguage={isPlainLanguage}
                  t={t}
                />

                <section
                  className="cld-card cld-puzzle-panel"
                  aria-labelledby="cld-puzzle-heading"
                >
                  <div className="cld-puzzle-panel__header">
                    <h3 id="cld-puzzle-heading" className="cld-section-title">
                      {t('languageDecoder.decodePromptHeading', 'Decode This Clause')}
                    </h3>
                    <div className="cld-puzzle-controls">
                      <button
                        type="button"
                        className="cld-btn cld-btn--ghost cld-btn--sm"
                        onClick={handleRestartStage}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>{t('languageDecoder.restartStageBtn', 'Restart Stage')}</span>
                      </button>
                      <button
                        type="button"
                        className="cld-btn cld-btn--ghost cld-btn--sm"
                        onClick={() => setScreenPhase('entry')}
                      >
                        <span>{t('languageDecoder.backToEntryBtn', 'Change Notice')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Active Decision Question */}
                  {currentNode && !session.pendingNextLevelId && session.status !== 'completed' && (
                    <div className="cld-question-block">
                      <p className="cld-question-text">
                        {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                      </p>

                      {/* Zero-Penalty Hints */}
                      {(currentNode.hints || []).length > 0 && (
                        <div className="cld-hints-area">
                          {currentNode.hints.map((hint) => {
                            const isRevealed = (session.revealedHintIds || []).includes(
                              hint.id
                            );
                            return (
                              <div key={hint.id} className="cld-hint-item">
                                <button
                                  type="button"
                                  className="cld-btn cld-btn--secondary cld-btn--sm"
                                  aria-expanded={isRevealed}
                                  onClick={() => handleRevealHint(hint.id)}
                                >
                                  <HelpCircle size={14} aria-hidden="true" />
                                  <span>
                                    {isRevealed
                                      ? t('languageDecoder.hintOpenLabel', 'Hint Shown (No Penalty)')
                                      : t('languageDecoder.showHintBtn', 'Show Hint (Free)')}
                                  </span>
                                </button>
                                {isRevealed && (
                                  <p className="cld-hint-body">
                                    {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Decision Options (Keyboard Arrow + Enter accessible) */}
                      <div
                        className="cld-options-list"
                        role="group"
                        aria-label="Decoding answer choices"
                      >
                        {(currentNode.options || []).map((option, idx) => (
                          <button
                            key={option.id}
                            ref={(el) => {
                              optionButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            className="cld-option-btn"
                            onClick={() => handleChooseOption(option.id)}
                            onKeyDown={(e) =>
                              handleOptionKeyDown(
                                e,
                                idx,
                                (currentNode.options || []).length
                              )
                            }
                          >
                            <span className="cld-option-index">{idx + 1}</span>
                            <span className="cld-option-label">
                              {resolveTextVariant(option.label, isPlainLanguage, t)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Immediate Feedback + Player Answer vs Reviewed Plain-Language Comparison */}
                  {session.lastDecision && (
                    <div
                      className="cld-feedback-panel"
                      role="region"
                      aria-label="Decision reasoning and reviewed plain-language comparison"
                    >
                      <div className="cld-feedback-head">
                        <span
                          className={`cld-pill ${
                            OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                            'cld-pill--neutral'
                          }`}
                        >
                          {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                            'Feedback'}
                        </span>
                        <span className="cld-code-tag">
                          +{session.lastDecision.pointsEarned} pts
                        </span>
                      </div>

                      <p className="cld-feedback-reasoning">
                        <strong>{t('languageDecoder.reasoningLabel', 'Why:')}</strong>{' '}
                        {resolveTextVariant(
                          session.lastDecision.reasoning,
                          isPlainLanguage,
                          t
                        )}
                      </p>

                      {/* Side-by-side comparison box */}
                      <div className="cld-compare-grid">
                        <div className="cld-compare-box cld-compare-box--player">
                          <span className="cld-compare-label">
                            {t('languageDecoder.yourAnswerLabel', 'Your Decoded Answer')}
                          </span>
                          <p>
                            {resolveTextVariant(
                              session.lastDecision.decodedAnswerText ||
                                session.lastDecision.optionLabel,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        </div>

                        <div className="cld-compare-box cld-compare-box--reviewed">
                          <span className="cld-compare-label">
                            <BookOpenCheck size={14} aria-hidden="true" />
                            <span>
                              {t(
                                'languageDecoder.reviewedExplanationLabel',
                                'Reviewed Plain-Language Explanation'
                              )}
                            </span>
                          </span>
                          <p>
                            {resolveTextVariant(
                              session.lastDecision.reviewedPlainComparison
                                ?.reviewedPlainExplanation,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="cld-evidence-box">
                        <strong>
                          {t(
                            'languageDecoder.preferredEvidenceHeading',
                            'Evidence Supporting Preferred Answer:'
                          )}
                        </strong>
                        <p className="cld-muted-text">
                          {resolveTextVariant(
                            session.lastDecision.preferredEvidenceSummary,
                            isPlainLanguage,
                            t
                          )}
                        </p>
                        {(session.lastDecision.preferredEvidenceSources || []).length > 0 && (
                          <div className="cld-inline-sources">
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

                      {(session.pendingNextLevelId || isDecoderComplete(scenarioPack, session)) && (
                        <div className="cld-stage-advance">
                          <button
                            type="button"
                            className="cld-btn cld-btn--primary"
                            onClick={handleAdvanceStage}
                          >
                            <span>
                              {isDecoderComplete(scenarioPack, session)
                                ? t(
                                    'languageDecoder.viewDebriefBtn',
                                    'View Full Plain-Language Comparison & Debrief'
                                  )
                                : t('languageDecoder.nextStageBtn', 'Continue to Next Stage')}
                            </span>
                            <ArrowRight size={16} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}

      {/* DEBRIEF PHASE */}
      {screenPhase === 'debrief' && (
        <>
          <section
            className="cld-card cld-debrief-card"
            aria-labelledby="cld-debrief-heading"
          >
            <div className="cld-debrief-header">
              <div>
                <span className="cld-pill cld-pill--success">
                  <Award size={14} aria-hidden="true" />
                  <span>
                    {t('languageDecoder.debriefBadge', 'Notice Decoding Complete')}
                  </span>
                </span>
                <h2 id="cld-debrief-heading" className="cld-section-title" style={{ marginTop: '0.5rem' }}>
                  {t(
                    'languageDecoder.debriefHeading',
                    'Your Decoded Answers vs Reviewed Plain-Language Guide'
                  )}
                </h2>
                <p className="cld-muted-text">
                  {resolveTextVariant(debrief.scenarioTitle, isPlainLanguage, t)} ·{' '}
                  {debrief.jurisdiction} · Effective {debrief.effectiveDate}
                </p>
              </div>

              <div className="cld-hud__stats">
                <div className="cld-stat-box">
                  <span className="cld-stat-label">
                    {t('languageDecoder.finalScoreLabel', 'Educational Score')}
                  </span>
                  <strong className="cld-stat-value">{debrief.totalScore}</strong>
                </div>
                <div className="cld-stat-box">
                  <span className="cld-stat-label">
                    {t('languageDecoder.preferredMatchesLabel', 'Preferred Matches')}
                  </span>
                  <strong className="cld-stat-value">
                    {debrief.preferredMatches}/{debrief.totalDecisions}
                  </strong>
                </div>
              </div>
            </div>

            {/* Educational Non-Inference Note */}
            <div className="cld-notice cld-notice--non-inference" role="note">
              <div className="cld-notice__icon" aria-hidden="true">
                <CheckCircle2 size={18} />
              </div>
              <div className="cld-notice__body">
                <strong>
                  {t(
                    'languageDecoder.debriefNonInferenceTitle',
                    'No Legal Eligibility, Risk, Credibility, or Entitlement Inferred'
                  )}
                </strong>
                <span>
                  {t(
                    'languageDecoder.debriefNonInferenceDesc',
                    'This debrief compares your decoding practice with a reviewed plain-language explanation for learning only.'
                  )}
                </span>
              </div>
            </div>

            {/* Reviewed Notice Plain-Language Brief */}
            {debrief.reviewedPlainBrief && (
              <div className="cld-brief-grid">
                <div className="cld-brief-card">
                  <h3>{t('languageDecoder.briefSummaryTitle', 'Plain Summary')}</h3>
                  <p>
                    {resolveTextVariant(
                      debrief.reviewedPlainBrief.summary,
                      isPlainLanguage,
                      t
                    )}
                  </p>
                </div>
                <div className="cld-brief-card">
                  <h3>{t('languageDecoder.briefDeadlinesTitle', 'Key Deadlines')}</h3>
                  <p>
                    {resolveTextVariant(
                      debrief.reviewedPlainBrief.deadlineSummary,
                      isPlainLanguage,
                      t
                    )}
                  </p>
                </div>
                <div className="cld-brief-card">
                  <h3>{t('languageDecoder.briefActionsTitle', 'Required Actions')}</h3>
                  <p>
                    {resolveTextVariant(
                      debrief.reviewedPlainBrief.requiredActionSummary,
                      isPlainLanguage,
                      t
                    )}
                  </p>
                </div>
                <div className="cld-brief-card">
                  <h3>{t('languageDecoder.briefAppealsTitle', 'Appeal Route')}</h3>
                  <p>
                    {resolveTextVariant(
                      debrief.reviewedPlainBrief.appealRouteSummary,
                      isPlainLanguage,
                      t
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Decision-by-Decision Comparison Table */}
            <div className="cld-comparison-table-wrap">
              <h3 className="cld-subsection-title">
                {t(
                  'languageDecoder.clauseComparisonHeading',
                  'Clause-by-Clause Player vs Reviewed Plain-Language Comparison'
                )}
              </h3>
              <table className="cld-comparison-table">
                <thead>
                  <tr>
                    <th scope="col">{t('languageDecoder.colClause', 'Notice Topic & Citation')}</th>
                    <th scope="col">{t('languageDecoder.colPlayer', 'Your Decoded Answer')}</th>
                    <th scope="col">{t('languageDecoder.colReviewed', 'Reviewed Plain Explanation')}</th>
                    <th scope="col">{t('languageDecoder.colTakeaway', 'Key Takeaway')}</th>
                  </tr>
                </thead>
                <tbody>
                  {debrief.comparisons.map((row) => (
                    <tr key={row.nodeId}>
                      <td>
                        <strong>
                          {resolveTextVariant(row.categoryLabel, isPlainLanguage, t)}
                        </strong>
                        <div className="cld-code-tag">{row.clauseCitation}</div>
                      </td>
                      <td>
                        <span
                          className={`cld-pill ${
                            row.chosenWasPreferred ? 'cld-pill--success' : 'cld-pill--warning'
                          }`}
                        >
                          {row.chosenWasPreferred ? 'Matched Preferred' : 'Alternative Choice'}
                        </span>
                        <p className="cld-table-copy">
                          {resolveTextVariant(row.playerDecodedAnswer, isPlainLanguage, t)}
                        </p>
                      </td>
                      <td>
                        <p className="cld-table-copy">
                          {resolveTextVariant(row.reviewedPlainExplanation, isPlainLanguage, t)}
                        </p>
                      </td>
                      <td>
                        <p className="cld-table-copy">
                          {resolveTextVariant(row.keyTakeaway, isPlainLanguage, t)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cld-debrief-actions">
              <button
                type="button"
                className="cld-btn cld-btn--primary"
                onClick={handleResetProgress}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>
                  {t('languageDecoder.playAgainBtn', 'Practice Another Notice')}
                </span>
              </button>
            </div>
          </section>

          <NoticeDocumentCard
            scenario={activeScenario}
            showReviewedClauses
            isPlainLanguage={isPlainLanguage}
            t={t}
          />

          <ProvenanceAndSourcesPanel
            provenanceSummary={debrief.provenance}
            referenceDate={effectiveRefDate}
            t={t}
          />
        </>
      )}
    </div>
  );
}
