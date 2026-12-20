import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  ClipboardCheck,
  GitCompare,
  Landmark,
  Play,
  RotateCcw,
  Shield,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  applyRecordMatch,
  applySchemaMapping,
  applyStageDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  getOrderedMainStages,
  getStageById,
  INTEROP_DOMAINS,
  latestVerified,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  setGameMode,
  updatePracticeNote,
} from '../services/dataInteropQuestService.js';
import {
  clearAllDataInteropProgress,
  getDataInteropConsent,
  listSavedDataInteropProgress,
  loadDataInteropProgress,
  resetDataInteropProgress,
  saveDataInteropProgress,
  setDataInteropConsent,
} from '../services/dataInteropStorage.js';
import InteropBranchingStage from '../components/dataInterop/InteropBranchingStage.jsx';
import InteropDebriefPanel from '../components/dataInterop/InteropDebriefPanel.jsx';
import InteropProvenancePanel from '../components/dataInterop/InteropProvenancePanel.jsx';
import './DataInteropQuestPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function DomainIcon({ domain }) {
  if (domain === 'asset') return <Building2 size={16} aria-hidden="true" />;
  if (domain === 'project') return <Landmark size={16} aria-hidden="true" />;
  if (domain === 'service_request') return <ClipboardCheck size={16} aria-hidden="true" />;
  return <GitCompare size={16} aria-hidden="true" />;
}

