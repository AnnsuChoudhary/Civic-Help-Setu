import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  Languages,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  MEETING_MINUTES_SCENARIOS,
  SCENARIO_BY_ID,
} from '../data/meetingMinutesScenarios/index.js';
import {
  NON_COMPETITIVE_NOTICE,
  SCORING_RUBRIC_V1,
  SYNTHETIC_CONTENT_NOTICE,
  validateAllScenarios,
} from '../services/meetingMinutesSchemas.js';
import {
  GAME_STAGES,
  computeMinutesDebrief,
  computeOverallProgress,
  createInitialRunState,
  createMinutesTranslator,
  getHintsForStage,
  getNextHint,
  resolveMinutesViewState,
  selectPlainOrStandard,
} from '../services/meetingMinutesGameService.js';
import {
  grantStorageConsent,
  hasStorageConsent,
  loadLevelProgress,
  readProgressEnvelope,
  resetLevelProgress,
  revokeConsentAndDeleteProgress,
  saveLevelProgress,
} from '../services/meetingMinutesStorage.js';
import MinutesProvenancePanel from '../components/meetingMinutes/MinutesProvenancePanel';
import MinutesRecordsStage from '../components/meetingMinutes/MinutesRecordsStage';
import MinutesReconstructStage from '../components/meetingMinutes/MinutesReconstructStage';
import MinutesBranchStage from '../components/meetingMinutes/MinutesBranchStage';
import MinutesVerifyStage from '../components/meetingMinutes/MinutesVerifyStage';
import MinutesDebriefPanel from '../components/meetingMinutes/MinutesDebriefPanel';
import './MeetingMinutesReconstructionPage.css';

function findResumeSnapshot(scenarioId, consentGranted) {
  if (!scenarioId || !consentGranted) return null;
  const saved = loadLevelProgress(scenarioId);
  if (
    saved &&
    (saved.stageIndex > 0 ||
      (saved.inspectedRecordIds || []).length > 0 ||
      Object.keys(saved.itemStatuses || {}).length > 0 ||
      Boolean(saved.completed))
  ) {
    return saved;
  }
  return null;
}

