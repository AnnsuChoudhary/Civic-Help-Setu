import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  ClipboardCheck,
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
  applyStageDecision,
  ASSET_MYSTERY_DOMAINS,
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
  setComparedRecords,
  setGameMode,
  toggleChecklistItem,
  toggleUnsafeGuardFlag,
  updateFieldNote,
  goToPreviousStage,
} from '../services/publicAssetMysteryService.js';
import {
  clearAllAssetMysteryProgress,
  getAssetMysteryConsent,
  listSavedAssetMysteryProgress,
  loadAssetMysteryProgress,
  resetAssetMysteryProgress,
  saveAssetMysteryProgress,
  setAssetMysteryConsent,
} from '../services/publicAssetMysteryStorage.js';
import RecordLinkageBoard from '../components/publicAssetMystery/RecordLinkageBoard.jsx';
import MysteryBranchingStage from '../components/publicAssetMystery/MysteryBranchingStage.jsx';
import MysteryDebriefPanel from '../components/publicAssetMystery/MysteryDebriefPanel.jsx';
import SourceProvenancePanel from '../components/publicAssetMystery/SourceProvenancePanel.jsx';
import './PublicAssetMysteryPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function DomainIcon({ domain }) {
  if (domain === 'land_building') return <Building2 size={16} aria-hidden="true" />;
  if (domain === 'handover_maintenance') return <ClipboardCheck size={16} aria-hidden="true" />;
  return <Landmark size={16} aria-hidden="true" />;
}

