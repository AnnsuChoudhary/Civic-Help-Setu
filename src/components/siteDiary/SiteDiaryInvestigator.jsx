import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HelpCircle,
  Lightbulb,
  MessageSquareWarning,
  RotateCcw,
  Ruler,
  Scale,
} from 'lucide-react';
import {
  INVESTIGATOR_MODES,
  evaluateSourceProvenance,
  resolveTextVariant,
  validateScenarioPack,
} from '../../data/siteDiarySchema';
import {
  advanceToNextLevel,
  applyInvestigationDecision,
  checkChronologyOrder,
  createInvestigationSession,
  getCurrentLevel,
  getCurrentNode,
  getPackSourceProvenance,
  getSelectedWorksite,
  getSessionProgressSummary,
  jumpToLevel,
  moveChronologyEvent,
  restartCurrentLevel,
  restartInvestigation,
  revealHint,
  setSessionMode,
  setSessionWorksite,
} from '../../services/siteDiaryEngine';
import {
  deleteAllInvestigatorData,
  grantStorageConsent,
  hasStorageConsent,
  loadProgressIfConsented,
  resetProgressOnly,
  revokeStorageConsent,
  saveProgressWithConsent,
} from '../../services/siteDiaryStorage';
import {
  ConsentPrivacyBar,
  InvestigatorStateNotice,
  ProvenanceBanner,
  SyntheticDisclaimerBanner,
  SyntheticPhotoIllustration,
} from './SiteDiaryBadges';

const OUTCOME_LABELS = {
  verified_finding: {
    label: 'Verified Gap & Evidence-Backed',
    tone: 'verified',
  },
  cautious_verification: {
    label: 'Cautious Verification Step',
    tone: 'neutral',
  },
  unsupported_allegation_risk: {
    label: 'Unsupported Allegation Risk',
    tone: 'warning',
  },
  missed_gap: {
    label: 'Missed Evidence Gap',
    tone: 'warning',
  },
};

