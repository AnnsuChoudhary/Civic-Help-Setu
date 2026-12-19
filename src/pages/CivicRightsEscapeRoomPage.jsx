import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  Compass,
  KeyRound,
  PauseCircle,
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
  applyBranchChoice,
  createSessionState,
  DOMAIN_META,
  EDUCATIONAL_DISCLAIMER,
  findEscapeScenario,
  getStageById,
  inspectClue,
  latestVerified,
  loadEscapeScenarios,
  NOT_LIVE_NOTICE,
  restartScenario,
  revealHint,
  summarizeSourceHealth,
  updateReflectionNote,
} from '../services/civicRightsEscapeService';
import {
  clearAllEscapeRoomProgress,
  getEscapeStorageConsent,
  listSavedEscapeRoomProgress,
  loadEscapeRoomProgress,
  resetEscapeRoomProgress,
  saveEscapeRoomProgress,
  setEscapeStorageConsent,
} from '../services/civicRightsEscapeStorage';
import EscapeEvidenceLocker from '../components/escapeRoom/EscapeEvidenceLocker';
import EscapeStageCard from '../components/escapeRoom/EscapeStageCard';
import EscapeDebriefPanel from '../components/escapeRoom/EscapeDebriefPanel';
import EscapeSourceProvenancePanel from '../components/escapeRoom/EscapeSourceProvenancePanel';
import './CivicRightsEscapeRoomPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CivicRightsEscapeRoomIndex({
  scenarios = [],
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  referenceDate,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [domainFilter, setDomainFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getEscapeStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedEscapeRoomProgress(scenarios, { storage, actorId })
  );
  const [statusMessage, setStatusMessage] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getEscapeStorageConsent(storage, actorId));
    setSavedMap(listSavedEscapeRoomProgress(scenarios, { storage, actorId }));
  }

  const availableScenarios = useMemo(
    () => scenarios.filter((sc) => sc.status !== 'unavailable' && sc.status !== 'archived'),
    [scenarios]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableScenarios.filter((sc) => {
      if (domainFilter !== 'all' && sc.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.plainLanguageTitle.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.plainLanguageSummary.toLowerCase().includes(q) ||
        sc.domainLabel.toLowerCase().includes(q)
      );
    });
  }, [availableScenarios, domainFilter, query]);

  const handleConsentToggle = (nextGranted) => {
    const res = setEscapeStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedEscapeRoomProgress(scenarios, { storage, actorId }));
    setStatusMessage(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile. Only fictional scenario progress is stored.'
        : 'Storage consent withdrawn and all saved escape room progress deleted from this device.'
    );
  };

  const handleDeleteAll = () => {
    clearAllEscapeRoomProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusMessage('All saved escape room progress and storage consent records have been deleted.');
  };

  const handleResetScenario = (scenarioId, title) => {
    resetEscapeRoomProgress(scenarioId, { storage, actorId });
    setSavedMap(listSavedEscapeRoomProgress(scenarios, { storage, actorId }));
    setStatusMessage(`Saved progress reset for "${title}".`);
  };

  return (
    <div className={`section ecr-page ${reducedMotion ? 'ecr-reduced-motion' : ''}`}>
      <div className="container ecr-container">
        <p className="ecr-breadcrumb">
          <Link to="/learn" className="ecr-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t('escapeRoom.backToLearn', 'All learning tools')}</span>
          </Link>
        </p>

        <header className="ecr-hero">
          <div className="ecr-hero-badges">
            <span className="ecr-pill ecr-pill-accent">
              <KeyRound size={14} aria-hidden="true" />
              <span>{t('escapeRoom.badge', 'Level 3 · Civic Rights Escape Room')}</span>
            </span>
            <span className="ecr-pill ecr-pill-neutral">
              {isPlainLanguage ? 'Untimed practice · Simple words' : 'Untimed · Non-competitive'}
            </span>
          </div>
          <h1>{t('escapeRoom.title', 'Civic Rights Escape Room: Identify the Correct Institution & Remedy')}</h1>
          <p className="ecr-subtitle">
            {isPlainLanguage
              ? 'Practice picking the right government office, consumer court, or complaint portal using fake stories. Never enter real ID or bank details.'
              : t(
                  'escapeRoom.subtitle',
                  'High-difficulty branching rooms spanning fictional service denial, records access, consumer disputes, and local infrastructure. Distinguish authorities and statutory remedies using verified references.'
                )}
          </p>
          <div className="ecr-hero-controls">
            <button
              type="button"
              className="btn btn-secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>
                {isPlainLanguage ? 'Standard Legal Terms' : 'Switch to Plain Language'}
              </span>
            </button>
          </div>
        </header>

        <div className="ecr-notice-stack">
          <div className="ecr-notice-box" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>{isPlainLanguage ? 'Fake Practice Stories Only:' : 'Synthetic Scenarios Only:'}</strong>{' '}
              {NOT_LIVE_NOTICE} Never enter real Aadhaar, PAN, credentials, OTPs, or financial details.
            </div>
          </div>
          <div className="ecr-disclaimer-box" role="note">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>{isPlainLanguage ? 'Not Official Advice:' : 'Boundary Notice:'}</strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>
          {!isOnline && (
            <div className="ecr-alert-banner is-warning" role="status" aria-live="polite">
              <WifiOff size={18} aria-hidden="true" />
              <div>
                <strong>Offline Mode:</strong> Bundled escape room scenarios work offline. External official portal links require internet connectivity.
              </div>
            </div>
          )}
        </div>

        <section className="ecr-card ecr-consent-card" aria-labelledby="ecr-consent-heading">
          <div className="ecr-consent-row">
            <div>
              <h2 id="ecr-consent-heading" className="ecr-h3">
                {isPlainLanguage ? 'Save Progress on This Device?' : 'Optional Progress Saving (Explicit Consent)'}
              </h2>
              <p className="ecr-muted">
                {consent
                  ? 'Consent granted: fictional room progress can be resumed locally on this device.'
                  : 'Saving is OFF by default. Enable consent only if you want to pause and resume rooms on this device (no personal data is stored).'}
              </p>
            </div>
            <div className="ecr-consent-actions">
              <label className="ecr-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleConsentToggle(e.target.checked)}
                />
                <span>{consent ? 'Progress saving enabled' : 'Allow local progress saving'}</span>
              </label>
              <button
                type="button"
                className="btn btn-secondary ecr-btn-sm"
                onClick={handleDeleteAll}
                disabled={!consent && Object.keys(savedMap).length === 0}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete All Saved Progress</span>
              </button>
            </div>
          </div>
          {statusMessage && (
            <p className="ecr-status-msg" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        <section className="ecr-card ecr-filter-bar" aria-label="Filter escape rooms">
          <div className="ecr-filter-controls">
            <div className="ecr-search-wrap">
              <label htmlFor="ecr-search-input" className="ecr-sr-label">
                Search escape rooms
              </label>
              <input
                id="ecr-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isPlainLanguage
                    ? 'Search rooms (ration, RTI, consumer, drain)...'
                    : 'Search by authority, domain, or remedy...'
                }
              />
            </div>
            <div className="ecr-domain-chips" role="group" aria-label="Filter by civic domain">
              <button
                type="button"
                className={`ecr-chip ${domainFilter === 'all' ? 'is-active' : ''}`}
                aria-pressed={domainFilter === 'all'}
                onClick={() => setDomainFilter('all')}
              >
                All Domains
              </button>
              {Object.entries(DOMAIN_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  className={`ecr-chip ${domainFilter === key ? 'is-active' : ''}`}
                  aria-pressed={domainFilter === key}
                  onClick={() => setDomainFilter(key)}
                >
                  {isPlainLanguage ? meta.plainLanguageLabel : meta.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {isLoading && (
          <section className="ecr-card ecr-state-card" role="status" aria-live="polite">
            <h2 className="ecr-h2">Loading Escape Rooms…</h2>
            <p className="ecr-muted">Preparing synthetic scenarios and statutory provenance records.</p>
          </section>
        )}

        {!isLoading && error && (
          <section className="ecr-card ecr-state-card is-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h2 className="ecr-h2">Could Not Load Escape Rooms</h2>
              <p>{error}</p>
            </div>
          </section>
        )}

        {!isLoading && !error && availableScenarios.length === 0 && (
          <section className="ecr-card ecr-state-card" role="status">
            <h2 className="ecr-h2">No Escape Rooms Available</h2>
            <p className="ecr-muted">
              No active fictional escape rooms are currently published in this environment.
            </p>
          </section>
        )}

        {!isLoading && !error && availableScenarios.length > 0 && filtered.length === 0 && (
          <section className="ecr-card ecr-state-card" role="status">
            <h2 className="ecr-h2">No Matching Escape Rooms</h2>
            <p className="ecr-muted">Try clearing your search or choosing "All Domains".</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setDomainFilter('all');
                setQuery('');
              }}
            >
              Reset Filters
            </button>
          </section>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <ul className="ecr-grid" aria-label="Available escape room scenarios">
            {filtered.map((sc) => {
              const saved = savedMap[sc.id];
              const sourceHealth = summarizeSourceHealth(sc, referenceDate);
              const domainLabel = isPlainLanguage ? sc.plainLanguageDomainLabel : sc.domainLabel;
              const title = isPlainLanguage ? sc.plainLanguageTitle : sc.title;
              const summary = isPlainLanguage ? sc.plainLanguageSummary : sc.summary;

              return (
                <li key={sc.id} className="ecr-card ecr-room-card">
                  <div className="ecr-card-badges">
                    <span className="ecr-pill ecr-pill-accent">{domainLabel}</span>
                    <span className="ecr-pill ecr-pill-neutral">{sc.difficultyLabel}</span>
                    <span className="ecr-pill ecr-pill-neutral">
                      <Clock size={13} aria-hidden="true" />
                      <span>~{sc.estimatedMinutes} min · Untimed</span>
                    </span>
                    {sourceHealth.hasWarnings && (
                      <span className="ecr-pill ecr-pill-warn">Source Warning</span>
                    )}
                  </div>

                  <h2 className="ecr-h2">
                    <Link to={`/learn/civic-rights-escape-room/${sc.slug}`}>{title}</Link>
                  </h2>
                  <p className="ecr-room-summary">{summary}</p>
                  <p className="ecr-muted">
                    <strong>Jurisdiction:</strong> {sc.jurisdiction}
                  </p>
                  <p className="ecr-muted">
                    <strong>Version:</strong> {sc.sourceVersion} · <strong>Effective:</strong>{' '}
                    {sc.effectiveDate} · <strong>Verified:</strong> {latestVerified(sc)}
                  </p>

                  {saved && (
                    <p className="ecr-saved-pill" role="status">
                      {saved.completed
                        ? 'Saved Progress: Completed (ready to review or replay)'
                        : `Saved Progress: ${saved.decisionHistory?.length || 0} decision(s) recorded`}
                    </p>
                  )}

                  <div className="ecr-room-actions">
                    <Link
                      to={`/learn/civic-rights-escape-room/${sc.slug}`}
                      className="btn btn-primary"
                    >
                      <Compass size={16} aria-hidden="true" />
                      <span>
                        {saved && !saved.completed
                          ? 'Resume Escape Room'
                          : saved?.completed
                            ? 'Review or Replay'
                            : 'Enter Escape Room'}
                      </span>
                    </Link>
                    {saved && (
                      <button
                        type="button"
                        className="btn btn-secondary ecr-btn-sm"
                        onClick={() => handleResetScenario(sc.id, title)}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>Reset Progress</span>
                      </button>
                    )}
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

export function CivicRightsEscapeRoomWorkspace({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  referenceDate,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';
  const headingRef = useRef(null);

  const scopeKey = `${actorId}:${scenario?.id || 'missing'}`;
  const [prevScope, setPrevScope] = useState(scopeKey);
  const [consent, setConsent] = useState(() => getEscapeStorageConsent(storage, actorId));
  const [sessionState, setSessionState] = useState(() => {
    if (!scenario) return null;
    const loaded = loadEscapeRoomProgress(scenario, { storage, actorId });
    return loaded.status === 'loaded' && loaded.session
      ? loaded.session
      : createSessionState(scenario);
  });
  const [storageFeedback, setStorageFeedback] = useState('');

  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    const nextConsent = getEscapeStorageConsent(storage, actorId);
    setConsent(nextConsent);
    if (scenario) {
      const loaded = loadEscapeRoomProgress(scenario, { storage, actorId });
      setSessionState(
        loaded.status === 'loaded' && loaded.session
          ? loaded.session
          : createSessionState(scenario)
      );
    } else {
      setSessionState(null);
    }
    setStorageFeedback('');
  }

  if (isLoading) {
    return (
      <div className="section ecr-page">
        <div className="container ecr-container">
          <div className="ecr-card ecr-state-card" role="status" aria-live="polite">
            <h1 className="ecr-h2">Loading Escape Room…</h1>
            <p className="ecr-muted">Loading fictional case clues and statutory references.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section ecr-page">
        <div className="container ecr-container">
          <div className="ecr-card ecr-state-card is-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h1 className="ecr-h2">Unable to Open Escape Room</h1>
              <p>{error}</p>
              <Link to="/learn/civic-rights-escape-room" className="btn btn-secondary">
                Back to all escape rooms
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="section ecr-page">
        <div className="container ecr-container">
          <div className="ecr-card ecr-state-card" role="status">
            <h1 className="ecr-h2">Escape Room Not Found</h1>
            <p className="ecr-muted">
              This practice room slug could not be found in the verified scenario catalog.
            </p>
            <Link to="/learn/civic-rights-escape-room" className="btn btn-primary">
              Browse all escape rooms
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (scenario.status === 'unavailable' || scenario.status === 'archived') {
    return (
      <div className="section ecr-page">
        <div className="container ecr-container">
          <div className="ecr-card ecr-state-card" role="status">
            <h1 className="ecr-h2">Escape Room Temporarily Unavailable</h1>
            <p className="ecr-muted">
              This room is currently archived or paused for reference verification.
            </p>
            <Link to="/learn/civic-rights-escape-room" className="btn btn-primary">
              Return to available rooms
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const persistIfConsented = (nextState, activeConsent = consent) => {
    if (activeConsent) {
      saveEscapeRoomProgress(scenario, nextState, { storage, actorId });
    }
  };

  const handleInspectClue = (clueId) => {
    const next = inspectClue(sessionState, clueId);
    setSessionState(next);
    persistIfConsented(next);
  };

  const handleRevealHint = () => {
    const next = revealHint(scenario, sessionState);
    setSessionState(next);
    persistIfConsented(next);
  };

  const handleSelectOption = (optionId) => {
    const next = applyBranchChoice(scenario, sessionState, optionId);
    setSessionState(next);
    persistIfConsented(next);
  };

  const handleAdvance = () => {
    const next = advanceStage(scenario, sessionState);
    setSessionState(next);
    persistIfConsented(next);
  };

  const handleRestart = () => {
    const fresh = restartScenario(scenario);
    setSessionState(fresh);
    if (consent) {
      resetEscapeRoomProgress(scenario.id, { storage, actorId });
    }
    setStorageFeedback('Room restarted from Door 1.');
  };

  const handleToggleConsent = (nextGranted) => {
    const res = setEscapeStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveEscapeRoomProgress(scenario, sessionState, { storage, actorId });
      setStorageFeedback('Progress saving enabled. Your current door is saved locally.');
    } else {
      setStorageFeedback('Consent withdrawn and saved progress deleted from this device.');
    }
  };

  const handleDeleteSaved = () => {
    resetEscapeRoomProgress(scenario.id, { storage, actorId });
    setStorageFeedback('Saved progress for this room deleted.');
  };

  const handleUpdateReflectionNote = (noteText) => {
    const result = updateReflectionNote(sessionState, noteText);
    if (result.accepted) {
      setSessionState(result.state);
      persistIfConsented(result.state);
      setStorageFeedback('Study note updated safely.');
    }
    return result;
  };

  const currentStage = getStageById(scenario, sessionState?.currentStageId);
  const title = isPlainLanguage ? scenario.plainLanguageTitle : scenario.title;
  const subtitle = isPlainLanguage ? scenario.plainLanguageSubtitle : scenario.subtitle;
  const progressRatio = currentStage
    ? Math.min(100, Math.round((currentStage.stepNumber / (currentStage.totalMainSteps || 4)) * 100))
    : 0;

  return (
    <div className={`section ecr-page ${reducedMotion ? 'ecr-reduced-motion' : ''}`}>
      <div className="container ecr-container">
        <nav aria-label="Breadcrumb" className="ecr-breadcrumb-bar">
          <Link to="/learn/civic-rights-escape-room" className="ecr-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t('escapeRoom.backToRooms', 'All Escape Rooms')}</span>
          </Link>
          <div className="ecr-hero-controls">
            <button
              type="button"
              className="btn btn-secondary ecr-btn-sm"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Standard Terms' : 'Plain Language'}</span>
            </button>
            <button type="button" className="btn btn-secondary ecr-btn-sm" onClick={handleRestart}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Restart Room</span>
            </button>
          </div>
        </nav>

        <header className="ecr-hero">
          <div className="ecr-hero-badges">
            <span className="ecr-pill ecr-pill-accent">
              {isPlainLanguage ? scenario.plainLanguageDomainLabel : scenario.domainLabel}
            </span>
            <span className="ecr-pill ecr-pill-neutral">{scenario.difficultyLabel}</span>
            <span className="ecr-pill ecr-pill-neutral">
              <BookOpen size={14} aria-hidden="true" />
              <span>{scenario.fictionalProfile?.caseCode}</span>
            </span>
          </div>
          <h1>{title}</h1>
          <p className="ecr-subtitle">{subtitle}</p>

          <div className="ecr-progress-wrap" aria-label="Room progress">
            <div className="ecr-progress-labels">
              <span>
                {sessionState?.completed
                  ? 'Completed'
                  : `Door ${currentStage?.stepNumber || 1} of ${currentStage?.totalMainSteps || 4}`}
              </span>
              <span>{progressRatio}%</span>
            </div>
            <div className="ecr-progress-track" role="progressbar" aria-valuenow={progressRatio} aria-valuemin={0} aria-valuemax={100}>
              <div className="ecr-progress-fill" style={{ width: `${progressRatio}%` }} />
            </div>
          </div>
        </header>

        <div className="ecr-notice-stack">
          <div className="ecr-notice-box" role="note">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>Fictional Practice Fixture:</strong> {scenario.fictionalNotice}
            </div>
          </div>
          <div className="ecr-disclaimer-box" role="note">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Practice Boundary:</strong> {scenario.educationalDisclaimer}
            </div>
          </div>
          {!isOnline && (
            <div className="ecr-alert-banner is-warning" role="status" aria-live="polite">
              <WifiOff size={18} aria-hidden="true" />
              <div>
                <strong>Offline Mode:</strong> You can complete all doors offline. External portal links require a network connection.
              </div>
            </div>
          )}
        </div>

        <section className="ecr-card ecr-resume-bar" aria-label="Pause and resume progress controls">
          <div className="ecr-consent-row">
            <div className="ecr-resume-info">
              <PauseCircle size={18} aria-hidden="true" />
              <span>
                {consent
                  ? 'Progress saving is ON: leave anytime and resume from this door on this device.'
                  : 'Progress saving is OFF: nothing is saved unless you check the consent box.'}
              </span>
            </div>
            <div className="ecr-consent-actions">
              <label className="ecr-consent-toggle">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => handleToggleConsent(e.target.checked)}
                />
                <span>Save progress on this device</span>
              </label>
              {consent && (
                <button
                  type="button"
                  className="btn btn-secondary ecr-btn-sm"
                  onClick={handleDeleteSaved}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Delete Saved</span>
                </button>
              )}
            </div>
          </div>
          {storageFeedback && (
            <p className="ecr-status-msg" role="status" aria-live="polite">
              {storageFeedback}
            </p>
          )}
        </section>

        <div className="ecr-workspace-grid">
          <main className="ecr-main-col">
            {sessionState?.completed ? (
              <EscapeDebriefPanel
                scenario={scenario}
                stage={currentStage}
                sessionState={sessionState}
                isPlainLanguage={isPlainLanguage}
                headingRef={headingRef}
                onRestart={handleRestart}
                onUpdateReflectionNote={handleUpdateReflectionNote}
              />
            ) : (
              <EscapeStageCard
                scenario={scenario}
                stage={currentStage}
                sessionState={sessionState}
                isPlainLanguage={isPlainLanguage}
                headingRef={headingRef}
                onSelectOption={handleSelectOption}
                onRevealHint={handleRevealHint}
                onAdvance={handleAdvance}
              />
            )}
          </main>

          <div className="ecr-side-col">
            <EscapeEvidenceLocker
              scenario={scenario}
              inspectedClueIds={sessionState?.inspectedClueIds || []}
              recommendedClueIds={currentStage?.recommendedClueIds || []}
              isPlainLanguage={isPlainLanguage}
              onInspectClue={handleInspectClue}
            />
            <EscapeSourceProvenancePanel
              scenario={scenario}
              isPlainLanguage={isPlainLanguage}
              referenceDate={referenceDate}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CivicRightsEscapeRoomPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadEscapeScenarios(), []);

  if (!slug) {
    return <CivicRightsEscapeRoomIndex scenarios={scenarios} />;
  }

  const scenario = findEscapeScenario(slug, scenarios);
  return <CivicRightsEscapeRoomWorkspace scenario={scenario} />;
}
