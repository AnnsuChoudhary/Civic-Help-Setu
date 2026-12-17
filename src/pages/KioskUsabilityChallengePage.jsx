import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  MonitorCheck,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { useNetwork } from '../context/NetworkContext';
import {
  NON_DETERMINATION_NOTICE,
  SYNTHETIC_DATA_NOTICE,
  assessSourceCurrency,
  completeChallenge,
  createInitialSession,
  findScenarioBySlug,
  goToStage,
  listScenarios,
  recordInspectionAnswer,
  revealStageHint,
  selectBranchOption,
  selectInspectElement,
  toggleUsabilityFix,
  validateAllKioskScenarios,
} from '../services/kioskUsabilityService';
import {
  deleteAllKioskData,
  getKioskStorageConsent,
  loadKioskProgress,
  resetScenarioProgress,
  saveKioskProgress,
  setKioskStorageConsent,
} from '../services/kioskUsabilityStorage';
import KioskScreenSimulator from '../components/kioskUsability/KioskScreenSimulator';
import KioskBranchingStage from '../components/kioskUsability/KioskBranchingStage';
import KioskFixProposalStage from '../components/kioskUsability/KioskFixProposalStage';
import KioskDebriefPanel from '../components/kioskUsability/KioskDebriefPanel';
import KioskProvenancePanel from '../components/kioskUsability/KioskProvenancePanel';
import './KioskUsabilityChallengePage.css';

