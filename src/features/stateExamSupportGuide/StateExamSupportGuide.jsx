import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Info,
  Printer,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import {
  DATA_CATALOG_VERSION,
  DEFAULT_REFERENCE_DATE,
  EXAM_BODIES,
  GLOSSARY_TERMS,
  SAMPLE_CASES,
  WORKFLOW_TYPES,
} from './catalog.js';
import {
  buildPrintableSummary,
  filterNotices,
  getAllSourcesWithFreshness,
  normalizeDraft,
  resolveGuidance,
} from './engine.js';
import { detectSensitiveEntries, safeOfficialUrl } from './privacy.js';
import { validateCandidateDraft } from './schema.js';
import { clearDraft, loadDraft, saveDraft } from './storage.js';
import './workspace.css';

const TABS = [
  { id: 'guide', label: 'Guide & Authority' },
  { id: 'notices', label: 'Versioned Notices' },
  { id: 'checklist', label: 'Preparation Checklist' },
  { id: 'sources', label: 'Official Sources & Glossary' },
];

const INITIAL_DRAFT = {
  examBodyId: 'mpsc',
  districtId: 'all-state',
  departmentId: 'general-psc',
  workflowType: 'centre-change',
  examDate: '',
  referenceLabel: '',
  candidateAlias: '',
  disabilityBand: '',
  requestedAccommodation: '',
  admitCardField: '',
  taClauseConfirmed: false,
  notes: '',
  checkedDocIds: [],
};

function StatusBadge({ status, label }) {
  const modifier =
    status === 'verified'
      ? 'verified'
      : status === 'stale' || status === 'upcoming'
        ? 'stale'
        : status === 'unavailable' || status === 'expired' || status === 'urgent'
          ? 'unavailable'
          : status === 'superseded'
            ? 'superseded'
            : '';
  const symbol =
    status === 'verified'
      ? '✓'
      : status === 'stale' || status === 'upcoming'
        ? '⚠'
        : status === 'unavailable' || status === 'expired' || status === 'urgent'
          ? '⊘'
          : status === 'superseded'
            ? '↻'
            : '•';
  return (
    <span className={`sesg-badge ${modifier ? `sesg-badge--${modifier}` : ''}`}>
      <span aria-hidden="true">{symbol}</span>
      <span>{label}</span>
    </span>
  );
}

