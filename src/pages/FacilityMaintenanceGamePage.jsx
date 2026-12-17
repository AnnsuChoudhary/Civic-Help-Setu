import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  RotateCcw,
  Trash2,
  ShieldCheck,
  WifiOff,
  Wrench,
  BookOpen,
  Languages,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LoadingState, EmptyState, ErrorState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  FACILITY_MAINTENANCE_SCENARIOS,
  SCENARIO_BY_ID,
} from '../data/facilityMaintenanceScenarios/index.js';
import {
  GAME_STAGES,
  NOT_DETERMINATION_NOTICE,
  SYNTHETIC_SCENARIO_NOTICE,
  computeCompleteDebrief,
  createGameTranslator,
  evaluateEvidenceAudit,
  moveRankedItem,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateAllScenarios,
} from '../services/facilityMaintenanceGameService.js';
import {
  grantStorageConsent,
  hasStorageConsent,
  loadScenarioProgress,
  resetScenarioProgress,
  revokeConsentAndDeleteProgress,
  saveScenarioProgress,
} from '../services/facilityMaintenanceStorage.js';
import FacilityProvenancePanel from '../components/facilityMaintenance/FacilityProvenancePanel';
import FacilityEvidenceAuditStage from '../components/facilityMaintenance/FacilityEvidenceAuditStage';
import FacilityPriorityBudgetStage from '../components/facilityMaintenance/FacilityPriorityBudgetStage';
import {
  FacilityBranchDecisionStage,
  FacilityExplainStage,
} from '../components/facilityMaintenance/FacilityBranchingStage';
import FacilityDebriefPanel from '../components/facilityMaintenance/FacilityDebriefPanel';
import './FacilityMaintenanceGamePage.css';

function buildInitialRunState(scenario) {
  return {
    stageIndex: 0,
    evidenceClassifications: {},
    evidenceChecked: false,
    rankOrder: (scenario?.facilities || []).map((f) => f.id),
    fundedIds: [],
    branchOptionId: '',
    selectedPillars: [],
    rationaleText: '',
    hintsRevealedByStage: {},
    hintsUsed: 0,
  };
}

function findResumeCandidate(scenario, consentGranted) {
  if (!scenario || !consentGranted) return null;
  const saved = loadScenarioProgress(scenario.id);
  if (saved && (saved.stageIndex > 0 || Object.keys(saved.evidenceClassifications || {}).length > 0)) {
    return saved;
  }
  return null;
}

