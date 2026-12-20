import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Droplets,
  Leaf,
  Play,
  RotateCcw,
  Shield,
  Trash2,
  Volume2,
  WifiOff,
  Wind,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  advanceStage,
  applyStageDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  getOrderedMainStages,
  getStageById,
  latestVerified,
  loadScenarios,
  NOT_LIVE_NOTICE,
  OBSERVATION_DOMAINS,
  revealHint,
  setGameMode,
  toggleHealthClaimGuard,
  toggleMetadataChecklistItem,
  updateFieldNote,
} from '../services/pollutionEvidenceQuestService.js';
import {
  clearAllPollutionQuestProgress,
  getPollutionQuestConsent,
  listSavedPollutionQuestProgress,
  loadPollutionQuestProgress,
  resetPollutionQuestProgress,
  savePollutionQuestProgress,
  setPollutionQuestConsent,
} from '../services/pollutionEvidenceStorage.js';
import ObservationInspector from '../components/pollutionQuest/ObservationInspector.jsx';
import QuestBranchingStage from '../components/pollutionQuest/QuestBranchingStage.jsx';
import QuestDebriefPanel from '../components/pollutionQuest/QuestDebriefPanel.jsx';
import SourceProvenancePanel from '../components/pollutionQuest/SourceProvenancePanel.jsx';
import './PollutionEvidenceQuestPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function DomainIcon({ domain }) {
  if (domain === 'air') return <Wind size={16} aria-hidden="true" />;
  if (domain === 'water') return <Droplets size={16} aria-hidden="true" />;
  if (domain === 'noise') return <Volume2 size={16} aria-hidden="true" />;
  return <Leaf size={16} aria-hidden="true" />;
}

