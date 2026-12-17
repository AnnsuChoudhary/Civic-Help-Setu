import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  ThermometerSun,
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
  GAME_MODES,
  getOrderedMainStages,
  getStageById,
  loadScenarios,
  NOT_LIVE_NOTICE,
  PRIVACY_GUARDRAIL_NOTICE,
  revealHint,
  setActiveSpatialLayer,
  setGameMode,
  toggleLimitationItem,
  toggleOutreachZoneSelection,
  toggleZoneInspection,
  updateInvestigatorNote,
} from '../services/heatEquityDetectiveService';
import {
  clearAllHeatEquityProgress,
  getHeatEquityStorageConsent,
  listSavedHeatEquityProgress,
  loadHeatEquityProgress,
  resetHeatEquityProgress,
  saveHeatEquityProgress,
  setHeatEquityStorageConsent,
} from '../services/heatEquityStorage';
import SpatialGridExplorer from '../components/heatEquityGame/SpatialGridExplorer';
import HeatEquityBranchingStage from '../components/heatEquityGame/HeatEquityBranchingStage';
import HeatEquityDebriefPanel from '../components/heatEquityGame/HeatEquityDebriefPanel';
import SourceProvenancePanel from '../components/heatEquityGame/SourceProvenancePanel';
import './UrbanHeatEquityDetectivePage.css';

