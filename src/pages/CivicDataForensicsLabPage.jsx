import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  applyStageDecision,
  CONFIDENCE_LEVELS,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  getStageById,
  inspectRecord,
  LAB_MODES,
  latestVerified,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  summarizeSourceHealth,
  toggleFlagRecord,
  validateScenario,
} from '../services/civicForensicsLabService';
import {
  clearAllLabProgress,
  getStorageConsent,
  listSavedScenarioProgress,
  loadLabProgress,
  resetLabProgress,
  saveLabProgress,
  setStorageConsent,
} from '../services/civicForensicsStorage';
import EvidenceDesk from '../components/forensics/EvidenceDesk';
import ForensicDebrief from '../components/forensics/ForensicDebrief';
import SourceProvenanceSection from '../components/forensics/SourceProvenanceSection';
import './CivicDataForensicsLabPage.css';

function formatElapsed(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CivicDataForensicsLabIndex({
  scenarios,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [query, setQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() => listSavedScenarioProgress(scenarios, { storage, actorId }));
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getStorageConsent(storage, actorId));
    setSavedMap(listSavedScenarioProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (difficultyFilter !== 'all' && sc.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.claim.headline.toLowerCase().includes(q)
      );
    });
  }, [difficultyFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedScenarioProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and saved progress cleared.'
    );
  };

  const handleClearAll = () => {
    clearAllLabProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved forensics lab progress and consent records have been reset.');
  };

  return (
    <div className="section forensics-lab">
      <div className="container forensics-lab__container">
        <p style={{ marginBottom: '0.5rem' }}>
          <Link to="/learn" style={{ textDecoration: 'underline' }}>
            &larr; {t('forensicsLab.backToLearn', 'All learning tools')}
          </Link>
        </p>

        <div className="forensics-lab__header-row">
          <div>
            <span className="forensics-lab__badge">
              <Sparkles size={14} aria-hidden="true" />
              {t('forensicsLab.badge', 'Evidence-Literacy Simulation')}
            </span>
            <h1 style={{ margin: '0.45rem 0 0.35rem' }}>
              {t('forensicsLab.title', 'Civic Data Forensics Lab')}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 700 }}>
              {t(
                'forensicsLab.subtitle',
                'Investigate fictional public claims by tracing them through gazette notices, municipal budgets, meeting minutes, and open datasets.'
              )}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary forensics-lab__btn-sm"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <BookOpen size={15} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
          </button>
        </div>

        <div className="forensics-lab__banner" role="note">
          <strong>Fictional Practice Simulation.</strong> {NOT_LIVE_NOTICE} {EDUCATIONAL_DISCLAIMER}
        </div>

        {!isOnline && (
          <div className="forensics-lab__banner forensics-lab__banner--offline" role="status">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <WifiOff size={16} aria-hidden="true" />
              Offline Mode Active
            </strong>
            <p style={{ margin: '0.3rem 0 0' }}>
              Built-in fictional forensic cases work offline. External official portal links require an internet connection.
            </p>
          </div>
        )}

        {error && (
          <div className="forensics-lab__banner forensics-lab__banner--error" role="alert">
            <strong>Unable to load scenarios:</strong> {error}
          </div>
        )}

        <section aria-labelledby="consent-storage-heading" className="forensics-lab__card">
          <h2 id="consent-storage-heading" style={{ fontSize: '1.05rem', marginTop: 0 }}>
            Progress Persistence &amp; Consent ({auth?.user ? `Signed in: ${auth.user.username}` : 'Guest Session'})
          </h2>
          <p style={{ margin: '0.25rem 0 0.65rem', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
            Nothing is saved unless you opt in. Saved snapshots store only scenario stage progress and flags—never personal identity numbers.
          </p>
          <div className="forensics-lab__controls-row">
            <label className="forensics-lab__confidence-pill" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentToggle(e.target.checked)}
              />
              <span>I consent to saving my simulation progress locally</span>
            </label>
            <button
              type="button"
              className="btn btn-secondary forensics-lab__btn-sm"
              onClick={handleClearAll}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset &amp; Clear Saved Data
            </button>
          </div>
          {statusNote && (
            <p role="status" aria-live="polite" style={{ margin: '0.45rem 0 0', fontSize: '0.9rem' }}>
              {statusNote}
            </p>
          )}
        </section>

        <div className="forensics-lab__controls-row" role="search" aria-label="Filter forensic cases">
          <label htmlFor="forensics-search" style={{ fontWeight: 600 }}>
            Search cases
          </label>
          <input
            id="forensics-search"
            type="search"
            className="forensics-lab__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by topic, budget, gazette, or claim"
          />

          <label htmlFor="forensics-difficulty" style={{ fontWeight: 600 }}>
            Level
          </label>
          <select
            id="forensics-difficulty"
            className="forensics-lab__input"
            style={{ maxWidth: 180 }}
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
          >
            <option value="all">All levels</option>
            <option value="level2">Level 2</option>
            <option value="level3">Level 3</option>
          </select>
        </div>

        {isLoading && (
          <div role="status" aria-live="polite">
            <p>Loading forensic investigation cases…</p>
            <div className="forensics-lab__skeleton" aria-hidden="true" />
            <div className="forensics-lab__skeleton" aria-hidden="true" />
          </div>
        )}

        {!isLoading && !error && filtered.length === 0 && (
          <div className="forensics-lab__card" role="status">
            <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>No matching forensic cases</h2>
            <p style={{ margin: '0.25rem 0 0.75rem' }}>
              {scenarios.length === 0
                ? 'No simulation scenarios are currently available.'
                : 'No cases matched your search or level filter.'}
            </p>
            {scenarios.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary forensics-lab__btn-sm"
                onClick={() => {
                  setQuery('');
                  setDifficultyFilter('all');
                }}
              >
                Show all cases
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0 }} className="forensics-lab__grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              const health = summarizeSourceHealth(sc);
              return (
                <li key={sc.slug} className="forensics-lab__card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span className="forensics-lab__badge">{sc.difficulty.toUpperCase()}</span>
                    <span className="forensics-lab__badge">~{sc.estimatedMinutes} min</span>
                    {health.hasFlaggedSources && (
                      <span className="forensics-lab__badge forensics-lab__badge--stale">
                        <AlertTriangle size={12} aria-hidden="true" />
                        Contains flagged stale/unverified source
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: '1.15rem', margin: 0 }}>
                    <Link to={`/learn/forensics-lab/${sc.slug}`} style={{ textDecoration: 'underline' }}>
                      {sc.title}
                    </Link>
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{sc.summary}</p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <strong>Jurisdiction:</strong> {sc.jurisdiction}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <strong>Effective:</strong> {sc.effectiveDate} &middot; <strong>Verified:</strong> {latestVerified(sc)}
                  </p>
                  {saved && (
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600 }}>
                      Saved progress: {saved.completed ? 'Completed (Debrief ready)' : `${saved.decisions.length} stage(s) answered`}
                    </p>
                  )}
                  <div style={{ marginTop: 'auto', paddingTop: '0.4rem' }}>
                    <Link to={`/learn/forensics-lab/${sc.slug}`} className="btn btn-primary forensics-lab__btn">
                      {saved && !saved.completed ? 'Resume Case' : saved?.completed ? 'View Debrief / Replay' : 'Open Case Briefing'}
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

export function CivicDataForensicsScenario({
  scenario,
  storage = browserStorage(),
  isOnlineOverride = null,
  initialLoading = false,
  initialError = null,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [prefersReducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const isUnavailable = !scenario || scenario.status === 'unavailable';
  const validationProblems = useMemo(
    () => (isUnavailable ? [] : validateScenario(scenario)),
    [isUnavailable, scenario]
  );
  const [errorMsg, setErrorMsg] = useState(() =>
    initialError || (validationProblems.length ? `Scenario failed validation: ${validationProblems[0]}` : null)
  );
  const [isLoading] = useState(initialLoading);

  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const initialLoad = useMemo(
    () => (!isUnavailable ? loadLabProgress(scenario, { storage, actorId }) : { status: 'empty', session: null }),
    [actorId, isUnavailable, scenario, storage]
  );

  const [phase, setPhase] = useState(() => (initialLoad.session ? (initialLoad.session.completed ? 'debrief' : 'play') : 'briefing'));
  const [mode, setMode] = useState(() => initialLoad.session?.mode || LAB_MODES.PRACTICE);
  const [session, setSession] = useState(() =>
    initialLoad.session || (isUnavailable ? null : createSessionState(scenario, { mode: LAB_MODES.PRACTICE }))
  );
  const [versionNotice, setVersionNotice] = useState(() =>
    initialLoad.status === 'upcasted' || initialLoad.status === 'migrated_data_version' || initialLoad.status === 'incompatible_version'
      ? initialLoad.reason
      : ''
  );

  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [confidenceChoice, setConfidenceChoice] = useState('medium');
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  const stageHeadingRef = useRef(null);

  useEffect(() => {
    if (phase === 'play' && stageHeadingRef.current && (session?.decisions?.length || 0) > 0) {
      stageHeadingRef.current.focus();
    }
  }, [phase, session?.currentStageId, session?.decisions?.length]);

  useEffect(() => {
    if (phase !== 'play' || mode !== LAB_MODES.INVESTIGATION || timerPaused || session?.completed || prefersReducedMotion) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, phase, prefersReducedMotion, session?.completed, timerPaused]);

  const persistIfConsented = (nextSession, explicitConsent = consent) => {
    if (!explicitConsent || !storage) return;
    saveLabProgress(scenario.slug, nextSession, { storage, actorId });
  };

  const handleToggleConsent = (next) => {
    const res = setStorageConsent(next, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted && phase !== 'briefing') {
      saveLabProgress(scenario.slug, session, { storage, actorId });
    }
  };

  const handleStart = (chosenMode) => {
    const fresh = createSessionState(scenario, { mode: chosenMode });
    setMode(chosenMode);
    setSession(fresh);
    setSelectedOptionId('');
    setConfidenceChoice('medium');
    setCurrentFeedback(null);
    setElapsedSeconds(0);
    setPhase('play');
    persistIfConsented(fresh);
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, { mode });
    setSession(fresh);
    setSelectedOptionId('');
    setConfidenceChoice('medium');
    setCurrentFeedback(null);
    setElapsedSeconds(0);
    setPhase('play');
    if (consent) saveLabProgress(scenario.slug, fresh, { storage, actorId });
  };

  const handleClearSaved = () => {
    resetLabProgress(scenario.slug, { storage, actorId });
    setVersionNotice('Saved progress for this case was cleared.');
  };

  const currentStage = !isUnavailable && session ? getStageById(scenario, session.currentStageId) : null;
  const revealedForStage = currentStage && session ? session.revealedHints[currentStage.id] || [] : [];

  const handleInspectRecord = (recordId) => {
    const next = inspectRecord(session, recordId);
    if (next !== session) {
      setSession(next);
      persistIfConsented(next);
    }
  };

  const handleToggleFlag = (recordId) => {
    const next = toggleFlagRecord(session, recordId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleRevealHint = (hintId) => {
    if (!currentStage) return;
    const { nextSession } = revealHint(scenario, session, currentStage.id, hintId);
    setSession(nextSession);
    persistIfConsented(nextSession);
  };

  const handleSubmitDecision = (e) => {
    e.preventDefault();
    if (!selectedOptionId || !currentStage) return;
    try {
      const { nextSession, feedback } = applyStageDecision(scenario, session, {
        optionId: selectedOptionId,
        confidence: confidenceChoice,
      });
      setSession(nextSession);
      setCurrentFeedback(feedback);
      persistIfConsented(nextSession);
    } catch (err) {
      setErrorMsg(err.message || 'Could not record decision.');
    }
  };

  const handleContinue = () => {
    if (!currentFeedback) return;
    const next = advanceStage(session, currentFeedback.nextStageId);
    setSession(next);
    setCurrentFeedback(null);
    setSelectedOptionId('');
    setConfidenceChoice('medium');
    persistIfConsented(next);
    if (next.completed) {
      setPhase('debrief');
    }
  };

  if (isLoading) {
    return (
      <div className="section forensics-lab">
        <div className="container forensics-lab__container" role="status" aria-live="polite">
          <h1>Loading Civic Data Forensics Lab…</h1>
          <div className="forensics-lab__skeleton" aria-hidden="true" />
          <div className="forensics-lab__skeleton" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="section forensics-lab">
        <div className="container forensics-lab__container">
          <div className="forensics-lab__banner forensics-lab__banner--error" role="alert">
            <h1 style={{ fontSize: '1.35rem', marginTop: 0 }}>Scenario Error</h1>
            <p>{errorMsg}</p>
            <div className="forensics-lab__controls-row">
              <button
                type="button"
                className="btn btn-primary forensics-lab__btn"
                onClick={() => {
                  setErrorMsg(null);
                  handleRestart();
                }}
              >
                Reset Case State
              </button>
              <Link to="/learn/forensics-lab" className="btn btn-secondary forensics-lab__btn">
                Back to Forensics Lab
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!scenario || scenario.status === 'unavailable') {
    return (
      <div className="section forensics-lab">
        <div className="container forensics-lab__container">
          <h1>Case Unavailable</h1>
          <p>This forensic scenario could not be found or is temporarily unavailable.</p>
          <Link to="/learn/forensics-lab" className="btn btn-primary forensics-lab__btn">
            See all Forensics Lab cases
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section forensics-lab">
      <div className="container forensics-lab__container">
        <p style={{ marginBottom: '0.5rem' }}>
          <Link to="/learn/forensics-lab" style={{ textDecoration: 'underline' }}>
            &larr; All Civic Data Forensics Lab cases
          </Link>
        </p>

        <div className="forensics-lab__header-row">
          <div>
            <span className="forensics-lab__badge">
              {scenario.difficulty.toUpperCase()} &middot; Data v{scenario.dataVersion}
            </span>
            <h1 style={{ margin: '0.45rem 0 0.25rem' }}>{scenario.title}</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{scenario.summary}</p>
          </div>

          <button
            type="button"
            className="btn btn-secondary forensics-lab__btn-sm"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <BookOpen size={15} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
          </button>
        </div>

        <div className="forensics-lab__banner" role="note">
          <strong>Fictional Simulation.</strong> {scenario.fictionalNotice}
        </div>

        {!isOnline && (
          <div className="forensics-lab__banner forensics-lab__banner--offline" role="status">
            <strong>Offline Mode:</strong> Playing from local scenario records. External links require internet access.
          </div>
        )}

        {versionNotice && (
          <div className="forensics-lab__banner forensics-lab__banner--warn" role="status">
            {versionNotice}
          </div>
        )}

        {phase === 'briefing' && (
          <section aria-labelledby="briefing-heading" className="forensics-lab__card forensics-lab__card--highlight">
            <h2 id="briefing-heading" style={{ marginTop: 0 }}>Case Briefing &amp; Public Claim</h2>
            <div className="forensics-lab__card">
              <p style={{ margin: '0 0 0.35rem', fontWeight: 700 }}>{scenario.claim.headline}</p>
              <p style={{ margin: '0 0 0.35rem' }}>"{scenario.claim.quotedText}"</p>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Claimed source: {scenario.claim.claimedSource} &middot; Circulated: {scenario.claim.circulatedDate}
              </p>
            </div>

            <fieldset style={{ border: 'none', padding: 0, margin: '0.85rem 0' }}>
              <legend style={{ fontWeight: 700, marginBottom: '0.4rem' }}>Choose gameplay mode</legend>
              <label className="forensics-lab__option-label">
                <input
                  type="radio"
                  name="lab-mode"
                  value={LAB_MODES.PRACTICE}
                  checked={mode === LAB_MODES.PRACTICE}
                  onChange={() => setMode(LAB_MODES.PRACTICE)}
                />
                <span>
                  <strong>Guided Practice Mode (Recommended)</strong> — No timers, no hint penalties, and no competitive score pressure.
                </span>
              </label>
              <label className="forensics-lab__option-label">
                <input
                  type="radio"
                  name="lab-mode"
                  value={LAB_MODES.INVESTIGATION}
                  checked={mode === LAB_MODES.INVESTIGATION}
                  onChange={() => setMode(LAB_MODES.INVESTIGATION)}
                />
                <span>
                  <strong>Investigation Mode</strong> — Tracks educational score, confidence calibration bonuses, and an optional pauseable pace clock.
                </span>
              </label>
            </fieldset>

            <div className="forensics-lab__controls-row">
              <label className="forensics-lab__confidence-pill">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleToggleConsent(e.target.checked)}
                />
                <span>Save my progress locally (with explicit consent)</span>
              </label>
            </div>

            <div className="forensics-lab__controls-row">
              <button
                type="button"
                className="btn btn-primary forensics-lab__btn"
                onClick={() => handleStart(mode)}
              >
                Start Investigation
              </button>
            </div>
          </section>
        )}

        {phase === 'play' && currentStage && (
          <>
            <nav aria-label="Investigation stages">
              <ol className="forensics-lab__stepper">
                {scenario.stages
                  .filter((st) => !st.isRemedialBranch || session.visitedStageIds.includes(st.id))
                  .map((st, idx) => {
                    const isCurrent = st.id === currentStage.id;
                    const isDone = session.decisions.some((d) => d.stageId === st.id);
                    const cls = isCurrent
                      ? 'forensics-lab__step-pill forensics-lab__step-pill--active'
                      : isDone
                        ? 'forensics-lab__step-pill forensics-lab__step-pill--done'
                        : 'forensics-lab__step-pill';
                    return (
                      <li key={st.id} className={cls} aria-current={isCurrent ? 'step' : undefined}>
                        Stage {idx + 1}{st.isRemedialBranch ? ' (Provenance Check)' : ''}
                      </li>
                    );
                  })}
              </ol>
            </nav>

            <div className="forensics-lab__card" style={{ padding: '0.75rem 1rem' }}>
              <div className="forensics-lab__header-row" style={{ alignItems: 'center' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                  <span>
                    <strong>Mode:</strong> {mode === LAB_MODES.PRACTICE ? 'Practice (No timer)' : 'Investigation'}
                  </span>
                  <span>
                    <strong>Evidence Confidence:</strong> {session.confidenceScore}%
                  </span>
                  {mode === LAB_MODES.INVESTIGATION && (
                    <>
                      <span>
                        <strong>Educational Score:</strong> {session.score}
                      </span>
                      {!prefersReducedMotion && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Clock size={14} aria-hidden="true" />
                          <span>{formatElapsed(elapsedSeconds)}</span>
                          <button
                            type="button"
                            className="btn btn-secondary forensics-lab__btn-sm"
                            onClick={() => setTimerPaused((p) => !p)}
                            aria-label={timerPaused ? 'Resume pace clock' : 'Pause pace clock'}
                          >
                            {timerPaused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
                            {timerPaused ? 'Resume' : 'Pause'}
                          </button>
                        </span>
                      )}
                    </>
                  )}
                </div>
                <button type="button" className="btn btn-secondary forensics-lab__btn-sm" onClick={handleRestart}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Restart
                </button>
              </div>
            </div>

            <div className="forensics-lab__workspace">
              <section aria-labelledby="stage-heading" className="forensics-lab__card">
                <h2 id="stage-heading" ref={stageHeadingRef} tabIndex={-1} style={{ marginTop: 0, fontSize: '1.2rem' }}>
                  Objective: {currentStage.objective}
                </h2>
                <p style={{ fontSize: '1rem' }}>
                  {isPlainLanguage ? currentStage.plainLanguagePrompt : currentStage.prompt}
                </p>

                {currentStage.hints && currentStage.hints.length > 0 && (
                  <div className="forensics-lab__card" style={{ margin: '0.75rem 0' }}>
                    <div className="forensics-lab__header-row" style={{ alignItems: 'center' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <HelpCircle size={16} aria-hidden="true" />
                        Investigation Hints
                      </strong>
                      <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {mode === LAB_MODES.PRACTICE ? 'No penalty in Practice Mode' : 'May adjust practice score'}
                      </span>
                    </div>
                    <div className="forensics-lab__controls-row">
                      {currentStage.hints.map((hint, idx) => {
                        const revealed = revealedForStage.includes(hint.id);
                        return (
                          <button
                            key={hint.id}
                            type="button"
                            className="btn btn-secondary forensics-lab__btn-sm"
                            disabled={revealed}
                            onClick={() => handleRevealHint(hint.id)}
                          >
                            {revealed
                              ? `Hint ${idx + 1} shown`
                              : `Show Hint ${idx + 1}${mode === LAB_MODES.INVESTIGATION ? ` (-${hint.pointCost})` : ''}`}
                          </button>
                        );
                      })}
                    </div>
                    {revealedForStage.length > 0 && (
                      <ul style={{ paddingLeft: '1.25em', margin: '0.4rem 0 0' }}>
                        {currentStage.hints
                          .filter((h) => revealedForStage.includes(h.id))
                          .map((h) => (
                            <li key={h.id}>{isPlainLanguage ? h.plainLanguageText : h.text}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmitDecision}>
                  <fieldset disabled={Boolean(currentFeedback)} style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
                      Select your evidence-backed conclusion
                    </legend>
                    {currentStage.options.map((opt) => (
                      <label key={opt.id} className="forensics-lab__option-label">
                        <input
                          type="radio"
                          name={`stage-${currentStage.id}`}
                          value={opt.id}
                          checked={selectedOptionId === opt.id}
                          onChange={() => setSelectedOptionId(opt.id)}
                        />
                        <span>{isPlainLanguage ? opt.plainLanguageLabel : opt.label}</span>
                      </label>
                    ))}
                  </fieldset>

                  <fieldset disabled={Boolean(currentFeedback)} style={{ border: 'none', padding: 0, margin: '0.75rem 0 0' }}>
                    <legend style={{ fontWeight: 700 }}>How confident are you in this finding?</legend>
                    <div className="forensics-lab__confidence-group">
                      {CONFIDENCE_LEVELS.map((lvl) => (
                        <label key={lvl} className="forensics-lab__confidence-pill">
                          <input
                            type="radio"
                            name={`confidence-${currentStage.id}`}
                            value={lvl}
                            checked={confidenceChoice === lvl}
                            onChange={() => setConfidenceChoice(lvl)}
                          />
                          <span style={{ textTransform: 'capitalize' }}>{lvl}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {!currentFeedback && (
                    <button
                      type="submit"
                      className="btn btn-primary forensics-lab__btn"
                      disabled={!selectedOptionId}
                    >
                      Submit Decision
                    </button>
                  )}
                </form>

                {currentFeedback && (
                  <div className="forensics-lab__banner" role="status" aria-live="polite" style={{ marginTop: '0.9rem' }}>
                    <p style={{ margin: '0 0 0.35rem', fontWeight: 700 }}>
                      {currentFeedback.isPreferred
                        ? 'Preferred forensic reasoning.'
                        : 'Alternative / partial finding — review the primary record evidence.'}
                    </p>
                    <p style={{ margin: '0 0 0.35rem' }}>
                      {isPlainLanguage ? currentFeedback.plainLanguageReasoning : currentFeedback.reasoning}
                    </p>
                    {!currentFeedback.isPreferred && (
                      <p style={{ margin: '0 0 0.35rem', fontSize: '0.92rem' }}>
                        <strong>Preferred answer:</strong> {currentFeedback.preferredOptionLabel}
                      </p>
                    )}
                    <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      <strong>Supporting evidence:</strong> {currentFeedback.evidenceCitation}
                    </p>
                    <button type="button" className="btn btn-primary forensics-lab__btn" onClick={handleContinue}>
                      {currentFeedback.nextStageId ? 'Continue to Next Stage' : 'View Final Debrief'}
                    </button>
                  </div>
                )}
              </section>

              <EvidenceDesk
                records={scenario.records}
                stageRecordIds={currentStage.inspectableRecordIds}
                inspectedRecords={session.inspectedRecords}
                flaggedRecords={session.flaggedRecords}
                isPlainLanguage={isPlainLanguage}
                onInspectRecord={handleInspectRecord}
                onToggleFlag={handleToggleFlag}
              />
            </div>
          </>
        )}

        {phase === 'debrief' && (
          <ForensicDebrief
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onRestart={handleRestart}
            onClearSaved={handleClearSaved}
            hasSavedProgress={consent}
          />
        )}

        <SourceProvenanceSection scenario={scenario} isOnline={isOnline} />

        <p className="forensics-lab__skip-note" role="note">
          <Shield size={14} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
          {EDUCATIONAL_DISCLAIMER}
        </p>
      </div>
    </div>
  );
}

export default function CivicDataForensicsLabPage() {
  const { slug } = useParams();
  const scenarios = loadScenarios();
  if (!slug) {
    return <CivicDataForensicsLabIndex scenarios={scenarios} />;
  }
  const scenario = findScenario(slug, scenarios);
  if (!scenario) {
    return <CivicDataForensicsScenario scenario={null} />;
  }
  return <CivicDataForensicsScenario key={scenario.slug} scenario={scenario} />;
}