export default function FacilityMaintenanceGamePage({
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
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : FACILITY_MAINTENANCE_SCENARIOS),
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
      Object.keys(runState.evidenceClassifications || {}).length > 0 ||
      runState.fundedIds.length > 0 ||
      runState.rationaleText.length > 0;
    if (!hasActivity) return;
    saveScenarioProgress(currentScenario.id, runState);
  }, [consentGranted, currentScenario, runState]);

  // Manage keyboard focus when stage transitions
  useEffect(() => {
    if (runState.stageIndex > 0 && stageHeadingRef.current) {
      stageHeadingRef.current.focus();
    }
  }, [runState.stageIndex]);

  // Handle explicit async/unavailable/error/empty states
  if (statusOverride === 'loading') {
    return (
      <main className="section fm-page">
        <div className="container fm-container">
          <LoadingState
            title="Loading Facility Maintenance Game"
            message="Preparing synthetic ward scenarios and rule references..."
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'error' || !validationSummary.valid) {
    return (
      <main className="section fm-page">
        <div className="container fm-container">
          <ErrorState
            title="Unable to Load Practice Scenario"
            message={
              !validationSummary.valid
                ? 'Scenario data failed validation checks. Please retry or contact maintainers.'
                : 'A problem occurred while preparing the practice game.'
            }
            errorCode="FM_LOAD_ERR"
            onRetry={onRetryLoad || (() => window.location.reload())}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'unavailable' || (scenarioId && !activeScenario)) {
    return (
      <main className="section fm-page">
        <div className="container fm-container">
          <EmptyState
            title="Scenario Unavailable"
            message={
              unavailableMessage ||
              `The requested scenario "${scenarioId || 'selected'}" is unavailable or has been retired.`
            }
            actionLabel="Return to Available Scenarios"
            onAction={() => navigate('/learn/facility-maintenance-priority')}
            provenanceNote={NOT_DETERMINATION_NOTICE}
          />
        </div>
      </main>
    );
  }

  if (statusOverride === 'empty' || scenarios.length === 0 || !currentScenario) {
    return (
      <main className="section fm-page">
        <div className="container fm-container">
          <EmptyState
            title="No Maintenance Scenarios Available"
            message="There are currently no synthetic ward scenarios configured for this practice module."
            actionLabel="Back to Learning Tools"
            onAction={() => navigate('/learn')}
          />
        </div>
      </main>
    );
  }

  const stageKey = GAME_STAGES[runState.stageIndex] || 'evidence-audit';
  const stageNumber = Math.min(runState.stageIndex + 1, 5);
  const progressPercent = Math.round(((runState.stageIndex + 1) / GAME_STAGES.length) * 100);

  const evidenceEval = evaluateEvidenceAudit(currentScenario, runState.evidenceClassifications);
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
    setLiveAnnouncement(`Resumed saved progress at stage ${(resumeCandidate.stageIndex || 0) + 1}.`);
  };

  const handleRestartScenario = () => {
    if (consentGranted) {
      resetScenarioProgress(currentScenario.id);
    }
    setResumeCandidate(null);
    setRunState(buildInitialRunState(currentScenario));
    setLiveAnnouncement(`Restarted ${currentScenario.fictionalWard} from Stage 1.`);
  };

  const handleSwitchScenario = (nextId) => {
    const nextScenario = scenarios.find((s) => s.id === nextId) || null;
    setSelectedScenarioId(nextId);
    setRunState(buildInitialRunState(nextScenario));
    setResumeCandidate(findResumeCandidate(nextScenario, consentGranted));
    if (scenarioId) {
      navigate(`/learn/facility-maintenance-priority/${nextId}`);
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
      const nextOrder = moveRankedItem(prev.rankOrder, index, delta);
      const movedFac = currentScenario.facilities.find((f) => f.id === prev.rankOrder[index]);
      if (movedFac) {
        setLiveAnnouncement(`Moved ${movedFac.name} to priority position ${index + delta + 1}.`);
      }
      return { ...prev, rankOrder: nextOrder };
    });
  };

  const handleSetDirectRank = (facilityId, targetIdx) => {
    setRunState((prev) => {
      const curIdx = prev.rankOrder.indexOf(facilityId);
      if (curIdx === -1 || targetIdx < 0 || targetIdx >= prev.rankOrder.length) return prev;
      const next = [...prev.rankOrder];
      const [item] = next.splice(curIdx, 1);
      next.splice(targetIdx, 0, item);
      const fac = currentScenario.facilities.find((f) => f.id === facilityId);
      if (fac) {
        setLiveAnnouncement(`Set ${fac.name} to priority position ${targetIdx + 1}.`);
      }
      return { ...prev, rankOrder: next };
    });
  };

  const handleToggleFund = (facilityId) => {
    setRunState((prev) => {
      const exists = prev.fundedIds.includes(facilityId);
      const nextFunded = exists
        ? prev.fundedIds.filter((id) => id !== facilityId)
        : [...prev.fundedIds, facilityId];
      return { ...prev, fundedIds: nextFunded };
    });
  };

  const handleTogglePillar = (pillarId) => {
    setRunState((prev) => {
      const exists = prev.selectedPillars.includes(pillarId);
      return {
        ...prev,
        selectedPillars: exists
          ? prev.selectedPillars.filter((id) => id !== pillarId)
          : [...prev.selectedPillars, pillarId],
      };
    });
  };

  return (
    <main className="section fm-page">
      <div className="container fm-container">
        <nav aria-label="Breadcrumb" className="fm-breadcrumb">
          <Link to="/learn" className="fm-inline-link">
            <BookOpen size={15} aria-hidden="true" /> Learning Tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Public Facility Maintenance Game</span>
        </nav>

        <StandardPageHeader
          eyebrow={translator.translate('untimedBadge')}
          eyebrowIcon={<Wrench size={16} />}
          badgeText={translator.translate('syntheticBadge')}
          badgeType="accent"
          title={selectPlainOrStandard(
            t('facility_maintenance_game.title', translator.translate('pageTitle')),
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
            className="fm-btn fm-btn--secondary"
            onClick={togglePlainLanguage}
            aria-pressed={isPlainLanguage}
          >
            <Languages size={16} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: ON' : 'Plain Language: OFF'}
          </button>
          <button type="button" className="fm-btn fm-btn--secondary" onClick={handleRestartScenario}>
            <RotateCcw size={16} aria-hidden="true" />
            {translator.translate('restartBtn')}
          </button>
        </StandardPageHeader>

        {isOffline && (
          <div className="fm-offline-banner" role="status" aria-live="polite">
            <WifiOff size={18} aria-hidden="true" />
            <span>{translator.translate('offlinePlayableNote')}</span>
          </div>
        )}

        <div className="fm-disclaimer-box" role="note" aria-label="Practice and privacy guardrails">
          <p>
            <strong>Practice Notice:</strong> {NOT_DETERMINATION_NOTICE}
          </p>
          <p>
            <strong>Synthetic Data Only:</strong> {SYNTHETIC_SCENARIO_NOTICE}
          </p>
        </div>

        {/* Consent & Resume Controls */}
        <section className="fm-card fm-consent-panel" aria-label="Progress storage controls">
          <div className="fm-consent-row">
            <div>
              <strong>
                <ShieldCheck size={16} aria-hidden="true" />{' '}
                {translator.translate('consentPromptTitle')}
              </strong>
              <p className="fm-muted">
                {consentGranted
                  ? 'Consent active: your practice choices are saved locally on this device only.'
                  : 'Consent not granted: progress stays in temporary memory and clears when you leave.'}
              </p>
            </div>
            <div className="fm-consent-actions">
              {!consentGranted ? (
                <button type="button" className="fm-btn fm-btn--secondary" onClick={handleGrantConsent}>
                  {translator.translate('consentGrantBtn')}
                </button>
              ) : (
                <button
                  type="button"
                  className="fm-btn fm-btn--danger"
                  onClick={handleDeleteProgressAndRevoke}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {translator.translate('consentDeleteBtn')}
                </button>
              )}
            </div>
          </div>

          {storageNotice && (
            <p className="fm-muted fm-storage-status" role="status" aria-live="polite">
              {storageNotice}
            </p>
          )}

          {resumeCandidate && (
            <div className="fm-resume-bar" role="region" aria-label="Resume saved practice run">
              <span>
                Saved run found for <strong>{currentScenario.fictionalWard}</strong> (Stage{' '}
                {(resumeCandidate.stageIndex || 0) + 1}).
              </span>
              <div className="fm-consent-actions">
                <button type="button" className="fm-btn fm-btn--primary fm-btn--sm" onClick={handleResumeSaved}>
                  Resume Saved Run
                </button>
                <button type="button" className="fm-btn fm-btn--secondary fm-btn--sm" onClick={handleRestartScenario}>
                  Start Fresh
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Scenario / Level Switcher */}
        <section className="fm-card fm-level-bar" aria-label="Select fictional ward level">
          <h2 className="fm-section-title">Choose a Synthetic Ward Level</h2>
          <div className="fm-level-tabs">
            {scenarios.map((scen) => {
              const isSelected = scen.id === currentScenario.id;
              return (
                <button
                  key={scen.id}
                  type="button"
                  className={`fm-level-tab ${isSelected ? 'fm-level-tab--active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSwitchScenario(scen.id)}
                >
                  <span className="fm-level-kicker">{scen.levelLabel}</span>
                  <strong>{selectPlainOrStandard(scen.title, scen.plainTitle, isPlainLanguage)}</strong>
                  <span className="fm-level-meta">
                    Budget: ₹{scen.budgetLakhs}L · {scen.facilities.length} facilities · {scen.estimatedMinutes}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Progress Bar */}
        <div className="fm-progress-wrap" aria-label="Scenario progress">
          <div className="fm-progress-labels">
            <span>
              {currentScenario.fictionalWard} · Step {stageNumber} of {GAME_STAGES.length}
            </span>
            <span>{progressPercent}% complete</span>
          </div>
          <div
            className="fm-progress-track"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Practice scenario progress"
          >
            <div className="fm-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Active Stage */}
        {stageKey === 'evidence-audit' && (
          <FacilityEvidenceAuditStage
            scenario={currentScenario}
            classifications={runState.evidenceClassifications}
            checked={runState.evidenceChecked}
            auditResult={runState.evidenceChecked ? evidenceEval : null}
            hintsRevealed={runState.hintsRevealedByStage?.['evidence-audit'] || 0}
            isPlainLanguage={isPlainLanguage}
            onClassify={(evidenceId, value) =>
              setRunState((prev) => ({
                ...prev,
                evidenceClassifications: {
                  ...prev.evidenceClassifications,
                  [evidenceId]: value,
                },
              }))
            }
            onCheckAudit={() => setRunState((prev) => ({ ...prev, evidenceChecked: true }))}
            onRevealHint={() => handleRevealHint('evidence-audit')}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'priority-budget' && (
          <FacilityPriorityBudgetStage
            scenario={currentScenario}
            rankOrder={runState.rankOrder}
            fundedIds={runState.fundedIds}
            hintsRevealed={runState.hintsRevealedByStage?.['priority-budget'] || 0}
            isPlainLanguage={isPlainLanguage}
            liveAnnouncement={liveAnnouncement}
            onMoveRank={handleMoveRank}
            onSetDirectRank={handleSetDirectRank}
            onToggleFund={handleToggleFund}
            onRevealHint={() => handleRevealHint('priority-budget')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 0 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'branch-decision' && (
          <FacilityBranchDecisionStage
            scenario={currentScenario}
            branchNode={activeBranch}
            selectedOptionId={runState.branchOptionId}
            hintsRevealed={runState.hintsRevealedByStage?.['branch-decision'] || 0}
            isPlainLanguage={isPlainLanguage}
            onSelectOption={(optId) => setRunState((prev) => ({ ...prev, branchOptionId: optId }))}
            onRevealHint={() => handleRevealHint('branch-decision')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 1 }))}
            onProceed={() => setRunState((prev) => ({ ...prev, stageIndex: 3 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'explain-prioritisation' && (
          <FacilityExplainStage
            scenario={currentScenario}
            selectedPillars={runState.selectedPillars}
            rationaleText={runState.rationaleText}
            hintsRevealed={runState.hintsRevealedByStage?.['explain-prioritisation'] || 0}
            isPlainLanguage={isPlainLanguage}
            onTogglePillar={handleTogglePillar}
            onChangeRationale={(text) => setRunState((prev) => ({ ...prev, rationaleText: text }))}
            onRevealHint={() => handleRevealHint('explain-prioritisation')}
            onBack={() => setRunState((prev) => ({ ...prev, stageIndex: 2 }))}
            onSubmit={() => setRunState((prev) => ({ ...prev, stageIndex: 4 }))}
            headingRef={stageHeadingRef}
          />
        )}

        {stageKey === 'debrief' && (
          <FacilityDebriefPanel
            scenario={currentScenario}
            debrief={debrief}
            onRestart={handleRestartScenario}
            onSwitchScenario={handleSwitchScenario}
            allScenarios={scenarios}
            headingRef={stageHeadingRef}
          />
        )}

        <FacilityProvenancePanel scenario={currentScenario} isOffline={isOffline} />
      </div>
    </main>
  );
}
