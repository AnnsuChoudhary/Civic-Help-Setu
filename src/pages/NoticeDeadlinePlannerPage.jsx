import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  findNoticeDeadlineScenario,
  loadNoticeDeadlineScenarios,
} from '../data/noticeDeadlineScenarios/index.js';
import {
  GAME_DISCLAIMER,
  LEVELS,
  STAGE_ORDER,
  SYNTHETIC_NOTICE_BANNER,
  computeChallengeSummary,
  evaluateBranchingPath,
  evaluateRuleVerification,
  formatIsoDate,
  validateScenarioPack,
} from '../services/noticeDeadlinePlannerService.js';
import {
  clearPlannerProgress,
  loadPlannerProgress,
  savePlannerProgress,
} from '../services/noticeDeadlinePlannerStorage.js';
import NoticeDocumentViewer from '../components/notice-planner/NoticeDocumentViewer.jsx';
import TimelineCalculatorPanel from '../components/notice-planner/TimelineCalculatorPanel.jsx';
import BranchingDecisionStage from '../components/notice-planner/BranchingDecisionStage.jsx';
import ActionChecklistSummary from '../components/notice-planner/ActionChecklistSummary.jsx';
import './NoticeDeadlinePlannerPage.css';

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function createInitialCalcInputs(scenario) {
  const firstRule = scenario?.rules?.[0] || null;
  return {
    ruleId: '',
    eventDate: scenario?.notice?.issuedDate || '',
    periodDays: firstRule?.defaultPeriodDays || 15,
    countingMode: firstRule?.countingMode || 'calendar_days',
    excludeStartDay: true,
    excludeSaturdays: false,
    holidaysText: '',
    excludedGapDays: 0,
    graceDays: 0,
    allowUnverifiedPreview: false,
  };
}

function createInitialSession(scenario) {
  return {
    stage: 'interpret',
    interpretations: {},
    calcInputs: createInitialCalcInputs(scenario),
    calculationVerified: false,
    calculatedResult: null,
    branchChoices: [],
    checklistTicks: {},
    hintsUsed: 0,
  };
}

