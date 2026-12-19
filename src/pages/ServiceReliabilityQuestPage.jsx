import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Languages,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
  Wrench,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  SCENARIO_BY_ID,
  SERVICE_RELIABILITY_SCENARIOS,
} from '../data/serviceReliabilityScenarios/index.js';
import {
  NON_COMPETITIVE_NOTICE,
  SCORING_RUBRIC_V1,
  SYNTHETIC_CONTENT_NOTICE,
  validateAllScenarios,
} from '../services/serviceReliabilitySchemas.js';
import {
  QUEST_STAGES,
  computeOverallProgress,
  computeQuestDebrief,
  createInitialRunState,
  createQuestTranslator,
  getHintsForStage,
  getNextHint,
  resolveQuestViewState,
  selectPlainOrStandard,
} from '../services/serviceReliabilityQuestService.js';
import {
  grantStorageConsent,
  hasStorageConsent,
  loadLevelProgress,
  readProgressEnvelope,
  resetLevelProgress,
  revokeConsentAndDeleteProgress,
  saveLevelProgress,
} from '../services/serviceReliabilityStorage.js';
import QuestProvenancePanel from '../components/reliabilityQuest/QuestProvenancePanel';
import QuestEvidenceStage from '../components/reliabilityQuest/QuestEvidenceStage';
import QuestDiagnosisStage from '../components/reliabilityQuest/QuestDiagnosisStage';
import QuestBranchStage from '../components/reliabilityQuest/QuestBranchStage';
import QuestSupportStage from '../components/reliabilityQuest/QuestSupportStage';
import QuestDebriefPanel from '../components/reliabilityQuest/QuestDebriefPanel';
import './ServiceReliabilityQuestPage.css';

function findResumeSnapshot(scenarioId, consentGranted) {
  if (!scenarioId || !consentGranted) return null;
  const saved = loadLevelProgress(scenarioId);
  if (
    saved &&
    (saved.stageIndex > 0 ||
      (saved.inspectedClueIds || []).length > 0 ||
      Boolean(saved.selectedCategory) ||
      Boolean(saved.completed))
  ) {
    return saved;
  }
  return null;
}