export function PublicAssetMysteryIndex({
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
  const [consent, setConsent] = useState(() => getAssetMysteryConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedAssetMysteryProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getAssetMysteryConsent(storage, actorId));
    setSavedMap(listSavedAssetMysteryProgress(scenarios, { storage, actorId }));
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
    const res = setAssetMysteryConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedAssetMysteryProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Progress saving enabled on this device for your current profile.'
        : 'Storage consent withdrawn and all saved Public Asset Mystery progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllAssetMysteryProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved Public Asset Ownership Mystery progress has been deleted.');
  };

  const handleResetSingle = (slug) => {
    resetAssetMysteryProgress(slug, { storage, actorId });
    setSavedMap(listSavedAssetMysteryProgress(scenarios, { storage, actorId }));
    setStatusNote(`Saved progress reset for scenario "${slug}".`);
  };

  return (
    <main className={`pam-page ${reducedMotion ? 'pam-reduced-motion' : ''}`}>
      <div className="pam-container">
        <nav className="pam-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn" className="pam-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('publicAssetMystery.backToLearn', 'All Civic Learning Tools')}</span>
          </Link>
        </nav>

        <header className="pam-hero">
          <div className="pam-hero-top">
            <span className="pam-pill">
              <Landmark size={14} aria-hidden="true" />
              <span>
                {t('publicAssetMystery.badge', 'Record-Linkage Puzzle · Untimed Practice')}
              </span>
            </span>
            <button
              type="button"
              className="pam-btn pam-btn--secondary"
              onClick={togglePlainLanguage}
              aria-pressed={isPlainLanguage}
            >
              {isPlainLanguage ? 'Standard Technical Mode' : 'Switch to Plain Language'}
            </button>
          </div>

          <h1 className="pam-title">
            {isPlainLanguage
              ? t(
                  'publicAssetMystery.plainTitle',
                  'Public Asset Mystery: Match Land, Building & Repair Records'
                )
              : t(
                  'publicAssetMystery.title',
                  'Public Asset Ownership Mystery: Reconcile Land, Building & Maintenance Records'
                )}
          </h1>
          <p className="pam-subtitle">
            {isPlainLanguage
              ? t(
                  'publicAssetMystery.plainSubtitle',
                  'Practise spotting plot number mismatches, unsigned handover notes, and wrong repair tags—and choose the safest office to check them.'
                )
              : t(
                  'publicAssetMystery.subtitle',
                  'Investigate synthetic public asset dossiers to reconcile deeds, building cards, handover memos, and maintenance registers—teaching provenance, uncertainty, and responsible referral.'
                )}
          </p>

          <div className="pam-notices">
            <div className="pam-notice pam-notice--synthetic">
              <strong>{t('publicAssetMystery.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
              {NOT_LIVE_NOTICE}
            </div>
            <div className="pam-notice pam-notice--policy">
              <strong>{t('publicAssetMystery.disclaimerLabel', 'Non-Determination Policy:')}</strong>{' '}
              {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="pam-alert pam-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode Active:</strong> All synthetic public asset mysteries work
                offline. External reference links require an internet connection.
              </span>
            </div>
          )}
        </header>

        <section className="pam-card pam-consent-bar" aria-labelledby="pam-consent-heading">
          <div>
            <h2 id="pam-consent-heading" className="pam-section-title">
              <Shield size={16} aria-hidden="true" />{' '}
              {t('publicAssetMystery.consentHeading', 'Consent-Gated Local Progress')}
            </h2>
            <p className="pam-muted">
              Nothing is saved in browser storage unless you explicitly opt in. No real IDs, OTPs,
              or credentials are ever requested or stored.
            </p>
          </div>
          <div className="pam-consent-actions">
            <button
              type="button"
              className={`pam-btn ${consent ? 'pam-btn--secondary' : 'pam-btn--primary'}`}
              onClick={() => handleConsentToggle(!consent)}
              aria-pressed={consent}
            >
              {consent ? 'Withdraw Consent & Delete Saved Data' : 'Enable Local Progress Saving'}
            </button>
            {Object.keys(savedMap).length > 0 && (
              <button type="button" className="pam-btn pam-btn--danger" onClick={handleClearAll}>
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete All Saved Progress</span>
              </button>
            )}
          </div>
          {statusNote && (
            <p className="pam-status-note" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        {isLoading ? (
          <div className="pam-state-box" role="status" aria-live="polite">
            Loading synthetic public asset ownership mysteries...
          </div>
        ) : error ? (
          <div className="pam-state-box pam-state-box--error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>Unable to load public asset mysteries</strong>
              <p>{error}</p>
            </div>
            {onRetry && (
              <button type="button" className="pam-btn pam-btn--primary" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        ) : scenarios.length === 0 ? (
          <div className="pam-state-box" role="status">
            <BookOpen size={20} aria-hidden="true" />
            <span>No public asset mystery scenarios are currently available.</span>
          </div>
        ) : (
          <>
            <section className="pam-controls-bar" aria-label="Filter mysteries">
              <div className="pam-filter-row" role="group" aria-label="Filter by record domain">
                <button
                  type="button"
                  className={`pam-chip ${domainFilter === 'all' ? 'is-active' : ''}`}
                  aria-pressed={domainFilter === 'all'}
                  onClick={() => setDomainFilter('all')}
                >
                  All Domains ({scenarios.length})
                </button>
                {Object.values(ASSET_MYSTERY_DOMAINS).map((dom) => (
                  <button
                    key={dom.id}
                    type="button"
                    className={`pam-chip ${domainFilter === dom.id ? 'is-active' : ''}`}
                    aria-pressed={domainFilter === dom.id}
                    onClick={() => setDomainFilter(dom.id)}
                  >
                    <DomainIcon domain={dom.id} />
                    <span>{isPlainLanguage ? dom.plainLabel : dom.label}</span>
                  </button>
                ))}
              </div>

              <div className="pam-search-wrap">
                <label htmlFor="pam-search" className="pam-sr-only">
                  Search public asset mysteries
                </label>
                <input
                  id="pam-search"
                  type="search"
                  className="pam-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search deed, handover, maintenance, ward..."
                />
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="pam-state-box" role="status">
                No matching scenarios found for your filter.
              </div>
            ) : (
              <div className="pam-scenario-grid">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.slug];
                  const domainMeta = ASSET_MYSTERY_DOMAINS[sc.domain] || {
                    label: sc.domain,
                    plainLabel: sc.domain,
                  };
                  const titleText = isPlainLanguage ? sc.plainLanguageTitle || sc.title : sc.title;
                  const summaryText = isPlainLanguage
                    ? sc.plainLanguageSummary || sc.summary
                    : sc.summary;

                  return (
                    <article key={sc.slug} className="pam-card pam-scenario-card">
                      <div className="pam-card-top">
                        <span className="pam-pill">
                          <DomainIcon domain={sc.domain} />
                          <span>
                            Level {sc.levelNumber} ·{' '}
                            {isPlainLanguage ? domainMeta.plainLabel : domainMeta.label}
                          </span>
                        </span>
                        <span className="pam-version-tag">
                          {sc.sourceVersion} · {sc.effectiveDate}
                        </span>
                      </div>

                      <h2 className="pam-card-title">{titleText}</h2>
                      <p className="pam-card-summary">{summaryText}</p>

                      <div className="pam-card-meta">
                        <span>
                          <strong>Jurisdiction:</strong> {sc.jurisdiction}
                        </span>
                        <span>
                          <strong>Last verified:</strong> {latestVerified(sc)}
                        </span>
                      </div>

                      {saved && (
                        <div className="pam-saved-pill" role="status">
                          {saved.completed
                            ? `Completed (${saved.score} practice pts)`
                            : `In progress (${saved.score} pts so far)`}
                        </div>
                      )}

                      <div className="pam-card-actions">
                        <Link
                          to={`/learn/public-asset-mystery/${sc.slug}`}
                          className="pam-btn pam-btn--primary"
                        >
                          <Play size={15} aria-hidden="true" />
                          <span>
                            {saved
                              ? saved.completed
                                ? 'Review Mystery'
                                : 'Resume Mystery'
                              : 'Start Mystery'}
                          </span>
                        </Link>
                        {saved && (
                          <button
                            type="button"
                            className="pam-btn pam-btn--secondary"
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

export function PublicAssetMysteryScenario({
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
    const loaded = loadAssetMysteryProgress(scenario, { storage, actorId });
    if (loaded.status === 'ready' && loaded.session) {
      return loaded;
    }
    return {
      ...loaded,
      session: createSessionState(scenario, GAME_MODES.PRACTICE),
    };
  }, [actorId, scenario, storage]);

  const [consent, setConsent] = useState(initialLoad.consentGranted);
  const [session, setSession] = useState(initialLoad.session);
  const [statusMessage, setStatusMessage] = useState('');

  const nextKey = `${scenario?.slug || 'none'}:${actorId}`;
  if (prevKey !== nextKey) {
    setPrevKey(nextKey);
    setConsent(initialLoad.consentGranted);
    setSession(initialLoad.session);
  }

  useEffect(() => {
    if (!scenario || !session || !consent) return;
    saveAssetMysteryProgress(scenario, session, { storage, actorId });
  }, [actorId, consent, scenario, session, storage]);

  if (isLoading) {
    return (
      <main className={`pam-page ${reducedMotion ? 'pam-reduced-motion' : ''}`}>
        <div className="pam-container">
          <div className="pam-state-box" role="status" aria-live="polite">
            Loading synthetic public asset mystery...
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={`pam-page ${reducedMotion ? 'pam-reduced-motion' : ''}`}>
        <div className="pam-container">
          <div className="pam-state-box pam-state-box--error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>Unable to load mystery scenario</strong>
              <p>{error}</p>
            </div>
            {onRetry && (
              <button type="button" className="pam-btn pam-btn--primary" onClick={onRetry}>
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
      <main className={`pam-page ${reducedMotion ? 'pam-reduced-motion' : ''}`}>
        <div className="pam-container">
          <div className="pam-state-box" role="status">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <h1>Mystery Unavailable</h1>
              <p>The requested public asset mystery scenario could not be found.</p>
            </div>
            <Link to="/learn/public-asset-mystery" className="pam-btn pam-btn--primary">
              Back to All Mysteries
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const mainStages = getOrderedMainStages(scenario);
  const activeStage = session.completed ? null : getStageById(scenario, session.currentStageId);
  const mainIndex = activeStage
    ? Math.max(
        0,
        mainStages.findIndex((s) => s.id === activeStage.id)
      )
    : mainStages.length;

  const focusHeading = () => {
    setTimeout(() => {
      stageHeadingRef.current?.focus();
    }, 0);
  };

  const handleConsentToggle = (nextGranted) => {
    const res = setAssetMysteryConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveAssetMysteryProgress(scenario, session, { storage, actorId });
      setStatusMessage('Local progress saving enabled for this device.');
    } else {
      setStatusMessage('Consent withdrawn and saved progress deleted.');
    }
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, session.mode);
    setSession(fresh);
    if (consent) {
      resetAssetMysteryProgress(scenario.slug, { storage, actorId });
      saveAssetMysteryProgress(scenario, fresh, { storage, actorId });
    }
    setStatusMessage('Mystery restarted from Stage 1.');
    focusHeading();
  };

  const handleAdvance = (stageId) => {
    setSession((prev) => advanceStage(scenario, prev, stageId));
    focusHeading();
  };

  const handleBack = () => {
    setSession((prev) => goToPreviousStage(prev));
    focusHeading();
  };

  const titleText = isPlainLanguage ? scenario.plainLanguageTitle || scenario.title : scenario.title;
  const problemText = isPlainLanguage
    ? scenario.plainLanguageProblemStatement || scenario.problemStatement
    : scenario.problemStatement;

  const visitedMainCount = Math.min(
    mainStages.length,
    Object.keys(session.decisions || {}).filter((id) => mainStages.some((ms) => ms.id === id)).length
  );
  const progressPct =
    mainStages.length > 0
      ? Math.round(((session.completed ? mainStages.length : visitedMainCount) / mainStages.length) * 100)
      : 0;

  return (
    <main className={`pam-page ${reducedMotion ? 'pam-reduced-motion' : ''}`}>
      <div className="pam-container">
        <nav className="pam-breadcrumb" aria-label="Breadcrumb">
          <Link to="/learn/public-asset-mystery" className="pam-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('publicAssetMystery.allMysteries', 'All Public Asset Mysteries')}</span>
          </Link>
        </nav>

        <header className="pam-hero">
          <div className="pam-hero-top">
            <span className="pam-pill">
              <DomainIcon domain={scenario.domain} />
              <span>
                Level {scenario.levelNumber} · Untimed Practice · {scenario.sourceVersion}
              </span>
            </span>

            <div className="pam-hero-controls">
              <button
                type="button"
                className="pam-btn pam-btn--secondary"
                onClick={() =>
                  setSession((prev) =>
                    setGameMode(
                      prev,
                      prev.mode === GAME_MODES.GUIDED_REVIEW
                        ? GAME_MODES.PRACTICE
                        : GAME_MODES.GUIDED_REVIEW
                    )
                  )
                }
                aria-pressed={session.mode === GAME_MODES.GUIDED_REVIEW}
              >
                {session.mode === GAME_MODES.GUIDED_REVIEW
                  ? 'Switch to Standard Practice'
                  : 'Enable Guided Review'}
              </button>
              <button
                type="button"
                className="pam-btn pam-btn--secondary"
                onClick={togglePlainLanguage}
                aria-pressed={isPlainLanguage}
              >
                {isPlainLanguage ? 'Standard Technical Mode' : 'Plain Language'}
              </button>
              <button type="button" className="pam-btn pam-btn--secondary" onClick={handleRestart}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          <h1 className="pam-title">{titleText}</h1>
          <p className="pam-subtitle">{problemText}</p>

          <div className="pam-notices">
            <div className="pam-notice pam-notice--synthetic">
              <strong>Synthetic Fixture:</strong> {scenario.fictionalNotice}
            </div>
            <div className="pam-notice pam-notice--policy">
              <strong>Non-Determination Policy:</strong> {EDUCATIONAL_DISCLAIMER}
            </div>
          </div>

          {!isOnline && (
            <div className="pam-alert pam-alert--warn" role="status">
              <WifiOff size={17} aria-hidden="true" />
              <span>
                <strong>Offline Mode:</strong> Synthetic record inspection and branching decisions
                work offline; external reference links require connectivity.
              </span>
            </div>
          )}

          <div className="pam-progress-row">
            <div className="pam-progress-meta">
              <span>
                Progress: {session.completed ? 'Completed' : `${visitedMainCount}/${mainStages.length} core stages`}
              </span>
              <span>Practice Points: {session.score} / {session.maxPossibleScore}</span>
            </div>
            <div
              className="pam-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              aria-label="Mystery completion progress"
            >
              <div className="pam-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="pam-consent-inline">
            <button
              type="button"
              className="pam-btn pam-btn--secondary"
              onClick={() => handleConsentToggle(!consent)}
              aria-pressed={consent}
            >
              <Shield size={15} aria-hidden="true" />
              <span>
                {consent
                  ? 'Saving On (Withdraw & Delete)'
                  : 'Save Progress on This Device (Opt-In)'}
              </span>
            </button>
            {statusMessage && (
              <span className="pam-status-note" role="status" aria-live="polite">
                {statusMessage}
              </span>
            )}
          </div>
        </header>

        <RecordLinkageBoard
          scenario={scenario}
          comparedRecordIds={session.comparedRecordIds}
          onCompareChange={(ids) => setSession((prev) => setComparedRecords(prev, ids))}
          isPlainLanguage={isPlainLanguage}
        />

        {session.completed ? (
          <MysteryDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            headingRef={stageHeadingRef}
            onRestart={handleRestart}
            onBackToLastStage={handleBack}
          />
        ) : (
          <MysteryBranchingStage
            stage={activeStage}
            stageIndex={mainIndex}
            totalMainStages={mainStages.length}
            session={session}
            isPlainLanguage={isPlainLanguage}
            headingRef={stageHeadingRef}
            onRevealHint={(stId) => setSession((prev) => revealHint(scenario, prev, stId))}
            onSelectOption={(stId, optId) =>
              setSession((prev) => applyStageDecision(scenario, prev, stId, optId))
            }
            onToggleChecklist={(stId, itemId) =>
              setSession((prev) => toggleChecklistItem(prev, stId, itemId))
            }
            onToggleUnsafeGuard={(stId, guardId) =>
              setSession((prev) => toggleUnsafeGuardFlag(prev, stId, guardId))
            }
            onUpdateNote={(text) => setSession((prev) => updateFieldNote(prev, text))}
            onAdvance={handleAdvance}
            onBack={handleBack}
            canGoBack={(session.visitedStageIds?.length || 0) > 1}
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

export default function PublicAssetMysteryPage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (slug) {
    const scenario = findScenario(slug, scenarios);
    return <PublicAssetMysteryScenario scenario={scenario} />;
  }

  return <PublicAssetMysteryIndex scenarios={scenarios} />;
}