function DecisionFeedbackPanel({
  decision,
  sourceById,
  effectiveRefDate,
  isPlainLanguage,
  t,
  inline = false,
}) {
  if (!decision) return null;
  const outcome = OUTCOME_LABELS[decision.outcomeKind];

  return (
    <div
      className={`sdi-feedback-panel ${inline ? 'sdi-feedback-panel--inline' : ''}`}
      aria-live={inline ? 'polite' : undefined}
      aria-label={inline ? 'Previous step feedback' : undefined}
    >
      <div className="sdi-feedback-panel__top">
        <span className={`sdi-pill sdi-pill--${outcome?.tone || 'neutral'}`}>
          {outcome?.label || decision.outcomeKind}
        </span>
        <span className="sdi-feedback-panel__pts">
          +{decision.points} practice pts
        </span>
      </div>
      <p className="sdi-feedback-panel__reasoning">
        {resolveTextVariant(decision.reasoning, isPlainLanguage, t)}
      </p>
      <div className="sdi-feedback-panel__sources">
        <strong>Traceable Sources:</strong>
        <ul>
          {decision.evidenceSourceIds.map((srcId) => {
            const src = sourceById.get(srcId);
            if (!src) return null;
            const rev = evaluateSourceProvenance(src, effectiveRefDate);
            return (
              <li key={srcId}>
                {resolveTextVariant(src.title, isPlainLanguage, t)} (
                {src.jurisdiction}, Effective {src.effectiveDate} — {rev.statusLabel})
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function EvidenceArtifactCard({ item, source, provenance, isPlainLanguage, t }) {
  const kindLabels = {
    dated_photo: 'Dated Site Photo',
    measurement_sheet: 'Measurement Sheet (MB / BOQ)',
    contractor_update: 'Contractor Update (Unverified)',
    citizen_observation: 'Citizen Observation (Unverified)',
  };

  return (
    <article
      className={`sdi-evidence-card sdi-evidence-card--${item.kind}`}
      aria-label={resolveTextVariant(item.title, isPlainLanguage, t)}
    >
      <div className="sdi-evidence-card__header">
        <span className="sdi-pill sdi-pill--accent">
          {kindLabels[item.kind] || item.kind}
        </span>
        <span className="sdi-evidence-card__date">
          <CalendarClock size={14} aria-hidden="true" />
          <span>
            {item.date}
            {item.timeLabel ? ` • ${item.timeLabel}` : ''}
          </span>
        </span>
      </div>

      <h3 className="sdi-evidence-card__title">
        {resolveTextVariant(item.title, isPlainLanguage, t)}
      </h3>

      <p className="sdi-evidence-card__summary">
        {resolveTextVariant(item.summary, isPlainLanguage, t)}
      </p>

      {item.kind === 'dated_photo' && item.photoMeta && (
        <SyntheticPhotoIllustration
          photoMeta={item.photoMeta}
          date={item.date}
          title={resolveTextVariant(item.title, isPlainLanguage, t)}
        />
      )}

      {item.kind === 'measurement_sheet' && item.measurementMeta && (
        <div className="sdi-table-wrap">
          <table className="sdi-measurement-table">
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Promised</th>
                <th scope="col">Observed</th>
                <th scope="col">Variance Note</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{item.measurementMeta.itemCode}</td>
                <td>
                  {item.measurementMeta.promisedQty} {item.measurementMeta.unit}
                </td>
                <td>
                  {item.measurementMeta.observedQty} {item.measurementMeta.unit}
                </td>
                <td>{item.measurementMeta.varianceNote}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {item.kind === 'contractor_update' && item.contractorMeta && (
        <div className="sdi-meta-strip">
          <span>
            <strong>Log ID:</strong> {item.contractorMeta.entryId}
          </span>
          <span>
            <strong>Status Claimed:</strong> {item.contractorMeta.reportedStatus}
          </span>
          <span>
            <strong>Engineer Signed:</strong>{' '}
            {item.contractorMeta.signedByEngineer ? 'Yes' : 'No (Missing)'}
          </span>
        </div>
      )}

      {item.kind === 'citizen_observation' && item.citizenMeta && (
        <div className="sdi-meta-strip sdi-meta-strip--unverified">
          <span>
            <strong>Source Group:</strong> {item.citizenMeta.observerAlias}
          </span>
          <span>
            <strong>Corroboration Needed:</strong>{' '}
            {item.citizenMeta.corroborationNeeded ? 'Yes — verify with official records' : 'No'}
          </span>
        </div>
      )}

      {source && (
        <div className="sdi-evidence-card__provenance">
          <span
            className={`sdi-pill ${
              provenance?.isUnverified
                ? 'sdi-pill--unverified'
                : provenance?.isStale
                ? 'sdi-pill--warning'
                : 'sdi-pill--verified'
            }`}
          >
            {provenance?.statusLabel || 'Source'}
          </span>
          <span className="sdi-evidence-card__meta">
            Synthetic Sample • {source.jurisdiction} • Effective {source.effectiveDate}
          </span>
        </div>
      )}
    </article>
  );
}

export default function SiteDiaryInvestigator({
  scenarioPack,
  isPlainLanguage: externalPlainLanguage = false,
  onTogglePlainLanguage = null,
  isOnline = true,
  reducedMotion = false,
  loading = false,
  error = null,
  onRetry = null,
  t = (_key, fallback) => fallback,
  referenceDate = null,
}) {
  const [localPlainLanguage, setLocalPlainLanguage] = useState(externalPlainLanguage);
  const isPlainLanguage = onTogglePlainLanguage
    ? externalPlainLanguage
    : localPlainLanguage;

  const packValidation = useMemo(() => {
    if (!scenarioPack) return { valid: false, errors: ['Scenario pack missing.'] };
    return validateScenarioPack(scenarioPack);
  }, [scenarioPack]);

  const [session, setSession] = useState(() => {
    if (!scenarioPack || !packValidation.valid) return null;
    return createInvestigationSession(scenarioPack);
  });

  const [consentGranted, setConsentGranted] = useState(() => hasStorageConsent());
  const [savedNoticeTimestamp, setSavedNoticeTimestamp] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Re-initialize if scenarioPack prop changes cleanly
  useEffect(() => {
    if (scenarioPack && packValidation.valid) {
      setSession((prev) => {
        if (prev && prev.packId === scenarioPack.packId) return prev;
        return createInvestigationSession(scenarioPack);
      });
    } else {
      setSession(null);
    }
  }, [scenarioPack, packValidation.valid]);

  // Persist when explicit consent is active
  useEffect(() => {
    if (!consentGranted || !session || !scenarioPack) return;
    const res = saveProgressWithConsent(session, {
      schemaVersion: scenarioPack.schemaVersion,
      dataVersion: scenarioPack.dataVersion,
    });
    if (res.saved) {
      setSavedNoticeTimestamp(new Date().toLocaleTimeString());
    }
  }, [consentGranted, session, scenarioPack]);

  const savedSessionCheck = useMemo(() => {
    if (!consentGranted || !scenarioPack) return { status: 'no_consent', session: null };
    return loadProgressIfConsented({
      expectedSchemaVersion: scenarioPack.schemaVersion,
      expectedDataVersion: scenarioPack.dataVersion,
    });
  }, [consentGranted, scenarioPack]);

  const effectiveRefDate = useMemo(
    () => referenceDate || new Date('2026-12-19T00:00:00Z'),
    [referenceDate]
  );

  // Top-level loading / error / empty edge states
  if (loading) {
    return (
      <div className={`sdi-root ${reducedMotion ? 'sdi-reduced-motion' : ''}`}>
        <SyntheticDisclaimerBanner t={t} />
        <InvestigatorStateNotice state="loading" t={t} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`sdi-root ${reducedMotion ? 'sdi-reduced-motion' : ''}`}>
        <SyntheticDisclaimerBanner t={t} />
        <InvestigatorStateNotice
          state="error"
          errorMessage={typeof error === 'string' ? error : error.message}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  if (!scenarioPack || !Array.isArray(scenarioPack.levels) || scenarioPack.levels.length === 0) {
    return (
      <div className={`sdi-root ${reducedMotion ? 'sdi-reduced-motion' : ''}`}>
        <SyntheticDisclaimerBanner t={t} />
        <InvestigatorStateNotice state="empty" t={t} />
      </div>
    );
  }

  if (!packValidation.valid || !session) {
    return (
      <div className={`sdi-root ${reducedMotion ? 'sdi-reduced-motion' : ''}`}>
        <SyntheticDisclaimerBanner t={t} />
        <InvestigatorStateNotice
          state="error"
          errorMessage={packValidation.errors.join(' ')}
          onRetry={onRetry}
          t={t}
        />
      </div>
    );
  }

  const currentLevel = getCurrentLevel(scenarioPack, session);
  const currentNode = getCurrentNode(scenarioPack, session);
  const selectedWorksite = getSelectedWorksite(scenarioPack, session);
  const provenance = getPackSourceProvenance(
    scenarioPack,
    session.worksiteCode,
    effectiveRefDate
  );
  const summary = getSessionProgressSummary(scenarioPack, session, effectiveRefDate);

  const sourceById = new Map(scenarioPack.sources.map((s) => [s.id, s]));
  const evidenceById = new Map(scenarioPack.evidenceItems.map((e) => [e.id, e]));

  const currentNodeDecision = currentNode
    ? session.decisions.find(
        (d) => d.levelId === currentLevel?.id && d.nodeId === currentNode.id
      )
    : null;

  const lastLevelDecision =
    currentLevel && session.decisions.length > 0
      ? [...session.decisions]
          .reverse()
          .find((d) => d.levelId === currentLevel.id) || null
      : null;

  const activeEvidenceIds = currentNode?.evidenceItemIds || [];
  const activeEvidenceItems = activeEvidenceIds
    .map((id) => evidenceById.get(id))
    .filter(Boolean);

  const handleToggleConsent = (checked) => {
    if (checked) {
      grantStorageConsent();
      setConsentGranted(true);
      setLiveAnnouncement('Local progress saving enabled with explicit consent.');
    } else {
      revokeStorageConsent();
      resetProgressOnly();
      setConsentGranted(false);
      setSavedNoticeTimestamp(null);
      setLiveAnnouncement('Consent revoked and saved progress cleared.');
    }
  };

  const handleResumeSaved = () => {
    const loaded = loadProgressIfConsented({
      expectedSchemaVersion: scenarioPack.schemaVersion,
      expectedDataVersion: scenarioPack.dataVersion,
    });
    if (loaded.status === 'loaded' && loaded.session) {
      setSession(loaded.session);
      setLiveAnnouncement('Resumed saved investigation progress.');
    }
  };

  const handleResetProgress = () => {
    resetProgressOnly();
    setSession((prev) => restartInvestigation(scenarioPack, prev));
    setSavedNoticeTimestamp(null);
    setLiveAnnouncement('Investigation progress reset to Level 1.');
  };

  const handleDeleteAllData = () => {
    deleteAllInvestigatorData();
    setConsentGranted(false);
    setSavedNoticeTimestamp(null);
    setSession((prev) => restartInvestigation(scenarioPack, prev));
    setLiveAnnouncement('All saved data deleted and storage consent cleared.');
  };

  const handleWorksiteChange = (code) => {
    setSession((prev) => setSessionWorksite(scenarioPack, prev, code));
    setLiveAnnouncement(`Switched sample worksite to ${code}.`);
  };

  const handleModeChange = (mode) => {
    setSession((prev) => setSessionMode(prev, mode));
    setLiveAnnouncement(
      mode === 'guided_practice'
        ? 'Switched to Guided Practice mode (untimed).'
        : 'Switched to Self-Check Practice mode (untimed).'
    );
  };

  const handleChooseOption = (optionId) => {
    const next = applyInvestigationDecision(scenarioPack, session, optionId);
    setSession(next);
    const latest = next.decisions[next.decisions.length - 1];
    if (latest) {
      const outcomeMeta = OUTCOME_LABELS[latest.outcomeKind];
      setLiveAnnouncement(
        `Decision recorded: ${outcomeMeta?.label || latest.outcomeKind}. ${resolveTextVariant(
          latest.reasoning,
          isPlainLanguage,
          t
        )}`
      );
    }
  };

  const handleRevealHint = (hintId) => {
    setSession((prev) => revealHint(scenarioPack, prev, hintId));
    setLiveAnnouncement('Practice hint revealed. Zero points deducted.');
  };

  const handleMoveChronology = (levelId, eventId, direction) => {
    setSession((prev) => moveChronologyEvent(scenarioPack, prev, levelId, eventId, direction));
    setLiveAnnouncement(`Moved timeline item ${direction}.`);
  };

  const handleCheckChronology = (levelId) => {
    const next = checkChronologyOrder(scenarioPack, session, levelId);
    setSession(next);
    const check = next.chronologyChecked?.[levelId];
    if (check) {
      setLiveAnnouncement(
        `Chronology check: ${check.matchedCount} of ${check.totalCount} events in exact date order.`
      );
    }
  };

  const handleAdvanceLevel = () => {
    setSession((prev) => advanceToNextLevel(scenarioPack, prev));
    setLiveAnnouncement('Moved to next investigation step.');
  };

  const handleRestartLevel = () => {
    setSession((prev) => restartCurrentLevel(scenarioPack, prev));
    setLiveAnnouncement('Current level restarted.');
  };

  const handleSwitchAvailableWorksite = () => {
    const firstAvailable = scenarioPack.worksites.find((w) => w.availability === 'available');
    if (firstAvailable) {
      handleWorksiteChange(firstAvailable.worksiteCode);
    }
  };

  const chronologyOrderIds =
    currentLevel && Array.isArray(currentLevel.chronologyEvents)
      ? session.chronologyOrders?.[currentLevel.id] ||
        currentLevel.chronologyEvents.map((e) => e.id)
      : [];
  const chronologyMap = new Map(
    (currentLevel?.chronologyEvents || []).map((e) => [e.id, e])
  );
  const chronologyResult = currentLevel
    ? session.chronologyChecked?.[currentLevel.id] || null
    : null;

  return (
    <div className={`sdi-root ${reducedMotion ? 'sdi-reduced-motion' : ''}`}>
      <div className="sr-only" aria-live="polite" role="status">
        {liveAnnouncement}
      </div>

      <SyntheticDisclaimerBanner t={t} />

      {!isOnline && <InvestigatorStateNotice state="offline" t={t} />}

      <ConsentPrivacyBar
        consentGranted={consentGranted}
        hasSavedSession={savedSessionCheck.status === 'loaded'}
        lastSavedAt={savedNoticeTimestamp}
        onToggleConsent={handleToggleConsent}
        onResumeSaved={handleResumeSaved}
        onResetProgress={handleResetProgress}
        onDeleteAllData={handleDeleteAllData}
        t={t}
      />

      {/* Toolbar: Worksite, Untimed Mode, Plain Language */}
      <section
        className="sdi-controls"
        aria-label={t('siteDiary.controlsLabel', 'Investigation settings')}
      >
        <div className="sdi-control-field">
          <label htmlFor="sdi-worksite-select">
            {t('siteDiary.worksiteLabel', 'Synthetic Worksite Case')}
          </label>
          <select
            id="sdi-worksite-select"
            value={session.worksiteCode}
            onChange={(e) => handleWorksiteChange(e.target.value)}
          >
            {scenarioPack.worksites.map((ws) => (
              <option key={ws.worksiteCode} value={ws.worksiteCode}>
                {resolveTextVariant(ws.worksiteLabel, isPlainLanguage, t)}
                {ws.availability === 'unavailable' ? ' (Unavailable)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="sdi-control-field">
          <span className="sdi-control-label">
            <Clock size={14} aria-hidden="true" />
            <span>{t('siteDiary.modeLabel', 'Untimed Practice Mode')}</span>
          </span>
          <div className="sdi-mode-toggle" role="group" aria-label="Practice mode">
            {INVESTIGATOR_MODES.map((modeKey) => (
              <button
                key={modeKey}
                type="button"
                className={`sdi-btn ${
                  session.mode === modeKey ? 'sdi-btn--primary' : 'sdi-btn--secondary'
                }`}
                aria-pressed={session.mode === modeKey}
                onClick={() => handleModeChange(modeKey)}
              >
                {modeKey === 'guided_practice'
                  ? t('siteDiary.guidedMode', 'Guided Practice')
                  : t('siteDiary.selfCheckMode', 'Self-Check Practice')}
              </button>
            ))}
          </div>
        </div>

        <div className="sdi-control-field sdi-control-field--compact">
          <span className="sdi-control-label">
            <BookOpen size={14} aria-hidden="true" />
            <span>{t('siteDiary.languageStyleLabel', 'Reading Style')}</span>
          </span>
          <button
            type="button"
            className={`sdi-btn ${
              isPlainLanguage ? 'sdi-btn--primary' : 'sdi-btn--secondary'
            }`}
            aria-pressed={isPlainLanguage}
            onClick={() => {
              if (onTogglePlainLanguage) {
                onTogglePlainLanguage();
              } else {
                setLocalPlainLanguage((prev) => !prev);
              }
            }}
          >
            {isPlainLanguage
              ? t('siteDiary.plainLanguageOn', 'Plain Language: On')
              : t('siteDiary.plainLanguageOff', 'Plain Language: Off')}
          </button>
        </div>
      </section>

      <ProvenanceBanner
        provenance={provenance}
        isPlainLanguage={isPlainLanguage}
        t={t}
      />

      {selectedWorksite?.availability === 'unavailable' ? (
        <InvestigatorStateNotice
          state="unavailable"
          unavailableReason={resolveTextVariant(
            selectedWorksite.unavailableReason,
            isPlainLanguage,
            t
          )}
          onResetWorksite={handleSwitchAvailableWorksite}
          t={t}
        />
      ) : (
        <>
          {/* Progress Stepper */}
          <nav
            className="sdi-stepper"
            aria-label={t('siteDiary.levelStepperLabel', 'Investigation levels')}
          >
            <div className="sdi-stepper__stats">
              <span>
                <strong>
                  {summary.completedLevels} / {summary.totalLevels}
                </strong>{' '}
                {t('siteDiary.levelsCompleted', 'levels completed')}
              </span>
              <span>
                {t('siteDiary.learningScoreLabel', 'Learning Check Score')}:{' '}
                <strong>
                  {summary.score} / {summary.maxScore}
                </strong>{' '}
                ({t('siteDiary.untimedNonCompetitive', 'Untimed • Non-Competitive')})
              </span>
            </div>

            <ol className="sdi-stepper__list">
              {scenarioPack.levels.map((lvl, idx) => {
                const isDone = session.completedLevelIds.includes(lvl.id);
                const isCurrent = !session.isComplete && session.currentLevelIndex === idx;
                return (
                  <li key={lvl.id} className="sdi-stepper__item">
                    <button
                      type="button"
                      className={`sdi-step-btn ${isCurrent ? 'is-current' : ''} ${
                        isDone ? 'is-done' : ''
                      }`}
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => setSession((prev) => jumpToLevel(scenarioPack, prev, idx))}
                    >
                      <span className="sdi-step-btn__num">
                        {isDone ? <CheckCircle2 size={15} aria-hidden="true" /> : idx + 1}
                      </span>
                      <span className="sdi-step-btn__text">
                        {resolveTextVariant(lvl.title, isPlainLanguage, t)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Main Investigation Area or Completion Summary */}
          {session.isComplete ? (
            <section
              className="sdi-summary-card"
              aria-label={t('siteDiary.completionTitle', 'Investigation Learning Summary')}
            >
              <div className="sdi-summary-card__header">
                <ClipboardCheck size={28} aria-hidden="true" />
                <div>
                  <h2>
                    {t(
                      'siteDiary.completionTitle',
                      'Investigation Practice Complete'
                    )}
                  </h2>
                  <p>
                    {t(
                      'siteDiary.completionSubtitle',
                      'You reviewed dated photos, measurement sheets, contractor logs, and citizen observations without making unsupported allegations.'
                    )}
                  </p>
                </div>
              </div>

              <div className="sdi-summary-metrics">
                <div className="sdi-metric">
                  <span className="sdi-metric__value">
                    {summary.score} / {summary.maxScore}
                  </span>
                  <span className="sdi-metric__label">Practice Literacy Points</span>
                </div>
                <div className="sdi-metric">
                  <span className="sdi-metric__value">{summary.verifiedFindingsCount}</span>
                  <span className="sdi-metric__label">Verified Evidence Findings</span>
                </div>
                <div className="sdi-metric">
                  <span className="sdi-metric__value">{summary.cautiousCount}</span>
                  <span className="sdi-metric__label">Cautious Checks</span>
                </div>
                <div className="sdi-metric">
                  <span className="sdi-metric__value">{summary.unsupportedRiskCount}</span>
                  <span className="sdi-metric__label">Unsupported Allegation Flags</span>
                </div>
              </div>

              <div className="sdi-banner sdi-banner--neutral" role="note">
                <Scale size={18} aria-hidden="true" />
                <div>
                  <strong>Non-Inference & Non-Competitive Notice:</strong>{' '}
                  This educational score does not rank players and does not infer legal
                  liability, contractor credibility, project eligibility, or corruption risk.
                  Real-world discrepancies must be inspected through official Measurement Books,
                  joint field inspections, or RTI channels.
                </div>
              </div>

              <div className="sdi-summary-card__actions">
                <button
                  type="button"
                  className="sdi-btn sdi-btn--primary"
                  onClick={handleResetProgress}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{t('siteDiary.restartInvestigation', 'Restart Investigation')}</span>
                </button>
              </div>
            </section>
          ) : (
            currentLevel &&
            currentNode && (
              <div className="sdi-workspace">
                <section className="sdi-level-header">
                  <div className="sdi-level-header__meta">
                    <span className="sdi-pill sdi-pill--accent">
                      Level {currentLevel.order} of {scenarioPack.levels.length}
                    </span>
                    <button
                      type="button"
                      className="sdi-btn sdi-btn--secondary"
                      onClick={handleRestartLevel}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>{t('siteDiary.restartLevel', 'Restart Level')}</span>
                    </button>
                  </div>
                  <h2>{resolveTextVariant(currentLevel.title, isPlainLanguage, t)}</h2>
                  <p>{resolveTextVariant(currentLevel.summary, isPlainLanguage, t)}</p>
                </section>

                {/* Chronology Builder (when present in level) */}
                {Array.isArray(currentLevel.chronologyEvents) &&
                  currentLevel.chronologyEvents.length > 0 && (
                    <section
                      className="sdi-chronology"
                      aria-label={t(
                        'siteDiary.chronologyBuilderLabel',
                        'Build Chronology: Promises vs. Field Evidence'
                      )}
                    >
                      <div className="sdi-chronology__header">
                        <div>
                          <h3>
                            <CalendarClock size={18} aria-hidden="true" />
                            <span>
                              {t(
                                'siteDiary.chronologyBuilderLabel',
                                'Build Chronology: Promises vs. Field Evidence'
                              )}
                            </span>
                          </h3>
                          <p>
                            {t(
                              'siteDiary.chronologyInstructions',
                              'Use the Move Up and Move Down buttons to order events from earliest date to latest date, then check your timeline.'
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="sdi-btn sdi-btn--primary"
                          onClick={() => handleCheckChronology(currentLevel.id)}
                        >
                          {t('siteDiary.checkChronology', 'Check Chronology Order')}
                        </button>
                      </div>

                      <ol className="sdi-chronology__list">
                        {chronologyOrderIds.map((eventId, index) => {
                          const ev = chronologyMap.get(eventId);
                          if (!ev) return null;
                          const evTitle = resolveTextVariant(ev.title, isPlainLanguage, t);
                          return (
                            <li key={ev.id} className="sdi-chronology-item">
                              <div className="sdi-chronology-item__badge">
                                <span className="sdi-chronology-item__index">#{index + 1}</span>
                                <span className="sdi-chronology-item__date">{ev.date}</span>
                              </div>
                              <div className="sdi-chronology-item__body">
                                <h4>{evTitle}</h4>
                                <p>
                                  <strong>Promise / Claim:</strong>{' '}
                                  {resolveTextVariant(ev.promiseClaim, isPlainLanguage, t)}
                                </p>
                                <p>
                                  <strong>Field Evidence:</strong>{' '}
                                  {resolveTextVariant(ev.fieldReality, isPlainLanguage, t)}
                                </p>
                              </div>
                              <div className="sdi-chronology-item__controls">
                                <button
                                  type="button"
                                  className="sdi-btn sdi-btn--secondary"
                                  disabled={index === 0}
                                  aria-label={`Move ${evTitle} up to position ${index}`}
                                  onClick={() =>
                                    handleMoveChronology(currentLevel.id, ev.id, 'up')
                                  }
                                >
                                  <ArrowUp size={15} aria-hidden="true" />
                                  <span>Up</span>
                                </button>
                                <button
                                  type="button"
                                  className="sdi-btn sdi-btn--secondary"
                                  disabled={index === chronologyOrderIds.length - 1}
                                  aria-label={`Move ${evTitle} down to position ${index + 2}`}
                                  onClick={() =>
                                    handleMoveChronology(currentLevel.id, ev.id, 'down')
                                  }
                                >
                                  <ArrowDown size={15} aria-hidden="true" />
                                  <span>Down</span>
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ol>

                      {chronologyResult && (
                        <div
                          className={`sdi-banner ${
                            chronologyResult.isExactOrder
                              ? 'sdi-banner--verified'
                              : 'sdi-banner--warning'
                          }`}
                          role="status"
                          aria-live="polite"
                        >
                          <CheckCircle2 size={18} aria-hidden="true" />
                          <div>
                            <strong>
                              {chronologyResult.isExactOrder
                                ? 'Exact Chronology Matched!'
                                : `${chronologyResult.matchedCount} of ${chronologyResult.totalCount} positions match exact date order.`}
                            </strong>{' '}
                            {!chronologyResult.isExactOrder &&
                              'Compare the dates on each card (2026-04-01 -> 2026-05-04 -> 2026-05-18 -> 2026-05-21) and adjust using Up/Down.'}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                {/* Evidence Desk */}
                {activeEvidenceItems.length > 0 && (
                  <section
                    className="sdi-evidence-desk"
                    aria-label={t('siteDiary.evidenceDeskLabel', 'Field Evidence Desk')}
                  >
                    <h3 className="sdi-section-title">
                      <Ruler size={18} aria-hidden="true" />
                      <span>
                        {t(
                          'siteDiary.evidenceDeskLabel',
                          'Compare Promises vs. Field Evidence'
                        )}
                      </span>
                    </h3>
                    <div className="sdi-evidence-grid">
                      {activeEvidenceItems.map((item) => {
                        const src = sourceById.get(item.sourceId) || null;
                        const rev = src
                          ? evaluateSourceProvenance(src, effectiveRefDate)
                          : null;
                        return (
                          <EvidenceArtifactCard
                            key={item.id}
                            item={item}
                            source={src}
                            provenance={rev}
                            isPlainLanguage={isPlainLanguage}
                            t={t}
                          />
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Intermediate Branching Step Feedback (for multi-node levels) */}
                {!currentNode.isTerminal && lastLevelDecision && (
                  <DecisionFeedbackPanel
                    decision={lastLevelDecision}
                    sourceById={sourceById}
                    effectiveRefDate={effectiveRefDate}
                    isPlainLanguage={isPlainLanguage}
                    t={t}
                    inline
                  />
                )}

                {/* Decision Node or Terminal Feedback */}
                {currentNode.isTerminal ? (
                  <section
                    className="sdi-terminal-card"
                    aria-live="polite"
                    aria-label="Level outcome"
                  >
                    <DecisionFeedbackPanel
                      decision={lastLevelDecision}
                      sourceById={sourceById}
                      effectiveRefDate={effectiveRefDate}
                      isPlainLanguage={isPlainLanguage}
                      t={t}
                    />

                    <div className="sdi-terminal-card__summary">
                      <CheckCircle2 size={20} aria-hidden="true" />
                      <p>{resolveTextVariant(currentNode.summary, isPlainLanguage, t)}</p>
                    </div>

                    <button
                      type="button"
                      className="sdi-btn sdi-btn--primary"
                      onClick={handleAdvanceLevel}
                    >
                      {session.currentLevelIndex + 1 >= scenarioPack.levels.length
                        ? t('siteDiary.viewSummary', 'View Investigation Summary')
                        : t('siteDiary.nextLevel', 'Continue to Next Level')}
                    </button>
                  </section>
                ) : (
                  <section
                    className="sdi-decision-card"
                    aria-label={t('siteDiary.decisionPromptLabel', 'Investigation decision')}
                  >
                    <h3 className="sdi-decision-card__prompt">
                      <MessageSquareWarning size={18} aria-hidden="true" />
                      <span>
                        {resolveTextVariant(currentNode.prompt, isPlainLanguage, t)}
                      </span>
                    </h3>

                    {/* Untimed Hints */}
                    {Array.isArray(currentNode.hints) && currentNode.hints.length > 0 && (
                      <div className="sdi-hints">
                        {currentNode.hints.map((hint, idx) => {
                          const isRevealed = session.revealedHintIds.includes(hint.id);
                          return (
                            <div key={hint.id} className="sdi-hint-item">
                              <button
                                type="button"
                                className="sdi-btn sdi-btn--secondary"
                                aria-expanded={isRevealed}
                                onClick={() => handleRevealHint(hint.id)}
                              >
                                <Lightbulb size={15} aria-hidden="true" />
                                <span>
                                  {isRevealed
                                    ? `Hint ${idx + 1} Shown (0 pt penalty)`
                                    : `Reveal Hint ${idx + 1} (Untimed • 0 pt penalty)`}
                                </span>
                              </button>
                              {isRevealed && (
                                <p className="sdi-hint-item__text" role="note">
                                  <HelpCircle size={15} aria-hidden="true" />
                                  <span>
                                    {resolveTextVariant(hint.text, isPlainLanguage, t)}
                                  </span>
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Branching Options */}
                    <fieldset className="sdi-options-fieldset">
                      <legend className="sr-only">
                        Choose your evidence-based investigation finding
                      </legend>
                      <div className="sdi-options-list">
                        {currentNode.options.map((opt) => {
                          const isSelected = currentNodeDecision?.optionId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`sdi-option-btn ${isSelected ? 'is-selected' : ''}`}
                              aria-pressed={isSelected}
                              disabled={Boolean(currentNodeDecision)}
                              onClick={() => handleChooseOption(opt.id)}
                            >
                              <span className="sdi-option-btn__label">
                                {resolveTextVariant(opt.label, isPlainLanguage, t)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  </section>
                )}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
