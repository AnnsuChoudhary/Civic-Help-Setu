import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  HelpCircle,
  Home,
  Layers,
  Leaf,
  Play,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trees,
  Users,
} from 'lucide-react';
import {
  CLAIM_RIGHT_TYPES,
  COLLABORATOR_ROLES,
  DIMENSION_META,
  FOREST_GAME_SCHEMA_VERSION,
  GAME_MODES,
  STEWARDSHIP_DIMENSIONS,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/forestCommonsSchema';
import {
  advanceToNextStage,
  applyDecision,
  computeStewardshipSnapshot,
  createGameSession,
  getDebriefSummary,
  getDefaultAvailableScenarioId,
  getLevelById,
  getNodeById,
  getOrderedLevels,
  getPackProvenanceSummary,
  isGameComplete,
  restartCurrentStage,
  revealHint,
  switchCollaboratorRole,
  switchMode,
  switchScenario,
} from '../../services/forestCommonsEngine';
import {
  deleteAllGameData,
  grantStorageConsent,
  loadProgressIfConsented,
  readStorageConsent,
  resetProgressOnly,
  resolveStorageScope,
  saveProgressWithConsent,
} from '../../services/forestCommonsStorage';
import {
  GameEmptyState,
  GameErrorState,
  GameLoadingState,
  OfflineNoticeBanner,
  ProvenanceAndSourcesPanel,
  RightsVsDutiesLegend,
  SourceReferenceCard,
  SyntheticAndNonInferenceBanner,
  UnavailableScenarioState,
} from './ForestCommonsBadges';
import ForestCommonsMap from './ForestCommonsMap';

const DIMENSION_ICONS = {
  individualTenure: Home,
  communityCommons: Users,
  ecologicalIntegrity: Leaf,
  dutyCompliance: ShieldCheck,
  participatoryEquity: Scale,
};

const OUTCOME_BADGE_MAP = {
  optimal_stewardship: { label: 'Optimal Stewardship', className: 'fcg-pill--success' },
  tradeoff_caution: { label: 'Trade-off Caution', className: 'fcg-pill--warning' },
  commons_strain: { label: 'Commons Strain', className: 'fcg-pill--danger' },
};

export default function ForestCommonsGame({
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
    if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0) {
      return { valid: false, isEmpty: true, errors: ['Empty scenario pack.'] };
    }
    const res = validateScenarioPack(scenarioPack);
    return { ...res, isEmpty: false };
  }, [scenarioPack]);

  const storageScope = useMemo(() => resolveStorageScope(actor), [actor]);
  const [consentGranted, setConsentGranted] = useState(() =>
    readStorageConsent({ actor })
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || FOREST_GAME_SCHEMA_VERSION,
      { actor }
    );
    return loaded.status === 'loaded' ? loaded.session : null;
  });

  const loadNotice = useMemo(() => {
    if (!scenarioPack) return null;
    const loaded = loadProgressIfConsented(
      scenarioPack.dataVersion,
      scenarioPack.schemaVersion || FOREST_GAME_SCHEMA_VERSION,
      { actor }
    );
    if (loaded.status === 'schema_mismatch' || loaded.status === 'data_version_mismatch') {
      return t(
        'forestGame.versionMismatchNotice',
        'Previously saved progress was from an older scenario or schema version and was safely cleared from resume.'
      );
    }
    return null;
  }, [actor, scenarioPack, t]);

  const [session, setSession] = useState(
    () =>
      initialSession ||
      createGameSession({
        pack: scenarioPack,
        referenceDate: effectiveRefDate,
      })
  );
  const [screenPhase, setScreenPhase] = useState(initialScreenPhase); // 'entry' | 'playing' | 'debrief'
  const [selectedMapZoneId, setSelectedMapZoneId] = useState(null);
  const [showLegend, setShowLegend] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  const optionButtonRefs = useRef([]);

  useEffect(() => {
    setConsentGranted(readStorageConsent({ actor }));
    if (scenarioPack) {
      const loaded = loadProgressIfConsented(
        scenarioPack.dataVersion,
        scenarioPack.schemaVersion || FOREST_GAME_SCHEMA_VERSION,
        { actor }
      );
      setSavedSnapshot(loaded.status === 'loaded' ? loaded.session : null);
    }
  }, [actor, scenarioPack]);

  useEffect(() => {
    if (!consentGranted || !packValidation.valid) return;
    if (screenPhase === 'entry' && session.history.length === 0) return;
    const result = saveProgressWithConsent(session, { actor });
    if (result.ok) {
      setSavedSnapshot(session);
    }
  }, [session, consentGranted, screenPhase, actor, packValidation.valid]);

  if (loading) {
    return (
      <div
        className={`fcg-shell ${reducedMotion ? 'fcg-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <GameLoadingState t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`fcg-shell ${reducedMotion ? 'fcg-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <GameErrorState error={error} onRetry={onRetry} t={t} />
      </div>
    );
  }

  if (!packValidation.valid) {
    if (packValidation.isEmpty) {
      return (
        <div
          className={`fcg-shell ${reducedMotion ? 'fcg-reduced-motion' : ''}`}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
        >
          <OfflineNoticeBanner isOnline={isOnline} t={t} />
          <GameEmptyState onReset={onResetPack} t={t} />
        </div>
      );
    }
    return (
      <div
        className={`fcg-shell ${reducedMotion ? 'fcg-reduced-motion' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <OfflineNoticeBanner isOnline={isOnline} t={t} />
        <GameErrorState
          error={packValidation.errors.join(' ')}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  const orderedLevels = getOrderedLevels(scenarioPack);
  const scenariosList = Object.values(scenarioPack.scenarios || {});
  const activeScenario = scenarioPack.scenarios?.[session.scenarioId] || scenariosList[0];
  const isScenarioUnavailable = activeScenario?.availability === 'unavailable';
  const currentLevel = getLevelById(scenarioPack, session.currentLevelId) || orderedLevels[0];
  const currentNode = getNodeById(currentLevel, session.currentNodeId);
  const snapshot = computeStewardshipSnapshot(session.metrics, session.history);
  const provenanceSummary = getPackProvenanceSummary(scenarioPack, effectiveRefDate);
  const debriefSummary = getDebriefSummary({
    pack: scenarioPack,
    session,
    referenceDate: effectiveRefDate,
  });
  const isPracticeMode = session.mode === GAME_MODES.PRACTICE_UNTIMED;
  const stageIndex = Math.max(
    0,
    orderedLevels.findIndex((lvl) => lvl.id === currentLevel?.id)
  );
  const allStagesComplete = isGameComplete(scenarioPack, session);
  const activeRoleObj =
    COLLABORATOR_ROLES.find((r) => r.id === session.collaboratorRole) ||
    COLLABORATOR_ROLES[0];

  const handleConsentToggle = (checked) => {
    if (checked) {
      grantStorageConsent({ actor });
      setConsentGranted(true);
      const res = saveProgressWithConsent(session, { actor });
      if (res.ok) setSavedSnapshot(session);
      setStatusMessage(
        t(
          'forestGame.consentEnabledMsg',
          'Save consent enabled. Your local game progress will persist for this profile.'
        )
      );
    } else {
      deleteAllGameData({ actor });
      setConsentGranted(false);
      setSavedSnapshot(null);
      setStatusMessage(
        t(
          'forestGame.consentRevokedMsg',
          'Storage consent revoked and locally saved progress cleared.'
        )
      );
    }
  };

  const handleScenarioChange = (nextScenarioId) => {
    const nextSession = switchScenario({
      pack: scenarioPack,
      session,
      scenarioId: nextScenarioId,
      referenceDate: effectiveRefDate,
    });
    setSession(nextSession);
    setSelectedMapZoneId(null);
    if (screenPhase === 'debrief') {
      setScreenPhase('entry');
    }
    setStatusMessage(
      t('forestGame.scenarioSwitchedMsg', 'Switched active fictional forest village scenario.')
    );
  };

  const handleModeChange = (nextMode) => {
    setSession((prev) => switchMode({ session: prev, mode: nextMode }));
    setStatusMessage(
      nextMode === GAME_MODES.PRACTICE_UNTIMED
        ? t('forestGame.practiceModeMsg', 'Untimed Practice Mode enabled with guided hints.')
        : t('forestGame.collabModeMsg', 'Collaborative Village Reflection Mode enabled (still untimed, no leaderboard).')
    );
  };

  const handleRoleChange = (roleId) => {
    setSession((prev) => switchCollaboratorRole({ session: prev, collaboratorRole: roleId }));
    setStatusMessage(
      t('forestGame.roleSwitchedMsg', 'Updated active collaborative stewardship lens.')
    );
  };

  const handleStartFresh = () => {
    const fresh = createGameSession({
      pack: scenarioPack,
      scenarioId: session.scenarioId,
      mode: session.mode,
      collaboratorRole: session.collaboratorRole,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setSelectedMapZoneId(null);
    setScreenPhase('playing');
    setStatusMessage(
      t('forestGame.startedMsg', 'Started Stage 1 of the Forest Commons Stewardship Game.')
    );
  };

  const handleResumeSaved = () => {
    if (!savedSnapshot) return;
    setSession(savedSnapshot);
    setSelectedMapZoneId(null);
    setScreenPhase(
      isGameComplete(scenarioPack, savedSnapshot) ? 'debrief' : 'playing'
    );
    setStatusMessage(
      t('forestGame.resumedMsg', 'Resumed your saved stewardship session.')
    );
  };

  const handleSelectOption = (optionId) => {
    setSession((prev) =>
      applyDecision({
        pack: scenarioPack,
        session: prev,
        optionId,
        referenceDate: effectiveRefDate,
      })
    );
    setStatusMessage(
      t('forestGame.decisionRecordedMsg', 'Decision recorded. Review the legal and ecological evidence below.')
    );
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint({ session: prev, hintId }));
    setStatusMessage(
      t('forestGame.hintRevealedMsg', 'Practice hint revealed with zero score penalty.')
    );
  };

  const handleNextStep = () => {
    if (currentNode?.isTerminal) {
      if (stageIndex >= orderedLevels.length - 1) {
        setScreenPhase('debrief');
        setStatusMessage(
          t('forestGame.debriefReadyMsg', 'All 4 stages complete. Viewing educational debrief.')
        );
      } else {
        setSession((prev) => advanceToNextStage({ pack: scenarioPack, session: prev }));
        setSelectedMapZoneId(null);
        setStatusMessage(t('forestGame.nextStageMsg', 'Moved to the next stewardship stage.'));
      }
      return;
    }
    setSession((prev) => ({ ...prev, lastDecision: null }));
    setSelectedMapZoneId(null);
  };

  const handleRestartStage = () => {
    setSession((prev) => restartCurrentStage({ pack: scenarioPack, session: prev }));
    setSelectedMapZoneId(null);
    setScreenPhase('playing');
    setStatusMessage(
      t('forestGame.stageRestartedMsg', 'Current stage restarted cleanly.')
    );
  };

  const handleRestartAll = () => {
    const fresh = createGameSession({
      pack: scenarioPack,
      scenarioId: getDefaultAvailableScenarioId(scenarioPack),
      mode: session.mode,
      collaboratorRole: session.collaboratorRole,
      referenceDate: effectiveRefDate,
    });
    setSession(fresh);
    setSelectedMapZoneId(null);
    setScreenPhase('entry');
    if (consentGranted) {
      resetProgressOnly({ actor });
      setSavedSnapshot(null);
    }
    setStatusMessage(
      t('forestGame.fullResetMsg', 'Game reset to the entry briefing.')
    );
  };

  const handleDeleteSavedData = () => {
    deleteAllGameData({ actor });
    setConsentGranted(false);
    setSavedSnapshot(null);
    setStatusMessage(
      t('forestGame.deletedDataMsg', 'Saved progress deleted and storage consent cleared.')
    );
  };

  const handleOptionKeyDown = (event, index, total) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIdx = (index + 1) % total;
      optionButtonRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIdx = (index - 1 + total) % total;
      optionButtonRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div
      className={`fcg-shell ${reducedMotion ? 'fcg-reduced-motion' : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Screen-reader live status updates */}
      <div className="fcg-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      <OfflineNoticeBanner isOnline={isOnline} t={t} />

      <SyntheticAndNonInferenceBanner
        educationalNotice={scenarioPack.educationalNotice}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {/* Top Configuration & Consent Bar */}
      <section
        className="fcg-card fcg-controls-bar"
        aria-label="Game configuration and save controls"
      >
        <div className="fcg-controls-row">
          <div className="fcg-control-group">
            <label htmlFor="fcg-scenario-select" className="fcg-label">
              {t('forestGame.scenarioLabel', 'Fictional Forest Village Scenario')}
            </label>
            <select
              id="fcg-scenario-select"
              className="fcg-select"
              value={session.scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value)}
            >
              {scenariosList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {resolveTextVariant(sc.label, isPlainLanguage, t)}
                  {sc.availability === 'unavailable' ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="fcg-control-group">
            <span className="fcg-label">
              {t('forestGame.modeLabel', 'Play Style (Untimed • Zero Pressure)')}
            </span>
            <div
              className="fcg-mode-toggle"
              role="group"
              aria-label="Play mode selection"
            >
              <button
                type="button"
                className={`fcg-btn ${
                  isPracticeMode ? 'fcg-btn--primary' : 'fcg-btn--ghost'
                }`}
                aria-pressed={isPracticeMode}
                onClick={() => handleModeChange(GAME_MODES.PRACTICE_UNTIMED)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t('forestGame.practiceModeBtn', 'Practice Mode (Untimed)')}
              </button>
              <button
                type="button"
                className={`fcg-btn ${
                  !isPracticeMode ? 'fcg-btn--primary' : 'fcg-btn--ghost'
                }`}
                aria-pressed={!isPracticeMode}
                onClick={() => handleModeChange(GAME_MODES.COLLABORATIVE_REFLECTION)}
              >
                <Users size={15} aria-hidden="true" />
                {t('forestGame.collabModeBtn', 'Council Reflection')}
              </button>
            </div>
          </div>

          <div className="fcg-control-group">
            <label htmlFor="fcg-role-select" className="fcg-label">
              {t('forestGame.roleLabel', 'Collaborative Role Lens (No PII)')}
            </label>
            <select
              id="fcg-role-select"
              className="fcg-select"
              value={session.collaboratorRole}
              onChange={(e) => handleRoleChange(e.target.value)}
            >
              {COLLABORATOR_ROLES.map((role) => (
                <option key={role.id} value={role.id}>
                  {isPlainLanguage ? role.plainLabel : role.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="fcg-consent-bar">
          <label className="fcg-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => handleConsentToggle(e.target.checked)}
            />
            <span>
              <Save size={14} aria-hidden="true" />{' '}
              {t(
                'forestGame.consentLabel',
                'Save progress locally with explicit consent'
              )}{' '}
              <span className="fcg-muted-text">
                (Scope: <code>{storageScope}</code> • Zero personal data stored)
              </span>
            </span>
          </label>

          <div className="fcg-consent-actions">
            <button
              type="button"
              className="fcg-btn fcg-btn--ghost fcg-btn--sm"
              onClick={handleRestartAll}
            >
              <RotateCcw size={14} aria-hidden="true" />
              {t('forestGame.resetGameBtn', 'Reset Game')}
            </button>
            {consentGranted && (
              <button
                type="button"
                className="fcg-btn fcg-btn--danger-ghost fcg-btn--sm"
                onClick={handleDeleteSavedData}
              >
                <Trash2 size={14} aria-hidden="true" />
                {t('forestGame.deleteDataBtn', 'Clear Saved Data')}
              </button>
            )}
          </div>
        </div>

        {loadNotice && (
          <p className="fcg-inline-note" role="status">
            {loadNotice}
          </p>
        )}
      </section>

      {/* Unavailable Scenario Guard */}
      {isScenarioUnavailable ? (
        <UnavailableScenarioState
          scenario={activeScenario}
          isPlainLanguage={isPlainLanguage}
          onSwitchDefault={() =>
            handleScenarioChange(getDefaultAvailableScenarioId(scenarioPack))
          }
          t={t}
        />
      ) : (
        <>
          {/* ENTRY BRIEFING */}
          {screenPhase === 'entry' && (
            <div className="fcg-stack">
              <section className="fcg-card fcg-entry-card">
                <div className="fcg-entry-header">
                  <div>
                    <span className="fcg-pill fcg-pill--accent">
                      {t('forestGame.entryPill', '4-Stage Collaborative Briefing')}
                    </span>
                    <h2 className="fcg-entry-title">
                      {resolveTextVariant(activeScenario.label, isPlainLanguage, t)}
                    </h2>
                    <p className="fcg-entry-summary">
                      {resolveTextVariant(activeScenario.summary, isPlainLanguage, t)}
                    </p>
                  </div>
                  <div className="fcg-meta-box">
                    <div>
                      <span className="fcg-meta-label">Jurisdiction Model</span>
                      <strong>{activeScenario.jurisdiction}</strong>
                    </div>
                    <div>
                      <span className="fcg-meta-label">Effective Reference Date</span>
                      <strong>{activeScenario.effectiveDate}</strong>
                    </div>
                    <div>
                      <span className="fcg-meta-label">Active Role Lens</span>
                      <strong>
                        {isPlainLanguage ? activeRoleObj.plainLabel : activeRoleObj.label}
                      </strong>
                    </div>
                  </div>
                </div>

                {activeScenario.villageProfile && (
                  <div className="fcg-village-profile">
                    <div>
                      <span className="fcg-meta-label">Fictional Settlement</span>
                      <strong>{activeScenario.villageProfile.households}</strong>
                    </div>
                    <div>
                      <span className="fcg-meta-label">Commons Mosaic</span>
                      <strong>{activeScenario.villageProfile.commonsAreaHa}</strong>
                    </div>
                    <div>
                      <span className="fcg-meta-label">Local Livelihoods</span>
                      <strong>{activeScenario.villageProfile.keyLivelihoods}</strong>
                    </div>
                  </div>
                )}

                <div className="fcg-stage-preview-grid">
                  {orderedLevels.map((lvl) => (
                    <div key={lvl.id} className="fcg-stage-preview">
                      <span className="fcg-stage-preview__num">Stage {lvl.order}</span>
                      <strong>{resolveTextVariant(lvl.title, isPlainLanguage, t)}</strong>
                      <p>{resolveTextVariant(lvl.objective, isPlainLanguage, t)}</p>
                    </div>
                  ))}
                </div>

                <div className="fcg-entry-actions">
                  <button
                    type="button"
                    className="fcg-btn fcg-btn--primary fcg-btn--lg"
                    onClick={handleStartFresh}
                  >
                    <Play size={17} aria-hidden="true" />
                    {t('forestGame.startBtn', 'Start Forest Stewardship Game')}
                  </button>
                  {savedSnapshot && (
                    <button
                      type="button"
                      className="fcg-btn fcg-btn--secondary fcg-btn--lg"
                      onClick={handleResumeSaved}
                    >
                      <Compass size={17} aria-hidden="true" />
                      {t('forestGame.resumeBtn', 'Resume Saved Journey')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="fcg-btn fcg-btn--ghost"
                    aria-expanded={showLegend}
                    onClick={() => setShowLegend((v) => !v)}
                  >
                    {showLegend
                      ? t('forestGame.hideLegendBtn', 'Hide Rights vs. Duties Key')
                      : t('forestGame.showLegendBtn', 'Show Rights vs. Duties Key')}
                  </button>
                </div>

                <p className="fcg-workspace-crosslink">
                  Looking for operational Form A/B/C checklists or Gram Sabha resolution templates? Visit the{' '}
                  <Link to="/forest-rights-workspace">Forest Rights Workspace</Link>.
                </p>
              </section>

              {showLegend && (
                <RightsVsDutiesLegend isPlainLanguage={isPlainLanguage} t={t} />
              )}

              <ForestCommonsMap
                zones={activeScenario.mapZones || []}
                selectedZoneId={selectedMapZoneId}
                onSelectZone={setSelectedMapZoneId}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />

              <ProvenanceAndSourcesPanel
                provenanceSummary={provenanceSummary}
                referenceDate={effectiveRefDate}
                t={t}
              />
            </div>
          )}

          {/* GAMEPLAY SCREEN */}
          {screenPhase === 'playing' && currentLevel && currentNode && (
            <div className="fcg-stack">
              {/* Stage Progress Stepper */}
              <nav className="fcg-card fcg-stepper" aria-label="Game stage progress">
                <ol className="fcg-stepper__list">
                  {orderedLevels.map((lvl, idx) => {
                    const isDone = session.completedLevelIds.includes(lvl.id);
                    const isCurrent = lvl.id === currentLevel.id;
                    return (
                      <li
                        key={lvl.id}
                        className={`fcg-stepper__item ${
                          isCurrent ? 'is-current' : ''
                        } ${isDone ? 'is-done' : ''}`}
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        <span className="fcg-stepper__badge">
                          {isDone ? <CheckCircle2 size={14} aria-hidden="true" /> : idx + 1}
                        </span>
                        <span className="fcg-stepper__text">
                          {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              {/* 5-Dimension Stewardship Balance Dashboard */}
              <section
                className="fcg-card fcg-dashboard"
                aria-labelledby="fcg-dashboard-heading"
              >
                <div className="fcg-dashboard__top">
                  <div>
                    <h2 id="fcg-dashboard-heading" className="fcg-section-title">
                      {t(
                        'forestGame.dashboardTitle',
                        'Commons Balance: Rights, Duties & Ecology'
                      )}
                    </h2>
                    <p className="fcg-muted-text">
                      {resolveTextVariant(activeScenario.label, isPlainLanguage, t)} •{' '}
                      {isPlainLanguage ? activeRoleObj.plainLabel : activeRoleObj.label} •{' '}
                      {t('forestGame.untimedStatus', 'Untimed & Educational')}
                    </p>
                  </div>
                  <div className="fcg-score-pill-group">
                    <span className="fcg-pill fcg-pill--accent">
                      Stewardship Score: {session.score}
                      {session.maxPossibleScore > 0 ? ` / ${session.maxPossibleScore}` : ''}
                    </span>
                    <span className="fcg-pill fcg-pill--synthetic">
                      Balance Index: {snapshot.stewardshipBalanceIndex} / 100
                    </span>
                  </div>
                </div>

                <div className="fcg-metrics-grid">
                  {STEWARDSHIP_DIMENSIONS.map((dim) => {
                    const meta = DIMENSION_META[dim];
                    const Icon = DIMENSION_ICONS[dim] || Trees;
                    const value = session.metrics[dim] ?? 0;
                    return (
                      <div key={dim} className="fcg-metric-tile">
                        <div className="fcg-metric-tile__head">
                          <span className="fcg-metric-tile__name">
                            <Icon size={15} aria-hidden="true" />
                            {isPlainLanguage ? meta.plainLabel : meta.label}
                          </span>
                          <strong>{value}/100</strong>
                        </div>
                        <div
                          className="fcg-progress-track"
                          role="progressbar"
                          aria-label={isPlainLanguage ? meta.plainLabel : meta.label}
                          aria-valuenow={value}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="fcg-progress-fill"
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Interactive Village Commons Map */}
              <ForestCommonsMap
                zones={activeScenario.mapZones || []}
                activeZoneId={currentNode.mapZoneId || null}
                selectedZoneId={selectedMapZoneId}
                onSelectZone={setSelectedMapZoneId}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />

              {/* Decision / Stage Terminal Card */}
              <section
                className="fcg-card fcg-decision-card"
                aria-labelledby="fcg-stage-heading"
              >
                <div className="fcg-decision-card__head">
                  <div>
                    <span className="fcg-pill fcg-pill--accent">
                      Stage {stageIndex + 1} of {orderedLevels.length}
                    </span>
                    <h3 id="fcg-stage-heading" className="fcg-stage-title">
                      {resolveTextVariant(currentLevel.title, isPlainLanguage, t)}
                    </h3>
                    <p className="fcg-muted-text">
                      {resolveTextVariant(currentLevel.objective, isPlainLanguage, t)}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="fcg-btn fcg-btn--ghost fcg-btn--sm"
                    onClick={handleRestartStage}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    {t('forestGame.restartStageBtn', 'Restart Stage')}
                  </button>
                </div>

                {!currentNode.isTerminal ? (
                  <div className="fcg-node-body">
                    <p className="fcg-prompt">
                      {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                    </p>

                    {/* Practice Mode Hints (Zero Score Penalty) */}
                    {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                      <div className="fcg-hints-box">
                        {currentNode.hints.map((hint) => {
                          const isRevealed =
                            isPracticeMode || session.revealedHintIds.includes(hint.id);
                          return (
                            <div key={hint.id} className="fcg-hint-item">
                              {isRevealed ? (
                                <div className="fcg-hint-revealed" role="note">
                                  <HelpCircle size={16} aria-hidden="true" />
                                  <div>
                                    <strong>
                                      {t(
                                        'forestGame.hintPrefix',
                                        'Practice Hint (Zero Penalty):'
                                      )}
                                    </strong>{' '}
                                    <span>
                                      {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="fcg-btn fcg-btn--ghost fcg-btn--sm"
                                  onClick={() => handleRevealHint(hint.id)}
                                >
                                  <HelpCircle size={15} aria-hidden="true" />
                                  {t(
                                    'forestGame.revealHintBtn',
                                    'Show Practice Hint (Zero Penalty)'
                                  )}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Keyboard-navigable Options */}
                    <div
                      className="fcg-options-list"
                      role="group"
                      aria-label="Stewardship decision choices"
                    >
                      {(currentNode.options || []).map((opt, idx) => {
                        const tagMeta =
                          CLAIM_RIGHT_TYPES[opt.rightVsDutyTag] || CLAIM_RIGHT_TYPES.CFR;
                        return (
                          <button
                            key={opt.id}
                            ref={(el) => {
                              optionButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            className="fcg-option-btn"
                            onClick={() => handleSelectOption(opt.id)}
                            onKeyDown={(e) =>
                              handleOptionKeyDown(e, idx, currentNode.options.length)
                            }
                          >
                            <div className="fcg-option-btn__top">
                              <span className="fcg-option-btn__index">
                                Option {idx + 1}
                              </span>
                              <span className={`fcg-pill ${tagMeta.badgeClass}`}>
                                {isPlainLanguage ? tagMeta.plainLabel : tagMeta.label}
                              </span>
                            </div>
                            <span className="fcg-option-btn__label">
                              {resolveTextVariant(opt.label, isPlainLanguage, t)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Stage Complete & Immediate Evidence Feedback */
                  <div className="fcg-terminal-box">
                    <div className="fcg-terminal-summary">
                      <CheckCircle2 size={20} aria-hidden="true" />
                      <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                    </div>
                  </div>
                )}

                {/* Feedback & Preferred-Answer Evidence Panel */}
                {session.lastDecision && (
                  <section
                    className="fcg-feedback-panel"
                    aria-label="Decision reasoning and statutory evidence"
                  >
                    <div className="fcg-feedback-header">
                      <span
                        className={`fcg-pill ${
                          OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.className ||
                          'fcg-pill--accent'
                        }`}
                      >
                        {OUTCOME_BADGE_MAP[session.lastDecision.outcomeKind]?.label ||
                          'Outcome'}
                      </span>
                      <span className="fcg-feedback-points">
                        +{session.lastDecision.pointsEarned} /{' '}
                        {session.lastDecision.maxNodePoints} stewardship pts
                      </span>
                    </div>

                    <div className="fcg-feedback-block">
                      <h4>
                        {t(
                          'forestGame.outcomeReasoningHeading',
                          'Why This Outcome Occurred'
                        )}
                      </h4>
                      <p>
                        {resolveTextVariant(
                          session.lastDecision.reasoning,
                          isPlainLanguage,
                          t
                        )}
                      </p>
                    </div>

                    <div className="fcg-feedback-block fcg-feedback-block--preferred">
                      <h4>
                        {session.lastDecision.chosenWasPreferred
                          ? t(
                              'forestGame.preferredMatchedHeading',
                              'Evidence Supporting Your Preferred Choice'
                            )
                          : t(
                              'forestGame.preferredDiffHeading',
                              'Preferred Strategy & Supporting Evidence'
                            )}
                      </h4>
                      {!session.lastDecision.chosenWasPreferred &&
                        session.lastDecision.preferredOptionLabel && (
                          <p className="fcg-preferred-choice-line">
                            <strong>Preferred option:</strong>{' '}
                            {resolveTextVariant(
                              session.lastDecision.preferredOptionLabel,
                              isPlainLanguage,
                              t
                            )}
                          </p>
                        )}
                      <p>
                        {resolveTextVariant(
                          session.lastDecision.preferredEvidenceSummary,
                          isPlainLanguage,
                          t
                        )}
                      </p>
                    </div>

                    <div className="fcg-feedback-sources">
                      <h5>
                        {t(
                          'forestGame.citedReferencesHeading',
                          'Dated Statutory & Ecological References'
                        )}
                      </h5>
                      <div className="fcg-source-grid">
                        {(session.lastDecision.evidenceSources || []).map((src) => (
                          <SourceReferenceCard
                            key={src.id}
                            source={src}
                            referenceDate={effectiveRefDate}
                            t={t}
                          />
                        ))}
                      </div>
                    </div>

                    {currentNode.isTerminal && (
                      <div className="fcg-next-row">
                        <button
                          type="button"
                          className="fcg-btn fcg-btn--primary"
                          onClick={handleNextStep}
                        >
                          {stageIndex >= orderedLevels.length - 1
                            ? t(
                                'forestGame.viewDebriefBtn',
                                'View Educational Debrief'
                              )
                            : t(
                                'forestGame.nextStageBtn',
                                'Proceed to Next Stage'
                              )}
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {currentNode.isTerminal && !session.lastDecision && (
                  <div className="fcg-next-row">
                    <button
                      type="button"
                      className="fcg-btn fcg-btn--primary"
                      onClick={handleNextStep}
                    >
                      {stageIndex >= orderedLevels.length - 1
                        ? t('forestGame.viewDebriefBtn', 'View Educational Debrief')
                        : t('forestGame.nextStageBtn', 'Proceed to Next Stage')}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* DEBRIEF SCREEN */}
          {screenPhase === 'debrief' && (
            <div className="fcg-stack">
              <section
                className="fcg-card fcg-debrief-card"
                aria-labelledby="fcg-debrief-heading"
              >
                <div className="fcg-debrief-top">
                  <div>
                    <span className="fcg-pill fcg-pill--success">
                      <Award size={14} aria-hidden="true" />{' '}
                      {t('forestGame.debriefBadge', 'Educational Debrief Complete')}
                    </span>
                    <h2 id="fcg-debrief-heading" className="fcg-entry-title">
                      {t(
                        'forestGame.debriefTitle',
                        'Forest Commons Stewardship Reflection & Rights-Duties Balance'
                      )}
                    </h2>
                    <p className="fcg-muted-text">
                      {debriefSummary.disclaimer}
                    </p>
                  </div>
                  <div className="fcg-debrief-score-box">
                    <span className="fcg-meta-label">Stewardship Score (Untimed)</span>
                    <strong>
                      {debriefSummary.score} / {debriefSummary.maxPossibleScore} (
                      {debriefSummary.decisionAccuracyPct}%)
                    </strong>
                    <span className="fcg-muted-text">
                      Preferred strategies: {debriefSummary.preferredChoicesCount} /{' '}
                      {debriefSummary.totalDecisions}
                    </span>
                  </div>
                </div>

                <div className="fcg-debrief-highlights">
                  <div className="fcg-highlight-card">
                    <Layers size={18} aria-hidden="true" />
                    <div>
                      <span className="fcg-meta-label">Rights vs. Safeguards Balance</span>
                      <strong>
                        Rights {debriefSummary.snapshot.rightsBalancePct}/100 • Safeguards{' '}
                        {debriefSummary.snapshot.safeguardBalancePct}/100
                      </strong>
                    </div>
                  </div>
                  <div className="fcg-highlight-card">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <div>
                      <span className="fcg-meta-label">Strongest Dimension</span>
                      <strong>
                        {debriefSummary.strongestDimension.label} (
                        {debriefSummary.strongestDimension.value}/100)
                      </strong>
                    </div>
                  </div>
                  <div className="fcg-highlight-card">
                    <Scale size={18} aria-hidden="true" />
                    <div>
                      <span className="fcg-meta-label">Needs Ecological/Governance Care</span>
                      <strong>
                        {debriefSummary.weakestDimension.label} (
                        {debriefSummary.weakestDimension.value}/100)
                      </strong>
                    </div>
                  </div>
                </div>

                {session.history.length > 0 && (
                  <div className="fcg-history-review">
                    <h3>
                      {t('forestGame.journeyReviewHeading', 'Decision Journey & Evidence Log')}
                    </h3>
                    <ul className="fcg-history-list">
                      {session.history.map((item) => (
                        <li key={`${item.levelId}-${item.nodeId}`} className="fcg-history-item">
                          <div className="fcg-history-item__top">
                            <strong>
                              {resolveTextVariant(item.optionLabel, isPlainLanguage, t)}
                            </strong>
                            <span
                              className={`fcg-pill ${
                                item.chosenWasPreferred
                                  ? 'fcg-pill--success'
                                  : 'fcg-pill--warning'
                              }`}
                            >
                              {item.pointsEarned}/{item.maxNodePoints} pts
                            </span>
                          </div>
                          <p className="fcg-muted-text">
                            {resolveTextVariant(item.reasoning, isPlainLanguage, t)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="fcg-entry-actions">
                  <button
                    type="button"
                    className="fcg-btn fcg-btn--primary"
                    onClick={handleStartFresh}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    {t('forestGame.replayBtn', 'Replay This Fictional Village')}
                  </button>
                  <button
                    type="button"
                    className="fcg-btn fcg-btn--ghost"
                    onClick={() => setScreenPhase('entry')}
                  >
                    {t('forestGame.backToBriefingBtn', 'Back to Village Briefing')}
                  </button>
                </div>
              </section>

              <ProvenanceAndSourcesPanel
                provenanceSummary={provenanceSummary}
                referenceDate={effectiveRefDate}
                t={t}
              />
            </div>
          )}

          {!allStagesComplete && screenPhase === 'debrief' && (
            <p className="fcg-inline-note">
              Note: Some stages are not yet completed in this session.
            </p>
          )}
        </>
      )}
    </div>
  );
}
