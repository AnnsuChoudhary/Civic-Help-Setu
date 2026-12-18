import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Languages,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Vote,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LoadingState, EmptyState, ErrorState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  COMMUNITY_BUDGET_SCENARIOS,
  SCENARIO_BY_ID,
} from '../data/communityBudgetScenarios/index.js';
import {
  GAME_STAGES,
  MAX_BALLOT_SELECTIONS,
  NOT_DETERMINATION_NOTICE,
  SYNTHETIC_SCENARIO_NOTICE,
  computeCompleteDebrief,
  createGameTranslator,
  evaluateScrutinyRound,
  moveProposalRank,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateAllScenarios,
} from '../services/communityBudgetGameService.js';
import {
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from '../services/communityBudgetStorage.js';
import BudgetProvenancePanel from '../components/communityBudget/BudgetProvenancePanel';
import BudgetScrutinyStage from '../components/communityBudget/BudgetScrutinyStage';
import BudgetAllocationStage from '../components/communityBudget/BudgetAllocationStage';
import BudgetBranchStage from '../components/communityBudget/BudgetBranchStage';
import AnonymousBallotStage from '../components/communityBudget/AnonymousBallotStage';
import BudgetDebriefPanel from '../components/communityBudget/BudgetDebriefPanel';
import './CommunityBudgetGamePage.css';

function buildInitialRunState(scenario) {
  return {
    stageIndex: 0,
    scrutinyClassifications: {},
    scrutinyChecked: false,
    rankOrder: (scenario?.proposals || []).map((p) => p.id),
    fundedIds: [],
    branchOptionId: '',
    ballotChoices: [],
    ballotCast: false,
    selectedReasonTags: [],
    rationaleText: '',
    hintsRevealedByStage: {},
    hintsUsed: 0,
  };
}

function findResumeCandidate(scenario, consentGranted) {
  if (!scenario || !consentGranted) return null;
  const saved = loadScenarioProgress(scenario.id);
  if (
    saved &&
    (saved.stageIndex > 0 ||
      Object.keys(saved.scrutinyClassifications || {}).length > 0 ||
      (saved.fundedIds || []).length > 0)
  ) {
    return saved;
  }
  return null;
}

export default function CommunityBudgetGamePage({
  scenariosOverride = null,
  statusOverride = null,
  unavailableMessage = '',
  onRetryLoad = null,
}) {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const { language, t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();
  const isOffline = !isOnline;

  const scenarios = useMemo(
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : COMMUNITY_BUDGET_SCENARIOS),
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

  // Auto-save progress only when explicit consent has been granted
  useEffect(() => {
    if (!consentGranted || !currentScenario) return;
    const hasActivity =
      runState.stageIndex > 0 ||
      Object.keys(runState.scrutinyClassifications || {}).length > 0 ||
      runState.fundedIds.length > 0 ||
      runState.ballotChoices.length > 0 ||
      runState.rationaleText.length > 0;
    if (!hasActivity) return;
    saveScenarioProgress(currentScenario.id, runState);
  }, [consentGranted, currentScenario, runState]);

  // Move focus to active round heading on stage transitions
  useEffect(() => {
    if (runState.stageIndex > 0 && stageHeadingRef.current) {
      stageHeadingRef.current.focus();
    }
  }, [runState.stageIndex]);

  if (statusOverride === 'loading') {
    return (
      <main className="section cb-page">
        <div className="container cb-container">
          <LoadingState
            title="Loading Community Budget Assembly Game"
            message="Preparing synthetic ward proposals, equity metrics, and rule references..."
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'error' || !validationSummary.valid) {
    return (
      <main className="section cb-page">
        <div className="container cb-container">
          <ErrorState
            title="Unable to Load Budget Assembly Scenario"
            message={
              !validationSummary.valid
                ? 'Scenario data failed validation checks. Please retry or contact maintainers.'
                : 'A problem occurred while preparing the participatory budget practice game.'
            }
            errorCode="CB_LOAD_ERR"
            onRetry={onRetryLoad || (() => window.location.reload())}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'unavailable' || (scenarioId && !activeScenario)) {
    return (
      <main className="section cb-page">
        <div className="container cb-container">
          <EmptyState
            title="Budget Assembly Scenario Unavailable"
            message={
              unavailableMessage ||
              `The requested scenario "${scenarioId || 'selected'}" is unavailable or has been retired.`
            }
            actionLabel="Return to Available Assemblies"
            onAction={() => navigate('/learn/community-budget-assembly')}
            provenanceNote={NOT_DETERMINATION_NOTICE}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'empty' || scenarios.length === 0 || !currentScenario) {
    return (
      <main className="section cb-page">
        <div className="container cb-container">
          <EmptyState
            title="No Budget Assembly Scenarios Available"
            message="There are currently no synthetic ward budget scenarios configured for this practice module."
            actionLabel="Back to Learning Tools"
            onAction={() => navigate('/learn')}
          />
        </div>
      </main>
    );
  }

  const stageKey = GAME_STAGES[runState.stageIndex] || 'proposal-scrutiny';
  const stageNumber = Math.min(runState.stageIndex + 1, GAME_STAGES.length);
  const progressPercent = Math.round(((runState.stageIndex + 1) / GAME_STAGES.length) * 100);

  const scrutinyEval = evaluateScrutinyRound(currentScenario, runState.scrutinyClassifications);
  const activeBranch = resolveActiveBranch(currentScenario, runState.fundedIds);
  const debrief = stageKey === 'debrief' ? computeCompleteDebrief(currentScenario, runState) : null;

  const handleGrantConsent = () => {
    const ok = grantStorageConsent();
    if (ok) {
      setConsentGranted(true);
      setStorageNotice('Local progress saving enabled for this device.');
    }
  };

  const handleDeleteProgressAndRevoke = () => {
    revokeConsentAndDeleteProgress();
    setConsentGranted(false);
    setResumeCandidate(null);
    setStorageNotice('Saved progress deleted and local storage consent revoked.');
  };

  const handleResumeSaved = () => {
    if (!resumeCandidate) return;
    setRunState({
      ...buildInitialRunState(currentScenario),
      ...resumeCandidate,
    });
    setResumeCandidate(null);
    setLiveAnnouncement(`Resumed saved assembly progress at round ${(resumeCandidate.stageIndex || 0) + 1}.`);
  };

  const handleRestartScenario = () => {
    if (consentGranted) {
      resetScenarioProgress(currentScenario.id);
    }
    setResumeCandidate(null);
    setRunState(buildInitialRunState(currentScenario));
    setLiveAnnouncement(`Restarted ${currentScenario.fictionalWard} from Round 1.`);
  };

  const handleSwitchScenario = (nextId) => {
    const nextScenario = scenarios.find((s) => s.id === nextId) || null;
    setSelectedScenarioId(nextId);
    setRunState(buildInitialRunState(nextScenario));
    setResumeCandidate(findResumeCandidate(nextScenario, consentGranted));
    if (scenarioId) {
      navigate(`/learn/community-budget-assembly/${nextId}`);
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

  const handleMoveRank = (index, delta) => {
    setRunState((prev) => {
      const nextOrder = moveProposalRank(prev.rankOrder, index, delta);
      const movedProp = currentScenario.proposals.find((p) => p.id === prev.rankOrder[index]);
      if (movedProp) {
        setLiveAnnouncement(`Moved ${movedProp.title} to priority position ${index + delta + 1}.`);
      }
      return { ...prev, rankOrder: nextOrder };
    });
  };

  const handleSetDirectRank = (proposalId, targetIdx) => {
    setRunState((prev) => {
      const curIdx = prev.rankOrder.indexOf(proposalId);
      if (curIdx === -1 || targetIdx < 0 || targetIdx >= prev.rankOrder.length) return prev;
      const next = [...prev.rankOrder];
      const [item] = next.splice(curIdx, 1);
      next.splice(targetIdx, 0, item);
      const prop = currentScenario.proposals.find((p) => p.id === proposalId);
      if (prop) {
        setLiveAnnouncement(`Set ${prop.title} to priority position ${targetIdx + 1}.`);
      }
      return { ...prev, rankOrder: next };
    });
  };

  const handleToggleFund = (proposalId) => {
    setRunState((prev) => {
      const exists = prev.fundedIds.includes(proposalId);
      const nextFunded = exists
        ? prev.fundedIds.filter((id) => id !== proposalId)
        : [...prev.fundedIds, proposalId];
      return { ...prev, fundedIds: nextFunded };
    });
  };

  const handleToggleBallotChoice = (proposalId) => {
    setRunState((prev) => {
      const exists = prev.ballotChoices.includes(proposalId);
      if (!exists && prev.ballotChoices.length >= MAX_BALLOT_SELECTIONS) {
        return prev;
      }
      const nextBallot = exists
        ? prev.ballotChoices.filter((id) => id !== proposalId)
        : [...prev.ballotChoices, proposalId];
      return { ...prev, ballotChoices: nextBallot, ballotCast: false };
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
    <main className="section cb-page">
      <div className="container cb-container">
        <nav aria-label="Breadcrumb" className="cb-breadcrumb">
          <Link to="/learn" className="cb-inline-link">
            <BookOpen size={15} aria-hidden="true" /> Learning Tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Community Budget Assembly Game</span>
        </nav>

        <StandardPageHeader
          eyebrow={translator.translate('untimedBadge')}
          eyebrowIcon={<Vote size={16} />}
          badgeText={translator.translate('syntheticBadge')}
          badgeType="accent"
          title={selectPlainOrStandard(
            t('communityBudgetGame.title', translator.translate('pageTitle')),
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
            className="cb-btn cb-btn--secondary"
            onClick={togglePlainLanguage}
            aria-pressed={isPlainLanguage}
          >
            <Languages size={16} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
          </button>
          <button type="button" className="cb-btn cb-btn--secondary" onClick={handleRestartScenario}>
            <RotateCcw size={16} aria-hidden="true" />
            {translator.translate('restartBtn')}
          </button>
        </StandardPageHeader>

        {isOffline && (
          <div className="cb-offline-banner" role="status" aria-live="polite">
            <WifiOff size={18} aria-hidden="true" />
            <span>{translator.translate('offlinePlayableNote')}</span>
          </div>
        )}

        <div className="cb-disclaimer-box" role="note" aria-label="Practice and privacy guardrails">
          <p>
            <strong>Practice Notice:</strong> {NOT_DETERMINATION_NOTICE}
          </p>
          <p>
            <strong>Synthetic Data Only:</strong> {SYNTHETIC_SCENARIO_NOTICE}
          </p>
        </div>

        {/* Consent & Resume Controls */}
        <section className="cb-card cb-consent-panel" aria-label="Progress storage controls">
          <div className="cb-consent-row">
            <div>
              <strong>
                <ShieldCheck size={16} aria-hidden="true" /> {translator.translate('consentPromptTitle')}
              </strong>
              <p className="cb-muted">
                {consentGranted
                  ? 'Consent active: your practice choices are saved locally on this device only (never linked to an account or real ballot).'
                  : 'Consent not granted: progress stays in temporary memory and clears when you leave.'}
              </p>
            </div>
            <div className="cb-consent-actions">
              {!consentGranted ? (
                <button type="button" className="cb-btn cb-btn--secondary" onClick={handleGrantConsent}>
                  {translator.translate('consentGrantBtn')}
                </button>
              ) : (
                <button
                  type="button"
                  className="cb-btn cb-btn--danger"
                  onClick={handleDeleteProgressAndRevoke}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {translator.translate('consentDeleteBtn')}
                </button>
              )}
            </div>
          </div>

          {storageNotice && (
            <p className="cb-muted cb-storage-status" role="status" aria-live="polite">
              {storageNotice}
            </p>
          )}

          {resumeCandidate && (
            <div className="cb-resume-bar" role="region" aria-label="Resume saved assembly run">
              <span>
                Saved run found for <strong>{currentScenario.fictionalWard}</strong> (Round{' '}
                {(resumeCandidate.stageIndex || 0) + 1}).
              </span>
              <div className="cb-consent-actions">
                <button type="button" className="cb-btn cb-btn--primary cb-btn--sm" onClick={handleResumeSaved}>
                  Resume Saved Run
                </button>
                <button
                  type="button"
                  className="cb-btn cb-btn--secondary cb-btn--sm"
                  onClick={handleRestartScenario}
                >
                  Start Fresh
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Scenario / Level Switcher */}
        <section className="cb-card cb-level-bar" aria-label="Select fictional ward level">
          <h2 className="cb-section-title">Choose a Synthetic Ward Assembly Level</h2>
          <div className="cb-level-tabs">
            {scenarios.map((scen) => {
              const isSelected = scen.id === currentScenario.id;
              return (
                <button
                  key={scen.id}
                  type="button"
                  className={`cb-level-tab ${isSelected ? 'cb-level-tab--active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSwitchScenario(scen.id)}
                >
                  <span className="cb-level-kicker">{scen.levelLabel}</span>
                  <strong>{selectPlainOrStandard(scen.title, scen.plainTitle, isPlainLanguage)}</strong>
                  <span className="cb-level-meta">
                    Budget: ₹{scen.budgetLakhs}L · {scen.proposals.length} proposals · {scen.estimatedMinutes}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Progress Bar */}
        <div className="cb-progress-wrap" aria-label="Assembly progress">
          <div className="cb-progress-labels">
            <span>
              {currentScenario.fictionalWard} · Step {stageNumber} of {GAME_STAGES.length}
            </span>
            <span>{progressPercent}% complete</span>
          </div>
          <div
            className="cb-progress-track"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Practice assembly progress"
          >
            <div className="cb-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Active Stage */}
        {stageKey === 'proposal-scrutiny' && (
          <BudgetScrutinyStage
            scenario={currentScenario}
            classifications={runState.scrutinyClassifications}
            checked={runState.scrutinyChecked}
            scrutinyResult={runState.scrutinyChecked ? scrutinyEval : null}
            hintsRevealed={runState.hintsRevealedByStage?.['proposal-scrutiny'] || 0}
            isPlainLanguage={isPlainLanguage}
            onClassify={(itemId, value) =>
              setRunState((prev) => ({
                ...prev,
                scrutinyClassifications: {
                  ...prev.scrutinyClassifications,
                  [itemId]: value,
                },
              }))
            }
            onCheckScrutiny={() => setRunState((prev) => ({ ...prev, scrutinyChecked: true }))}
            onRevealHint={() => handleRevealHint('proposal-scrutiny')}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'budget-allocation' && (
          <BudgetAllocationStage
            scenario={currentScenario}
            rankOrder={runState.rankOrder}
            fundedIds={runState.fundedIds}
            hintsRevealed={runState.hintsRevealedByStage?.['budget-allocation'] || 0}
            isPlainLanguage={isPlainLanguage}
            liveAnnouncement={liveAnnouncement}
            onMoveRank={handleMoveRank}
            onSetDirectRank={handleSetDirectRank}
            onToggleFund={handleToggleFund}
            onRevealHint={() => handleRevealHint('budget-allocation')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 0 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'branch-deliberation' && (
          <BudgetBranchStage
            scenario={currentScenario}
            branchNode={activeBranch}
            selectedOptionId={runState.branchOptionId}
            hintsRevealed={runState.hintsRevealedByStage?.['branch-deliberation'] || 0}
            isPlainLanguage={isPlainLanguage}
            onSelectOption={(optId) => setRunState((prev) => ({ ...prev, branchOptionId: optId }))}
            onRevealHint={() => handleRevealHint('branch-deliberation')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 3 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'anonymous-ballot' && (
          <AnonymousBallotStage
            scenario={currentScenario}
            runState={runState}
            hintsRevealed={runState.hintsRevealedByStage?.['anonymous-ballot'] || 0}
            isPlainLanguage={isPlainLanguage}
            onToggleBallotChoice={handleToggleBallotChoice}
            onCastBallot={() => {
              setRunState((prev) => ({ ...prev, ballotCast: true }));
              setLiveAnnouncement('Anonymous practice ballot slip generated with zero personal identifiers.');
            }}
            onToggleReasonTag={handleToggleReasonTag}
            onChangeRationale={(text) => setRunState((prev) => ({ ...prev, rationaleText: text }))}
            onRevealHint={() => handleRevealHint('anonymous-ballot')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            onSubmit={() => setRunState((prev) => ({ ...prev, ballotCast: true, stageIndex: 4 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'debrief' && (
          <BudgetDebriefPanel
            scenario={currentScenario}
            debrief={debrief}
            onRestart={handleRestartScenario}
            onSwitchScenario={handleSwitchScenario}
            allScenarios={scenarios}
            headingRef={stageHeadingRef}
          />
        )}

        <BudgetProvenancePanel scenario={currentScenario} isOffline={isOffline} />
      </div>
    </main>
  );
}
