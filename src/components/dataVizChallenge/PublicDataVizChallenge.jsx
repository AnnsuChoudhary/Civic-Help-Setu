/**
 * @file PublicDataVizChallenge.jsx
 * @description Main interactive workspace for the Public Data Visualisation Challenge (#3549).
 */

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/dataVizChallengeSchema.js';
import {
  PRACTICE_MODE,
  advanceToNextLevel,
  applyChallengeDecision,
  createChallengeSession,
  evaluateSourceProvenance,
  getCurrentLevel,
  getCurrentLevelState,
  getCurrentNode,
  restartChallenge,
  restartLevel,
  revealChallengeHint,
  selectLevel,
  summarizeChallengeProgress,
  toggleDetectionCheck,
} from '../../services/dataVizChallengeEngine.js';
import {
  deleteAllChallengeData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  revokeStorageConsent,
  saveProgressWithConsent,
} from '../../services/dataVizChallengeStorage.js';
import {
  ChallengeStateNotice,
  ConsentPrivacyBar,
  NonInferenceNotice,
  ProvenanceBanner,
  SyntheticPracticeBanner,
} from './DataVizBadges.jsx';
import VizChartPreview from './VizChartPreview.jsx';

const SKILL_LABELS = Object.freeze({
  chart_and_scale: 'Chart Types & Scale Integrity',
  denominator_normalisation: 'Denominators & Normalisation',
  aggregation_bias: 'Aggregation & Subgroups',
  caveats_and_uncertainty: 'Caveats & Time Windows',
});

const OUTCOME_BADGE_MAP = Object.freeze({
  honest_story: { label: 'Statistically Honest Story', tone: 'verified' },
  remediated: { label: 'Misleading Visual Repaired', tone: 'verified' },
  partial_clarity: { label: 'Partial Clarity (Needs Context)', tone: 'warning' },
  misleading_visual: { label: 'Misleading Visual Pattern', tone: 'danger' },
});

