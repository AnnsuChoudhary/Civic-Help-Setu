import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  Languages,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LoadingState, EmptyState, ErrorState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  NOISE_EVIDENCE_LAB_SCENARIOS,
  SCENARIO_BY_ID,
} from '../data/noiseEvidenceLabScenarios/index.js';
import {
  GAME_STAGES,
  NOT_DETERMINATION_NOTICE,
  SYNTHETIC_SCENARIO_NOTICE,
  computeCompleteDebrief,
  createGameTranslator,
  evaluateLogScreeningRound,
  evaluateRuleLookupRound,
  moveTimelineEvent,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateAllScenarios,
} from '../services/noiseEvidenceLabService.js';
import {
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from '../services/noiseEvidenceLabStorage.js';
import NoiseLogScreeningStage from '../components/noiseEvidenceLab/NoiseLogScreeningStage.jsx';
import NoiseRuleLookupStage from '../components/noiseEvidenceLab/NoiseRuleLookupStage.jsx';
import NoiseBranchStage from '../components/noiseEvidenceLab/NoiseBranchStage.jsx';
import NoiseTimelineBuilderStage from '../components/noiseEvidenceLab/NoiseTimelineBuilderStage.jsx';
import NoiseDebriefPanel from '../components/noiseEvidenceLab/NoiseDebriefPanel.jsx';
import NoiseProvenancePanel from '../components/noiseEvidenceLab/NoiseProvenancePanel.jsx';
import './NoiseEvidenceLabPage.css';

function buildInitialRunState(scenario) {
  return {
    practiceMode: 'untimed',
    stageIndex: 0,
    logClassifications: {},
    logChecked: false,
    selectedZoneKey: '',
    selectedTimeWindow: '',
    selectedCurfewApplies: null,
    ruleQuestionAnswers: {},
    ruleChecked: false,
    branchOptionId: '',
    timelineOrder: (scenario?.timelineEvents || []).map((ev) => ev.id),
    includedTimelineIds: [],
    selectedReasonTags: [],
    rationaleText: '',
    hintsRevealedByStage: {},
    hintsUsed: 0,
  };
}

function findResumeCandidate(scenario, consentGranted) {
  if (!scenario || !consentGranted) return null;
  const saved = loadScenarioProgress(scenario);
  if (
    saved &&
    (saved.stageIndex > 0 ||
      Object.keys(saved.logClassifications || {}).length > 0 ||
      Boolean(saved.selectedZoneKey) ||
      (saved.includedTimelineIds || []).length > 0)
  ) {
    return saved;
  }
  return null;
}

export default function NoiseEvidenceLabPage({
  scenariosOverride = null,
  statusOverride = null,
  unavailableMessage = '',
  onRetryLoad = null,
  isOnlineOverride = null,
}) {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const { language, t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const [reducedMotion] = useReducedMotion();
  const isOffline = isOnlineOverride !== null ? !isOnlineOverride : !network.isOnline;

  const scenarios = useMemo(
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : NOISE_EVIDENCE_LAB_SCENARIOS),
    [scenariosOverride]
  );

  const validationSummary = useMemo(() => validateAllScenarios(scenarios), [scenarios]);

  const activeScenario = useMemo(() => {
    if (scenarios.length === 0) return null;
    if (!scenarioId) return scenarios[0];
    return scenarios.find((s) => s.id === scenarioId) || SCENARIO_BY_ID[scenarioId] || null;
  }, [scenarios, scenarioId]);

  const [selectedScenarioId, setSelectedScenarioId] = useState(() => activeScenario?.id || '');
  const currentScenario = useMemo(() => {
    if (scenarioId) return activeScenario;
    return scenarios.find((s) => s.id === selectedScenarioId) || activeScenario;
  }, [scenarios, scenarioId, selectedScenarioId, activeScenario]);

  const [consentGranted, setConsentGranted] = useState(() => hasStorageConsent());
  const [runState, setRunState] = useState(() => buildInitialRunState(currentScenario));
  const [resumeCandidate, setResumeCandidate] = useState(() =>
    findResumeCandidate(currentScenario, hasStorageConsent())
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [storageNotice, setStorageNotice] = useState('');

  const stageHeadingRef = useRef(null);
  const translator = useMemo(() => createGameTranslator(language), [language]);

  // Persist progress ONLY when explicit storage consent is active
  useEffect(() => {
    if (!consentGranted || !currentScenario) return;
    const hasActivity =
      runState.stageIndex > 0 ||
      Object.keys(runState.logClassifications || {}).length > 0 ||
      Boolean(runState.selectedZoneKey) ||
      (runState.includedTimelineIds || []).length > 0 ||
      runState.rationaleText.length > 0;
    if (!hasActivity) return;
    saveScenarioProgress(currentScenario, runState);
  }, [consentGranted, currentScenario, runState]);

  // Move keyboard focus to stage heading whenever user advances or goes back
  useEffect(() => {
    if (runState.stageIndex > 0 && stageHeadingRef.current) {
      stageHeadingRef.current.focus();
    }
  }, [runState.stageIndex]);

  if (statusOverride === 'loading') {
    return (
      <main className={`section nne-page ${reducedMotion ? 'nne-reduced-motion' : ''}`}>
        <div className="container nne-container">
          <LoadingState
            title="Loading Neighbourhood Noise Evidence Lab"
            message="Preparing synthetic time logs, Noise Rules 2000 reference tables, and scenario levels..."
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'error' || !validationSummary.valid) {
    return (
      <main className={`section nne-page ${reducedMotion ? 'nne-reduced-motion' : ''}`}>
        <div className="container nne-container">
          <ErrorState
            title="Unable to Load Noise Evidence Lab"
            message={
              !validationSummary.valid
                ? 'Scenario definitions failed validation checks. Please retry or contact maintainers.'
                : 'A problem occurred while preparing the Neighbourhood Noise Evidence Lab.'
            }
            errorCode="NNE_LOAD_ERR"
            onRetry={onRetryLoad || (() => window.location.reload())}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'unavailable' || (scenarioId && !activeScenario)) {
    return (
      <main className={`section nne-page ${reducedMotion ? 'nne-reduced-motion' : ''}`}>
        <div className="container nne-container">
          <EmptyState
            title="Noise Evidence Scenario Unavailable"
            message={
              unavailableMessage ||
              `The requested scenario "${scenarioId || 'selected'}" is unavailable or has been retired.`
            }
            actionLabel="Return to Available Levels"
            onAction={() => navigate('/learn/neighbourhood-noise-evidence-lab')}
            provenanceNote={NOT_DETERMINATION_NOTICE}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'empty' || scenarios.length === 0 || !currentScenario) {
    return (
      <main className={`section nne-page ${reducedMotion ? 'nne-reduced-motion' : ''}`}>
        <div className="container nne-container">
          <EmptyState
            title="No Noise Evidence Scenarios Available"
            message="There are currently no synthetic noise documentation levels configured."
            actionLabel="Back to Learning Tools"
            onAction={() => navigate('/learn')}
          />
        </div>
      </main>
    );
  }

  const stageKey = GAME_STAGES[runState.stageIndex] || 'timeline-logging';
  const stageNumber = Math.min(runState.stageIndex + 1, GAME_STAGES.length);
  const progressPercent = Math.round(((runState.stageIndex + 1) / GAME_STAGES.length) * 100);
  const guidedMode = runState.practiceMode === 'guided';

  const logEval = evaluateLogScreeningRound(currentScenario, runState.logClassifications);
  const ruleEval = evaluateRuleLookupRound(currentScenario, {
    selectedZoneKey: runState.selectedZoneKey,
    selectedTimeWindow: runState.selectedTimeWindow,
    selectedCurfewApplies: runState.selectedCurfewApplies,
    questionAnswers: runState.ruleQuestionAnswers,
  });
  const activeBranch = resolveActiveBranch(currentScenario, logEval, ruleEval);
  const debrief = stageKey === 'debrief' ? computeCompleteDebrief(currentScenario, runState) : null;

  const handleGrantConsent = () => {
    const ok = grantStorageConsent();
    if (ok) {
      setConsentGranted(true);
      setStorageNotice('Local progress saving enabled on this device only.');
    }
  };

  const handleDeleteProgressAndRevoke = () => {
    revokeConsentAndDeleteProgress();
    setConsentGranted(false);
    setResumeCandidate(null);
    setStorageNotice('All saved Noise Evidence Lab progress deleted and storage consent revoked.');
  };

  const handleResumeSaved = () => {
    if (!resumeCandidate) return;
    setRunState({
      ...buildInitialRunState(currentScenario),
      ...resumeCandidate,
    });
    setResumeCandidate(null);
    setLiveAnnouncement(`Resumed saved practice at step ${(resumeCandidate.stageIndex || 0) + 1}.`);
  };

  const handleRestartScenario = () => {
    if (consentGranted) {
      resetScenarioProgress(currentScenario.id);
    }
    setResumeCandidate(null);
    setRunState(buildInitialRunState(currentScenario));
    setLiveAnnouncement(`Restarted ${currentScenario.levelLabel} from Step 1.`);
  };

  const handleSwitchScenario = (nextId) => {
    const nextScenario = scenarios.find((s) => s.id === nextId) || null;
    setSelectedScenarioId(nextId);
    setRunState(buildInitialRunState(nextScenario));
    setResumeCandidate(findResumeCandidate(nextScenario, consentGranted));
    setLiveAnnouncement(`Switched to ${nextScenario?.title || nextId}.`);
    if (scenarioId) {
      navigate(`/learn/neighbourhood-noise-evidence-lab/${nextId}`);
    }
  };

  const handleRevealHint = (key) => {
    setRunState((prev) => ({
      ...prev,
      hintsUsed: (prev.hintsUsed || 0) + 1,
      hintsRevealedByStage: {
        ...prev.hintsRevealedByStage,
        [key]: (prev.hintsRevealedByStage?.[key] || 0) + 1,
      },
    }));
  };

  const handleMoveTimelineEvent = (index, delta) => {
    setRunState((prev) => {
      const nextOrder = moveTimelineEvent(prev.timelineOrder, index, delta);
      const movedEv = currentScenario.timelineEvents.find((e) => e.id === prev.timelineOrder[index]);
      if (movedEv) {
        setLiveAnnouncement(`Moved ${movedEv.timestamp} to timeline position ${index + delta + 1}.`);
      }
      return { ...prev, timelineOrder: nextOrder };
    });
  };

  const handleSetDirectPosition = (eventId, targetIdx) => {
    setRunState((prev) => {
      const curIdx = prev.timelineOrder.indexOf(eventId);
      if (curIdx === -1 || targetIdx < 0 || targetIdx >= prev.timelineOrder.length) return prev;
      const next = [...prev.timelineOrder];
      const [item] = next.splice(curIdx, 1);
      next.splice(targetIdx, 0, item);
      const movedEv = currentScenario.timelineEvents.find((e) => e.id === eventId);
      if (movedEv) {
        setLiveAnnouncement(`Set ${movedEv.timestamp} to timeline position ${targetIdx + 1}.`);
      }
      return { ...prev, timelineOrder: next };
    });
  };

  const handleToggleInclude = (eventId) => {
    setRunState((prev) => {
      const exists = prev.includedTimelineIds.includes(eventId);
      const nextIncluded = exists
        ? prev.includedTimelineIds.filter((id) => id !== eventId)
        : [...prev.includedTimelineIds, eventId];
      return { ...prev, includedTimelineIds: nextIncluded };
    });
  };

  const handleToggleReasonTag = (tagId) => {
    setRunState((prev) => {
      const exists = prev.selectedReasonTags.includes(tagId);
      return {
        ...prev,
        selectedReasonTags: exists
          ? prev.selectedReasonTags.filter((id) => id !== tagId)
          : [...prev.selectedReasonTags, tagId],
      };
    });
  };

  return (
    <main className={`section nne-page ${reducedMotion ? 'nne-reduced-motion' : ''}`}>
      <div className="container nne-container">
        <nav aria-label="Breadcrumb" className="nne-breadcrumb">
          <Link to="/learn" className="nne-inline-link">
            <BookOpen size={15} aria-hidden="true" /> Learning Tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Neighbourhood Noise Evidence Lab</span>
        </nav>

        <StandardPageHeader
          eyebrow={translator.translate('untimedBadge')}
          eyebrowIcon={<Volume2 size={16} />}
          badgeText={translator.translate('syntheticBadge')}
          badgeType="accent"
          title={selectPlainOrStandard(
            t('noiseEvidenceLab.title', translator.translate('pageTitle')),
            translator.translate('plainPageTitle'),
            isPlainLanguage
          )}
          subtitle={selectPlainOrStandard(
            currentScenario.summary,
            currentScenario.plainSummary,
            isPlainLanguage
          )}
          align="left"
        >
          <button
            type="button"
            className="nne-btn nne-btn--secondary"
            onClick={togglePlainLanguage}
            aria-pressed={isPlainLanguage}
          >
            <Languages size={16} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
          </button>
          <button
            type="button"
            className="nne-btn nne-btn--secondary"
            onClick={() =>
              setRunState((prev) => ({
                ...prev,
                practiceMode: prev.practiceMode === 'guided' ? 'untimed' : 'guided',
              }))
            }
            aria-pressed={guidedMode}
          >
            <Compass size={16} aria-hidden="true" />
            {guidedMode ? 'Guided Hints: ON' : 'Untimed Practice Mode'}
          </button>
          <button type="button" className="nne-btn nne-btn--secondary" onClick={handleRestartScenario}>
            <RotateCcw size={16} aria-hidden="true" />
            {translator.translate('restartBtn')}
          </button>
        </StandardPageHeader>

        {isOffline && (
          <div className="nne-offline-banner" role="status" aria-live="polite">
            <WifiOff size={18} aria-hidden="true" />
            <span>{translator.translate('offlinePlayableNote')}</span>
          </div>
        )}

        <div className="nne-disclaimer-box" role="note" aria-label="Safety, privacy, and non-determination guardrails">
          <p>
            <strong>Practice &amp; Non-Determination Notice:</strong> {NOT_DETERMINATION_NOTICE}
          </p>
          <p>
            <strong>Synthetic &amp; Non-Confrontational:</strong> {SYNTHETIC_SCENARIO_NOTICE}
          </p>
        </div>

        {/* Consent, Reset & Resume Panel */}
        <section className="nne-card nne-consent-panel" aria-label="Progress storage controls">
          <div className="nne-consent-row">
            <div>
              <strong>
                <ShieldCheck size={16} aria-hidden="true" /> {translator.translate('consentPromptTitle')}
              </strong>
              <p className="nne-muted">
                {consentGranted
                  ? 'Consent granted: progress is saved locally on this device only (never transmitted or linked to real complaints).'
                  : 'Consent not granted: progress stays in temporary memory only and clears when you close this page.'}
              </p>
            </div>
            <div className="nne-consent-actions">
              {!consentGranted ? (
                <button type="button" className="nne-btn nne-btn--secondary" onClick={handleGrantConsent}>
                  {translator.translate('consentGrantBtn')}
                </button>
              ) : (
                <button
                  type="button"
                  className="nne-btn nne-btn--danger"
                  onClick={handleDeleteProgressAndRevoke}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {translator.translate('consentDeleteBtn')}
                </button>
              )}
            </div>
          </div>

          {storageNotice && (
            <p className="nne-muted nne-storage-status" role="status" aria-live="polite">
              {storageNotice}
            </p>
          )}

          {resumeCandidate && (
            <div className="nne-resume-bar" role="region" aria-label="Resume saved progress">
              <span>
                Saved run found for <strong>{currentScenario.levelLabel}</strong> (Step{' '}
                {(resumeCandidate.stageIndex || 0) + 1}).
              </span>
              <div className="nne-consent-actions">
                <button type="button" className="nne-btn nne-btn--primary nne-btn--sm" onClick={handleResumeSaved}>
                  Resume Saved Run
                </button>
                <button
                  type="button"
                  className="nne-btn nne-btn--secondary nne-btn--sm"
                  onClick={handleRestartScenario}
                >
                  Start Fresh
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Scenario / Level Switcher */}
        <section className="nne-card nne-level-bar" aria-label="Select fictional noise lab level">
          <h2 className="nne-section-title">Choose a Synthetic Neighbourhood Level</h2>
          <div className="nne-level-tabs">
            {scenarios.map((scen) => {
              const isSelected = scen.id === currentScenario.id;
              return (
                <button
                  key={scen.id}
                  type="button"
                  className={`nne-level-tab ${isSelected ? 'nne-level-tab--active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSwitchScenario(scen.id)}
                >
                  <span className="nne-level-kicker">{scen.levelLabel}</span>
                  <strong>{selectPlainOrStandard(scen.title, scen.plainTitle, isPlainLanguage)}</strong>
                  <span className="nne-level-meta">
                    {scen.estimatedMinutes} · Data {scen.dataVersion}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Progress Bar */}
        <div className="nne-progress-wrap" aria-label="Scenario progress">
          <div className="nne-progress-labels">
            <span>
              {currentScenario.fictionalLocation} · Step {stageNumber} of {GAME_STAGES.length}
            </span>
            <span>{progressPercent}% complete</span>
          </div>
          <div
            className="nne-progress-track"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Noise evidence lab progress"
          >
            <div className="nne-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Active Stage */}
        {stageKey === 'timeline-logging' && (
          <NoiseLogScreeningStage
            scenario={currentScenario}
            classifications={runState.logClassifications}
            checked={runState.logChecked}
            screeningResult={runState.logChecked ? logEval : null}
            hintsRevealed={runState.hintsRevealedByStage?.['timeline-logging'] || 0}
            guidedMode={guidedMode}
            isPlainLanguage={isPlainLanguage}
            onClassify={(entryId, value) =>
              setRunState((prev) => ({
                ...prev,
                logClassifications: {
                  ...prev.logClassifications,
                  [entryId]: value,
                },
              }))
            }
            onCheckScreening={() => setRunState((prev) => ({ ...prev, logChecked: true }))}
            onRevealHint={() => handleRevealHint('timeline-logging')}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'rule-lookup' && (
          <NoiseRuleLookupStage
            scenario={currentScenario}
            ruleState={runState}
            checked={runState.ruleChecked}
            ruleResult={runState.ruleChecked ? ruleEval : null}
            hintsRevealed={runState.hintsRevealedByStage?.['rule-lookup'] || 0}
            guidedMode={guidedMode}
            isPlainLanguage={isPlainLanguage}
            onSelectZone={(val) => setRunState((prev) => ({ ...prev, selectedZoneKey: val }))}
            onSelectWindow={(val) => setRunState((prev) => ({ ...prev, selectedTimeWindow: val }))}
            onSelectCurfew={(val) => setRunState((prev) => ({ ...prev, selectedCurfewApplies: val }))}
            onAnswerQuestion={(qId, optId) =>
              setRunState((prev) => ({
                ...prev,
                ruleQuestionAnswers: {
                  ...prev.ruleQuestionAnswers,
                  [qId]: optId,
                },
              }))
            }
            onCheckRules={() => setRunState((prev) => ({ ...prev, ruleChecked: true }))}
            onRevealHint={() => handleRevealHint('rule-lookup')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 0 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'branching-response' && (
          <NoiseBranchStage
            scenario={currentScenario}
            branchNode={activeBranch}
            selectedOptionId={runState.branchOptionId}
            hintsRevealed={runState.hintsRevealedByStage?.['branching-response'] || 0}
            guidedMode={guidedMode}
            isPlainLanguage={isPlainLanguage}
            onSelectOption={(optId) => setRunState((prev) => ({ ...prev, branchOptionId: optId }))}
            onRevealHint={() => handleRevealHint('branching-response')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 3 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'timeline-builder' && (
          <NoiseTimelineBuilderStage
            scenario={currentScenario}
            orderedIds={runState.timelineOrder}
            includedIds={runState.includedTimelineIds}
            selectedReasonTags={runState.selectedReasonTags}
            rationaleText={runState.rationaleText}
            hintsRevealed={runState.hintsRevealedByStage?.['timeline-builder'] || 0}
            guidedMode={guidedMode}
            isPlainLanguage={isPlainLanguage}
            liveAnnouncement={liveAnnouncement}
            onToggleInclude={handleToggleInclude}
            onMoveEvent={handleMoveTimelineEvent}
            onSetDirectPosition={handleSetDirectPosition}
            onToggleReasonTag={handleToggleReasonTag}
            onChangeRationale={(text) => setRunState((prev) => ({ ...prev, rationaleText: text }))}
            onRevealHint={() => handleRevealHint('timeline-builder')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            onSubmitTimeline={() => setRunState((prev) => ({ ...prev, stageIndex: 4 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'debrief' && (
          <NoiseDebriefPanel
            scenario={currentScenario}
            debrief={debrief}
            isPlainLanguage={isPlainLanguage}
            allScenarios={scenarios}
            onRestart={handleRestartScenario}
            onSwitchScenario={handleSwitchScenario}
            headingRef={stageHeadingRef}
          />
        )}

        <NoiseProvenancePanel scenario={currentScenario} isOffline={isOffline} />
      </div>
    </main>
  );
}
