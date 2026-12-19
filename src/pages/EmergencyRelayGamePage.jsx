import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Radio,
  RotateCcw,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  LEVEL_DEFINITIONS,
  findEmergencyRelayScenario,
  loadEmergencyRelayScenarios,
} from '../data/emergencyRelayScenarios/index.js';
import {
  GAME_DISCLAIMER,
  REQUIRED_RELAY_CHANNELS,
  SIMULATION_ONLY_BANNER,
  STAGE_LABELS,
  STAGE_ORDER,
  computeRelayDebrief,
  detectSensitiveInput,
  evaluateChannelPlan,
  evaluateSafetyChecklist,
  evaluateTriageStage,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateScenario,
} from '../services/emergencyRelayGameService.js';
import {
  clearRelayProgress,
  loadRelayProgress,
  saveRelayProgress,
} from '../services/emergencyRelayStorage.js';
import RelayProvenancePanel from '../components/emergencyRelay/RelayProvenancePanel.jsx';
import RelayTriageStage from '../components/emergencyRelay/RelayTriageStage.jsx';
import RelayChannelPlannerStage from '../components/emergencyRelay/RelayChannelPlannerStage.jsx';
import RelayBranchingStage from '../components/emergencyRelay/RelayBranchingStage.jsx';
import RelayDebriefPanel from '../components/emergencyRelay/RelayDebriefPanel.jsx';
import './EmergencyRelayGamePage.css';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function createInitialChannelPlan(scenario) {
  const channels = scenario?.channelPlanConfig?.channels || {};
  const languageChoices = {};
  const accessibilityChoices = {};

  REQUIRED_RELAY_CHANNELS.forEach((chId) => {
    const cfg = channels[chId];
    if (cfg) {
      languageChoices[chId] = cfg.recommendedLanguages?.[0]?.id || '';
      accessibilityChoices[chId] = cfg.accessibilityOptions?.[0]?.id || '';
    }
  });

  return {
    selectedChannels: ['sms'],
    languageChoices,
    accessibilityChoices,
    timingId: scenario?.channelPlanConfig?.timingWindows?.[0]?.id || '',
  };
}

