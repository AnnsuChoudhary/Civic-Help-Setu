import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Droplets,
  Edit2,
  ExternalLink,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import {
  ACCESSIBILITY_BARRIERS,
  REPAIR_MILESTONE_STAGES,
  STANDPOST_ASSET_TYPES,
  STANDPOST_ISSUE_TYPES,
  UNVERIFIED_AUTHORITY_ID,
  VERIFIED_WATER_STANDPOST_AUTHORITIES,
} from '../data/waterStandpostAuthorities.js';
import {
  CONFIRMATION_OUTCOMES,
  VISIT_OUTCOMES,
  buildAuthoritySubmissionSummary,
  correctStandpostReport,
  createStandpostReport,
  evaluateAuthorityVerification,
  filterStandpostReports,
  recordAuthorityAcknowledgement,
  recordRepairVisit,
  recordResidentConfirmation,
  resolveAuthorityForReport,
  summarizeStandpostReports,
} from '../services/waterStandpostRepairService.js';
import {
  clearAllStandpostReports,
  deleteStandpostReportFromStorage,
  exportStandpostReportsJson,
  grantStandpostStorageConsent,
  loadStandpostStorageEnvelope,
  upsertStandpostReportInStorage,
  withdrawStandpostStorageConsent,
} from '../services/waterStandpostRepairStorage.js';
import { safeHttpUrl, safeTelHref } from '../utils/safeContent.js';
import './WaterStandpostRepairWorkspace.css';

const TABS = [
  { id: 'report', label: 'Report Standpost Issue' },
  { id: 'track', label: 'Track & Manage Reports' },
  { id: 'authorities', label: 'Verified Authority Channels' },
];

const DEFAULT_FILTERS = {
  query: '',
  issueType: 'all',
  stage: 'all',
  jurisdictionId: 'all',
};

function currentLocalDateTime() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function formatDateTime(iso) {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  try {
    return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return d.toISOString();
  }
}

function labelForIssue(id) {
  return STANDPOST_ISSUE_TYPES.find((t) => t.id === id)?.label || id;
}

function labelForAsset(id) {
  return STANDPOST_ASSET_TYPES.find((t) => t.id === id)?.label || id;
}

function labelForStage(id) {
  return REPAIR_MILESTONE_STAGES.find((s) => s.id === id)?.label || id;
}

function labelForBarrier(id) {
  return ACCESSIBILITY_BARRIERS.find((b) => b.id === id)?.label || id;
}

function buildInitialForm() {
  return {
    jurisdictionId: VERIFIED_WATER_STANDPOST_AUTHORITIES[0].id,
    customJurisdiction: '',
    wardOrLocality: '',
    publicLandmark: '',
    assetCode: '',
    assetType: 'public_standpost',
    issueType: 'broken_tap',
    accessibilityBarrier: 'none',
    observedAt: currentLocalDateTime(),
    observationNotes: '',
  };
}

