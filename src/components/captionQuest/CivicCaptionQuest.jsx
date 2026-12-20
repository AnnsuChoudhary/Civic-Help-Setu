import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/captionQuestSchema.js';
import {
  advanceToNextLevel,
  applyDecision,
  createQuestSession,
  evaluateSourceProvenance,
  getCurrentLevel,
  getCurrentNode,
  restartLevel,
  revealHint,
  runAutomatedNoticeChecks,
  selectLevel,
  setLanguagePreview,
  summarizeQuestCompletion,
  toggleHumanReviewCheck,
} from '../../services/captionQuestEngine.js';
import {
  deleteAllQuestData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  revokeStorageConsent,
  saveProgressWithConsent,
} from '../../services/captionQuestStorage.js';
import {
  ConsentPrivacyBar,
  NonInferenceNotice,
  ProvenanceBanner,
  QuestStateNotice,
  SyntheticPracticeBanner,
} from './CaptionQuestBadges.jsx';
import NoticeRepairPreview from './NoticeRepairPreview.jsx';

const SKILL_LABELS = Object.freeze({
  headings: 'Meaningful Headings',
  reading_order: 'Reading Order',
  alt_text: 'Alt Text & Visuals',
  captions: 'Captions & Transcripts',
  plain_language: 'Plain Language',
  multilingual: 'Multilingual Equivalents',
});

const OUTCOME_BADGE_LABELS = Object.freeze({
  best_practice: 'Best Practice Repair',
  partial_fix: 'Partial Repair',
  needs_human_review: 'Needs Human Review',
  barrier_remains: 'Accessibility Barrier Remains',
});

/**
 * Main interactive workspace for Civic Accessibility Caption Quest (#3551).
 */