function MinutesWorkspace({
  scenario,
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

  const activeStage = GAME_STAGES[runState.stageIndex] || GAME_STAGES[0];
  const stageHints = useMemo(
    () => getHintsForStage(scenario, activeStage.key),
    [scenario, activeStage.key]
  );
  const nextHint = getNextHint(scenario, activeStage.key, runState.revealedHintIds);
  const revealedStageHints = stageHints.filter((h) =>
    (runState.revealedHintIds || []).includes(h.id)
  );

  const debrief = useMemo(
    () => computeMinutesDebrief(scenario, runState, referenceDate),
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

  const handleToggleInspect = (recordId) => {
    const set = new Set(runState.inspectedRecordIds || []);
    const added = !set.has(recordId);
    if (added) set.add(recordId);
    else set.delete(recordId);
    onAnnounce(added ? `Record ${recordId} marked inspected.` : `Record ${recordId} unmarked.`);
    commitRunState({ ...runState, inspectedRecordIds: Array.from(set) });
  };

  const handleInspectAll = () => {
    const allIds = (scenario.records || []).map((r) => r.id);
    onAnnounce(`All ${allIds.length} meeting records marked read.`);
    commitRunState({ ...runState, inspectedRecordIds: allIds });
  };

  const handleNoteChange = (text) => {
    setRunState((prev) => ({ ...prev, learnerNote: text }));
  };

  const handleSelectItemStatus = (itemId, statusId) => {
    commitRunState({
      ...runState,
      itemStatuses: { ...(runState.itemStatuses || {}), [itemId]: statusId },
      reconstructionChecked: false,
      branchOptionId: '',
      branchChecked: false,
    });
  };

  const handleToggleItemCitation = (itemId, recordId) => {
    const existing = new Set(runState.itemCitations?.[itemId] || []);
    if (existing.has(recordId)) existing.delete(recordId);
    else existing.add(recordId);
    commitRunState({
      ...runState,
      itemCitations: {
        ...(runState.itemCitations || {}),
        [itemId]: Array.from(existing),
      },
      reconstructionChecked: false,
    });
  };

  const handleCheckReconstruction = () => {
    commitRunState({ ...runState, reconstructionChecked: true });
    onAnnounce('Reconstruction reasoning and evidence feedback updated.');
  };

  const handleSelectBranchOption = (optionId) => {
    commitRunState({ ...runState, branchOptionId: optionId, branchChecked: false });
  };

  const handleCheckBranch = () => {
    commitRunState({ ...runState, branchChecked: true });
    onAnnounce('Follow-up branch feedback updated.');
  };

  const handleSelectVerificationAction = (actionId) => {
    commitRunState({ ...runState, verificationActionId: actionId, verificationChecked: false });
  };

  const handleToggleChecklist = (itemId) => {
    const set = new Set(runState.checklistIds || []);
    if (set.has(itemId)) set.delete(itemId);
    else set.add(itemId);
    commitRunState({
      ...runState,
      checklistIds: Array.from(set),
      verificationChecked: false,
    });
  };

  const handleCheckVerification = () => {
    commitRunState({ ...runState, verificationChecked: true });
    onAnnounce('Verification feedback updated.');
  };

  const handleCompleteGame = () => {
    const finalDebrief = computeMinutesDebrief(scenario, runState, referenceDate);
    commitRunState({
      ...runState,
      verificationChecked: true,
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
    onAnnounce(
      `Hint revealed: ${selectPlainOrStandard(nextHint.text, nextHint.plainText, isPlainLanguage)}`
    );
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
    onAnnounce('Level restarted from step 1.');
  };

  const handleResumeSaved = () => {
    if (!resumeCandidate) return;
    setRunState({
      ...createInitialRunState(),
      ...resumeCandidate,
    });
    setResumeCandidate(null);
    setStorageFeedback('Resumed saved practice run.');
    onAnnounce('Resumed saved meeting reconstruction run.');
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
    setStorageFeedback('All saved meeting game progress deleted and consent revoked.');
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

  const progressPercent = Math.round(((runState.stageIndex + 1) / GAME_STAGES.length) * 100);

  return (
    <>
      {isOffline && (
        <div className="mmr-banner mmr-banner--warning" role="status">
          <WifiOff size={18} aria-hidden="true" className="mmr-banner-icon" />
          <div>
            <strong>{translator('offlineBannerTitle')}</strong>
            <p className="mmr-banner-text">{translator('offlineBannerBody')}</p>
          </div>
        </div>
      )}

      {resumeCandidate && (
        <div
          className="mmr-banner mmr-banner--info"
          role="region"
          aria-label={translator('resumeTitle')}
        >
          <div className="mmr-resume-content">
            <div>
              <strong>{translator('resumeTitle')}</strong>
              <p className="mmr-banner-text">
                Saved at Step {Math.min(5, (resumeCandidate.stageIndex || 0) + 1)} of 5
                {resumeCandidate.completed ? ' (completed run)' : ''}.
              </p>
            </div>
            <div className="mmr-inline-actions">
              <button
                type="button"
                className="mmr-btn mmr-btn--primary mmr-btn--sm"
                onClick={handleResumeSaved}
              >
                {translator('resumeAction')}
              </button>
              <button
                type="button"
                className="mmr-btn mmr-btn--ghost mmr-btn--sm"
                onClick={handleStartFresh}
              >
                {translator('startFreshAction')}
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="mmr-card mmr-consent-card" aria-labelledby="mmr-consent-heading">
        <div className="mmr-row-between">
          <div>
            <h2 id="mmr-consent-heading" className="mmr-subhead">
              <ShieldCheck size={16} aria-hidden="true" className="mmr-inline-icon" />
              <span>{translator('consentTitle')}</span>
            </h2>
            <p className="mmr-muted">
              {consentGranted
                ? 'Local saving is ON (stored only in your browser under allowlisted key chs_meeting_minutes_game_v1; zero data leaves your device).'
                : 'Local saving is OFF by default. Nothing is stored in your browser unless you opt in.'}
            </p>
            {storageFeedback && (
              <p className="mmr-muted" role="status">
                <strong>{storageFeedback}</strong>
              </p>
            )}
          </div>

          <div className="mmr-inline-actions">
            {!consentGranted ? (
              <button
                type="button"
                className="mmr-btn mmr-btn--primary mmr-btn--sm"
                onClick={handleGrantConsent}
              >
                {translator('consentEnable')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="mmr-btn mmr-btn--ghost mmr-btn--sm"
                  onClick={handleResetSavedOnly}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{translator('resetLevelSaved')}</span>
                </button>
                <button
                  type="button"
                  className="mmr-btn mmr-btn--danger mmr-btn--sm"
                  onClick={handleRevokeAndDelete}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>{translator('consentRevoke')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mmr-card" aria-labelledby="mmr-stage-heading">
        <div className="mmr-stage-header">
          <div>
            <span className="mmr-pill mmr-pill--accent">
              {selectPlainOrStandard(scenario.level.label, scenario.level.plainLabel, isPlainLanguage)}
            </span>
            <h2 id="mmr-stage-heading" ref={stageHeadingRef} tabIndex={-1} className="mmr-stage-title">
              {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
            </h2>
            <p className="mmr-muted">
              {selectPlainOrStandard(scenario.subtitle, scenario.plainSubtitle, isPlainLanguage)}
            </p>
          </div>
          <button
            type="button"
            className="mmr-btn mmr-btn--ghost mmr-btn--sm"
            onClick={handleRestartLevel}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{translator('restartLevel')}</span>
          </button>
        </div>

        <nav aria-label="Reconstruction steps" className="mmr-stepper">
          {GAME_STAGES.map((stage, idx) => {
            const isCurrent = idx === runState.stageIndex;
            const isDone = idx < runState.stageIndex || runState.completed;
            return (
              <button
                key={stage.key}
                type="button"
                className={`mmr-step-btn${isCurrent ? ' mmr-step-btn--active' : ''}${
                  isDone ? ' mmr-step-btn--done' : ''
                }`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => handleGoToStage(idx)}
              >
                {selectPlainOrStandard(stage.label, stage.plainLabel, isPlainLanguage)}
              </button>
            );
          })}
        </nav>

        <div
          className="mmr-progress-track"
          role="progressbar"
          aria-label="Level stage progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <div className="mmr-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>

        {activeStage.key !== 'debrief' && (
          <div className="mmr-hint-bar">
            <div className="mmr-row-between">
              <button
                type="button"
                className="mmr-btn mmr-btn--secondary mmr-btn--sm"
                disabled={!nextHint}
                onClick={handleRevealHint}
              >
                <Lightbulb size={15} aria-hidden="true" />
                <span>{nextHint ? translator('hintButton') : translator('allHintsShown')}</span>
              </button>
              <span className="mmr-muted">Hints never lower your practice feedback.</span>
            </div>

            {revealedStageHints.length > 0 && (
              <ul className="mmr-hint-list" aria-label="Revealed hints">
                {revealedStageHints.map((h) => (
                  <li key={h.id} className="mmr-hint-item">
                    <strong>{h.tier.replace('_', ' ')}:</strong>{' '}
                    {selectPlainOrStandard(h.text, h.plainText, isPlainLanguage)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeStage.key === 'records' && (
          <MinutesRecordsStage
            scenario={scenario}
            inspectedRecordIds={runState.inspectedRecordIds}
            learnerNote={runState.learnerNote}
            isPlainLanguage={isPlainLanguage}
            onToggleInspect={handleToggleInspect}
            onInspectAll={handleInspectAll}
            onNoteChange={handleNoteChange}
            onNextStage={() => handleGoToStage(1)}
          />
        )}

        {activeStage.key === 'reconstruct' && (
          <MinutesReconstructStage
            scenario={scenario}
            itemStatuses={runState.itemStatuses}
            itemCitations={runState.itemCitations}
            reconstructionChecked={runState.reconstructionChecked}
            isPlainLanguage={isPlainLanguage}
            onSelectItemStatus={handleSelectItemStatus}
            onToggleItemCitation={handleToggleItemCitation}
            onCheckReconstruction={handleCheckReconstruction}
            onPrevStage={() => handleGoToStage(0)}
            onNextStage={() => handleGoToStage(2)}
          />
        )}

        {activeStage.key === 'branch' && (
          <MinutesBranchStage
            scenario={scenario}
            itemStatuses={runState.itemStatuses}
            itemCitations={runState.itemCitations}
            branchOptionId={runState.branchOptionId}
            branchChecked={runState.branchChecked}
            isPlainLanguage={isPlainLanguage}
            onSelectBranchOption={handleSelectBranchOption}
            onCheckBranch={handleCheckBranch}
            onPrevStage={() => handleGoToStage(1)}
            onNextStage={() => handleGoToStage(3)}
          />
        )}

        {activeStage.key === 'verify' && (
          <MinutesVerifyStage
            scenario={scenario}
            verificationActionId={runState.verificationActionId}
            checklistIds={runState.checklistIds}
            verificationChecked={runState.verificationChecked}
            isPlainLanguage={isPlainLanguage}
            onSelectVerificationAction={handleSelectVerificationAction}
            onToggleChecklist={handleToggleChecklist}
            onCheckVerification={handleCheckVerification}
            onPrevStage={() => handleGoToStage(2)}
            onCompleteGame={handleCompleteGame}
          />
        )}

        {activeStage.key === 'debrief' && (
          <MinutesDebriefPanel
            scenario={scenario}
            debrief={debrief}
            nextScenario={nextScenario}
            isPlainLanguage={isPlainLanguage}
            onRestartLevel={handleRestartLevel}
            onSelectScenario={onSelectScenario}
          />
        )}
      </section>

      <MinutesProvenancePanel
        scenario={scenario}
        isPlainLanguage={isPlainLanguage}
        referenceDate={referenceDate}
      />
    </>
  );
}

export default function MeetingMinutesReconstructionPage({
  statusOverride = null,
  scenariosOverride = null,
  unavailableMessage = '',
  onRetryLoad = null,
  referenceDate = new Date(),
}) {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const { language, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();

  const scenarios = useMemo(
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : MEETING_MINUTES_SCENARIOS),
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

  const translator = useMemo(() => createMinutesTranslator(language), [language]);

  const effectiveOnline = isOnline && statusOverride !== 'offline';
  const viewState = resolveMinutesViewState({
    statusOverride: statusOverride === 'offline' ? null : statusOverride,
    isOnline: effectiveOnline,
    scenarios,
    validationSummary,
    activeScenario: currentScenario,
    scenarioId: scenarioId || '',
  });

  const savedEnvelope = useMemo(() => {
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
      navigate(`/learn/meeting-minutes-reconstruction/${nextId}`);
    }
    setLiveAnnouncement('Switched meeting reconstruction level.');
  };

  return (
    <div className="section mmr-page">
      <div className="container mmr-container">
        <div className="mmr-breadcrumb">
          <Link to="/learn" className="mmr-inline-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{translator('backToLearn')}</span>
          </Link>
        </div>

        <StandardPageHeader
          eyebrow={translator('syntheticBadge')}
          eyebrowIcon={<BookOpenCheck size={15} />}
          badgeText={translator('untimedBadge')}
          badgeType="accent"
          title={translator('pageTitle')}
          subtitle={translator('pageSubtitle')}
          align="left"
        >
          <button
            type="button"
            className="mmr-btn mmr-btn--secondary mmr-btn--sm"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <Languages size={15} aria-hidden="true" />
            <span>
              {isPlainLanguage ? translator('plainModeOn') : translator('plainModeOff')}
            </span>
          </button>
        </StandardPageHeader>

        <div className="mmr-disclaimer-box" role="note">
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
            errorCode="MMR_SCHEMA_ERROR"
            onRetry={typeof onRetryLoad === 'function' ? onRetryLoad : undefined}
          />
        )}

        {viewState.view === 'unavailable' && (
          <EmptyState
            title={translator('unavailableTitle')}
            message={unavailableMessage || translator('unavailableMessage')}
            actionLabel="Return to Meeting Levels"
            onAction={() => navigate('/learn/meeting-minutes-reconstruction')}
          />
        )}

        {viewState.view === 'ready' && currentScenario && (
          <>
            <nav aria-label="Meeting reconstruction levels" className="mmr-level-nav">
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
                    className={`mmr-level-tab${isSelected ? ' mmr-level-tab--active' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => handleSelectScenario(sc.id)}
                  >
                    <span className="mmr-level-tab-top">
                      <strong>
                        {selectPlainOrStandard(sc.level.label, sc.level.plainLabel, isPlainLanguage)}
                      </strong>
                      <span className="mmr-pill mmr-pill--neutral">{statusLabel}</span>
                    </span>
                    <span className="mmr-level-tab-title">
                      {selectPlainOrStandard(sc.title, sc.plainTitle, isPlainLanguage)}
                    </span>
                  </button>
                );
              })}
            </nav>

            <MinutesWorkspace
              key={currentScenario.id}
              scenario={currentScenario}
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

        <div className="mmr-sr-only" role="status" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </div>
    </div>
  );
}