export default function KioskUsabilityChallengePage({
  initialLoadState = 'ready',
  scenariosOverride = null,
  referenceDate = undefined,
}) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { speakText, stopSpeaking, isSpeaking } = useAccessibility();
  const { isOnline } = useNetwork();

  const scenarios = useMemo(
    () => (Array.isArray(scenariosOverride) ? scenariosOverride : listScenarios()),
    [scenariosOverride]
  );

  const validationReport = useMemo(
    () => validateAllKioskScenarios(scenarios),
    [scenarios]
  );

  const activeScenario = useMemo(
    () => (slug ? findScenarioBySlug(slug, scenarios) : null),
    [slug, scenarios]
  );

  const [loadState, setLoadState] = useState(initialLoadState);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [consentGranted, setConsentGranted] = useState(() => getKioskStorageConsent());
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [trackedSlug, setTrackedSlug] = useState(() => activeScenario?.slug || null);
  const [resumeRestored, setResumeRestored] = useState(() => {
    if (!activeScenario) return false;
    const loaded = loadKioskProgress(activeScenario);
    return loaded.status === 'ready' && Boolean(loaded.session);
  });
  const [session, setSession] = useState(() => {
    if (!activeScenario) return null;
    const loaded = loadKioskProgress(activeScenario);
    return loaded.status === 'ready' && loaded.session
      ? loaded.session
      : createInitialSession(activeScenario);
  });

  const [focusTick, setFocusTick] = useState(0);
  const stageFocusRef = useRef(null);

  // Sync session cleanly when active scenario route changes (React 19 derived state pattern)
  const currentSlug = activeScenario?.slug || null;
  if (trackedSlug !== currentSlug) {
    setTrackedSlug(currentSlug);
    if (!activeScenario) {
      setSession(null);
      setResumeRestored(false);
    } else {
      const loaded = loadKioskProgress(activeScenario);
      setConsentGranted(loaded.consentGranted);
      if (loaded.status === 'ready' && loaded.session) {
        setResumeRestored(true);
        setSession(loaded.session);
        setStatusAnnouncement(
          `Resumed saved progress for ${activeScenario.title}. You can continue or restart.`
        );
      } else {
        setResumeRestored(false);
        setSession(createInitialSession(activeScenario));
        if (loaded.status === 'corrupted' && loaded.reason) {
          setStatusAnnouncement(loaded.reason);
        }
      }
    }
  }

  // Persist session only when user has explicitly granted consent
  useEffect(() => {
    if (!session || !consentGranted) return;
    saveKioskProgress(session);
  }, [session, consentGranted]);

  // Move focus to stage panel when user navigates stages or restarts
  useEffect(() => {
    if (focusTick === 0) return;
    stageFocusRef.current?.focus();
  }, [focusTick]);

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scenarios.filter((sc) => {
      const matchesDiff =
        difficultyFilter === 'all' ||
        sc.difficulty?.toLowerCase() === difficultyFilter.toLowerCase();
      if (!matchesDiff) return false;
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.subtitle.toLowerCase().includes(q) ||
        sc.kioskMeta?.locationLabel?.toLowerCase().includes(q)
      );
    });
  }, [scenarios, searchQuery, difficultyFilter]);

  const handleToggleConsent = () => {
    if (consentGranted) {
      deleteAllKioskData();
      setConsentGranted(false);
      setResumeRestored(false);
      setStatusAnnouncement('Saved kiosk progress deleted and local storage consent withdrawn.');
    } else {
      const res = setKioskStorageConsent(true);
      setConsentGranted(res.consentGranted);
      if (res.consentGranted && session) {
        saveKioskProgress(session);
      }
      setStatusAnnouncement('Local progress saving enabled with your consent.');
    }
  };

  const handleRestartScenario = () => {
    if (!activeScenario) return;
    const fresh = createInitialSession(activeScenario);
    setSession(fresh);
    setResumeRestored(false);
    setFocusTick((n) => n + 1);
    if (consentGranted) {
      resetScenarioProgress(activeScenario.slug);
      saveKioskProgress(fresh);
    }
    setStatusAnnouncement(`Restarted ${activeScenario.title} from Stage 1.`);
  };

  const handleStageChange = (nextIndex) => {
    setSession((prev) => (prev ? goToStage(prev, nextIndex) : prev));
    setFocusTick((n) => n + 1);
    setStatusAnnouncement(`Moved to Stage ${nextIndex + 1} of 3.`);
  };

  const handleComplete = () => {
    setSession((prev) => (prev ? completeChallenge(prev) : prev));
    setFocusTick((n) => n + 1);
    setStatusAnnouncement('Challenge debrief ready. Review your measurable usability fixes.');
  };

  const renderScenarioList = () => {
    if (loadState === 'loading') {
      return (
        <div role="status" aria-live="polite" aria-label="Loading kiosk scenarios">
          <div className="kiosk-skeleton" />
          <p className="kiosk-card__muted" style={{ marginTop: '0.75rem' }}>
            {t('common.loading', 'Loading...')} Loading fictional kiosk lab scenarios...
          </p>
        </div>
      );
    }

    if (loadState === 'error' || (scenarios.length > 0 && !validationReport.allValid)) {
      return (
        <div className="kiosk-state-box" role="alert">
          <AlertTriangle size={28} aria-hidden="true" />
          <h2>Unable to load kiosk scenarios</h2>
          <p>
            One or more synthetic scenario definitions failed validation. Retry loading or return to
            learning tools.
          </p>
          <button
            type="button"
            className="btn-primary kiosk-btn-sm"
            onClick={() => setLoadState('ready')}
          >
            Retry Lab Setup
          </button>
        </div>
      );
    }

    if (scenarios.length === 0 || filteredScenarios.length === 0) {
      return (
        <div className="kiosk-state-box" role="status">
          <BookOpen size={28} aria-hidden="true" />
          <h2>No kiosk scenarios match your filter</h2>
          <p>Try clearing your search or difficulty filter to view all practice kiosks.</p>
          {scenarios.length > 0 && (
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={() => {
                setSearchQuery('');
                setDifficultyFilter('all');
              }}
            >
              Show All Scenarios
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="kiosk-scenario-grid" role="list" aria-label="Fictional kiosk scenarios">
        {filteredScenarios.map((sc) => {
          const currency = assessSourceCurrency(sc, referenceDate);
          return (
            <article key={sc.id} className="kiosk-scenario-card" role="listitem">
              <div>
                <div className="kiosk-scenario-card__meta">
                  <span className="kiosk-badge">{sc.difficulty}</span>
                  <span className="kiosk-badge">~{sc.estimatedMinutes} min · Untimed</span>
                  {currency.isStale && (
                    <span className="kiosk-badge kiosk-badge--warning">Stale Source</span>
                  )}
                  {currency.hasUnverifiedContent && (
                    <span className="kiosk-badge kiosk-badge--unverified">Unverified Note</span>
                  )}
                </div>
                <h2 className="kiosk-card__title" style={{ marginTop: '0.65rem' }}>
                  {isPlainLanguage && sc.plainTitle ? sc.plainTitle : sc.title}
                </h2>
                <p className="kiosk-card__muted">
                  {isPlainLanguage && sc.plainSubtitle ? sc.plainSubtitle : sc.subtitle}
                </p>
              </div>
              <div className="kiosk-stage-footer" style={{ marginTop: '0.5rem' }}>
                <span className="kiosk-progress-text">{sc.residentProfile.name}</span>
                <Link
                  to={`/learn/kiosk-usability/${sc.slug}`}
                  className="btn-primary kiosk-btn-sm"
                >
                  Open Kiosk Lab
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  const renderScenarioWorkspace = () => {
    if (loadState === 'loading') {
      return <div className="kiosk-skeleton" role="status" aria-label="Loading kiosk scenario" />;
    }

    if (loadState === 'error') {
      return (
        <div className="kiosk-state-box" role="alert">
          <AlertTriangle size={28} aria-hidden="true" />
          <h2>Scenario could not be loaded</h2>
          <p>Please retry or return to the kiosk scenario directory.</p>
          <button
            type="button"
            className="btn-primary kiosk-btn-sm"
            onClick={() => setLoadState('ready')}
          >
            Retry
          </button>
        </div>
      );
    }

    if (!activeScenario || activeScenario.available === false) {
      return (
        <div className="kiosk-state-box" role="status">
          <AlertTriangle size={28} aria-hidden="true" />
          <h2>Kiosk scenario unavailable</h2>
          <p>
            The fictional kiosk scenario &ldquo;{slug}&rdquo; does not exist or is currently unavailable.
          </p>
          <Link to="/learn/kiosk-usability" className="btn-primary kiosk-btn-sm">
            Back to All Kiosk Scenarios
          </Link>
        </div>
      );
    }

    if (!session) return null;

    const [inspectStage, branchStage, fixStage] = activeScenario.stages;

    return (
      <div className="kiosk-workspace">
        {/* Resident & Fictional Kiosk Profile */}
        <div className="kiosk-resident-banner">
          <div>
            <strong>{activeScenario.residentProfile.name}</strong>
            <p className="kiosk-card__muted">
              {isPlainLanguage && activeScenario.residentProfile.plainContext
                ? activeScenario.residentProfile.plainContext
                : activeScenario.residentProfile.context}
            </p>
          </div>
          <div className="kiosk-stage-actions">
            {resumeRestored && (
              <span className="kiosk-badge kiosk-badge--ok">Saved progress restored</span>
            )}
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={handleRestartScenario}
            >
              <RotateCcw size={15} aria-hidden="true" /> Restart Scenario
            </button>
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={() => navigate('/learn/kiosk-usability')}
            >
              All Scenarios
            </button>
          </div>
        </div>

        {/* Multi-stage progress stepper */}
        <nav aria-label="Challenge stages">
          <ol className="kiosk-stepper">
            {[
              { idx: 0, label: '1. Inspect Screen', current: !session.completed && session.stageIndex === 0 },
              { idx: 1, label: '2. Branching Decision', current: !session.completed && session.stageIndex === 1 },
              { idx: 2, label: '3. Measurable Fixes', current: !session.completed && session.stageIndex === 2 },
            ].map((step) => (
              <li key={step.idx}>
                <button
                  type="button"
                  className={`kiosk-stepper__btn ${step.current ? 'is-active' : ''}`}
                  aria-current={step.current ? 'step' : undefined}
                  onClick={() => handleStageChange(step.idx)}
                >
                  {step.label}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className={`kiosk-stepper__btn ${session.completed ? 'is-active' : ''}`}
                aria-current={session.completed ? 'step' : undefined}
                disabled={!session.completed && (session.selectedFixIds || []).length === 0}
                onClick={handleComplete}
              >
                4. Usability Debrief
              </button>
            </li>
          </ol>
        </nav>

        <div ref={stageFocusRef} tabIndex={-1}>
          {session.completed ? (
            <KioskDebriefPanel
              scenario={activeScenario}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onRestart={handleRestartScenario}
              onBrowseScenarios={() => navigate('/learn/kiosk-usability')}
            />
          ) : session.stageIndex === 0 ? (
            <KioskScreenSimulator
              scenario={activeScenario}
              stage={inspectStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onSelectElement={(elId) =>
                setSession((prev) => selectInspectElement(prev, elId))
              }
              onClassifyElement={(elId, catId) => {
                setSession((prev) => recordInspectionAnswer(prev, activeScenario, elId, catId));
                setStatusAnnouncement(`Recorded classification for control.`);
              }}
              onRevealHint={(stageId) => {
                setSession((prev) => revealStageHint(prev, activeScenario, stageId));
                setStatusAnnouncement('Practice hint revealed.');
              }}
              onSpeakText={speakText}
              onNextStage={() => handleStageChange(1)}
            />
          ) : session.stageIndex === 1 ? (
            <KioskBranchingStage
              scenario={activeScenario}
              stage={branchStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onSelectBranchOption={(optId) => {
                setSession((prev) => selectBranchOption(prev, activeScenario, optId));
                setStatusAnnouncement('Decision recorded.');
              }}
              onRevealHint={(stageId) => {
                setSession((prev) => revealStageHint(prev, activeScenario, stageId));
                setStatusAnnouncement('Practice hint revealed.');
              }}
              onSpeakText={speakText}
              onPrevStage={() => handleStageChange(0)}
              onNextStage={() => handleStageChange(2)}
            />
          ) : (
            <KioskFixProposalStage
              scenario={activeScenario}
              stage={fixStage}
              session={session}
              isPlainLanguage={isPlainLanguage}
              onToggleFix={(fixId) => {
                setSession((prev) => toggleUsabilityFix(prev, activeScenario, fixId));
                setStatusAnnouncement('Updated usability fix selection.');
              }}
              onRevealHint={(stageId) => {
                setSession((prev) => revealStageHint(prev, activeScenario, stageId));
                setStatusAnnouncement('Practice hint revealed.');
              }}
              onSpeakText={speakText}
              onPrevStage={() => handleStageChange(1)}
              onComplete={handleComplete}
            />
          )}
        </div>

        <KioskProvenancePanel scenario={activeScenario} referenceDate={referenceDate} />
      </div>
    );
  };

  return (
    <main className="kiosk-page" id="main-content">
      <div className="kiosk-container">
        <Link to="/learn" className="kiosk-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          {t('kioskChallenge.backToLearn', 'All Civic Learning Tools')}
        </Link>

        <header className="kiosk-hero">
          <div className="kiosk-hero__top">
            <span className="kiosk-pill">
              <MonitorCheck size={15} aria-hidden="true" />
              {t('kioskChallenge.badge', 'Test Lab · Untimed Practice')}
            </span>
            <div className="kiosk-hero__controls">
              <button
                type="button"
                className="btn-secondary kiosk-btn-sm"
                aria-pressed={isPlainLanguage}
                onClick={togglePlainLanguage}
              >
                {isPlainLanguage ? 'Plain Language: On' : 'Plain Language: Off'}
              </button>
              {isSpeaking && (
                <button
                  type="button"
                  className="btn-secondary kiosk-btn-sm"
                  onClick={stopSpeaking}
                >
                  Stop Audio
                </button>
              )}
            </div>
          </div>

          <h1 className="kiosk-hero__title">
            {t(
              'kioskChallenge.title',
              'Public Digital Kiosk Usability Challenge: Help Every Resident Complete a Task'
            )}
          </h1>
          <p className="kiosk-hero__subtitle">
            {t(
              'kioskChallenge.subtitle',
              'Inspect fictional public kiosk screens for confusing labels, inaccessible controls, language barriers, and privacy risks, then propose measurable usability fixes.'
            )}
          </p>

          <div className="kiosk-notices">
            <div className="kiosk-alert kiosk-alert--info" role="note">
              <ShieldCheck size={17} aria-hidden="true" />
              <p>{SYNTHETIC_DATA_NOTICE}</p>
            </div>
            <div className="kiosk-alert kiosk-alert--info" role="note">
              <AlertTriangle size={17} aria-hidden="true" />
              <p>{NON_DETERMINATION_NOTICE}</p>
            </div>
          </div>
        </header>

        {/* Offline Banner (local synthetic practice still works) */}
        {!isOnline && (
          <div className="kiosk-alert kiosk-alert--warning" role="status" style={{ marginBottom: '1rem' }}>
            <WifiOff size={17} aria-hidden="true" />
            <p>
              <strong>Offline Mode:</strong> You appear to be offline. All synthetic kiosk scenarios and
              local usability calculations continue working without network access; external citation
              links require connectivity.
            </p>
          </div>
        )}

        {/* Consent-Gated Local Storage Control */}
        <section className="kiosk-consent-bar" aria-label="Local progress storage consent">
          <div className="kiosk-consent-bar__info">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <strong>
                {t('kioskChallenge.consentHeading', 'Consent-Gated Local Progress')}
              </strong>
              <span>
                {consentGranted
                  ? 'Saving is ON (explicit consent granted). No personal documents or IDs are ever stored.'
                  : 'Saving is OFF by default. Your answers stay only in memory unless you opt in to resume later.'}
              </span>
            </div>
          </div>
          <div className="kiosk-consent-bar__actions">
            <button
              type="button"
              className={consentGranted ? 'btn-secondary kiosk-btn-sm' : 'btn-primary kiosk-btn-sm'}
              onClick={handleToggleConsent}
            >
              {consentGranted ? (
                <>
                  <Trash2 size={15} aria-hidden="true" /> Delete Saved Data & Withdraw Consent
                </>
              ) : (
                'Allow Local Save to Resume Later'
              )}
            </button>
          </div>
        </section>

        {/* Live screen-reader status announcements */}
        <div className="sr-only" role="status" aria-live="polite">
          {statusAnnouncement}
        </div>

        {!slug && loadState === 'ready' && (
          <div className="kiosk-filter-bar" role="search" aria-label="Filter kiosk scenarios">
            <label htmlFor="kiosk-search" className="sr-only">
              Search kiosk scenarios
            </label>
            <input
              id="kiosk-search"
              type="search"
              className="kiosk-input"
              placeholder="Search fictional kiosk scenarios (ration, hospital, tax)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <label htmlFor="kiosk-difficulty" className="sr-only">
              Filter by difficulty
            </label>
            <select
              id="kiosk-difficulty"
              className="kiosk-select"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
            >
              <option value="all">All Levels</option>
              <option value="Foundational">Foundational</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        )}

        {slug ? renderScenarioWorkspace() : renderScenarioList()}
      </div>
    </main>
  );
}