export function DataInteropQuestIndex({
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

  const [domainFilter, setDomainFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getDataInteropConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedDataInteropProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getDataInteropConsent(storage, actorId));
    setSavedMap(listSavedDataInteropProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (domainFilter !== 'all' && sc.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.domain.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setDataInteropConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedDataInteropProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved Interoperability Quest progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllDataInteropProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved Data Interoperability Quest progress has been deleted.');
  };

  const handleResetSingle = (slug) => {
    resetDataInteropProgress(slug, { storage, actorId });
    setSavedMap(listSavedDataInteropProgress(scenarios, { storage, actorId }));
    setStatusNote(`Saved progress reset for level "${slug}".`);
  };

  return (
    <main className={`diq-page ${reducedMotion ? 'diq-reduced-motion' : ''}`}>
      <div className="diq-container">
        <nav className="diq-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn" className="diq-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('dataInteropQuest.backToLearn', 'All Civic Learning Tools')}</span>
          </Link>
        </nav>

        <header className="diq-hero">
          <div className="diq-hero-top">
            <span className="diq-pill">
              <GitCompare size={14} aria-hidden="true" />
              <span>
                {t('dataInteropQuest.badge', 'Data Interoperability · Untimed Practice')}
              </span>
            </span>
            <button
              type="button"
              className="diq-btn diq-btn--secondary"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Standard Technical Mode' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="diq-title">
            {isPlainLanguage
              ? t(
                  'dataInteropQuest.plainTitle',
                  'Match City Records Across Departments Without Personal Data'
                )
              : t(
                  'dataInteropQuest.title',
                  'Local Government Data Interoperability Quest: Match Records Across Departments'
                )}
          </h1>
          <p className="diq-subtitle">
            {isPlainLanguage
              ? t(
                  'dataInteropQuest.plainSubtitle',
                  'Practise matching fictional asset, project, and water-repair records across city offices, fixing mismatched columns, and checking trusted sources.'
                )
              : t(
                  'dataInteropQuest.subtitle',
                  'Match synthetic, non-personal identifiers for municipal assets, public works projects, and service requests across department systems. Learn schema mapping, provenance, and safe duplicate resolution.'
                )}
          </p>

          <div className="diq-notices">
            <div className="diq-notice diq-notice--synthetic">
              <strong>{t('dataInteropQuest.syntheticLabel', 'Synthetic Non-Personal Data:')}</strong>{' '}
              {NOT_LIVE_NOTICE}
            </div>
            <div className="diq-notice diq-notice--policy">
              <strong>{t('dataInteropQuest.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="diq-alert diq-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode Active:</strong> All synthetic asset, project, and service
                request matching levels work offline. External official links require an internet
                connection.
              </span>
            </div>
          )}
        </header>

        <section className="diq-card diq-consent-bar" aria-labelledby="diq-consent-heading">
          <div className="diq-consent-info">
            <Shield size={18} aria-hidden="true" />
            <div>
              <h2 id="diq-consent-heading" className="diq-subsection-title">
                {t('dataInteropQuest.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="diq-muted">
                Nothing is saved to this browser unless you explicitly opt in. Never enter Aadhaar,
                bank details, passwords, OTPs, or sensitive documents.
              </p>
            </div>
          </div>
          <div className="diq-consent-actions">
            {consent ? (
              <>
                <button
                  type="button"
                  className="diq-btn diq-btn--secondary"
                  onClick={() => handleConsentToggle(false)}
                >
                  Withdraw Consent &amp; Delete Saved Data
                </button>
                {Object.keys(savedMap).length > 0 && (
                  <button
                    type="button"
                    className="diq-btn diq-btn--danger"
                    onClick={handleClearAll}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Clear Saved Progress</span>
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="diq-btn diq-btn--primary"
                onClick={() => handleConsentToggle(true)}
              >
                Enable Progress Saving
              </button>
            )}
          </div>
        </section>

        {statusNote && (
          <div className="diq-status-banner" role="status" aria-live="polite">
            {statusNote}
          </div>
        )}

        {isLoading ? (
          <div className="diq-state-box" role="status" aria-busy="true">
            Loading synthetic interoperability levels...
          </div>
        ) : error ? (
          <div className="diq-state-box diq-state-box--error" role="alert">
            <p>Unable to load interoperability levels: {error}</p>
            {onRetry && (
              <button type="button" className="diq-btn diq-btn--primary" onClick={onRetry}>
                Retry Loading Levels
              </button>
            )}
          </div>
        ) : scenarios.length === 0 ? (
          <div className="diq-state-box" role="status">
            No interoperability quest levels are currently available.
          </div>
        ) : (
          <>
            <section className="diq-controls" aria-label="Filter interoperability levels">
              <div className="diq-filter-pills" role="group" aria-label="Filter by record entity type">
                {[
                  { id: 'all', label: 'All Record Types' },
                  { id: 'asset', label: 'Municipal Assets' },
                  { id: 'project', label: 'Public Projects' },
                  { id: 'service_request', label: 'Service Requests' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`diq-filter-btn ${domainFilter === tab.id ? 'is-active' : ''}`}
                    aria-pressed={domainFilter === tab.id}
                    onClick={() => setDomainFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="diq-search-wrap">
                <label htmlFor="diq-search" className="diq-sr-only">
                  Search interoperability levels
                </label>
                <input
                  id="diq-search"
                  type="search"
                  className="diq-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search assets, projects, tickets, schemas..."
                />
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="diq-state-box" role="status">
                No matching interoperability levels found for your filter.
              </div>
            ) : (
              <div className="diq-scenario-grid">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.slug];
                  const domainMeta = INTEROP_DOMAINS[sc.domain] || { label: sc.domain };
                  const titleText = isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title;
                  const summaryText = isPlainLanguage
                    ? sc.plainLanguageSummary || sc.summary
                    : sc.summary;

                  return (
                    <article key={sc.slug} className="diq-card diq-scenario-card">
                      <div className="diq-card-top">
                        <span className="diq-pill">
                          <DomainIcon domain={sc.domain} />
                          <span>
                            Level {sc.levelNumber} ·{' '}
                            {isPlainLanguage ? domainMeta.plainLabel : domainMeta.label}
                          </span>
                        </span>
                        <span className="diq-version-tag">
                          {sc.sourceVersion} · {sc.effectiveDate}
                        </span>
                      </div>

                      <h2 className="diq-card-title">{titleText}</h2>
                      <p className="diq-card-summary">{summaryText}</p>

                      <div className="diq-card-meta">
                        <span>
                          <strong>Jurisdiction:</strong> {sc.jurisdiction}
                        </span>
                        <span>
                          <strong>Last verified:</strong> {latestVerified(sc)}
                        </span>
                      </div>

                      {saved && (
                        <div className="diq-saved-pill" role="status">
                          {saved.completed
                            ? `Completed (${saved.score} practice pts)`
                            : `In progress (${saved.score} pts so far)`}
                        </div>
                      )}

                      <div className="diq-card-actions">
                        <Link
                          to={`/learn/data-interoperability-quest/${sc.slug}`}
                          className="diq-btn diq-btn--primary"
                        >
                          <Play size={15} aria-hidden="true" />
                          <span>
                            {saved ? (saved.completed ? 'Review Level' : 'Resume Level') : 'Start Level'}
                          </span>
                        </Link>
                        {saved && (
                          <button
                            type="button"
                            className="diq-btn diq-btn--secondary"
                            onClick={() => handleResetSingle(sc.slug)}
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export function DataInteropQuestScenario({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
  referenceDate,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const stageHeadingRef = useRef(null);
  const [prevKey, setPrevKey] = useState(`${scenario?.slug || 'none'}:${actorId}`);

  const initialLoad = useMemo(() => {
    if (!scenario) return { consentGranted: false, session: null, status: 'unavailable' };
    const loaded = loadDataInteropProgress(scenario, { storage, actorId });
    if (loaded.status === 'ready' && loaded.session) {
      return loaded;
    }
    return {
      ...loaded,
      session: createSessionState(scenario, GAME_MODES.PRACTICE),
    };
  }, [scenario, storage, actorId]);

  const [consent, setConsent] = useState(() => initialLoad.consentGranted);
  const [session, setSession] = useState(() => initialLoad.session);
  const [statusMessage, setStatusMessage] = useState(() =>
    initialLoad.status === 'corrupted'
      ? 'Saved progress snapshot was corrupted and has been safely reset.'
      : initialLoad.dataVersionChanged
        ? 'Scenario data version updated; your saved choices were migrated and re-scored cleanly.'
        : ''
  );

  const currentKey = `${scenario?.slug || 'none'}:${actorId}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    setConsent(initialLoad.consentGranted);
    setSession(initialLoad.session);
    setStatusMessage(
      initialLoad.status === 'corrupted'
        ? 'Saved progress snapshot was corrupted and has been safely reset.'
        : initialLoad.dataVersionChanged
          ? 'Scenario data version updated; your saved choices were migrated and re-scored cleanly.'
          : ''
    );
  }

  useEffect(() => {
    if (stageHeadingRef.current && typeof stageHeadingRef.current.focus === 'function') {
      stageHeadingRef.current.focus();
    }
  }, [session?.currentStageId, session?.completed]);

  const persistIfConsented = (nextSession, consentActive = consent) => {
    if (consentActive && scenario && nextSession) {
      saveDataInteropProgress(scenario, nextSession, { storage, actorId });
    }
  };

  if (isLoading) {
    return (
      <main className="diq-page">
        <div className="diq-container">
          <div className="diq-state-box" role="status" aria-busy="true">
            Loading synthetic interoperability level...
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="diq-page">
        <div className="diq-container">
          <div className="diq-state-box diq-state-box--error" role="alert">
            <p>Unable to load interoperability level: {error}</p>
            {onRetry && (
              <button type="button" className="diq-btn diq-btn--primary" onClick={onRetry}>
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
      <main className="diq-page">
        <div className="diq-container">
          <section className="diq-card diq-state-box" role="status">
            <AlertTriangle size={24} aria-hidden="true" />
            <h1>Quest Level Unavailable</h1>
            <p>The requested data interoperability level could not be found.</p>
            <Link to="/learn/data-interoperability-quest" className="diq-btn diq-btn--primary">
              Back to Interoperability Levels
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const orderedMainStages = getOrderedMainStages(scenario);
  const currentStage = session.completed
    ? null
    : getStageById(scenario, session.currentStageId) || orderedMainStages[0];
  const domainMeta = INTEROP_DOMAINS[scenario.domain] || { label: scenario.domain };

  const handleToggleConsent = (nextGranted) => {
    const res = setDataInteropConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveDataInteropProgress(scenario, session, { storage, actorId });
      setStatusMessage('Progress saving enabled. Your current progress is stored locally.');
    } else {
      setStatusMessage('Storage consent withdrawn and saved progress deleted.');
    }
  };

  const handleSelectMatch = (leftId, rightId) => {
    const next = applyRecordMatch(scenario, session, leftId, rightId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleSelectSchemaMapping = (mappingId, optionId) => {
    const next = applySchemaMapping(scenario, session, mappingId, optionId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleSelectOption = (stageId, optionId) => {
    const next = applyStageDecision(scenario, session, stageId, optionId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleAdvance = () => {
    const next = advanceStage(scenario, session);
    setSession(next);
    persistIfConsented(next);
  };

  const handleRevealHint = (stageId) => {
    const next = revealHint(scenario, session, stageId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleUpdatePracticeNote = (rawText) => {
    const next = updatePracticeNote(session, rawText);
    setSession(next);
    persistIfConsented(next);
  };

  const handleModeChange = (mode) => {
    const next = setGameMode(session, mode);
    setSession(next);
    persistIfConsented(next);
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, session.mode);
    setSession(fresh);
    if (consent) {
      resetDataInteropProgress(scenario.slug, { storage, actorId });
    }
    setStatusMessage('Level restarted cleanly.');
  };

  const titleText = isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title;
  const problemText = isPlainLanguage
    ? scenario.plainLanguageProblemStatement || scenario.problemStatement
    : scenario.problemStatement;

  return (
    <main className={`diq-page ${reducedMotion ? 'diq-reduced-motion' : ''}`}>
      <div className="diq-container">
        <nav className="diq-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn/data-interoperability-quest" className="diq-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('dataInteropQuest.allLevels', 'All Interoperability Levels')}</span>
          </Link>
        </nav>

        <header className="diq-hero">
          <div className="diq-hero-top">
            <span className="diq-pill">
              <DomainIcon domain={scenario.domain} />
              <span>
                Level {scenario.levelNumber} ·{' '}
                {isPlainLanguage ? domainMeta.plainLabel : domainMeta.label} · Untimed
              </span>
            </span>

            <div className="diq-hero-controls">
              <button
                type="button"
                className="diq-btn diq-btn--secondary"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                {isPlainLanguage ? 'Standard Mode' : 'Plain Language'}
              </button>
              <button type="button" className="diq-btn diq-btn--secondary" onClick={handleRestart}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          <h1 className="diq-title">{titleText}</h1>
          <p className="diq-subtitle">{problemText}</p>

          <div className="diq-notices">
            <div className="diq-notice diq-notice--synthetic">
              <strong>Synthetic Non-Personal Scenario:</strong> {scenario.fictionalNotice}
            </div>
            <div className="diq-notice diq-notice--policy">
              <strong>Non-Determination Policy:</strong> {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="diq-alert diq-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode:</strong> Playing synthetic scenario from local data. External
                official links are paused while offline.
              </span>
            </div>
          )}
        </header>

        <section className="diq-card diq-toolbar" aria-label="Session settings and progress storage">
          <div className="diq-progress-track" aria-label="Level progress">
            <span className="diq-progress-label">
              {session.completed
                ? 'Level Completed'
                : `Active Step: ${
                    currentStage?.isBranchOnly
                      ? 'Branch Recovery'
                      : `${currentStage?.order || 1} of ${orderedMainStages.length}`
                  }`}
            </span>
            <span className="diq-progress-score">
              Practice Points (non-competitive):{' '}
              <strong>
                {session.score} / {session.maxPossibleScore}
              </strong>
            </span>
          </div>

          <div className="diq-toolbar-right">
            <label htmlFor="diq-mode-select" className="diq-mode-label">
              Mode:
            </label>
            <select
              id="diq-mode-select"
              className="diq-select"
              value={session.mode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              <option value={GAME_MODES.PRACTICE}>Untimed Practice</option>
              <option value={GAME_MODES.GUIDED_REVIEW}>Guided Review</option>
            </select>

            {consent ? (
              <button
                type="button"
                className="diq-btn diq-btn--secondary"
                onClick={() => handleToggleConsent(false)}
              >
                Delete Saved &amp; Withdraw Consent
              </button>
            ) : (
              <button
                type="button"
                className="diq-btn diq-btn--primary"
                onClick={() => handleToggleConsent(true)}
              >
                Save Progress (Consent)
              </button>
            )}
          </div>
        </section>

        {statusMessage && (
          <div className="diq-status-banner" role="status" aria-live="polite">
            {statusMessage}
          </div>
        )}

        <div className="diq-workspace-stack">
          {session.completed ? (
            <InteropDebriefPanel
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              headingRef={stageHeadingRef}
              onRestart={handleRestart}
            />
          ) : (
            <InteropBranchingStage
              scenario={scenario}
              stage={currentStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              headingRef={stageHeadingRef}
              onSelectMatch={handleSelectMatch}
              onSelectSchemaMapping={handleSelectSchemaMapping}
              onSelectOption={handleSelectOption}
              onAdvance={handleAdvance}
              onRevealHint={handleRevealHint}
              onUpdatePracticeNote={handleUpdatePracticeNote}
            />
          )}

          <InteropProvenancePanel
            scenario={scenario}
            isPlainLanguage={isPlainLanguage}
            isOnline={isOnline}
            referenceDate={referenceDate}
          />
        </div>

        <footer className="diq-footer-note">
          <BookOpen size={15} aria-hidden="true" />
          <span>
            Schema {scenario.schemaVersion} · Data {scenario.dataVersion} · Untimed civic data
            interoperability practice.
          </span>
        </footer>
      </div>
    </main>
  );
}

export default function DataInteropQuestPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (slug) {
    const scenario = findScenario(slug, scenarios);
    return <DataInteropQuestScenario scenario={scenario} />;
  }

  return <DataInteropQuestIndex scenarios={scenarios} />;
}
