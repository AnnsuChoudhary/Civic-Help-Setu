import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Database,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  applyStageDecision,
  BIAS_TYPES,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  getOrderedMainStages,
  getStageById,
  latestVerified,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  setAlternativeHypothesisVerdict,
  setGameMode,
  summarizeSourceHealth,
  toggleLimitationItem,
  updateAnalystNote,
  validateScenario,
} from '../services/civicBiasInvestigationService';
import {
  clearAllBiasProgress,
  getBiasStorageConsent,
  listSavedBiasProgress,
  loadBiasProgress,
  resetBiasProgress,
  saveBiasProgress,
  setBiasStorageConsent,
} from '../services/civicBiasStorage';
import DatasetExplorer from '../components/biasGame/DatasetExplorer';
import BiasBranchingStage from '../components/biasGame/BiasBranchingStage';
import BiasInvestigationDebrief from '../components/biasGame/BiasInvestigationDebrief';
import SourceProvenancePanel from '../components/biasGame/SourceProvenancePanel';
import './CivicDataBiasGamePage.css';

const BIAS_LABELS = {
  sampling: 'Sampling Bias',
  coverage: 'Coverage Bias',
  proxy: 'Proxy Bias',
};

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CivicDataBiasGameIndex({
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

  const [biasFilter, setBiasFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getBiasStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedBiasProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getBiasStorageConsent(storage, actorId));
    setSavedMap(listSavedBiasProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (biasFilter !== 'all' && sc.primaryBiasType !== biasFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.primaryBiasType.toLowerCase().includes(q)
      );
    });
  }, [biasFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setBiasStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedBiasProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and saved bias-game progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllBiasProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved bias-investigation progress and consent records have been deleted.');
  };

  return (
    <div className={`section bias-game ${reducedMotion ? 'bias-game--reduced-motion' : ''}`}>
      <div className="container bias-game__container">
        <p>
          <Link to="/learn" className="bias-game__back-link">
            {t('biasGame.backToLearn', 'All Civic Learning Tools')}
          </Link>
        </p>

        <div className="bias-game__header-row">
          <div>
            <span className="bias-game__badge">
              <Database size={14} aria-hidden="true" />
              {t('biasGame.badge', 'Data Literacy · Untimed Practice')}
            </span>
            <h1 className="page-header-title bias-game__title">
              {t(
                'biasGame.title',
                'Civic Data Bias Investigation: Find Who Is Underrepresented'
              )}
            </h1>
            <p className="page-header-subtitle">
              {t(
                'biasGame.subtitle',
                'Audit synthetic service usage datasets for sampling, coverage, and proxy bias. Test alternative explanations and document evidence limits.'
              )}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary bias-game__btn-sm"
            onClick={togglePlainLanguage}
            aria-pressed={isPlainLanguage}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Standard View' : 'Plain Language Mode'}</span>
          </button>
        </div>

        <div className="bias-game__banner" role="note">
          <strong>{t('biasGame.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
          {NOT_LIVE_NOTICE}
        </div>

        <div className="bias-game__banner bias-game__banner--warn" role="note">
          <strong>{t('biasGame.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
          {EDUCATIONAL_DISCLAIMER}
        </div>

        {!isOnline && (
          <div className="bias-game__banner bias-game__banner--offline" role="status">
            <WifiOff size={16} aria-hidden="true" />{' '}
            <strong>Offline Mode Active:</strong> Bundled synthetic bias cases remain playable
            offline. External official portal links are unavailable until reconnected.
          </div>
        )}

        {error && (
          <div className="bias-game__banner bias-game__banner--error" role="alert">
            <strong>Unable to load bias scenarios:</strong> {String(error)}
            {onRetry && (
              <button
                type="button"
                className="btn btn-secondary bias-game__btn-sm"
                onClick={onRetry}
                style={{ marginLeft: '0.75rem' }}
              >
                Retry
              </button>
            )}
          </div>
        )}

        <section className="bias-game__card" aria-labelledby="bias-consent-heading">
          <div className="bias-game__header-row">
            <div>
              <h2 id="bias-consent-heading" className="bias-game__section-title">
                <Shield size={16} aria-hidden="true" />{' '}
                {t('biasGame.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="bias-game__muted">
                Progress is never saved automatically. Enable local storage only if you want to
                pause and resume cases on this browser. Zero personal documents or IDs are stored.
              </p>
            </div>
            <div className="bias-game__controls-row">
              <button
                type="button"
                className={`btn ${consent ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
                aria-pressed={consent}
                onClick={() => handleConsentToggle(!consent)}
              >
                {consent ? 'Progress Saving: Enabled' : 'Enable Progress Saving'}
              </button>
              <button
                type="button"
                className="btn btn-secondary bias-game__btn-sm"
                onClick={handleClearAll}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete All Saved Data</span>
              </button>
            </div>
          </div>
          {statusNote && (
            <p role="status" aria-live="polite" className="bias-game__status-note">
              {statusNote}
            </p>
          )}
        </section>

        <section className="bias-game__controls-row" aria-label="Filter bias scenarios">
          <label htmlFor="bias-search-input" className="sr-only">
            Search bias scenarios
          </label>
          <input
            id="bias-search-input"
            type="search"
            className="bias-game__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cases by bias type, service, or title..."
          />

          <div className="bias-game__controls-row" role="group" aria-label="Filter by bias type">
            <button
              type="button"
              className={`btn ${biasFilter === 'all' ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
              onClick={() => setBiasFilter('all')}
            >
              All Cases
            </button>
            {BIAS_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`btn ${biasFilter === type ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
                onClick={() => setBiasFilter(type)}
              >
                {BIAS_LABELS[type]}
              </button>
            ))}
          </div>
        </section>

        {isLoading && (
          <div className="bias-game__card" role="status" aria-live="polite">
            Loading synthetic bias investigation cases...
          </div>
        )}

        {!isLoading && !error && scenarios.length === 0 && (
          <div className="bias-game__card" role="status">
            No bias investigation scenarios are currently available.
          </div>
        )}

        {!isLoading && !error && scenarios.length > 0 && filtered.length === 0 && (
          <div className="bias-game__card" role="status">
            No scenarios match your current filter. Try clearing the search box.
          </div>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <ul className="bias-game__grid" aria-label="Available bias investigation levels">
            {filtered.map((sc) => {
              const title = isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title;
              const summary = isPlainLanguage ? sc.plainLanguageSummary || sc.summary : sc.summary;
              const saved = savedMap[sc.slug];
              const health = summarizeSourceHealth(sc);

              return (
                <li key={sc.slug} className="bias-game__card bias-game__case-card">
                  <div className="bias-game__controls-row">
                    <span className="bias-game__badge">
                      Level {sc.levelNumber} · {sc.level}
                    </span>
                    <span className="bias-game__badge bias-game__badge--accent">
                      {BIAS_LABELS[sc.primaryBiasType] || sc.primaryBiasType}
                    </span>
                    {health.hasWarnings && (
                      <span className="bias-game__badge bias-game__badge--warn">
                        <AlertTriangle size={13} aria-hidden="true" />
                        Contains Stale/Unverified Ref
                      </span>
                    )}
                  </div>

                  <h2 className="bias-game__card-title">{title}</h2>
                  <p>{summary}</p>
                  <p className="bias-game__muted">
                    {sc.jurisdiction} · {sc.sourceVersion} · Effective {sc.effectiveDate} · Last
                    verified {latestVerified(sc)}
                  </p>

                  {saved && (
                    <p className="bias-game__status-note">
                      Saved progress: {saved.completed ? 'Completed' : 'In progress'} (
                      {saved.mode === GAME_MODES.PRACTICE ? 'Practice' : 'Investigation'})
                    </p>
                  )}

                  <div className="bias-game__actions-row">
                    <Link to={`/learn/bias-investigation/${sc.slug}`} className="btn btn-primary">
                      <Play size={16} aria-hidden="true" />
                      <span>{saved && !saved.completed ? 'Resume Case' : 'Investigate Case'}</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function CivicDataBiasGameScenario({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const stageHeadingRef = useRef(null);

  const initialLoad = useMemo(
    () => (scenario ? loadBiasProgress(scenario, { storage, actorId }) : null),
    [scenario, storage, actorId]
  );

  const [consent, setConsent] = useState(() => getBiasStorageConsent(storage, actorId));
  const [session, setSession] = useState(() => {
    if (!scenario) return null;
    if (initialLoad?.session) return initialLoad.session;
    return createSessionState(scenario, { mode: GAME_MODES.PRACTICE });
  });
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [noteWarning, setNoteWarning] = useState('');
  const [statusMessage, setStatusMessage] = useState(() => initialLoad?.reason || '');
  const [prevKey, setPrevKey] = useState(`${scenario?.slug}:${actorId}`);

  const currentKey = `${scenario?.slug}:${actorId}`;
  if (prevKey !== currentKey && scenario) {
    setPrevKey(currentKey);
    const reloaded = loadBiasProgress(scenario, { storage, actorId });
    setConsent(getBiasStorageConsent(storage, actorId));
    setSession(reloaded.session || createSessionState(scenario, { mode: GAME_MODES.PRACTICE }));
    setSelectedOptionId('');
    setFeedback(null);
    setNoteWarning('');
    setStatusMessage(reloaded.reason || '');
  }

  useEffect(() => {
    if (stageHeadingRef.current && session && (session.visitedStageIds?.length > 1 || session.completed)) {
      stageHeadingRef.current.focus();
    }
  }, [session]);

  if (isLoading) {
    return (
      <div className="section bias-game">
        <div className="container bias-game__container">
          <div className="bias-game__card" role="status" aria-live="polite">
            Loading investigation case...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section bias-game">
        <div className="container bias-game__container">
          <div className="bias-game__banner bias-game__banner--error" role="alert">
            <strong>Error loading scenario:</strong> {String(error)}
          </div>
          <Link to="/learn/bias-investigation" className="btn btn-secondary">
            Back to all bias cases
          </Link>
        </div>
      </div>
    );
  }

  const validationProblems = scenario ? validateScenario(scenario) : ['missing'];
  if (!scenario || validationProblems.length > 0 || !session) {
    return (
      <div className="section bias-game">
        <div className="container bias-game__container">
          <h1>Case Unavailable</h1>
          <p>
            This bias investigation scenario could not be found or failed data-safety checks.
          </p>
          <Link to="/learn/bias-investigation" className="btn btn-primary">
            Browse Available Bias Cases
          </Link>
        </div>
      </div>
    );
  }

  const persistIfConsented = (nextSession, explicitConsent = consent) => {
    if (explicitConsent) {
      saveBiasProgress(scenario, nextSession, { storage, actorId });
    }
  };

  const handleToggleConsent = () => {
    const next = !consent;
    const res = setBiasStorageConsent(next, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveBiasProgress(scenario, session, { storage, actorId });
      setStatusMessage('Consent granted: progress is now saved locally on this device.');
    } else {
      setStatusMessage('Consent withdrawn and saved progress deleted from this device.');
    }
  };

  const handleModeSwitch = (mode) => {
    const next = setGameMode(session, mode);
    setSession(next);
    persistIfConsented(next);
    setStatusMessage(
      mode === GAME_MODES.PRACTICE
        ? 'Switched to Untimed Practice mode (0-cost hints, non-competitive).'
        : 'Switched to Structured Investigation mode (still untimed).'
    );
  };

  const handleRevealHint = (stageId, hintId) => {
    const next = revealHint(scenario, session, stageId, hintId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleSetHypothesis = (stageId, hypId, verdict) => {
    const next = setAlternativeHypothesisVerdict(session, stageId, hypId, verdict);
    setSession(next);
    persistIfConsented(next);
  };

  const handleToggleLimitation = (stageId, limId) => {
    const next = toggleLimitationItem(session, stageId, limId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleUpdateNote = (value) => {
    const res = updateAnalystNote(session, value);
    setSession(res.nextSession);
    setNoteWarning(res.warning);
    if (res.ok) {
      persistIfConsented(res.nextSession);
    }
  };

  const handleSubmitDecision = () => {
    const result = applyStageDecision(scenario, session, { optionId: selectedOptionId });
    setSession(result.nextSession);
    setFeedback(result.feedback);
    persistIfConsented(result.nextSession);
  };

  const handleAdvance = () => {
    const next = advanceStage(session, feedback?.nextStageId ?? null);
    setSession(next);
    setSelectedOptionId('');
    setFeedback(null);
    persistIfConsented(next);
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, { mode: session.mode });
    setSession(fresh);
    setSelectedOptionId('');
    setFeedback(null);
    setNoteWarning('');
    if (consent) {
      resetBiasProgress(scenario.slug, { storage, actorId });
    }
    setStatusMessage('Case restarted from Step 1.');
  };

  const currentStage = getStageById(scenario, session.currentStageId);
  const mainStages = getOrderedMainStages(scenario).filter((s) => !s.isRemedialBranch);
  const completedMainCount = mainStages.filter((s) => Boolean(session.decisions?.[s.id])).length;
  const progressPct = mainStages.length
    ? Math.round((completedMainCount / mainStages.length) * 100)
    : 0;

  const title = isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title;
  const problemHeadline = isPlainLanguage
    ? scenario.problemStatement.plainLanguageHeadline || scenario.problemStatement.headline
    : scenario.problemStatement.headline;
  const claimedConclusion = isPlainLanguage
    ? scenario.problemStatement.plainLanguageClaimedConclusion ||
      scenario.problemStatement.claimedConclusion
    : scenario.problemStatement.claimedConclusion;

  return (
    <div className={`section bias-game ${reducedMotion ? 'bias-game--reduced-motion' : ''}`}>
      <div className="container bias-game__container">
        <p>
          <Link to="/learn/bias-investigation" className="bias-game__back-link">
            Back to all bias cases
          </Link>
        </p>

        <header className="bias-game__header-row">
          <div>
            <div className="bias-game__controls-row">
              <span className="bias-game__badge">
                Level {scenario.levelNumber} · {scenario.level}
              </span>
              <span className="bias-game__badge bias-game__badge--accent">
                {BIAS_LABELS[scenario.primaryBiasType] || scenario.primaryBiasType}
              </span>
              <span className="bias-game__badge">
                {scenario.sourceVersion} · Effective {scenario.effectiveDate}
              </span>
            </div>
            <h1 className="page-header-title bias-game__title">{title}</h1>
            <p className="bias-game__muted">
              {scenario.jurisdiction} · {scenario.fictionalNotice}
            </p>
          </div>

          <div className="bias-game__controls-row">
            <button
              type="button"
              className="btn btn-secondary bias-game__btn-sm"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Standard View' : 'Plain Language Mode'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary bias-game__btn-sm"
              onClick={handleRestart}
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Restart Case</span>
            </button>
          </div>
        </header>

        {!isOnline && (
          <div className="bias-game__banner bias-game__banner--offline" role="status">
            <WifiOff size={16} aria-hidden="true" />{' '}
            <strong>Offline Mode:</strong> Synthetic datasets work offline; external reference links
            are paused.
          </div>
        )}

        <div className="bias-game__banner" role="note">
          <strong>Synthetic Data & Privacy Notice:</strong> {NOT_LIVE_NOTICE}
        </div>

        <section className="bias-game__card" aria-label="Investigation controls and progress">
          <div className="bias-game__header-row">
            <div className="bias-game__controls-row" role="group" aria-label="Practice mode">
              <button
                type="button"
                className={`btn ${session.mode === GAME_MODES.PRACTICE ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
                onClick={() => handleModeSwitch(GAME_MODES.PRACTICE)}
                aria-pressed={session.mode === GAME_MODES.PRACTICE}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>Untimed Practice</span>
              </button>
              <button
                type="button"
                className={`btn ${session.mode === GAME_MODES.INVESTIGATION ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
                onClick={() => handleModeSwitch(GAME_MODES.INVESTIGATION)}
                aria-pressed={session.mode === GAME_MODES.INVESTIGATION}
              >
                <span>Structured Investigation</span>
              </button>
            </div>

            <div className="bias-game__controls-row">
              <button
                type="button"
                className={`btn ${consent ? 'btn-primary' : 'btn-secondary'} bias-game__btn-sm`}
                onClick={handleToggleConsent}
                aria-pressed={consent}
              >
                {consent ? 'Saved on Device (Withdraw)' : 'Save Progress (Consent)'}
              </button>
            </div>
          </div>

          <div className="bias-game__progress-wrap">
            <div className="bias-game__header-row">
              <span className="bias-game__muted">
                Progress: {completedMainCount} of {mainStages.length} investigation steps
              </span>
              <span className="bias-game__muted">No timer · Non-competitive</span>
            </div>
            <div
              className="bias-game__progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={session.completed ? 100 : progressPct}
              aria-label="Investigation progress"
            >
              <div
                className="bias-game__progress-fill"
                style={{ width: `${session.completed ? 100 : progressPct}%` }}
              />
            </div>
          </div>

          {statusMessage && (
            <p role="status" aria-live="polite" className="bias-game__status-note">
              {statusMessage}
            </p>
          )}
        </section>

        <section className="bias-game__card" aria-labelledby="claim-brief-heading">
          <h2 id="claim-brief-heading" className="bias-game__section-title">
            Claimed Report Under Audit
          </h2>
          <p className="bias-game__claim-headline">{problemHeadline}</p>
          <p>{claimedConclusion}</p>
          <p className="bias-game__muted">
            Collection method: {scenario.problemStatement.collectionMethod} ·{' '}
            {scenario.problemStatement.agencyNote}
          </p>
        </section>

        {!session.completed && currentStage && (
          <>
            <DatasetExplorer
              datasets={scenario.datasets}
              inspectableDatasetIds={currentStage.inspectableDatasetIds}
              isPlainLanguage={isPlainLanguage}
              reducedMotion={reducedMotion}
            />

            <BiasBranchingStage
              stage={currentStage}
              session={session}
              headingRef={stageHeadingRef}
              isPlainLanguage={isPlainLanguage}
              selectedOptionId={selectedOptionId}
              onSelectOption={setSelectedOptionId}
              onRevealHint={handleRevealHint}
              onSetHypothesisVerdict={handleSetHypothesis}
              onToggleLimitation={handleToggleLimitation}
              onUpdateAnalystNote={handleUpdateNote}
              noteWarning={noteWarning}
              feedback={feedback}
              onSubmitDecision={handleSubmitDecision}
              onAdvance={handleAdvance}
            />
          </>
        )}

        {session.completed && (
          <BiasInvestigationDebrief
            scenario={scenario}
            session={session}
            headingRef={stageHeadingRef}
            isPlainLanguage={isPlainLanguage}
            onRestart={handleRestart}
          />
        )}

        <SourceProvenancePanel
          scenario={scenario}
          isOnline={isOnline}
          isPlainLanguage={isPlainLanguage}
        />
      </div>
    </div>
  );
}

export default function CivicDataBiasGamePage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (!slug) {
    return <CivicDataBiasGameIndex scenarios={scenarios} />;
  }

  const scenario = findScenario(slug, scenarios);
  return <CivicDataBiasGameScenario key={slug} scenario={scenario} />;
}