const BLIND_SPOT_LABELS = {
  mean_dilution: 'Ward-Mean Dilution',
  temporal_boundary_masking: 'Temporal & Boundary Masking',
  service_access_proxy_gap: 'Service-Access Proxy Gap',
};

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function UrbanHeatEquityDetectiveIndex({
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

  const [blindSpotFilter, setBlindSpotFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getHeatEquityStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() =>
    listSavedHeatEquityProgress(scenarios, { storage, actorId })
  );
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getHeatEquityStorageConsent(storage, actorId));
    setSavedMap(listSavedHeatEquityProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (blindSpotFilter !== 'all' && sc.primaryBlindSpotType !== blindSpotFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.primaryBlindSpotType.toLowerCase().includes(q)
      );
    });
  }, [blindSpotFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    if (!storage) {
      setStatusNote('Browser storage is unavailable in this environment.');
      return;
    }
    const res = setHeatEquityStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedHeatEquityProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Local progress saving enabled with your consent. No personal identity details are stored.'
        : 'Storage consent withdrawn and all saved heat-equity progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllHeatEquityProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved heat-equity detective progress and consent records were deleted.');
  };

  return (
    <div className={`section he-game ${reducedMotion ? 'he-game--reduced-motion' : ''}`}>
      <div className="container he-game__container">
        <p>
          <Link to="/learn" className="he-game__back-link">
            {t('heatEquityGame.backToLearn', 'All Civic Learning Tools')}
          </Link>
        </p>

        <header className="he-game__header-row">
          <div>
            <span className="he-game__badge">
              <ThermometerSun size={14} aria-hidden="true" />
              {t('heatEquityGame.badge', 'Spatial Heat Equity · Untimed Practice')}
            </span>
            <h1 className="page-header-title he-game__title">
              {t(
                'heatEquityGame.title',
                'Urban Heat Equity Detective: Find the Residents Missing from the Map'
              )}
            </h1>
            <p className="page-header-subtitle">
              {t(
                'heatEquityGame.subtitle',
                'Investigate synthetic heat, tree cover, housing, and cooling-access layers. Uncover aggregation blind spots and plan privacy-safe outreach.'
              )}
            </p>
          </div>

          <button
            type="button"
            className="he-btn he-btn--secondary"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Standard Terms' : 'Plain Language'}</span>
          </button>
        </header>

        <div className="he-alert he-alert--info" role="note">
          <Database size={16} aria-hidden="true" />
          <div>
            <strong>{t('heatEquityGame.syntheticLabel', 'Synthetic Practice Only:')}</strong>{' '}
            {NOT_LIVE_NOTICE} {EDUCATIONAL_DISCLAIMER}
          </div>
        </div>

        {!isOnline && (
          <div className="he-alert he-alert--warning" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>
              Offline mode active: All synthetic heat-equity scenarios run locally without internet access.
            </span>
          </div>
        )}

        {!storage && (
          <div className="he-alert he-alert--warning" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>
              Browser storage is unavailable. You can still play all scenarios, but progress cannot be saved across reloads.
            </span>
          </div>
        )}

        {/* Consent-Gated Storage Control */}
        <section className="he-card he-consent-card" aria-labelledby="he-consent-heading">
          <div className="he-consent-card__body">
            <div>
              <h2 id="he-consent-heading" className="he-section-title">
                <Shield size={16} aria-hidden="true" />
                {t('heatEquityGame.consentHeading', 'Consent-Gated Local Progress')}
              </h2>
              <p className="he-muted">
                {consent
                  ? 'Progress saving is ON for this device. Only synthetic stage choices and notes are stored.'
                  : 'Progress saving is OFF by default. Nothing is saved unless you opt in. No Aadhaar, IDs, or real addresses are ever requested.'}
              </p>
            </div>
            <div className="he-consent-actions">
              <button
                type="button"
                className={`he-btn ${consent ? 'he-btn--secondary' : 'he-btn--primary'}`}
                onClick={() => handleConsentToggle(!consent)}
                disabled={!storage}
              >
                {consent ? 'Withdraw Saving Consent' : 'Enable Progress Saving'}
              </button>
              <button
                type="button"
                className="he-btn he-btn--ghost"
                onClick={handleClearAll}
                disabled={!storage}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete Saved Data</span>
              </button>
            </div>
          </div>
          {statusNote && (
            <p className="he-status-note" role="status" aria-live="polite">
              {statusNote}
            </p>
          )}
        </section>

        {/* Filter & Search Bar */}
        <div className="he-filter-bar">
          <div className="he-filter-chips" role="group" aria-label="Filter scenarios by blind-spot type">
            <button
              type="button"
              className={`he-chip-btn ${blindSpotFilter === 'all' ? 'is-active' : ''}`}
              aria-pressed={blindSpotFilter === 'all'}
              onClick={() => setBlindSpotFilter('all')}
            >
              All Cases ({scenarios.length})
            </button>
            {Object.entries(BLIND_SPOT_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`he-chip-btn ${blindSpotFilter === key ? 'is-active' : ''}`}
                aria-pressed={blindSpotFilter === key}
                onClick={() => setBlindSpotFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="he-search-label">
            <span className="sr-only">Search heat equity scenarios</span>
            <input
              type="search"
              className="he-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search wards or blind spots..."
            />
          </label>
        </div>

        {/* Loading, Error, Empty, and Scenario List */}
        {isLoading ? (
          <div className="he-card he-state-box" role="status" aria-live="polite">
            <p>Loading synthetic urban heat-equity scenarios...</p>
          </div>
        ) : error ? (
          <div className="he-card he-alert he-alert--warning" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Unable to load scenarios</strong>
              <p>{error}</p>
              {onRetry && (
                <button type="button" className="he-btn he-btn--secondary" onClick={onRetry}>
                  Try Again
                </button>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="he-card he-state-box" role="status">
            <p>No synthetic heat-equity scenarios match your current filter.</p>
            {(blindSpotFilter !== 'all' || query) && (
              <button
                type="button"
                className="he-btn he-btn--secondary"
                onClick={() => {
                  setBlindSpotFilter('all');
                  setQuery('');
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <ul className="he-scenario-grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              return (
                <li key={sc.slug} className="he-card he-scenario-card">
                  <div className="he-scenario-card__top">
                    <span className="he-badge-subtle">
                      Level {sc.levelNumber} · {sc.level}
                    </span>
                    <span className="he-badge-subtle">
                      {BLIND_SPOT_LABELS[sc.primaryBlindSpotType] || sc.primaryBlindSpotType}
                    </span>
                  </div>

                  <h2 className="he-scenario-card__title">
                    {isPlainLanguage ? sc.plainLanguageTitle : sc.title}
                  </h2>
                  <p className="he-muted">
                    {isPlainLanguage ? sc.plainLanguageSummary : sc.summary}
                  </p>

                  <div className="he-scenario-card__meta">
                    <span>Version: {sc.sourceVersion}</span>
                    <span>Effective: {sc.effectiveDate}</span>
                  </div>

                  {saved && (
                    <p className="he-saved-pill">
                      {saved.completed
                        ? `Completed (${saved.equityScore + saved.privacyScore} pts)`
                        : `Saved progress: ${saved.visitedCount} stages visited`}
                    </p>
                  )}

                  <div className="he-scenario-card__actions">
                    <Link
                      to={`/learn/heat-equity-detective/${sc.slug}`}
                      className="he-btn he-btn--primary"
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>
                        {saved && !saved.completed
                          ? 'Resume Case'
                          : saved?.completed
                            ? 'Review or Replay'
                            : 'Start Investigation'}
                      </span>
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

export function UrbanHeatEquityDetectiveScenarioView({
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

  const initialLoad = useMemo(() => {
    if (!scenario) {
      return {
        consent: false,
        session: null,
        loadIssue: null,
        resumedFromSave: false,
      };
    }
    const loaded = loadHeatEquityProgress(scenario, { storage, actorId });
    if (loaded.status === 'ok' && loaded.session) {
      return {
        consent: loaded.consentGranted,
        session: loaded.session,
        loadIssue: null,
        resumedFromSave: true,
      };
    }
    return {
      consent: loaded.consentGranted,
      session: createSessionState(scenario),
      loadIssue:
        loaded.status === 'corrupted' || loaded.status === 'incompatible'
          ? loaded.reason
          : null,
      resumedFromSave: false,
    };
  }, [actorId, scenario, storage]);

  const [scopeKey, setScopeKey] = useState(`${actorId}:${scenario?.slug || 'missing'}`);
  const [consent, setConsent] = useState(initialLoad.consent);
  const [session, setSession] = useState(initialLoad.session);
  const [loadIssue, setLoadIssue] = useState(initialLoad.loadIssue);
  const [resumedBanner, setResumedBanner] = useState(initialLoad.resumedFromSave);
  const [statusMessage, setStatusMessage] = useState('');

  const currentScopeKey = `${actorId}:${scenario?.slug || 'missing'}`;
  if (scopeKey !== currentScopeKey) {
    setScopeKey(currentScopeKey);
    setConsent(initialLoad.consent);
    setSession(initialLoad.session);
    setLoadIssue(initialLoad.loadIssue);
    setResumedBanner(initialLoad.resumedFromSave);
    setStatusMessage('');
  }

  const hasActiveSession = Boolean(session);
  const activeStageId = session?.currentStageId || null;
  const isSessionCompleted = Boolean(session?.completed);

  useEffect(() => {
    if (!hasActiveSession) return;
    if (isSessionCompleted) {
      debriefHeadingRef.current?.focus();
    } else {
      stageHeadingRef.current?.focus();
    }
  }, [hasActiveSession, activeStageId, isSessionCompleted]);

  const persistIfConsented = (nextSession, activeConsent = consent) => {
    if (!activeConsent || !storage || !scenario) return;
    saveHeatEquityProgress(scenario, nextSession, { storage, actorId });
  };

  if (isLoading) {
    return (
      <div className="section he-game">
        <div className="container he-game__container">
          <div className="he-card he-state-box" role="status" aria-live="polite">
            <p>Loading spatial heat-equity investigation...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section he-game">
        <div className="container he-game__container">
          <div className="he-card he-alert he-alert--warning" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Error loading scenario</strong>
              <p>{error}</p>
              {onRetry && (
                <button type="button" className="he-btn he-btn--secondary" onClick={onRetry}>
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
      <div className="section he-game">
        <div className="container he-game__container">
          <div className="he-card he-state-box" role="status">
            <h1>Heat Equity Scenario Unavailable</h1>
            <p>The requested synthetic spatial scenario could not be found.</p>
            <Link to="/learn/heat-equity-detective" className="he-btn he-btn--primary">
              Back to Heat Equity Cases
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const mainStages = getOrderedMainStages(scenario);
  const currentStage = getStageById(scenario, session.currentStageId) || mainStages[0];
  const currentMainIndex = Math.max(
    0,
    mainStages.findIndex((st) => st.id === currentStage?.id)
  );
  const completedMainCount = mainStages.filter((st) => Boolean(session.decisions?.[st.id])).length;
  const progressPct = Math.round((completedMainCount / Math.max(1, mainStages.length)) * 100);

  const handleSessionUpdate = (nextSession) => {
    setSession(nextSession);
    persistIfConsented(nextSession);
  };

  const handleEnableConsent = () => {
    if (!storage) {
      setStatusMessage('Local storage is unavailable in this browser session.');
      return;
    }
    const res = setHeatEquityStorageConsent(true, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      saveHeatEquityProgress(scenario, session, { storage, actorId });
      setStatusMessage('Progress saving enabled and current investigation snapshot saved.');
    }
  };

  const handleDeleteAll = () => {
    clearAllHeatEquityProgress({ storage, actorId });
    setConsent(false);
    setResumedBanner(false);
    setStatusMessage('Consent withdrawn and saved progress deleted.');
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, session.mode);
    setSession(fresh);
    setLoadIssue(null);
    setResumedBanner(false);
    if (consent && storage) {
      resetHeatEquityProgress(scenario.slug, { storage, actorId });
    }
    setStatusMessage('Investigation restarted from Step 1.');
  };

  return (
    <div className={`section he-game ${reducedMotion ? 'he-game--reduced-motion' : ''}`}>
      <div className="container he-game__container">
        <p className="he-breadcrumbs">
          <Link to="/learn/heat-equity-detective" className="he-game__back-link">
            {t('heatEquityGame.backToCases', 'All Heat Equity Cases')}
          </Link>
        </p>

        <header className="he-game__header-row">
          <div>
            <span className="he-game__badge">
              <ThermometerSun size={14} aria-hidden="true" />
              Level {scenario.levelNumber} · {BLIND_SPOT_LABELS[scenario.primaryBlindSpotType]}
            </span>
            <h1 className="page-header-title he-game__title">
              {isPlainLanguage ? scenario.plainLanguageTitle : scenario.title}
            </h1>
            <p className="page-header-subtitle">
              {isPlainLanguage ? scenario.plainLanguageSubtitle : scenario.subtitle}
            </p>
          </div>

          <div className="he-toolbar-actions">
            <button
              type="button"
              className="he-btn he-btn--secondary"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Standard Terms' : 'Plain Language'}</span>
            </button>
            <button
              type="button"
              className="he-btn he-btn--secondary"
              onClick={handleRestart}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>
        </header>

        {/* Notices: Synthetic, Privacy, Offline, Unavailable Storage */}
        <div className="he-alert he-alert--info" role="note">
          <Database size={16} aria-hidden="true" />
          <span>
            {scenario.fictionalNotice} {PRIVACY_GUARDRAIL_NOTICE}
          </span>
        </div>

        {!isOnline && (
          <div className="he-alert he-alert--warning" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>Offline mode: Synthetic map layers and branching stages continue working locally.</span>
          </div>
        )}

        {loadIssue && (
          <div className="he-alert he-alert--warning" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Saved snapshot notice: {loadIssue} Started a clean investigation.</span>
          </div>
        )}

        {resumedBanner && (
          <div className="he-alert he-alert--info" role="status">
            <span>Resumed your consented local progress for this scenario.</span>
          </div>
        )}

        {/* Mode, Progress & Consent Strip */}
        <section className="he-card he-control-strip" aria-label="Progress and storage controls">
          <div className="he-progress-block">
            <div className="he-progress-label">
              <span>
                Progress: {completedMainCount} of {mainStages.length} main stages ({progressPct}%)
              </span>
              <span>
                Equity {session.equityScore} pts · Privacy {session.privacyScore} pts
              </span>
            </div>
            <div
              className="he-progress-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              aria-label="Scenario stage progress"
            >
              <div className="he-progress-bar__fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="he-mode-consent-row">
            <div className="he-view-toggle" role="group" aria-label="Practice mode">
              <button
                type="button"
                className={`he-chip-btn ${session.mode === GAME_MODES.PRACTICE ? 'is-active' : ''}`}
                aria-pressed={session.mode === GAME_MODES.PRACTICE}
                onClick={() => handleSessionUpdate(setGameMode(session, GAME_MODES.PRACTICE))}
              >
                Untimed Practice
              </button>
              <button
                type="button"
                className={`he-chip-btn ${session.mode === GAME_MODES.GUIDED_AUDIT ? 'is-active' : ''}`}
                aria-pressed={session.mode === GAME_MODES.GUIDED_AUDIT}
                onClick={() => handleSessionUpdate(setGameMode(session, GAME_MODES.GUIDED_AUDIT))}
              >
                Guided Audit Review
              </button>
            </div>

            <div className="he-consent-actions">
              {!consent ? (
                <button
                  type="button"
                  className="he-btn he-btn--secondary he-btn--small"
                  onClick={handleEnableConsent}
                  disabled={!storage}
                >
                  <Shield size={14} aria-hidden="true" />
                  <span>Save Progress (Consent)</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="he-btn he-btn--ghost he-btn--small"
                  onClick={handleDeleteAll}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Delete Saved Data</span>
                </button>
              )}
            </div>
          </div>

          {statusMessage && (
            <p className="he-status-note" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </section>

        {/* Problem Statement */}
        <section className="he-card he-problem-box" aria-labelledby="problem-heading">
          <h2 id="problem-heading" className="he-section-title">
            {isPlainLanguage ? 'Your Case Mission' : 'Investigation Brief'}
          </h2>
          <p>{scenario.problemStatement}</p>
        </section>

        {/* Spatial Grid Explorer */}
        <SpatialGridExplorer
          scenario={scenario}
          activeLayer={session.activeLayer}
          selectedOutreachZoneIds={session.selectedOutreachZoneIds}
          inspectedZoneIds={session.inspectedZoneIds}
          allowOutreachSelection={
            !session.completed &&
            (currentStage?.kind === 'outreach_prioritisation' ||
              session.selectedOutreachZoneIds.length > 0)
          }
          isPlainLanguage={isPlainLanguage}
          onLayerChange={(layer) =>
            handleSessionUpdate(setActiveSpatialLayer(session, layer))
          }
          onInspectZone={(zoneId) =>
            handleSessionUpdate(toggleZoneInspection(session, zoneId))
          }
          onToggleOutreachZone={(zoneId) =>
            handleSessionUpdate(toggleOutreachZoneSelection(session, scenario, zoneId))
          }
        />

        {/* Active Branching Stage or Debrief */}
        {session.completed ? (
          <HeatEquityDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            headingRef={debriefHeadingRef}
            onRestart={handleRestart}
          />
        ) : (
          currentStage && (
            <HeatEquityBranchingStage
              stage={currentStage}
              stageIndex={currentMainIndex}
              totalMainStages={mainStages.length}
              session={session}
              isPlainLanguage={isPlainLanguage}
              headingRef={stageHeadingRef}
              onSelectDecision={(stageId, optionId) =>
                handleSessionUpdate(applyStageDecision(session, scenario, stageId, optionId))
              }
              onAdvance={() => handleSessionUpdate(advanceStage(session, scenario))}
              onRevealHint={(stageId) =>
                handleSessionUpdate(revealHint(session, scenario, stageId))
              }
              onToggleLimitation={(stageId, itemId) =>
                handleSessionUpdate(toggleLimitationItem(session, stageId, itemId))
              }
              onNoteChange={(text) =>
                handleSessionUpdate(updateInvestigatorNote(session, text))
              }
            />
          )
        )}

        {/* Provenance & Stale/Unverified Source Warnings */}
        <SourceProvenancePanel scenario={scenario} isPlainLanguage={isPlainLanguage} />
      </div>
    </div>
  );
}

export default function UrbanHeatEquityDetectivePage() {
  const { slug } = useParams();
  const scenarios = useMemo(() => loadScenarios(), []);

  if (slug) {
    const scenario = findScenario(slug);
    return <UrbanHeatEquityDetectiveScenarioView scenario={scenario} />;
  }

  return <UrbanHeatEquityDetectiveIndex scenarios={scenarios} />;
}
