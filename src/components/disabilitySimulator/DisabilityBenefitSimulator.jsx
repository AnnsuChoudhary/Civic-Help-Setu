import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Info,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/disabilityJourneySchema.js';
import {
  NON_INFERENCE_DISCLAIMER,
  SIMULATOR_MODES,
  advanceToNextLevel,
  applyDecision,
  changeSessionStateRule,
  createSimulationSession,
  getDataVersionStatus,
  getLevelById,
  getNodeById,
  getSessionSummary,
  getStateProvenanceBreakdown,
  restartCurrentLevel,
  revealHint,
} from '../../services/disabilityJourneyEngine.js';
import {
  deleteAllSimulatorData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  saveProgressWithConsent,
} from '../../services/disabilityJourneyStorage.js';
import {
  ConsentPrivacyBar,
  ProvenanceBanner,
  SimulatorStateNotice,
} from './SimulatorBadges.jsx';

export default function DisabilityBenefitSimulator({
  scenarioPack,
  initialStateCode = 'IN-DL',
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  t = (_key, fallback) => fallback,
  referenceDate = null,
}) {
  const [defaultReferenceDate] = useState(() => new Date());
  const effectiveReferenceDate = referenceDate ?? defaultReferenceDate;
  const [consentGranted, setConsentGranted] = useState(() => readStorageConsent());
  const [storageMessage, setStorageMessage] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const [session, setSession] = useState(() => {
    if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0) {
      return null;
    }
    const resumed = loadProgressIfConsented(scenarioPack.dataVersion);
    if (resumed.status === 'resumed' && resumed.session?.packId === scenarioPack.id) {
      return resumed.session;
    }
    return createSimulationSession({
      pack: scenarioPack,
      stateCode: initialStateCode,
      mode: SIMULATOR_MODES.PRACTICE_UNTIMED,
      referenceDate: effectiveReferenceDate,
    });
  });

  const commitSession = (nextSession) => {
    setSession(nextSession);
    if (!nextSession || !consentGranted) return;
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
            stateCode: session?.stateCode || initialStateCode,
            referenceDate: effectiveReferenceDate,
          })
        : null,
    [scenarioPack, session?.stateCode, initialStateCode, effectiveReferenceDate]
  );

  const stateProvenance = useMemo(
    () =>
      scenarioPack && session
        ? getStateProvenanceBreakdown(scenarioPack, session.stateCode, effectiveReferenceDate)
        : null,
    [scenarioPack, session, effectiveReferenceDate]
  );

  // Edge state: loading
  if (loading) {
    return (
      <SimulatorStateNotice
        stateKind="loading"
        title={t('disabilitySimulator.loadingTitle', 'Loading Disability Benefit Journey Simulator…')}
        message={t(
          'disabilitySimulator.loadingMessage',
          'Preparing synthetic scenarios, state rules, and verified provenance references.'
        )}
      />
    );
  }

  // Edge state: error
  if (error) {
    return (
      <SimulatorStateNotice
        stateKind="error"
        title={t('disabilitySimulator.errorTitle', 'Unable to start simulator')}
        message={typeof error === 'string' ? error : error.message || 'Scenario pack could not be loaded.'}
        onRetry={() => window.location?.reload?.()}
      />
    );
  }

  // Edge state: empty scenario pack
  if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0 || !session) {
    return (
      <SimulatorStateNotice
        stateKind="empty"
        title={t('disabilitySimulator.emptyTitle', 'No simulator scenarios available')}
        message={t(
          'disabilitySimulator.emptyMessage',
          'There are currently no levels configured in this scenario pack.'
        )}
      />
    );
  }

  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || scenarioPack.levels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId) || currentLevel.nodes[0];
  const lastDecisionForLevel = [...session.decisions]
    .reverse()
    .find((d) => d.levelId === currentLevel.id);

  const hintKey = `${currentLevel.id}:${currentNode.id}`;
  const hintsRevealedCount = session.hintsRevealed[hintKey] || 0;
  const nodeHints = currentNode.hints || [];
  const revealedHints = nodeHints.slice(0, hintsRevealedCount);

  const summary = getSessionSummary({
    session,
    pack: scenarioPack,
    isPlainLanguage,
    referenceDate: effectiveReferenceDate,
  });

  const stateOptions = Object.values(scenarioPack.stateRules || {});
  const isStateUnavailable = stateProvenance && !stateProvenance.available;
  const highlightedRuleText =
    currentNode.stateRuleHighlightField && stateProvenance?.rule
      ? stateProvenance.rule[currentNode.stateRuleHighlightField]
      : null;

  const handleStateChange = (nextStateCode) => {
    const nextSession = changeSessionStateRule({
      session,
      pack: scenarioPack,
      stateCode: nextStateCode,
    });
    commitSession(nextSession);
    const label = scenarioPack.stateRules[nextStateCode]?.stateName || nextStateCode;
    setAnnouncement(`Switched jurisdiction rules to ${label}.`);
  };

  const handleModeToggle = () => {
    const nextMode =
      session.mode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? SIMULATOR_MODES.GUIDED_CHALLENGE
        : SIMULATOR_MODES.PRACTICE_UNTIMED;
    commitSession({
      ...session,
      mode: nextMode,
      untimed: nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED,
    });
    setAnnouncement(
      nextMode === SIMULATOR_MODES.PRACTICE_UNTIMED
        ? 'Untimed practice mode active.'
        : 'Guided review mode active.'
    );
  };

  const handleSelectOption = (optionId) => {
    try {
      const nextSession = applyDecision({
        session,
        pack: scenarioPack,
        levelId: currentLevel.id,
        nodeId: currentNode.id,
        optionId,
        referenceDate: effectiveReferenceDate,
      });
      commitSession(nextSession);
      const latest = nextSession.decisions[nextSession.decisions.length - 1];
      setAnnouncement(
        `Decision recorded. ${resolveTextVariant(latest.reasoning, isPlainLanguage)}`
      );
    } catch (err) {
      setAnnouncement(err.message);
    }
  };

  const handleHint = () => {
    const nextSession = revealHint({
      session,
      pack: scenarioPack,
      levelId: currentLevel.id,
      nodeId: currentNode.id,
    });
    commitSession(nextSession);
    const nextCount = nextSession.hintsRevealed[hintKey] || 0;
    const hint = nodeHints[nextCount - 1];
    if (hint) {
      setAnnouncement(`Hint ${nextCount}: ${resolveTextVariant(hint.text, isPlainLanguage)}`);
    }
  };

  const handleNextLevel = () => {
    const result = advanceToNextLevel({ session, pack: scenarioPack });
    commitSession(result.session);
    if (result.advanced) {
      const nextLvl = getLevelById(scenarioPack, result.session.currentLevelId);
      setAnnouncement(`Moved to ${resolveTextVariant(nextLvl?.title, isPlainLanguage)}.`);
    }
  };

  const handleRestartLevel = () => {
    const next = restartCurrentLevel({
      session,
      pack: scenarioPack,
      referenceDate: effectiveReferenceDate,
    });
    commitSession(next);
    setAnnouncement(`Restarted ${resolveTextVariant(currentLevel.title, isPlainLanguage)}.`);
  };

  const handleRestartFull = () => {
    const fresh = createSimulationSession({
      pack: scenarioPack,
      stateCode: session.stateCode,
      mode: session.mode,
      referenceDate: effectiveReferenceDate,
    });
    if (consentGranted) {
      resetProgressOnly();
    }
    commitSession(fresh);
    setStorageMessage('Journey reset to Level 1.');
    setAnnouncement('Restarted the entire disability benefit journey simulator.');
  };

  const handleToggleConsent = (checked) => {
    if (checked) {
      const res = grantStorageConsent();
      if (res.ok) {
        setConsentGranted(true);
        saveProgressWithConsent(session);
        setStorageMessage('Consent granted. Simulator progress is now saved locally.');
      }
    } else {
      deleteAllSimulatorData();
      setConsentGranted(false);
      setStorageMessage('Consent revoked and saved simulator progress deleted.');
    }
  };

  const handleDeleteAll = () => {
    deleteAllSimulatorData();
    setConsentGranted(false);
    const fresh = createSimulationSession({
      pack: scenarioPack,
      stateCode: session.stateCode,
      mode: session.mode,
      referenceDate: effectiveReferenceDate,
    });
    setSession(fresh);
    setStorageMessage('All saved simulator data deleted and consent cleared.');
    setAnnouncement('All saved simulator progress deleted.');
  };

  const totalLevels = scenarioPack.levels.length;
  const completedCount = session.completedLevelIds.length;
  const progressPercent = Math.round((completedCount / totalLevels) * 100);

  return (
    <div
      className={`dbs-simulator ${reducedMotion ? 'dbs-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader live region for decision & state announcements */}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {/* Offline state banner — simulator works offline with cached scenario pack */}
      {!isOnline && (
        <SimulatorStateNotice
          stateKind="offline"
          title={t('disabilitySimulator.offlineTitle', 'You are offline')}
          message={t(
            'disabilitySimulator.offlineMessage',
            'Offline mode active: practice scenarios run locally from bundled rules, while external government portal links require an internet connection.'
          )}
        />
      )}

      {/* Explicit non-inference guardrail */}
      <section className="dbs-non-inference-banner" role="note" aria-label="Educational scope notice">
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          <strong>No Eligibility or Legal Inference:</strong>{' '}
          {scenarioPack.nonInferenceNotice || NON_INFERENCE_DISCLAIMER}
        </p>
      </section>

      {/* Consent, synthetic notice, restart & delete controls */}
      <ConsentPrivacyBar
        syntheticNotice={scenarioPack.syntheticNotice}
        consentGranted={consentGranted}
        storageMessage={storageMessage}
        onToggleConsent={handleToggleConsent}
        onResetProgress={handleRestartFull}
        onDeleteAllData={handleDeleteAll}
        t={t}
      />

      {/* Configurable State Rule & Practice Mode Controls */}
      <section className="dbs-panel dbs-controls-panel" aria-labelledby="dbs-config-heading">
        <h2 id="dbs-config-heading">
          <Compass size={18} aria-hidden="true" />
          <span>{t('disabilitySimulator.configHeading', 'Configure State Rules & Practice Mode')}</span>
        </h2>

        <div className="dbs-config-grid">
          <label className="dbs-field-label">
            <span>State / Jurisdiction Rule Set</span>
            <select
              value={session.stateCode}
              onChange={(event) => handleStateChange(event.target.value)}
              aria-label="Select state or union territory rule set"
            >
              {stateOptions.map((st) => (
                <option key={st.stateCode} value={st.stateCode}>
                  {st.stateName} ({st.availability === 'available' ? 'Verified Rules' : 'Unavailable Demo'})
                </option>
              ))}
            </select>
          </label>

          <div className="dbs-mode-box">
            <span className="dbs-mode-label">Practice Style</span>
            <button
              type="button"
              className="dbs-btn dbs-btn--toggle"
              aria-pressed={session.untimed}
              onClick={handleModeToggle}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>
                {session.untimed
                  ? 'Untimed Practice Mode (Active — No Timer, Free Hints)'
                  : 'Guided Review Mode (Untimed)'}
              </span>
            </button>
          </div>
        </div>

        {/* Progress Tracker */}
        <div className="dbs-progress-wrap" aria-label="Simulator level progress">
          <div className="dbs-progress-head">
            <span>
              Journey Progress: {completedCount} of {totalLevels} levels completed
            </span>
            <span>
              Barriers Fixed: {session.barriersFixed} · Practice Points: {session.scoreEarned}/{session.maxPossibleScore} (non-competitive)
            </span>
          </div>
          <div
            className="dbs-progress-track"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Completed levels percentage"
          >
            <div className="dbs-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Level Stepper (Keyboard accessible) */}
        <nav className="dbs-level-stepper" aria-label="Journey levels">
          {scenarioPack.levels.map((lvl) => {
            const isCurrent = lvl.id === currentLevel.id;
            const isDone = session.completedLevelIds.includes(lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                className={`dbs-level-tab ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => {
                  commitSession({
                    ...session,
                    currentLevelId: lvl.id,
                    currentNodeId: lvl.entryNodeId,
                  });
                  setAnnouncement(`Opened ${resolveTextVariant(lvl.title, isPlainLanguage)}.`);
                }}
              >
                <span className="dbs-level-tab__num">Level {lvl.order}</span>
                <span className="dbs-level-tab__title">
                  {resolveTextVariant(lvl.title, isPlainLanguage).replace(/^Level \d+:\s*|^Step \d+:\s*/i, '')}
                </span>
                {isDone && <CheckCircle2 size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </section>

      {/* Unavailable State Rules Notice (gracefully degrades while keeping practice playable) */}
      {isStateUnavailable && (
        <SimulatorStateNotice
          stateKind="unavailable"
          title="State-specific procedural rules are unavailable for this selection"
          message={stateProvenance.unavailableReason}
          onReset={() => handleStateChange('IN-DL')}
        />
      )}

      {/* Active Scenario Stage */}
      <section
        className="dbs-panel dbs-stage-panel"
        aria-labelledby="dbs-stage-title"
      >
        <div className="dbs-stage-header">
          <div>
            <span className="dbs-badge dbs-badge--domain">
              {resolveTextVariant(currentLevel.title, isPlainLanguage)}
            </span>
            <h2 id="dbs-stage-title">
              {resolveTextVariant(currentNode.title, isPlainLanguage)}
            </h2>
          </div>
          <button
            type="button"
            className="dbs-btn dbs-btn--secondary"
            onClick={handleRestartLevel}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Restart Level</span>
          </button>
        </div>

        <p className="dbs-level-summary">
          {resolveTextVariant(currentLevel.summary, isPlainLanguage)}
        </p>

        {currentNode.barrierTag && (
          <div className="dbs-barrier-chip">
            <span>Focus Barrier:</span> <strong>{currentNode.barrierTag}</strong>
          </div>
        )}

        <div className="dbs-prompt-card">
          <p>{resolveTextVariant(currentNode.prompt, isPlainLanguage)}</p>
          {highlightedRuleText && (
            <p className="dbs-state-rule-callout">
              <strong>{stateProvenance.rule.stateName} Rule Context:</strong> {highlightedRuleText}
            </p>
          )}
        </div>

        {/* Clear Separation: Verified Requirements vs User-Reported Experiences at this step */}
        {(currentNode.verifiedRequirementSummary || currentNode.userReportedSummary) && (
          <div className="dbs-step-evidence-grid">
            {currentNode.verifiedRequirementSummary && (
              <div className="dbs-step-box dbs-step-box--verified">
                <h3>
                  <ShieldCheck size={16} aria-hidden="true" />
                  <span>Verified Requirement</span>
                </h3>
                <p>{currentNode.verifiedRequirementSummary}</p>
              </div>
            )}
            {currentNode.userReportedSummary && (
              <div className="dbs-step-box dbs-step-box--reported">
                <h3>
                  <Info size={16} aria-hidden="true" />
                  <span>User-Reported Experience (Unverified)</span>
                </h3>
                <p>{currentNode.userReportedSummary}</p>
              </div>
            )}
          </div>
        )}

        {/* Branching Decision Options or Terminal Node */}
        {!currentNode.isTerminal ? (
          <>
            <div className="dbs-options-group" role="group" aria-label="Choose your next step">
              {(currentNode.options || []).map((option, idx) => (
                <button
                  key={option.id}
                  type="button"
                  className="dbs-option-btn"
                  onClick={() => handleSelectOption(option.id)}
                >
                  <span className="dbs-option-index">Option {idx + 1}</span>
                  <span className="dbs-option-label">
                    {resolveTextVariant(option.label, isPlainLanguage)}
                  </span>
                  <ArrowRight size={16} aria-hidden="true" className="dbs-option-arrow" />
                </button>
              ))}
            </div>

            {/* Untimed Hints */}
            {nodeHints.length > 0 && (
              <div className="dbs-hints-box">
                <button
                  type="button"
                  className="dbs-btn dbs-btn--hint"
                  onClick={handleHint}
                  disabled={hintsRevealedCount >= nodeHints.length}
                >
                  <Lightbulb size={16} aria-hidden="true" />
                  <span>
                    {hintsRevealedCount >= nodeHints.length
                      ? 'All hints shown for this step'
                      : `Show Hint (${hintsRevealedCount}/${nodeHints.length} used — no score penalty)`}
                  </span>
                </button>

                {revealedHints.length > 0 && (
                  <ul className="dbs-hints-list" aria-label="Revealed hints">
                    {revealedHints.map((hint, i) => (
                      <li key={hint.id}>
                        <HelpCircle size={15} aria-hidden="true" />
                        <span>
                          <strong>Hint {i + 1}:</strong>{' '}
                          {resolveTextVariant(hint.text, isPlainLanguage)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="dbs-level-complete-box">
            <div className="dbs-level-complete-actions">
              {currentLevel.order < totalLevels ? (
                <button
                  type="button"
                  className="dbs-btn dbs-btn--primary"
                  onClick={handleNextLevel}
                >
                  <span>Continue to Level {currentLevel.order + 1}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="dbs-btn dbs-btn--primary"
                  onClick={handleRestartFull}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Practice Full Journey Again</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Latest Scored Decision Reasoning & Evidence Card */}
        {lastDecisionForLevel && (
          <div className="dbs-reasoning-card" aria-live="polite">
            <div className="dbs-reasoning-head">
              <h3>
                <BookOpen size={16} aria-hidden="true" />
                <span>Reasoning &amp; Evidence for Your Last Choice</span>
              </h3>
              <span className="dbs-badge dbs-badge--points">
                +{lastDecisionForLevel.points} practice points
              </span>
            </div>
            <p>{resolveTextVariant(lastDecisionForLevel.reasoning, isPlainLanguage)}</p>

            <ul className="dbs-evidence-tags">
              {lastDecisionForLevel.evidence.map((ev) => (
                <li key={ev.id} className="dbs-evidence-tag">
                  <span>{ev.title}</span>
                  <span
                    className={`dbs-badge ${
                      ev.provenance.isVerified ? 'dbs-badge--verified' : 'dbs-badge--unverified'
                    }`}
                  >
                    {ev.provenance.isVerified ? 'Verified' : 'User-Reported / Unverified'}
                    {ev.provenance.isStale ? ' · Stale' : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Non-Competitive Learning Summary */}
      <section className="dbs-panel dbs-summary-panel" aria-labelledby="dbs-summary-heading">
        <div className="dbs-panel__top">
          <h2 id="dbs-summary-heading">
            <Award size={18} aria-hidden="true" />
            <span>{t('disabilitySimulator.summaryHeading', 'Learning Reflection (Non-Competitive)')}</span>
          </h2>
          <span className="dbs-badge dbs-badge--learning">{summary.learningBandLabel}</span>
        </div>

        <p>{summary.learningFeedback}</p>

        <dl className="dbs-summary-stats">
          <div>
            <dt>Practice Score</dt>
            <dd>{summary.scoreEarned} / {summary.maxPossibleScore} ({summary.percent}%)</dd>
          </div>
          <div>
            <dt>Barriers Fixed</dt>
            <dd>{summary.barriersFixed}</dd>
          </div>
          <div>
            <dt>Barrier Detours Explored</dt>
            <dd>{summary.barriersEncountered}</dd>
          </div>
          <div>
            <dt>Hints Used (Untimed)</dt>
            <dd>{summary.totalHintsUsed}</dd>
          </div>
        </dl>

        <p className="dbs-non-inference-footnote">
          {summary.nonInferenceNotice} Schema v{versionStatus?.schemaVersion}.
        </p>
      </section>

      {/* Jurisdiction Provenance & Flagged Material */}
      <ProvenanceBanner
        stateRule={stateProvenance?.rule}
        dataVersion={scenarioPack.dataVersion}
        reviewedAt={scenarioPack.reviewedAt}
        verifiedSources={stateProvenance?.verifiedSources || []}
        userReportedSources={stateProvenance?.userReportedSources || []}
        flaggedSources={stateProvenance?.flaggedSources || []}
        t={t}
      />
    </div>
  );
}
