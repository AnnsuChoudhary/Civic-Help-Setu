import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  applyStageDecision,
  computeFairnessMetrics,
  computeVolunteerWorkloads,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  getStageById,
  loadScenarios,
  NOT_LIVE_NOTICE,
  PLAIN_EDUCATIONAL_DISCLAIMER,
  PLAIN_NOT_LIVE_NOTICE,
  revealHint,
  setGameMode,
  setTaskAssignment,
  submitAllocationStage,
  summarizeSourceHealth,
  updateReflectionNote,
} from '../services/volunteerDispatchSimulationService';
import {
  clearAllDispatchProgress,
  getDispatchStorageConsent,
  listSavedDispatchProgress,
  loadDispatchProgress,
  resetDispatchProgress,
  saveDispatchProgress,
  setDispatchStorageConsent,
} from '../services/volunteerDispatchStorage';
import DispatchRosterPanel from '../components/volunteerDispatch/DispatchRosterPanel';
import DispatchAllocationStage from '../components/volunteerDispatch/DispatchAllocationStage';
import DispatchDecisionStage from '../components/volunteerDispatch/DispatchDecisionStage';
import DispatchDebriefPanel from '../components/volunteerDispatch/DispatchDebriefPanel';
import DispatchProvenancePanel from '../components/volunteerDispatch/DispatchProvenancePanel';
import './VolunteerDispatchSimulationPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function VolunteerDispatchIndex({
  scenarios = [],
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [levelFilter, setLevelFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getDispatchStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedDispatchProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getDispatchStorageConsent(storage, actorId));
    setSavedMap(listSavedDispatchProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q)
      );
    });
  }, [levelFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setDispatchStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedDispatchProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved volunteer dispatch progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllDispatchProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved volunteer dispatch progress and consent records have been deleted.');
  };

  return (
    <main
      className={`section vd-page ${reducedMotion ? 'vd-page--reduced-motion' : ''}`}
      aria-labelledby="vd-index-title"
    >
      <div className="container vd-container">
        <p>
          <Link to="/learn" className="vd-back-link">
            {t('volunteerDispatch.backToLearn', 'All Civic Learning Tools')}
          </Link>
        </p>

        <header className="vd-header-row">
          <div>
            <span className="vd-badge">
              <Users size={14} aria-hidden="true" />
              {t('volunteerDispatch.badge', 'Civic Drive Practice · Untimed & Non-Competitive')}
            </span>
            <h1 id="vd-index-title" className="page-header-title vd-title">
              {isPlainLanguage
                ? t('volunteerDispatch.plainTitle', 'Community Volunteer Dispatch Practice Game')
                : t(
                    'volunteerDispatch.title',
                    'Community Volunteer Dispatch Simulation: Match Skills, Consent & Local Needs'
                  )}
            </h1>
            <p className="page-header-subtitle">
              {isPlainLanguage
                ? t(
                    'volunteerDispatch.plainSubtitle',
                    'Practise placing fictional helpers at non-emergency community drives fairly, safely, and with clear consent.'
                  )
                : t(
                    'volunteerDispatch.subtitle',
                    'Allocate fictional community volunteers across non-emergency civic drives while upholding consent, safeguarding, workload fairness, and transparent audit trails.'
                  )}
            </p>
          </div>

          <button
            type="button"
            className={`vd-btn vd-btn--secondary ${isPlainLanguage ? 'vd-btn--active' : ''}`}
            onClick={togglePlainLanguage}
            aria-pressed={isPlainLanguage}
          >
            <BookOpen size={15} aria-hidden="true" />{' '}
            {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
          </button>
        </header>

        <div className="vd-callout-grid">
          <div className="vd-callout vd-callout--info" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{t('volunteerDispatch.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}
            </div>
          </div>
          <div className="vd-callout vd-callout--warn" role="note">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>{t('volunteerDispatch.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {isPlainLanguage ? PLAIN_EDUCATIONAL_DISCLAIMER : EDUCATIONAL_DISCLAIMER}
            </div>
          </div>
        </div>

        {!isOnline && (
          <div className="vd-offline-banner" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>
              Offline Mode Active: Local synthetic scenarios remain playable; external reference links are unavailable until connectivity returns.
            </span>
          </div>
        )}

        <section className="vd-panel vd-consent-panel" aria-labelledby="vd-consent-heading">
          <div className="vd-panel__header">
            <div>
              <h2 id="vd-consent-heading" className="vd-panel__title">
                {t('volunteerDispatch.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="vd-panel__subtitle">
                {consent
                  ? 'Progress saving is ON. Only synthetic stage progress and optional study notes are stored locally.'
                  : 'Nothing is saved to browser storage unless you opt in below. You can withdraw consent and delete saved progress at any time.'}
              </p>
            </div>
            <div className="vd-consent-actions">
              {!consent ? (
                <button
                  type="button"
                  className="vd-btn vd-btn--primary"
                  onClick={() => handleConsentToggle(true)}
                  disabled={!storage}
                >
                  Save Progress (Consent)
                </button>
              ) : (
                <button
                  type="button"
                  className="vd-btn vd-btn--danger"
                  onClick={handleClearAll}
                >
                  <Trash2 size={15} aria-hidden="true" /> Withdraw Consent & Delete Data
                </button>
              )}
            </div>
          </div>
          {statusNote && (
            <p className="vd-status-note" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        <section className="vd-controls" aria-label="Filter volunteer dispatch scenarios">
          <div className="vd-field">
            <label htmlFor="vd-search" className="vd-field__label">
              Search Scenarios
            </label>
            <input
              id="vd-search"
              type="search"
              className="vd-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search drive, skill, or ward..."
            />
          </div>

          <div className="vd-field">
            <label htmlFor="vd-level-filter" className="vd-field__label">
              Difficulty Level
            </label>
            <select
              id="vd-level-filter"
              className="vd-select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value="all">All Levels</option>
              <option value="foundational">Foundational</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </section>

        {isLoading ? (
          <div className="vd-state-box" role="status" aria-live="polite">
            Loading synthetic volunteer dispatch scenarios...
          </div>
        ) : error ? (
          <div className="vd-state-box vd-state-box--error" role="alert">
            <p>Unable to load dispatch scenarios: {String(error)}</p>
            {onRetry && (
              <button type="button" className="vd-btn vd-btn--primary" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="vd-state-box" role="status">
            No volunteer dispatch scenarios match your current filter or are currently available.
          </div>
        ) : (
          <div className="vd-card-grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              const health = summarizeSourceHealth(sc);
              return (
                <article key={sc.slug} className="vd-scenario-card">
                  <div className="vd-scenario-card__top">
                    <span className="vd-chip">Level {sc.levelNumber} · {sc.level}</span>
                    {health.hasWarnings && (
                      <span className="vd-status-badge vd-status-badge--warn">
                        <AlertTriangle size={12} aria-hidden="true" />{' '}
                        {health.unverifiedCount > 0 ? 'Contains Unverified Sample' : 'Contains Stale Source'}
                      </span>
                    )}
                  </div>

                  <h2 className="vd-scenario-card__title">
                    {isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title}
                  </h2>
                  <p className="vd-scenario-card__desc">
                    {isPlainLanguage ? sc.plainLanguageSummary || sc.summary : sc.summary}
                  </p>
                  <p className="vd-meta-line">
                    <strong>Jurisdiction:</strong> {sc.jurisdiction} · <strong>Version:</strong> {sc.sourceVersion}
                  </p>

                  {saved && (
                    <p className="vd-saved-pill">
                      <ClipboardCheck size={14} aria-hidden="true" />{' '}
                      {saved.completed
                        ? `Completed (${saved.totalScore}% practice alignment)`
                        : `In progress · Updated ${saved.updatedAt}`}
                    </p>
                  )}

                  <div className="vd-scenario-card__actions">
                    <Link
                      to={`/learn/volunteer-dispatch/${sc.slug}`}
                      className="vd-btn vd-btn--primary"
                    >
                      <Play size={15} aria-hidden="true" />{' '}
                      {saved && !saved.completed ? 'Resume Simulation' : 'Start Simulation'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export function VolunteerDispatchScenario({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const stageHeadingRef = useRef(null);
  const scenarioKey = `${scenario?.slug || 'none'}:${actorId}`;

  const [prevKey, setPrevKey] = useState(scenarioKey);
  const [consent, setConsent] = useState(() => getDispatchStorageConsent(storage, actorId));
  const [session, setSession] = useState(() => {
    if (!scenario) return null;
    const loaded = loadDispatchProgress(scenario, { storage, actorId });
    return loaded.session || createSessionState(scenario, GAME_MODES.PRACTICE);
  });
  const [storageNotice, setStorageNotice] = useState('');

  if (prevKey !== scenarioKey) {
    setPrevKey(scenarioKey);
    const hasConsent = getDispatchStorageConsent(storage, actorId);
    setConsent(hasConsent);
    if (!scenario) {
      setSession(null);
    } else {
      const loaded = loadDispatchProgress(scenario, { storage, actorId });
      setSession(loaded.session || createSessionState(scenario, GAME_MODES.PRACTICE));
    }
    setStorageNotice('');
  }

  const persistIfConsented = (nextSession, nextConsent = consent) => {
    if (!scenario || !nextSession || !nextConsent) return;
    saveDispatchProgress(scenario, nextSession, { storage, actorId });
  };

  const focusStageHeading = () => {
    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      window.requestAnimationFrame(() => stageHeadingRef.current?.focus());
    }
  };

  if (isLoading) {
    return (
      <main className="section vd-page">
        <div className="container vd-container">
          <div className="vd-state-box" role="status">
            Loading volunteer dispatch simulation...
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="section vd-page">
        <div className="container vd-container">
          <div className="vd-state-box vd-state-box--error" role="alert">
            <p>Unable to load simulation: {String(error)}</p>
            {onRetry && (
              <button type="button" className="vd-btn vd-btn--primary" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (!scenario || !session) {
    return (
      <main className="section vd-page">
        <div className="container vd-container">
          <h1>Scenario Unavailable</h1>
          <p>
            This fictional volunteer dispatch scenario could not be found or is currently unavailable.
          </p>
          <Link to="/learn/volunteer-dispatch" className="vd-btn vd-btn--primary">
            Return to Volunteer Dispatch Directory
          </Link>
        </div>
      </main>
    );
  }

  const currentStage = getStageById(scenario, session.currentStageId);
  const liveWorkloads = computeVolunteerWorkloads(
    scenario.volunteers,
    scenario.tasks,
    session.assignments
  );
  const liveFairness = computeFairnessMetrics(liveWorkloads);

  const stageStepIndex = Math.max(1, session.visitedStageIds.length);
  const totalApproxStages = Math.max(stageStepIndex, scenario.stages.length - 1);

  const handleToggleConsent = () => {
    const nextGranted = !consent;
    const res = setDispatchStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveDispatchProgress(scenario, session, { storage, actorId });
      setStorageNotice('Consent granted. Your synthetic scenario progress is saved locally.');
    } else {
      setStorageNotice('Consent withdrawn. Saved local progress for your profile was deleted.');
    }
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, session.mode);
    setSession(fresh);
    if (consent) {
      resetDispatchProgress(scenario.slug, { storage, actorId });
    }
    setStorageNotice('Simulation restarted from Stage 1.');
    focusStageHeading();
  };

  const handleDeleteScenarioData = () => {
    resetDispatchProgress(scenario.slug, { storage, actorId });
    setStorageNotice('Saved progress for this scenario has been deleted.');
  };

  const handleModeChange = (nextMode) => {
    const next = setGameMode(session, nextMode);
    setSession(next);
    persistIfConsented(next);
  };

  const handleAssign = (taskId, volunteerId) => {
    const next = setTaskAssignment(session, taskId, volunteerId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleRevealHint = () => {
    if (!currentStage) return;
    const next = revealHint(session, currentStage);
    setSession(next);
    persistIfConsented(next);
  };

  const handleSubmitAllocation = () => {
    if (!currentStage) return;
    const next = submitAllocationStage(session, scenario, currentStage);
    setSession(next);
    persistIfConsented(next);
  };

  const handleSelectOption = (optionId) => {
    if (!currentStage) return;
    const next = applyStageDecision(session, scenario, currentStage, optionId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleContinue = () => {
    const next = advanceStage(session, scenario);
    setSession(next);
    persistIfConsented(next);
    focusStageHeading();
  };

  const handleReflectionChange = (text) => {
    const next = updateReflectionNote(session, text);
    setSession(next);
    persistIfConsented(next);
  };

  return (
    <main
      className={`section vd-page ${reducedMotion ? 'vd-page--reduced-motion' : ''}`}
      aria-labelledby="vd-scenario-title"
    >
      <div className="container vd-container">
        <nav aria-label="Breadcrumb" className="vd-breadcrumb">
          <Link to="/learn/volunteer-dispatch" className="vd-back-link">
            {t('volunteerDispatch.allScenarios', 'All Volunteer Dispatch Scenarios')}
          </Link>
        </nav>

        <header className="vd-header-row">
          <div>
            <span className="vd-badge">
              <Sparkles size={14} aria-hidden="true" />
              Level {scenario.levelNumber} · {scenario.level} · Untimed Practice
            </span>
            <h1 id="vd-scenario-title" className="page-header-title vd-title">
              {isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title}
            </h1>
            <p className="page-header-subtitle">
              {isPlainLanguage
                ? scenario.plainLanguageSubtitle || scenario.subtitle
                : scenario.subtitle}
            </p>
          </div>

          <div className="vd-toolbar">
            <button
              type="button"
              className={`vd-btn vd-btn--secondary ${isPlainLanguage ? 'vd-btn--active' : ''}`}
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              <BookOpen size={15} aria-hidden="true" />{' '}
              {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
            </button>

            <button
              type="button"
              className="vd-btn vd-btn--secondary"
              onClick={handleRestart}
            >
              <RotateCcw size={15} aria-hidden="true" /> Restart
            </button>
          </div>
        </header>

        <div className="vd-callout-grid">
          <div className="vd-callout vd-callout--info" role="note">
            <Shield size={17} aria-hidden="true" />
            <div>
              <strong>Synthetic Non-Emergency Drive:</strong>{' '}
              {isPlainLanguage
                ? scenario.plainLanguageFictionalNotice || scenario.fictionalNotice
                : scenario.fictionalNotice}
            </div>
          </div>
          <div className="vd-callout vd-callout--warn" role="note">
            <ShieldAlert size={17} aria-hidden="true" />
            <div>
              <strong>Non-Determination Policy:</strong>{' '}
              {isPlainLanguage ? PLAIN_EDUCATIONAL_DISCLAIMER : EDUCATIONAL_DISCLAIMER}
            </div>
          </div>
        </div>

        <section className="vd-panel vd-control-bar" aria-label="Simulation mode and storage consent">
          <div className="vd-mode-switch" role="group" aria-label="Practice mode">
            <button
              type="button"
              className={`vd-btn ${
                session.mode === GAME_MODES.PRACTICE ? 'vd-btn--primary' : 'vd-btn--secondary'
              }`}
              onClick={() => handleModeChange(GAME_MODES.PRACTICE)}
              aria-pressed={session.mode === GAME_MODES.PRACTICE}
            >
              Untimed Practice
            </button>
            <button
              type="button"
              className={`vd-btn ${
                session.mode === GAME_MODES.GUIDED_AUDIT ? 'vd-btn--primary' : 'vd-btn--secondary'
              }`}
              onClick={() => handleModeChange(GAME_MODES.GUIDED_AUDIT)}
              aria-pressed={session.mode === GAME_MODES.GUIDED_AUDIT}
            >
              Guided Audit Challenge
            </button>
          </div>

          <div className="vd-consent-actions">
            <button
              type="button"
              className={`vd-btn ${consent ? 'vd-btn--secondary' : 'vd-btn--primary'}`}
              onClick={handleToggleConsent}
              disabled={!storage}
              aria-pressed={consent}
            >
              {consent ? 'Withdraw Storage Consent' : 'Save Progress (Consent)'}
            </button>
            {consent && (
              <button
                type="button"
                className="vd-btn vd-btn--danger"
                onClick={handleDeleteScenarioData}
              >
                <Trash2 size={14} aria-hidden="true" /> Delete Scenario Save
              </button>
            )}
          </div>
        </section>

        {storageNotice && (
          <p className="vd-status-note" role="status" aria-live="polite">
            {storageNotice}
          </p>
        )}

        <div className="vd-progress-wrap" aria-label="Simulation progress">
          <div className="vd-progress-meta">
            <span>
              {session.completed
                ? 'Simulation Completed · Debrief Ready'
                : `Stage ${stageStepIndex} of ~${totalApproxStages}`}
            </span>
            <span>Practice Alignment: {session.scoreBreakdown.totalScore}% (Non-Competitive)</span>
          </div>
          <div className="vd-progress-bar" role="progressbar" aria-valuenow={session.completed ? 100 : Math.min(95, Math.round((stageStepIndex / totalApproxStages) * 100))} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="vd-progress-bar__fill"
              style={{
                width: `${
                  session.completed
                    ? 100
                    : Math.min(95, Math.round((stageStepIndex / totalApproxStages) * 100))
                }%`,
              }}
            />
          </div>
        </div>

        <DispatchRosterPanel
          volunteers={scenario.volunteers}
          workloads={liveWorkloads}
          fairness={liveFairness}
          isPlainLanguage={isPlainLanguage}
        />

        {session.completed ? (
          <DispatchDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onUpdateReflectionNote={handleReflectionChange}
            onRestart={handleRestart}
          />
        ) : currentStage?.type === 'allocation' ? (
          <DispatchAllocationStage
            stage={currentStage}
            tasks={scenario.tasks}
            volunteers={scenario.volunteers}
            assignments={session.assignments}
            evaluation={session.allocationEvaluation}
            hintsRevealedCount={Number(session.hintsRevealed?.[currentStage.id] || 0)}
            mode={session.mode}
            isPlainLanguage={isPlainLanguage}
            stageHeadingRef={stageHeadingRef}
            onAssign={handleAssign}
            onRevealHint={handleRevealHint}
            onSubmitAllocation={handleSubmitAllocation}
            onContinue={handleContinue}
          />
        ) : currentStage ? (
          <DispatchDecisionStage
            stage={currentStage}
            decision={session.decisions?.[currentStage.id] || null}
            hintsRevealedCount={Number(session.hintsRevealed?.[currentStage.id] || 0)}
            mode={session.mode}
            isPlainLanguage={isPlainLanguage}
            stageHeadingRef={stageHeadingRef}
            onSelectOption={handleSelectOption}
            onRevealHint={handleRevealHint}
            onContinue={handleContinue}
          />
        ) : null}

        <DispatchProvenancePanel
          scenario={scenario}
          isOnline={isOnline}
          isPlainLanguage={isPlainLanguage}
        />
      </div>
    </main>
  );
}

export default function VolunteerDispatchSimulationPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (slug) {
    const scenario = findScenario(slug, scenarios);
    return <VolunteerDispatchScenario scenario={scenario} />;
  }

  return <VolunteerDispatchIndex scenarios={scenarios} />;
}