function AuthorityProvenancePanel({ authority }) {
  const verification = evaluateAuthorityVerification(authority);
  const sourceHref = safeHttpUrl(authority.officialSource?.url || '');
  const isUnverified = verification.status === 'unverified';
  const badgeClass =
    verification.status === 'verified'
      ? 'wsr-badge wsr-badge--verified'
      : verification.status === 'needs_reverification'
        ? 'wsr-badge wsr-badge--warn'
        : 'wsr-badge wsr-badge--unverified';

  return (
    <aside className="wsr-panel wsr-authority-box" aria-label="Linked water authority channels and provenance">
      <div>
        <div className="wsr-badges">
          <span className={badgeClass}>{verification.label}</span>
          <span className="wsr-badge">Jurisdiction: {authority.jurisdiction}</span>
        </div>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.1rem' }}>{authority.name}</h2>
        <p className="wsr-hint">{authority.managingAuthority}</p>
      </div>

      {isUnverified ? (
        <div className="wsr-notice wsr-notice--info" role="note">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
          <div>
            <strong>Unverified / Unknown Jurisdiction:</strong> No verified municipal water-authority channel is stored for this area. Never rely on unverified contacts—confirm your local Municipal Corporation, Gram Panchayat, or State PHED office.
          </div>
        </div>
      ) : (
        <div>
          <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem' }}>Verified Water-Authority Channels</h3>
          <ul className="wsr-channel-list">
            {authority.channels.map((ch) => {
              const portalHref = safeHttpUrl(ch.url);
              const telHref = safeTelHref(ch.phone);
              return (
                <li key={`${authority.id}-${ch.name}`} className="wsr-channel-item">
                  <strong>{ch.name}</strong>
                  <span className="wsr-hint">{ch.notes}</span>
                  <div className="wsr-actions-row">
                    {ch.phone && (
                      <span>
                        Helpline:{' '}
                        {telHref ? (
                          <a className="wsr-link" href={telHref}>
                            <PhoneCall size={14} aria-hidden="true" style={{ verticalAlign: 'text-bottom' }} /> {ch.phone}
                          </a>
                        ) : (
                          ch.phone
                        )}
                      </span>
                    )}
                    {portalHref && (
                      <a className="wsr-link" href={portalHref} target="_blank" rel="noopener noreferrer">
                        Official link <ExternalLink size={13} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div>
        <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.92rem' }}>Official Source &amp; Unknowns Disclosure</h3>
        <ul className="wsr-disclosure-list">
          <li>
            <strong>Official source:</strong>{' '}
            {sourceHref ? (
              <a className="wsr-link" href={sourceHref} target="_blank" rel="noopener noreferrer">
                {authority.officialSource.name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              authority.officialSource?.name || 'Unknown / unverified'
            )}
          </li>
          <li>
            <strong>Verification date:</strong>{' '}
            {authority.officialSource?.lastVerified || 'Unknown / unverified'}
          </li>
          <li>
            <strong>Repair deadline:</strong> {authority.repairDeadlineDisclosure}
          </li>
          <li>
            <strong>Fees &amp; legal terms:</strong> {authority.feeDisclosure} {authority.legalRequirementDisclosure}
          </li>
        </ul>
      </div>
    </aside>
  );
}

function ReportCard({
  report,
  onCorrect,
  onAcknowledge,
  onRepairVisit,
  onResidentConfirm,
  onDelete,
  onCopySummary,
}) {
  const [activeAction, setActiveAction] = useState(null); // 'ack' | 'visit' | 'confirm' | 'edit' | 'delete'
  const [actionErrors, setActionErrors] = useState({});
  const [summaryPreview, setSummaryPreview] = useState('');

  const authority = resolveAuthorityForReport(report.jurisdictionId, report.customJurisdiction);
  const verification = evaluateAuthorityVerification(authority);
  const sourceUrl = safeHttpUrl(report.authoritySnapshot?.officialSourceUrl || authority.officialSource?.url || '');

  // Action sub-form states
  const [ackDocket, setAckDocket] = useState(report.milestones?.acknowledged?.docketReference || '');
  const [ackChannel, setAckChannel] = useState(
    report.milestones?.acknowledged?.channelUsed || authority.channels?.[0]?.name || ''
  );
  const [ackAt, setAckAt] = useState(() => currentLocalDateTime());
  const [ackNote, setAckNote] = useState(report.milestones?.acknowledged?.note || '');

  const [visitOutcome, setVisitOutcome] = useState(report.milestones?.repairVisit?.visitOutcome || 'repaired');
  const [visitedAt, setVisitedAt] = useState(() => currentLocalDateTime());
  const [crewNotes, setCrewNotes] = useState(report.milestones?.repairVisit?.crewNotes || '');

  const [confirmOutcome, setConfirmOutcome] = useState('confirmed_working');
  const [confirmedAt, setConfirmedAt] = useState(() => currentLocalDateTime());
  const [confirmNote, setConfirmNote] = useState('');

  const [editForm, setEditForm] = useState({
    wardOrLocality: report.wardOrLocality,
    publicLandmark: report.publicLandmark,
    assetCode: report.assetCode || '',
    assetType: report.assetType,
    issueType: report.issueType,
    accessibilityBarrier: report.accessibilityBarrier || 'none',
    observationNotes: report.observationNotes || '',
  });

  const openPanel = (panel) => {
    setActionErrors({});
    setActiveAction((cur) => (cur === panel ? null : panel));
  };

  const handleAckSubmit = (e) => {
    e.preventDefault();
    const res = onAcknowledge(report.id, {
      docketReference: ackDocket,
      channelUsed: ackChannel,
      acknowledgedAt: ackAt,
      note: ackNote,
    });
    if (res.ok) {
      setActionErrors({});
      setActiveAction(null);
    } else {
      setActionErrors(res.fieldErrors || { form: res.error });
    }
  };

  const handleVisitSubmit = (e) => {
    e.preventDefault();
    const res = onRepairVisit(report.id, {
      visitOutcome,
      visitedAt,
      crewNotes,
    });
    if (res.ok) {
      setActionErrors({});
      setActiveAction(null);
    } else {
      setActionErrors(res.fieldErrors || { form: res.error });
    }
  };

  const handleConfirmSubmit = (e) => {
    e.preventDefault();
    const res = onResidentConfirm(report.id, {
      outcome: confirmOutcome,
      confirmedAt,
      note: confirmNote,
    });
    if (res.ok) {
      setActionErrors({});
      setActiveAction(null);
    } else {
      setActionErrors(res.fieldErrors || { form: res.error });
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const res = onCorrect(report.id, editForm);
    if (res.ok) {
      setActionErrors({});
      setActiveAction(null);
    } else {
      setActionErrors(res.fieldErrors || { form: res.error });
    }
  };

  const handleCopy = async () => {
    const text = buildAuthoritySubmissionSummary(report, authority);
    setSummaryPreview(text);
    await onCopySummary(text);
  };

  const ackDone = Boolean(report.milestones?.acknowledged);
  const visitDone = Boolean(report.milestones?.repairVisit);
  const confirmedDone = report.stage === 'resident_confirmed';
  const reopened = report.stage === 'reopened';

  const stageBadgeClass =
    report.stage === 'resident_confirmed'
      ? 'wsr-badge wsr-badge--verified'
      : report.stage === 'reopened'
        ? 'wsr-badge wsr-badge--unverified'
        : 'wsr-badge wsr-badge--warn';

  return (
    <li className="wsr-report-card" data-testid={`report-card-${report.trackingCode}`}>
      <div className="wsr-report-header">
        <div>
          <div className="wsr-badges">
            <span className={stageBadgeClass}>Status: {labelForStage(report.stage)}</span>
            <span className="wsr-badge">{labelForIssue(report.issueType)}</span>
            <span
              className={
                verification.status === 'verified'
                  ? 'wsr-badge wsr-badge--verified'
                  : verification.status === 'needs_reverification'
                    ? 'wsr-badge wsr-badge--warn'
                    : 'wsr-badge wsr-badge--unverified'
              }
            >
              {verification.status === 'unverified' ? 'Unverified Jurisdiction' : verification.label}
            </span>
          </div>
          <h3 style={{ margin: '0 0 0.2rem', fontSize: '1.08rem' }}>
            {report.trackingCode} — {report.wardOrLocality}
          </h3>
          <p className="wsr-hint">{report.publicLandmark}</p>
        </div>
        <div className="wsr-actions-row">
          <button type="button" className="wsr-btn wsr-btn--sm" onClick={handleCopy}>
            <Copy size={15} aria-hidden="true" /> Copy summary
          </button>
          <button
            type="button"
            className="wsr-btn wsr-btn--sm"
            aria-expanded={activeAction === 'edit'}
            onClick={() => openPanel('edit')}
          >
            <Edit2 size={15} aria-hidden="true" /> Correct / Edit
          </button>
          <button
            type="button"
            className="wsr-btn wsr-btn--sm wsr-btn--danger"
            aria-expanded={activeAction === 'delete'}
            onClick={() => openPanel('delete')}
          >
            <Trash2 size={15} aria-hidden="true" /> Delete
          </button>
        </div>
      </div>

      <dl className="wsr-meta-grid">
        <div>
          <dt>Public Asset</dt>
          <dd>
            {labelForAsset(report.assetType)}
            {report.assetCode ? ` (ID: ${report.assetCode})` : ''}
          </dd>
        </div>
        <div>
          <dt>Jurisdiction &amp; Authority</dt>
          <dd>{authority.name}</dd>
        </div>
        <div>
          <dt>Official Source &amp; Verification Date</dt>
          <dd>
            {sourceUrl ? (
              <a className="wsr-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {report.authoritySnapshot?.officialSourceName || authority.officialSource?.name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              'Unverified / Unknown source'
            )}
            {' • '}
            {report.authoritySnapshot?.lastVerified || 'Unverified date'}
          </dd>
        </div>
        <div>
          <dt>Observed At</dt>
          <dd>{formatDateTime(report.observedAt)}</dd>
        </div>
        {report.accessibilityBarrier && report.accessibilityBarrier !== 'none' && (
          <div>
            <dt>Accessibility Barrier</dt>
            <dd>{labelForBarrier(report.accessibilityBarrier)}</dd>
          </div>
        )}
        {report.observationNotes && (
          <div>
            <dt>Observation Notes</dt>
            <dd>{report.observationNotes}</dd>
          </div>
        )}
      </dl>

      {/* 4-Step Lifecycle Tracking */}
      <ol className="wsr-milestones" aria-label={`Repair milestones for ${report.trackingCode}`}>
        <li className="wsr-milestone wsr-milestone--done">
          <strong>1. Logged</strong>
          <div>{formatDateTime(report.milestones?.submittedAt)}</div>
        </li>
        <li className={`wsr-milestone${ackDone ? ' wsr-milestone--done' : ''}`}>
          <strong>2. Acknowledgement</strong>
          <div>
            {ackDone
              ? `Ref: ${report.milestones.acknowledged.docketReference} (${formatDateTime(report.milestones.acknowledged.acknowledgedAt)})`
              : 'Pending authority docket'}
          </div>
        </li>
        <li className={`wsr-milestone${visitDone ? ' wsr-milestone--done' : ''}`}>
          <strong>3. Repair Visit</strong>
          <div>
            {visitDone
              ? `${VISIT_OUTCOMES.find((v) => v.id === report.milestones.repairVisit.visitOutcome)?.label || report.milestones.repairVisit.visitOutcome} (${formatDateTime(report.milestones.repairVisit.visitedAt)})`
              : 'No visit logged yet'}
          </div>
        </li>
        <li
          className={`wsr-milestone${
            confirmedDone ? ' wsr-milestone--done' : reopened ? ' wsr-milestone--reopened' : ''
          }`}
        >
          <strong>4. Resident Confirmation</strong>
          <div>
            {report.milestones?.residentConfirmation
              ? `${CONFIRMATION_OUTCOMES.find((c) => c.id === report.milestones.residentConfirmation.outcome)?.label} (${formatDateTime(report.milestones.residentConfirmation.confirmedAt)})`
              : 'Awaiting resident confirmation'}
          </div>
        </li>
      </ol>

      {/* Milestone Update Triggers */}
      <div className="wsr-actions-row">
        <button
          type="button"
          className="wsr-btn wsr-btn--sm"
          aria-expanded={activeAction === 'ack'}
          onClick={() => openPanel('ack')}
        >
          Record Acknowledgement
        </button>
        <button
          type="button"
          className="wsr-btn wsr-btn--sm"
          aria-expanded={activeAction === 'visit'}
          onClick={() => openPanel('visit')}
        >
          <Wrench size={15} aria-hidden="true" /> Log Repair Visit
        </button>
        <button
          type="button"
          className="wsr-btn wsr-btn--sm wsr-btn--primary"
          aria-expanded={activeAction === 'confirm'}
          onClick={() => openPanel('confirm')}
        >
          <CheckCircle2 size={15} aria-hidden="true" /> Resident Confirmation
        </button>
      </div>

      {summaryPreview && (
        <div className="wsr-inline-drawer" role="region" aria-label="Authority submission summary preview">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <strong>Privacy-Safe Summary for Authority Submission</strong>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setSummaryPreview('')}>
              Hide
            </button>
          </div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.82rem', fontFamily: 'inherit' }}>{summaryPreview}</pre>
        </div>
      )}

      {activeAction === 'ack' && (
        <form className="wsr-inline-drawer wsr-form" onSubmit={handleAckSubmit} noValidate aria-label="Record authority acknowledgement">
          <h4 style={{ margin: 0 }}>Record Authority Acknowledgement</h4>
          {Object.keys(actionErrors).length > 0 && (
            <p className="wsr-field-error" role="alert">{Object.values(actionErrors)[0]}</p>
          )}
          <div className="wsr-form-row">
            <div className="wsr-field">
              <label htmlFor={`ack-docket-${report.id}`}>Official Docket / Grievance Ref</label>
              <input
                id={`ack-docket-${report.id}`}
                className="wsr-input"
                value={ackDocket}
                onChange={(e) => setAckDocket(e.target.value)}
                placeholder="e.g. DJB-2026-4410"
                aria-invalid={actionErrors.docketReference ? 'true' : undefined}
              />
            </div>
            <div className="wsr-field">
              <label htmlFor={`ack-channel-${report.id}`}>Channel Used</label>
              <input
                id={`ack-channel-${report.id}`}
                className="wsr-input"
                value={ackChannel}
                onChange={(e) => setAckChannel(e.target.value)}
                placeholder="e.g. 1916 Helpline or Portal"
                aria-invalid={actionErrors.channelUsed ? 'true' : undefined}
              />
            </div>
            <div className="wsr-field">
              <label htmlFor={`ack-at-${report.id}`}>Acknowledged At</label>
              <input
                id={`ack-at-${report.id}`}
                type="datetime-local"
                className="wsr-input"
                value={ackAt}
                onChange={(e) => setAckAt(e.target.value)}
              />
            </div>
          </div>
          <div className="wsr-field">
            <label htmlFor={`ack-note-${report.id}`}>Acknowledgement Note (optional, no personal data)</label>
            <input
              id={`ack-note-${report.id}`}
              className="wsr-input"
              value={ackNote}
              onChange={(e) => setAckNote(e.target.value)}
            />
          </div>
          <div className="wsr-actions-row">
            <button type="submit" className="wsr-btn wsr-btn--primary wsr-btn--sm">Save Acknowledgement</button>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setActiveAction(null)}>Cancel</button>
          </div>
        </form>
      )}

      {activeAction === 'visit' && (
        <form className="wsr-inline-drawer wsr-form" onSubmit={handleVisitSubmit} noValidate aria-label="Log repair visit">
          <h4 style={{ margin: 0 }}>Log Maintenance / Repair Visit</h4>
          {Object.keys(actionErrors).length > 0 && (
            <p className="wsr-field-error" role="alert">{Object.values(actionErrors)[0]}</p>
          )}
          <div className="wsr-form-row">
            <div className="wsr-field">
              <label htmlFor={`visit-outcome-${report.id}`}>Visit Outcome</label>
              <select
                id={`visit-outcome-${report.id}`}
                className="wsr-select"
                value={visitOutcome}
                onChange={(e) => setVisitOutcome(e.target.value)}
              >
                {VISIT_OUTCOMES.map((v) => (
                  <option key={v.id} value={v.id}>{v.label}</option>
                ))}
              </select>
            </div>
            <div className="wsr-field">
              <label htmlFor={`visit-at-${report.id}`}>Visit Date &amp; Time</label>
              <input
                id={`visit-at-${report.id}`}
                type="datetime-local"
                className="wsr-input"
                value={visitedAt}
                onChange={(e) => setVisitedAt(e.target.value)}
              />
            </div>
          </div>
          <div className="wsr-field">
            <label htmlFor={`visit-notes-${report.id}`}>Work Observed / Crew Notes (optional, no personal data)</label>
            <textarea
              id={`visit-notes-${report.id}`}
              className="wsr-textarea"
              value={crewNotes}
              onChange={(e) => setCrewNotes(e.target.value)}
            />
          </div>
          <div className="wsr-actions-row">
            <button type="submit" className="wsr-btn wsr-btn--primary wsr-btn--sm">Save Repair Visit</button>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setActiveAction(null)}>Cancel</button>
          </div>
        </form>
      )}

      {activeAction === 'confirm' && (
        <form className="wsr-inline-drawer wsr-form" onSubmit={handleConfirmSubmit} noValidate aria-label="Resident confirmation">
          <h4 style={{ margin: 0 }}>Resident Confirmation of Service &amp; Access</h4>
          {Object.keys(actionErrors).length > 0 && (
            <p className="wsr-field-error" role="alert">{Object.values(actionErrors)[0]}</p>
          )}
          <div className="wsr-form-row">
            <div className="wsr-field">
              <label htmlFor={`confirm-outcome-${report.id}`}>Current Standpost Condition</label>
              <select
                id={`confirm-outcome-${report.id}`}
                className="wsr-select"
                value={confirmOutcome}
                onChange={(e) => setConfirmOutcome(e.target.value)}
              >
                {CONFIRMATION_OUTCOMES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="wsr-field">
              <label htmlFor={`confirm-at-${report.id}`}>Confirmed At</label>
              <input
                id={`confirm-at-${report.id}`}
                type="datetime-local"
                className="wsr-input"
                value={confirmedAt}
                onChange={(e) => setConfirmedAt(e.target.value)}
              />
            </div>
          </div>
          <div className="wsr-field">
            <label htmlFor={`confirm-note-${report.id}`}>Confirmation Note (optional)</label>
            <input
              id={`confirm-note-${report.id}`}
              className="wsr-input"
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
            />
          </div>
          <div className="wsr-actions-row">
            <button type="submit" className="wsr-btn wsr-btn--primary wsr-btn--sm">Save Resident Confirmation</button>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setActiveAction(null)}>Cancel</button>
          </div>
        </form>
      )}

      {activeAction === 'edit' && (
        <form className="wsr-inline-drawer wsr-form" onSubmit={handleEditSubmit} noValidate aria-label="Correct report details">
          <h4 style={{ margin: 0 }}>Correct Report Details</h4>
          {Object.keys(actionErrors).length > 0 && (
            <p className="wsr-field-error" role="alert">{Object.values(actionErrors)[0]}</p>
          )}
          <div className="wsr-form-row">
            <div className="wsr-field">
              <label htmlFor={`edit-ward-${report.id}`}>Ward / Locality</label>
              <input
                id={`edit-ward-${report.id}`}
                className="wsr-input"
                value={editForm.wardOrLocality}
                onChange={(e) => setEditForm((p) => ({ ...p, wardOrLocality: e.target.value }))}
              />
            </div>
            <div className="wsr-field">
              <label htmlFor={`edit-landmark-${report.id}`}>Public Landmark</label>
              <input
                id={`edit-landmark-${report.id}`}
                className="wsr-input"
                value={editForm.publicLandmark}
                onChange={(e) => setEditForm((p) => ({ ...p, publicLandmark: e.target.value }))}
              />
            </div>
          </div>
          <div className="wsr-form-row">
            <div className="wsr-field">
              <label htmlFor={`edit-asset-${report.id}`}>Public Asset Type</label>
              <select
                id={`edit-asset-${report.id}`}
                className="wsr-select"
                value={editForm.assetType}
                onChange={(e) => setEditForm((p) => ({ ...p, assetType: e.target.value }))}
              >
                {STANDPOST_ASSET_TYPES.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div className="wsr-field">
              <label htmlFor={`edit-issue-${report.id}`}>Issue Type</label>
              <select
                id={`edit-issue-${report.id}`}
                className="wsr-select"
                value={editForm.issueType}
                onChange={(e) => setEditForm((p) => ({ ...p, issueType: e.target.value }))}
              >
                {STANDPOST_ISSUE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="wsr-field">
              <label htmlFor={`edit-barrier-${report.id}`}>Accessibility Barrier</label>
              <select
                id={`edit-barrier-${report.id}`}
                className="wsr-select"
                value={editForm.accessibilityBarrier}
                onChange={(e) => setEditForm((p) => ({ ...p, accessibilityBarrier: e.target.value }))}
              >
                {ACCESSIBILITY_BARRIERS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="wsr-field">
            <label htmlFor={`edit-notes-${report.id}`}>Observation Notes</label>
            <textarea
              id={`edit-notes-${report.id}`}
              className="wsr-textarea"
              value={editForm.observationNotes}
              onChange={(e) => setEditForm((p) => ({ ...p, observationNotes: e.target.value }))}
            />
          </div>
          <div className="wsr-actions-row">
            <button type="submit" className="wsr-btn wsr-btn--primary wsr-btn--sm">Save Corrections</button>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setActiveAction(null)}>Cancel</button>
          </div>
        </form>
      )}

      {activeAction === 'delete' && (
        <div className="wsr-inline-drawer" role="region" aria-label="Confirm report deletion">
          <p style={{ margin: '0 0 0.65rem' }}>
            Delete report <strong>{report.trackingCode}</strong> permanently from your list and local browser storage?
          </p>
          <div className="wsr-actions-row">
            <button
              type="button"
              className="wsr-btn wsr-btn--danger wsr-btn--sm"
              onClick={() => onDelete(report.id)}
            >
              Confirm Delete
            </button>
            <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setActiveAction(null)}>
              Keep Report
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function WaterStandpostRepairWorkspace({ initialLoader } = {}) {
  const [phase, setPhase] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [activeTab, setActiveTab] = useState('report');
  const [reports, setReports] = useState([]);
  const [storageConsent, setStorageConsent] = useState(false);
  const [confirmWipeAll, setConfirmWipeAll] = useState(false);

  const [form, setForm] = useState(buildInitialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerNotice, setBannerNotice] = useState({ kind: '', text: '' });

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [authorityQuery, setAuthorityQuery] = useState('');

  const tabRefs = useRef({});
  const noticeRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (typeof initialLoader === 'function') {
          return initialLoader();
        }
        return loadStandpostStorageEnvelope();
      })
      .then((env) => {
        if (cancelled) return;
        setReports(Array.isArray(env?.reports) ? env.reports : []);
        setStorageConsent(Boolean(env?.consent));
        setLoadError('');
        setPhase('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Could not load standpost repair records.');
        setPhase('error');
      });

    return () => {
      cancelled = true;
    };
  }, [initialLoader, reloadNonce]);

  const showNotice = useCallback((kind, text) => {
    setBannerNotice({ kind, text });
    if (noticeRef.current && typeof noticeRef.current.focus === 'function') {
      noticeRef.current.focus();
    }
  }, []);

  const selectedAuthority = useMemo(
    () => resolveAuthorityForReport(form.jurisdictionId, form.customJurisdiction),
    [form.jurisdictionId, form.customJurisdiction]
  );

  const filteredReports = useMemo(() => filterStandpostReports(reports, filters), [reports, filters]);
  const summary = useMemo(() => summarizeStandpostReports(reports), [reports]);

  const filteredAuthorities = useMemo(() => {
    const q = authorityQuery.trim().toLowerCase();
    if (!q) return VERIFIED_WATER_STANDPOST_AUTHORITIES;
    return VERIFIED_WATER_STANDPOST_AUTHORITIES.filter((a) =>
      [a.name, a.city, a.state, a.jurisdiction, a.shortCode].join(' ').toLowerCase().includes(q)
    );
  }, [authorityQuery]);

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIdx];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setFieldErrors({});
    try {
      const created = createStandpostReport(form);
      setReports((prev) => [created, ...prev]);
      if (storageConsent) {
        upsertStandpostReportInStorage(created);
      }
      setForm((prev) => ({
        ...buildInitialForm(),
        jurisdictionId: prev.jurisdictionId,
        customJurisdiction: prev.customJurisdiction,
      }));
      showNotice(
        'success',
        `Report logged (${created.trackingCode}). ${storageConsent ? 'Saved locally on this device.' : 'Kept in session memory only until you enable device storage.'}`
      );
      setActiveTab('track');
    } catch (err) {
      setFieldErrors(err.fieldErrors || { form: err.message });
      showNotice('error', err.message || 'Please fix the highlighted form errors.');
    }
  };

  const updateReportById = (reportId, transformFn, okMessage) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return { ok: false, error: 'Report not found.' };
    try {
      const updated = transformFn(target);
      setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      if (storageConsent) {
        upsertStandpostReportInStorage(updated);
      }
      showNotice('success', okMessage(updated));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
    }
  };

  const handleCorrect = (id, patch) =>
    updateReportById(id, (r) => correctStandpostReport(r, patch), (u) => `Updated details for ${u.trackingCode}.`);

  const handleAcknowledge = (id, payload) =>
    updateReportById(id, (r) => recordAuthorityAcknowledgement(r, payload), (u) => `Acknowledgement saved for ${u.trackingCode}.`);

  const handleRepairVisit = (id, payload) =>
    updateReportById(id, (r) => recordRepairVisit(r, payload), (u) => `Repair visit logged for ${u.trackingCode}.`);

  const handleResidentConfirm = (id, payload) =>
    updateReportById(
      id,
      (r) => recordResidentConfirmation(r, payload),
      (u) =>
        u.stage === 'resident_confirmed'
          ? `Resident confirmed ${u.trackingCode} is working and accessible.`
          : `${u.trackingCode} reopened for follow-up.`
    );

  const handleDeleteReport = (id) => {
    const target = reports.find((r) => r.id === id);
    setReports((prev) => prev.filter((r) => r.id !== id));
    if (storageConsent) {
      deleteStandpostReportFromStorage(id);
    }
    showNotice('info', `Deleted report ${target?.trackingCode || ''}.`);
  };

  const handleEnableStorage = () => {
    const res = grantStandpostStorageConsent(reports);
    if (res.saved) {
      setStorageConsent(true);
      showNotice('success', 'Device storage enabled. Your public standpost reports are now saved locally.');
    } else {
      showNotice('error', 'Could not enable browser storage.');
    }
  };

  const handleWithdrawAndWipe = () => {
    withdrawStandpostStorageConsent();
    clearAllStandpostReports();
    setStorageConsent(false);
    setReports([]);
    setConfirmWipeAll(false);
    showNotice('info', 'Storage consent withdrawn and all locally stored reports deleted.');
  };

  const handleExport = () => {
    const json = exportStandpostReportsJson(reports);
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([json], { type: 'application/json' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `water-standpost-reports-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    }
    showNotice('success', `Prepared JSON export for ${reports.length} report(s).`);
  };

  const handleCopySummary = async (text) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        showNotice('success', 'Copied privacy-safe summary to clipboard.');
      } else {
        showNotice('info', 'Summary preview opened below the report card.');
      }
    } catch {
      showNotice('info', 'Summary preview opened below the report card.');
    }
  };

  return (
    <main className="section wsr-workspace" aria-label="Public Drinking-Water Standpost Repair and Service Status">
      <div className="container wsr-container">
        <StandardPageHeader
          eyebrow="Public Drinking-Water Infrastructure"
          eyebrowIcon={<Droplets size={16} aria-hidden="true" />}
          title="Public Drinking-Water Standpost Repair & Service Status"
          subtitle="No-login reporting for broken public taps, leaking standposts, and inaccessible community water points — linked to verified water-authority channels with milestone tracking."
          badgeText="No Login • Privacy Minimised"
          badgeType="accent"
        />

        {/* Privacy & Anti-Hallucination Safeguard */}
        <div className="wsr-banner wsr-banner--privacy" role="note" aria-label="Privacy and data minimisation policy">
          <ShieldCheck size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
          <div>
            <strong>No Login &amp; Zero Household Consumption Data:</strong> Report public taps, standposts, and community water points without creating an account. Never enter household consumption data (meter readings, K-No/RR/CAN numbers, litres used), personal phone numbers, Aadhaar, or house/flat numbers. Unknown jurisdictions and unverified repair deadlines or fees are explicitly labelled.
          </div>
        </div>

        {/* Consent & Local Data Controls */}
        <div className="wsr-banner wsr-banner--consent" role="region" aria-label="Device storage consent and data controls">
          <div>
            <strong>Device Storage:</strong>{' '}
            {storageConsent
              ? 'Enabled by your consent (saved locally in this browser; editable and deletable anytime).'
              : 'Session-only mode (nothing is written to browser storage unless you allow it).'}
          </div>
          <div className="wsr-banner__actions">
            {!storageConsent ? (
              <button type="button" className="wsr-btn wsr-btn--sm wsr-btn--primary" onClick={handleEnableStorage}>
                Save Reports on This Device
              </button>
            ) : (
              <>
                <button type="button" className="wsr-btn wsr-btn--sm" onClick={handleExport} disabled={reports.length === 0}>
                  <Download size={15} aria-hidden="true" /> Export JSON
                </button>
                {!confirmWipeAll ? (
                  <button type="button" className="wsr-btn wsr-btn--sm wsr-btn--danger" onClick={() => setConfirmWipeAll(true)}>
                    <Trash2 size={15} aria-hidden="true" /> Delete All &amp; Withdraw Consent
                  </button>
                ) : (
                  <>
                    <button type="button" className="wsr-btn wsr-btn--sm wsr-btn--danger" onClick={handleWithdrawAndWipe}>
                      Confirm Wipe All Data
                    </button>
                    <button type="button" className="wsr-btn wsr-btn--sm" onClick={() => setConfirmWipeAll(false)}>
                      Cancel
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <section className="wsr-summary-strip" aria-label="Standpost report summary">
          <div className="wsr-stat-card">
            <span className="wsr-stat-card__label">Total Logged Reports</span>
            <span className="wsr-stat-card__value">{summary.total}</span>
          </div>
          <div className="wsr-stat-card">
            <span className="wsr-stat-card__label">Open / In Follow-up</span>
            <span className="wsr-stat-card__value">{summary.openCount}</span>
          </div>
          <div className="wsr-stat-card">
            <span className="wsr-stat-card__label">Resident Confirmed</span>
            <span className="wsr-stat-card__value">{summary.confirmedCount}</span>
          </div>
          <div className="wsr-stat-card">
            <span className="wsr-stat-card__label">Verified Authorities</span>
            <span className="wsr-stat-card__value">{VERIFIED_WATER_STANDPOST_AUTHORITIES.length}</span>
          </div>
        </section>

        {/* Live Status / Alert Banner */}
        {bannerNotice.text && (
          <div
            ref={noticeRef}
            tabIndex={-1}
            role={bannerNotice.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`wsr-notice wsr-notice--${bannerNotice.kind || 'info'}`}
          >
            {bannerNotice.kind === 'error' ? (
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
            )}
            <span>{bannerNotice.text}</span>
          </div>
        )}

        {/* Loading & Error States */}
        {phase === 'loading' && (
          <div className="wsr-state-box" role="status" aria-live="polite">
            <p style={{ margin: 0 }}>Loading public water standpost repair tracker...</p>
          </div>
        )}

        {phase === 'error' && (
          <div className="wsr-state-box" role="alert">
            <AlertTriangle size={28} aria-hidden="true" />
            <p style={{ margin: 0 }}>{loadError}</p>
            <button
              type="button"
              className="wsr-btn wsr-btn--primary"
              onClick={() => {
                setPhase('loading');
                setReloadNonce((n) => n + 1);
              }}
            >
              <RefreshCw size={16} aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        {phase === 'ready' && (
          <>
            {/* Accessible Tabs */}
            <div className="wsr-tablist" role="tablist" aria-label="Standpost repair sections">
              {TABS.map((tab, idx) => (
                <button
                  key={tab.id}
                  id={`wsr-tab-${tab.id}`}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`wsr-panel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  className="wsr-tab"
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {tab.label}
                  {tab.id === 'track' ? ` (${reports.length})` : ''}
                </button>
              ))}
            </div>

            {/* Tab 1: Report Form */}
            {activeTab === 'report' && (
              <section
                id="wsr-panel-report"
                role="tabpanel"
                aria-labelledby="wsr-tab-report"
                className="wsr-grid-2"
              >
                <div className="wsr-panel">
                  <h2 style={{ marginTop: 0 }}>Log a Public Standpost Repair Request</h2>
                  <p className="wsr-hint" style={{ marginBottom: '1rem' }}>
                    Describe only the public water asset and visible problem. Do not enter household consumption, meter numbers, or personal details.
                  </p>

                  <form className="wsr-form" onSubmit={handleSubmitReport} noValidate>
                    {fieldErrors.form && (
                      <p className="wsr-field-error" role="alert">
                        {fieldErrors.form}
                      </p>
                    )}

                    <div className="wsr-field">
                      <label htmlFor="wsr-jurisdiction">Municipal Water Authority / Jurisdiction</label>
                      <select
                        id="wsr-jurisdiction"
                        className="wsr-select"
                        value={form.jurisdictionId}
                        onChange={(e) => setForm((p) => ({ ...p, jurisdictionId: e.target.value }))}
                        aria-invalid={fieldErrors.jurisdictionId ? 'true' : undefined}
                        aria-describedby={fieldErrors.jurisdictionId ? 'wsr-err-jurisdiction' : undefined}
                      >
                        {VERIFIED_WATER_STANDPOST_AUTHORITIES.map((auth) => (
                          <option key={auth.id} value={auth.id}>
                            {auth.city} — {auth.name}
                          </option>
                        ))}
                        <option value={UNVERIFIED_AUTHORITY_ID}>
                          Other / Unverified Municipality (Unknown authority record)
                        </option>
                      </select>
                      {fieldErrors.jurisdictionId && (
                        <p id="wsr-err-jurisdiction" className="wsr-field-error" role="alert">
                          {fieldErrors.jurisdictionId}
                        </p>
                      )}
                    </div>

                    {form.jurisdictionId === UNVERIFIED_AUTHORITY_ID && (
                      <div className="wsr-field">
                        <label htmlFor="wsr-custom-jurisdiction">City, Town, or Gram Panchayat Name (Unverified)</label>
                        <input
                          id="wsr-custom-jurisdiction"
                          className="wsr-input"
                          value={form.customJurisdiction}
                          onChange={(e) => setForm((p) => ({ ...p, customJurisdiction: e.target.value }))}
                          placeholder="e.g. Pune Municipal Area"
                          aria-invalid={fieldErrors.customJurisdiction ? 'true' : undefined}
                          aria-describedby={fieldErrors.customJurisdiction ? 'wsr-err-custom' : undefined}
                        />
                        {fieldErrors.customJurisdiction && (
                          <p id="wsr-err-custom" className="wsr-field-error" role="alert">
                            {fieldErrors.customJurisdiction}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="wsr-form-row">
                      <div className="wsr-field">
                        <label htmlFor="wsr-ward">Ward Number / Public Locality</label>
                        <input
                          id="wsr-ward"
                          className="wsr-input"
                          value={form.wardOrLocality}
                          onChange={(e) => setForm((p) => ({ ...p, wardOrLocality: e.target.value }))}
                          placeholder="e.g. Ward 78, Karol Bagh"
                          aria-invalid={fieldErrors.wardOrLocality ? 'true' : undefined}
                          aria-describedby={fieldErrors.wardOrLocality ? 'wsr-err-ward' : undefined}
                        />
                        {fieldErrors.wardOrLocality && (
                          <p id="wsr-err-ward" className="wsr-field-error" role="alert">
                            {fieldErrors.wardOrLocality}
                          </p>
                        )}
                      </div>

                      <div className="wsr-field">
                        <label htmlFor="wsr-asset-code">Public Asset / Standpost ID (optional)</label>
                        <input
                          id="wsr-asset-code"
                          className="wsr-input"
                          value={form.assetCode}
                          onChange={(e) => setForm((p) => ({ ...p, assetCode: e.target.value }))}
                          placeholder="e.g. SP-42 (if painted on post)"
                          aria-invalid={fieldErrors.assetCode ? 'true' : undefined}
                          aria-describedby={fieldErrors.assetCode ? 'wsr-err-assetcode' : undefined}
                        />
                        {fieldErrors.assetCode && (
                          <p id="wsr-err-assetcode" className="wsr-field-error" role="alert">
                            {fieldErrors.assetCode}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="wsr-field">
                      <label htmlFor="wsr-landmark">Public Asset Location / Nearest Landmark</label>
                      <input
                        id="wsr-landmark"
                        className="wsr-input"
                        value={form.publicLandmark}
                        onChange={(e) => setForm((p) => ({ ...p, publicLandmark: e.target.value }))}
                        placeholder="e.g. Outside Govt Primary School gate, Main Market Road"
                        aria-invalid={fieldErrors.publicLandmark ? 'true' : undefined}
                        aria-describedby={fieldErrors.publicLandmark ? 'wsr-err-landmark' : 'wsr-hint-landmark'}
                      />
                      <p id="wsr-hint-landmark" className="wsr-hint">
                        Use public roads, parks, transit stops, or schools — never enter residential house or flat numbers.
                      </p>
                      {fieldErrors.publicLandmark && (
                        <p id="wsr-err-landmark" className="wsr-field-error" role="alert">
                          {fieldErrors.publicLandmark}
                        </p>
                      )}
                    </div>

                    <div className="wsr-form-row">
                      <div className="wsr-field">
                        <label htmlFor="wsr-asset-type">Public Water Point Type</label>
                        <select
                          id="wsr-asset-type"
                          className="wsr-select"
                          value={form.assetType}
                          onChange={(e) => setForm((p) => ({ ...p, assetType: e.target.value }))}
                        >
                          {STANDPOST_ASSET_TYPES.map((a) => (
                            <option key={a.id} value={a.id}>{a.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="wsr-field">
                        <label htmlFor="wsr-issue-type">Issue Type</label>
                        <select
                          id="wsr-issue-type"
                          className="wsr-select"
                          value={form.issueType}
                          onChange={(e) => setForm((p) => ({ ...p, issueType: e.target.value }))}
                        >
                          {STANDPOST_ISSUE_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>{t.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="wsr-form-row">
                      <div className="wsr-field">
                        <label htmlFor="wsr-barrier">
                          Accessibility Barrier {form.issueType === 'inaccessible_point' ? '(required)' : '(optional)'}
                        </label>
                        <select
                          id="wsr-barrier"
                          className="wsr-select"
                          value={form.accessibilityBarrier}
                          onChange={(e) => setForm((p) => ({ ...p, accessibilityBarrier: e.target.value }))}
                          aria-invalid={fieldErrors.accessibilityBarrier ? 'true' : undefined}
                          aria-describedby={fieldErrors.accessibilityBarrier ? 'wsr-err-barrier' : undefined}
                        >
                          {ACCESSIBILITY_BARRIERS.map((b) => (
                            <option key={b.id} value={b.id}>{b.label}</option>
                          ))}
                        </select>
                        {fieldErrors.accessibilityBarrier && (
                          <p id="wsr-err-barrier" className="wsr-field-error" role="alert">
                            {fieldErrors.accessibilityBarrier}
                          </p>
                        )}
                      </div>

                      <div className="wsr-field">
                        <label htmlFor="wsr-observed-at">Date &amp; Time Observed</label>
                        <input
                          id="wsr-observed-at"
                          type="datetime-local"
                          className="wsr-input"
                          value={form.observedAt}
                          onChange={(e) => setForm((p) => ({ ...p, observedAt: e.target.value }))}
                          aria-invalid={fieldErrors.observedAt ? 'true' : undefined}
                          aria-describedby={fieldErrors.observedAt ? 'wsr-err-observed' : undefined}
                        />
                        {fieldErrors.observedAt && (
                          <p id="wsr-err-observed" className="wsr-field-error" role="alert">
                            {fieldErrors.observedAt}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="wsr-field">
                      <label htmlFor="wsr-notes">Public Condition Notes (optional, max 300 chars)</label>
                      <textarea
                        id="wsr-notes"
                        className="wsr-textarea"
                        maxLength={300}
                        value={form.observationNotes}
                        onChange={(e) => setForm((p) => ({ ...p, observationNotes: e.target.value }))}
                        placeholder="e.g. Tap spindle snapped off; continuous flow pooling near pedestrian walkway."
                        aria-invalid={fieldErrors.observationNotes ? 'true' : undefined}
                        aria-describedby={fieldErrors.observationNotes ? 'wsr-err-notes' : undefined}
                      />
                      {fieldErrors.observationNotes && (
                        <p id="wsr-err-notes" className="wsr-field-error" role="alert">
                          {fieldErrors.observationNotes}
                        </p>
                      )}
                    </div>

                    <div>
                      <button type="submit" className="wsr-btn wsr-btn--primary">
                        Log Standpost Repair Report
                      </button>
                    </div>
                  </form>
                </div>

                <AuthorityProvenancePanel authority={selectedAuthority} />
              </section>
            )}

            {/* Tab 2: Track & Manage Reports */}
            {activeTab === 'track' && (
              <section
                id="wsr-panel-track"
                role="tabpanel"
                aria-labelledby="wsr-tab-track"
                style={{ display: 'grid', gap: '1rem' }}
              >
                <div className="wsr-panel wsr-filters" role="search" aria-label="Filter standpost reports">
                  <div className="wsr-field">
                    <label htmlFor="wsr-filter-query">Search tracking code, ward, or landmark</label>
                    <input
                      id="wsr-filter-query"
                      type="search"
                      className="wsr-input"
                      value={filters.query}
                      onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
                      placeholder="e.g. WSP-2026 or Market"
                    />
                  </div>
                  <div className="wsr-field">
                    <label htmlFor="wsr-filter-issue">Issue Type</label>
                    <select
                      id="wsr-filter-issue"
                      className="wsr-select"
                      value={filters.issueType}
                      onChange={(e) => setFilters((p) => ({ ...p, issueType: e.target.value }))}
                    >
                      <option value="all">All issue types</option>
                      {STANDPOST_ISSUE_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="wsr-field">
                    <label htmlFor="wsr-filter-stage">Repair Stage</label>
                    <select
                      id="wsr-filter-stage"
                      className="wsr-select"
                      value={filters.stage}
                      onChange={(e) => setFilters((p) => ({ ...p, stage: e.target.value }))}
                    >
                      <option value="all">All stages</option>
                      {REPAIR_MILESTONE_STAGES.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="wsr-field">
                    <label htmlFor="wsr-filter-jurisdiction">Jurisdiction</label>
                    <select
                      id="wsr-filter-jurisdiction"
                      className="wsr-select"
                      value={filters.jurisdictionId}
                      onChange={(e) => setFilters((p) => ({ ...p, jurisdictionId: e.target.value }))}
                    >
                      <option value="all">All jurisdictions</option>
                      {VERIFIED_WATER_STANDPOST_AUTHORITIES.map((a) => (
                        <option key={a.id} value={a.id}>{a.city} ({a.shortCode})</option>
                      ))}
                      <option value={UNVERIFIED_AUTHORITY_ID}>Unverified / Other</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    className="wsr-btn"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                    Reset Filters
                  </button>
                </div>

                {reports.length === 0 ? (
                  <div className="wsr-state-box">
                    <Droplets size={28} aria-hidden="true" />
                    <h2 style={{ margin: 0, fontSize: '1.1rem' }}>No standpost repair reports logged yet</h2>
                    <p className="wsr-hint" style={{ maxWidth: '480px' }}>
                      Log a broken public tap, leaking standpost, or inaccessible water point without signing in, then track acknowledgement, repair visit, and resident confirmation here.
                    </p>
                    <button
                      type="button"
                      className="wsr-btn wsr-btn--primary"
                      onClick={() => setActiveTab('report')}
                    >
                      Report a Standpost Issue
                    </button>
                  </div>
                ) : filteredReports.length === 0 ? (
                  <div className="wsr-state-box">
                    <p style={{ margin: 0 }}>No reports match your current filters.</p>
                    <button type="button" className="wsr-btn" onClick={() => setFilters(DEFAULT_FILTERS)}>
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <ul className="wsr-report-list" aria-label={`${filteredReports.length} standpost repair reports`}>
                    {filteredReports.map((report) => (
                      <ReportCard
                        key={report.id}
                        report={report}
                        onCorrect={handleCorrect}
                        onAcknowledge={handleAcknowledge}
                        onRepairVisit={handleRepairVisit}
                        onResidentConfirm={handleResidentConfirm}
                        onDelete={handleDeleteReport}
                        onCopySummary={handleCopySummary}
                      />
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Tab 3: Verified Water Authority Channels */}
            {activeTab === 'authorities' && (
              <section
                id="wsr-panel-authorities"
                role="tabpanel"
                aria-labelledby="wsr-tab-authorities"
                style={{ display: 'grid', gap: '1rem' }}
              >
                <div className="wsr-panel">
                  <div className="wsr-field" style={{ maxWidth: '440px' }}>
                    <label htmlFor="wsr-auth-search">Filter verified water authorities by city or board</label>
                    <input
                      id="wsr-auth-search"
                      type="search"
                      className="wsr-input"
                      value={authorityQuery}
                      onChange={(e) => setAuthorityQuery(e.target.value)}
                      placeholder="e.g. Delhi, Bengaluru, Chennai, Mumbai, Hyderabad"
                    />
                  </div>
                </div>

                {filteredAuthorities.length === 0 ? (
                  <div className="wsr-state-box">
                    <p style={{ margin: 0 }}>
                      No verified municipal water authority matched &ldquo;{authorityQuery}&rdquo;. You can still log a report under &ldquo;Other / Unverified Municipality&rdquo;.
                    </p>
                    <button type="button" className="wsr-btn" onClick={() => setAuthorityQuery('')}>
                      Show All Verified Authorities
                    </button>
                  </div>
                ) : (
                  <div className="wsr-auth-grid">
                    {filteredAuthorities.map((auth) => (
                      <AuthorityProvenancePanel key={auth.id} authority={auth} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