export default function StateExamSupportGuide({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  const [activeTab, setActiveTab] = useState('guide');
  const [draft, setDraft] = useState(() => loadDraft() || INITIAL_DRAFT);
  const [feedback, setFeedback] = useState('');
  const [showSummary, setShowSummary] = useState(false);

  // Notice explorer state
  const [noticeExamFilter, setNoticeExamFilter] = useState('all');
  const [noticeWorkflowFilter, setNoticeWorkflowFilter] = useState('all');
  const [noticeStatusFilter, setNoticeStatusFilter] = useState('all');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [noticeFeedState, setNoticeFeedState] = useState('ready'); // ready | loading | error
  const [retryCount, setRetryCount] = useState(0);

  const tabRefs = useRef([]);

  const guidance = useMemo(
    () =>
      resolveGuidance({
        examBodyId: draft.examBodyId,
        districtId: draft.districtId,
        departmentId: draft.departmentId,
        workflowType: draft.workflowType,
        examDate: draft.examDate,
        referenceDate,
      }),
    [draft.examBodyId, draft.districtId, draft.departmentId, draft.workflowType, draft.examDate, referenceDate],
  );

  const validation = useMemo(() => validateCandidateDraft(draft), [draft]);

  const sensitiveMatches = useMemo(() => {
    const refHits = detectSensitiveEntries(draft.referenceLabel);
    const noteHits = detectSensitiveEntries(draft.notes);
    return [...new Set([...refHits, ...noteHits])];
  }, [draft.referenceLabel, draft.notes]);

  const filteredNotices = useMemo(
    () =>
      filterNotices({
        examBodyId: noticeExamFilter,
        workflowType: noticeWorkflowFilter,
        status: noticeStatusFilter,
        query: noticeQuery,
        referenceDate,
      }),
    [noticeExamFilter, noticeWorkflowFilter, noticeStatusFilter, noticeQuery, referenceDate],
  );

  const allSources = useMemo(() => getAllSourcesWithFreshness(referenceDate), [referenceDate]);

  const printableSummary = useMemo(
    () => buildPrintableSummary(draft, referenceDate),
    [draft, referenceDate],
  );

  const selectedBody = guidance?.examBody || EXAM_BODIES[0];

  function updateDraft(patch) {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      if (patch.examBodyId && patch.examBodyId !== prev.examBodyId) {
        const nextBody = EXAM_BODIES.find((b) => b.id === patch.examBodyId) || EXAM_BODIES[0];
        next.districtId = nextBody.districts[0].id;
        next.departmentId = nextBody.departments[0].id;
      }
      return next;
    });
    setFeedback('');
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function handleToggleDoc(docId) {
    setDraft((prev) => {
      const exists = prev.checkedDocIds.includes(docId);
      const checkedDocIds = exists
        ? prev.checkedDocIds.filter((id) => id !== docId)
        : [...prev.checkedDocIds, docId];
      return { ...prev, checkedDocIds };
    });
  }

  function handleSaveLocalDraft() {
    if (!validation.valid) {
      setFeedback('Fix the highlighted fields before saving your local checklist draft.');
      return;
    }
    const saved = saveDraft(draft);
    setDraft(saved);
    setFeedback('Redacted draft saved only in this browser. No data was sent to any server or government office.');
  }

  function handleLoadSample(sample) {
    const normalized = normalizeDraft(sample.draft);
    setDraft(normalized);
    setFeedback(`Loaded fictional sample: ${sample.label}.`);
    setShowSummary(false);
  }

  function handleClearDraft() {
    clearDraft();
    setDraft(INITIAL_DRAFT);
    setShowSummary(false);
    setFeedback('Local draft cleared from this browser.');
  }

  function handleRetryNotices() {
    setRetryCount((count) => count + 1);
    setNoticeFeedState('ready');
  }

  function handleResetNoticeFilters() {
    setNoticeExamFilter('all');
    setNoticeWorkflowFilter('all');
    setNoticeStatusFilter('all');
    setNoticeQuery('');
  }

  const requiredDocs = guidance?.workflow.typicalDocuments.filter((d) => d.required) || [];
  const checkedRequiredCount = requiredDocs.filter((d) => draft.checkedDocIds.includes(d.id)).length;

  return (
    <main className="sesg-page">
      <StandardPageHeader
        align="left"
        eyebrow="Civic Exam Support Guide"
        badgeText={`Catalog ${DATA_CATALOG_VERSION}`}
        badgeType="accent"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'State Exam Centre, Accessibility & Travel Guide' },
        ]}
        title="State Competitive Examination Centre Change, Accessibility & Travel Reimbursement Guide"
        subtitle="Plain-language candidate workflow for exam centre changes, disability accommodations and scribes, travel reimbursement checks, and admit-card corrections across state commissions and national reference rules."
      />

      <section className="sesg-banner" role="status" aria-live="polite">
        <ShieldAlert size={22} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
        <div>
          <strong>Independent guide — not an official application portal.</strong> This tool does{' '}
          <strong>not</strong> submit requests, change exam centres, approve scribes, track live
          application status, or verify eligibility. Always confirm rules, annexures, fees, and
          deadlines directly on the official government website linked below.
        </div>
      </section>

      <div className="sesg-tablist" role="tablist" aria-label="Exam support guide sections">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`sesg-tab-${tab.id}`}
            type="button"
            role="tab"
            className="sesg-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`sesg-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GUIDE & AUTHORITY */}
      {activeTab === 'guide' && guidance && (
        <div
          id="sesg-panel-guide"
          role="tabpanel"
          aria-labelledby="sesg-tab-guide"
        >
          <section className="sesg-card">
            <h2>1. Choose your exam body, variation &amp; request type</h2>
            <p className="sesg-help">
              Select your state commission (or National Reference), district/department variation,
              and what you need help preparing. All entries remain on your device.
            </p>

            <div className="sesg-grid sesg-grid--3" style={{ marginTop: '1rem' }}>
              <div className="sesg-field">
                <label htmlFor="sesg-exam-body">Examination body / state</label>
                <select
                  id="sesg-exam-body"
                  className="sesg-select"
                  value={draft.examBodyId}
                  onChange={(e) => updateDraft({ examBodyId: e.target.value })}
                >
                  {EXAM_BODIES.map((body) => (
                    <option key={body.id} value={body.id}>
                      {body.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-district">District / nodal level</label>
                <select
                  id="sesg-district"
                  className="sesg-select"
                  value={draft.districtId}
                  onChange={(e) => updateDraft({ districtId: e.target.value })}
                >
                  {selectedBody.districts.map((district) => (
                    <option key={district.id} value={district.id}>
                      {district.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-department">Department / cadre variation</label>
                <select
                  id="sesg-department"
                  className="sesg-select"
                  value={draft.departmentId}
                  onChange={(e) => updateDraft({ departmentId: e.target.value })}
                >
                  {selectedBody.departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset className="sesg-fieldset" style={{ marginTop: '1.25rem' }}>
              <legend className="sesg-legend">What do you need help with?</legend>
              <div className="sesg-workflow-pills">
                {WORKFLOW_TYPES.map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    className="sesg-workflow-pill"
                    aria-pressed={draft.workflowType === wf.id}
                    onClick={() => updateDraft({ workflowType: wf.id })}
                  >
                    <strong>{wf.shortLabel}</strong>
                    <span className="sesg-help">{wf.summary}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="sesg-grid sesg-grid--2" style={{ marginTop: '1.25rem' }}>
              <div className="sesg-field">
                <label htmlFor="sesg-exam-date">Exam date (optional, for indicative deadline warning)</label>
                <input
                  id="sesg-exam-date"
                  type="date"
                  className="sesg-input"
                  value={draft.examDate}
                  aria-invalid={Boolean(validation.fieldErrors.examDate)}
                  aria-describedby="sesg-exam-date-help"
                  onChange={(e) => updateDraft({ examDate: e.target.value })}
                />
                <p id="sesg-exam-date-help" className="sesg-help">
                  Used strictly for local planning warnings relative to {referenceDate}. Not an official cutoff.
                </p>
                {validation.fieldErrors.examDate && (
                  <p className="sesg-error" role="alert">
                    {validation.fieldErrors.examDate}
                  </p>
                )}
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-sample-loader">Load a privacy-safe fictional example</label>
                <select
                  id="sesg-sample-loader"
                  className="sesg-select"
                  value=""
                  onChange={(e) => {
                    const found = SAMPLE_CASES.find((s) => s.id === e.target.value);
                    if (found) handleLoadSample(found);
                  }}
                >
                  <option value="">Choose a fictional demo case...</option>
                  {SAMPLE_CASES.map((sample) => (
                    <option key={sample.id} value={sample.id}>
                      {sample.label}
                    </option>
                  ))}
                </select>
                <p className="sesg-help">
                  All examples use fictional names and masked DEMO references.
                </p>
              </div>
            </div>
          </section>

          <section className="sesg-card" aria-labelledby="sesg-authority-heading">
            <h2 id="sesg-authority-heading">2. Authority, Rules &amp; Deadline Warning</h2>
            <div className="sesg-badges">
              <StatusBadge status={guidance.freshness.status} label={guidance.freshness.label} />
              <span className="sesg-badge">Jurisdiction: {guidance.examBody.state}</span>
              <span className="sesg-badge">Last verified: {guidance.examBody.lastVerifiedAt}</span>
              <span className="sesg-badge">Rule status: {guidance.rule.allowed}</span>
            </div>

            {guidance.deadline.level !== 'unknown' && (
              <div
                className={`sesg-banner ${
                  guidance.deadline.level === 'expired' || guidance.deadline.level === 'urgent'
                    ? 'sesg-banner--danger'
                    : guidance.deadline.level === 'upcoming'
                      ? ''
                      : 'sesg-banner--info'
                }`}
                role={guidance.deadline.level === 'expired' || guidance.deadline.level === 'urgent' ? 'alert' : 'status'}
              >
                <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                <div>
                  <strong>Deadline warning:</strong> {guidance.deadline.message}
                </div>
              </div>
            )}

            <div className="sesg-grid sesg-grid--2">
              <div>
                <h3>Responsible Authority</h3>
                <p>{guidance.authorityLabel}</p>
                <p className="sesg-help">
                  <strong>Submission channel:</strong> {guidance.rule.channel}
                </p>
                <p className="sesg-help" style={{ marginTop: '0.5rem' }}>
                  {guidance.departmentVariationNote}
                </p>
              </div>
              <div>
                <h3>Exam-Body Rule Summary</h3>
                <p>{guidance.rule.summary}</p>
                <p className="sesg-help">
                  <strong>Important:</strong> {guidance.workflow.nonSubmissionNote}
                </p>
              </div>
            </div>

            {guidance.workflow.id === 'admit-card-correction' && (
              <div className="sesg-banner sesg-banner--info" style={{ marginTop: '1rem' }}>
                <Info size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                <div>
                  Need help with rejected photograph or signature uploads instead? Visit{' '}
                  <Link className="sesg-link" to="/learn/government-exam-photo-signature-defect-correction">
                    Government Exam Photo &amp; Signature Defect Correction Guide
                  </Link>
                  .
                </div>
              </div>
            )}

            <div className="sesg-actions">
              {safeOfficialUrl(guidance.examBody.officialPortalUrl) && (
                <a
                  className="sesg-btn"
                  href={safeOfficialUrl(guidance.examBody.officialPortalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Official {guidance.examBody.shortName} Portal
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              )}
              {safeOfficialUrl(guidance.examBody.statusUrl) && (
                <a
                  className="sesg-btn sesg-btn--secondary"
                  href={safeOfficialUrl(guidance.examBody.statusUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Official Application / Status Link
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                className="sesg-btn sesg-btn--secondary"
                onClick={() => setActiveTab('checklist')}
              >
                <FileCheck2 size={16} aria-hidden="true" />
                Prepare Document Checklist
              </button>
            </div>
          </section>

          <section className="sesg-card">
            <h2>3. Required Steps &amp; Documents</h2>
            <div className="sesg-grid sesg-grid--2">
              <div>
                <h3>Plain-language steps</h3>
                <ol className="sesg-steps">
                  {guidance.workflow.baseSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3>Documents typically asked for</h3>
                <ul className="sesg-checklist">
                  {guidance.workflow.typicalDocuments.map((doc) => (
                    <li key={doc.id}>
                      <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                      <div>
                        <strong>{doc.label}</strong>
                        <p className="sesg-help">
                          {doc.required ? 'Required in most notices' : 'Optional / conditional on notice'}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="sesg-card">
            <h2>4. Related Dated Sources</h2>
            <div className="sesg-grid sesg-grid--2">
              {guidance.sources.map((src) => (
                <article key={src.id} className="sesg-card" style={{ marginBottom: 0 }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.35rem' }}>{src.title}</h3>
                  <p className="sesg-help">{src.purpose}</p>
                  <div className="sesg-badges">
                    <span className="sesg-badge">{src.jurisdiction}</span>
                    <span className="sesg-badge">Verified: {src.lastVerifiedAt}</span>
                  </div>
                  {safeOfficialUrl(src.url) && (
                    <a
                      className="sesg-link"
                      href={safeOfficialUrl(src.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {src.url}
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: VERSIONED NOTICES */}
      {activeTab === 'notices' && (
        <div
          id="sesg-panel-notices"
          role="tabpanel"
          aria-labelledby="sesg-tab-notices"
        >
          <section className="sesg-card">
            <h2>Versioned Notices &amp; Source Freshness</h2>
            <p className="sesg-help">
              Track superseded rules (v1 → v2), stale records (&gt;180 days since last verification),
              and unavailable upstream PDFs. Records marked <strong>DEMO</strong> are illustrative
              examples exercising edge-case states.
            </p>

            <div className="sesg-grid sesg-grid--3" style={{ marginTop: '1rem' }}>
              <div className="sesg-field">
                <label htmlFor="sesg-notice-exam">Filter by exam body</label>
                <select
                  id="sesg-notice-exam"
                  className="sesg-select"
                  value={noticeExamFilter}
                  onChange={(e) => setNoticeExamFilter(e.target.value)}
                >
                  <option value="all">All exam bodies</option>
                  {EXAM_BODIES.map((body) => (
                    <option key={body.id} value={body.id}>
                      {body.shortName} ({body.state})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-notice-wf">Filter by workflow</label>
                <select
                  id="sesg-notice-wf"
                  className="sesg-select"
                  value={noticeWorkflowFilter}
                  onChange={(e) => setNoticeWorkflowFilter(e.target.value)}
                >
                  <option value="all">All workflows</option>
                  {WORKFLOW_TYPES.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-notice-status">Filter by notice status</label>
                <select
                  id="sesg-notice-status"
                  className="sesg-select"
                  value={noticeStatusFilter}
                  onChange={(e) => setNoticeStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="superseded">Superseded</option>
                  <option value="stale">Stale (&gt;180 days)</option>
                  <option value="unavailable">Unavailable source</option>
                </select>
              </div>
            </div>

            <div className="sesg-grid sesg-grid--2" style={{ marginTop: '1rem' }}>
              <div className="sesg-field">
                <label htmlFor="sesg-notice-query">Search notice title or summary</label>
                <input
                  id="sesg-notice-query"
                  type="search"
                  className="sesg-input"
                  placeholder="e.g. scribe, reallocation, TA, corrigendum..."
                  value={noticeQuery}
                  onChange={(e) => setNoticeQuery(e.target.value)}
                />
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-feed-sim">Simulate source feed state (review helper)</label>
                <select
                  id="sesg-feed-sim"
                  className="sesg-select"
                  value={noticeFeedState}
                  onChange={(e) => setNoticeFeedState(e.target.value)}
                >
                  <option value="ready">Normal catalog view</option>
                  <option value="loading">Loading state</option>
                  <option value="error">Unavailable upstream source error</option>
                </select>
              </div>
            </div>
          </section>

          {noticeFeedState === 'loading' && (
            <LoadingState
              title="Checking official notice metadata"
              message="Loading versioned notice records and verification dates..."
            />
          )}

          {noticeFeedState === 'error' && (
            <ErrorState
              title="Upstream notice feed unavailable"
              errorCode="SOURCE_UNREACHABLE"
              message="Could not refresh the latest official PDFs. Cached records are not guaranteed current—check the official commission portal directly."
              retryLabel="Restore local catalog"
              retryCount={retryCount}
              onRetry={handleRetryNotices}
            />
          )}

          {noticeFeedState === 'ready' && filteredNotices.length === 0 && (
            <EmptyState
              title="No notices match your filters"
              message="Try clearing one or more filters or broadening your search text."
              actionLabel="Reset notice filters"
              onAction={handleResetNoticeFilters}
              provenanceNote={`Showing results against catalog ${DATA_CATALOG_VERSION}.`}
            />
          )}

          {noticeFeedState === 'ready' && filteredNotices.length > 0 && (
            <div className="sesg-grid">
              {filteredNotices.map((notice) => (
                <article key={notice.id} className="sesg-card" style={{ marginBottom: 0 }}>
                  <div className="sesg-badges">
                    <span className="sesg-badge">{notice.version.toUpperCase()}</span>
                    <StatusBadge
                      status={notice.freshness.status}
                      label={notice.status === 'active' ? `Active • ${notice.freshness.label}` : notice.freshness.label}
                    />
                    <span className="sesg-badge">{notice.jurisdiction}</span>
                    {notice.dataKind === 'illustrative_demo' && (
                      <span className="sesg-badge sesg-badge--demo">DEMO RECORD</span>
                    )}
                    <span className="sesg-badge">Effective: {notice.effectiveDate}</span>
                    <span className="sesg-badge">Last verified: {notice.lastVerifiedAt}</span>
                  </div>

                  <h3>{notice.title}</h3>
                  <p>{notice.summary}</p>

                  {notice.freshness.warning && (
                    <div
                      className={`sesg-banner ${
                        notice.freshness.status === 'unavailable' ? 'sesg-banner--danger' : ''
                      }`}
                      style={{ marginTop: '0.75rem' }}
                    >
                      <XCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                      <span>{notice.freshness.warning}</span>
                    </div>
                  )}

                  {notice.supersedes && (
                    <p className="sesg-help">
                      <strong>Supersedes:</strong> {notice.supersedes.version.toUpperCase()} — {notice.supersedes.title} (effective {notice.supersedes.effectiveDate})
                    </p>
                  )}
                  {notice.supersededBy && (
                    <p className="sesg-help">
                      <strong>Replaced by:</strong> {notice.supersededBy.version.toUpperCase()} — {notice.supersededBy.title} (effective {notice.supersededBy.effectiveDate})
                    </p>
                  )}

                  {safeOfficialUrl(notice.sourceUrl) && (
                    <p style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                      <a
                        className="sesg-link"
                        href={safeOfficialUrl(notice.sourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Verify on official source: {notice.sourceUrl}
                      </a>
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PREPARATION CHECKLIST */}
      {activeTab === 'checklist' && guidance && (
        <div
          id="sesg-panel-checklist"
          role="tabpanel"
          aria-labelledby="sesg-tab-checklist"
        >
          <section className="sesg-card">
            <h2>Privacy-Safe Preparation Draft</h2>
            <p className="sesg-help">
              Draft notes are saved <strong>only in your browser</strong> with automatic redaction
              of Aadhaar, PAN, phone numbers, emails, IFSC/UPI, OTPs, and long numeric IDs. Do not
              enter real passwords or bank details.
            </p>

            {sensitiveMatches.length > 0 && (
              <div className="sesg-banner" role="alert" style={{ marginTop: '1rem' }}>
                <ShieldAlert size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                <div>
                  <strong>Privacy warning:</strong> Possible sensitive data detected (
                  {sensitiveMatches.join(', ')}). These entries will be masked/redacted when saved
                  or exported in the printable summary.
                </div>
              </div>
            )}

            <div className="sesg-grid sesg-grid--2" style={{ marginTop: '1rem' }}>
              <div className="sesg-field">
                <label htmlFor="sesg-ref-label">Optional reference code (masked on save)</label>
                <input
                  id="sesg-ref-label"
                  type="text"
                  className="sesg-input"
                  placeholder="e.g. DEMO-MH-01 or leave blank"
                  value={draft.referenceLabel}
                  onChange={(e) => updateDraft({ referenceLabel: e.target.value })}
                />
              </div>

              <div className="sesg-field">
                <label htmlFor="sesg-alias">Personal label / fictional alias (optional)</label>
                <input
                  id="sesg-alias"
                  type="text"
                  className="sesg-input"
                  placeholder="e.g. Exam cycle reminder"
                  value={draft.candidateAlias}
                  onChange={(e) => updateDraft({ candidateAlias: e.target.value })}
                />
              </div>
            </div>

            {draft.workflowType === 'disability-accommodation' && (
              <div className="sesg-grid sesg-grid--2" style={{ marginTop: '1rem' }}>
                <div className="sesg-field">
                  <label htmlFor="sesg-disability-band">Guideline category (required for scribe/accommodation checklist)</label>
                  <select
                    id="sesg-disability-band"
                    className="sesg-select"
                    value={draft.disabilityBand}
                    aria-invalid={Boolean(validation.fieldErrors.disabilityBand)}
                    aria-describedby="sesg-disability-band-err"
                    onChange={(e) => updateDraft({ disabilityBand: e.target.value })}
                  >
                    <option value="">Select category...</option>
                    <option value="benchmark-40-plus">Benchmark disability (40% or more — DEPwD 2018 OM)</option>
                    <option value="under-40-writing">Below 40% specified disability with writing difficulty (DEPwD 2022 OM)</option>
                    <option value="unsure">Unsure — need to verify official notice &amp; medical authority</option>
                  </select>
                  {validation.fieldErrors.disabilityBand && (
                    <p id="sesg-disability-band-err" className="sesg-error" role="alert">
                      {validation.fieldErrors.disabilityBand}
                    </p>
                  )}
                </div>

                <div className="sesg-field">
                  <label htmlFor="sesg-accommodation-need">Requested support summary (no medical IDs)</label>
                  <input
                    id="sesg-accommodation-need"
                    type="text"
                    className="sesg-input"
                    placeholder="e.g. Scribe, compensatory time, ground-floor seat"
                    value={draft.requestedAccommodation}
                    onChange={(e) => updateDraft({ requestedAccommodation: e.target.value })}
                  />
                </div>
              </div>
            )}

            {draft.workflowType === 'admit-card-correction' && (
              <div className="sesg-field" style={{ marginTop: '1rem' }}>
                <label htmlFor="sesg-admit-field">Which admit-card detail has a mismatch?</label>
                <input
                  id="sesg-admit-field"
                  type="text"
                  className="sesg-input"
                  placeholder="e.g. Name spelling, category, venue code, scribe endorsement"
                  value={draft.admitCardField}
                  aria-invalid={Boolean(validation.fieldErrors.admitCardField)}
                  aria-describedby="sesg-admit-field-err"
                  onChange={(e) => updateDraft({ admitCardField: e.target.value })}
                />
                {validation.fieldErrors.admitCardField && (
                  <p id="sesg-admit-field-err" className="sesg-error" role="alert">
                    {validation.fieldErrors.admitCardField}
                  </p>
                )}
              </div>
            )}

            {draft.workflowType === 'travel-reimbursement' && (
              <div style={{ marginTop: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={draft.taClauseConfirmed}
                    onChange={(e) => updateDraft({ taClauseConfirmed: e.target.checked })}
                  />
                  <span>
                    I have checked the official exam notification PDF and confirmed that it contains
                    an explicit Travelling Allowance (TA) clause for my exam stage.
                  </span>
                </label>
                {!draft.taClauseConfirmed && (
                  <div className="sesg-banner" role="status" style={{ marginTop: '0.75rem' }}>
                    <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                    <span>
                      Routine written/CBT exams typically do <strong>not</strong> reimburse travel.
                      Do not assume eligibility without an explicit official TA clause.
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="sesg-field" style={{ marginTop: '1rem' }}>
              <label htmlFor="sesg-notes">Personal preparation notes (automatically redacted)</label>
              <textarea
                id="sesg-notes"
                className="sesg-textarea"
                placeholder="Write reminder steps without sensitive personal or bank numbers..."
                value={draft.notes}
                onChange={(e) => updateDraft({ notes: e.target.value })}
              />
            </div>

            <h3 style={{ marginTop: '1.25rem' }}>
              Document checklist ({checkedRequiredCount} of {requiredDocs.length} required items checked)
            </h3>
            <p className="sesg-help">
              Self-check only — checking every box does not verify official eligibility.
            </p>
            <ul className="sesg-checklist">
              {guidance.workflow.typicalDocuments.map((doc) => {
                const inputId = `sesg-doc-${doc.id}`;
                return (
                  <li key={doc.id}>
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={draft.checkedDocIds.includes(doc.id)}
                      onChange={() => handleToggleDoc(doc.id)}
                    />
                    <label htmlFor={inputId} style={{ cursor: 'pointer' }}>
                      <strong>{doc.label}</strong>
                      <span className="sesg-help" style={{ display: 'block' }}>
                        {doc.required ? 'Required in most notices' : 'Optional / conditional'}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {feedback && (
              <div className="sesg-banner sesg-banner--success" role="status" style={{ marginTop: '1rem' }}>
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                <span>{feedback}</span>
              </div>
            )}

            <div className="sesg-actions">
              <button type="button" className="sesg-btn" onClick={handleSaveLocalDraft}>
                Save Redacted Draft Locally
              </button>
              <button
                type="button"
                className="sesg-btn sesg-btn--secondary"
                onClick={() => setShowSummary((prev) => !prev)}
              >
                {showSummary ? 'Hide' : 'Preview'} Printable Redacted Summary
              </button>
              <button
                type="button"
                className="sesg-btn sesg-btn--secondary"
                onClick={() => {
                  setShowSummary(true);
                  if (typeof window !== 'undefined' && typeof window.print === 'function') {
                    window.print();
                  }
                }}
              >
                <Printer size={16} aria-hidden="true" />
                Print Summary
              </button>
              <button type="button" className="sesg-btn sesg-btn--danger" onClick={handleClearDraft}>
                <Trash2 size={16} aria-hidden="true" />
                Clear Draft
              </button>
            </div>

            {showSummary && (
              <section style={{ marginTop: '1.25rem' }} aria-label="Printable redacted summary">
                <h3>Redacted Preparation Summary</h3>
                <pre className="sesg-summary-pre">{printableSummary}</pre>
              </section>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: OFFICIAL SOURCES & GLOSSARY */}
      {activeTab === 'sources' && (
        <div
          id="sesg-panel-sources"
          role="tabpanel"
          aria-labelledby="sesg-tab-sources"
        >
          <section className="sesg-card">
            <h2>Verified Official Government Sources</h2>
            <p className="sesg-help">
              Every URL below is an official government portal with no live API submission or
              tracking integration. Re-verify live pages before relying on cycle-specific dates.
            </p>
            <div className="sesg-table-wrap" style={{ marginTop: '1rem' }}>
              <table className="sesg-table">
                <thead>
                  <tr>
                    <th scope="col">Source / Portal</th>
                    <th scope="col">Jurisdiction</th>
                    <th scope="col">Purpose</th>
                    <th scope="col">Last Verified</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {allSources.map((src) => (
                    <tr key={src.id}>
                      <td>
                        {safeOfficialUrl(src.url) ? (
                          <a
                            className="sesg-link"
                            href={safeOfficialUrl(src.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {src.title}
                          </a>
                        ) : (
                          src.title
                        )}
                        <div className="sesg-help">{src.authority}</div>
                      </td>
                      <td>{src.jurisdiction}</td>
                      <td>{src.purpose}</td>
                      <td>{src.lastVerifiedAt}</td>
                      <td>
                        <StatusBadge status={src.freshness.status} label={src.freshness.label} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sesg-card">
            <h2>Plain-Language Glossary</h2>
            <dl style={{ margin: 0 }}>
              {GLOSSARY_TERMS.map((entry) => (
                <div
                  key={entry.term}
                  style={{
                    padding: '0.7rem 0',
                    borderBottom: '1px solid var(--border-light, #e2e8f0)',
                  }}
                >
                  <dt style={{ fontWeight: 700 }}>{entry.term}</dt>
                  <dd style={{ margin: '0.25rem 0 0', lineHeight: 1.5 }}>{entry.definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </main>
  );
}
