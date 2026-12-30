/**
 * @file DisputePanels.jsx
 * @description Accessible, modular panels for Public Health Scheme Claim
 * Rejection and Hospital Empanelment Dispute (#6934). All dynamic strings
 * render as escaped React text nodes (no raw HTML injection).
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  DATA_QUALITY_SCENARIOS,
  DISPUTE_TYPES,
  DOCUMENT_CHECKLIST,
  FOLLOW_UP_STAGES,
  GLOSSARY,
  OFFICIAL_SOURCES,
  REJECTION_STATUS_SIGNALS,
  SCHEME_TIERS,
  STATE_PROFILES,
} from './catalog.js';
import {
  buildCorrectionDraft,
  buildSafeDraftText,
  computeChecklistProgress,
  evaluateSourceFreshness,
  explainClaimStatus,
  exportEntriesCsv,
  exportEntriesJson,
  filterSourcesDirectory,
} from './engine.js';
import {
  detectSensitivePatterns,
  redactHealthDisputeNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
  sanitizeFollowUpForStorage,
} from './privacy.js';
import {
  ALLOWED_CORRECTION_TYPES,
  MAX_LOCAL_RECORDS,
  validateCorrectionInput,
  validateFollowUpEntry,
} from './schema.js';

function badgeModifier(status) {
  switch (status) {
    case 'fresh':
      return 'hcd-badge--fresh';
    case 'aging':
      return 'hcd-badge--aging';
    case 'stale':
    case 'future_dated':
    case 'unverified':
      return 'hcd-badge--stale';
    case 'conflicting':
    case 'unavailable':
    case 'superseded':
      return 'hcd-badge--conflicting';
    default:
      return '';
  }
}

export function SourceLinkCard({ source, referenceDate }) {
  const freshness = source.freshness || evaluateSourceFreshness(source, referenceDate);
  const safeHref = safeHttpsUrl(source.url || '');
  const displayUrl = safeShareableHttpsUrl(source.url || '');

  return (
    <article className="hcd-source-card" aria-label={`Official source: ${source.title}`}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
        <span className={`hcd-badge ${badgeModifier(freshness.status)}`}>
          Status: {freshness.badge}
        </span>
        {source.dataKind === 'illustrative_edge_case' && (
          <span className="hcd-badge hcd-badge--edge">Illustrative Edge Case</span>
        )}
        <span className="hcd-badge">Level: {source.level.replace(/_/g, ' ')}</span>
      </div>

      <h3 style={{ margin: '0.25rem 0 0' }}>{source.title}</h3>

      <div className="hcd-source-meta">
        <span><strong>Authority:</strong> {source.authority}</span>
        <span><strong>Geography:</strong> {source.geography}</span>
        <span><strong>Last verified:</strong> {source.lastVerifiedDate || 'Not recorded'}</span>
        <span><strong>Rule version:</strong> {source.ruleVersion}</span>
      </div>

      {source.notes && <p className="hcd-muted" style={{ margin: '0.15rem 0' }}>{source.notes}</p>}
      <p className="hcd-muted" style={{ margin: 0 }}><strong>Freshness note:</strong> {freshness.reason}</p>

      {safeHref && freshness.status !== 'unavailable' ? (
        <a
          className="hcd-link"
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open official HTTPS portal ({displayUrl || safeHref})
        </a>
      ) : (
        <p className="hcd-muted" style={{ margin: 0 }}>
          <strong>Link unavailable:</strong> No safe active HTTPS link recorded. Use verified national portals or offline district desks.
        </p>
      )}
    </article>
  );
}

export function StatusExplainerPanel() {
  const [selectedSignalId, setSelectedSignalId] = useState(REJECTION_STATUS_SIGNALS[0].id);
  const [writtenOrderSeen, setWrittenOrderSeen] = useState(false);
  const [portalChecked, setPortalChecked] = useState(false);

  const explanation = useMemo(
    () => explainClaimStatus(selectedSignalId, { writtenOrderSeen, portalChecked }),
    [selectedSignalId, writtenOrderSeen, portalChecked]
  );

  return (
    <section className="hcd-card" aria-labelledby="hcd-status-heading">
      <h2 id="hcd-status-heading">Claim Rejection & Empanelment Status Explainer</h2>
      <p className="hcd-muted">
        Understand what a written denial, portal query, verbal refusal, or de-empanelment notice actually means — information only, never a legal determination or guarantee of approval.
      </p>

      <div className="hcd-field">
        <label htmlFor="hcd-signal-select">What message or situation are you seeing?</label>
        <select
          id="hcd-signal-select"
          className="hcd-select"
          value={selectedSignalId}
          onChange={(e) => setSelectedSignalId(e.target.value)}
        >
          {REJECTION_STATUS_SIGNALS.map((sig) => (
            <option key={sig.id} value={sig.id}>{sig.label}</option>
          ))}
        </select>
      </div>

      <div className="hcd-grid">
        <div className="hcd-checkbox-row">
          <input
            id="hcd-written-seen"
            type="checkbox"
            checked={writtenOrderSeen}
            onChange={(e) => setWrittenOrderSeen(e.target.checked)}
          />
          <label htmlFor="hcd-written-seen">I have a dated written notice, SMS, or screenshot</label>
        </div>
        <div className="hcd-checkbox-row">
          <input
            id="hcd-portal-checked"
            type="checkbox"
            checked={portalChecked}
            onChange={(e) => setPortalChecked(e.target.checked)}
          />
          <label htmlFor="hcd-portal-checked">I checked status directly on the official HTTPS portal</label>
        </div>
      </div>

      <div className="hcd-card" style={{ background: '#f8fafc', marginTop: '0.75rem' }} role="region" aria-live="polite" aria-label="Status interpretation">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span className={`hcd-badge ${explanation.isCurable ? 'hcd-badge--aging' : 'hcd-badge--conflicting'}`}>
            {explanation.badgeLabel}
          </span>
          <span className="hcd-badge">No Legal Determination</span>
        </div>
        <p><strong>What it means:</strong> {explanation.meaning}</p>
        <p><strong>Suggested safe next step:</strong> {explanation.nextStep}</p>
        <p><strong>Clarity check:</strong> {explanation.confidenceNote}</p>
        <p className="hcd-muted"><strong>Caveat:</strong> {explanation.caveat}</p>
      </div>

      <h3>How This Guide Handles Data Gaps Transparently</h3>
      <div className="hcd-grid">
        {DATA_QUALITY_SCENARIOS.map((item) => (
          <div key={item.state} className="hcd-source-card">
            <span className={`hcd-badge ${badgeModifier(item.state === 'outdated' ? 'stale' : item.state)}`}>
              {item.title}
            </span>
            <p style={{ margin: '0.2rem 0' }}><strong>Example:</strong> {item.description}</p>
            <p className="hcd-muted" style={{ margin: 0 }}><strong>Handling:</strong> {item.handling}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DocumentChecklistAndDraftPanel({
  routeResult,
  checkedChecklistIds,
  onToggleChecklist,
}) {
  const [districtHint, setDistrictHint] = useState('');
  const [hospitalRole, setHospitalRole] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [issueSummary, setIssueSummary] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const progress = useMemo(
    () => computeChecklistProgress(DOCUMENT_CHECKLIST, checkedChecklistIds),
    [checkedChecklistIds]
  );

  const groupedItems = useMemo(() => {
    const groups = new Map();
    for (const item of DOCUMENT_CHECKLIST) {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    }
    return Array.from(groups.entries());
  }, []);

  const sensitiveWarnings = useMemo(
    () => detectSensitivePatterns(`${districtHint} ${hospitalRole} ${issueSummary}`),
    [districtHint, hospitalRole, issueSummary]
  );

  const draftText = useMemo(
    () => buildSafeDraftText(routeResult, { districtHint, hospitalRole, incidentDate, issueSummary }),
    [routeResult, districtHint, hospitalRole, incidentDate, issueSummary]
  );

  async function handleCopyDraft() {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(draftText);
        setCopyStatus('Sanitized draft copied to clipboard. Review carefully before using on an official portal.');
      } else {
        setCopyStatus('Clipboard API unavailable in this browser. Select and copy the draft box manually.');
      }
    } catch {
      setCopyStatus('Unable to copy automatically. Select and copy the draft text manually.');
    }
  }

  return (
    <section className="hcd-card" aria-labelledby="hcd-docs-heading">
      <h2 id="hcd-docs-heading">Document Preparation Checklist & Privacy-Safe Draft</h2>
      <p className="hcd-muted">
        Prepare documents offline and submit copies ONLY inside official HTTPS government portals or at authorised offices.
      </p>

      <div aria-live="polite">
        <strong>Checklist progress:</strong> {progress.completed} of {progress.total} ({progress.percent}%) — {progress.requiredRemaining} required item(s) remaining.
      </div>
      <div
        className="hcd-progress"
        role="progressbar"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Document preparation checklist progress"
      >
        <div className="hcd-progress__fill" style={{ width: `${progress.percent}%` }} />
      </div>

      {groupedItems.map(([groupName, items]) => (
        <fieldset key={groupName} className="hcd-card" style={{ marginTop: '0.75rem' }}>
          <legend><strong>{groupName}</strong></legend>
          {items.map((item) => (
            <div key={item.id} className="hcd-checkbox-row">
              <input
                id={`hcd-chk-${item.id}`}
                type="checkbox"
                checked={checkedChecklistIds.includes(item.id)}
                onChange={() => onToggleChecklist(item.id)}
              />
              <label htmlFor={`hcd-chk-${item.id}`}>
                <span>{item.label}</span>
                {item.required && <span className="hcd-badge" style={{ marginLeft: '0.4rem' }}>Required</span>}
                <div className="hcd-muted">{item.note}</div>
              </label>
            </div>
          ))}
        </fieldset>
      ))}

      <h3>Build a Privacy-Minimized Representation Draft (Offline Only)</h3>
      <p className="hcd-muted">
        This draft is generated purely in your browser and never transmitted. Enter general facts only — Aadhaar, ABHA, PM-JAY IDs, phone numbers, emails, OTPs, bank details, and labeled diagnoses are automatically redacted.
      </p>

      {sensitiveWarnings.length > 0 && (
        <div className="hcd-banner hcd-banner--conflict" role="alert">
          <strong>Privacy shield active:</strong> Sensitive pattern(s) detected and auto-redacted from the draft: {sensitiveWarnings.join(', ')}. Please keep personal/medical identifiers out of this tool.
        </div>
      )}

      <div className="hcd-grid">
        <div className="hcd-field">
          <label htmlFor="hcd-draft-district">District / Municipal Area (optional)</label>
          <input
            id="hcd-draft-district"
            className="hcd-input"
            type="text"
            value={districtHint}
            onChange={(e) => setDistrictHint(e.target.value)}
            placeholder="e.g., Pune / North Zone"
          />
        </div>
        <div className="hcd-field">
          <label htmlFor="hcd-draft-role">Hospital / Desk Role (no personal names)</label>
          <input
            id="hcd-draft-role"
            className="hcd-input"
            type="text"
            value={hospitalRole}
            onChange={(e) => setHospitalRole(e.target.value)}
            placeholder="e.g., Ayushman Mitra Desk / Medical Supt."
          />
        </div>
        <div className="hcd-field">
          <label htmlFor="hcd-draft-date">Incident / Notice Date</label>
          <input
            id="hcd-draft-date"
            className="hcd-input"
            type="date"
            value={incidentDate}
            onChange={(e) => setIncidentDate(e.target.value)}
          />
        </div>
      </div>

      <div className="hcd-field">
        <label htmlFor="hcd-draft-summary">Brief Issue Summary (no patient names, IDs, or diagnoses)</label>
        <textarea
          id="hcd-draft-summary"
          className="hcd-textarea"
          value={issueSummary}
          onChange={(e) => setIssueSummary(e.target.value)}
          placeholder="Example: Hospital refused cashless card admission verbally without written query memo; requested printed reason."
        />
      </div>

      <pre className="hcd-pre" aria-label="Sanitized grievance draft preview">{draftText}</pre>
      <div className="hcd-actions-row">
        <button type="button" className="hcd-btn hcd-btn--primary" onClick={handleCopyDraft}>
          Copy Sanitized Draft
        </button>
        <button type="button" className="hcd-btn" onClick={() => window.print()}>
          Print Guide & Draft
        </button>
      </div>
      {copyStatus && <p className="hcd-muted" role="status" aria-live="polite">{copyStatus}</p>}
    </section>
  );
}

export function FollowUpLogPanel({
  entries,
  defaultStateId,
  defaultSchemeTier,
  defaultDisputeType,
  defaultLocalContext,
  onAddEntry,
  onUpdateStage,
  onDeleteEntry,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [districtHint, setDistrictHint] = useState('');
  const [schemeTier, setSchemeTier] = useState(defaultSchemeTier);
  const [disputeType, setDisputeType] = useState(defaultDisputeType);
  const [stage, setStage] = useState('draft_prepared');
  const [eventDate, setEventDate] = useState('');
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [safeNotes, setSafeNotes] = useState('');
  const [writtenNoticeReceived, setWrittenNoticeReceived] = useState(false);
  const [formErrors, setFormErrors] = useState([]);
  const [exportPreview, setExportPreview] = useState('');
  const [exportType, setExportType] = useState('');

  const sensitiveWarnings = useMemo(
    () => detectSensitivePatterns(`${shortLabel} ${districtHint} ${safeNotes}`),
    [shortLabel, districtHint, safeNotes]
  );

  function handleSubmit(e) {
    e.preventDefault();
    const candidate = {
      shortLabel: shortLabel.trim(),
      districtHint: districtHint.trim(),
      stateId: defaultStateId,
      schemeTier,
      disputeType,
      localContext: defaultLocalContext,
      stage,
      eventDate: eventDate.trim(),
      nextReviewDate: nextReviewDate.trim(),
      safeNotes: safeNotes.trim(),
      writtenNoticeReceived,
    };
    const validation = validateFollowUpEntry(candidate);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    if (entries.length >= MAX_LOCAL_RECORDS) {
      setFormErrors([`Local log is capped at ${MAX_LOCAL_RECORDS} entries. Remove an older note first.`]);
      return;
    }
    const sanitized = sanitizeFollowUpForStorage({
      ...candidate,
      id: `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    onAddEntry(sanitized);
    setShortLabel('');
    setDistrictHint('');
    setEventDate('');
    setNextReviewDate('');
    setSafeNotes('');
    setWrittenNoticeReceived(false);
    setFormErrors([]);
  }

  function handleExport(kind) {
    if (kind === 'json') {
      setExportPreview(exportEntriesJson(entries));
      setExportType('JSON');
    } else {
      setExportPreview(exportEntriesCsv(entries));
      setExportType('CSV (formula-safe)');
    }
  }

  return (
    <section className="hcd-card" aria-labelledby="hcd-log-heading">
      <h2 id="hcd-log-heading">Local-Only Follow-Up Log (Unverified Personal Notes)</h2>
      <p className="hcd-muted">
        Track milestones on this device only. Do not enter patient names, Aadhaar/ABHA/PM-JAY IDs, phone numbers, or diagnoses — sensitive text is auto-redacted before saving.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        {formErrors.length > 0 && (
          <div className="hcd-banner hcd-banner--error" role="alert">
            <strong>Please fix the following:</strong>
            <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
              {formErrors.map((err) => <li key={err}>{err}</li>)}
            </ul>
          </div>
        )}

        {sensitiveWarnings.length > 0 && (
          <div className="hcd-banner hcd-banner--conflict" role="alert">
            <strong>Privacy shield active:</strong> Redacting {sensitiveWarnings.join(', ')} before saving locally.
          </div>
        )}

        <div className="hcd-grid">
          <div className="hcd-field">
            <label htmlFor="hcd-log-label">Short Label (required, e.g., “Query Memo #1”)</label>
            <input
              id="hcd-log-label"
              className="hcd-input"
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
            />
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-district">District / ULB Hint</label>
            <input
              id="hcd-log-district"
              className="hcd-input"
              type="text"
              value={districtHint}
              onChange={(e) => setDistrictHint(e.target.value)}
            />
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-scheme">Scheme Tier</label>
            <select id="hcd-log-scheme" className="hcd-select" value={schemeTier} onChange={(e) => setSchemeTier(e.target.value)}>
              {SCHEME_TIERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-dispute">Dispute Type</label>
            <select id="hcd-log-dispute" className="hcd-select" value={disputeType} onChange={(e) => setDisputeType(e.target.value)}>
              {DISPUTE_TYPES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-stage">Process Stage</label>
            <select id="hcd-log-stage" className="hcd-select" value={stage} onChange={(e) => setStage(e.target.value)}>
              {FOLLOW_UP_STAGES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
            </select>
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-date">Event Date (YYYY-MM-DD)</label>
            <input id="hcd-log-date" className="hcd-input" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-log-review">Next Review Date (optional)</label>
            <input id="hcd-log-review" className="hcd-input" type="date" value={nextReviewDate} onChange={(e) => setNextReviewDate(e.target.value)} />
          </div>
        </div>

        <div className="hcd-checkbox-row">
          <input
            id="hcd-log-written"
            type="checkbox"
            checked={writtenNoticeReceived}
            onChange={(e) => setWrittenNoticeReceived(e.target.checked)}
          />
          <label htmlFor="hcd-log-written">Written notice / receipt received (stored offline)</label>
        </div>

        <div className="hcd-field">
          <label htmlFor="hcd-log-notes">Non-PII Notes</label>
          <textarea
            id="hcd-log-notes"
            className="hcd-textarea"
            value={safeNotes}
            onChange={(e) => setSafeNotes(e.target.value)}
            placeholder="Record process step only (e.g., submitted reply at hospital helpdesk)."
          />
        </div>

        <button type="submit" className="hcd-btn hcd-btn--primary">Save Local Follow-Up Note</button>
      </form>

      <div style={{ marginTop: '1.5rem' }}>
        <h3>Saved Local Notes ({entries.length})</h3>
        {entries.length === 0 ? (
          <EmptyState
            compact
            title="No local follow-up notes yet"
            message="Add a privacy-safe milestone above to track dates and escalation stages on this device."
            provenanceNote="Data stays strictly local and is never verified by or sent to government servers."
          />
        ) : (
          <>
            <div className="hcd-grid">
              {entries.map((entry) => (
                <article key={entry.id} className="hcd-source-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className="hcd-badge">Local Unverified Note</span>
                    <button
                      type="button"
                      className="hcd-btn hcd-btn--small hcd-btn--danger"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete local note ${entry.shortLabel}`}
                    >
                      Remove
                    </button>
                  </div>
                  <h4 style={{ margin: '0.2rem 0' }}>{entry.shortLabel}</h4>
                  <p className="hcd-muted" style={{ margin: 0 }}>
                    {entry.districtHint || 'District not set'} | Event: {entry.eventDate || 'Not set'} | Next review: {entry.nextReviewDate || 'Not set'}
                  </p>
                  {entry.safeNotes && <p style={{ margin: '0.25rem 0' }}>{redactHealthDisputeNote(entry.safeNotes)}</p>}
                  <div className="hcd-field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`hcd-stage-${entry.id}`}>Update stage</label>
                    <select
                      id={`hcd-stage-${entry.id}`}
                      className="hcd-select"
                      value={entry.stage}
                      onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                    >
                      {FOLLOW_UP_STAGES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                    </select>
                  </div>
                </article>
              ))}
            </div>

            <div className="hcd-actions-row">
              <button type="button" className="hcd-btn" onClick={() => handleExport('json')}>
                Preview Sanitized JSON Export
              </button>
              <button type="button" className="hcd-btn" onClick={() => handleExport('csv')}>
                Preview Safe CSV Export
              </button>
            </div>
            {exportPreview && (
              <div style={{ marginTop: '0.75rem' }}>
                <p className="hcd-muted"><strong>{exportType} Preview:</strong></p>
                <pre className="hcd-pre">{exportPreview}</pre>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function EscalationLadderPanel({ ladder, stateProfile }) {
  return (
    <section className="hcd-card" aria-labelledby="hcd-escalation-heading">
      <h2 id="hcd-escalation-heading">Safe Escalation Ladder ({stateProfile.name})</h2>
      <p className="hcd-muted">
        Follow tiers in sequence where practical. Timelines, fees, and maintainability are not estimated here — confirm directly on the official portal.
      </p>

      {ladder.map((step) => {
        const safePortal = step.portalHint ? safeHttpsUrl(step.portalHint) : '';
        return (
          <div
            key={step.tier}
            className={`hcd-ladder-item${step.tier === 0 ? ' hcd-ladder-item--emergency' : ''}`}
          >
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="hcd-badge">Tier {step.tier}</span>
              <strong>{step.title}</strong>
            </div>
            <p style={{ margin: '0.35rem 0' }}><strong>Authority:</strong> {step.authority}</p>
            <p style={{ margin: '0.2rem 0' }}><strong>When:</strong> {step.when}</p>
            <p style={{ margin: '0.2rem 0' }}><strong>Action:</strong> {step.action}</p>
            <p className="hcd-muted" style={{ margin: '0.2rem 0 0' }}><strong>SLA / Fee Note:</strong> {step.slaNote}</p>
            {safePortal && (
              <p style={{ margin: '0.35rem 0 0' }}>
                <a className="hcd-link" href={safePortal} target="_blank" rel="noopener noreferrer">
                  Official portal ({safeShareableHttpsUrl(safePortal)})
                </a>
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate }) {
  const [levelFilter, setLevelFilter] = useState('all');
  const [freshnessFilter, setFreshnessFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterSourcesDirectory(
        OFFICIAL_SOURCES,
        {
          level: levelFilter,
          freshness: freshnessFilter,
          dataKind: kindFilter,
          query: searchQuery,
        },
        referenceDate
      ),
    [levelFilter, freshnessFilter, kindFilter, searchQuery, referenceDate]
  );

  return (
    <section className="hcd-card" aria-labelledby="hcd-sources-heading">
      <h2 id="hcd-sources-heading">Official Source Directory & Freshness Audit</h2>
      <p className="hcd-muted">
        Every record lists authority, HTTPS URL, geography, last-verified date, rule version, and freshness status (stale threshold: &gt;180 days). Illustrative edge cases are visibly labelled.
      </p>

      <div className="hcd-grid">
        <div className="hcd-field">
          <label htmlFor="hcd-src-search">Search authority / state / portal</label>
          <input
            id="hcd-src-search"
            className="hcd-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g., Kerala, CGRMS, HEM, SACHIS"
          />
        </div>
        <div className="hcd-field">
          <label htmlFor="hcd-src-level">Authority Level</label>
          <select id="hcd-src-level" className="hcd-select" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            <option value="all">All levels</option>
            <option value="central">Central</option>
            <option value="state">State / UT</option>
            <option value="district">District</option>
            <option value="quasi_judicial">Consumer / Quasi-judicial</option>
          </select>
        </div>
        <div className="hcd-field">
          <label htmlFor="hcd-src-freshness">Freshness</label>
          <select id="hcd-src-freshness" className="hcd-select" value={freshnessFilter} onChange={(e) => setFreshnessFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="fresh">Fresh</option>
            <option value="needs_review">Needs review (stale / conflict / missing / unavailable)</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="conflicting">Conflicting</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>
        <div className="hcd-field">
          <label htmlFor="hcd-src-kind">Record Type</label>
          <select id="hcd-src-kind" className="hcd-select" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
            <option value="all">All records</option>
            <option value="official_reference">Official references only</option>
            <option value="illustrative_edge_case">Illustrative edge cases</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          compact
          title="No sources match your filters"
          message="Try clearing your search term or resetting filters to view all official portals and edge cases."
          actionLabel="Reset Source Filters"
          onAction={() => {
            setLevelFilter('all');
            setFreshnessFilter('all');
            setKindFilter('all');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="hcd-grid">
          {filtered.map((source) => (
            <SourceLinkCard key={source.id} source={source} referenceDate={referenceDate} />
          ))}
        </div>
      )}
    </section>
  );
}

export function CorrectionReportPanel() {
  const [issueType, setIssueType] = useState('outdated_rule');
  const [sourceId, setSourceId] = useState('src-sha-uttar-pradesh');
  const [geography, setGeography] = useState('');
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [verifiedOn, setVerifiedOn] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState([]);
  const [draft, setDraft] = useState('');

  const sensitiveWarnings = useMemo(
    () => detectSensitivePatterns(`${geography} ${description}`),
    [geography, description]
  );

  function handleGenerate(e) {
    e.preventDefault();
    const validation = validateCorrectionInput({
      issueType,
      suggestedUrl,
      verifiedOn,
      description,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      setDraft('');
      return;
    }
    setErrors([]);
    setDraft(
      buildCorrectionDraft({
        issueType,
        sourceId,
        geography,
        suggestedUrl,
        verifiedOn,
        description,
      })
    );
  }

  return (
    <section className="hcd-card" aria-labelledby="hcd-correction-heading">
      <h2 id="hcd-correction-heading">Report Broken Link, Outdated Rule, or Jurisdiction Conflict</h2>
      <p className="hcd-muted">
        Generates a privacy-sanitized correction report you can paste into a repository issue. Nothing is uploaded automatically, and personal or medical data is stripped.
      </p>

      <form onSubmit={handleGenerate} noValidate>
        {errors.length > 0 && (
          <div className="hcd-banner hcd-banner--error" role="alert">
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {errors.map((err) => <li key={err}>{err}</li>)}
            </ul>
          </div>
        )}
        {sensitiveWarnings.length > 0 && (
          <div className="hcd-banner hcd-banner--conflict" role="alert">
            <strong>Privacy shield active:</strong> Redacting {sensitiveWarnings.join(', ')} from the correction report.
          </div>
        )}

        <div className="hcd-grid">
          <div className="hcd-field">
            <label htmlFor="hcd-corr-type">Issue Type</label>
            <select id="hcd-corr-type" className="hcd-select" value={issueType} onChange={(e) => setIssueType(e.target.value)}>
              {ALLOWED_CORRECTION_TYPES.map((type) => (
                <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-corr-source">Affected Source</label>
            <select id="hcd-corr-source" className="hcd-select" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              <option value="general">General / New State Portal</option>
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>{src.title}</option>
              ))}
            </select>
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-corr-geo">State / Scheme (optional)</label>
            <input id="hcd-corr-geo" className="hcd-input" type="text" value={geography} onChange={(e) => setGeography(e.target.value)} placeholder="e.g., Uttar Pradesh — SACHIS" />
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-corr-url">Suggested Official HTTPS URL (optional)</label>
            <input id="hcd-corr-url" className="hcd-input" type="url" value={suggestedUrl} onChange={(e) => setSuggestedUrl(e.target.value)} placeholder="https://example.gov.in/" />
          </div>
          <div className="hcd-field">
            <label htmlFor="hcd-corr-date">Date Checked (optional)</label>
            <input id="hcd-corr-date" className="hcd-input" type="date" value={verifiedOn} onChange={(e) => setVerifiedOn(e.target.value)} />
          </div>
        </div>

        <div className="hcd-field">
          <label htmlFor="hcd-corr-desc">What changed or conflicts? (required, min 10 chars, no PII)</label>
          <textarea
            id="hcd-corr-desc"
            className="hcd-textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the outdated circular, moved HTTPS portal, or conflicting state vs central rule."
          />
        </div>

        <button type="submit" className="hcd-btn hcd-btn--primary">Generate Sanitized Correction Draft</button>
      </form>

      {draft && (
        <div style={{ marginTop: '1rem' }}>
          <h3>Sanitized Markdown Draft</h3>
          <pre className="hcd-pre">{draft}</pre>
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel() {
  return (
    <section className="hcd-card" aria-labelledby="hcd-glossary-heading">
      <h2 id="hcd-glossary-heading">Key Terms & Scheme Glossary</h2>
      <div className="hcd-grid">
        {GLOSSARY.map((item) => (
          <div key={item.term} className="hcd-source-card">
            <h3 style={{ margin: 0 }}>{item.term}</h3>
            <div className="hcd-muted"><strong>{item.full}</strong></div>
            <p style={{ margin: '0.25rem 0 0' }}>{item.definition}</p>
          </div>
        ))}
      </div>
      <h3 style={{ marginTop: '1.25rem' }}>Covered State/UT Profiles ({STATE_PROFILES.length})</h3>
      <p className="hcd-muted">
        Includes converged PM-JAY states, state-only schemes (West Bengal Swasthya Sathi), transition states (Odisha GJAY), NCT of Delhi (DGEHS note), intentionally stale review marker (UP SACHIS), and a generic fallback for all other states/UTs.
      </p>
    </section>
  );
}
