import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  HeartPulse,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  GAME_MODES,
  NON_CLINICAL_BOUNDARY_NOTICE,
  NON_DETERMINATION_NOTICE,
  NOT_LIVE_NOTICE,
  PLAIN_NON_CLINICAL_BOUNDARY_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  PLAIN_NOT_LIVE_NOTICE,
  advanceStage,
  applyBranchDecision,
  computeProgressMetrics,
  createSessionState,
  findScenario,
  getLevelCatalog,
  getStageByIndex,
  loadScenarios,
  restartSession,
  revealHint,
  scoreAuditStage,
  setAuditAnswer,
  setGameMode,
  submitAuditStage,
  summarizeSourceHealth,
  updateReflectionNote,
} from '../services/dischargeContinuitySimulatorService';
import {
  clearAllDischargeSimProgress,
  getDischargeSimConsent,
  listSavedDischargeSimProgress,
  loadDischargeSimProgress,
  resetDischargeSimProgress,
  saveDischargeSimProgress,
  setDischargeSimConsent,
} from '../services/dischargeContinuityStorage';
import CoordinationChecklistStage from '../components/dischargeSimulator/CoordinationChecklistStage';
import BranchingHandoffStage from '../components/dischargeSimulator/BranchingHandoffStage';
import ContinuityDebriefPanel from '../components/dischargeSimulator/ContinuityDebriefPanel';
import SourceProvenancePanel from '../components/dischargeSimulator/SourceProvenancePanel';
import './DischargeContinuitySimulatorPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function DischargeContinuitySimulatorIndex({
  scenarios: providedScenarios,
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

  const scenarios = useMemo(
    () => (providedScenarios !== undefined ? providedScenarios : loadScenarios()),
    [providedScenarios]
  );
  const levels = getLevelCatalog();

  const [levelFilter, setLevelFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getDischargeSimConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedDischargeSimProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getDischargeSimConsent(storage, actorId));
    setSavedMap(listSavedDischargeSimProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q) ||
        (sc.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [levelFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setDischargeSimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedDischargeSimProgress(scenarios, { storage, actorId }));
    setStatusNote(
      res.consentGranted
        ? 'Local save consent enabled. Future simulation steps will save on this device only.'
        : 'Storage consent withdrawn and all saved discharge simulator progress deleted.'
    );
  };

  const handleDeleteScenarioProgress = (slug) => {
    resetDischargeSimProgress(slug, { storage, actorId });
    setSavedMap(listSavedDischargeSimProgress(scenarios, { storage, actorId }));
    setStatusNote(`Deleted saved local progress for ${slug}.`);
  };

  const handlePurgeAll = () => {
    clearAllDischargeSimProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved discharge simulator progress has been purged from this browser.');
  };

  return (
    <div className={`section dcs-page ${reducedMotion ? 'dcs-reduced-motion' : ''}`}>
      <div className="container dcs-container">
        <nav aria-label="Breadcrumb" className="dcs-breadcrumb">
          <Link to="/learn">{t('dischargeContinuitySimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">
            {t('dischargeContinuitySimulator.breadcrumb', 'Discharge Continuity Simulator')}
          </span>
        </nav>

        <header className="dcs-hero">
          <div className="dcs-hero-top">
            <span className="dcs-pill">
              <HeartPulse size={15} aria-hidden="true" />{' '}
              {t(
                'dischargeContinuitySimulator.badge',
                'Fictional Civic Care Coordination · Untimed & Non-Competitive'
              )}
            </span>
            <button
              type="button"
              className="btn btn-secondary dcs-btn-compact"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />{' '}
              {isPlainLanguage ? 'Plain Language: On' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="dcs-title">
            {isPlainLanguage
              ? t(
                  'dischargeContinuitySimulator.plainTitle',
                  'Public Hospital Discharge Practice Game'
                )
              : t(
                  'dischargeContinuitySimulator.title',
                  'Public Hospital Discharge Continuity Simulator: Coordinate the Civic Side of Care'
                )}
          </h1>

          <p className="dcs-subtitle">
            {isPlainLanguage
              ? t(
                  'dischargeContinuitySimulator.plainSubtitle',
                  'Practise arranging wheelchair rides, follow-up clinic visits, scheme passes, and signed papers using made-up examples.'
                )
              : t(
                  'dischargeContinuitySimulator.subtitle',
                  'Practise accessible transport, follow-up appointment logistics, public entitlements, and document handoffs across fictional public hospital scenarios.'
                )}
          </p>

          <div className="dcs-notice-stack">
            <div className="dcs-alert dcs-alert--warning" role="note">
              <ShieldAlert size={18} aria-hidden="true" />
              <div>
                <strong>Clinical Boundary:</strong>{' '}
                {isPlainLanguage ? PLAIN_NON_CLINICAL_BOUNDARY_NOTICE : NON_CLINICAL_BOUNDARY_NOTICE}
              </div>
            </div>

            <div className="dcs-alert dcs-alert--info" role="note">
              <Shield size={18} aria-hidden="true" />
              <div>
                <strong>{t('dischargeContinuitySimulator.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
                {isPlainLanguage ? PLAIN_NOT_LIVE_NOTICE : NOT_LIVE_NOTICE}{' '}
                <strong>{t('dischargeContinuitySimulator.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
                {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
              </div>
            </div>

            {!isOnline && (
              <div className="dcs-alert dcs-alert--warning" role="status">
                <WifiOff size={18} aria-hidden="true" />
                <span>
                  Offline mode: all fictional scenarios run locally without internet. External official rule links will open once you reconnect.
                </span>
              </div>
            )}
          </div>
        </header>

        <section className="dcs-card dcs-consent-card" aria-labelledby="dcs-consent-heading">
          <div className="dcs-consent-row">
            <div>
              <h2 id="dcs-consent-heading" className="dcs-section-title">
                {t('dischargeContinuitySimulator.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="dcs-muted-note">
                Progress stays in memory only unless you explicitly opt in to save anonymized practice steps in this browser. Never enter real identity documents, credentials, OTPs, or financial details.
              </p>
            </div>
            <div className="dcs-consent-controls">
              <label className="dcs-checkbox-label">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                <span>Save progress locally with consent</span>
              </label>
              {(consent || Object.keys(savedMap).length > 0) && (
                <button
                  type="button"
                  className="btn btn-secondary dcs-btn-compact"
                  onClick={handlePurgeAll}
                >
                  <Trash2 size={15} aria-hidden="true" /> Withdraw Consent & Delete Saved Data
                </button>
              )}
            </div>
          </div>
          {statusNote && (
            <p className="dcs-status-line" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        {isLoading ? (
          <section className="dcs-card dcs-state-card" aria-busy="true" role="status">
            <p>Loading fictional discharge continuity scenarios...</p>
          </section>
        ) : error ? (
          <section className="dcs-card dcs-state-card dcs-alert--danger" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h2>Unable to load discharge scenarios</h2>
              <p>{typeof error === 'string' ? error : error?.message || 'Unexpected simulator loading error.'}</p>
              {onRetry && (
                <button type="button" className="btn btn-primary" onClick={onRetry}>
                  Retry
                </button>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="dcs-filter-bar" aria-label="Filter scenarios">
              <div className="dcs-filter-field">
                <label htmlFor="dcs-search-input" className="dcs-filter-label">
                  Search scenarios
                </label>
                <input
                  id="dcs-search-input"
                  type="search"
                  className="dcs-input"
                  placeholder="Search transport, PM-JAY, follow-up, records..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="dcs-filter-field">
                <label htmlFor="dcs-level-select" className="dcs-filter-label">
                  Complexity level
                </label>
                <select
                  id="dcs-level-select"
                  className="dcs-select"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="all">All levels</option>
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {isPlainLanguage ? lvl.plainLabel : lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {filtered.length === 0 ? (
              <section className="dcs-card dcs-state-card" role="status">
                <h2>No matching fictional scenarios</h2>
                <p>
                  {scenarios.length === 0
                    ? 'No scenarios are currently available in this workspace.'
                    : 'No scenarios match your current search or level filter.'}
                </p>
                {(query || levelFilter !== 'all') && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setQuery('');
                      setLevelFilter('all');
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </section>
            ) : (
              <ul className="dcs-scenario-grid" aria-label="Fictional discharge scenarios">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.slug];
                  const health = summarizeSourceHealth(sc);
                  const levelObj = levels.find((l) => l.id === sc.level);

                  return (
                    <li key={sc.slug} className="dcs-card dcs-scenario-card">
                      <div className="dcs-card-badges">
                        <span className="dcs-badge dcs-badge--accent">
                          {isPlainLanguage ? levelObj?.plainLabel || sc.level : levelObj?.label || sc.level}
                        </span>
                        <span className="dcs-badge dcs-badge--neutral">Fictional</span>
                        {health.unverifiedCount > 0 && (
                          <span className="dcs-badge dcs-badge--danger">Contains Unverified Note</span>
                        )}
                        {health.staleCount > 0 && (
                          <span className="dcs-badge dcs-badge--warning">Stale Source Notice</span>
                        )}
                      </div>

                      <h2 className="dcs-card-title">
                        {isPlainLanguage && sc.plainTitle ? sc.plainTitle : sc.title}
                      </h2>
                      <p className="dcs-card-summary">
                        {isPlainLanguage && sc.plainSummary ? sc.plainSummary : sc.summary}
                      </p>

                      <p className="dcs-meta-line">
                        <span>{sc.jurisdiction}</span> · <span>{sc.sourceVersion}</span> ·{' '}
                        <span>Effective {sc.effectiveDate}</span>
                      </p>

                      <div className="dcs-card-actions">
                        <Link
                          to={`/learn/discharge-continuity-simulator/${sc.slug}`}
                          className="btn btn-primary"
                        >
                          <Play size={16} aria-hidden="true" />{' '}
                          {saved
                            ? saved.completed
                              ? 'Review / Replay Scenario'
                              : 'Resume Saved Progress'
                            : 'Start Simulation'}
                        </Link>
                        {saved && (
                          <button
                            type="button"
                            className="btn btn-secondary dcs-btn-compact"
                            onClick={() => handleDeleteScenarioProgress(sc.slug)}
                            aria-label={`Delete saved progress for ${sc.title}`}
                          >
                            <Trash2 size={15} aria-hidden="true" /> Delete Saved
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function DischargeContinuitySimulatorPlay({
  slug,
  scenarios: providedScenarios,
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

  const scenarios = useMemo(
    () => (providedScenarios !== undefined ? providedScenarios : loadScenarios()),
    [providedScenarios]
  );
  const scenario = useMemo(() => findScenario(slug, scenarios), [slug, scenarios]);

  const [consent, setConsent] = useState(() => getDischargeSimConsent(storage, actorId));
  const [session, setSession] = useState(() => {
    if (!scenario) return null;
    const saved = loadDischargeSimProgress(scenario.slug, { storage, actorId });
    return saved || createSessionState(scenario);
  });
  const [resumedFromSaved, setResumedFromSaved] = useState(() => {
    if (!scenario) return false;
    return Boolean(loadDischargeSimProgress(scenario.slug, { storage, actorId }));
  });
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [prevKey, setPrevKey] = useState(`${slug}:${actorId}`);
  const stageFocusRef = useRef(null);

  const currentKey = `${slug}:${actorId}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    const nextConsent = getDischargeSimConsent(storage, actorId);
    setConsent(nextConsent);
    if (scenario) {
      const saved = loadDischargeSimProgress(scenario.slug, { storage, actorId });
      setSession(saved || createSessionState(scenario));
      setResumedFromSaved(Boolean(saved));
    } else {
      setSession(null);
      setResumedFromSaved(false);
    }
  }

  const stageIdx = session?.stageIndex ?? 0;
  const branchLen = session?.branchHistory?.length ?? 0;
  const branchNodeId = session?.currentBranchNodeId ?? null;

  useEffect(() => {
    if (stageFocusRef.current && (stageIdx > 0 || branchLen > 0)) {
      stageFocusRef.current.focus();
    }
  }, [stageIdx, branchLen, branchNodeId]);

  const persistIfConsented = (nextSession) => {
    if (!scenario || !consent) return;
    saveDischargeSimProgress(scenario.slug, nextSession, { storage, actorId });
  };

  if (isLoading) {
    return (
      <div className="section dcs-page">
        <div className="container dcs-container">
          <div className="dcs-card dcs-state-card" aria-busy="true" role="status">
            <p>Loading discharge continuity scenario...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section dcs-page">
        <div className="container dcs-container">
          <div className="dcs-card dcs-state-card dcs-alert--danger" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h1>Scenario unavailable</h1>
              <p>{typeof error === 'string' ? error : error?.message || 'Unable to load scenario.'}</p>
              {onRetry && (
                <button type="button" className="btn btn-primary" onClick={onRetry}>
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!scenario || !session) {
    return (
      <div className="section dcs-page">
        <div className="container dcs-container">
          <div className="dcs-card dcs-state-card" role="status">
            <h1>Scenario not found or unavailable</h1>
            <p>
              The requested fictional discharge scenario ({slug}) does not exist or could not be loaded.
            </p>
            <Link to="/learn/discharge-continuity-simulator" className="btn btn-primary">
              Back to All Discharge Scenarios
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sourceHealth = summarizeSourceHealth(scenario);
  const metrics = computeProgressMetrics(scenario, session);
  const currentStage = getStageByIndex(scenario, session.stageIndex);

  const updateAndPersist = (nextSession, announcement = '') => {
    setSession(nextSession);
    persistIfConsented(nextSession);
    if (announcement) setLiveAnnouncement(announcement);
  };

  const handleToggleConsent = (nextGranted) => {
    const res = setDischargeSimConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveDischargeSimProgress(scenario.slug, session, { storage, actorId });
      setLiveAnnouncement('Local save consent enabled. Current progress saved.');
    } else {
      setResumedFromSaved(false);
      setLiveAnnouncement('Local save consent withdrawn and saved progress deleted.');
    }
  };

  const handleRestart = () => {
    const fresh = restartSession(scenario, session);
    setResumedFromSaved(false);
    updateAndPersist(fresh, 'Scenario restarted from Stage 1.');
  };

  const handleDeleteSaved = () => {
    resetDischargeSimProgress(scenario.slug, { storage, actorId });
    setResumedFromSaved(false);
    setLiveAnnouncement('Saved progress for this scenario has been deleted.');
  };

  const handleSelectAuditTarget = (itemId, targetId) => {
    const next = setAuditAnswer(session, itemId, targetId);
    updateAndPersist(next);
  };

  const handleSubmitAudit = () => {
    const auditStage = getStageByIndex(scenario, 0);
    const preview = scoreAuditStage(auditStage, session.auditAnswers);
    const next = submitAuditStage(scenario, session);
    updateAndPersist(
      next,
      `Stage 1 checked: ${preview.matchedCount} of ${preview.total} desk routes aligned.`
    );
  };

  const handleChooseBranch = (optionId) => {
    const next = applyBranchDecision(scenario, session, optionId);
    const latest = next.branchHistory[next.branchHistory.length - 1];
    updateAndPersist(
      next,
      latest
        ? `Decision recorded: ${latest.outcomeTitle}.`
        : 'Decision recorded.'
    );
  };

  const handleRevealHint = (hintKey) => {
    const next = revealHint(session, hintKey);
    updateAndPersist(next, 'Hint displayed with no penalty.');
  };

  return (
    <div className={`section dcs-page ${reducedMotion ? 'dcs-reduced-motion' : ''}`}>
      <div className="container dcs-container">
        <nav aria-label="Breadcrumb" className="dcs-breadcrumb">
          <Link to="/learn">{t('dischargeContinuitySimulator.backToLearn', 'All Civic Learning Tools')}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/learn/discharge-continuity-simulator">
            {t('dischargeContinuitySimulator.allScenarios', 'All Discharge Scenarios')}
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{scenario.slug}</span>
        </nav>

        <header className="dcs-hero">
          <div className="dcs-hero-top">
            <span className="dcs-pill">
              <Compass size={15} aria-hidden="true" /> Level: {scenario.level} · Untimed Practice
            </span>
            <div className="dcs-top-controls">
              <button
                type="button"
                className="btn btn-secondary dcs-btn-compact"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                <Sparkles size={15} aria-hidden="true" />{' '}
                {isPlainLanguage ? 'Plain Language: On' : 'Plain Language'}
              </button>
              <button
                type="button"
                className="btn btn-secondary dcs-btn-compact"
                onClick={handleRestart}
              >
                <RotateCcw size={15} aria-hidden="true" /> Restart
              </button>
            </div>
          </div>

          <h1 className="dcs-title">
            {isPlainLanguage && scenario.plainTitle ? scenario.plainTitle : scenario.title}
          </h1>
          <p className="dcs-subtitle">
            {isPlainLanguage && scenario.plainSummary ? scenario.plainSummary : scenario.summary}
          </p>

          <div className="dcs-notice-stack">
            <div className="dcs-alert dcs-alert--warning" role="note">
              <ShieldAlert size={18} aria-hidden="true" />
              <div>
                <strong>No Diagnosis or Treatment Advice:</strong>{' '}
                {isPlainLanguage ? PLAIN_NON_CLINICAL_BOUNDARY_NOTICE : NON_CLINICAL_BOUNDARY_NOTICE}
              </div>
            </div>
            <div className="dcs-alert dcs-alert--info" role="note">
              <BookOpen size={18} aria-hidden="true" />
              <div>
                <strong>Fictional Case:</strong> {scenario.fictionalNotice}
              </div>
            </div>
            {resumedFromSaved && (
              <div className="dcs-alert dcs-alert--ok" role="status">
                <span>Resumed from your consent-gated saved progress on this browser.</span>
              </div>
            )}
          </div>
        </header>

        <section className="dcs-card dcs-profile-card" aria-labelledby="dcs-profile-heading">
          <h2 id="dcs-profile-heading" className="dcs-section-title">
            Fictional Discharge Brief (Non-Clinical)
          </h2>
          <dl className="dcs-profile-grid">
            <div>
              <dt>Attendant (Fictional)</dt>
              <dd>{scenario.syntheticPatientProfile.attendantAlias}</dd>
            </div>
            <div>
              <dt>Patient (Fictional)</dt>
              <dd>{scenario.syntheticPatientProfile.patientAlias}</dd>
            </div>
            <div>
              <dt>Facility (Fictional)</dt>
              <dd>{scenario.syntheticPatientProfile.facilityName}</dd>
            </div>
            <div>
              <dt>Ward / Bay</dt>
              <dd>{scenario.syntheticPatientProfile.wardLabel}</dd>
            </div>
            <div>
              <dt>Mobility Need</dt>
              <dd>{scenario.syntheticPatientProfile.mobilityNeed}</dd>
            </div>
            <div>
              <dt>Entitlement Context</dt>
              <dd>{scenario.syntheticPatientProfile.entitlementContext}</dd>
            </div>
          </dl>
          <p className="dcs-muted-note">{scenario.syntheticPatientProfile.clinicalClearanceNote}</p>
        </section>

        <section className="dcs-toolbar" aria-label="Practice mode, progress, and local save controls">
          <div className="dcs-mode-group" role="group" aria-label="Simulation mode">
            <button
              type="button"
              className={`btn ${session.mode === GAME_MODES.GUIDED ? 'btn-primary' : 'btn-secondary'} dcs-btn-compact`}
              aria-pressed={session.mode === GAME_MODES.GUIDED}
              onClick={() => updateAndPersist(setGameMode(session, GAME_MODES.GUIDED), 'Switched to Guided mode.')}
            >
              Guided Mode
            </button>
            <button
              type="button"
              className={`btn ${session.mode === GAME_MODES.PRACTICE ? 'btn-primary' : 'btn-secondary'} dcs-btn-compact`}
              aria-pressed={session.mode === GAME_MODES.PRACTICE}
              onClick={() => updateAndPersist(setGameMode(session, GAME_MODES.PRACTICE), 'Switched to Practice mode.')}
            >
              Independent Practice
            </button>
          </div>

          <div className="dcs-save-group">
            <label className="dcs-checkbox-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleToggleConsent(e.target.checked)}
              />
              <span>Save progress with consent</span>
            </label>
            {consent && (
              <button
                type="button"
                className="btn btn-secondary dcs-btn-compact"
                onClick={handleDeleteSaved}
              >
                <Trash2 size={14} aria-hidden="true" /> Delete Saved
              </button>
            )}
          </div>
        </section>

        <nav aria-label="Scenario stages" className="dcs-stepper">
          {scenario.stages.map((st, idx) => {
            const unlocked =
              idx === 0 ||
              (idx === 1 && session.auditSubmitted) ||
              (idx === 2 && session.branchCompleted);
            const active = session.stageIndex === idx;
            return (
              <button
                key={st.id}
                type="button"
                disabled={!unlocked}
                aria-current={active ? 'step' : undefined}
                className={`dcs-step-btn ${active ? 'dcs-step-btn--active' : ''}`}
                onClick={() => updateAndPersist(advanceStage(scenario, session, idx))}
              >
                <span className="dcs-step-badge">{idx + 1}</span>
                <span>{isPlainLanguage && st.plainTitle ? st.plainTitle : st.title}</span>
              </button>
            );
          })}
        </nav>

        <div
          ref={stageFocusRef}
          tabIndex={-1}
          aria-label={`Active stage ${metrics.stageNumber} of ${metrics.totalStages}`}
        >
          {currentStage?.type === 'coordination_audit' && (
            <CoordinationChecklistStage
              stage={currentStage}
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onSelectTarget={handleSelectAuditTarget}
              onRevealHint={handleRevealHint}
              onSubmitAudit={handleSubmitAudit}
              onContinue={() => updateAndPersist(advanceStage(scenario, session, 1), 'Moved to Stage 2: Branching Decisions.')}
            />
          )}

          {currentStage?.type === 'branching' && (
            <BranchingHandoffStage
              stage={currentStage}
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onRevealHint={handleRevealHint}
              onChooseOption={handleChooseBranch}
              onContinueToDebrief={() => updateAndPersist(advanceStage(scenario, session, 2), 'Moved to Stage 3: Continuity Action Plan.')}
            />
          )}

          {currentStage?.type === 'debrief' && (
            <ContinuityDebriefPanel
              stage={currentStage}
              scenario={scenario}
              session={session}
              metrics={metrics}
              isPlainLanguage={isPlainLanguage}
              onChangeReflection={(val) => updateAndPersist(updateReflectionNote(session, val))}
              onRestart={handleRestart}
            />
          )}
        </div>

        <div className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        <SourceProvenancePanel
          scenario={scenario}
          sourceHealth={sourceHealth}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
        />
      </div>
    </div>
  );
}

export default function DischargeContinuitySimulatorPage(props) {
  const { slug } = useParams();
  if (slug) {
    return <DischargeContinuitySimulatorPlay slug={slug} {...props} />;
  }
  return <DischargeContinuitySimulatorIndex {...props} />;
}