export function PollutionEvidenceQuestIndex({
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
  const [consent, setConsent] = useState(() => getPollutionQuestConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedPollutionQuestProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getPollutionQuestConsent(storage, actorId));
    setSavedMap(listSavedPollutionQuestProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (domainFilter !== 'all' && sc.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.domain.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setPollutionQuestConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedPollutionQuestProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved Pollution Quest progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllPollutionQuestProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved Pollution Evidence Quest progress has been deleted.');
  };

  const handleResetSingle = (slug) => {
    resetPollutionQuestProgress(slug, { storage, actorId });
    setSavedMap(listSavedPollutionQuestProgress(scenarios, { storage, actorId }));
    setStatusNote(`Saved progress reset for scenario "${slug}".`);
  };

  return (
    <main className={`peq-page ${reducedMotion ? 'peq-reduced-motion' : ''}`}>
      <div className="peq-container">
        <nav className="peq-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn" className="peq-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('pollutionQuest.backToLearn', 'All Civic Learning Tools')}</span>
          </Link>
        </nav>

        <header className="peq-hero">
          <div className="peq-hero-top">
            <span className="peq-pill">
              <Leaf size={14} aria-hidden="true" />
              <span>{t('pollutionQuest.badge', 'Citizen Science · Untimed Practice')}</span>
            </span>
            <button
              type="button"
              className="peq-btn peq-btn--secondary"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Standard Technical Mode' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="peq-title">
            {isPlainLanguage
              ? t(
                  'pollutionQuest.plainTitle',
                  'Pollution Evidence Quest: Check Air, Water & Noise Clues Before Reporting'
                )
              : t(
                  'pollutionQuest.title',
                  'Citizen Science Pollution Evidence Quest: Validate Observations Before Reporting'
                )}
          </h1>
          <p className="peq-subtitle">
            {isPlainLanguage
              ? t(
                  'pollutionQuest.plainSubtitle',
                  'Practise spotting uncalibrated meters, skewed sampling spots, missing details, and unproven health claims using fictional data.'
                )
              : t(
                  'pollutionQuest.subtitle',
                  'Inspect synthetic air, water, and noise observations to catch calibration gaps, sampling bias, and missing metadata—with zero unsupported health conclusions.'
                )}
          </p>

          <div className="peq-notices">
            <div className="peq-notice peq-notice--synthetic">
              <strong>{t('pollutionQuest.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {NOT_LIVE_NOTICE}
            </div>
            <div className="peq-notice peq-notice--policy">
              <strong>{t('pollutionQuest.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="peq-alert peq-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode Active:</strong> All synthetic air, water, and noise scenarios work
                offline. External official reference links require an internet connection.
              </span>
            </div>
          )}
        </header>

        <section className="peq-card peq-consent-bar" aria-labelledby="peq-consent-heading">
          <div className="peq-consent-info">
            <Shield size={18} aria-hidden="true" />
            <div>
              <h2 id="peq-consent-heading" className="peq-subsection-title">
                {t('pollutionQuest.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="peq-muted">
                Nothing is saved to this browser unless you opt in. No identity documents, OTPs,
                passwords, or financial details are ever requested or stored.
              </p>
            </div>
          </div>
          <div className="peq-consent-actions">
            {consent ? (
              <>
                <button
                  type="button"
                  className="peq-btn peq-btn--secondary"
                  onClick={() => handleConsentToggle(false)}
                >
                  Withdraw Consent & Delete Saved Data
                </button>
                {Object.keys(savedMap).length > 0 && (
                  <button
                    type="button"
                    className="peq-btn peq-btn--danger"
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
                className="peq-btn peq-btn--primary"
                onClick={() => handleConsentToggle(true)}
              >
                Enable Progress Saving
              </button>
            )}
          </div>
        </section>

        {statusNote && (
          <div className="peq-status-banner" role="status" aria-live="polite">
            {statusNote}
          </div>
        )}

        {isLoading ? (
          <div className="peq-state-box" role="status" aria-busy="true">
            Loading synthetic pollution evidence quests...
          </div>
        ) : error ? (
          <div className="peq-state-box peq-state-box--error" role="alert">
            <p>Unable to load pollution evidence quests: {error}</p>
            {onRetry && (
              <button type="button" className="peq-btn peq-btn--primary" onClick={onRetry}>
                Retry Loading Quests
              </button>
            )}
          </div>
        ) : scenarios.length === 0 ? (
          <div className="peq-state-box" role="status">
            No pollution evidence scenarios are currently available.
          </div>
        ) : (
          <>
            <section className="peq-controls" aria-label="Filter quests">
              <div className="peq-filter-pills" role="group" aria-label="Filter by observation domain">
                {[
                  { id: 'all', label: 'All Domains' },
                  { id: 'air', label: 'Air Quality' },
                  { id: 'water', label: 'Water Quality' },
                  { id: 'noise', label: 'Acoustic / Noise' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`peq-filter-btn ${domainFilter === tab.id ? 'is-active' : ''}`}
                    aria-pressed={domainFilter === tab.id}
                    onClick={() => setDomainFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="peq-search-wrap">
                <label htmlFor="peq-search" className="peq-sr-only">
                  Search scenarios
                </label>
                <input
                  id="peq-search"
                  type="search"
                  className="peq-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search air, water, noise, calibration..."
                />
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="peq-state-box" role="status">
                No matching scenarios found for your filter.
              </div>
            ) : (
              <div className="peq-scenario-grid">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.slug];
                  const domainMeta = OBSERVATION_DOMAINS[sc.domain] || { label: sc.domain };
                  const titleText = isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title;
                  const summaryText = isPlainLanguage
                    ? sc.plainLanguageSummary || sc.summary
                    : sc.summary;

                  return (
                    <article key={sc.slug} className="peq-card peq-scenario-card">
                      <div className="peq-card-top">
                        <span className="peq-pill">
                          <DomainIcon domain={sc.domain} />
                          <span>
                            Level {sc.levelNumber} · {isPlainLanguage ? domainMeta.plainLabel : domainMeta.label}
                          </span>
                        </span>
                        <span className="peq-version-tag">
                          {sc.sourceVersion} · {sc.effectiveDate}
                        </span>
                      </div>

                      <h2 className="peq-card-title">{titleText}</h2>
                      <p className="peq-card-summary">{summaryText}</p>

                      <div className="peq-card-meta">
                        <span>
                          <strong>Jurisdiction:</strong> {sc.jurisdiction}
                        </span>
                        <span>
                          <strong>Last verified:</strong> {latestVerified(sc)}
                        </span>
                      </div>

                      {saved && (
                        <div className="peq-saved-pill" role="status">
                          {saved.completed
                            ? `Completed (${saved.score} practice pts)`
                            : `In progress (${saved.score} pts so far)`}
                        </div>
                      )}

                      <div className="peq-card-actions">
                        <Link
                          to={`/learn/pollution-evidence-quest/${sc.slug}`}
                          className="peq-btn peq-btn--primary"
                        >
                          <Play size={15} aria-hidden="true" />
                          <span>{saved ? (saved.completed ? 'Review Quest' : 'Resume Quest') : 'Start Quest'}</span>
                        </Link>
                        {saved && (
                          <button
                            type="button"
                            className="peq-btn peq-btn--secondary"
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

export function PollutionEvidenceQuestScenario({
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
  const [prevKey, setPrevKey] = useState(`${scenario?.slug || 'none'}:${actorId}`);

  const initialLoad = useMemo(() => {
    if (!scenario) return { consentGranted: false, session: null, status: 'unavailable' };
    const loaded = loadPollutionQuestProgress(scenario, { storage, actorId });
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
  const [statusMessage, setStatusMessage] = useState('');

  const currentKey = `${scenario?.slug || 'none'}:${actorId}`;
  if (prevKey !== currentKey) {
    setPrevKey(currentKey);
    setConsent(initialLoad.consentGranted);
    setSession(initialLoad.session);
    setStatusMessage('');
  }

  useEffect(() => {
    if (stageHeadingRef.current && typeof stageHeadingRef.current.focus === 'function') {
      stageHeadingRef.current.focus();
    }
  }, [session?.currentStageId, session?.completed]);

  const persistIfConsented = (nextSession, consentActive = consent) => {
    if (consentActive && scenario && nextSession) {
      savePollutionQuestProgress(scenario, nextSession, { storage, actorId });
    }
  };

  if (isLoading) {
    return (
      <main className="peq-page">
        <div className="peq-container">
          <div className="peq-state-box" role="status" aria-busy="true">
            Loading synthetic pollution scenario...
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="peq-page">
        <div className="peq-container">
          <div className="peq-state-box peq-state-box--error" role="alert">
            <p>Unable to load scenario: {error}</p>
            {onRetry && (
              <button type="button" className="peq-btn peq-btn--primary" onClick={onRetry}>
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
      <main className="peq-page">
        <div className="peq-container">
          <section className="peq-card peq-state-box" role="status">
            <AlertTriangle size={24} aria-hidden="true" />
            <h1>Quest Unavailable</h1>
            <p>The requested pollution evidence quest could not be found.</p>
            <Link to="/learn/pollution-evidence-quest" className="peq-btn peq-btn--primary">
              Back to Pollution Evidence Quests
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
  const domainMeta = OBSERVATION_DOMAINS[scenario.domain] || { label: scenario.domain };

  const handleToggleConsent = (nextGranted) => {
    const res = setPollutionQuestConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      savePollutionQuestProgress(scenario, session, { storage, actorId });
      setStatusMessage('Progress saving enabled. Your current progress is stored locally.');
    } else {
      setStatusMessage('Storage consent withdrawn and saved progress deleted.');
    }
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

  const handleToggleMetadata = (stageId, itemId) => {
    const next = toggleMetadataChecklistItem(session, stageId, itemId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleToggleHealthGuard = (stageId, claimId) => {
    const next = toggleHealthClaimGuard(session, stageId, claimId);
    setSession(next);
    persistIfConsented(next);
  };

  const handleUpdateFieldNote = (rawText) => {
    const next = updateFieldNote(session, rawText);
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
      resetPollutionQuestProgress(scenario.slug, { storage, actorId });
    }
    setStatusMessage('Quest restarted cleanly.');
  };

  const titleText = isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title;
  const problemText = isPlainLanguage
    ? scenario.plainLanguageProblemStatement || scenario.problemStatement
    : scenario.problemStatement;

  return (
    <main className={`peq-page ${reducedMotion ? 'peq-reduced-motion' : ''}`}>
      <div className="peq-container">
        <nav className="peq-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn/pollution-evidence-quest" className="peq-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('pollutionQuest.allQuests', 'All Pollution Evidence Quests')}</span>
          </Link>
        </nav>

        <header className="peq-hero">
          <div className="peq-hero-top">
            <span className="peq-pill">
              <DomainIcon domain={scenario.domain} />
              <span>
                Level {scenario.levelNumber} · {isPlainLanguage ? domainMeta.plainLabel : domainMeta.label} · Untimed
              </span>
            </span>

            <div className="peq-hero-controls">
              <button
                type="button"
                className="peq-btn peq-btn--secondary"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                {isPlainLanguage ? 'Standard Mode' : 'Plain Language'}
              </button>
              <button
                type="button"
                className="peq-btn peq-btn--secondary"
                onClick={handleRestart}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          <h1 className="peq-title">{titleText}</h1>
          <p className="peq-subtitle">{problemText}</p>

          <div className="peq-notices">
            <div className="peq-notice peq-notice--synthetic">
              <strong>Synthetic Scenario Notice:</strong> {scenario.fictionalNotice}
            </div>
            <div className="peq-notice peq-notice--policy">
              <strong>Non-Determination Policy:</strong> {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="peq-alert peq-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode:</strong> Playing synthetic scenario from local data. External
                references are paused while offline.
              </span>
            </div>
          )}
        </header>

        <section className="peq-card peq-toolbar" aria-label="Session settings and progress storage">
          <div className="peq-progress-track" aria-label="Quest progress">
            <span className="peq-progress-label">
              {session.completed
                ? 'Quest Completed'
                : `Active Step: ${currentStage?.isBranchOnly ? 'Follow-up Check' : `${currentStage?.order || 1} of ${orderedMainStages.length}`}`}
            </span>
            <span className="peq-progress-score">
              Practice Points (non-competitive): <strong>{session.score} / {session.maxPossibleScore}</strong>
            </span>
          </div>

          <div className="peq-toolbar-right">
            <label htmlFor="peq-mode-select" className="peq-mode-label">
              Mode:
            </label>
            <select
              id="peq-mode-select"
              className="peq-select"
              value={session.mode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              <option value={GAME_MODES.PRACTICE}>Untimed Practice</option>
              <option value={GAME_MODES.GUIDED_REVIEW}>Guided Review</option>
            </select>

            {consent ? (
              <button
                type="button"
                className="peq-btn peq-btn--secondary"
                onClick={() => handleToggleConsent(false)}
              >
                Delete Saved & Withdraw Consent
              </button>
            ) : (
              <button
                type="button"
                className="peq-btn peq-btn--primary"
                onClick={() => handleToggleConsent(true)}
              >
                Save Progress (Consent)
              </button>
            )}
          </div>
        </section>

        {statusMessage && (
          <div className="peq-status-banner" role="status" aria-live="polite">
            {statusMessage}
          </div>
        )}

        <div className="peq-workspace-stack">
          <ObservationInspector scenario={scenario} isPlainLanguage={isPlainLanguage} />

          {session.completed ? (
            <QuestDebriefPanel
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              headingRef={stageHeadingRef}
              onRestart={handleRestart}
            />
          ) : (
            <QuestBranchingStage
              stage={currentStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              headingRef={stageHeadingRef}
              onSelectOption={handleSelectOption}
              onAdvance={handleAdvance}
              onRevealHint={handleRevealHint}
              onToggleMetadata={handleToggleMetadata}
              onToggleHealthGuard={handleToggleHealthGuard}
              onUpdateFieldNote={handleUpdateFieldNote}
            />
          )}

          <SourceProvenancePanel
            scenario={scenario}
            isPlainLanguage={isPlainLanguage}
            isOnline={isOnline}
          />
        </div>

        <footer className="peq-footer-note">
          <BookOpen size={15} aria-hidden="true" />
          <span>
            Schema {scenario.schemaVersion} · Data {scenario.dataVersion} · Untimed civic-science
            literacy exercise.
          </span>
        </footer>
      </div>
    </main>
  );
}

export default function PollutionEvidenceQuestPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (slug) {
    const scenario = findScenario(slug, scenarios);
    return <PollutionEvidenceQuestScenario scenario={scenario} />;
  }

  return <PollutionEvidenceQuestIndex scenarios={scenarios} />;
}
