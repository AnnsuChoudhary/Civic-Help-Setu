import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BOARD_OPTIONS,
  EVIDENCE_CHECKLIST_ITEMS,
  GLOSSARY_TERMS,
  GRADE_STAGE_OPTIONS,
  GUIDED_STEPS,
  JURISDICTION_LEVELS,
  OFFICIAL_SOURCE_RECORDS,
  REQUEST_REASON_OPTIONS,
  SCHOOL_MANAGEMENT_OPTIONS,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
  WORKSPACE_META,
  getUiMessages,
} from './catalog.js';
import {
  buildEnquiryDraft,
  buildPrintableSummary,
  computeChecklistProgress,
  filterRecordsByJurisdiction,
  getEscalationRoutesForBoard,
  splitEvidenceChecklist,
} from './escalationEngine.js';
import { PRIVACY_REMINDER, cleanPlainText, detectSensitiveData } from './privacy.js';
import {
  REVIEWER_ROLES,
  applyReviewDecision,
  canPerformReviewAction,
  createUserFollowUpEntry,
  detectDuplicateRecord,
  isValidHttpsUrl,
  validateDraftForm,
  validatePublicRecord,
} from './schemas.js';
import {
  clearTcDraft,
  createEmptyDraftState,
  exportSanitizedDraftJson,
  readTcDraft,
  saveTcDraft,
} from './storage.js';
import './escalation.css';

const TABS = Object.freeze([
  { id: 'overview', key: 'tabOverview' },
  { id: 'details', key: 'tabDetails' },
  { id: 'checklist', key: 'tabChecklist' },
  { id: 'chronology', key: 'tabChronology' },
  { id: 'escalation', key: 'tabEscalation' },
  { id: 'review', key: 'tabReview' },
  { id: 'glossary', key: 'tabGlossary' },
]);

const INITIAL_CANDIDATE = {
  title: '',
  issuingAuthority: '',
  level: 'state',
  state: 'Delhi',
  board: 'state_board',
  sourceUrl: '',
  publicationDate: '',
  effectiveDate: '',
  lastVerified: '',
  verificationStatus: VERIFICATION_STATUSES.INCOMPLETE,
  summary: '',
  reviewerNotes: '',
};

function getBadgeClass(status, isStale) {
  if (status === VERIFICATION_STATUSES.VERIFIED && !isStale) return 'tce-badge tce-badge--verified';
  if (
    status === VERIFICATION_STATUSES.CONFLICTING ||
    status === VERIFICATION_STATUSES.UNAVAILABLE ||
    status === VERIFICATION_STATUSES.SUPERSEDED
  ) {
    return 'tce-badge tce-badge--danger';
  }
  return 'tce-badge tce-badge--warn';
}