function createInitialSession(scenario) {
  return {
    stage: 'triage',
    triageAnswers: {},
    channelPlan: createInitialChannelPlan(scenario),
    branchChoiceId: '',
    safetyChecks: {},
    reflectionNote: '',
    hintsViewed: 0,
  };
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function EmergencyRelayGameIndex({
  scenarios = loadEmergencyRelayScenarios(),
  storage = defaultStorage(),
  isLoading = false,
  error = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();
  const [levelFilter, setLevelFilter] = useState('all');
  const [savedState, setSavedState] = useState(() => loadRelayProgress(storage));

  const filtered = useMemo(() => {
    if (levelFilter === 'all') return scenarios;
    return scenarios.filter((s) => String(s.level) === String(levelFilter));
  }, [scenarios, levelFilter]);

  const handleClearSaved = () => {
    clearRelayProgress(storage);
    setSavedState({ ok: true, data: null });
  };

  return (
    <div className="section erg-page">
      <div className="container erg-container">
        <p className="erg-breadcrumb">
          <Link to="/learn">All learning tools</Link>
        </p>

        <header className="erg-header">
          <div className="erg-title-row">
            <h1 className="erg-title">
              <Radio size={26} aria-hidden="true" />
              {t(
                'emergencyRelayGame.title',
                'Civic Emergency Communication Relay Game'
              )}
            </h1>
            <button
              type="button"
              className="btn btn-secondary erg-btn"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Plain language: ON' : 'Plain language: OFF'}
            </button>
          </div>
          <p className="erg-subtitle">
            {t(
              'emergencyRelayGame.subtitle',
              'Practise delivering multilingual, accessible emergency alerts across SMS, audio, signage, and community networks without issuing any real alerts.'
            )}
          </p>
        </header>

        {!isOnline && (
          <div className="erg-banner erg-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>
                {t('emergencyRelayGame.offlineTitle', 'Offline mode active:')}
              </strong>{' '}
              {t(
                'emergencyRelayGame.offlineBody',
                'All synthetic emergency scenarios and deterministic relay scoring work completely offline.'
              )}
            </div>
          </div>
        )}

        <div className="erg-banner erg-banner--info" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>{t('emergencyRelayGame.syntheticLabel', 'Synthetic practice only:')}</strong>{' '}
            {SIMULATION_ONLY_BANNER} {GAME_DISCLAIMER}
          </div>
        </div>

        {!savedState.ok && (
          <div className="erg-banner erg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <p style={{ margin: '0 0 0.5rem' }}>{savedState.error}</p>
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={handleClearSaved}
              >
                <Trash2 size={15} aria-hidden="true" />
                Reset corrupted saved progress
              </button>
            </div>
          </div>
        )}

        {savedState.ok && savedState.data?.scenarioSlug && (
          <div
            className="erg-banner erg-banner--ok"
            role="region"
            aria-label="Resume saved simulation"
          >
            <CheckCircle2 size={18} aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <strong>Saved practice session available:</strong> You previously consented to
              save progress for <code>{savedState.data.scenarioSlug}</code> (stage:{' '}
              {savedState.data.stage}).
              <div className="erg-actions">
                <Link
                  className="btn btn-primary erg-btn"
                  to={`/learn/emergency-communication-relay/${savedState.data.scenarioSlug}`}
                >
                  Resume saved simulation
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary erg-btn"
                  onClick={handleClearSaved}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete saved progress
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="erg-banner erg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load scenarios:</strong> {error}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="erg-card" aria-busy="true" role="status">
            Loading emergency relay scenarios...
          </div>
        ) : (
          <>
            <div className="erg-card">
              <div className="erg-field" style={{ maxWidth: 360, marginBottom: 0 }}>
                <label htmlFor="erg-level-filter">
                  {t('emergencyRelayGame.filterLevel', 'Filter scenarios by level')}
                </label>
                <select
                  id="erg-level-filter"
                  className="erg-select"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="all">All levels ({scenarios.length})</option>
                  {LEVEL_DEFINITIONS.map((lvl) => (
                    <option key={lvl.level} value={String(lvl.level)}>
                      {selectPlainOrStandard(lvl.label, lvl.plainLabel, isPlainLanguage)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="erg-card" role="status">
                <p style={{ margin: '0 0 0.75rem' }}>
                  No emergency relay scenarios match this level filter.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary erg-btn"
                  onClick={() => setLevelFilter('all')}
                >
                  Show all scenarios
                </button>
              </div>
            ) : (
              <ul className="erg-scenario-list">
                {filtered.map((sc) => (
                  <li key={sc.id} className="erg-scenario-card">
                    <div>
                      <div className="erg-meta-row" style={{ marginBottom: '0.45rem' }}>
                        <span className="erg-badge erg-badge--info">{sc.levelLabel}</span>
                        <span className="erg-badge">Synthetic Drill</span>
                      </div>
                      <h2 style={{ fontSize: '1.12rem', margin: '0 0 0.35rem' }}>
                        {selectPlainOrStandard(sc.title, sc.plainTitle, isPlainLanguage)}
                      </h2>
                      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)' }}>
                        {selectPlainOrStandard(sc.summary, sc.plainSummary, isPlainLanguage)}
                      </p>
                      <div className="erg-meta-row">
                        <span>Community: {sc.fictionalCommunity}</span>
                        <span>Version: <code>{sc.sourceVersion}</code></span>
                      </div>
                    </div>
                    <Link
                      className="btn btn-primary erg-btn"
                      to={`/learn/emergency-communication-relay/${sc.slug}`}
                    >
                      Start untimed simulation
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function EmergencyRelayScenarioRunner({
  scenario,
  storage = defaultStorage(),
  referenceDate = todayIsoDate(),
  onBackToIndex,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();
  const headingRef = useRef(null);

  const validation = useMemo(() => validateScenario(scenario), [scenario]);
  const initialSaved = useMemo(() => loadRelayProgress(storage), [storage]);

  const matchingSaved =
    initialSaved.ok && initialSaved.data?.scenarioSlug === scenario?.slug
      ? initialSaved.data
      : null;

  const [consentGranted, setConsentGranted] = useState(
    Boolean(matchingSaved?.consentGranted)
  );
  const [session, setSession] = useState(() =>
    matchingSaved
      ? {
          stage: matchingSaved.stage,
          triageAnswers: matchingSaved.triageAnswers || {},
          channelPlan:
            matchingSaved.channelPlan || createInitialChannelPlan(scenario),
          branchChoiceId: matchingSaved.branchChoiceId || '',
          safetyChecks: matchingSaved.safetyChecks || {},
          reflectionNote: matchingSaved.reflectionNote || '',
          hintsViewed: matchingSaved.hintsViewed || 0,
        }
      : createInitialSession(scenario)
  );
  const [showTriageFeedback, setShowTriageFeedback] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [liveStatus, setLiveStatus] = useState('');
  const [storageError, setStorageError] = useState(
    initialSaved.ok ? '' : initialSaved.error
  );

  // Persist ONLY when player explicitly grants consent.
  useEffect(() => {
    if (!scenario || !consentGranted) return;
    saveRelayProgress(
      {
        consentGranted: true,
        scenarioSlug: scenario.slug,
        ...session,
      },
      storage
    );
  }, [consentGranted, scenario, session, storage]);

  if (!scenario || !validation.valid) {
    return (
      <div className="section erg-page">
        <div className="container erg-container">
          <div className="erg-card" role="alert">
            <h1>Emergency Relay Scenario Unavailable</h1>
            <p>
              This synthetic scenario is unavailable or failed integrity validation.
            </p>
            <Link className="btn btn-primary erg-btn" to="/learn/emergency-communication-relay">
              Back to all emergency relay scenarios
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const triageEval = evaluateTriageStage(
    scenario,
    session.triageAnswers,
    referenceDate
  );
  const channelEval = evaluateChannelPlan(scenario, session.channelPlan);
  const branchResolution = resolveActiveBranch(scenario, session, referenceDate);
  const safetyEval = evaluateSafetyChecklist(scenario, session.safetyChecks);
  const sensitiveCheck = detectSensitiveInput(session.reflectionNote);
  const debrief =
    session.stage === 'debrief'
      ? computeRelayDebrief(scenario, session, referenceDate)
      : null;

  const currentHints = scenario.hints?.[session.stage] || [];
  const activeHint = currentHints[hintIndex % Math.max(1, currentHints.length)] || null;
  const stageIdx = STAGE_ORDER.indexOf(session.stage);

  const focusStageHeading = (nextStage) => {
    const idMap = {
      triage: 'erg-triage-heading',
      channels: 'erg-channels-heading',
      branching: 'erg-branching-heading',
      debrief: 'erg-debrief-heading',
    };
    setTimeout(() => {
      document.getElementById(idMap[nextStage])?.focus();
    }, 0);
  };

  const goToStage = (nextStage) => {
    setSession((prev) => ({ ...prev, stage: nextStage }));
    setShowHintPanel(false);
    setHintIndex(0);
    setLiveStatus(
      `Moved to ${STAGE_LABELS[nextStage]?.standard || nextStage}.`
    );
    focusStageHeading(nextStage);
  };

  const handleConsentChange = (checked) => {
    setConsentGranted(checked);
    if (!checked) {
      clearRelayProgress(storage);
      setLiveStatus('Saved progress deleted and device storage consent withdrawn.');
    } else {
      saveRelayProgress(
        {
          consentGranted: true,
          scenarioSlug: scenario.slug,
          ...session,
        },
        storage
      );
      setLiveStatus('Consent granted. Synthetic simulation progress will be saved locally.');
    }
  };

  const handleRestart = () => {
    setSession(createInitialSession(scenario));
    setShowTriageFeedback(false);
    setShowHintPanel(false);
    setHintIndex(0);
    setLiveStatus('Scenario restarted from Stage 1.');
    focusStageHeading('triage');
  };

  const handleDeleteProgress = () => {
    clearRelayProgress(storage);
    setConsentGranted(false);
    setStorageError('');
    setSession(createInitialSession(scenario));
    setShowTriageFeedback(false);
    setLiveStatus('Saved simulation data deleted and scenario reset.');
  };

  const handleToggleHint = () => {
    if (!showHintPanel) {
      setSession((prev) => ({ ...prev, hintsViewed: prev.hintsViewed + 1 }));
    }
    setShowHintPanel((prev) => !prev);
  };

  const handleToggleChannel = (channelId) => {
    setSession((prev) => {
      const current = prev.channelPlan.selectedChannels || [];
      const next = current.includes(channelId)
        ? current.filter((c) => c !== channelId)
        : [...current, channelId];
      return {
        ...prev,
        channelPlan: {
          ...prev.channelPlan,
          selectedChannels: next,
        },
      };
    });
  };

  const canAdvanceFromTriage = triageEval.allAnswered;
  const canAdvanceFromChannels =
    (session.channelPlan.selectedChannels || []).length > 0 &&
    Boolean(session.channelPlan.timingId);
  const canAdvanceFromBranching =
    Boolean(session.branchChoiceId) &&
    safetyEval.allRequiredChecked &&
    !sensitiveCheck.hasSensitive;

  return (
    <div className="section erg-page">
      <div className="container erg-container">
        <p className="erg-breadcrumb">
          <Link to="/learn/emergency-communication-relay">
            All emergency relay scenarios
          </Link>
        </p>

        <header className="erg-header">
          <div className="erg-title-row">
            <h1 className="erg-title" ref={headingRef}>
              <Radio size={24} aria-hidden="true" />
              {selectPlainOrStandard(scenario.title, scenario.plainTitle, isPlainLanguage)}
            </h1>
            <div className="erg-actions" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                {isPlainLanguage ? 'Plain language: ON' : 'Plain language: OFF'}
              </button>
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={handleRestart}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Restart scenario
              </button>
            </div>
          </div>
          <p className="erg-subtitle">
            {selectPlainOrStandard(scenario.summary, scenario.plainSummary, isPlainLanguage)}
          </p>
          <div className="erg-meta-row" style={{ marginTop: '0.6rem' }}>
            <span className="erg-badge erg-badge--info">{scenario.levelLabel}</span>
            <span className="erg-badge">Synthetic Drill</span>
            <span>{scenario.fictionalCommunity}</span>
          </div>
        </header>

        <div className="erg-sr-only" aria-live="polite">
          {liveStatus}
        </div>

        {!isOnline && (
          <div className="erg-banner erg-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline mode active:</strong> This simulation runs 100% locally without network calls.
            </div>
          </div>
        )}

        <div className="erg-banner erg-banner--info" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Simulation Notice:</strong> {scenario.simulationNotice} {GAME_DISCLAIMER}
          </div>
        </div>

        {storageError && (
          <div className="erg-banner erg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <span>{storageError}</span>
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={handleDeleteProgress}
              >
                Reset saved data
              </button>
            </div>
          </div>
        )}

        <div className="erg-card" role="region" aria-label="Progress storage consent">
          <label className="erg-checkbox-label" htmlFor="erg-consent-toggle">
            <input
              id="erg-consent-toggle"
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentChange(e.target.checked)}
            />
            <span>
              Allow saving my synthetic practice progress on this device (consent required; off by default)
            </span>
          </label>
          <div className="erg-actions" style={{ marginTop: '0.35rem' }}>
            <button
              type="button"
              className="btn btn-secondary erg-btn"
              onClick={handleDeleteProgress}
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete saved progress &amp; reset
            </button>
          </div>
        </div>

        <ol className="erg-stepper" aria-label="Simulation stages">
          {STAGE_ORDER.map((stageKey, idx) => {
            const stateClass =
              idx === stageIdx
                ? 'erg-step--active'
                : idx < stageIdx
                ? 'erg-step--done'
                : '';
            const label = isPlainLanguage
              ? STAGE_LABELS[stageKey].plain
              : STAGE_LABELS[stageKey].standard;
            return (
              <li
                key={stageKey}
                className={`erg-step ${stateClass}`}
                aria-current={idx === stageIdx ? 'step' : undefined}
              >
                {label}
              </li>
            );
          })}
        </ol>

        <div className="erg-actions" style={{ marginBottom: '0.85rem' }}>
          <button
            type="button"
            className="btn btn-secondary erg-btn"
            onClick={handleToggleHint}
            aria-expanded={showHintPanel}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {showHintPanel ? 'Hide hint' : 'Show untimed hint'}
          </button>
          {showHintPanel && currentHints.length > 1 && (
            <button
              type="button"
              className="btn btn-secondary erg-btn"
              onClick={() => setHintIndex((i) => i + 1)}
            >
              Next hint
            </button>
          )}
        </div>

        {showHintPanel && activeHint && (
          <div className="erg-banner erg-banner--info" role="note" aria-label="Stage hint">
            <HelpCircle size={18} aria-hidden="true" />
            <div>
              <strong>Hint: {activeHint.title}</strong>
              <p style={{ margin: '0.25rem 0 0' }}>
                {selectPlainOrStandard(activeHint.body, activeHint.plainBody, isPlainLanguage)}
              </p>
            </div>
          </div>
        )}

        {session.stage === 'triage' && (
          <>
            <RelayTriageStage
              scenario={scenario}
              triageAnswers={session.triageAnswers}
              onSelectClassification={(itemId, classification) =>
                setSession((prev) => ({
                  ...prev,
                  triageAnswers: { ...prev.triageAnswers, [itemId]: classification },
                }))
              }
              showFeedback={showTriageFeedback}
              onToggleFeedback={() => setShowTriageFeedback((v) => !v)}
              triageEval={triageEval}
              referenceDate={referenceDate}
              isPlainLanguage={isPlainLanguage}
            />
            <div className="erg-actions">
              <button
                type="button"
                className="btn btn-primary erg-btn"
                disabled={!canAdvanceFromTriage}
                onClick={() => goToStage('channels')}
              >
                Continue to Stage 2: Channels &amp; Accessibility
              </button>
            </div>
          </>
        )}

        {session.stage === 'channels' && (
          <>
            <RelayChannelPlannerStage
              scenario={scenario}
              channelPlan={session.channelPlan}
              channelEval={channelEval}
              onToggleChannel={handleToggleChannel}
              onChangeLanguage={(chId, langId) =>
                setSession((prev) => ({
                  ...prev,
                  channelPlan: {
                    ...prev.channelPlan,
                    languageChoices: {
                      ...prev.channelPlan.languageChoices,
                      [chId]: langId,
                    },
                  },
                }))
              }
              onChangeAccessibility={(chId, accId) =>
                setSession((prev) => ({
                  ...prev,
                  channelPlan: {
                    ...prev.channelPlan,
                    accessibilityChoices: {
                      ...prev.channelPlan.accessibilityChoices,
                      [chId]: accId,
                    },
                  },
                }))
              }
              onChangeTiming={(timingId) =>
                setSession((prev) => ({
                  ...prev,
                  channelPlan: { ...prev.channelPlan, timingId },
                }))
              }
              isPlainLanguage={isPlainLanguage}
            />
            <div className="erg-actions">
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={() => goToStage('triage')}
              >
                Back to Stage 1
              </button>
              <button
                type="button"
                className="btn btn-primary erg-btn"
                disabled={!canAdvanceFromChannels}
                onClick={() => goToStage('branching')}
              >
                Continue to Stage 3: Field Twist &amp; Safety
              </button>
            </div>
          </>
        )}

        {session.stage === 'branching' && (
          <>
            <RelayBranchingStage
              scenario={scenario}
              branchResolution={branchResolution}
              branchChoiceId={session.branchChoiceId}
              onSelectBranchChoice={(choiceId) =>
                setSession((prev) => ({ ...prev, branchChoiceId: choiceId }))
              }
              safetyChecks={session.safetyChecks}
              onToggleSafetyCheck={(id, checked) =>
                setSession((prev) => ({
                  ...prev,
                  safetyChecks: { ...prev.safetyChecks, [id]: checked },
                }))
              }
              reflectionNote={session.reflectionNote}
              onChangeReflectionNote={(note) =>
                setSession((prev) => ({ ...prev, reflectionNote: note }))
              }
              isPlainLanguage={isPlainLanguage}
            />
            <div className="erg-actions">
              <button
                type="button"
                className="btn btn-secondary erg-btn"
                onClick={() => goToStage('channels')}
              >
                Back to Stage 2
              </button>
              <button
                type="button"
                className="btn btn-primary erg-btn"
                disabled={!canAdvanceFromBranching}
                onClick={() => goToStage('debrief')}
              >
                Complete Simulation &amp; View Debrief
              </button>
            </div>
          </>
        )}

        {session.stage === 'debrief' && (
          <RelayDebriefPanel
            scenario={scenario}
            debrief={debrief}
            reflectionNote={session.reflectionNote}
            onRestart={handleRestart}
            onBackToIndex={onBackToIndex}
            isPlainLanguage={isPlainLanguage}
          />
        )}

        <RelayProvenancePanel
          scenario={scenario}
          referenceDate={referenceDate}
          isPlainLanguage={isPlainLanguage}
        />
      </div>
    </div>
  );
}

export default function EmergencyRelayGamePage({
  scenarios = loadEmergencyRelayScenarios(),
  storage = defaultStorage(),
  isLoading = false,
  error = null,
  referenceDate = todayIsoDate(),
}) {
  const { scenarioId } = useParams();
  const navigate = useNavigate();

  if (!scenarioId) {
    return (
      <EmergencyRelayGameIndex
        scenarios={scenarios}
        storage={storage}
        isLoading={isLoading}
        error={error}
      />
    );
  }

  const scenario = findEmergencyRelayScenario(scenarioId);
  if (!scenario) {
    return (
      <div className="section erg-page">
        <div className="container erg-container">
          <div className="erg-card" role="alert">
            <h1>Emergency Relay Scenario Not Found</h1>
            <p>
              The requested simulation scenario (<code>{scenarioId}</code>) is unavailable.
            </p>
            <Link className="btn btn-primary erg-btn" to="/learn/emergency-communication-relay">
              Return to Emergency Relay Scenarios
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <EmergencyRelayScenarioRunner
      scenario={scenario}
      storage={storage}
      referenceDate={referenceDate}
      onBackToIndex={() => navigate('/learn/emergency-communication-relay')}
    />
  );
}
