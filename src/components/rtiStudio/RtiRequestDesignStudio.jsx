import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/rtiStudioSchema.js';
import {
  advanceToNextLevel,
  applyStudioDecision,
  buildStudioSummary,
  createStudioSession,
  evaluateSourceProvenance,
  getCurrentLevel,
  getCurrentLevelState,
  getCurrentNode,
  inspectRecordClue,
  restartLevel,
  restartStudio,
  revealStudioHint,
  selectLevel,
} from '../../services/rtiStudioEngine.js';
import {
  deleteAllStudioData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../../services/rtiStudioStorage.js';
import {
  ConsentPrivacyBar,
  NonInferenceNotice,
  ProvenanceBanner,
  StudioStateNotice,
  SyntheticPracticeBanner,
} from './RtiStudioBadges.jsx';
import RtiDraftPreview from './RtiDraftPreview.jsx';

const OUTCOME_BADGE_MAP = {
  record_seeking: { label: 'Record-Seeking Framing', tone: 'verified' },
  asks_explanation: { label: 'Asks for Explanation / Opinion', tone: 'warning' },
  too_broad: { label: 'Scope Too Broad (Sec. 7(9))', tone: 'warning' },
  wrong_custodian: { label: 'Wrong Custodian (Sec. 6)', tone: 'warning' },
  pii_risk: { label: 'Personal PII Risk (Sec. 8(1)(j))', tone: 'danger' },
  bundle_overload: { label: 'Multi-Subject Overload', tone: 'warning' },
};

export default function RtiRequestDesignStudio({
  scenarioPack,
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  t = (_k, fb) => fb,
  referenceDate = null,
}) {
  const packValidation = useMemo(() => {
    if (!scenarioPack) return { valid: false, errors: ['Scenario pack is missing.'] };
    return validateScenarioPack(scenarioPack);
  }, [scenarioPack]);

  const [consentGranted, setConsentGranted] = useState(() => readStorageConsent());
  const [storageMessage, setStorageMessage] = useState('');

  const [session, setSession] = useState(() => {
    if (!scenarioPack || !packValidation.valid) return null;
    const saved = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion
    );
    if (saved.status === 'resumed' && saved.session) {
      return saved.session;
    }
    return createStudioSession(scenarioPack);
  });

  useEffect(() => {
    if (!scenarioPack || !packValidation.valid || !session) return;
    if (consentGranted) {
      const res = saveProgressWithConsent(session);
      if (!res.ok && res.reason === 'sensitive_data_rejected') {
        setStorageMessage(
          t(
            'rtiStudio.sensitiveRejected',
            'Save blocked: sensitive personal data is never allowed in practice storage.'
          )
        );
      }
    }
  }, [session, consentGranted, scenarioPack, packValidation.valid, t]);

  const provenance = useMemo(() => {
    if (!scenarioPack?.sources) {
      return { verifiedOfficial: [], staleOrUnverified: [], hasFlaggedMaterial: false };
    }
    return evaluateSourceProvenance(
      scenarioPack.sources,
      referenceDate || new Date()
    );
  }, [scenarioPack, referenceDate]);

  if (loading) {
    return (
      <div className={`rti-studio ${reducedMotion ? 'rti-reduced-motion' : ''}`}>
        <StudioStateNotice state="loading" t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`rti-studio ${reducedMotion ? 'rti-reduced-motion' : ''}`}>
        <StudioStateNotice
          state="error"
          errorMessage={typeof error === 'string' ? error : error?.message}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  if (!scenarioPack || !packValidation.valid) {
    const isEmptyPack =
      scenarioPack &&
      Array.isArray(scenarioPack.levels) &&
      scenarioPack.levels.length === 0;
    return (
      <div className={`rti-studio ${reducedMotion ? 'rti-reduced-motion' : ''}`}>
        <StudioStateNotice
          state={isEmptyPack ? 'empty' : 'unavailable'}
          errorMessage={
            isEmptyPack ? '' : packValidation.errors.slice(0, 2).join(' • ')
          }
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  const activeSession = session || createStudioSession(scenarioPack);
  const currentLevel = getCurrentLevel(scenarioPack, activeSession);
  const currentLevelState = getCurrentLevelState(scenarioPack, activeSession);
  const currentNode = getCurrentNode(scenarioPack, activeSession);
  const summary = buildStudioSummary(scenarioPack, activeSession);

  const lastDecision =
    currentLevelState?.decisions?.[currentLevelState.decisions.length - 1] || null;
  const revealedHintCount = currentNode
    ? currentLevelState?.revealedHints?.[currentNode.id] || 0
    : 0;
  const visibleHints = currentNode
    ? (currentNode.hints || []).slice(0, revealedHintCount)
    : [];

  const handleChooseOption = (optionId) => {
    const result = applyStudioDecision(scenarioPack, activeSession, optionId);
    if (!result.error) {
      setSession(result.session);
    }
  };

  const handleRevealHint = () => {
    const result = revealStudioHint(scenarioPack, activeSession);
    setSession(result.session);
  };

  const handleInspectClue = (clueId) => {
    setSession(inspectRecordClue(scenarioPack, activeSession, clueId));
  };

  const handleSelectLevel = (idx) => {
    setSession(selectLevel(scenarioPack, activeSession, idx));
  };

  const handleNextLevel = () => {
    setSession(advanceToNextLevel(scenarioPack, activeSession));
  };

  const handleRestartLevel = () => {
    setSession(restartLevel(scenarioPack, activeSession));
    setStorageMessage(
      t('rtiStudio.levelRestarted', 'Current level reset to initial draft.')
    );
  };

  const handleRestartStudio = () => {
    const fresh = restartStudio(scenarioPack);
    setSession(fresh);
    setStorageMessage(
      t('rtiStudio.studioRestarted', 'All levels reset for fresh practice.')
    );
  };

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent();
      setConsentGranted(true);
      const saveRes = saveProgressWithConsent(activeSession);
      setStorageMessage(
        saveRes.ok
          ? t(
              'rtiStudio.consentSavedMsg',
              'Consent granted. Practice progress is now saved locally.'
            )
          : t('rtiStudio.consentSaveWarn', 'Consent granted, but local storage is unavailable.')
      );
    } else {
      deleteAllStudioData();
      setConsentGranted(false);
      setStorageMessage(
        t(
          'rtiStudio.consentRevokedMsg',
          'Consent removed and saved local progress deleted.'
        )
      );
    }
  };

  const handleResetProgressOnly = () => {
    resetProgressOnly();
    const fresh = restartStudio(scenarioPack);
    setSession(fresh);
    setStorageMessage(
      t(
        'rtiStudio.progressResetOnlyMsg',
        'Practice progress cleared; your consent setting was kept.'
      )
    );
  };

  const handleDeleteAllData = () => {
    deleteAllStudioData();
    setConsentGranted(false);
    setSession(restartStudio(scenarioPack));
    setStorageMessage(
      t(
        'rtiStudio.allDataDeletedMsg',
        'All saved progress and storage consent have been permanently deleted from this browser.'
      )
    );
  };

  const textOpts = { plainLanguage: isPlainLanguage, t };

  return (
    <div
      className={`rti-studio ${reducedMotion ? 'rti-reduced-motion' : ''}`}
      data-practice-mode={scenarioPack.practiceMode}
    >
      <div className="rti-sr-only" role="status" aria-live="polite">
        {currentLevel
          ? `${resolveTextVariant(currentLevel.title, textOpts)} — ${summary.totalScore}/${summary.maxPossibleScore}`
          : ''}
      </div>
      {!isOnline && <StudioStateNotice state="offline" t={t} />}

      <div className="rti-banners-stack">
        <SyntheticPracticeBanner
          syntheticNotice={scenarioPack.syntheticNotice}
          isPlainLanguage={isPlainLanguage}
          t={t}
        />
        <NonInferenceNotice
          nonInferenceNotice={scenarioPack.nonInferenceNotice}
          isPlainLanguage={isPlainLanguage}
          t={t}
        />
      </div>

      {/* Untimed practice mode & quick controls */}
      <section className="rti-panel rti-toolbar-panel" aria-label="Practice controls">
        <div className="rti-toolbar-left">
          <span className="rti-badge rti-badge--accent">
            <BookOpen size={14} aria-hidden="true" />
            <span>
              {t(
                'rtiStudio.untimedBadge',
                'Untimed Practice Mode — Learn at your pace'
              )}
            </span>
          </span>
          <span className="rti-meta-pill">
            {t('rtiStudio.levelsCompletedLabel', 'Levels Completed')}:{' '}
            {summary.completedLevels}/{summary.totalLevels}
          </span>
          <span className="rti-meta-pill">
            {t('rtiStudio.learningScoreLabel', 'Practice Mastery')}:{' '}
            {summary.totalScore}/{summary.maxPossibleScore}
          </span>
          {isPlainLanguage && (
            <span className="rti-badge rti-badge--verified">
              {t('rtiStudio.plainModeActive', 'Plain Language Active')}
            </span>
          )}
        </div>

        <div className="rti-toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary rti-btn"
            onClick={handleRestartLevel}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>{t('rtiStudio.restartLevel', 'Restart Level')}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary rti-btn"
            onClick={handleRestartStudio}
          >
            <span>{t('rtiStudio.restartStudio', 'Restart All')}</span>
          </button>
        </div>
      </section>

      {/* Level Stepper */}
      <nav
        className="rti-stepper"
        aria-label={t('rtiStudio.levelStepperAria', 'RTI Studio Levels')}
      >
        {scenarioPack.levels.map((lvl, idx) => {
          const st = activeSession.levelStates[lvl.id];
          const isActive = idx === activeSession.currentLevelIndex;
          const isDone = Boolean(st?.completed);
          return (
            <button
              key={lvl.id}
              type="button"
              className={`rti-step-btn ${isActive ? 'rti-step-btn--active' : ''} ${
                isDone ? 'rti-step-btn--done' : ''
              }`}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => handleSelectLevel(idx)}
            >
              <span className="rti-step-btn__num">
                {isDone ? (
                  <CheckCircle2 size={15} aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </span>
              <span className="rti-step-btn__title">
                {resolveTextVariant(lvl.title, textOpts)}
              </span>
              <span className="rti-step-btn__score">
                {st?.score || 0}/{lvl.maxScore}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main two-column workspace */}
      <div className="rti-workspace-grid">
        <div className="rti-puzzle-column">
          <section
            className="rti-panel rti-level-card"
            aria-labelledby="rti-level-heading"
          >
            <div className="rti-panel__header">
              <div>
                <h2 id="rti-level-heading" className="rti-level-title">
                  {resolveTextVariant(currentLevel.title, textOpts)}
                </h2>
                <p className="rti-level-summary">
                  {resolveTextVariant(currentLevel.summary, textOpts)}
                </p>
              </div>
              <span className="rti-meta-pill">
                {currentLevelState.score}/{currentLevel.maxScore} pts
              </span>
            </div>

            {currentNode ? (
              <div className="rti-node-body">
                <div className="rti-step-tag">{currentNode.stepLabel}</div>

                <div className="rti-raw-query-box">
                  <span className="rti-raw-query-box__label">
                    {t(
                      'rtiStudio.rawCitizenPromptLabel',
                      'Initial Unframed Citizen Query (Needs Repair):'
                    )}
                  </span>
                  <p className="rti-raw-query-box__text">
                    {resolveTextVariant(currentNode.rawCitizenQuery, textOpts)}
                  </p>
                </div>

                <p className="rti-dept-context">
                  <strong>
                    {t('rtiStudio.contextLabel', 'Synthetic Department Context')}:
                  </strong>{' '}
                  {currentNode.departmentContext}
                </p>

                <h3 id="rti-decision-prompt" className="rti-decision-prompt">
                  {resolveTextVariant(currentNode.prompt, textOpts)}
                </h3>

                {/* Progressive Hints */}
                <div className="rti-hints-bar">
                  <button
                    type="button"
                    className="btn btn-secondary rti-btn"
                    aria-expanded={revealedHintCount > 0}
                    aria-controls={`hints-list-${currentNode.id}`}
                    disabled={
                      revealedHintCount >= (currentNode.hints || []).length
                    }
                    onClick={handleRevealHint}
                  >
                    <Lightbulb size={15} aria-hidden="true" />
                    <span>
                      {revealedHintCount >= (currentNode.hints || []).length
                        ? t('rtiStudio.allHintsShown', 'All Hints Shown')
                        : `${t('rtiStudio.showHint', 'Show Hint')} (${revealedHintCount}/${
                            (currentNode.hints || []).length
                          })`}
                    </span>
                  </button>
                </div>

                {visibleHints.length > 0 && (
                  <ul
                    id={`hints-list-${currentNode.id}`}
                    className="rti-hints-list"
                    aria-live="polite"
                  >
                    {visibleHints.map((hint, i) => (
                      <li key={hint.id} className="rti-hint-item">
                        <strong>Hint {i + 1}:</strong>{' '}
                        {resolveTextVariant(hint.text, textOpts)}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Decision Options */}
                <div
                  className="rti-options-list"
                  role="group"
                  aria-labelledby="rti-decision-prompt"
                >
                  {currentNode.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="rti-option-card"
                      onClick={() => handleChooseOption(option.id)}
                    >
                      <span className="rti-option-card__text">
                        {resolveTextVariant(option.label, textOpts)}
                      </span>
                      <ChevronRight
                        size={18}
                        className="rti-option-card__arrow"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rti-level-complete" role="status" aria-live="polite">
                <div className="rti-level-complete__head">
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <h3>
                    {t('rtiStudio.levelCompleteHeading', 'Level Completed')} —{' '}
                    {currentLevelState.score}/{currentLevel.maxScore}{' '}
                    {t('rtiStudio.practicePoints', 'practice points')}
                  </h3>
                </div>
                <p>
                  {t(
                    'rtiStudio.levelCompleteBody',
                    'Review the reasoning and evidence below, inspect your live RTI draft, or advance to the next level.'
                  )}
                </p>
                <div className="rti-level-complete__actions">
                  {activeSession.currentLevelIndex <
                    scenarioPack.levels.length - 1 && (
                    <button
                      type="button"
                      className="btn btn-primary rti-btn"
                      onClick={handleNextLevel}
                    >
                      <span>{t('rtiStudio.nextLevel', 'Next Level')}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary rti-btn"
                    onClick={handleRestartLevel}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t('rtiStudio.replayLevel', 'Replay Level')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Immediate Reasoning & Evidence Feedback */}
            {lastDecision && (
              <section
                className="rti-feedback-box"
                aria-label={t(
                  'rtiStudio.decisionFeedbackAria',
                  'Reasoning and evidence for your decision'
                )}
                aria-live="polite"
              >
                <div className="rti-feedback-box__header">
                  <strong>
                    {t('rtiStudio.latestFeedbackTitle', 'Decision Reasoning & Evidence')}
                  </strong>
                  <span
                    className={`rti-badge rti-badge--${
                      OUTCOME_BADGE_MAP[lastDecision.outcomeType]?.tone || 'accent'
                    }`}
                  >
                    {OUTCOME_BADGE_MAP[lastDecision.outcomeType]?.label ||
                      lastDecision.outcomeType}{' '}
                    (+{lastDecision.scoreDelta})
                  </span>
                </div>
                <p className="rti-feedback-box__reasoning">
                  <strong>{t('rtiStudio.reasoningLabel', 'Reasoning')}:</strong>{' '}
                  {resolveTextVariant(lastDecision.reasoning, textOpts)}
                </p>
                <p className="rti-feedback-box__evidence">
                  <strong>{t('rtiStudio.evidenceLabel', 'Statutory Evidence')}:</strong>{' '}
                  {resolveTextVariant(lastDecision.evidence, textOpts)}
                </p>
                <div className="rti-feedback-sources">
                  {(lastDecision.sourceIds || []).map((sid) => {
                    const src = scenarioPack.sources?.[sid];
                    if (!src) return null;
                    return (
                      <span
                        key={sid}
                        className={`rti-source-chip ${
                          src.isUnverified ? 'rti-source-chip--warn' : ''
                        }`}
                      >
                        {src.title}
                        {src.isUnverified ? ' [Unverified]' : ''}
                      </span>
                    );
                  })}
                </div>
              </section>
            )}
          </section>

          {/* Non-Competitive Learning Summary */}
          {summary.allLevelsCompleted && (
            <section
              className="rti-panel rti-summary-panel"
              aria-labelledby="rti-summary-heading"
            >
              <div className="rti-panel__header">
                <h2 id="rti-summary-heading" className="rti-panel__title">
                  <Sparkles size={18} aria-hidden="true" />
                  <span>
                    {t(
                      'rtiStudio.learningSummaryTitle',
                      'Non-Competitive Learning Summary'
                    )}
                  </span>
                </h2>
                <span className="rti-badge rti-badge--accent">
                  {summary.band?.title}
                </span>
              </div>
              <p className="rti-summary-desc">{summary.band?.description}</p>
              <p className="rti-summary-score">
                Total Practice Mastery: {summary.totalScore}/{summary.maxPossibleScore}{' '}
                ({Math.round(summary.ratio * 100)}%) —{' '}
                <em>
                  Untimed learning reflection only; never predicts legal outcomes or
                  eligibility.
                </em>
              </p>
            </section>
          )}
        </div>

        <RtiDraftPreview
          level={currentLevel}
          levelState={currentLevelState}
          currentNode={currentNode}
          onInspectClue={handleInspectClue}
          t={t}
        />
      </div>

      <ConsentPrivacyBar
        consentGranted={consentGranted}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleResetProgressOnly}
        onDeleteAllData={handleDeleteAllData}
        storageMessage={storageMessage}
        t={t}
      />

      <ProvenanceBanner
        provenance={provenance}
        isOnline={isOnline}
        dataVersion={scenarioPack.dataVersion}
        reviewedAt={scenarioPack.reviewedAt}
        t={t}
      />
    </div>
  );
}