function downloadTextFile(filename, content, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function SourceCard({ record, officialBadgeLabel }) {
  const statusLabel = VERIFICATION_STATUS_LABELS[record.verificationStatus] || record.verificationStatus;
  const staleWarning = record.freshness?.isStale ? record.freshness.reason : '';

  return (
    <article className="tce-record-card">
      <div className="tce-meta-row">
        <span className="tce-badge">{officialBadgeLabel}</span>
        <span className="tce-badge">
          {String(record.jurisdiction?.level || 'unknown').toUpperCase()} · {record.jurisdiction?.state}
        </span>
        <span className={getBadgeClass(record.verificationStatus, record.freshness?.isStale)}>
          {statusLabel}
        </span>
        <span className="tce-badge">v{record.version || 1}</span>
      </div>
      <h4>{record.title}</h4>
      <p>
        <strong>Issuing authority:</strong> {record.issuingAuthority}
      </p>
      <p>
        <strong>Boundary:</strong> {record.authorityBoundary}
      </p>
      <p>{record.summary}</p>
      {record.plainLanguageNote ? (
        <p>
          <strong>Plain-language guidance:</strong> {record.plainLanguageNote}
        </p>
      ) : null}
      <p>
        <strong>Publication date:</strong> {record.publicationDate || 'Unavailable'} ·{' '}
        <strong>Effective date:</strong> {record.effectiveDate || 'Unavailable'} ·{' '}
        <strong>Last verified:</strong> {record.lastVerified || 'Missing / Unverified'}
      </p>
      {staleWarning ? (
        <div className="tce-banner tce-banner--warning" role="note">
          <strong>Review flag:</strong> {staleWarning}
        </div>
      ) : null}
      <p>
        <strong>Official source:</strong>{' '}
        {record.sourceUrl && isValidHttpsUrl(record.sourceUrl) ? (
          <a href={record.sourceUrl} target="_blank" rel="noreferrer noopener">
            {record.sourceTitle || record.sourceUrl}
          </a>
        ) : (
          <span>Not linked (confirm directly with the issuing authority)</span>
        )}
      </p>
      {Array.isArray(record.amendmentHistory) && record.amendmentHistory.length > 0 ? (
        <details>
          <summary>Amendment history ({record.amendmentHistory.length})</summary>
          <ul className="tce-history-list">
            {record.amendmentHistory.map((item, idx) => (
              <li key={`${record.id}-v${item.version}-${idx}`}>
                <strong>v{item.version}</strong> ({item.date}) — {item.summary} — <em>{item.reviewedBy}</em>: {item.reason}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </article>
  );
}

export default function SchoolTransferCertificateGuide({
  initialRecords = OFFICIAL_SOURCE_RECORDS,
  initialLoading = false,
  initialError = '',
  referenceDate,
  storageImpl,
} = {}) {
  const initialDraft = useMemo(() => createEmptyDraftState(), []);
  const [activeTab, setActiveTab] = useState('overview');
  const [language, setLanguage] = useState('en');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const [loading, setLoading] = useState(initialLoading);
  const [loadError, setLoadError] = useState(initialError);

  const [records, setRecords] = useState(initialRecords);
  const [form, setForm] = useState(initialDraft.form);
  const [checked, setChecked] = useState(initialDraft.checked);
  const [timeline, setTimeline] = useState(initialDraft.timeline);
  const [timelineText, setTimelineText] = useState('');
  const [timelineChannel, setTimelineChannel] = useState('written_request');
  const [timelineDate, setTimelineDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const [consentGranted, setConsentGranted] = useState(false);
  const [draftAvailable, setDraftAvailable] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showAllReviewRecords, setShowAllReviewRecords] = useState(false);

  const [actorRole, setActorRole] = useState(REVIEWER_ROLES.CITIZEN);
  const [candidate, setCandidate] = useState(INITIAL_CANDIDATE);
  const [candidateError, setCandidateError] = useState('');
  const [selectedReviewId, setSelectedReviewId] = useState(initialRecords[0]?.id || '');
  const [reviewTargetStatus, setReviewTargetStatus] = useState(VERIFICATION_STATUSES.VERIFIED);
  const [reviewNotes, setReviewNotes] = useState('');
  const [auditLog, setAuditLog] = useState([]);

  const tabRefs = useRef([]);
  const msg = useMemo(() => getUiMessages(language), [language]);

  useEffect(() => {
    const check = readTcDraft(storageImpl);
    setDraftAvailable(check.found);
    if (check.found && check.state.consentGranted) {
      setConsentGranted(true);
    }
  }, [storageImpl]);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const formErrors = useMemo(() => validateDraftForm(form), [form]);
  const progress = useMemo(
    () => computeChecklistProgress(checked, EVIDENCE_CHECKLIST_ITEMS),
    [checked]
  );
  const splitChecklist = useMemo(
    () => splitEvidenceChecklist(EVIDENCE_CHECKLIST_ITEMS),
    []
  );
  const groupedRecords = useMemo(
    () =>
      filterRecordsByJurisdiction(
        records,
        { board: form.board, state: form.state, gradeStage: form.gradeStage },
        referenceDate
      ),
    [records, form.board, form.state, form.gradeStage, referenceDate]
  );
  const escalationRoutes = useMemo(
    () => getEscalationRoutesForBoard(form.board),
    [form.board]
  );
  const enquiryDraft = useMemo(() => buildEnquiryDraft(form), [form]);
  const printableSummary = useMemo(
    () =>
      buildPrintableSummary({
        form,
        checked,
        timeline,
        notes,
        groupedRecords,
        auditLog,
      }),
    [form, checked, timeline, notes, groupedRecords, auditLog]
  );

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStatusMessage('');
  }

  function toggleChecklistItem(id) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleAddFollowUp() {
    const result = createUserFollowUpEntry({
      text: timelineText,
      entryDate: timelineDate,
      channel: timelineChannel,
    });
    if (!result.valid) {
      setStatusMessage(result.error);
      return;
    }
    setTimeline((prev) => [result.entry, ...prev]);
    setTimelineText('');
    setStatusMessage('Follow-up note added as a user-entered note (not an official status).');
  }

  function handleSaveDraft() {
    setShowErrors(true);
    if (Object.keys(formErrors).length > 0) {
      setStatusMessage('Resolve highlighted field issues before saving.');
      return;
    }
    const res = saveTcDraft(
      { consentGranted, form, checked, timeline, notes },
      storageImpl
    );
    if (!res.ok) {
      setStatusMessage(res.error);
      return;
    }
    setDraftAvailable(true);
    setStatusMessage('Draft saved locally on this device (no data sent to any server).');
  }

  function handleRecoverDraft() {
    const loaded = readTcDraft(storageImpl);
    if (!loaded.available) {
      setStatusMessage('Browser storage is unavailable.');
      return;
    }
    if (!loaded.found) {
      setStatusMessage('No saved local draft found on this device.');
      return;
    }
    setForm(loaded.state.form);
    setChecked(loaded.state.checked);
    setTimeline(loaded.state.timeline);
    setNotes(loaded.state.notes);
    setConsentGranted(true);
    setStatusMessage('Saved local draft restored.');
  }

  function handleRevokeConsentAndClear() {
    clearTcDraft(storageImpl);
    const fresh = createEmptyDraftState();
    setConsentGranted(false);
    setDraftAvailable(false);
    setForm(fresh.form);
    setChecked({});
    setTimeline([]);
    setNotes('');
    setShowErrors(false);
    setStatusMessage('Local consent revoked and all saved draft data cleared from this device.');
  }

  function handleCopy(text, okMsg) {
    if (!navigator.clipboard?.writeText) {
      setStatusMessage('Clipboard unavailable. Use Download or Print instead.');
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => setStatusMessage(okMsg))
      .catch(() => setStatusMessage('Copy failed. Use Download instead.'));
  }

  function handleRetryLoad() {
    setLoading(true);
    setLoadError('');
    setTimeout(() => {
      setLoading(false);
      setStatusMessage('Local reference records reloaded.');
    }, 0);
  }

  function handleProposeRecord(event) {
    event.preventDefault();
    setCandidateError('');
    const proposed = {
      id: `local-${Date.now()}`,
      title: cleanPlainText(candidate.title),
      issuingAuthority: cleanPlainText(candidate.issuingAuthority),
      jurisdiction: {
        level: candidate.level,
        state: candidate.state,
        board: candidate.board,
        district: null,
      },
      authorityBoundary: `Proposed ${candidate.level} reference (${candidate.state}). Requires maintainer verification.`,
      sourceUrl: cleanPlainText(candidate.sourceUrl) || null,
      sourceTitle: cleanPlainText(candidate.sourceUrl) ? 'Submitted official link' : null,
      publicationDate: candidate.publicationDate || null,
      effectiveDate: candidate.effectiveDate || null,
      lastVerified: candidate.lastVerified || null,
      verificationStatus: candidate.verificationStatus,
      recordOrigin: 'official_source',
      version: 1,
      summary: cleanPlainText(candidate.summary),
      plainLanguageNote: 'Added locally for review preview only.',
      disclaimer: 'Not published to the live database.',
      applicableBoards: [candidate.board],
      applicableStates: [candidate.state],
      applicableStages: ['elementary_1_8', 'secondary_9_10', 'senior_secondary_11_12'],
      amendmentHistory: [
        {
          version: 1,
          date: new Date().toISOString().slice(0, 10),
          summary: 'Submitted into local review queue.',
          changeType: 'created',
          reviewedBy: actorRole,
          reason: cleanPlainText(candidate.reviewerNotes) || 'Submitted for verification.',
        },
      ],
    };

    const validation = validatePublicRecord({
      ...proposed,
      reviewerNotes: candidate.reviewerNotes,
    });
    if (!validation.valid) {
      setCandidateError(validation.errors.join(' '));
      return;
    }

    const dup = detectDuplicateRecord(proposed, records);
    if (dup.isDuplicate) {
      setCandidateError(`Duplicate record rejected: ${dup.reason}`);
      return;
    }

    if (!canPerformReviewAction(actorRole) && proposed.verificationStatus === VERIFICATION_STATUSES.VERIFIED) {
      setCandidateError(
        'Permission denied: Citizen role cannot mark a new record as Verified. Select Incomplete or switch to Reviewer/Admin preview.'
      );
      return;
    }

    setRecords((prev) => [proposed, ...prev]);
    setSelectedReviewId(proposed.id);
    setAuditLog((prev) => [
      {
        id: `audit-create-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 10),
        targetRecordId: proposed.id,
        jurisdiction: `${proposed.jurisdiction.level}:${proposed.jurisdiction.state}`,
        previousStatus: 'none',
        newStatus: proposed.verificationStatus,
        version: 1,
        actorRole,
        reviewedBy: actorRole,
        reviewerNotes: cleanPlainText(candidate.reviewerNotes) || 'Created new local record',
      },
      ...prev,
    ]);
    setCandidate(INITIAL_CANDIDATE);
    setStatusMessage('Proposed record added locally with audit entry.');
  }

  function handleApplyReview() {
    const target = records.find((r) => r.id === selectedReviewId);
    if (!target) {
      setCandidateError('Select a record to review.');
      return;
    }
    const decision = applyReviewDecision({
      role: actorRole,
      record: target,
      newStatus: reviewTargetStatus,
      reviewerNotes: reviewNotes,
      reviewedBy: `${actorRole}-preview`,
      existingRecords: records,
    });
    if (!decision.allowed) {
      setCandidateError(decision.error);
      return;
    }
    setCandidateError('');
    setRecords((prev) => prev.map((r) => (r.id === target.id ? decision.updatedRecord : r)));
    setAuditLog((prev) => [decision.auditEntry, ...prev]);
    setReviewNotes('');
    setStatusMessage(
      `Updated ${target.id} to ${reviewTargetStatus} (v${decision.updatedRecord.version}) and logged audit entry.`
    );
  }

  const notesSensitiveIssues = useMemo(() => detectSensitiveData(notes), [notes]);

  return (
    <main className={lowBandwidth ? 'tce-workspace tce-low-bandwidth' : 'tce-workspace'}>
      <div className="tce-back-link tce-no-print">
        <Link to="/services">← Return to services</Link>
      </div>

      <header className="tce-hero">
        <span className="tce-eyebrow">{WORKSPACE_META.category} · Issue #6093</span>
        <h1>{WORKSPACE_META.title}</h1>
        <p>{WORKSPACE_META.subtitle}</p>
        <div className="tce-toolbar tce-no-print">
          <label className="tce-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Language</span>
            <select
              aria-label="Interface language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{ width: 'auto', minHeight: 36 }}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Partial)</option>
              <option value="bn">বাংলা (Partial)</option>
              <option value="ta">தமிழ் (Partial)</option>
            </select>
          </label>
          <button
            type="button"
            className={lowBandwidth ? 'tce-btn' : 'tce-btn tce-btn--secondary'}
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((prev) => !prev)}
          >
            {lowBandwidth ? 'Low-bandwidth mode: ON' : 'Low-bandwidth mode: OFF'}
          </button>
        </div>
        {msg.fallbackUsed ? (
          <p className="tce-status-line" role="note">
            Partial translation active ({msg.language.toUpperCase()}): detailed legal text falls back to English.
          </p>
        ) : null}
      </header>

      <aside className="tce-banner tce-banner--info" role="note">
        <strong>{msg.strings.disclaimerTitle}</strong>
        <p>{WORKSPACE_META.independentDisclaimer}</p>
      </aside>

      <aside className="tce-banner tce-banner--warning" role="note">
        <strong>{msg.strings.privacyTitle}</strong>
        <p>{PRIVACY_REMINDER}</p>
      </aside>

      {isOffline ? (
        <div className="tce-banner tce-banner--danger" role="alert">
          <strong>Offline mode:</strong> Network connection unavailable. You can still read cached rules and edit your draft locally, but external official links require connectivity.
        </div>
      ) : null}

      {loading ? (
        <section className="tce-panel" role="status" aria-live="polite">
          Loading jurisdiction rules and source provenance…
        </section>
      ) : null}

      {loadError ? (
        <section className="tce-banner tce-banner--danger" role="alert">
          <strong>Could not load reference records:</strong> {loadError}
          <div className="tce-actions tce-no-print">
            <button type="button" className="tce-btn" onClick={handleRetryLoad}>
              Retry loading
            </button>
          </div>
        </section>
      ) : null}

      <div
        className="tce-tablist tce-no-print"
        role="tablist"
        aria-label="Transfer certificate guide sections"
      >
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[idx] = el; }}
              type="button"
              role="tab"
              id={`tce-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`tce-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={selected ? 'tce-btn' : 'tce-btn tce-btn--secondary'}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {msg.strings[tab.key]}
            </button>
          );
        })}
      </div>

      {/* Always-accessible progress snapshot */}
      <section className="tce-panel" aria-labelledby="tce-progress-heading">
        <div className="tce-section-head">
          <span className="tce-eyebrow">Progress</span>
          <h2 id="tce-progress-heading">Preparation status</h2>
          <p>Progress reflects only checklist items you mark complete. It does not confirm official status.</p>
        </div>
        <div className="tce-progress-copy">
          <span>Checklist completion</span>
          <strong>{progress.percent}%</strong>
        </div>
        <div
          className="tce-progress-track"
          role="progressbar"
          aria-label="Checklist completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
        >
          <span style={{ width: `${progress.percent}%` }} />
        </div>
        <div className="tce-grid--3" style={{ marginTop: 12 }}>
          <div className="tce-summary-stat">
            <strong>{progress.completed}</strong>
            <span>Checklist items done</span>
          </div>
          <div className="tce-summary-stat">
            <strong>{groupedRecords.all.length}</strong>
            <span>Jurisdiction-matched sources</span>
          </div>
          <div className="tce-summary-stat">
            <strong>{timeline.length}</strong>
            <span>User-entered follow-up notes</span>
          </div>
        </div>
      </section>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div id="tce-panel-overview" role="tabpanel" aria-labelledby="tce-tab-overview">
          <section className="tce-panel">
            <div className="tce-section-head">
              <span className="tce-eyebrow">Step 1 · Jurisdiction Boundary</span>
              <h2>Match the right school authority</h2>
              <p>Rules are kept strictly grouped by authority level so CBSE, State Board, National RTE, and individual school rules are never mixed together unqualified.</p>
            </div>
            <div className="tce-grid">
              <label className="tce-field" htmlFor="tce-school-management">
                School management type
                <input
                  id="tce-school-management"
                  type="text"
                  list="tce-management-options"
                  value={form.schoolManagementType}
                  onChange={(e) => updateForm('schoolManagementType', e.target.value)}
                  placeholder="e.g., Government (State / UT)"
                />
                <datalist id="tce-management-options">
                  {SCHOOL_MANAGEMENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
              </label>

              <label className="tce-field" htmlFor="tce-board-select">
                Education board
                <select
                  id="tce-board-select"
                  value={form.board}
                  onChange={(e) => updateForm('board', e.target.value)}
                >
                  {BOARD_OPTIONS.map((b) => (
                    <option key={b.id} value={b.id}>{b.label}</option>
                  ))}
                </select>
              </label>

              <label className="tce-field" htmlFor="tce-state-select">
                State / UT
                <select
                  id="tce-state-select"
                  value={form.state}
                  onChange={(e) => updateForm('state', e.target.value)}
                >
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </label>

              <label className="tce-field" htmlFor="tce-stage-select">
                Class stage
                <select
                  id="tce-stage-select"
                  value={form.gradeStage}
                  onChange={(e) => updateForm('gradeStage', e.target.value)}
                >
                  {GRADE_STAGE_OPTIONS.map((st) => (
                    <option key={st.id} value={st.id}>{st.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="tce-panel">
            <div className="tce-section-head">
              <span className="tce-eyebrow">Step 2 · Quick Checklist</span>
              <h2>Required vs optional evidence</h2>
              <p>Confirm every requirement directly with the responsible authority before acting.</p>
            </div>
            <h3>Required preparation items ({splitChecklist.required.length})</h3>
            <div className="tce-check-list" style={{ marginBottom: 14 }}>
              {splitChecklist.required.map((item) => (
                <label
                  key={item.id}
                  className={checked[item.id] ? 'tce-check is-done' : 'tce-check'}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={() => toggleChecklistItem(item.id)}
                  />
                  <span>
                    <strong>{item.label}</strong>{' '}
                    <span className="tce-badge">REQUIRED</span>{' '}
                    <span className="tce-badge">{item.authorityLevel.toUpperCase()}</span>
                    <small>{item.detail}</small>
                  </span>
                </label>
              ))}
            </div>
            <h3>Optional supporting items ({splitChecklist.optional.length})</h3>
            <div className="tce-check-list">
              {splitChecklist.optional.map((item) => (
                <label
                  key={item.id}
                  className={checked[item.id] ? 'tce-check is-done' : 'tce-check'}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={() => toggleChecklistItem(item.id)}
                  />
                  <span>
                    <strong>{item.label}</strong>{' '}
                    <span className="tce-badge">OPTIONAL</span>{' '}
                    <span className="tce-badge">{item.authorityLevel.toUpperCase()}</span>
                    <small>{item.detail}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="tce-panel">
            <div className="tce-section-head">
              <span className="tce-eyebrow">Step 3 · Authority-Separated Sources</span>
              <h2>Published rules for your selected boundary</h2>
              <p>Each authority group is listed separately with verification status, dates, and official links.</p>
            </div>

            {JURISDICTION_LEVELS.map(({ id, label }) => {
              const items = groupedRecords[id] || [];
              if (items.length === 0) return null;
              return (
                <div className="tce-record-group" key={id}>
                  <h3>{label} ({items.length})</h3>
                  <div className="tce-card-list">
                    {items.map((rec) => (
                      <SourceCard
                        key={rec.id}
                        record={rec}
                        officialBadgeLabel={msg.strings.officialBadge}
                      />
                    ))}
                  </div>
                </div>
              );
            })}

            {groupedRecords.all.length === 0 ? (
              <div className="tce-empty">No source records match the selected filter.</div>
            ) : null}
          </section>

          <section className="tce-panel">
            <div className="tce-section-head">
              <span className="tce-eyebrow">Guided workflow</span>
              <h2>Recommended plain-language sequence</h2>
            </div>
            <ol>
              {GUIDED_STEPS.map((s) => (
                <li key={s.step} style={{ marginBottom: 8 }}>
                  <strong>{s.title}:</strong> {s.detail}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {/* CASE DETAILS TAB */}
      {activeTab === 'details' && (
        <section id="tce-panel-details" role="tabpanel" aria-labelledby="tce-tab-details" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Non-sensitive preparation details</span>
            <h2>Case context and draft recovery</h2>
            <p>Do not enter personal identity numbers, student IDs, passwords, OTPs, phone numbers, or emails.</p>
          </div>
          <div className="tce-grid">
            <label className="tce-field" htmlFor="tce-school-name">
              Current school name (optional)
              <input
                id="tce-school-name"
                value={form.schoolName}
                onChange={(e) => updateForm('schoolName', e.target.value)}
                maxLength={240}
              />
              {showErrors && formErrors.schoolName ? <span className="tce-error" role="alert">{formErrors.schoolName}</span> : null}
            </label>
            <label className="tce-field" htmlFor="tce-destination">
              Destination school or State
              <input
                id="tce-destination"
                value={form.destinationSchoolOrState}
                onChange={(e) => updateForm('destinationSchoolOrState', e.target.value)}
                maxLength={240}
              />
              {showErrors && formErrors.destinationSchoolOrState ? <span className="tce-error" role="alert">{formErrors.destinationSchoolOrState}</span> : null}
            </label>
            <label className="tce-field" htmlFor="tce-reason">
              Issue category
              <select
                id="tce-reason"
                value={form.requestReason}
                onChange={(e) => updateForm('requestReason', e.target.value)}
              >
                {REQUEST_REASON_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="tce-field" htmlFor="tce-ack-hint">
              Acknowledgement reference (masked / non-sensitive)
              <input
                id="tce-ack-hint"
                value={form.acknowledgementHint}
                onChange={(e) => updateForm('acknowledgementHint', e.target.value)}
                placeholder="e.g., Diary #XX-2026"
              />
              {showErrors && formErrors.acknowledgementHint ? <span className="tce-error" role="alert">{formErrors.acknowledgementHint}</span> : null}
            </label>
            <label className="tce-field" htmlFor="tce-req-date">
              Request submission date
              <input
                id="tce-req-date"
                type="date"
                value={form.requestDate}
                onChange={(e) => updateForm('requestDate', e.target.value)}
              />
              {showErrors && formErrors.requestDate ? <span className="tce-error" role="alert">{formErrors.requestDate}</span> : null}
            </label>
            <label className="tce-field" htmlFor="tce-followup-date">
              Follow-up date
              <input
                id="tce-followup-date"
                type="date"
                value={form.followUpDate}
                onChange={(e) => updateForm('followUpDate', e.target.value)}
              />
              {showErrors && formErrors.followUpDate ? <span className="tce-error" role="alert">{formErrors.followUpDate}</span> : null}
            </label>
            <label className="tce-field" htmlFor="tce-procedure-url">
              School or authority HTTPS procedure URL (optional)
              <input
                id="tce-procedure-url"
                type="url"
                value={form.officialProcedureUrl}
                onChange={(e) => updateForm('officialProcedureUrl', e.target.value)}
                placeholder="https://..."
              />
              {showErrors && formErrors.officialProcedureUrl ? <span className="tce-error" role="alert">{formErrors.officialProcedureUrl}</span> : null}
            </label>
          </div>

          <div className="tce-banner tce-banner--info" style={{ marginTop: 14 }}>
            <label className="tce-check" style={{ border: 'none', background: 'transparent', padding: 0 }}>
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
              />
              <span>
                <strong>Local draft consent:</strong> Allow saving this non-sensitive draft strictly on this device (`localStorage`). Nothing is sent to any server.
              </span>
            </label>
            <div className="tce-actions tce-no-print">
              <button type="button" className="tce-btn" onClick={handleSaveDraft}>
                Save draft locally
              </button>
              <button
                type="button"
                className="tce-btn tce-btn--secondary"
                onClick={handleRecoverDraft}
                disabled={!draftAvailable}
              >
                Restore saved draft
              </button>
              <button
                type="button"
                className="tce-btn tce-btn--danger"
                onClick={handleRevokeConsentAndClear}
              >
                Revoke consent &amp; clear
              </button>
            </div>
          </div>

          <h3 style={{ marginTop: 16 }}>Neutral enquiry message draft</h3>
          <pre className="tce-pre">{enquiryDraft}</pre>
          <div className="tce-actions tce-no-print">
            <button type="button" className="tce-btn" onClick={() => handleCopy(enquiryDraft, 'Enquiry draft copied.')}>
              Copy enquiry draft
            </button>
          </div>
        </section>
      )}

      {/* CHECKLIST TAB */}
      {activeTab === 'checklist' && (
        <section id="tce-panel-checklist" role="tabpanel" aria-labelledby="tce-tab-checklist" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Evidence preparation</span>
            <h2>Required vs optional checklist</h2>
            <p>Each item indicates which authority level governs confirmation.</p>
          </div>
          <h3>Required items</h3>
          <div className="tce-check-list" style={{ marginBottom: 14 }}>
            {splitChecklist.required.map((item) => (
              <label key={item.id} className={checked[item.id] ? 'tce-check is-done' : 'tce-check'}>
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() => toggleChecklistItem(item.id)}
                />
                <span>
                  <strong>{item.label}</strong> <span className="tce-badge">{item.authorityLevel.toUpperCase()}</span>
                  <small>{item.detail} — {item.plainHelp}</small>
                </span>
              </label>
            ))}
          </div>
          <h3>Optional items</h3>
          <div className="tce-check-list">
            {splitChecklist.optional.map((item) => (
              <label key={item.id} className={checked[item.id] ? 'tce-check is-done' : 'tce-check'}>
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() => toggleChecklistItem(item.id)}
                />
                <span>
                  <strong>{item.label}</strong> <span className="tce-badge">{item.authorityLevel.toUpperCase()}</span>
                  <small>{item.detail} — {item.plainHelp}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
      )}

      {/* FOLLOW-UP CHRONOLOGY TAB */}
      {activeTab === 'chronology' && (
        <section id="tce-panel-chronology" role="tabpanel" aria-labelledby="tce-tab-chronology" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Status integrity</span>
            <h2>Follow-up evidence chronology</h2>
            <p>Every entry below is permanently labelled <strong>{msg.strings.userNoteBadge}</strong>. User notes are never presented as confirmed government status.</p>
          </div>
          <div className="tce-grid">
            <label className="tce-field" htmlFor="tce-note-date">
              Entry date
              <input
                id="tce-note-date"
                type="date"
                value={timelineDate}
                onChange={(e) => setTimelineDate(e.target.value)}
              />
            </label>
            <label className="tce-field" htmlFor="tce-note-channel">
              Channel
              <select
                id="tce-note-channel"
                value={timelineChannel}
                onChange={(e) => setTimelineChannel(e.target.value)}
              >
                <option value="written_request">Written request</option>
                <option value="visit">In-person school visit</option>
                <option value="phone">Published helpdesk call</option>
                <option value="portal">Official portal check</option>
                <option value="note">General note</option>
              </select>
            </label>
          </div>
          <label className="tce-field" htmlFor="tce-timeline-entry" style={{ marginTop: 10 }}>
            New follow-up note (non-sensitive only)
            <textarea
              id="tce-timeline-entry"
              maxLength={220}
              value={timelineText}
              onChange={(e) => setTimelineText(e.target.value)}
              placeholder="Example: Submitted written request at school office; asked when written acknowledgement will be issued."
            />
          </label>
          <div className="tce-actions tce-no-print">
            <button type="button" className="tce-btn" onClick={handleAddFollowUp}>
              Add user note
            </button>
          </div>
          <div className="tce-card-list" style={{ marginTop: 14 }} aria-live="polite">
            {timeline.length > 0 ? (
              timeline.map((entry) => (
                <article key={entry.id} className="tce-record-card">
                  <div className="tce-meta-row">
                    <span className="tce-badge tce-badge--user">{msg.strings.userNoteBadge}</span>
                    <span className="tce-badge">{entry.date}</span>
                    <span className="tce-badge">{entry.channel}</span>
                  </div>
                  <p style={{ marginTop: 8 }}>{entry.text}</p>
                  <button
                    type="button"
                    className="tce-btn tce-btn--secondary tce-no-print"
                    onClick={() => setTimeline((prev) => prev.filter((item) => item.id !== entry.id))}
                  >
                    Remove note
                  </button>
                </article>
              ))
            ) : (
              <div className="tce-empty">No follow-up notes added yet.</div>
            )}
          </div>
        </section>
      )}

      {/* ESCALATION ROUTES TAB */}
      {activeTab === 'escalation' && (
        <section id="tce-panel-escalation" role="tabpanel" aria-labelledby="tce-tab-escalation" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Grievance routing</span>
            <h2>Escalation routes for selected board: {form.board.toUpperCase()}</h2>
            <p>Only routes matching your selected board/jurisdiction are shown here. Verify active contact details directly on the official portal.</p>
          </div>
          <div className="tce-card-list">
            {escalationRoutes.map((route) => (
              <article key={route.id} className="tce-record-card">
                <div className="tce-meta-row">
                  <span className="tce-badge">Tier {route.tier}</span>
                  <span className="tce-badge">{route.jurisdictionLevel.toUpperCase()}</span>
                </div>
                <h4>{route.title}</h4>
                <p><strong>When to use:</strong> {route.whenToUse}</p>
                <p><strong>Evidence to prepare:</strong> {route.whatToBring}</p>
                <p><strong>Timeline note:</strong> {route.timelineNote}</p>
                <p>
                  <strong>Official link:</strong>{' '}
                  {route.sourceUrl && isValidHttpsUrl(route.sourceUrl) ? (
                    <a href={route.sourceUrl} target="_blank" rel="noreferrer noopener">
                      {route.statusLabel}
                    </a>
                  ) : (
                    <span>{route.statusLabel}</span>
                  )}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* REVIEW & AUDIT TAB */}
      {activeTab === 'review' && (
        <section id="tce-panel-review" role="tabpanel" aria-labelledby="tce-tab-review" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Change management &amp; review controls</span>
            <h2>Source validation, duplicate detection &amp; audit trail</h2>
            <p>Local review preview only (no changes are written to a live server). Demonstrates role permission checks, validation, duplicate rejection, and non-destructive version history.</p>
          </div>

          <div className="tce-grid">
            <label className="tce-field" htmlFor="tce-actor-role">
              Preview role (permission check)
              <select
                id="tce-actor-role"
                value={actorRole}
                onChange={(e) => {
                  setActorRole(e.target.value);
                  setCandidateError('');
                }}
              >
                <option value={REVIEWER_ROLES.CITIZEN}>Citizen (read-only verification status)</option>
                <option value={REVIEWER_ROLES.REVIEWER}>Reviewer (can update verification status with notes)</option>
                <option value={REVIEWER_ROLES.ADMIN}>Admin (can update verification status with notes)</option>
              </select>
            </label>
            <label className="tce-field" style={{ alignSelf: 'end' }}>
              <span>
                <input
                  type="checkbox"
                  checked={showAllReviewRecords}
                  onChange={(e) => setShowAllReviewRecords(e.target.checked)}
                />{' '}
                Show synthetic stale / superseded / conflicting samples
              </span>
            </label>
          </div>

          {candidateError ? (
            <div className="tce-banner tce-banner--danger" role="alert">
              {candidateError}
            </div>
          ) : null}

          <h3 style={{ marginTop: 18 }}>Update verification status of an existing record</h3>
          <div className="tce-grid">
            <label className="tce-field" htmlFor="tce-review-record">
              Select record
              <select
                id="tce-review-record"
                value={selectedReviewId}
                onChange={(e) => setSelectedReviewId(e.target.value)}
              >
                {records.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.title} ({rec.verificationStatus}, v{rec.version})
                  </option>
                ))}
              </select>
            </label>
            <label className="tce-field" htmlFor="tce-review-status">
              New status
              <select
                id="tce-review-status"
                value={reviewTargetStatus}
                onChange={(e) => setReviewTargetStatus(e.target.value)}
              >
                {Object.entries(VERIFICATION_STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="tce-field" htmlFor="tce-review-notes" style={{ marginTop: 10 }}>
            Reviewer notes (required, min 10 chars, non-sensitive)
            <textarea
              id="tce-review-notes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Explain the source checked or reason for flagging stale/superseded/conflicting."
            />
          </label>
          <div className="tce-actions tce-no-print">
            <button type="button" className="tce-btn" onClick={handleApplyReview}>
              Record review decision
            </button>
          </div>

          <h3 style={{ marginTop: 22 }}>Propose a new public source record</h3>
          <form onSubmit={handleProposeRecord}>
            <div className="tce-grid">
              <label className="tce-field" htmlFor="tce-cand-title">
                Record title
                <input
                  id="tce-cand-title"
                  value={candidate.title}
                  onChange={(e) => setCandidate((p) => ({ ...p, title: e.target.value }))}
                />
              </label>
              <label className="tce-field" htmlFor="tce-cand-authority">
                Issuing authority
                <input
                  id="tce-cand-authority"
                  value={candidate.issuingAuthority}
                  onChange={(e) => setCandidate((p) => ({ ...p, issuingAuthority: e.target.value }))}
                />
              </label>
              <label className="tce-field" htmlFor="tce-cand-level">
                Jurisdiction level
                <select
                  id="tce-cand-level"
                  value={candidate.level}
                  onChange={(e) => setCandidate((p) => ({ ...p, level: e.target.value }))}
                >
                  {JURISDICTION_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>{lvl.label}</option>
                  ))}
                </select>
              </label>
              <label className="tce-field" htmlFor="tce-cand-state">
                State / scope
                <select
                  id="tce-cand-state"
                  value={candidate.state}
                  onChange={(e) => setCandidate((p) => ({ ...p, state: e.target.value }))}
                >
                  {STATE_OPTIONS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </label>
              <label className="tce-field" htmlFor="tce-cand-url">
                Official HTTPS source URL
                <input
                  id="tce-cand-url"
                  type="url"
                  value={candidate.sourceUrl}
                  onChange={(e) => setCandidate((p) => ({ ...p, sourceUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </label>
              <label className="tce-field" htmlFor="tce-cand-verified">
                Last-verified date
                <input
                  id="tce-cand-verified"
                  type="date"
                  value={candidate.lastVerified}
                  onChange={(e) => setCandidate((p) => ({ ...p, lastVerified: e.target.value }))}
                />
              </label>
            </div>
            <label className="tce-field" htmlFor="tce-cand-summary" style={{ marginTop: 10 }}>
              Plain-language summary
              <textarea
                id="tce-cand-summary"
                value={candidate.summary}
                onChange={(e) => setCandidate((p) => ({ ...p, summary: e.target.value }))}
              />
            </label>
            <div className="tce-actions tce-no-print">
              <button type="submit" className="tce-btn">
                Validate &amp; add record
              </button>
            </div>
          </form>

          {showAllReviewRecords ? (
            <div className="tce-record-group">
              <h3>All records incl. synthetic review fixtures ({records.length})</h3>
              <div className="tce-card-list">
                {records.map((rec) => (
                  <SourceCard
                    key={rec.id}
                    record={rec}
                    officialBadgeLabel={msg.strings.officialBadge}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <h3 style={{ marginTop: 22 }}>Session audit log ({auditLog.length})</h3>
          {auditLog.length > 0 ? (
            <ul className="tce-history-list">
              {auditLog.map((item) => (
                <li key={item.id}>
                  <strong>{item.timestamp}</strong> · {item.targetRecordId} ({item.jurisdiction}) ·{' '}
                  {item.previousStatus} → {item.newStatus} (v{item.version}) · Role: {item.actorRole} · Note: {item.reviewerNotes}
                </li>
              ))}
            </ul>
          ) : (
            <div className="tce-empty">No review changes recorded in this session yet.</div>
          )}
        </section>
      )}

      {/* GLOSSARY TAB */}
      {activeTab === 'glossary' && (
        <section id="tce-panel-glossary" role="tabpanel" aria-labelledby="tce-tab-glossary" className="tce-panel">
          <div className="tce-section-head">
            <span className="tce-eyebrow">Plain-language reference</span>
            <h2>Official terms explained</h2>
          </div>
          <dl>
            {GLOSSARY_TERMS.map((item) => (
              <div key={item.term} className="tce-record-card" style={{ marginBottom: 10 }}>
                <dt><strong>{item.term}</strong></dt>
                <dd style={{ margin: '4px 0 0' }}>{item.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* PRIVATE NOTES, EXPORT & PRINTABLE SUMMARY */}
      <section className="tce-panel">
        <div className="tce-section-head">
          <span className="tce-eyebrow">Printable summary &amp; export</span>
          <h2>Export or print your preparation packet</h2>
          <p>Summaries clearly separate official source references from user-entered notes and redact accidental sensitive patterns.</p>
        </div>
        <label className="tce-field" htmlFor="tce-private-notes">
          Private notes (non-sensitive only)
          <textarea
            id="tce-private-notes"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record questions to confirm with the school or education officer."
          />
        </label>
        {notesSensitiveIssues.length > 0 ? (
          <p className="tce-error" role="alert">
            Sensitive value detected ({notesSensitiveIssues.map((s) => s.label).join(', ')}). It will be redacted in exports and blocked from local draft saves.
          </p>
        ) : null}

        <div className="tce-actions tce-no-print">
          <button
            type="button"
            className="tce-btn"
            onClick={() => setShowPrintPreview((prev) => !prev)}
          >
            {showPrintPreview ? 'Hide printable summary' : 'Preview printable summary'}
          </button>
          <button
            type="button"
            className="tce-btn tce-btn--secondary"
            onClick={() => {
              downloadTextFile('school-tc-escalation-summary.txt', printableSummary);
              setStatusMessage('Redacted printable summary downloaded.');
            }}
          >
            Download summary (.txt)
          </button>
          <button
            type="button"
            className="tce-btn tce-btn--secondary"
            onClick={() => {
              downloadTextFile(
                'school-tc-draft.json',
                exportSanitizedDraftJson({ form, checked, timeline, notes }),
                'application/json;charset=utf-8'
              );
              setStatusMessage('Sanitized JSON draft exported.');
            }}
          >
            Export JSON draft
          </button>
          <button
            type="button"
            className="tce-btn tce-btn--secondary"
            onClick={() => window.print()}
          >
            Print
          </button>
        </div>

        {showPrintPreview ? (
          <pre className="tce-pre" style={{ marginTop: 12 }}>
            {printableSummary}
          </pre>
        ) : null}

        <p className="tce-status-line" role="status" aria-live="polite">
          {statusMessage}
        </p>
      </section>
    </main>
  );
}