export default function PublicDataVizChallenge({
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

  const packValidation = useMemo(() => {
    if (!scenarioPack) return { valid: false, errors: ['Scenario pack is missing.'] };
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
    if (!scenarioPack || !packValidation.valid || isEmptyPack) return null;

    const saved = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion
    );
    if (saved.status === 'resumed' && saved.session) {
      return saved.session;
    }
    return createChallengeSession({ pack: scenarioPack, referenceDate: effectiveRefDate });
  });

  useEffect(() => {
    if (!scenarioPack || !packValidation.valid || isEmptyPack || !session) return;
    if (!consentGranted) return;

    const res = saveProgressWithConsent(session);
    if (!res.ok && res.reason === 'sensitive_data_rejected') {
      setStorageMessage(
        t(
          'dataVizChallenge.sensitiveRejected',
          'Save blocked: sensitive personal data is never allowed in practice storage.'
        )
      );
    }
  }, [session, consentGranted, scenarioPack, packValidation.valid, isEmptyPack, t]);

  const provenance = useMemo(
    () => evaluateSourceProvenance(scenarioPack?.sources || {}, effectiveRefDate),
    [scenarioPack, effectiveRefDate]
  );

  const sourceMap = useMemo(() => {
    const map = new Map();
    for (const src of provenance.verifiedOfficial) map.set(src.id, src);
    for (const src of provenance.flaggedStaleOrUnverified) map.set(src.id, src);
    return map;
  }, [provenance]);

  if (loading) {
    return (
      <div className={`dvc-workspace ${reducedMotion ? 'dvc-reduced-motion' : ''}`}>
        <ChallengeStateNotice state="loading" t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`dvc-workspace ${reducedMotion ? 'dvc-reduced-motion' : ''}`}>
        <ChallengeStateNotice state="error" error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!scenarioPack || !packValidation.valid) {
    return (
      <div className={`dvc-workspace ${reducedMotion ? 'dvc-reduced-motion' : ''}`}>
        <ChallengeStateNotice
          state="unavailable"
          validationErrors={packValidation.errors}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  if (isEmptyPack) {
    return (
      <div className={`dvc-workspace ${reducedMotion ? 'dvc-reduced-motion' : ''}`}>
        <ChallengeStateNotice state="empty" onRetry={onRetry} t={t} />
      </div>
    );
  }

  const activeSession =
    session || createChallengeSession({ pack: scenarioPack, referenceDate: effectiveRefDate });
  const levels = [...scenarioPack.levels].sort((a, b) => a.order - b.order);
  const currentLevel = getCurrentLevel(activeSession, scenarioPack);
  const currentLevelState = getCurrentLevelState(activeSession, currentLevel?.id);
  const currentNode = getCurrentNode(activeSession, scenarioPack);
  const summary = summarizeChallengeProgress(activeSession, scenarioPack);

  const revealedHintIds = new Set(currentLevelState?.revealedHintIds || []);
  const checkedDetectionIds = new Set(currentLevelState?.checkedDetectionIds || []);
  const nodeHints = currentNode?.hints || [];
  const nextUnrevealedHint = nodeHints.find((h) => !revealedHintIds.has(h.id));
  const currentLevelIdx = levels.findIndex((l) => l.id === currentLevel?.id);
  const hasNextLevel = currentLevelIdx >= 0 && currentLevelIdx < levels.length - 1;

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent();
      setConsentGranted(true);
      const saveRes = saveProgressWithConsent(activeSession);
      setStorageMessage(
        saveRes.ok
          ? t(
              'dataVizChallenge.consentSaved',
              'Consent recorded. Practice progress is saved locally in this browser.'
            )
          : t('dataVizChallenge.consentEnabled', 'Consent recorded.')
      );
    } else {
      revokeStorageConsent();
      resetProgressOnly();
      setConsentGranted(false);
      setStorageMessage(
        t(
          'dataVizChallenge.consentRevoked',
          'Consent withdrawn and local progress cleared. You can keep practising without saving.'
        )
      );
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly();
    const fresh = restartChallenge(scenarioPack, effectiveRefDate);
    setSession(fresh);
    setSelectedOptionId(null);
    if (consentGranted) {
      saveProgressWithConsent(fresh);
    }
    setStorageMessage(
      t('dataVizChallenge.progressResetMsg', 'Practice progress reset to Level 1.')
    );
  };

  const handleDeleteAllData = () => {
    deleteAllChallengeData();
    setConsentGranted(false);
    setSession(restartChallenge(scenarioPack, effectiveRefDate));
    setSelectedOptionId(null);
    setStorageMessage(
      t(
        'dataVizChallenge.dataDeletedMsg',
        'All saved progress and consent preferences have been deleted from this browser.'
      )
    );
  };

  const handleChooseOption = (optionId) => {
    setSelectedOptionId(optionId);
    setSession((prev) =>
      applyChallengeDecision(prev || activeSession, optionId, scenarioPack)
    );
  };

  return (
    <div
      className={`dvc-workspace ${reducedMotion ? 'dvc-reduced-motion' : ''}`}
      data-practice-mode={PRACTICE_MODE}
    >
      {/* Safety, Synthetic Data & Non-Inference Banners */}
      <div className="dvc-banners-stack">
        <SyntheticPracticeBanner
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          t={t}
        />
        <NonInferenceNotice
          scenarioPack={scenarioPack}
          isPlainLanguage={isPlainLanguage}
          t={t}
        />
        {!isOnline && <ChallengeStateNotice state="offline" t={t} />}
      </div>

      {/* Untimed Mode & Dual Score Bar */}
      <section
        className="dvc-panel dvc-status-bar"
        aria-label={t('dataVizChallenge.statusBarLabel', 'Practice Mode and Dual Score Summary')}
      >
        <div className="dvc-status-bar__left">
          <span className="dvc-pill dvc-pill--accent">
            <Clock size={14} aria-hidden="true" />
            <span>
              {t('dataVizChallenge.untimedBadge', 'Untimed Practice Mode — Learn at your pace')}
            </span>
          </span>
          <span className="dvc-pill dvc-pill--neutral">
            {summary.completedCount} / {summary.totalLevels} levels completed
          </span>
        </div>

        <div className="dvc-status-bar__scores">
          <span className="dvc-score-chip">
            Interpretability: <strong>{summary.interpretabilityScore}</strong> /{' '}
            {summary.maxInterpretability}
          </span>
          <span className="dvc-score-chip">
            Statistical Honesty: <strong>{summary.honestyScore}</strong> /{' '}
            {summary.maxHonesty}
          </span>
          <span className="dvc-score-chip dvc-score-chip--total">
            Total: <strong>{summary.totalScore}</strong> / {summary.maxScore}
          </span>
        </div>
      </section>

      {/* Level Stepper */}
      <nav
        className="dvc-panel dvc-stepper"
        aria-label={t('dataVizChallenge.levelNavLabel', 'Challenge Levels')}
      >
        <div className="dvc-stepper__tabs">
          {levels.map((lvl) => {
            const st = activeSession.levelStates[lvl.id];
            const isCurrent = lvl.id === currentLevel?.id;
            const isDone = st?.status === 'completed';
            return (
              <button
                key={lvl.id}
                type="button"
                className={`dvc-step-btn ${isCurrent ? 'dvc-step-btn--active' : ''} ${
                  isDone ? 'dvc-step-btn--done' : ''
                }`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => {
                  setSelectedOptionId(null);
                  setSession((prev) => selectLevel(prev || activeSession, lvl.id, scenarioPack));
                }}
              >
                <span className="dvc-step-btn__num">
                  {isDone ? <CheckCircle2 size={15} aria-hidden="true" /> : lvl.order}
                </span>
                <span className="dvc-step-btn__text">
                  {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="dvc-stepper__controls">
          <button
            type="button"
            className="dvc-btn dvc-btn--secondary"
            onClick={() => {
              setSelectedOptionId(null);
              setSession((prev) =>
                restartLevel(prev || activeSession, currentLevel?.id, scenarioPack)
              );
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>{t('dataVizChallenge.restartLevel', 'Restart Level')}</span>
          </button>
          <button
            type="button"
            className="dvc-btn dvc-btn--secondary"
            onClick={() => {
              setSelectedOptionId(null);
              setSession(restartChallenge(scenarioPack, effectiveRefDate));
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>{t('dataVizChallenge.restartAll', 'Restart All')}</span>
          </button>
        </div>
      </nav>

      {/* Main Two-Column Workspace */}
      {currentLevel && currentNode && (
        <div className="dvc-grid">
          {/* Left Column: Decisions, Detection Checks, Hints, Reasoning Feedback */}
          <section
            className="dvc-panel dvc-decision-col"
            aria-label={resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
          >
            <div className="dvc-level-intro">
              <div className="dvc-skill-tags">
                {(currentLevel.skillFocus || []).map((skill) => (
                  <span key={skill} className="dvc-pill dvc-pill--accent">
                    {SKILL_LABELS[skill] || skill}
                  </span>
                ))}
              </div>
              <h2>{resolveTextVariant(currentLevel.title, isPlainLanguage, t)}</h2>
              <p className="dvc-level-summary">
                {resolveTextVariant(currentLevel.summary, isPlainLanguage, t)}
              </p>
            </div>

            {currentNode.isTerminal ? (
              <div className="dvc-terminal-card" aria-live="polite">
                <div className="dvc-terminal-card__head">
                  <Sparkles size={20} aria-hidden="true" />
                  <h3>{resolveTextVariant(currentNode.title, isPlainLanguage, t)}</h3>
                </div>
                <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                <div className="dvc-terminal-card__scores">
                  <span>
                    Interpretability: <strong>{currentLevelState?.interpretabilityScore || 0}</strong>
                  </span>
                  <span>
                    Statistical Honesty: <strong>{currentLevelState?.honestyScore || 0}</strong>
                  </span>
                  <span>
                    Level Total: <strong>{currentLevelState?.score || 0}</strong>
                  </span>
                </div>
                <div className="dvc-terminal-card__actions">
                  {hasNextLevel && (
                    <button
                      type="button"
                      className="dvc-btn dvc-btn--primary"
                      onClick={() => {
                        setSelectedOptionId(null);
                        setSession((prev) =>
                          advanceToNextLevel(prev || activeSession, scenarioPack)
                        );
                      }}
                    >
                      <span>{t('dataVizChallenge.nextLevel', 'Continue to Next Level')}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="dvc-btn dvc-btn--secondary"
                    onClick={() => {
                      setSelectedOptionId(null);
                      setSession((prev) =>
                        restartLevel(prev || activeSession, currentLevel.id, scenarioPack)
                      );
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t('dataVizChallenge.replayLevel', 'Replay This Level')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="dvc-node-block">
                <h3 className="dvc-node-title">
                  {resolveTextVariant(currentNode.title, isPlainLanguage, t)}
                </h3>
                <p className="dvc-node-prompt">
                  {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                </p>

                {/* Interactive Misleading-Cue Detection Checklist */}
                {Array.isArray(currentNode.detectionChecks) &&
                  currentNode.detectionChecks.length > 0 && (
                    <div className="dvc-detection-box">
                      <div className="dvc-detection-box__head">
                        <Eye size={16} aria-hidden="true" />
                        <h4>
                          {t(
                            'dataVizChallenge.detectHeading',
                            'Spot the Misleading Cues (Optional Inspection)'
                          )}
                        </h4>
                      </div>
                      <ul className="dvc-detection-list">
                        {currentNode.detectionChecks.map((chk) => {
                          const isChecked = checkedDetectionIds.has(chk.id);
                          return (
                            <li key={chk.id} className="dvc-detection-item">
                              <label className="dvc-checkbox-label">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() =>
                                    setSession((prev) =>
                                      toggleDetectionCheck(
                                        prev || activeSession,
                                        currentLevel.id,
                                        chk.id
                                      )
                                    )
                                  }
                                />
                                <span>{resolveTextVariant(chk.label, isPlainLanguage, t)}</span>
                              </label>
                              {isChecked && (
                                <p
                                  className={`dvc-detection-note ${
                                    chk.isMisleading
                                      ? 'dvc-detection-note--bias'
                                      : 'dvc-detection-note--valid'
                                  }`}
                                >
                                  <strong>
                                    {chk.isMisleading ? 'Misleading Cue: ' : 'Valid Feature: '}
                                  </strong>
                                  {resolveTextVariant(chk.explanation, isPlainLanguage, t)}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                {/* Progressive Hints */}
                {nodeHints.length > 0 && (
                  <div className="dvc-hints-box">
                    <div className="dvc-hints-box__head">
                      <span className="dvc-hints-box__title">
                        <Lightbulb size={16} aria-hidden="true" />
                        <span>
                          {t('dataVizChallenge.hintsHeading', 'Learning Hints (No Score Penalty)')}
                        </span>
                      </span>
                      {nextUnrevealedHint && (
                        <button
                          type="button"
                          className="dvc-btn dvc-btn--secondary dvc-btn--sm"
                          onClick={() =>
                            setSession((prev) =>
                              revealChallengeHint(
                                prev || activeSession,
                                currentNode.id,
                                scenarioPack
                              )
                            )
                          }
                        >
                          {t('dataVizChallenge.revealHint', 'Show Hint')}
                        </button>
                      )}
                    </div>
                    {nodeHints.some((h) => revealedHintIds.has(h.id)) && (
                      <ul className="dvc-hints-list" aria-live="polite">
                        {nodeHints
                          .filter((h) => revealedHintIds.has(h.id))
                          .map((h) => (
                            <li key={h.id}>
                              {resolveTextVariant(h.text, isPlainLanguage, t)}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Branching Decision Options */}
                <div
                  className="dvc-options-list"
                  role="group"
                  aria-label={t('dataVizChallenge.choicesLabel', 'Choose your visualisation decision')}
                >
                  {(currentNode.options || []).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="dvc-option-btn"
                      aria-pressed={selectedOptionId === opt.id}
                      onClick={() => handleChooseOption(opt.id)}
                    >
                      <span className="dvc-option-btn__label">
                        {resolveTextVariant(opt.label, isPlainLanguage, t)}
                      </span>
                      <span className="dvc-option-btn__cta">
                        <span>{t('dataVizChallenge.applyChoice', 'Apply Decision')}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Decision Reasoning & Provenance Feedback */}
            {activeSession.lastFeedback && (
              <div className="dvc-feedback-card" role="status" aria-live="polite">
                <div className="dvc-feedback-card__head">
                  <span
                    className={`dvc-pill dvc-pill--${
                      OUTCOME_BADGE_MAP[activeSession.lastFeedback.outcomeKind]?.tone || 'neutral'
                    }`}
                  >
                    {OUTCOME_BADGE_MAP[activeSession.lastFeedback.outcomeKind]?.label ||
                      activeSession.lastFeedback.outcomeKind}
                  </span>
                  <span className="dvc-feedback-card__points">
                    Interpretability +{activeSession.lastFeedback.interpretabilityPoints} •
                    Honesty +{activeSession.lastFeedback.honestyPoints}
                  </span>
                </div>

                <p className="dvc-feedback-card__reason">
                  <strong>{t('dataVizChallenge.whyLabel', 'Reasoning: ')}</strong>
                  {resolveTextVariant(activeSession.lastFeedback.reasoning, isPlainLanguage, t)}
                </p>

                <p className="dvc-feedback-card__impact">
                  <strong>{t('dataVizChallenge.readerImpactLabel', 'Reader Impact: ')}</strong>
                  {resolveTextVariant(activeSession.lastFeedback.readerImpact, isPlainLanguage, t)}
                </p>

                <div className="dvc-feedback-card__sources">
                  <strong>
                    <BookOpen size={14} aria-hidden="true" />
                    <span>{t('dataVizChallenge.evidenceLabel', 'Evidence & Standards:')}</span>
                  </strong>
                  <ul>
                    {(activeSession.lastFeedback.evidenceSourceIds || []).map((srcId) => {
                      const src = sourceMap.get(srcId);
                      if (!src) return <li key={srcId}>{srcId}</li>;
                      const flagged = src.isStale || src.isUnverified;
                      return (
                        <li key={srcId} className={flagged ? 'dvc-src-flagged' : ''}>
                          <span>
                            {src.title} ({src.jurisdiction}, {src.effectiveDate})
                          </span>
                          {flagged && (
                            <span className="dvc-pill dvc-pill--warning">
                              <AlertTriangle size={12} aria-hidden="true" />
                              <span>{src.isUnverified ? 'Unverified' : 'Stale'}</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Live Chart Preview & Automated Audit */}
          <VizChartPreview
            dataset={currentLevel.dataset}
            vizSpec={currentLevelState?.activeVizSpec}
            isPlainLanguage={isPlainLanguage}
            t={t}
          />
        </div>
      )}

      {/* Full Challenge Learning Reflection Summary */}
      {summary.allCompleted && (
        <section
          className="dvc-panel dvc-summary-card"
          aria-label={t('dataVizChallenge.summaryTitle', 'Challenge Learning Reflection')}
        >
          <div className="dvc-summary-card__head">
            <Award size={24} aria-hidden="true" />
            <div>
              <h2>
                {t('dataVizChallenge.summaryHeading', 'Challenge Learning Reflection:')}{' '}
                {resolveTextVariant(summary.learningBand?.title, isPlainLanguage, t)}
              </h2>
              <p>{resolveTextVariant(summary.learningBand?.feedback, isPlainLanguage, t)}</p>
            </div>
          </div>

          <div className="dvc-summary-metrics">
            <div className="dvc-summary-metric">
              <span>Interpretability Score</span>
              <strong>
                {summary.interpretabilityScore} / {summary.maxInterpretability}
              </strong>
            </div>
            <div className="dvc-summary-metric">
              <span>Statistical Honesty Score</span>
              <strong>
                {summary.honestyScore} / {summary.maxHonesty}
              </strong>
            </div>
            <div className="dvc-summary-metric">
              <span>Combined Practice Score</span>
              <strong>
                {summary.totalScore} / {summary.maxScore} practice points
              </strong>
            </div>
          </div>

          <div className="dvc-skill-breakdown">
            {summary.skillBreakdown.map((item) => (
              <div key={item.levelId} className="dvc-skill-row">
                <div>
                  <strong>{resolveTextVariant(item.title, isPlainLanguage, t)}</strong>
                  <p>
                    Interpretability: {item.interpretabilityScore}/{item.maxInterpretability} •
                    Honesty: {item.honestyScore}/{item.maxHonesty} • Hints viewed: {item.hintsUsed}
                  </p>
                </div>
                <span className="dvc-pill dvc-pill--verified">
                  {item.score} / {item.maxScore}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Consent & Local Privacy Bar */}
      <ConsentPrivacyBar
        consentGranted={consentGranted}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleResetProgress}
        onDeleteAllData={handleDeleteAllData}
        storageMessage={storageMessage}
        t={t}
      />

      {/* Source Provenance & Stale/Unverified Flagging */}
      <ProvenanceBanner provenance={provenance} isOnline={isOnline} t={t} />
    </div>
  );
}