export default function CivicCaptionQuest({
  scenarioPack,
  initialSession = null,
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  t = (_k, fb) => fb,
  referenceDate = null,
}) {
  const effectiveRefDate = useMemo(() => referenceDate || new Date(), [referenceDate]);

  const validation = useMemo(() => {
    if (!scenarioPack) return { valid: false, errors: ['Scenario pack is unavailable.'] };
    return validateScenarioPack(scenarioPack);
  }, [scenarioPack]);

  const isEmptyPack = Boolean(
    scenarioPack && Array.isArray(scenarioPack.levels) && scenarioPack.levels.length === 0
  );

  const [consentGranted, setConsentGranted] = useState(() => readStorageConsent());
  const [storageMessage, setStorageMessage] = useState('');
  const [selectedOptionId, setSelectedOptionId] = useState(null);

  const [session, setSession] = useState(() => {
    if (initialSession) return initialSession;
    if (!scenarioPack || !validation.valid || isEmptyPack) return null;

    const resumed = loadProgressIfConsented(scenarioPack.dataVersion, scenarioPack.schemaVersion);
    if (resumed.status === 'resumed' && resumed.session) {
      return resumed.session;
    }

    return createQuestSession({
      pack: scenarioPack,
      referenceDate: effectiveRefDate,
    });
  });

  useEffect(() => {
    if (initialSession) return;
    if (!scenarioPack || !validation.valid || isEmptyPack) return;

    const resumed = loadProgressIfConsented(scenarioPack.dataVersion, scenarioPack.schemaVersion);
    if (resumed.status === 'version_mismatch' || resumed.status === 'data_version_mismatch' || resumed.status === 'schema_version_mismatch') {
      setStorageMessage('Saved progress came from an older scenario version and was cleared for accuracy.');
      resetProgressOnly();
    } else if (resumed.status === 'resumed') {
      setStorageMessage('Resumed your saved practice progress.');
    }
  }, [initialSession, scenarioPack, validation.valid, isEmptyPack]);

  const persistIfAllowed = (nextSession) => {
    if (!consentGranted || !nextSession) return;
    const res = saveProgressWithConsent(nextSession);
    if (!res.ok) {
      setStorageMessage(`Could not save progress (${res.reason}).`);
    } else {
      setStorageMessage('Progress saved locally with your consent.');
    }
  };

  const provenance = useMemo(
    () => evaluateSourceProvenance(scenarioPack?.sources || {}, effectiveRefDate),
    [scenarioPack, effectiveRefDate]
  );

  const currentLevel = useMemo(
    () => (session && scenarioPack ? getCurrentLevel(session, scenarioPack) : null),
    [session, scenarioPack]
  );

  const currentNode = useMemo(
    () => (session && scenarioPack ? getCurrentNode(session, scenarioPack) : null),
    [session, scenarioPack]
  );

  const automatedCheckReport = useMemo(() => {
    if (!session?.activeNoticeArtifact || !currentNode?.automatedRules) return null;
    return runAutomatedNoticeChecks(session.activeNoticeArtifact, currentNode.automatedRules);
  }, [session?.activeNoticeArtifact, currentNode]);

  const completionSummary = useMemo(() => {
    if (!session?.isQuestComplete || !scenarioPack) return null;
    return summarizeQuestCompletion(session, scenarioPack);
  }, [session, scenarioPack]);

  if (loading) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="loading"
          title={t('captionQuest.loadingTitle', 'Loading notice repair scenarios…')}
          message={t(
            'captionQuest.loadingMessage',
            'Preparing synthetic public notice drafts, automated checks, and accessibility references.'
          )}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="error"
          title={t('captionQuest.errorTitle', 'Unable to load Caption Quest')}
          message={typeof error === 'string' ? error : 'An unexpected error occurred loading practice scenarios.'}
          actionLabel={onRetry ? t('captionQuest.retry', 'Retry') : undefined}
          onAction={onRetry || undefined}
        />
      </div>
    );
  }

  if (!scenarioPack) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="unavailable"
          title={t('captionQuest.unavailableTitle', 'Scenario content unavailable')}
          message={t(
            'captionQuest.unavailableMessage',
            'The requested public notice editing pack is temporarily unavailable. Check back or reload.'
          )}
          actionLabel={onRetry ? t('captionQuest.retry', 'Reload Pack') : undefined}
          onAction={onRetry || undefined}
        />
      </div>
    );
  }

  if (isEmptyPack) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="empty"
          title={t('captionQuest.emptyTitle', 'No notice repair levels available yet')}
          message={t(
            'captionQuest.emptyMessage',
            'This scenario pack currently contains zero levels. Add levels using the contributor schema guide.'
          )}
        />
      </div>
    );
  }

  if (!validation.valid || !session) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="error"
          title={t('captionQuest.invalidPackTitle', 'Scenario pack validation failed')}
          message={validation.errors.join(' ')}
        />
      </div>
    );
  }

  if (!currentLevel || !currentNode) {
    return (
      <div className="ccq-quest">
        <QuestStateNotice
          stateKind="unavailable"
          title={t('captionQuest.nodeUnavailableTitle', 'Requested level or step unavailable')}
          message={t(
            'captionQuest.nodeUnavailableMessage',
            'The selected notice step could not be found. Restart the quest to return to Level 1.'
          )}
          actionLabel={t('captionQuest.restartQuest', 'Restart Quest')}
          onAction={() => {
            const fresh = createQuestSession({ pack: scenarioPack, referenceDate: effectiveRefDate });
            setSession(fresh);
            setSelectedOptionId(null);
            persistIfAllowed(fresh);
          }}
        />
      </div>
    );
  }

  const revealedHintIds = session.revealedHintIds?.[currentNode.id] || [];
  const revealedHints = (currentNode.hints || []).filter((h) => revealedHintIds.includes(h.id));
  const hasMoreHints = (currentNode.hints || []).length > revealedHints.length;
  const completedHumanChecks = session.humanReviewChecksDone?.[currentNode.id] || [];

  const handleToggleConsent = (granted) => {
    if (granted) {
      grantStorageConsent();
      setConsentGranted(true);
      const res = saveProgressWithConsent(session);
      setStorageMessage(res.ok ? 'Explicit consent granted. Progress saved locally.' : `Save paused (${res.reason}).`);
    } else {
      revokeStorageConsent();
      resetProgressOnly();
      setConsentGranted(false);
      setStorageMessage('Consent removed and local progress cleared.');
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly();
    const fresh = createQuestSession({ pack: scenarioPack, referenceDate: effectiveRefDate });
    setSession(fresh);
    setSelectedOptionId(null);
    if (consentGranted) {
      saveProgressWithConsent(fresh);
      setStorageMessage('Progress reset to Level 1 (consent kept).');
    } else {
      setStorageMessage('Practice session restarted.');
    }
  };

  const handleDeleteAllData = () => {
    deleteAllQuestData();
    setConsentGranted(false);
    const fresh = createQuestSession({ pack: scenarioPack, referenceDate: effectiveRefDate });
    setSession(fresh);
    setSelectedOptionId(null);
    setStorageMessage('All saved browser progress and consent preferences deleted.');
  };

  const handleRevealHint = () => {
    const next = revealHint(session, currentNode.id, scenarioPack);
    setSession(next);
    persistIfAllowed(next);
  };

  const handleToggleHumanCheck = (checkId) => {
    const next = toggleHumanReviewCheck(session, currentNode.id, checkId);
    setSession(next);
    persistIfAllowed(next);
  };

  const handleLanguagePreviewChange = (code) => {
    const next = setLanguagePreview(session, code);
    setSession(next);
    persistIfAllowed(next);
  };

  const handleSubmitDecision = () => {
    if (!selectedOptionId) return;
    const next = applyDecision(session, selectedOptionId, scenarioPack);
    setSession(next);
    setSelectedOptionId(null);
    persistIfAllowed(next);
  };

  const handleNextLevel = () => {
    const next = advanceToNextLevel(session, scenarioPack);
    setSession(next);
    setSelectedOptionId(null);
    persistIfAllowed(next);
  };

  const handleSelectLevel = (levelId) => {
    const next = selectLevel(session, levelId, scenarioPack);
    setSession(next);
    setSelectedOptionId(null);
    persistIfAllowed(next);
  };

  const handleRestartCurrentLevel = () => {
    const next = restartLevel(session, scenarioPack, currentLevel.id);
    setSession(next);
    setSelectedOptionId(null);
    persistIfAllowed(next);
  };

  const lastFeedbackSources = (session.lastFeedback?.evidenceSourceIds || [])
    .map((id) => scenarioPack.sources?.[id])
    .filter(Boolean);

  return (
    <div
      className={`ccq-quest ${reducedMotion ? 'ccq-reduced-motion' : ''}`}
      data-practice-mode={session.practiceMode}
    >
      {!isOnline && (
        <QuestStateNotice
          compact
          stateKind="offline"
          title={t('captionQuest.offlineTitle', 'Offline Practice Mode Active')}
          message={t(
            'captionQuest.offlineMessage',
            'You appear to be offline. All synthetic public notice levels and local automated checks continue working without internet; external reference links are paused.'
          )}
        />
      )}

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

      {/* Untimed Mode & Progress Overview */}
      <section className="ccq-panel ccq-status-bar" aria-label="Practice mode and progress">
        <div className="ccq-status-bar__pills">
          <span className="ccq-badge ccq-badge--untimed">
            <Clock size={14} aria-hidden="true" />
            <span>{t('captionQuest.untimedBadge', 'Untimed Practice Mode — Learn at your pace')}</span>
          </span>
          <span className="ccq-meta-pill">
            Levels Completed: {session.completedLevelIds.length}/{scenarioPack.levels.length}
          </span>
          <span className="ccq-meta-pill">
            Practice Score: {session.totalScore}
            {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''} pts (Non-competitive)
          </span>
        </div>

        <div className="ccq-status-bar__actions">
          <button
            type="button"
            className="btn btn-secondary ccq-btn"
            onClick={handleRestartCurrentLevel}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>{t('captionQuest.restartLevel', 'Restart Level')}</span>
          </button>
        </div>
      </section>

      {/* Level Stepper */}
      <nav className="ccq-level-stepper" aria-label={t('captionQuest.levelStepperLabel', 'Notice Repair Levels')}>
        {scenarioPack.levels.map((lvl) => {
          const isActive = lvl.id === currentLevel.id;
          const isDone = session.completedLevelIds.includes(lvl.id);
          return (
            <button
              key={lvl.id}
              type="button"
              className={`ccq-level-tab ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => handleSelectLevel(lvl.id)}
            >
              <span className="ccq-level-tab__num">
                {isDone ? <CheckCircle2 size={15} aria-hidden="true" /> : `L${lvl.order}`}
              </span>
              <span className="ccq-level-tab__title">
                {resolveTextVariant(lvl.title, isPlainLanguage, t)}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Level Header */}
      <section className="ccq-panel ccq-level-intro" aria-labelledby="ccq-active-level-title">
        <div className="ccq-panel__header">
          <h2 id="ccq-active-level-title" className="ccq-panel__title">
            <Sparkles size={18} aria-hidden="true" />
            <span>{resolveTextVariant(currentLevel.title, isPlainLanguage, t)}</span>
          </h2>
          <div className="ccq-skill-tags">
            {currentLevel.skillFocus.map((skill) => (
              <span key={skill} className="ccq-badge ccq-badge--domain">
                {SKILL_LABELS[skill] || skill}
              </span>
            ))}
          </div>
        </div>
        <p className="ccq-level-intro__summary">
          {resolveTextVariant(currentLevel.summary, isPlainLanguage, t)}
        </p>
      </section>

      {/* Live Notice Preview + Automated Checks + Human Review */}
      <NoticeRepairPreview
        noticeArtifact={session.activeNoticeArtifact}
        automatedCheckReport={automatedCheckReport}
        humanReviewChecks={currentNode.humanReviewChecks || []}
        completedHumanChecks={completedHumanChecks}
        onToggleHumanCheck={handleToggleHumanCheck}
        languagePreview={session.languagePreview}
        onChangeLanguagePreview={handleLanguagePreviewChange}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Last Decision Evidence & Reasoning Feedback */}
      {session.lastFeedback && (
        <section
          className={`ccq-panel ccq-feedback-panel ccq-feedback-panel--${session.lastFeedback.outcomeKind}`}
          role="status"
          aria-live="polite"
          aria-labelledby="ccq-feedback-heading"
        >
          <div className="ccq-panel__header">
            <h3 id="ccq-feedback-heading" className="ccq-panel__title">
              <BookOpen size={18} aria-hidden="true" />
              <span>
                {OUTCOME_BADGE_LABELS[session.lastFeedback.outcomeKind] || 'Decision Feedback'} (+
                {session.lastFeedback.points} pts)
              </span>
            </h3>
          </div>
          <p className="ccq-feedback-reasoning">
            {resolveTextVariant(session.lastFeedback.reasoning, isPlainLanguage, t)}
          </p>
          {lastFeedbackSources.length > 0 && (
            <div className="ccq-feedback-evidence">
              <strong>Evidence &amp; Standards Cited:</strong>
              <ul>
                {lastFeedbackSources.map((src) => (
                  <li key={src.id}>
                    {src.title} ({src.jurisdiction}, effective {src.effectiveDate})
                    {src.verificationStatus !== 'verified_official' && ' — [Flagged: Unverified or Stale]'}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Active Branching Node OR Terminal Level Summary */}
      {!currentNode.isTerminal ? (
        <section className="ccq-panel ccq-decision-panel" aria-labelledby="ccq-decision-prompt">
          <h3 id="ccq-decision-prompt" className="ccq-decision-panel__prompt">
            {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
          </h3>

          {/* Progressive Hints */}
          {(currentNode.hints || []).length > 0 && (
            <div className="ccq-hints-area">
              <button
                type="button"
                className="btn btn-secondary ccq-btn"
                onClick={handleRevealHint}
                disabled={!hasMoreHints}
              >
                <Lightbulb size={15} aria-hidden="true" />
                <span>
                  {hasMoreHints
                    ? `Show Hint (${revealedHints.length}/${currentNode.hints.length})`
                    : `All Hints Shown (${revealedHints.length}/${currentNode.hints.length})`}
                </span>
              </button>

              {revealedHints.length > 0 && (
                <ul className="ccq-hint-list" aria-live="polite">
                  {revealedHints.map((hint, idx) => (
                    <li key={hint.id} className="ccq-hint-item">
                      <HelpCircle size={15} aria-hidden="true" />
                      <span>
                        <strong>Hint {idx + 1}:</strong> {resolveTextVariant(hint.text, isPlainLanguage, t)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Branching Repair Choices */}
          <fieldset className="ccq-options-fieldset">
            <legend className="ccq-options-legend">
              Choose the accessibility repair for this public notice:
            </legend>
            <div className="ccq-options-grid">
              {currentNode.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`ccq-option-card ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedOptionId(opt.id)}
                  >
                    <span className="ccq-option-card__radio" aria-hidden="true">
                      {isSelected ? '●' : '○'}
                    </span>
                    <span className="ccq-option-card__label">
                      {resolveTextVariant(opt.label, isPlainLanguage, t)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="ccq-decision-actions">
            <button
              type="button"
              className="btn btn-primary ccq-btn"
              disabled={!selectedOptionId}
              onClick={handleSubmitDecision}
            >
              <span>Apply Repair &amp; Run Checks</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : (
        <section className="ccq-panel ccq-terminal-panel" aria-labelledby="ccq-terminal-heading">
          <h3 id="ccq-terminal-heading" className="ccq-panel__title">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>Level Complete</span>
          </h3>
          <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>

          <div className="ccq-terminal-actions">
            {currentLevel.order < scenarioPack.levels.length && (
              <button type="button" className="btn btn-primary ccq-btn" onClick={handleNextLevel}>
                <span>Continue to Next Level</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary ccq-btn"
              onClick={handleRestartCurrentLevel}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Replay This Level</span>
            </button>
          </div>
        </section>
      )}

      {/* Quest Completion Summary (Non-Competitive Learning Feedback) */}
      {completionSummary && (
        <section className="ccq-panel ccq-summary-panel" aria-labelledby="ccq-summary-heading">
          <div className="ccq-panel__header">
            <h2 id="ccq-summary-heading" className="ccq-panel__title">
              <Award size={20} aria-hidden="true" />
              <span>
                Quest Learning Reflection:{' '}
                {resolveTextVariant(completionSummary.band?.title, isPlainLanguage, t)}
              </span>
            </h2>
            <span className="ccq-badge ccq-badge--verified">
              {completionSummary.totalScore} / {completionSummary.maxPossibleScore} practice points
            </span>
          </div>

          <p className="ccq-summary-feedback">
            {resolveTextVariant(completionSummary.band?.feedback, isPlainLanguage, t)}
          </p>

          <div className="ccq-skill-summary-grid">
            {completionSummary.skillBreakdown.map((item) => (
              <div key={item.skill} className="ccq-skill-card">
                <strong>{SKILL_LABELS[item.skill] || item.skill}</strong>
                <span>
                  {item.earned}/{item.max} pts ({item.decisions} decision{item.decisions === 1 ? '' : 's'})
                </span>
              </div>
            ))}
          </div>

          <p className="ccq-summary-note">
            Human-review checklist items confirmed: {completionSummary.totalHumanReviewsCompleted}.{' '}
            {resolveTextVariant(completionSummary.nonInferenceNotice, isPlainLanguage, t)}
          </p>
        </section>
      )}

      <ConsentPrivacyBar
        consentGranted={consentGranted}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleResetProgress}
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