export function NoticeDeadlinePlannerIndex({
  scenarios = loadNoticeDeadlineScenarios(),
  storage = defaultStorage(),
  isLoading = false,
  error = null,
  referenceDate = formatIsoDate(new Date()),
}) {
  const { t } = useLanguage();
  const { isOnline } = useNetwork();
  const [levelFilter, setLevelFilter] = useState('all');
  const [savedState, setSavedState] = useState(() => loadPlannerProgress(storage));

  const filtered = useMemo(() => {
    if (levelFilter === 'all') return scenarios;
    return scenarios.filter((s) => s.level === levelFilter);
  }, [scenarios, levelFilter]);

  const handleClearSaved = () => {
    clearPlannerProgress(storage);
    setSavedState({ ok: true, data: null });
  };

  return (
    <div className="section ndp-page">
      <div className="container ndp-container">
        <p className="ndp-breadcrumb">
          <Link to="/learn">All learning tools</Link>
        </p>

        <header className="ndp-header">
          <h1 className="ndp-title">
            <Calendar size={26} aria-hidden="true" />
            {t('noticeDeadlinePlanner.title', 'Government Notice Deadline Planner Challenge')}
          </h1>
          <p className="ndp-subtitle">
            {t(
              'noticeDeadlinePlanner.subtitle',
              'Practise reading fictional notices, identifying trigger dates, checking jurisdiction-verified rules, and building a reliable action timeline without time pressure.'
            )}
          </p>
        </header>

        {!isOnline && (
          <div className="ndp-banner ndp-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>{t('noticeDeadlinePlanner.offlineTitle', 'Offline mode active:')}</strong>{' '}
              {t(
                'noticeDeadlinePlanner.offlineBody',
                'All synthetic scenarios and deterministic timeline calculations remain available offline.'
              )}
            </div>
          </div>
        )}

        <div className="ndp-banner ndp-banner--info" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>{t('noticeDeadlinePlanner.syntheticLabel', 'Synthetic practice only:')}</strong>{' '}
            {SYNTHETIC_NOTICE_BANNER} {GAME_DISCLAIMER}
          </div>
        </div>

        {!savedState.ok && (
          <div className="ndp-banner ndp-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <p style={{ margin: '0 0 0.5rem' }}>{savedState.error}</p>
              <button type="button" className="btn btn-secondary ndp-btn" onClick={handleClearSaved}>
                <Trash2 size={15} aria-hidden="true" />
                Reset corrupted saved progress
              </button>
            </div>
          </div>
        )}

        {savedState.ok && savedState.data?.scenarioSlug && (
          <div className="ndp-banner ndp-banner--ok" role="region" aria-label="Resume saved challenge">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <strong>Saved practice session available:</strong> You previously consented to save progress
              for <code>{savedState.data.scenarioSlug}</code> (stage: {savedState.data.stage}).
              <div className="ndp-actions">
                <Link
                  to={`/learn/notice-deadline-planner/${savedState.data.scenarioSlug}`}
                  className="btn btn-primary ndp-btn"
                >
                  Resume saved challenge
                </Link>
                <button type="button" className="btn btn-secondary ndp-btn" onClick={handleClearSaved}>
                  <Trash2 size={15} aria-hidden="true" />
                  Delete saved data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Filter bar */}
        <div className="ndp-card" style={{ padding: '0.85rem 1rem' }}>
          <div className="ndp-field" style={{ marginBottom: 0 }}>
            <label htmlFor="ndp-level-filter">
              {t('noticeDeadlinePlanner.filterLevel', 'Filter scenarios by challenge level')}
            </label>
            <select
              id="ndp-level-filter"
              className="ndp-select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value="all">All levels ({scenarios.length})</option>
              {Object.values(LEVELS).map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading, Error, Empty, or Scenario Cards */}
        {isLoading ? (
          <div className="ndp-card" role="status" aria-busy="true" aria-live="polite">
            <p style={{ margin: 0 }}>Loading notice deadline scenarios...</p>
          </div>
        ) : error ? (
          <div className="ndp-banner ndp-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>{error}</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="ndp-card" role="status">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>No notice scenarios match this filter</h2>
            <p>
              Try resetting the level filter or check back once additional synthetic notice packs are published.
            </p>
            {levelFilter !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary ndp-btn"
                onClick={() => setLevelFilter('all')}
              >
                Show all levels
              </button>
            )}
          </div>
        ) : (
          <ul className="ndp-scenario-list">
            {filtered.map((s) => {
              const hasStaleOrUnverified = (s.rules || []).some(
                (r) => evaluateRuleVerification(r, referenceDate).status !== 'verified'
              );
              return (
                <li key={s.slug} className="ndp-scenario-card">
                  <div>
                    <div className="ndp-meta-row" style={{ marginBottom: '0.45rem' }}>
                      <span className="ndp-badge">{LEVELS[s.level]?.label || s.level}</span>
                      {hasStaleOrUnverified && (
                        <span className="ndp-badge ndp-badge--stale">Includes Unverified/Stale Rule Check</span>
                      )}
                      {s.available === false && (
                        <span className="ndp-badge ndp-badge--unverified">Unavailable</span>
                      )}
                    </div>
                    <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.15rem' }}>
                      <Link to={`/learn/notice-deadline-planner/${s.slug}`}>{s.title}</Link>
                    </h2>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                      {s.summary}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Issuer (fictional): {s.notice?.issuer}
                    </p>
                    <Link to={`/learn/notice-deadline-planner/${s.slug}`} className="btn btn-primary ndp-btn">
                      Start untimed challenge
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

export function NoticeDeadlinePlannerWorkspace({
  scenario,
  storage = defaultStorage(),
  referenceDate = formatIsoDate(new Date()),
}) {
  const { t, isPlainLanguage, togglePlainLanguage } = useLanguage();
  const { isOnline } = useNetwork();

  const validationProblems = useMemo(() => validateScenarioPack(scenario), [scenario]);

  const initialSaved = useMemo(() => loadPlannerProgress(storage), [storage]);
  const hasMatchingSaved = Boolean(
    initialSaved.ok && initialSaved.data && initialSaved.data.scenarioSlug === scenario?.slug
  );

  const [consentGranted, setConsentGranted] = useState(() => hasMatchingSaved);
  const [session, setSession] = useState(() => {
    if (hasMatchingSaved) {
      const saved = initialSaved.data;
      return {
        stage: STAGE_ORDER.includes(saved.stage) ? saved.stage : 'interpret',
        interpretations: saved.interpretations || {},
        calcInputs: saved.calcInputs || createInitialCalcInputs(scenario),
        calculationVerified: Boolean(saved.calculationVerified),
        calculatedResult: null,
        branchChoices: saved.branchChoices || [],
        checklistTicks: saved.checklistTicks || {},
        hintsUsed: Number(saved.hintsUsed || 0),
      };
    }
    return createInitialSession(scenario);
  });

  const [storageNotice, setStorageNotice] = useState(() =>
    !initialSaved.ok ? initialSaved.error : ''
  );
  const [revealedInterpHints, setRevealedInterpHints] = useState({});
  const stageContainerRef = useRef(null);
  const hasMountedRef = useRef(false);

  // Move focus to the stage container heading when changing stages (not on initial mount)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const targetHeading = stageContainerRef.current?.querySelector('h2[tabindex="-1"]');
    targetHeading?.focus();
  }, [session.stage]);

  const persistIfConsented = (nextSession, nextConsent = consentGranted) => {
    if (!nextConsent || !scenario?.slug) return;
    const ok = savePlannerProgress(
      {
        consentGranted: true,
        scenarioSlug: scenario.slug,
        ...nextSession,
        updatedAt: new Date().toISOString(),
      },
      storage
    );
    if (!ok) {
      setStorageNotice('Could not save progress in this browser.');
    }
  };

  const updateSession = (updater) => {
    setSession((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      persistIfConsented(next);
      return next;
    });
  };

  const handleToggleConsent = (checked) => {
    setConsentGranted(checked);
    if (checked) {
      const ok = savePlannerProgress(
        {
          consentGranted: true,
          scenarioSlug: scenario.slug,
          ...session,
          updatedAt: new Date().toISOString(),
        },
        storage
      );
      setStorageNotice(
        ok
          ? 'Consent saved. Practice progress (no personal details) is stored locally on this device.'
          : 'Could not access browser storage.'
      );
    } else {
      clearPlannerProgress(storage);
      setStorageNotice('Consent withdrawn and saved progress deleted from this device.');
    }
  };

  const handleRestart = () => {
    const fresh = createInitialSession(scenario);
    setSession(fresh);
    setRevealedInterpHints({});
    if (consentGranted) {
      savePlannerProgress(
        {
          consentGranted: true,
          scenarioSlug: scenario.slug,
          ...fresh,
          updatedAt: new Date().toISOString(),
        },
        storage
      );
    }
    setStorageNotice('Scenario restarted from Stage 1.');
  };

  const handleDeleteSaved = () => {
    clearPlannerProgress(storage);
    setConsentGranted(false);
    setStorageNotice('Saved progress deleted and storage consent cleared.');
  };

  if (validationProblems.length > 0) {
    return (
      <div className="section ndp-page">
        <div className="container ndp-container">
          <p className="ndp-breadcrumb">
            <Link to="/learn/notice-deadline-planner">All notice deadline challenges</Link>
          </p>
          <h1>Scenario validation error</h1>
          <div className="ndp-banner ndp-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <p style={{ marginTop: 0 }}>
                This scenario pack failed safety or schema validation and cannot be played until fixed:
              </p>
              <ul style={{ paddingLeft: '1.25rem', marginBottom: 0 }}>
                {validationProblems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const branchEvaluation = evaluateBranchingPath(scenario, session.branchChoices);
  const summary = computeChallengeSummary(scenario, session);
  const allInterpsAnswered = scenario.interpretations.every((q) => Boolean(session.interpretations[q.id]));

  const currentStageIndex = STAGE_ORDER.indexOf(session.stage);
  const highlightedClauseId =
    session.stage === 'branch'
      ? branchEvaluation.currentNode?.evidenceClauseId || null
      : session.stage === 'interpret'
        ? scenario.interpretations.find((q) => !session.interpretations[q.id])?.clauseId ||
          scenario.interpretations[0]?.clauseId ||
          null
        : null;

  return (
    <div className="section ndp-page">
      <div className="container ndp-container">
        <p className="ndp-breadcrumb">
          <Link to="/learn/notice-deadline-planner">All notice deadline challenges</Link>
        </p>

        <header className="ndp-header">
          <div className="ndp-title-row">
            <h1 className="ndp-title">
              <Calendar size={24} aria-hidden="true" />
              {scenario.title}
            </h1>
            <div className="ndp-meta-row">
              <span className="ndp-badge">{LEVELS[scenario.level]?.label || scenario.level}</span>
              <span className="ndp-badge">Untimed Practice</span>
            </div>
          </div>
          <p className="ndp-subtitle">{scenario.summary}</p>
        </header>

        {!isOnline && (
          <div className="ndp-banner ndp-banner--warning" role="status">
            <WifiOff size={18} aria-hidden="true" />
            <div>
              <strong>Offline mode:</strong> Deterministic timeline rules and local practice continue to work offline.
            </div>
          </div>
        )}

        <div className="ndp-banner ndp-banner--info" role="note">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Practice simulation only.</strong> {SYNTHETIC_NOTICE_BANNER} {GAME_DISCLAIMER}
          </div>
        </div>

        {/* Consent-gated storage & plain-language controls */}
        <section className="ndp-card" aria-label="Practice controls and consent-based saving">
          <div className="ndp-title-row">
            <label className="ndp-checkbox-label" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => handleToggleConsent(e.target.checked)}
              />
              <span>
                {t(
                  'noticeDeadlinePlanner.saveConsentLabel',
                  'Save my synthetic practice progress on this device (consent required; off by default)'
                )}
              </span>
            </label>

            <div className="ndp-actions" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="btn btn-secondary ndp-btn"
                aria-pressed={isPlainLanguage}
                onClick={togglePlainLanguage}
              >
                {isPlainLanguage ? 'Plain-language mode: ON' : 'Plain-language mode: OFF'}
              </button>
              <button type="button" className="btn btn-secondary ndp-btn" onClick={handleRestart}>
                <RotateCcw size={15} aria-hidden="true" />
                Restart
              </button>
              <button type="button" className="btn btn-secondary ndp-btn" onClick={handleDeleteSaved}>
                <Trash2 size={15} aria-hidden="true" />
                Delete saved data
              </button>
            </div>
          </div>
          {storageNotice && (
            <p role="status" aria-live="polite" style={{ margin: '0.45rem 0 0', fontSize: '0.88rem' }}>
              {storageNotice}
            </p>
          )}
        </section>

        {/* Multi-stage progress stepper */}
        <nav aria-label="Challenge stages">
          <ol className="ndp-stepper">
            {[
              { id: 'interpret', label: '1. Interpret Notice' },
              { id: 'calculate', label: '2. Timeline Rules' },
              { id: 'branch', label: '3. Branching Decisions' },
              { id: 'checklist', label: '4. Action Checklist' },
            ].map((step, idx) => {
              const isActive = session.stage === step.id;
              const isDone = idx < currentStageIndex;
              return (
                <li
                  key={step.id}
                  className={`ndp-step${isActive ? ' ndp-step--active' : ''}${isDone ? ' ndp-step--done' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  {step.label}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Fictional Notice Reference Viewer */}
        <NoticeDocumentViewer
          notice={scenario.notice}
          highlightedClauseId={highlightedClauseId}
          plainLanguage={isPlainLanguage}
          fictionalDisclaimer={scenario.fictionalDisclaimer}
        />

        {/* Active Stage */}
        <div ref={stageContainerRef}>
          {session.stage === 'interpret' && (
            <section className="ndp-card" aria-labelledby="ndp-interpret-stage-heading">
              <h2 id="ndp-interpret-stage-heading" tabIndex={-1} style={{ marginTop: 0, fontSize: '1.2rem' }}>
                Stage 1: Interpret the Fictional Notice &amp; Identify Trigger Dates
              </h2>
              <p style={{ marginTop: 0 }}>
                Read each notice clause carefully. Every answer shows its explanation, supporting evidence, and rule citation.
              </p>

              {scenario.interpretations.map((q, qIdx) => {
                const chosenId = session.interpretations[q.id] || '';
                const pickedOption = q.options.find((o) => o.id === chosenId) || null;
                const hints = q.hints || [];
                const hintCount = revealedInterpHints[q.id] || 0;

                return (
                  <div key={q.id} className="ndp-card" style={{ background: 'var(--bg-secondary)' }}>
                    <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                      <legend style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.45rem' }}>
                        Question {qIdx + 1}: {isPlainLanguage ? q.plainLanguagePrompt : q.prompt}
                      </legend>

                      {hints.length > 0 && (
                        <div style={{ marginBottom: '0.6rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary ndp-btn"
                            onClick={() => {
                              setRevealedInterpHints((prev) => ({
                                ...prev,
                                [q.id]: Math.min(hints.length, (prev[q.id] || 0) + 1),
                              }));
                              updateSession((prev) => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }));
                            }}
                            disabled={hintCount >= hints.length}
                            aria-expanded={hintCount > 0}
                          >
                            <HelpCircle size={15} aria-hidden="true" />
                            {hintCount === 0 ? 'Show hint' : hintCount < hints.length ? 'Next hint' : 'All hints shown'}
                          </button>
                          {hintCount > 0 && (
                            <div className="ndp-banner ndp-banner--info" role="status" aria-live="polite">
                              <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                                {hints.slice(0, hintCount).map((h) => (
                                  <li key={h}>{h}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {q.options.map((opt) => (
                        <label key={opt.id} className="ndp-option-label">
                          <input
                            type="radio"
                            name={`interp-${q.id}`}
                            value={opt.id}
                            checked={chosenId === opt.id}
                            onChange={() =>
                              updateSession((prev) => ({
                                ...prev,
                                interpretations: { ...prev.interpretations, [q.id]: opt.id },
                              }))
                            }
                          />
                          <span>{isPlainLanguage ? opt.plainLanguageText : opt.text}</span>
                        </label>
                      ))}
                    </fieldset>

                    {pickedOption && (
                      <div
                        className={`ndp-banner ${pickedOption.isCareful ? 'ndp-banner--ok' : 'ndp-banner--warning'}`}
                        role="status"
                        aria-live="polite"
                      >
                        <div>
                          <strong>{pickedOption.outcomeTitle}:</strong>{' '}
                          {isPlainLanguage ? pickedOption.plainLanguageOutcome : pickedOption.outcomeExplain}
                          <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
                            <strong>Supporting evidence:</strong> {pickedOption.evidenceRef} ·{' '}
                            <strong>Rule source:</strong> {pickedOption.ruleCitation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="ndp-actions">
                <button
                  type="button"
                  className="btn btn-primary ndp-btn"
                  disabled={!allInterpsAnswered}
                  onClick={() => updateSession((prev) => ({ ...prev, stage: 'calculate' }))}
                >
                  Continue to Stage 2: Timeline Rules
                </button>
                {!allInterpsAnswered && (
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    Answer all notice interpretation questions to unlock Stage 2.
                  </span>
                )}
              </div>
            </section>
          )}

          {session.stage === 'calculate' && (
            <>
              <TimelineCalculatorPanel
                rules={scenario.rules}
                challenge={scenario.calculationChallenge}
                calcInputs={session.calcInputs}
                onChangeInputs={(nextInputs) =>
                  updateSession((prev) => ({
                    ...prev,
                    calcInputs: nextInputs,
                    calculationVerified: false,
                    calculatedResult: null,
                  }))
                }
                onVerifyCalculation={(result, matchesChallenge) =>
                  updateSession((prev) => ({
                    ...prev,
                    calculationVerified: matchesChallenge,
                    calculatedResult: result,
                    stage: 'branch',
                  }))
                }
                calculationVerified={session.calculationVerified}
                plainLanguage={isPlainLanguage}
                onUseHint={() => updateSession((prev) => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }))}
                referenceDate={referenceDate}
              />
              <div className="ndp-actions">
                <button
                  type="button"
                  className="btn btn-secondary ndp-btn"
                  onClick={() => updateSession((prev) => ({ ...prev, stage: 'interpret' }))}
                >
                  Back to Stage 1: Notice Interpretation
                </button>
              </div>
            </>
          )}

          {session.stage === 'branch' && (
            <>
              <BranchingDecisionStage
                branchEvaluation={branchEvaluation}
                plainLanguage={isPlainLanguage}
                onChooseBranch={(choiceId) =>
                  updateSession((prev) => ({
                    ...prev,
                    branchChoices: [...prev.branchChoices, choiceId],
                  }))
                }
                onUndoLastBranch={() =>
                  updateSession((prev) => ({
                    ...prev,
                    branchChoices: prev.branchChoices.slice(0, -1),
                  }))
                }
                onContinueToChecklist={() =>
                  updateSession((prev) => ({
                    ...prev,
                    stage: 'checklist',
                  }))
                }
                onUseHint={() => updateSession((prev) => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }))}
              />
              <div className="ndp-actions">
                <button
                  type="button"
                  className="btn btn-secondary ndp-btn"
                  onClick={() => updateSession((prev) => ({ ...prev, stage: 'calculate' }))}
                >
                  Back to Stage 2: Timeline Calculator
                </button>
              </div>
            </>
          )}

          {session.stage === 'checklist' && (
            <ActionChecklistSummary
              scenario={scenario}
              sessionState={session}
              summary={summary}
              plainLanguage={isPlainLanguage}
              onToggleChecklist={(itemId, checked) =>
                updateSession((prev) => ({
                  ...prev,
                  checklistTicks: { ...prev.checklistTicks, [itemId]: checked },
                }))
              }
              onBackToBranch={() => updateSession((prev) => ({ ...prev, stage: 'branch' }))}
              onRestart={handleRestart}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function NoticeDeadlinePlannerPage({
  scenarios = loadNoticeDeadlineScenarios(),
  storage = defaultStorage(),
  isLoading = false,
  error = null,
  referenceDate = formatIsoDate(new Date()),
}) {
  const { slug } = useParams();

  if (!slug) {
    return (
      <NoticeDeadlinePlannerIndex
        scenarios={scenarios}
        storage={storage}
        isLoading={isLoading}
        error={error}
        referenceDate={referenceDate}
      />
    );
  }

  const scenario = findNoticeDeadlineScenario(slug, scenarios);
  if (!scenario || scenario.available === false) {
    return (
      <div className="section ndp-page">
        <div className="container ndp-container">
          <p className="ndp-breadcrumb">
            <Link to="/learn/notice-deadline-planner">All notice deadline challenges</Link>
          </p>
          <h1>Notice challenge unavailable</h1>
          <div className="ndp-banner ndp-banner--warning" role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              {!scenario
                ? 'The requested notice deadline challenge could not be found.'
                : 'This notice deadline challenge is currently marked unavailable while its rules are reviewed.'}
            </div>
          </div>
          <Link to="/learn/notice-deadline-planner" className="btn btn-primary ndp-btn">
            Return to challenge index
          </Link>
        </div>
      </div>
    );
  }

  return (
    <NoticeDeadlinePlannerWorkspace
      key={scenario.slug}
      scenario={scenario}
      storage={storage}
      referenceDate={referenceDate}
    />
  );
}
