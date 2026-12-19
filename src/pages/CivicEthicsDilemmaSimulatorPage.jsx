import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { useOptionalAuth } from '../context/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ETHICS_DOMAIN_LABELS, ETHICS_SCENARIOS } from '../data/civicEthicsScenarios';
import {
  applyBranchDecision,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  findScenario,
  getNodeById,
  isRedactionNodeReady,
  loadScenarios,
  NOT_LIVE_NOTICE,
  revealNextHint,
  setRedactionChoice,
  SIMULATOR_MODES,
  submitRedactionNode,
  summarizeSourceHealth,
  SYNTHETIC_DATA_NOTICE,
} from '../services/civicEthicsService';
import {
  clearAllEthicsProgress,
  getStorageConsent,
  listSavedProgress,
  loadScenarioProgress,
  resetScenarioProgress,
  saveScenarioProgress,
  setStorageConsent,
} from '../services/civicEthicsStorage';
import EthicsDebriefPanel from '../components/civicEthics/EthicsDebriefPanel';
import EthicsProvenancePanel from '../components/civicEthics/EthicsProvenancePanel';
import EthicsRedactionPanel from '../components/civicEthics/EthicsRedactionPanel';
import './CivicEthicsDilemmaSimulatorPage.css';

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function CivicEthicsIndex({
  scenarios,
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
  onRetry = null,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [consent, setConsent] = useState(() => getStorageConsent(storage, actorId));
  const [savedMap, setSavedMap] = useState(() => listSavedProgress(scenarios, { storage, actorId }));
  const [statusMessage, setStatusMessage] = useState('');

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

  const handleConsentChange = (nextGranted) => {
    const res = setStorageConsent(nextGranted, storage, actorId);
    setConsent(res.consentGranted);
    setSavedMap(listSavedProgress(scenarios, { storage, actorId }));
    setStatusMessage(
      nextGranted
        ? 'Local practice progress saving is enabled for this device.'
        : 'Storage consent revoked and saved ethics simulator progress deleted.'
    );
  };

  const handleResetAll = () => {
    clearAllEthicsProgress({ storage, actorId });
    setConsent(false);
    setSavedMap({});
    setStatusMessage('All saved ethics simulator progress and consent settings have been cleared.');
  };

  return (
    <section
      className={`section ethics-sim${reducedMotion ? ' ethics-sim--reduced-motion' : ''}`}
      aria-label="Civic Ethics Dilemma Simulator"
    >
      <div className="container ethics-sim__container">
        <div className="ethics-sim__header-row">
          <div>
            <span className="ethics-sim__eyebrow">Synthetic · Untimed · Non-competitive</span>
            <h1>Civic Ethics Dilemma Simulator</h1>
            <p className="ethics-sim__lead">
              Practice balancing transparency, privacy, and public interest through branching civic record
              scenarios and redaction decisions.
            </p>
          </div>
          <button
            type="button"
            className="ethics-sim__secondary-btn"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <BookOpen size={16} aria-hidden="true" />
            {isPlainLanguage ? 'Standard language' : 'Plain language'}
          </button>
        </div>

        {!isOnline && (
          <div className="ethics-sim__banner ethics-sim__banner--offline" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>
              Offline mode: all built-in synthetic scenarios remain available locally. External portal links
              require connectivity.
            </span>
          </div>
        )}

        <div className="ethics-sim__banner ethics-sim__banner--warn" role="note">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>
            {SYNTHETIC_DATA_NOTICE} {EDUCATIONAL_DISCLAIMER}
          </span>
        </div>

        <p className="ethics-sim__muted">{NOT_LIVE_NOTICE}</p>

        <div className="ethics-sim__card" aria-label="Progress persistence controls">
          <div className="ethics-sim__header-row">
            <label className="ethics-sim__consent-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentChange(e.target.checked)}
              />
              Save my practice progress locally on this device (optional, consent required)
            </label>
            <button type="button" className="ethics-sim__secondary-btn" onClick={handleResetAll}>
              <Trash2 size={15} aria-hidden="true" /> Reset &amp; delete saved data
            </button>
          </div>
          {statusMessage && (
            <p className="ethics-sim__muted" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </div>

        {isLoading && (
          <div className="ethics-sim__card" role="status" aria-live="polite">
            Loading synthetic ethics scenarios…
          </div>
        )}

        {!isLoading && error && (
          <div className="ethics-sim__banner ethics-sim__banner--error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>Could not load scenarios:</strong> {error}
              {onRetry && (
                <div>
                  <button type="button" className="ethics-sim__secondary-btn" onClick={onRetry}>
                    Try again
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {!isLoading && !error && (
          <>
            <div className="ethics-sim__controls-row">
              <label htmlFor="ethics-search" className="ethics-sim__muted">
                Search
              </label>
              <input
                id="ethics-search"
                type="search"
                className="ethics-sim__input"
                placeholder="Search title, topic, or jurisdiction"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label htmlFor="ethics-domain" className="ethics-sim__muted">
                Topic
              </label>
              <select
                id="ethics-domain"
                className="ethics-sim__select"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
              >
                <option value="all">All domains</option>
                {Object.entries(ETHICS_DOMAIN_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {filtered.length === 0 ? (
              <div className="ethics-sim__card" role="status">
                <p>No scenarios match your current filter. Try clearing the search or choosing another topic.</p>
              </div>
            ) : (
              <div className="ethics-sim__scenario-grid">
                {filtered.map((sc) => {
                  const saved = savedMap[sc.id];
                  const health = summarizeSourceHealth(sc.sources);
                  const resumeLabel = saved?.completed
                    ? 'Review debrief / replay'
                    : saved
                      ? 'Resume level'
                      : 'Start level';

                  return (
                    <article key={sc.id} className="ethics-sim__scenario-card">
                      <div>
                        <div className="ethics-sim__scenario-meta">
                          <span className="ethics-sim__meta-pill">Level {sc.level}</span>
                          <span className="ethics-sim__meta-pill">{sc.difficulty}</span>
                          <span className="ethics-sim__meta-pill">Synthetic</span>
                        </div>
                        <h2 className="ethics-sim__subhead">{sc.title}</h2>
                        <p className="ethics-sim__muted">
                          {isPlainLanguage ? sc.plainSummary : sc.summary}
                        </p>
                        <p className="ethics-sim__source-meta">
                          {sc.jurisdiction} · Effective {sc.effectiveDate}
                          {(health.stale > 0 || health.unverified > 0) && (
                            <> · {health.stale + health.unverified} source(s) flagged for review</>
                          )}
                        </p>
                      </div>
                      <div className="ethics-sim__submit-row">
                        <Link
                          to={`/learn/civic-ethics-dilemma-simulator/${sc.slug}`}
                          className="ethics-sim__primary-btn"
                        >
                          <Play size={15} aria-hidden="true" /> {resumeLabel}
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function CivicEthicsScenarioRunner({
  scenario,
  storage = browserStorage(),
  isOnlineOverride = null,
}) {
  const { isPlainLanguage, togglePlainLanguage } = useLanguage();
  const network = useNetwork();
  const auth = useOptionalAuth();
  const [reducedMotion] = useReducedMotion();
  const isOnline = isOnlineOverride !== null ? isOnlineOverride : network.isOnline;
  const actorId = auth?.user?.id || 'guest';

  const [session, setSession] = useState(() => {
    const saved = loadScenarioProgress(scenario.id, { storage, actorId });
    return saved || createSessionState(scenario, { mode: 'practice' });
  });
  const [announcement, setAnnouncement] = useState('');

  const persistIfConsented = (nextSession) => {
    saveScenarioProgress(scenario.id, nextSession, { storage, actorId });
  };

  const handleBranch = (nodeId, optionId, label) => {
    const next = applyBranchDecision(scenario, session, nodeId, optionId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement(`Recorded choice: ${label}`);
  };

  const handleRedactionSelect = (nodeId, fieldId, actionKey) => {
    const next = setRedactionChoice(scenario, session, nodeId, fieldId, actionKey);
    setSession(next);
    persistIfConsented(next);
  };

  const handleRedactionSubmit = (nodeId) => {
    const next = submitRedactionNode(scenario, session, nodeId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement('Submitted redaction decisions. Showing learning debrief.');
  };

  const handleRevealHint = (nodeId) => {
    const next = revealNextHint(scenario, session, nodeId);
    setSession(next);
    persistIfConsented(next);
    setAnnouncement('Revealed a learning hint.');
  };

  const handleModeToggle = (nextMode) => {
    const next = { ...session, mode: nextMode, updatedAt: new Date().toISOString() };
    setSession(next);
    persistIfConsented(next);
  };

  const handleRestart = () => {
    resetScenarioProgress(scenario.id, { storage, actorId });
    const fresh = createSessionState(scenario, { mode: session.mode });
    setSession(fresh);
    setAnnouncement('Level restarted.');
  };

  const activeNode = session.completed ? null : getNodeById(scenario, session.currentNodeId);
  const revealedCount = activeNode
    ? session.mode === 'guided'
      ? activeNode.hints.length
      : session.revealedHints?.[activeNode.id] || 0
    : 0;

  return (
    <section
      className={`section ethics-sim${reducedMotion ? ' ethics-sim--reduced-motion' : ''}`}
      aria-label={scenario.title}
    >
      <div className="container ethics-sim__container">
        <div className="ethics-sim__controls-row">
          <Link to="/learn/civic-ethics-dilemma-simulator" className="ethics-sim__secondary-btn">
            <ArrowLeft size={15} aria-hidden="true" /> All levels
          </Link>
          <button
            type="button"
            className="ethics-sim__secondary-btn"
            aria-pressed={isPlainLanguage}
            onClick={togglePlainLanguage}
          >
            <BookOpen size={15} aria-hidden="true" />
            {isPlainLanguage ? 'Standard language' : 'Plain language'}
          </button>
          <button
            type="button"
            className="ethics-sim__secondary-btn"
            aria-pressed={session.mode === 'guided'}
            onClick={() => handleModeToggle(session.mode === 'guided' ? 'practice' : 'guided')}
          >
            {session.mode === 'guided' ? SIMULATOR_MODES.guided.label : SIMULATOR_MODES.practice.label}
          </button>
          <button type="button" className="ethics-sim__secondary-btn" onClick={handleRestart}>
            <RotateCcw size={15} aria-hidden="true" /> Restart level
          </button>
        </div>

        <h1>{scenario.title}</h1>
        <p className="ethics-sim__muted">
          Level {scenario.level} · Synthetic fictional case · {scenario.jurisdiction} · Effective{' '}
          {scenario.effectiveDate}
        </p>

        {!isOnline && (
          <div className="ethics-sim__banner ethics-sim__banner--offline" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>Working offline using built-in synthetic scenario data.</span>
          </div>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>

        {session.completed ? (
          <EthicsDebriefPanel
            scenario={scenario}
            session={session}
            isPlainLanguage={isPlainLanguage}
            onRestart={handleRestart}
          />
        ) : activeNode ? (
          <>
            <div className="ethics-sim__card ethics-sim__card--highlight">
              <span className="ethics-sim__eyebrow">{activeNode.stepLabel}</span>
              <h2 className="ethics-sim__section-title">{activeNode.title}</h2>
              <p className="ethics-sim__lead">
                {isPlainLanguage ? activeNode.plainPrompt || activeNode.prompt : activeNode.prompt}
              </p>

              {activeNode.type === 'branch' && (
                <div className="ethics-sim__option-list" role="group" aria-label="Decision options">
                  {activeNode.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="ethics-sim__option-btn"
                      onClick={() => handleBranch(activeNode.id, option.id, option.label)}
                    >
                      {isPlainLanguage ? option.plainLabel || option.label : option.label}
                    </button>
                  ))}
                </div>
              )}

              {activeNode.type === 'redaction' && (
                <EthicsRedactionPanel
                  node={activeNode}
                  selections={session.redactionDecisions?.[activeNode.id] || {}}
                  onSelect={(fieldId, actionKey) =>
                    handleRedactionSelect(activeNode.id, fieldId, actionKey)
                  }
                  onSubmit={() => handleRedactionSubmit(activeNode.id)}
                  isReady={isRedactionNodeReady(scenario, session, activeNode.id)}
                  isPlainLanguage={isPlainLanguage}
                />
              )}

              {activeNode.hints?.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  {revealedCount < activeNode.hints.length && (
                    <button
                      type="button"
                      className="ethics-sim__secondary-btn"
                      onClick={() => handleRevealHint(activeNode.id)}
                    >
                      <Lightbulb size={15} aria-hidden="true" /> Show hint ({revealedCount}/
                      {activeNode.hints.length})
                    </button>
                  )}
                  {activeNode.hints.slice(0, revealedCount).map((hint, idx) => (
                    <div key={idx} className="ethics-sim__hint-box" role="note">
                      <strong>Hint {idx + 1}:</strong> {hint}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <EthicsProvenancePanel
              sources={scenario.sources}
              jurisdiction={scenario.jurisdiction}
              effectiveDate={scenario.effectiveDate}
            />
          </>
        ) : (
          <div className="ethics-sim__card" role="alert">
            <p>This scenario step is unavailable. Restart the level to begin safely.</p>
            <button type="button" className="ethics-sim__primary-btn" onClick={handleRestart}>
              Restart level
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function CivicEthicsDilemmaSimulatorPage({
  scenarios = loadScenarios(ETHICS_SCENARIOS),
  storage = browserStorage(),
  isLoading = false,
  error = null,
  isOnlineOverride = null,
}) {
  const { slug } = useParams();

  if (!slug) {
    return (
      <CivicEthicsIndex
        scenarios={scenarios}
        storage={storage}
        isLoading={isLoading}
        error={error}
        isOnlineOverride={isOnlineOverride}
      />
    );
  }

  const scenario = findScenario(slug, scenarios);
  if (!scenario) {
    return (
      <section className="section ethics-sim" aria-label="Scenario unavailable">
        <div className="container ethics-sim__container">
          <div className="ethics-sim__card" role="alert">
            <h1>Scenario unavailable</h1>
            <p>The requested ethics dilemma scenario could not be found or is no longer available.</p>
            <Link to="/learn/civic-ethics-dilemma-simulator" className="ethics-sim__primary-btn">
              Back to all scenarios
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <CivicEthicsScenarioRunner
      scenario={scenario}
      storage={storage}
      isOnlineOverride={isOnlineOverride}
    />
  );
}
