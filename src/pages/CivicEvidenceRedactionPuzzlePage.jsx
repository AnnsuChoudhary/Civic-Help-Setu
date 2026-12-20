import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  EyeOff,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  EVIDENCE_REDACTION_DOMAIN_LABELS,
  EVIDENCE_REDACTION_SCENARIOS,
} from '../data/evidenceRedactionScenarios';
import {
  advanceStage,
  applyStageDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  GAME_MODES,
  getStageById,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealHint,
  setExportHygiene,
  setHumanReviewInput,
  setSegmentAction,
  summarizeSourceHealth,
} from '../services/evidenceRedactionService';
import {
  clearAllPuzzleProgress,
  getStorageConsent,
  listSavedPuzzleProgress,
  loadPuzzleProgress,
  resetPuzzleProgress,
  savePuzzleProgress,
  setStorageConsent,
} from '../services/evidenceRedactionStorage';
import RedactionDocumentEditor from '../components/evidenceRedaction/RedactionDocumentEditor';
import ExportCheckPanel from '../components/evidenceRedaction/ExportCheckPanel';
import RedactionBranchingStage from '../components/evidenceRedaction/RedactionBranchingStage';
import RedactionDebriefPanel from '../components/evidenceRedaction/RedactionDebriefPanel';
import RedactionProvenancePanel from '../components/evidenceRedaction/RedactionProvenancePanel';
import './CivicEvidenceRedactionPuzzlePage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CivicEvidenceRedactionIndex({
  scenarios,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [prevScope, setPrevScope] = useState(`${actorId}:${scenarios.length}`);
  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() => listSavedPuzzleProgress(scenarios, { storage, actorId }));
  const [statusNote, setStatusNote] = useState('');

  const scopeKey = `${actorId}:${scenarios.length}`;
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey);
    setConsent(getStorageConsent(storage, actorId));
    setSavedMap(listSavedPuzzleProgress(scenarios, { storage, actorId }));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (domainFilter !== 'all' && sc.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.summary.toLowerCase().includes(q) ||
        sc.jurisdiction.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, query, scenarios]);

  const handleConsentToggle = (nextGranted) => {
    const res = setStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedPuzzleProgress(scenarios, { storage, actorId }));
    setStatusNote(
      nextGranted
        ? 'Local practice progress saving enabled for your current profile.'
        : 'Storage consent withdrawn and all saved puzzle progress deleted.'
    );
  };

  const handleClearAll = () => {
    clearAllPuzzleProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusNote('All saved Civic Evidence Redaction Puzzle progress and consent records have been reset.');
  };

  return (
    <div className={`section redaction-puzzle ${reducedMotion ? 'redaction-puzzle--reduced-motion' : ''}`}>
      <div className="container redaction-puzzle__container">
        <p style={{ marginBottom: '0.5rem' }}>
          <Link to="/learn" style={{ textDecoration: 'underline' }}>
            &larr; {t('evidenceRedactionPuzzle.backToLearn', 'All Civic Learning Tools')}
          </Link>
        </p>

        <div className="redaction-puzzle__header-row">
          <div>
            <span className="redaction-puzzle__badge">
              <Sparkles size={14} aria-hidden="true" />
              {t('evidenceRedactionPuzzle.badge', 'Privacy & Public Records · Untimed Practice')}
            </span>
            <h1 style={{ margin: '0.45rem 0 0.35rem' }}>
              {isPlainLanguage
                ? t('evidenceRedactionPuzzle.plainTitle', 'Hide Private Info in Public Records Without Hiding Important Facts')
                : t('evidenceRedactionPuzzle.title', 'Civic Evidence Redaction Puzzle: Publish Useful Records Without Exposing People')}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 720 }}>
              {isPlainLanguage
                ? t('evidenceRedactionPuzzle.plainSubtitle', 'Practise hiding phone numbers, addresses, and personal IDs from fictional records while keeping dates, fines, and official orders clear.')
                : t('evidenceRedactionPuzzle.subtitle', 'Redact synthetic civic records while preserving dates, official decisions, and public-interest details—with PII detection, irreversible export checks, and human review.')}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary redaction-puzzle__btn-sm"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <BookOpen size={15} aria-hidden="true" />
            {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
          </button>
        </div>

        <div className="redaction-puzzle__banner" role="note">
          <strong>{t('evidenceRedactionPuzzle.syntheticLabel', 'Synthetic Non-Personal Data:')}</strong>{' '}
          {NOT_LIVE_NOTICE} {EDUCATIONAL_DISCLAIMER}
        </div>

        {!isOnline && (
          <div className="redaction-puzzle__banner redaction-puzzle__banner--offline" role="status">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <WifiOff size={16} aria-hidden="true" />
              Offline Mode Active
            </strong>
            <p style={{ margin: '0.3rem 0 0' }}>
              All built-in synthetic redaction levels, PII detection, and export checks run fully offline. External official links require internet access.
            </p>
          </div>
        )}

        {error && (
          <div className="redaction-puzzle__banner redaction-puzzle__banner--error" role="alert">
            <strong>Unable to load redaction levels:</strong> {error}
          </div>
        )}

        <section aria-labelledby="redaction-consent-heading" className="redaction-puzzle__card">
          <h2 id="redaction-consent-heading" style={{ fontSize: '1.05rem', marginTop: 0 }}>
            {t('evidenceRedactionPuzzle.consentHeading', 'Consent-Gated Local Progress')} (
            {auth?.user ? `Signed in: ${auth.user.username}` : 'Guest Session'})
          </h2>
          <p style={{ margin: '0.25rem 0 0.65rem', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
            Progress is never saved unless you explicitly opt in. Only level action IDs and stage choices are stored locally—never personal identity details.
          </p>
          <div className="redaction-puzzle__controls-row">
            <label className="redaction-puzzle__consent-pill" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentToggle(e.target.checked)}
              />
              <span>I consent to saving my synthetic puzzle progress locally</span>
            </label>
            <button
              type="button"
              className="btn btn-secondary redaction-puzzle__btn-sm"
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

        <div className="redaction-puzzle__controls-row" role="search" aria-label="Filter redaction puzzle levels">
          <label htmlFor="redaction-search" style={{ fontWeight: 600 }}>
            Search levels
          </label>
          <input
            id="redaction-search"
            type="search"
            className="redaction-puzzle__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by drain, ration, hospital, school, or RTI"
          />

          <label htmlFor="redaction-domain" style={{ fontWeight: 600 }}>
            Record domain
          </label>
          <select
            id="redaction-domain"
            className="redaction-puzzle__input"
            style={{ maxWidth: 240 }}
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="all">All domains</option>
            {Object.entries(EVIDENCE_REDACTION_DOMAIN_LABELS).map(([key, val]) => (
              <option key={key} value={key}>
                {isPlainLanguage ? val.plainLabel : val.label}
              </option>
            ))}
          </select>
        </div>

        {isLoading && (
          <div role="status" aria-live="polite">
            <p>Loading synthetic redaction puzzle levels…</p>
            <div className="redaction-puzzle__skeleton" aria-hidden="true" />
            <div className="redaction-puzzle__skeleton" aria-hidden="true" />
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="redaction-puzzle__card" role="status">
            <p style={{ margin: 0 }}>
              {scenarios.length === 0
                ? 'No redaction puzzle levels are currently available.'
                : 'No levels match your search or domain filter.'}
            </p>
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <div className="redaction-puzzle__grid">
            {filtered.map((sc) => {
              const saved = savedMap[sc.slug];
              const health = summarizeSourceHealth(sc);
              const domainInfo = EVIDENCE_REDACTION_DOMAIN_LABELS[sc.domain];

              return (
                <article key={sc.slug} className="redaction-puzzle__card" style={{ margin: 0 }}>
                  <div className="redaction-puzzle__header-row">
                    <span className="redaction-puzzle__badge">
                      <EyeOff size={13} aria-hidden="true" />
                      Level {sc.levelNumber} &middot; {domainInfo ? (isPlainLanguage ? domainInfo.plainLabel : domainInfo.label) : sc.domain}
                    </span>
                    {health.hasFlaggedSources && (
                      <span className="redaction-puzzle__badge redaction-puzzle__badge--stale">
                        <AlertTriangle size={12} aria-hidden="true" />
                        Contains Flagged Source
                      </span>
                    )}
                  </div>

                  <h2 style={{ fontSize: '1.12rem', margin: '0.6rem 0 0.35rem' }}>
                    {isPlainLanguage ? sc.plainLanguageTitle : sc.title}
                  </h2>
                  <p style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                    {isPlainLanguage ? sc.plainLanguageSummary : sc.summary}
                  </p>
                  <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    <strong>Jurisdiction:</strong> {sc.jurisdiction} &middot; <strong>Effective:</strong> {sc.effectiveDate}
                  </p>

                  {saved && (
                    <p style={{ margin: '0 0 0.65rem', fontSize: '0.86rem' }}>
                      <span className="redaction-puzzle__badge redaction-puzzle__badge--verified">
                        {saved.completed ? 'Completed (Saved)' : 'In Progress (Saved)'}
                      </span>
                    </p>
                  )}

                  <Link
                    to={`/learn/civic-evidence-redaction-puzzle/${sc.slug}`}
                    className="btn btn-primary redaction-puzzle__btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <Play size={15} aria-hidden="true" />
                    {saved && !saved.completed ? 'Resume Level' : saved?.completed ? 'Review or Replay' : 'Start Level'}
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function CivicEvidenceRedactionScenario({
  scenario,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [prevKey, setPrevKey] = useState(`${actorId}:${scenario?.slug || 'none'}`);
  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [loadStatus, setLoadStatus] = useState(() =>
    scenario ? loadPuzzleProgress(scenario, { storage, actorId }) : { status: 'empty', session: null }
  );
  const [session, setSession] = useState(() =>
    loadStatus.session || (scenario ? createSessionState(scenario, GAME_MODES.PRACTICE) : null)
  );
  const [noteWarning, setNoteWarning] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState('');

  const scopeKey = `${actorId}:${scenario?.slug || 'none'}`;
  if (prevKey !== scopeKey) {
    setPrevKey(scopeKey);
    const nextConsent = getStorageConsent(storage, actorId);
    const nextLoaded = scenario
      ? loadPuzzleProgress(scenario, { storage, actorId })
      : { status: 'empty', session: null };
    setConsent(nextConsent);
    setLoadStatus(nextLoaded);
    setSession(nextLoaded.session || (scenario ? createSessionState(scenario, GAME_MODES.PRACTICE) : null));
    setNoteWarning(null);
    setSaveFeedback('');
  }

  if (isLoading) {
    return (
      <div className="section redaction-puzzle">
        <div className="container redaction-puzzle__container" role="status" aria-live="polite">
          <p>Loading synthetic redaction level…</p>
          <div className="redaction-puzzle__skeleton" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="section redaction-puzzle">
        <div className="container redaction-puzzle__container">
          <div className="redaction-puzzle__banner redaction-puzzle__banner--error" role="alert">
            <strong>Unable to load redaction level:</strong> {error}
          </div>
          <Link to="/learn/civic-evidence-redaction-puzzle" className="btn btn-secondary redaction-puzzle__btn">
            &larr; {t('evidenceRedactionPuzzle.allLevels', 'All Redaction Levels')}
          </Link>
        </div>
      </div>
    );
  }

  if (!scenario || !session) {
    return (
      <div className="section redaction-puzzle">
        <div className="container redaction-puzzle__container">
          <div className="redaction-puzzle__card" role="status">
            <h1 style={{ marginTop: 0 }}>Puzzle Level Unavailable</h1>
            <p>
              The requested redaction puzzle level could not be found or is temporarily unavailable.
            </p>
            <Link to="/learn/civic-evidence-redaction-puzzle" className="btn btn-primary redaction-puzzle__btn">
              &larr; {t('evidenceRedactionPuzzle.allLevels', 'All Redaction Levels')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const persistIfConsented = (nextSession) => {
    setSession(nextSession);
    if (consent && storage) {
      const res = savePuzzleProgress(scenario.slug, nextSession, { storage, actorId });
      if (res.saved) {
        setSaveFeedback('Progress saved locally.');
      }
    }
  };

  const handleConsentToggle = (nextGranted) => {
    const res = setStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    if (res.consentGranted) {
      savePuzzleProgress(scenario.slug, session, { storage, actorId });
      setSaveFeedback('Consent recorded and current level progress saved locally.');
    } else {
      setSaveFeedback('Storage consent withdrawn and saved progress removed.');
    }
  };

  const handleRestart = () => {
    const fresh = createSessionState(scenario, session.mode);
    setNoteWarning(null);
    persistIfConsented(fresh);
    setSaveFeedback('Puzzle restarted from a fresh synthetic draft.');
  };

  const handleClearSaved = () => {
    resetPuzzleProgress(scenario.slug, { storage, actorId });
    setSaveFeedback('Saved progress for this level has been deleted.');
  };

  const handleModeSwitch = (nextMode) => {
    persistIfConsented({ ...session, mode: nextMode });
  };

  const currentStage = !session.completed ? getStageById(scenario, session.currentStageId) : null;
  const hasSavedProgress = Boolean(loadStatus.session) || (consent && saveFeedback.includes('saved'));

  return (
    <div className={`section redaction-puzzle ${reducedMotion ? 'redaction-puzzle--reduced-motion' : ''}`}>
      <div className="container redaction-puzzle__container">
        <p style={{ marginBottom: '0.5rem' }}>
          <Link to="/learn/civic-evidence-redaction-puzzle" style={{ textDecoration: 'underline' }}>
            &larr; {t('evidenceRedactionPuzzle.allLevels', 'All Redaction Levels')}
          </Link>
        </p>

        <div className="redaction-puzzle__header-row">
          <div>
            <span className="redaction-puzzle__badge">
              <ShieldCheck size={14} aria-hidden="true" />
              {scenario.level}
            </span>
            <h1 style={{ margin: '0.45rem 0 0.3rem' }}>
              {isPlainLanguage ? scenario.plainLanguageTitle : scenario.title}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 740 }}>
              {isPlainLanguage ? scenario.plainLanguageSubtitle : scenario.subtitle}
            </p>
          </div>

          <div className="redaction-puzzle__controls-row" style={{ margin: 0 }}>
            <button
              type="button"
              className="btn btn-secondary redaction-puzzle__btn-sm"
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <BookOpen size={15} aria-hidden="true" />
              {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
            </button>

            <button
              type="button"
              className="btn btn-secondary redaction-puzzle__btn-sm"
              aria-pressed={session.mode === GAME_MODES.PRACTICE}
              onClick={() =>
                handleModeSwitch(
                  session.mode === GAME_MODES.PRACTICE ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE
                )
              }
            >
              {session.mode === GAME_MODES.PRACTICE ? 'Mode: Untimed Practice' : 'Mode: Guided Review'}
            </button>
          </div>
        </div>

        <div className="redaction-puzzle__banner" role="note">
          <strong>Synthetic Training Record:</strong> {scenario.fictionalNotice} {EDUCATIONAL_DISCLAIMER}
        </div>

        {!isOnline && (
          <div className="redaction-puzzle__banner redaction-puzzle__banner--offline" role="status">
            <strong>Offline Mode:</strong> Redaction practice, PII detection, and export checks continue offline.
          </div>
        )}

        {(loadStatus.status === 'migrated' || loadStatus.status === 'data_updated') && loadStatus.reason && (
          <div className="redaction-puzzle__banner redaction-puzzle__banner--warn" role="status">
            <strong>Progress Migrated:</strong> {loadStatus.reason}
          </div>
        )}

        <div className="redaction-puzzle__card">
          <div className="redaction-puzzle__controls-row" style={{ margin: 0, justifyContent: 'space-between' }}>
            <label className="redaction-puzzle__consent-pill" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentToggle(e.target.checked)}
              />
              <span>Save progress locally (consent required)</span>
            </label>

            <div className="redaction-puzzle__controls-row" style={{ margin: 0 }}>
              <button
                type="button"
                className="btn btn-secondary redaction-puzzle__btn-sm"
                onClick={handleRestart}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Restart Level
              </button>
              <button
                type="button"
                className="btn btn-secondary redaction-puzzle__btn-sm"
                onClick={handleClearSaved}
              >
                Reset Saved Progress
              </button>
            </div>
          </div>
          {saveFeedback && (
            <p role="status" aria-live="polite" style={{ margin: '0.45rem 0 0', fontSize: '0.88rem' }}>
              {saveFeedback}
            </p>
          )}
        </div>

        {session.completed ? (
          <RedactionDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onRestart={handleRestart}
            onClearSaved={handleClearSaved}
            hasSavedProgress={hasSavedProgress}
          />
        ) : (
          <>
            <RedactionDocumentEditor
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onSegmentActionChange={(segId, action) =>
                persistIfConsented(setSegmentAction(session, segId, action))
              }
            />

            <ExportCheckPanel
              scenario={scenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              noteWarning={noteWarning}
              onExportTechniqueChange={(techId) =>
                persistIfConsented(setExportHygiene(session, { exportTechniqueId: techId }))
              }
              onMetadataScrubChange={(checked) =>
                persistIfConsented(setExportHygiene(session, { metadataScrubbed: checked }))
              }
              onHumanReviewChange={(patch) => {
                const res = setHumanReviewInput(session, patch);
                setNoteWarning(res.noteCheck.blocked ? res.noteCheck.reason : null);
                persistIfConsented(res.session);
              }}
            />

            <RedactionBranchingStage
              scenario={scenario}
              stage={currentStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onSelectOption={(stageId, optId) =>
                persistIfConsented(applyStageDecision(scenario, session, stageId, optId))
              }
              onRevealHint={(stageId) =>
                persistIfConsented(revealHint(session, stageId))
              }
              onAdvanceStage={(stageId) =>
                persistIfConsented(advanceStage(scenario, session, stageId))
              }
            />
          </>
        )}

        <RedactionProvenancePanel
          scenario={scenario}
          isPlainLanguage={isPlainLanguage}
          isOnline={isOnline}
        />
      </div>
    </div>
  );
}

export default function CivicEvidenceRedactionPuzzlePage({
  scenarios = loadScenarios(EVIDENCE_REDACTION_SCENARIOS),
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { slug } = useParams();
  if (!slug) {
    return (
      <CivicEvidenceRedactionIndex
        scenarios={scenarios}
        storage={storage}
        isLoading={isLoading}
        error={error}
        isOnlineOverride={isOnlineOverride}
      />
    );
  }

  const scenario = findScenario(slug, scenarios);
  return (
    <CivicEvidenceRedactionScenario
      scenario={scenario}
      storage={storage}
      isLoading={isLoading}
      error={error}
      isOnlineOverride={isOnlineOverride}
    />
  );
}
