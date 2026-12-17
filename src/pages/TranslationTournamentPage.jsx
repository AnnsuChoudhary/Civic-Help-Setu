import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Languages,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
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
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  goToPreviousStage,
  LEVEL_METADATA,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  selectClauseCorrection,
  setGameMode,
  toggleChecklistItem,
  toggleClauseInspection,
  toggleUnsafeShortcutFlag,
  TRANSLATION_HAZARD_TYPES,
  updateReviewerNote,
} from '../services/translationTournamentService.js';
import {
  clearAllTournamentProgress,
  getTournamentStorageConsent,
  listSavedTournamentProgress,
  loadTournamentProgress,
  resetTournamentProgress,
  saveTournamentProgress,
  setTournamentStorageConsent,
} from '../services/translationTournamentStorage.js';
import NoticeComparisonBoard from '../components/translationTournament/NoticeComparisonBoard.jsx';
import TournamentBranchingStage from '../components/translationTournament/TournamentBranchingStage.jsx';
import TournamentDebriefPanel from '../components/translationTournament/TournamentDebriefPanel.jsx';
import SourceProvenancePanel from '../components/translationTournament/SourceProvenancePanel.jsx';
import './TranslationTournamentPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function TranslationTournamentIndex({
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

  const [hazardFilter, setHazardFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getTournamentStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedTournamentProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getTournamentStorageConsent(storage, actorId));
    setSavedMap(listSavedTournamentProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (hazardFilter !== 'all' && sc.hazardType !== hazardFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.hazardType.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q)
      );
    });
  }, [hazardFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setTournamentStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedTournamentProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved Translation Tournament progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllTournamentProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved Civic Translation Quality Tournament progress has been deleted.');
  };

  const handleResetSingle = (slug) => {
    resetTournamentProgress(slug, { storage, actorId });
    setSavedMap(listSavedTournamentProgress(scenarios, { storage, actorId }));
    setStatusNote(`Saved progress reset for scenario "${slug}".`);
  };

  return (
    <main className={`tqt-page ${reducedMotion ? 'tqt-reduced-motion' : ''}`}>
      <div className="tqt-container">
        <nav className="tqt-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn" className="tqt-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('translationTournament.backToLearn', 'All Civic Learning Tools')}</span>
          </Link>
        </nav>

        <header className="tqt-hero">
          <div className="tqt-hero-top">
            <span className="tqt-pill">
              <Languages size={14} aria-hidden="true" />
              <span>
                {t(
                  'translationTournament.badge',
                  'Translation Review Game · Untimed Practice'
                )}
              </span>
            </span>
            <button
              type="button"
              className="tqt-btn tqt-btn--secondary"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Standard Technical Mode' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="tqt-title">
            {isPlainLanguage
              ? t(
                  'translationTournament.plainTitle',
                  'Civic Translation Quality Check: Spot Meaning Lost Across Languages'
                )
              : t(
                  'translationTournament.title',
                  'Civic Translation Quality Tournament: Detect Meaning Lost Across Languages'
                )}
          </h1>
          <p className="tqt-subtitle">
            {isPlainLanguage
              ? t(
                  'translationTournament.plainSubtitle',
                  'Compare official notices against computer-translated drafts to catch dangerous wording flips and send clear fixes for human review.'
                )
              : t(
                  'translationTournament.subtitle',
                  'Compare machine-translated fictional civic notices against approved source text, identify dangerous ambiguity or dropped negations, and compile cited corrections for human review.'
                )}
          </p>

          <div className="tqt-notices">
            <div className="tqt-notice tqt-notice--synthetic">
              <strong>
                {t('translationTournament.syntheticLabel', 'Synthetic Practice Only:')}
              </strong>{' '}
              {NOT_LIVE_NOTICE}
            </div>
            <div className="tqt-notice tqt-notice--policy">
              <strong>
                {t('translationTournament.disclaimerLabel', 'Non-Determination Policy:')}
              </strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="tqt-alert tqt-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode Active:</strong> Synthetic translation scenarios remain playable
                offline. External official reference links require internet connectivity.
              </span>
            </div>
          )}
        </header>

        <section className="tqt-card tqt-consent-card" aria-labelledby="tqt-consent-heading">
          <div className="tqt-consent-row">
            <div>
              <h2 id="tqt-consent-heading" className="tqt-section-title">
                <Shield size={17} aria-hidden="true" />{' '}
                {t('translationTournament.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="tqt-muted">
                {consent
                  ? 'Local progress saving is enabled for your active profile. Nothing is sent to any server.'
                  : 'Progress is NOT stored on this device unless you opt in below. You can withdraw consent and delete saved data at any time.'}
              </p>
            </div>
            <div className="tqt-consent-actions">
              {!consent ? (
                <button
                  type="button"
                  className="tqt-btn tqt-btn--primary"
                  onClick={() => handleConsentToggle(true)}
                >
                  Enable Local Progress Saving
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="tqt-btn tqt-btn--secondary"
                    onClick={() => handleConsentToggle(false)}
                  >
                    Withdraw Consent & Delete Data
                  </button>
                  <button
                    type="button"
                    className="tqt-btn tqt-btn--danger"
                    onClick={handleClearAll}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Delete All Progress</span>
                  </button>
                </>
              )}
            </div>
          </div>
          {statusNote && (
            <p className="tqt-status-live" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        <section className="tqt-controls" aria-label="Filter translation tournament scenarios">
          <div className="tqt-filter-pills" role="group" aria-label="Filter by translation hazard">
            <button
              type="button"
              className={`tqt-filter-btn ${hazardFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setHazardFilter('all')}
              aria-pressed={hazardFilter === 'all'}
            >
              All Hazards ({scenarios.length})
            </button>
            {Object.values(TRANSLATION_HAZARD_TYPES).map((hz) => (
              <button
                key={hz.id}
                type="button"
                className={`tqt-filter-btn ${hazardFilter === hz.id ? 'is-active' : ''}`}
                onClick={() => setHazardFilter(hz.id)}
                aria-pressed={hazardFilter === hz.id}
              >
                {isPlainLanguage ? hz.plainLabel : hz.label}
              </button>
            ))}
          </div>

          <div className="tqt-search-box">
            <label htmlFor="tqt-search-input" className="tqt-sr-only">
              Search translation scenarios
            </label>
            <input
              id="tqt-search-input"
              type="search"
              className="tqt-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notice, hazard, or jurisdiction..."
            />
          </div>
        </section>

        {isLoading ? (
          <section className="tqt-card tqt-state" role="status" aria-live="polite">
            <p>Loading synthetic Civic Translation Quality Tournament scenarios...</p>
          </section>
        ) : error ? (
          <section className="tqt-card tqt-state tqt-state--error" role="alert">
            <h2>Unable to load translation tournament scenarios</h2>
            <p>{String(error)}</p>
            {onRetry && (
              <button type="button" className="tqt-btn tqt-btn--primary" onClick={onRetry}>
                Retry Loading
              </button>
            )}
          </section>
        ) : filtered.length === 0 ? (
          <section className="tqt-card tqt-state" role="status">
            <h2>No scenarios match your current filter</h2>
            <p>
              {scenarios.length === 0
                ? 'No translation tournament scenarios are currently available.'
                : 'Try clearing the search query or switching to All Hazards.'}
            </p>
            {scenarios.length > 0 && (
              <button
                type="button"
                className="tqt-btn tqt-btn--secondary"
                onClick={() => {
                  setHazardFilter('all');
                  setQuery('');
                }}
              >
                Reset Filters
              </button>
            )}
          </section>
        ) : (
          <ul className="tqt-scenario-grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              const levelMeta = LEVEL_METADATA[sc.level];
              const hazardMeta = TRANSLATION_HAZARD_TYPES[sc.hazardType];
              const cardTitle = isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title;
              const cardSummary = isPlainLanguage
                ? sc.plainLanguageSummary || sc.summary
                : sc.summary;

              return (
                <li key={sc.slug} className="tqt-card tqt-scenario-card">
                  <div className="tqt-scenario-badges">
                    <span className="tqt-pill tqt-pill--accent">
                      <BookOpen size={13} aria-hidden="true" />
                      <span>{levelMeta?.label || sc.level}</span>
                    </span>
                    <span className="tqt-badge tqt-badge--warn">
                      {isPlainLanguage ? hazardMeta?.plainLabel : hazardMeta?.label}
                    </span>
                  </div>

                  <h2 className="tqt-card-title">{cardTitle}</h2>
                  <p className="tqt-card-summary">{cardSummary}</p>

                  <div className="tqt-card-meta">
                    <span>
                      <strong>Jurisdiction:</strong> {sc.jurisdiction}
                    </span>
                    <span>
                      <strong>Source Version:</strong> {sc.sourceVersion} ({sc.effectiveDate})
                    </span>
                    <span>
                      <strong>Languages:</strong> {sc.sourceLanguage} → {sc.targetLanguage}
                    </span>
                  </div>

                  {saved && (
                    <div className="tqt-saved-chip" role="status">
                      <span>
                        {saved.completed
                          ? `Completed · Practice Score ${saved.score}`
                          : `In Progress · Updated ${saved.updatedAt}`}
                      </span>
                    </div>
                  )}

                  <div className="tqt-card-actions">
                    <Link
                      to={`/learn/translation-quality-tournament/${sc.slug}`}
                      className="tqt-btn tqt-btn--primary"
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>
                        {saved && !saved.completed
                          ? 'Resume Review'
                          : saved?.completed
                            ? 'Review / Replay'
                            : 'Start Review'}
                      </span>
                    </Link>

                    {saved && (
                      <button
                        type="button"
                        className="tqt-btn tqt-btn--secondary"
                        onClick={() => handleResetSingle(sc.slug)}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}

export function TranslationTournamentScenario({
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
  const debriefHeadingRef = useRef(null);
  const shouldFocusStageRef = useRef(false);

  const initFromStorage = () => {
    if (!scenario) return { session: null, consent: false, note: '' };
    const granted = getTournamentStorageConsent(storage, actorId);
    const loaded = loadTournamentProgress(scenario, { storage, actorId });
    if (loaded.session) {
      return {
        session: loaded.session,
        consent: granted,
        note:
          loaded.status === 'migrated'
            ? 'Saved progress was safely migrated to the latest tournament schema.'
            : 'Resumed your saved practice session from local storage.',
      };
    }
    return {
      session: createSessionState(scenario),
      consent: granted,
      note: '',
    };
  };

  const [prevInitKey, setPrevInitKey] = useState(`${scenario?.slug || 'none'}:${actorId}`);
  const [initialState] = useState(initFromStorage);
  const [session, setSession] = useState(initialState.session);
  const [consent, setConsent] = useState(initialState.consent);
  const [statusMessage, setStatusMessage] = useState(initialState.note);

  const currentInitKey = `${scenario?.slug || 'none'}:${actorId}`;
  if (prevInitKey !== currentInitKey) {
    setPrevInitKey(currentInitKey);
    const nextInit = initFromStorage();
    setSession(nextInit.session);
    setConsent(nextInit.consent);
    setStatusMessage(nextInit.note);
  }

  useEffect(() => {
    if (!shouldFocusStageRef.current) return;
    shouldFocusStageRef.current = false;
    if (session?.completed) {
      debriefHeadingRef.current?.focus();
    } else {
      stageHeadingRef.current?.focus();
    }
  }, [session?.currentStageId, session?.completed]);

  const persistIfConsented = (nextSession, currentConsent = consent) => {
    if (!scenario || !nextSession || !currentConsent) return;
    saveTournamentProgress(scenario, nextSession, { storage, actorId });
  };

  const updateAndPersist = (nextSession, announcement = '') => {
    setSession(nextSession);
    persistIfConsented(nextSession);
    if (announcement) setStatusMessage(announcement);
  };

  const handleToggleConsent = (nextGranted) => {
    const res = setTournamentStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted && session) {
      saveTournamentProgress(scenario, session, { storage, actorId });
      setStatusMessage('Local progress saving enabled for this device.');
    } else {
      setStatusMessage('Consent withdrawn and saved progress deleted from this device.');
    }
  };

  const handleRestart = () => {
    if (!scenario) return;
    const fresh = createSessionState(scenario, session?.mode);
    setSession(fresh);
    if (consent) {
      resetTournamentProgress(scenario.slug, { storage, actorId });
      saveTournamentProgress(scenario, fresh, { storage, actorId });
    }
    shouldFocusStageRef.current = true;
    setStatusMessage('Scenario restarted from Step 1.');
  };

  if (isLoading) {
    return (
      <main className={`tqt-page ${reducedMotion ? 'tqt-reduced-motion' : ''}`}>
        <div className="tqt-container">
          <section className="tqt-card tqt-state" role="status" aria-live="polite">
            <h1>Loading Translation Quality Scenario</h1>
            <p>Loading synthetic civic translation quality tournament fixture...</p>
          </section>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={`tqt-page ${reducedMotion ? 'tqt-reduced-motion' : ''}`}>
        <div className="tqt-container">
          <section className="tqt-card tqt-state tqt-state--error" role="alert">
            <h1>Unable to load scenario</h1>
            <p>{String(error)}</p>
            <div className="tqt-card-actions">
              {onRetry && (
                <button type="button" className="tqt-btn tqt-btn--primary" onClick={onRetry}>
                  Retry
                </button>
              )}
              <Link to="/learn/translation-quality-tournament" className="tqt-btn tqt-btn--secondary">
                Back to All Scenarios
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (!scenario || !session) {
    return (
      <main className={`tqt-page ${reducedMotion ? 'tqt-reduced-motion' : ''}`}>
        <div className="tqt-container">
          <section className="tqt-card tqt-state" role="status">
            <h1>Scenario Unavailable</h1>
            <p>
              The requested translation tournament scenario could not be found or is unavailable in
              this build.
            </p>
            <Link to="/learn/translation-quality-tournament" className="tqt-btn tqt-btn--primary">
              Browse Available Scenarios
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const titleText = isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title;
  const subtitleText = isPlainLanguage
    ? scenario.plainLanguageSubtitle || scenario.subtitle
    : scenario.subtitle;
  const problemText = isPlainLanguage
    ? scenario.plainLanguageProblemStatement || scenario.problemStatement
    : scenario.problemStatement;

  return (
    <main className={`tqt-page ${reducedMotion ? 'tqt-reduced-motion' : ''}`}>
      <div className="tqt-container">
        <nav className="tqt-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn/translation-quality-tournament" className="tqt-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>
              {t('translationTournament.allScenarios', 'All Translation Tournament Scenarios')}
            </span>
          </Link>
        </nav>

        <header className="tqt-hero">
          <div className="tqt-hero-top">
            <span className="tqt-pill">
              <Languages size={14} aria-hidden="true" />
              <span>{LEVEL_METADATA[scenario.level]?.label || scenario.level} · Untimed</span>
            </span>
            <button
              type="button"
              className="tqt-btn tqt-btn--secondary"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Standard Technical Mode' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="tqt-title">{titleText}</h1>
          <p className="tqt-subtitle">{subtitleText}</p>

          <div className="tqt-problem-box">
            <strong>Review Brief:</strong> {problemText}
          </div>

          <div className="tqt-notices">
            <div className="tqt-notice tqt-notice--synthetic">
              <strong>Synthetic Fixture:</strong> {scenario.fictionalNotice}
            </div>
            <div className="tqt-notice tqt-notice--policy">
              <strong>Non-Determination Policy:</strong> {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="tqt-alert tqt-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode Active:</strong> You can complete the full clause audit and
                correction simulation offline. External links are disabled until connectivity
                returns.
              </span>
            </div>
          )}
        </header>

        <section className="tqt-card tqt-consent-bar" aria-label="Session storage and controls">
          <div className="tqt-consent-row">
            <span className="tqt-muted">
              {consent
                ? 'Local progress saving is ON (stored only on this device).'
                : 'Local progress saving is OFF until you opt in.'}
            </span>
            <div className="tqt-consent-actions">
              {!consent ? (
                <button
                  type="button"
                  className="tqt-btn tqt-btn--secondary tqt-btn--sm"
                  onClick={() => handleToggleConsent(true)}
                >
                  Save Progress Locally
                </button>
              ) : (
                <button
                  type="button"
                  className="tqt-btn tqt-btn--secondary tqt-btn--sm"
                  onClick={() => handleToggleConsent(false)}
                >
                  <ShieldAlert size={14} aria-hidden="true" />
                  <span>Delete Saved Progress</span>
                </button>
              )}
            </div>
          </div>
          {statusMessage && (
            <p className="tqt-status-live" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        <NoticeComparisonBoard
          scenario={scenario}
          inspectedClauses={session.inspectedClauses}
          clauseCorrections={session.clauseCorrections}
          isPlainLanguage={isPlainLanguage}
          onToggleInspect={(clauseId) =>
            updateAndPersist(
              toggleClauseInspection(session, clauseId),
              `Toggled meaning-loss audit for ${clauseId}.`
            )
          }
        />

        {session.completed || session.currentStageId === 'debrief' ? (
          <TournamentDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            debriefHeadingRef={debriefHeadingRef}
            onBack={() => {
              shouldFocusStageRef.current = true;
              updateAndPersist(goToPreviousStage(session, scenario), 'Returned to final stage.');
            }}
            onRestart={handleRestart}
          />
        ) : (
          <TournamentBranchingStage
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            stageHeadingRef={stageHeadingRef}
            onSelectMode={(mode) =>
              updateAndPersist(setGameMode(session, mode), `Switched mode to ${mode}.`)
            }
            onRevealHint={(stageId) =>
              updateAndPersist(revealHint(session, scenario, stageId), 'Revealed next hint.')
            }
            onSelectClauseCorrection={(clauseId, optionId) =>
              updateAndPersist(
                selectClauseCorrection(session, scenario, clauseId, optionId),
                `Updated proposed wording for ${clauseId}.`
              )
            }
            onToggleChecklist={(stageId, itemId) =>
              updateAndPersist(toggleChecklistItem(session, scenario, stageId, itemId))
            }
            onToggleUnsafeShortcut={(stageId, guardId) =>
              updateAndPersist(toggleUnsafeShortcutFlag(session, scenario, stageId, guardId))
            }
            onUpdateReviewerNote={(raw) => {
              const res = updateReviewerNote(session, raw);
              if (!res.blocked) {
                updateAndPersist(res.session);
              }
              return res;
            }}
            onSelectOption={(stageId, optionId) =>
              updateAndPersist(
                applyStageDecision(session, scenario, stageId, optionId),
                'Decision recorded. Review the explanation and citation below.'
              )
            }
            onAdvance={() => {
              shouldFocusStageRef.current = true;
              updateAndPersist(advanceStage(session, scenario), 'Moved to next review step.');
            }}
            onBack={() => {
              shouldFocusStageRef.current = true;
              updateAndPersist(
                goToPreviousStage(session, scenario),
                'Returned to previous review step.'
              );
            }}
            onRestart={handleRestart}
          />
        )}

        <SourceProvenancePanel
          scenario={scenario}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
        />
      </div>
    </main>
  );
}

export default function TranslationTournamentPage() {
  const { slug } = useParams();
  const scenarios = loadScenarios();

  if (slug) {
    const scenario = findScenario(slug, scenarios);
    return <TranslationTournamentScenario scenario={scenario} />;
  }

  return <TranslationTournamentIndex scenarios={scenarios} />;
}