function QuestWorkspace({
  scenario,
  scenarios,
  nextScenario,
  consentGranted,
  isPlainLanguage,
  isOffline,
  translator,
  referenceDate,
  onConsentChange,
  onProgressUpdated,
  onSelectScenario,
  onAnnounce,
}) {
  const [runState, setRunState] = useState(() => createInitialRunState());
  const [resumeCandidate, setResumeCandidate] = useState(() =>
    findResumeSnapshot(scenario.id, consentGranted)
  );
  const [storageFeedback, setStorageFeedback] = useState('');
  const stageHeadingRef = useRef(null);
  const prevStageRef = useRef(runState.stageIndex);

  const activeStage = QUEST_STAGES[runState.stageIndex] || QUEST_STAGES[0];
  const stageHints = useMemo(
    () => getHintsForStage(scenario, activeStage.key),
    [scenario, activeStage.key]
  );
  const nextHint = getNextHint(scenario, activeStage.key, runState.revealedHintIds);
  const revealedStageHints = stageHints.filter((h) =>
    (runState.revealedHintIds || []).includes(h.id)
  );

  const debrief = useMemo(
    () => computeQuestDebrief(scenario, runState, referenceDate),
    [scenario, runState, referenceDate]
  );

  // Move focus to stage heading whenever learner transitions between stages.
  useEffect(() => {
    if (prevStageRef.current !== runState.stageIndex) {
      prevStageRef.current = runState.stageIndex;
      stageHeadingRef.current?.focus();
      onAnnounce(
        `Moved to ${selectPlainOrStandard(activeStage.label, activeStage.plainLabel, isPlainLanguage)}.`
      );
    }
  }, [runState.stageIndex, activeStage.label, activeStage.plainLabel, isPlainLanguage, onAnnounce]);

  const persistIfConsented = (nextState) => {
    if (!consentGranted) return;
    const res = saveLevelProgress(scenario.id, nextState);
    if (res.saved) {
      setStorageFeedback('Progress saved locally on this device.');
      onProgressUpdated();
    } else if (res.reason === 'SENSITIVE_DATA_BLOCKED') {
      setStorageFeedback(
        'Save paused: remove sensitive patterns from your practice note before saving.'
      );
      onAnnounce('Save blocked because a sensitive pattern was detected in your note.');
    }
  };

  const commitRunState = (nextState) => {
    setRunState(nextState);
    persistIfConsented(nextState);
  };

  const handleToggleInspect = (clueId) => {
    const set = new Set(runState.inspectedClueIds || []);
    const added = !set.has(clueId);
    if (added) set.add(clueId);
    else set.delete(clueId);
    onAnnounce(added ? `Clue ${clueId} marked inspected.` : `Clue ${clueId} unmarked.`);
    commitRunState({ ...runState, inspectedClueIds: Array.from(set) });
  };

  const handleInspectAll = () => {
    const allIds = (scenario.evidenceClues || []).map((c) => c.id);
    onAnnounce(`All ${allIds.length} clues marked inspected.`);
    commitRunState({ ...runState, inspectedClueIds: allIds });
  };

  const handleNoteChange = (text) => {
    setRunState((prev) => ({ ...prev, learnerNote: text }));
  };

  const handleSelectCategory = (categoryId) => {
    commitRunState({
      ...runState,
      selectedCategory: categoryId,
      diagnosisChecked: false,
      branchOptionId: '',
      branchChecked: false,
    });
  };

  const handleToggleEvidence = (clueId) => {
    const set = new Set(runState.citedEvidenceIds || []);
    if (set.has(clueId)) set.delete(clueId);
    else set.add(clueId);
    commitRunState({ ...runState, citedEvidenceIds: Array.from(set), diagnosisChecked: false });
  };

  const handleCheckDiagnosis = () => {
    commitRunState({ ...runState, diagnosisChecked: true });
    onAnnounce('Diagnosis feedback updated.');
  };

  const handleSelectBranchOption = (optionId) => {
    commitRunState({ ...runState, branchOptionId: optionId, branchChecked: false });
  };

  const handleCheckBranch = () => {
    commitRunState({ ...runState, branchChecked: true });
    onAnnounce('Safe next step feedback updated.');
  };

  const handleSelectRetry = (retryId) => {
    commitRunState({ ...runState, selectedRetryId: retryId, supportChecked: false });
  };

  const handleSelectSupport = (supportId) => {
    commitRunState({ ...runState, selectedSupportId: supportId, supportChecked: false });
  };

  const handleToggleChecklist = (itemId) => {
    const set = new Set(runState.safetyChecklistIds || []);
    if (set.has(itemId)) set.delete(itemId);
    else set.add(itemId);
    commitRunState({ ...runState, safetyChecklistIds: Array.from(set), supportChecked: false });
  };

  const handleCheckSupport = () => {
    commitRunState({ ...runState, supportChecked: true });
    onAnnounce('Retry and support readiness feedback updated.');
  };

  const handleCompleteQuest = () => {
    const finalDebrief = computeQuestDebrief(scenario, runState, referenceDate);
    commitRunState({
      ...runState,
      supportChecked: true,
      completed: true,
      lastScore: finalDebrief.totalScore,
      stageIndex: 4,
    });
    onAnnounce('Learning debrief ready.');
  };

  const handleRevealHint = () => {
    if (!nextHint) return;
    commitRunState({
      ...runState,
      revealedHintIds: [...new Set([...(runState.revealedHintIds || []), nextHint.id])],
    });
    onAnnounce(`Hint revealed: ${selectPlainOrStandard(nextHint.text, nextHint.plainText, isPlainLanguage)}`);
  };

  const handleGoToStage = (idx) => {
    commitRunState({ ...runState, stageIndex: Math.max(0, Math.min(4, idx)) });
  };

  const handleRestartLevel = () => {
    if (consentGranted) {
      resetLevelProgress(scenario.id);
      onProgressUpdated();
    }
    setResumeCandidate(null);
    setRunState(createInitialRunState());
    setStorageFeedback('Level restarted cleanly.');
    onAnnounce('Level restarted from stage 1.');
  };

  const handleResumeSaved = () => {
    if (!resumeCandidate) return;
    setRunState({
      ...createInitialRunState(),
      ...resumeCandidate,
    });
    setResumeCandidate(null);
    setStorageFeedback('Resumed saved practice run.');
    onAnnounce('Resumed saved level progress.');
  };

  const handleStartFresh = () => {
    if (consentGranted) {
      resetLevelProgress(scenario.id);
      onProgressUpdated();
    }
    setResumeCandidate(null);
    setRunState(createInitialRunState());
    setStorageFeedback('Started a fresh run.');
    onAnnounce('Started fresh practice run.');
  };

  const handleGrantConsent = () => {
    const ok = grantStorageConsent();
    if (ok) {
      onConsentChange(true);
      const saved = saveLevelProgress(scenario.id, runState);
      setStorageFeedback(
        saved.saved
          ? 'Local saving enabled. Current level progress saved.'
          : 'Local saving enabled. Remove sensitive patterns from your note before saving.'
      );
      onProgressUpdated();
      onAnnounce('Local progress saving enabled.');
    }
  };

  const handleRevokeAndDelete = () => {
    revokeConsentAndDeleteProgress();
    onConsentChange(false);
    setResumeCandidate(null);
    setStorageFeedback('All saved quest progress deleted and consent revoked.');
    onProgressUpdated();
    onAnnounce('All saved progress deleted and consent revoked.');
  };

  const handleResetSavedOnly = () => {
    resetLevelProgress(scenario.id);
    setResumeCandidate(null);
    setRunState(createInitialRunState());
    setStorageFeedback('Saved progress for this level was cleared.');
    onProgressUpdated();
    onAnnounce('Saved progress for this level cleared.');
  };

  const progressPercent = Math.round(((runState.stageIndex + 1) / QUEST_STAGES.length) * 100);

  return (
    <>
      {isOffline && (
        <div className="srq-banner srq-banner--warning" role="status">
          <WifiOff size={18} aria-hidden="true" className="srq-banner-icon" />
          <div>
            <strong>{translator('offlineBannerTitle')}</strong>
            <p className="srq-banner-text">{translator('offlineBannerBody')}</p>
          </div>
        </div>
      )}

      {resumeCandidate && (
        <div className="srq-banner srq-banner--info" role="region" aria-label={translator('resumeTitle')}>
          <div className="srq-resume-content">
            <div>
              <strong>{translator('resumeTitle')}</strong>
              <p className="srq-banner-text">
                Saved at Stage {Math.min(5, (resumeCandidate.stageIndex || 0) + 1)} of 5
                {resumeCandidate.completed ? ' (completed run)' : ''}.
              </p>
            </div>
            <div className="srq-inline-actions">
              <button type="button" className="srq-btn srq-btn--primary srq-btn--sm" onClick={handleResumeSaved}>
                {translator('resumeAction')}
              </button>
              <button type="button" className="srq-btn srq-btn--ghost srq-btn--sm" onClick={handleStartFresh}>
                {translator('startFreshAction')}
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="srq-card srq-consent-card" aria-labelledby="srq-consent-heading">
        <div className="srq-row-between">
          <div>
            <h2 id="srq-consent-heading" className="srq-subhead">
              <ShieldCheck size={16} aria-hidden="true" className="srq-inline-icon" />
              <span>{translator('consentTitle')}</span>
            </h2>
            <p className="srq-muted">
              {consentGranted
                ? 'Local saving is ON (stored only in your browser under allowlisted key chs_service_reliability_quest_v1; zero data leaves your device).'
                : 'Local saving is OFF by default. Nothing is stored in your browser unless you opt in.'}
            </p>
            {storageFeedback && (
              <p className="srq-muted" role="status">
                <strong>{storageFeedback}</strong>
              </p>
            )}
          </div>

          <div className="srq-inline-actions">
            {!consentGranted ? (
              <button type="button" className="srq-btn srq-btn--secondary srq-btn--sm" onClick={handleGrantConsent}>
                {translator('consentEnable')}
              </button>
            ) : (
              <>
                <button type="button" className="srq-btn srq-btn--ghost srq-btn--sm" onClick={handleResetSavedOnly}>
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{translator('resetLevelSaved')}</span>
                </button>
                <button type="button" className="srq-btn srq-btn--danger srq-btn--sm" onClick={handleRevokeAndDelete}>
                  <Trash2 size={14} aria-hidden="true" />
                  <span>{translator('consentRevoke')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="srq-card" aria-labelledby="srq-stage-heading">
        <div className="srq-stage-header">
          <div>
            <span className="srq-pill srq-pill--neutral">
              {selectPlainOrStandard(scenario.level.label, scenario.level.plainLabel, isPlainLanguage)} •{' '}
              {scenario.fictionalPortal}
            </span>
            <h2 id="srq-stage-heading" ref={stageHeadingRef} tabIndex={-1} className="srq-stage-title">
              {selectPlainOrStandard(activeStage.label, activeStage.plainLabel, isPlainLanguage)}:{' '}
              {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
            </h2>
            <p className="srq-muted">
              {selectPlainOrStandard(scenario.subtitle, scenario.plainSubtitle, isPlainLanguage)}
            </p>
          </div>

          <button type="button" className="srq-btn srq-btn--ghost srq-btn--sm" onClick={handleRestartLevel}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>{translator('restartLevel')}</span>
          </button>
        </div>

        <nav aria-label="Quest stages" className="srq-stepper">
          {QUEST_STAGES.map((stage, idx) => {
            const isCurrent = idx === runState.stageIndex;
            return (
              <button
                key={stage.key}
                type="button"
                className={`srq-step-btn${isCurrent ? ' srq-step-btn--active' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => handleGoToStage(idx)}
              >
                {selectPlainOrStandard(stage.label, stage.plainLabel, isPlainLanguage)}
              </button>
            );
          })}
        </nav>

        <div
          className="srq-progress-track"
          role="progressbar"
          aria-label="Current level progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <div className="srq-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>

        {activeStage.key !== 'debrief' && stageHints.length > 0 && (
          <div className="srq-hint-bar">
            <div className="srq-row-between">
              <button
                type="button"
                className="srq-btn srq-btn--secondary srq-btn--sm"
                onClick={handleRevealHint}
                disabled={!nextHint}
              >
                <Lightbulb size={15} aria-hidden="true" />
                <span>
                  {nextHint
                    ? `${translator('hintButton')} (${revealedStageHints.length}/${stageHints.length})`
                    : translator('allHintsShown')}
                </span>
              </button>
              <span className="srq-muted">Untimed • Hints do not reduce practice points</span>
            </div>

            {revealedStageHints.length > 0 && (
              <ul className="srq-hint-list" aria-label="Revealed hints">
                {revealedStageHints.map((hint) => (
                  <li key={hint.id} className="srq-hint-item">
                    <strong>Practice hint ({hint.tier.replace('_', ' ')}):</strong>{' '}
                    {selectPlainOrStandard(hint.text, hint.plainText, isPlainLanguage)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeStage.key === 'inspect' && (
          <QuestEvidenceStage
            scenario={scenario}
            runState={runState}
            isPlainLanguage={isPlainLanguage}
            onToggleInspect={handleToggleInspect}
            onInspectAll={handleInspectAll}
            onNoteChange={handleNoteChange}
            onNextStage={() => handleGoToStage(1)}
          />
        )}

        {activeStage.key === 'diagnose' && (
          <QuestDiagnosisStage
            scenario={scenario}
            runState={runState}
            isPlainLanguage={isPlainLanguage}
            onSelectCategory={handleSelectCategory}
            onToggleEvidence={handleToggleEvidence}
            onCheckDiagnosis={handleCheckDiagnosis}
            onPrevStage={() => handleGoToStage(0)}
            onNextStage={() => handleGoToStage(2)}
          />
        )}

        {activeStage.key === 'action' && (
          <QuestBranchStage
            scenario={scenario}
            runState={runState}
            isPlainLanguage={isPlainLanguage}
            onSelectBranchOption={handleSelectBranchOption}
            onCheckBranch={handleCheckBranch}
            onPrevStage={() => handleGoToStage(1)}
            onNextStage={() => handleGoToStage(3)}
          />
        )}

        {activeStage.key === 'support' && (
          <QuestSupportStage
            scenario={scenario}
            runState={runState}
            isPlainLanguage={isPlainLanguage}
            onSelectRetry={handleSelectRetry}
            onSelectSupport={handleSelectSupport}
            onToggleChecklist={handleToggleChecklist}
            onCheckSupport={handleCheckSupport}
            onPrevStage={() => handleGoToStage(2)}
            onCompleteQuest={handleCompleteQuest}
            onAnnounce={onAnnounce}
          />
        )}

        {activeStage.key === 'debrief' && (
          <QuestDebriefPanel
            scenario={scenario}
            debrief={debrief}
            isPlainLanguage={isPlainLanguage}
            nextScenario={nextScenario}
            onRestartLevel={handleRestartLevel}
            onSelectScenario={onSelectScenario}
          />
        )}
      </section>

      <QuestProvenancePanel
        scenario={scenario}
        isPlainLanguage={isPlainLanguage}
        referenceDate={referenceDate}
      />

      <p className="srq-muted srq-footer-note">
        Levels loaded: {scenarios.length} • Rubric v{SCORING_RUBRIC_V1.version}
      </p>
    </>
  );
}

export default function ServiceReliabilityQuestPage({
  scenariosOverride = null,
  statusOverride = null,
  unavailableMessage = '',
  onRetryLoad = null,
  referenceDate = undefined,
}) {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();

  const scenarios = useMemo(
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : SERVICE_RELIABILITY_SCENARIOS),
    [scenariosOverride]
  );

  const validationSummary = useMemo(() => validateAllScenarios(scenarios), [scenarios]);

  const activeScenario = useMemo(() => {
    if (scenarios.length === 0) return null;
    if (!scenarioId) return scenarios[0];
    return scenarios.find((s) => s.id === scenarioId) || SCENARIO_BY_ID[scenarioId] || null;
  }, [scenarios, scenarioId]);

  const [selectedId, setSelectedId] = useState(() => activeScenario?.id || '');
  const currentScenario = useMemo(() => {
    if (scenarioId) return activeScenario;
    return scenarios.find((s) => s.id === selectedId) || activeScenario;
  }, [scenarios, scenarioId, selectedId, activeScenario]);

  const [consentGranted, setConsentGranted] = useState(() => hasStorageConsent());
  const [progressRevision, setProgressRevision] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const translator = useMemo(() => createQuestTranslator(language), [language]);

  const effectiveOnline = isOnline && statusOverride !== 'offline';
  const viewState = resolveQuestViewState({
    statusOverride: statusOverride === 'offline' ? null : statusOverride,
    isOnline: effectiveOnline,
    scenarios,
    validationSummary,
    activeScenario: currentScenario,
    scenarioId: scenarioId || '',
  });

  const savedEnvelope = useMemo(() => {
    // progressRevision intentionally invalidates memo after storage updates.
    void progressRevision;
    return readProgressEnvelope().envelope;
  }, [progressRevision]);

  const overallProgress = useMemo(
    () => computeOverallProgress(scenarios, consentGranted ? savedEnvelope.levels : {}),
    [scenarios, consentGranted, savedEnvelope.levels]
  );

  const currentIdx = scenarios.findIndex((s) => s.id === currentScenario?.id);
  const nextScenario =
    currentIdx >= 0 && currentIdx < scenarios.length - 1 ? scenarios[currentIdx + 1] : null;

  const handleSelectScenario = (nextId) => {
    setSelectedId(nextId);
    if (scenarioId) {
      navigate(`/learn/service-reliability-quest/${nextId}`);
    }
    setLiveAnnouncement('Switched diagnostic level.');
  };

  return (
    <div className="section srq-page">
      <div className="container srq-container">
        <div className="srq-breadcrumb">
          <Link to="/learn" className="srq-inline-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{translator('backToLearn')}</span>
          </Link>
        </div>

        <StandardPageHeader
          eyebrow={translator('syntheticBadge')}
          eyebrowIcon={<Wrench size={15} />}
          badgeText={translator('untimedBadge')}
          badgeType="accent"
          title={translator('pageTitle')}
          subtitle={translator('pageSubtitle')}
          align="left"
        >
          <button
            type="button"
            className="srq-btn srq-btn--secondary srq-btn--sm"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <Languages size={15} aria-hidden="true" />
            <span>
              {isPlainLanguage ? translator('plainModeOn') : translator('plainModeOff')}
            </span>
          </button>
        </StandardPageHeader>

        <div className="srq-disclaimer-box" role="note">
          <p>
            <strong>Synthetic Data Only:</strong> {SYNTHETIC_CONTENT_NOTICE}
          </p>
          <p>
            <strong>Non-Competitive &amp; Non-Determination:</strong> {NON_COMPETITIVE_NOTICE}{' '}
            {SCORING_RUBRIC_V1.nonDeterminationNotice}
          </p>
        </div>

        {viewState.view === 'loading' && (
          <LoadingState
            title={translator('loadingTitle')}
            message={translator('loadingMessage')}
          />
        )}

        {viewState.view === 'empty' && (
          <EmptyState
            title={translator('emptyTitle')}
            message={translator('emptyMessage')}
            actionLabel="Back to Learning Hub"
            onAction={() => navigate('/learn')}
          />
        )}

        {viewState.view === 'error' && (
          <ErrorState
            title={translator('errorTitle')}
            message={
              validationSummary.errors[0] ||
              'Scenario data could not be validated. Please try again.'
            }
            errorCode="SRQ_SCHEMA_ERROR"
            onRetry={typeof onRetryLoad === 'function' ? onRetryLoad : undefined}
          />
        )}

        {viewState.view === 'unavailable' && (
          <EmptyState
            title={translator('unavailableTitle')}
            message={unavailableMessage || translator('unavailableMessage')}
            actionLabel="Return to Quest Levels"
            onAction={() => navigate('/learn/service-reliability-quest')}
          />
        )}

        {viewState.view === 'ready' && currentScenario && (
          <>
            <nav aria-label="Diagnostic quest levels" className="srq-level-nav">
              {scenarios.map((sc) => {
                const isSelected = sc.id === currentScenario.id;
                const progressItem = overallProgress.byId[sc.id];
                const statusLabel =
                  progressItem?.status === 'completed'
                    ? 'Completed'
                    : progressItem?.status === 'in_progress'
                      ? 'In progress'
                      : 'Not started';

                return (
                  <button
                    key={sc.id}
                    type="button"
                    className={`srq-level-tab${isSelected ? ' srq-level-tab--active' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => handleSelectScenario(sc.id)}
                  >
                    <span className="srq-level-tab-top">
                      <strong>
                        {selectPlainOrStandard(sc.level.label, sc.level.plainLabel, isPlainLanguage)}
                      </strong>
                      <span className="srq-pill srq-pill--neutral">{statusLabel}</span>
                    </span>
                    <span className="srq-level-tab-title">
                      {selectPlainOrStandard(sc.title, sc.plainTitle, isPlainLanguage)}
                    </span>
                  </button>
                );
              })}
            </nav>

            <QuestWorkspace
              key={currentScenario.id}
              scenario={currentScenario}
              scenarios={scenarios}
              nextScenario={nextScenario}
              consentGranted={consentGranted}
              isPlainLanguage={isPlainLanguage}
              isOffline={viewState.isOffline}
              translator={translator}
              referenceDate={referenceDate}
              onConsentChange={setConsentGranted}
              onProgressUpdated={() => setProgressRevision((n) => n + 1)}
              onSelectScenario={handleSelectScenario}
              onAnnounce={setLiveAnnouncement}
            />
          </>
        )}

        <div className="srq-sr-only" role="status" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </div>
    </div>
  );
}
