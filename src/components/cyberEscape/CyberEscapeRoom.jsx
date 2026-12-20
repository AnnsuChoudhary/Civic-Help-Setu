import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  HelpCircle,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  CYBER_ESCAPE_SCHEMA_VERSION,
  DEFENSE_DIMENSIONS,
  DIMENSION_META,
  ESCAPE_MODES,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/cyberSafetySchema';
import {
  advanceAfterDecision,
  applyDecision,
  computeDefenseReadinessIndex,
  createEscapeSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getNodeById,
  getOrderedRooms,
  getPackProvenanceSummary,
  getRoomById,
  inspectClue,
  isEscapeComplete,
  restartCurrentRoom,
  revealHint,
  switchMode,
  switchScenario,
} from '../../services/cyberSafetyEngine';
import {
  deleteAllEscapeRoomData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/cyberSafetyStorage';
import {
  EscapeEmptyState,
  EscapeErrorState,
  EscapeLoadingState,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  SourceReferenceCard,
  SyntheticSafetyAndNonInferenceBanner,
  UnavailableScenarioState,
} from './CyberEscapeBadges';
import CyberMockScreen from './CyberMockScreen';

const DIMENSION_ICONS = {
  phishingDefense: ShieldAlert,
  otpHygiene: Lock,
  urlVerification: Compass,
  impersonationResistance: UserCheck,
  safeReporting: ShieldCheck,
};

const OUTCOME_BADGE_MAP = {
  safe_containment: {
    label: 'Safe Containment',
    plainLabel: 'Safe Choice',
    className: 'cse-pill--success',
  },
  caution_exposure: {
    label: 'Caution — Partial Exposure',
    plainLabel: 'Be Careful — Some Risk',
    className: 'cse-pill--warning',
  },
  compromise_risk: {
    label: 'High Compromise Risk',
    plainLabel: 'Risky Choice',
    className: 'cse-pill--danger',
  },
};

export default function CyberEscapeRoom({
  scenarioPack,
  isPlainLanguage = false,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  onResetPack = null,
  actor = null,
  t = (_key, fallback) => fallback,
  referenceDate = null,
  initialScreenPhase = 'entry',
  initialSession = null,
}) {
  const effectiveRefDate = useMemo(
    () => (referenceDate ? new Date(referenceDate) : new Date()),
    [referenceDate]
  );

  const packValidation = useMemo(() => {
    if (!scenarioPack || !Array.isArray(scenarioPack.rooms) || scenarioPack.rooms.length === 0) {
      return { valid: false, isEmpty: true, errors: ['Empty scenario pack.'] };
    }
    const res = validateScenarioPack(scenarioPack);
    return { ...res, isEmpty: false };
  }, [scenarioPack]);

  const storageScope = useMemo(() => resolveStorageScope(actor), [actor]);
  const [consentOverride, setConsentOverride] = useState(null);
  const consentGranted = useMemo(() => {
    if (consentOverride && consentOverride.scope === storageScope) {
      return consentOverride.granted;
    }
    return readStorageConsent({ actor });
  }, [actor, consentOverride, storageScope]);

  const initialLoadState = useMemo(() => {
    if (!scenarioPack) return { status: 'empty', session: null };
    return loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || CYBER_ESCAPE_SCHEMA_VERSION,
      { actor }
    );
  }, [actor, scenarioPack]);

  const [savedSnapshotOverride, setSavedSnapshotOverride] = useState(undefined);
  const savedSnapshot = useMemo(() => {
    if (savedSnapshotOverride !== undefined) return savedSnapshotOverride;
    return initialLoadState.status === 'loaded' ? initialLoadState.session : null;
  }, [initialLoadState, savedSnapshotOverride]);

  const loadNotice = useMemo(() => {
    if (
      initialLoadState.status === 'schema_mismatch' ||
      initialLoadState.status === 'data_version_mismatch'
    ) {
      return t(
        'cyberEscape.versionMismatchNotice',
        'Previously saved progress belonged to an older schema or data version and was safely cleared from resume.'
      );
    }
    return null;
  }, [initialLoadState.status, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createEscapeSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);
  const continueButtonRef = useRef(null);

  // Sync progress to localStorage strictly when explicit consent is granted
  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (screenPhase === 'entry' && session.history.length === 0) return;
    saveProgressWithConsent(session, { actor });
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  // Move keyboard focus smoothly to continue button after a decision is made
  useEffect(() => {
    if (session?.lastDecision && continueButtonRef.current) {
      continueButtonRef.current.focus?.();
    }
  }, [session?.lastDecision]);

  if (loading) {
    return (
      <div
        className={`cse-shell ${reducedMotion ? 'cse-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <EscapeLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`cse-shell ${reducedMotion ? 'cse-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <EscapeErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (packValidation.isEmpty || !packValidation.valid) {
    return (
      <div
        className={`cse-shell ${reducedMotion ? 'cse-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <EscapeEmptyState onResetPack={onResetPack} t={t} />
      </div>
    );
  }

  const orderedRooms = getOrderedRooms(scenarioPack);
  const activeScenario = scenarioPack.scenarios?.[session.scenarioId];
  const currentRoom = getRoomById(scenarioPack, session.currentRoomId) || orderedRooms[0];
  const currentNode = getNodeById(currentRoom, session.currentNodeId);
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const sourcesById = new Map(
    (provenanceSummary.sources || []).map((source) => [source.id, source])
  );
  const readinessIndex = computeDefenseReadinessIndex(session.metrics);
  const isPractice = session.mode === ESCAPE_MODES.PRACTICE_UNTIMED;

  const persistIfAllowed = (nextSession) => {
    if (!consentGranted) return;
    const res = saveProgressWithConsent(nextSession, { actor });
    if (res.ok) setSavedSnapshotOverride(nextSession);
  };

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentOverride({ scope: storageScope, granted: true });
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || CYBER_ESCAPE_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshotOverride(loaded.status === 'loaded' ? loaded.session : null);
      setStatusMessage(
        t(
          'cyberEscape.consentGrantedMsg',
          'Progress saving enabled for this device scope. Only non-sensitive gameplay state is stored.'
        )
      );
    } else {
      deleteAllEscapeRoomData({ actor });
      setConsentOverride({ scope: storageScope, granted: false });
      setSavedSnapshotOverride(null);
      setStatusMessage(
        t(
          'cyberEscape.consentRevokedMsg',
          'Saved escape-room progress deleted and local storage consent revoked.'
        )
      );
    }
  };

  const handleResetProgressOnly = () => {
    resetProgressOnly({ actor });
    setSavedSnapshotOverride(null);
    const fresh = createEscapeSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('entry');
    setStatusMessage(
      t('cyberEscape.progressResetMsg', 'Saved escape-room progress has been reset.')
    );
  };

  const handleScenarioChange = (nextId) => {
    const nextSession = switchScenario(session, scenarioPack, nextId, effectiveRefDate);
    setSession(nextSession);
    setStatusMessage(
      t('cyberEscape.scenarioChangedMsg', 'Switched fictional service account scenario.')
    );
  };

  const handleModeChange = (nextMode) => {
    const nextSession = switchMode(session, nextMode);
    setSession(nextSession);
    persistIfAllowed(nextSession);
    setStatusMessage(
      nextMode === ESCAPE_MODES.PRACTICE_UNTIMED
        ? t('cyberEscape.practiceModeMsg', 'Switched to Untimed Practice Mode (no scoring pressure).')
        : t('cyberEscape.guidedModeMsg', 'Switched to Guided Escape Run (untimed reflective scoring).')
    );
  };

  const handleStartFresh = () => {
    const fresh = createEscapeSession({
      pack: scenarioPack,
      scenarioId:
        activeScenario?.availability === 'available'
          ? session.scenarioId
          : getDefaultAvailableScenarioId(scenarioPack),
      mode: session.mode,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setScreenPhase('playing');
    persistIfAllowed(fresh);
    setStatusMessage(
      t('cyberEscape.startedMsg', 'Escape Room Room 1 started with fictional mock screens.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setScreenPhase(isEscapeComplete(savedSnapshot, scenarioPack) ? 'debrief' : 'playing');
    setStatusMessage(
      t('cyberEscape.resumedMsg', 'Resumed your saved escape-room session.')
    );
  };

  const handleInspectClue = (clueId) => {
    const next = inspectClue(session, clueId);
    setSession(next);
    persistIfAllowed(next);
  };

  const handleRevealHint = (hintId) => {
    const next = revealHint(session, hintId);
    setSession(next);
    persistIfAllowed(next);
  };

  const handleChooseOption = (optionId) => {
    const next = applyDecision(session, scenarioPack, optionId);
    setSession(next);
    persistIfAllowed(next);
    if (next.lastDecision) {
      setStatusMessage(
        `${next.lastDecision.isPreferred ? 'Preferred containment step chosen.' : 'Decision recorded.'} Review the reasoning and evidence below.`
      );
    }
  };

  const handleContinue = () => {
    const next = advanceAfterDecision(session, scenarioPack);
    setSession(next);
    persistIfAllowed(next);
    if (isEscapeComplete(next, scenarioPack)) {
      setScreenPhase('debrief');
      setStatusMessage(
        t('cyberEscape.completedMsg', 'All 5 rooms completed. Reviewing your cyber-safety debrief.')
      );
    } else {
      const nextRoom = getRoomById(scenarioPack, next.currentRoomId);
      setStatusMessage(
        `Moved to ${resolveTextVariant(nextRoom?.title, isPlainLanguage, t)}.`
      );
    }
  };

  const handleRestartRoom = () => {
    const next = restartCurrentRoom(session, scenarioPack);
    setSession(next);
    persistIfAllowed(next);
    setStatusMessage(
      `Restarted ${resolveTextVariant(currentRoom?.title, isPlainLanguage, t)}.`
    );
  };

  const handleOptionKeyDown = (event, index, total) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIdx = (index + 1) % total;
      optionButtonRefs.current[nextIdx]?.focus?.();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIdx = (index - 1 + total) % total;
      optionButtonRefs.current[prevIdx]?.focus?.();
    }
  };

  const progressPct = Math.round(
    (session.completedRoomIds.length / Math.max(1, orderedRooms.length)) * 100
  );

  return (
    <div
      className={`cse-shell ${reducedMotion ? 'cse-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticSafetyAndNonInferenceBanner
        educationalNotice={scenarioPack.educationalNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      <div className="cse-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {screenPhase === 'entry' && (
        <>
          <section className="cse-card cse-entry-card" aria-labelledby="cse-entry-heading">
            <div className="cse-entry-top">
              <div>
                <span className="cse-pill cse-pill--accent">
                  <KeyRound size={14} aria-hidden="true" />
                  <span>
                    {t('cyberEscape.roomsCountBadge', '5-Room Cyber-Safety Briefing')}
                  </span>
                </span>
                <h2 id="cse-entry-heading" className="cse-entry-title">
                  {t(
                    'cyberEscape.entryHeading',
                    'Defend a Fictional Service Account Against Real-World Scam Tactics'
                  )}
                </h2>
                <p className="cse-muted-text">
                  {t(
                    'cyberEscape.entryLead',
                    'Move through 5 interactive rooms — Phishing, OTP Theft, Fake Portals, Impersonation, and Safe Reporting — using mock screens only. No timers, no real logins, and no personal data.'
                  )}
                </p>
              </div>
            </div>

            <div className="cse-setup-grid">
              <div className="cse-setup-box">
                <label htmlFor="cse-scenario-select" className="cse-label">
                  {t('cyberEscape.scenarioLabel', '1. Select Fictional Account Scenario')}
                </label>
                <select
                  id="cse-scenario-select"
                  className="cse-select"
                  value={session.scenarioId}
                  onChange={(e) => handleScenarioChange(e.target.value)}
                >
                  {Object.values(scenarioPack.scenarios || {}).map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {resolveTextVariant(sc.title, isPlainLanguage, t)}
                    </option>
                  ))}
                </select>
                {activeScenario && (
                  <div className="cse-scenario-meta">
                    <span className="cse-code-tag">{activeScenario.fictionalAccountAlias}</span>
                    <p className="cse-muted-text">
                      {resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}
                    </p>
                  </div>
                )}
              </div>

              <fieldset className="cse-setup-box cse-fieldset">
                <legend className="cse-label">
                  {t('cyberEscape.modeLegend', '2. Choose Gameplay Mode (Always Untimed)')}
                </legend>
                <div className="cse-mode-options">
                  <label className="cse-radio-card">
                    <input
                      type="radio"
                      name="escapeMode"
                      value={ESCAPE_MODES.PRACTICE_UNTIMED}
                      checked={session.mode === ESCAPE_MODES.PRACTICE_UNTIMED}
                      onChange={() => handleModeChange(ESCAPE_MODES.PRACTICE_UNTIMED)}
                    />
                    <div>
                      <strong>
                        {t('cyberEscape.practiceModeLabel', 'Practice Mode (Untimed, No Score Pressure)')}
                      </strong>
                      <p className="cse-muted-text">
                        {t(
                          'cyberEscape.practiceModeDesc',
                          'Explore mock screens and hints freely with zero timers and no competitive score.'
                        )}
                      </p>
                    </div>
                  </label>

                  <label className="cse-radio-card">
                    <input
                      type="radio"
                      name="escapeMode"
                      value={ESCAPE_MODES.GUIDED_CHALLENGE}
                      checked={session.mode === ESCAPE_MODES.GUIDED_CHALLENGE}
                      onChange={() => handleModeChange(ESCAPE_MODES.GUIDED_CHALLENGE)}
                    />
                    <div>
                      <strong>
                        {t('cyberEscape.guidedModeLabel', 'Guided Escape Run (Untimed Educational Scoring)')}
                      </strong>
                      <p className="cse-muted-text">
                        {t(
                          'cyberEscape.guidedModeDesc',
                          'Track defense readiness points across all 5 rooms with immediate reasoning and evidence.'
                        )}
                      </p>
                    </div>
                  </label>
                </div>
              </fieldset>
            </div>

            {activeScenario?.availability === 'unavailable' ? (
              <UnavailableScenarioState
                scenario={activeScenario}
                isPlainLanguage={isPlainLanguage}
                onSelectDefault={() =>
                  handleScenarioChange(getDefaultAvailableScenarioId(scenarioPack))
                }
                t={t}
              />
            ) : (
              <>
                <div className="cse-rooms-preview" aria-label="Escape rooms overview">
                  {orderedRooms.map((room) => (
                    <div key={room.id} className="cse-room-preview-item">
                      <span className="cse-room-step-num">Room {room.order}</span>
                      <strong>{resolveTextVariant(room.title, isPlainLanguage, t)}</strong>
                      <p className="cse-muted-text">
                        {resolveTextVariant(room.objective, isPlainLanguage, t)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="cse-consent-box">
                  <div className="cse-consent-row">
                    <label className="cse-checkbox-label">
                      <input
                        type="checkbox"
                        checked={consentGranted}
                        onChange={(e) => handleToggleConsent(e.target.checked)}
                      />
                      <span>
                        {t(
                          'cyberEscape.consentLabel',
                          `Save my non-sensitive progress locally for scope "${storageScope}" so I can resume later (optional).`
                        )}
                      </span>
                    </label>
                  </div>
                  {loadNotice && (
                    <p className="cse-muted-text" role="status">
                      {loadNotice}
                    </p>
                  )}
                  <div className="cse-action-row">
                    <button
                      type="button"
                      className="cse-btn cse-btn--primary"
                      onClick={handleStartFresh}
                    >
                      <Play size={16} aria-hidden="true" />
                      <span>
                        {t('cyberEscape.startBtn', 'Start Cyber-Safety Escape Room')}
                      </span>
                    </button>

                    {savedSnapshot && consentGranted && (
                      <button
                        type="button"
                        className="cse-btn cse-btn--secondary"
                        onClick={handleResumeSaved}
                      >
                        <ArrowRight size={16} aria-hidden="true" />
                        <span>
                          {t(
                            'cyberEscape.resumeBtn',
                            `Resume Saved Run (${savedSnapshot.completedRoomIds?.length || 0}/${orderedRooms.length} rooms)`
                          )}
                        </span>
                      </button>
                    )}

                    {(savedSnapshot || consentGranted) && (
                      <button
                        type="button"
                        className="cse-btn cse-btn--ghost"
                        onClick={handleResetProgressOnly}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>{t('cyberEscape.resetBtn', 'Reset Progress')}</span>
                      </button>
                    )}

                    {consentGranted && (
                      <button
                        type="button"
                        className="cse-btn cse-btn--ghost"
                        onClick={() => handleToggleConsent(false)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        <span>{t('cyberEscape.revokeBtn', 'Delete Data & Revoke Consent')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>

          <ProvenanceAndSourcesPanel
            provenanceSummary={provenanceSummary}
            referenceDate={effectiveRefDate}
            t={t}
          />
        </>
      )}

      {screenPhase === 'playing' && currentRoom && currentNode && (
        <section className="cse-play-layout" aria-label="Active escape room workspace">
          <div className="cse-card cse-topbar">
            <div className="cse-topbar-left">
              <span className="cse-code-tag">
                {activeScenario?.fictionalAccountAlias || 'SYNTH-USER-01'}
              </span>
              <span className="cse-pill cse-pill--accent">
                {isPractice
                  ? t('cyberEscape.practicePill', 'Practice Mode • Untimed')
                  : t('cyberEscape.guidedPill', `Guided Run • Untimed • ${session.score} pts`)}
              </span>
            </div>

            <div className="cse-topbar-actions">
              <button
                type="button"
                className="cse-btn cse-btn--ghost"
                onClick={handleRestartRoom}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>{t('cyberEscape.restartRoomBtn', 'Restart Room')}</span>
              </button>
              <button
                type="button"
                className="cse-btn cse-btn--ghost"
                onClick={() => setScreenPhase('entry')}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>{t('cyberEscape.backToBriefingBtn', 'Briefing & Settings')}</span>
              </button>
            </div>
          </div>

          <div className="cse-card cse-progress-card">
            <div className="cse-progress-header">
              <span>
                Room {currentRoom.order} of {orderedRooms.length} •{' '}
                <strong>{resolveTextVariant(currentRoom.title, isPlainLanguage, t)}</strong>
              </span>
              <span>
                {session.completedRoomIds.length}/{orderedRooms.length} rooms cleared ({progressPct}%)
              </span>
            </div>
            <div
              className="cse-progressbar-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              aria-label="Escape room completion progress"
            >
              <div className="cse-progressbar-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <ol className="cse-stepper" aria-label="Rooms roadmap">
              {orderedRooms.map((room) => {
                const isDone = session.completedRoomIds.includes(room.id);
                const isCurrent = room.id === currentRoom.id;
                return (
                  <li
                    key={room.id}
                    className={`cse-step ${isDone ? 'cse-step--done' : ''} ${
                      isCurrent ? 'cse-step--current' : ''
                    }`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="cse-step-dot" aria-hidden="true">
                      {isDone ? '✓' : room.order}
                    </span>
                    <span className="cse-step-label">
                      {resolveTextVariant(room.title, isPlainLanguage, t)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="cse-card cse-metrics-card" aria-label="Defense health dashboard">
            <div className="cse-metrics-header">
              <h3 className="cse-subheading">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  {t(
                    'cyberEscape.metricsHeading',
                    'Fictional Account Defense Posture (Educational)'
                  )}
                </span>
              </h3>
              <span className="cse-pill cse-pill--accent">
                Readiness Index: {readinessIndex}/100
              </span>
            </div>
            <div className="cse-metrics-grid">
              {DEFENSE_DIMENSIONS.map((dim) => {
                const IconComp = DIMENSION_ICONS[dim] || ShieldCheck;
                const val = session.metrics?.[dim] ?? 0;
                const label = isPlainLanguage
                  ? DIMENSION_META[dim]?.plainLabel
                  : DIMENSION_META[dim]?.label;
                return (
                  <div key={dim} className="cse-metric-tile">
                    <div className="cse-metric-top">
                      <span className="cse-metric-name">
                        <IconComp size={14} aria-hidden="true" />
                        <span>{label}</span>
                      </span>
                      <strong>{val}%</strong>
                    </div>
                    <div className="cse-metric-bar">
                      <div className="cse-metric-bar-fill" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <article className="cse-card cse-room-card">
            <p className="cse-room-objective">
              <strong>{t('cyberEscape.objectiveLabel', 'Room Objective:')}</strong>{' '}
              {resolveTextVariant(currentRoom.objective, isPlainLanguage, t)}
            </p>

            {currentNode.mockScreen && (
              <CyberMockScreen
                mockScreen={currentNode.mockScreen}
                inspectedClueIds={session.inspectedClueIds}
                onInspectClue={handleInspectClue}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            )}

            <div className="cse-decision-prompt">
              <h3 className="cse-prompt-title">
                {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
              </h3>
            </div>

            {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
              <div className="cse-hints-bar">
                {currentNode.hints.map((hint, idx) => {
                  const revealed = session.revealedHintIds.includes(hint.id);
                  return (
                    <div key={hint.id} className="cse-hint-item">
                      {!revealed ? (
                        <button
                          type="button"
                          className="cse-btn cse-btn--ghost"
                          onClick={() => handleRevealHint(hint.id)}
                        >
                          <HelpCircle size={15} aria-hidden="true" />
                          <span>
                            {t('cyberEscape.showHintBtn', `Show Hint ${idx + 1} (No Penalty)`)}
                          </span>
                        </button>
                      ) : (
                        <div className="cse-hint-revealed" role="status">
                          <Sparkles size={15} aria-hidden="true" />
                          <span>{resolveTextVariant(hint.text, isPlainLanguage, t)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div
              className="cse-options-list"
              role="group"
              aria-label={t('cyberEscape.optionsGroupLabel', 'Choose your response')}
            >
              {(currentNode.options || []).map((option, idx) => {
                const isSelected = session.lastDecision?.optionId === option.id;
                const isLocked = Boolean(session.lastDecision);
                return (
                  <button
                    key={option.id}
                    ref={(el) => {
                      optionButtonRefs.current[idx] = el;
                    }}
                    type="button"
                    disabled={isLocked}
                    className={`cse-option-btn ${isSelected ? 'cse-option-btn--selected' : ''}`}
                    aria-pressed={isSelected}
                    onKeyDown={(e) =>
                      handleOptionKeyDown(e, idx, (currentNode.options || []).length)
                    }
                    onClick={() => handleChooseOption(option.id)}
                  >
                    <span className="cse-option-key">{idx + 1}</span>
                    <span className="cse-option-text">
                      {resolveTextVariant(option.label, isPlainLanguage, t)}
                    </span>
                  </button>
                );
              })}
            </div>

            {session.lastDecision &&
              session.lastDecision.nodeId === currentNode.id && (
                <section
                  className="cse-feedback-panel"
                  aria-live="polite"
                  aria-label="Decision feedback and supporting evidence"
                >
                  <div className="cse-feedback-header">
                    <span
                      className={`cse-pill ${
                        OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                        'cse-pill--accent'
                      }`}
                    >
                      {isPlainLanguage
                        ? OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.plainLabel
                        : OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label}
                    </span>
                    {!isPractice && (
                      <span className="cse-feedback-points">
                        +{session.lastDecision.pointsEarned} /{' '}
                        {session.lastDecision.nodeMaxPoints} pts
                      </span>
                    )}
                  </div>

                  <p className="cse-feedback-reasoning">
                    <strong>{t('cyberEscape.whyOutcomeLabel', 'Reasoning:')}</strong>{' '}
                    {resolveTextVariant(session.lastDecision.reasoning, isPlainLanguage, t)}
                  </p>

                  <div className="cse-preferred-box">
                    <div className="cse-preferred-title">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <strong>
                        {t(
                          'cyberEscape.preferredEvidenceHeading',
                          'Preferred Action & Supporting Evidence'
                        )}
                      </strong>
                    </div>
                    {session.lastDecision.preferredOptionLabel && (
                      <p className="cse-preferred-choice">
                        <strong>Recommended response:</strong>{' '}
                        {resolveTextVariant(
                          session.lastDecision.preferredOptionLabel,
                          isPlainLanguage,
                          t
                        )}
                      </p>
                    )}
                    <p className="cse-muted-text">
                      {resolveTextVariant(
                        session.lastDecision.preferredEvidenceSummary,
                        isPlainLanguage,
                        t
                      )}
                    </p>

                    <div className="cse-feedback-sources">
                      {(session.lastDecision.evidenceSourceIds || [])
                        .map((sid) => sourcesById.get(sid))
                        .filter(Boolean)
                        .map((src) => (
                          <SourceReferenceCard
                            key={src.id}
                            source={src}
                            referenceDate={effectiveRefDate}
                            t={t}
                          />
                        ))}
                    </div>
                  </div>

                  <div className="cse-feedback-actions">
                    <button
                      ref={continueButtonRef}
                      type="button"
                      className="cse-btn cse-btn--primary"
                      onClick={handleContinue}
                    >
                      <span>
                        {session.lastDecision.nextNodeId !== null
                          ? t('cyberEscape.nextChallengeBtn', 'Continue to Next Challenge')
                          : session.completedRoomIds.length + 1 >= orderedRooms.length
                            ? t('cyberEscape.finishEscapeBtn', 'Complete Escape & View Debrief')
                            : t('cyberEscape.nextRoomBtn', 'Proceed to Next Room')}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </section>
              )}
          </article>
        </section>
      )}

      {screenPhase === 'debrief' && (() => {
        const debrief = getDebriefSummary(session, scenarioPack, effectiveRefDate);
        return (
          <section className="cse-debrief-layout" aria-labelledby="cse-debrief-heading">
            <div className="cse-card cse-debrief-hero">
              <div className="cse-debrief-badge-row">
                <span className="cse-pill cse-pill--success">
                  <Award size={15} aria-hidden="true" />
                  <span>
                    {t('cyberEscape.escapeCompleteBadge', '5-Room Escape Drill Complete')}
                  </span>
                </span>
                <span className="cse-pill cse-pill--accent">
                  {debrief.practiceMode
                    ? 'Practice Mode (Untimed)'
                    : `Score: ${debrief.score}/${debrief.maxPossibleScore} (Untimed)`}
                </span>
              </div>

              <h2 id="cse-debrief-heading" className="cse-entry-title">
                {t(
                  'cyberEscape.debriefTitle',
                  'Debrief: Fictional Service Account Defense Summary'
                )}
              </h2>
              <p className="cse-muted-text">{debrief.disclaimer}</p>

              <div className="cse-debrief-stats">
                <div className="cse-stat-box">
                  <span className="cse-stat-label">Rooms Cleared</span>
                  <strong className="cse-stat-val">
                    {debrief.roomsCompleted} / {debrief.totalRooms}
                  </strong>
                </div>
                <div className="cse-stat-box">
                  <span className="cse-stat-label">Preferred Choices</span>
                  <strong className="cse-stat-val">
                    {debrief.preferredCount} / {debrief.totalDecisions}
                  </strong>
                </div>
                <div className="cse-stat-box">
                  <span className="cse-stat-label">Readiness Index</span>
                  <strong className="cse-stat-val">{debrief.readinessIndex}%</strong>
                </div>
                <div className="cse-stat-box">
                  <span className="cse-stat-label">Clues & Hints</span>
                  <strong className="cse-stat-val">
                    {debrief.cluesInspectedCount} clues • {debrief.hintsUsedCount} hints
                  </strong>
                </div>
              </div>

              <div className="cse-debrief-dimensions">
                <h3>{t('cyberEscape.dimensionSummaryTitle', 'Defense Skill Breakdown')}</h3>
                <div className="cse-metrics-grid">
                  {debrief.dimensionBreakdown.map((dim) => (
                    <div key={dim.id} className="cse-metric-tile">
                      <div className="cse-metric-top">
                        <span>{isPlainLanguage ? dim.plainLabel : dim.label}</span>
                        <strong>{dim.score}%</strong>
                      </div>
                      <div className="cse-metric-bar">
                        <div className="cse-metric-bar-fill" style={{ width: `${dim.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cse-takeaways-box">
                <h3>{t('cyberEscape.takeawaysTitle', 'Key Safe-Practice Takeaways')}</h3>
                <ul>
                  {debrief.keyTakeaways.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="cse-action-row">
                <button
                  type="button"
                  className="cse-btn cse-btn--primary"
                  onClick={handleStartFresh}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{t('cyberEscape.playAgainBtn', 'Play Again (Fresh Run)')}</span>
                </button>
                <button
                  type="button"
                  className="cse-btn cse-btn--secondary"
                  onClick={() => setScreenPhase('entry')}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>{t('cyberEscape.returnBriefingBtn', 'Return to Briefing')}</span>
                </button>
              </div>
            </div>

            <ProvenanceAndSourcesPanel
              provenanceSummary={debrief.provenanceSummary}
              referenceDate={effectiveRefDate}
              t={t}
            />
          </section>
        );
      })()}
    </div>
  );
}
