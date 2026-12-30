/**
 * @file NavigatorPanels.jsx
 * @description Accessible, modular UI panels for the Electricity Connection
 * Guide for Tenants and Informal Settlement Residents (#7284).
 */

import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  GLOSSARY_TERMS,
  GRIEVANCE_STAGES,
  LEGAL_VS_PRACTICE_ITEMS,
  SAFETY_REQUIREMENTS,
  STATE_PROFILES,
  TENANCY_SITUATION_META,
} from './catalog.js';
import {
  buildCorrectionIssueDraft,
  buildFollowUpExportCsv,
  buildFollowUpExportJson,
  buildPrivacySafePrepDraft,
  compareJurisdictions,
  evaluateSourceFreshness,
  getSourceById,
  listAssessedSources,
} from './engine.js';
import {
  detectSensitivePatterns,
  redactResidentNote,
  safeHttpsUrl,
  sanitizeFollowUpForStorage,
} from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  FOLLOW_UP_STAGES,
  MAX_LOCAL_RECORDS,
  RULE_LAYER_LABELS,
  validateFollowUpEntry,
} from './schema.js';

const STATUS_BADGE_MAP = {
  verified: { symbol: '✓', label: 'Verified', className: 'ecn-badge--verified' },
  partially_verified: { symbol: '◐', label: 'Partially verified', className: 'ecn-badge--partial' },
  stale: { symbol: '⚠', label: 'Stale — re-check', className: 'ecn-badge--stale' },
  expired: { symbol: '✕', label: 'Expired', className: 'ecn-badge--danger' },
  superseded: { symbol: '✕', label: 'Superseded', className: 'ecn-badge--danger' },
  missing: { symbol: '?', label: 'Missing / not in catalog', className: 'ecn-badge--missing' },
  conflicting: { symbol: '⇄', label: 'Conflicting', className: 'ecn-badge--stale' },
  unavailable: { symbol: '⊘', label: 'Unavailable', className: 'ecn-badge--missing' },
  unverified: { symbol: '?', label: 'Unverified', className: 'ecn-badge--missing' },
};

const DOC_BADGE_MAP = {
  verified_statute_or_code: {
    symbol: '✓',
    label: 'Verified in Statute / Supply Code',
    className: 'ecn-badge--verified',
  },
  verified_utility_practice: {
    symbol: '◐',
    label: 'Verified Utility Practice (confirm format)',
    className: 'ecn-badge--partial',
  },
  jurisdiction_check_required: {
    symbol: '?',
    label: 'Unverified — confirm with DISCOM',
    className: 'ecn-badge--missing',
  },
  not_sufficient_alone: {
    symbol: '✕',
    label: 'Usually NOT sufficient alone',
    className: 'ecn-badge--danger',
  },
};

const STAGE_LABELS = {
  preparing_documents: 'Preparing documents',
  submitted_externally: 'Submitted on official portal / office',
  site_inspection_pending: 'Site inspection pending',
  deficiency_raised: 'Written objection / deficiency raised',
  complaint_to_discom: 'Complaint filed with DISCOM',
  filed_cgrf: 'Escalated to CGRF (Sec. 42(5))',
  escalated_ombudsman: 'Escalated to Ombudsman (Sec. 42(6))',
  resolved_or_closed: 'Resolved / closed',
};

const CORRECTION_LABELS = {
  broken_official_link: 'Broken or moved official link',
  outdated_supply_code: 'Outdated Supply Code / regulation',
  wrong_jurisdiction_rule: 'Incorrect jurisdiction rule',
  missing_state_profile: 'Missing State / UT profile',
  conflicting_fee_or_timeline: 'Conflicting fee or timeline notice',
  accessibility_or_clarity_issue: 'Accessibility or plain-language issue',
};

export function StatusBadge({ status }) {
  const meta = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.unverified;
  return (
    <span className={`ecn-badge ${meta.className}`}>
      <span aria-hidden="true">{meta.symbol}</span> {meta.label}
    </span>
  );
}

export function SourceLinkChip({ sourceId, referenceDate, compact = false }) {
  const source = getSourceById(sourceId);
  if (!source) {
    return (
      <span className="ecn-source-missing">
        <span aria-hidden="true">?</span> Source reference unavailable — verify locally
      </span>
    );
  }
  const freshness = evaluateSourceFreshness(source, referenceDate);
  const url = safeHttpsUrl(freshness.safeUrl || source.sourceUrl);

  if (compact) {
    return (
      <div className="ecn-inline-source">
        <StatusBadge status={freshness.effectiveStatus} />
        <span className="ecn-muted">
          {source.jurisdiction} · Checked: {source.lastVerifiedDate || 'Not recorded'} ·{' '}
        </span>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            {source.title}
          </a>
        ) : (
          <span className="ecn-muted">{source.title} (official link unavailable)</span>
        )}
      </div>
    );
  }

  return (
    <article className="ecn-source-card">
      <div className="ecn-source-card__top">
        <span className="ecn-layer-pill">{RULE_LAYER_LABELS[source.ruleLayer] || source.ruleLayer}</span>
        <StatusBadge status={freshness.effectiveStatus} />
      </div>
      <h4 className="ecn-source-card__title">{source.title}</h4>
      <p className="ecn-source-card__meta">
        <strong>Authority:</strong> {source.authority} · <strong>Jurisdiction:</strong>{' '}
        {source.jurisdiction} · <strong>Clause:</strong> {source.clauseRef || 'See portal'}
      </p>
      <p className="ecn-source-card__meta">
        <strong>Published:</strong> {source.publishedDate || 'Not stated'} ·{' '}
        <strong>Last verified:</strong> {source.lastVerifiedDate || 'Not recorded'}
      </p>
      <p className="ecn-source-card__summary">{source.summary}</p>
      <p className="ecn-source-card__status-note">{freshness.statusNote}</p>
      {source.notes && <p className="ecn-muted">{source.notes}</p>}
      <p className="ecn-source-card__link-row">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="ecn-ext-link">
            Open official source ↗
          </a>
        ) : (
          <span className="ecn-badge ecn-badge--missing">
            <span aria-hidden="true">⊘</span> Official live URL unavailable / not connected
          </span>
        )}
      </p>
    </article>
  );
}

export function LegalVsPracticePanel({ guidance, referenceDate }) {
  return (
    <div className="ecn-stack">
      <section className="ecn-card">
        <h2 className="ecn-card__title">Legal Requirements vs. Utility-Specific Practices</h2>
        <p className="ecn-muted">
          Citizens often face confusion when a counter clerk treats a local utility preference as
          strict law. Keep both layers distinct and ask for any refusal in writing citing the
          exact Supply Code clause.
        </p>
        <div className="ecn-table-wrap">
          <table className="ecn-table">
            <thead>
              <tr>
                <th scope="col">Topic</th>
                <th scope="col">Legal / Regulatory Rule</th>
                <th scope="col">Common Utility Practice</th>
                <th scope="col">Official Source</th>
              </tr>
            </thead>
            <tbody>
              {LEGAL_VS_PRACTICE_ITEMS.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.topic}</th>
                  <td>{item.legalRequirement}</td>
                  <td>{item.utilityPractice}</td>
                  <td>
                    <SourceLinkChip sourceId={item.sourceId} referenceDate={referenceDate} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ecn-card">
        <h2 className="ecn-card__title">
          Occupancy Proof Alternatives — {guidance.stateProfile.name}
        </h2>
        <p className="ecn-muted">
          Situation: <strong>{guidance.situationMeta.label}</strong>. Only document alternatives
          verified for this jurisdiction appear under &ldquo;Verified&rdquo;. We never imply
          unverified letters will be accepted, and an electricity bill does NOT establish property
          ownership.
        </p>

        <div className="ecn-alert ecn-alert--warning" role="note">
          <strong>Anti-forgery safeguard:</strong> Never alter, fabricate, or forge a landlord NOC,
          rent receipt, or ID proof. The Supreme Court in <em>Dilip v. Satish (2022)</em> confirmed
          a right to seek supply without NOC does not shield anyone from criminal prosecution for
          forgery.
        </div>

        <h3 className="ecn-subheading">Verified options for this State &amp; situation</h3>
        {guidance.verifiedDocuments.length === 0 ? (
          <EmptyState
            compact
            title="No State-verified document alternative recorded for this selection"
            message={`We do not have a verified clause-level alternative for ${guidance.stateProfile.name} under "${guidance.situationMeta.shortLabel}". Confirm directly with ${guidance.stateProfile.regulator} or your DISCOM rather than guessing.`}
          />
        ) : (
          <ul className="ecn-doc-list">
            {guidance.verifiedDocuments.map((doc) => {
              const badge = DOC_BADGE_MAP[doc.verificationStatus];
              return (
                <li key={doc.id} className="ecn-doc-item">
                  <div className="ecn-doc-item__head">
                    <strong>{doc.name}</strong>
                    <span className={`ecn-badge ${badge.className}`}>
                      <span aria-hidden="true">{badge.symbol}</span> {badge.label}
                    </span>
                  </div>
                  <p>{doc.caveat}</p>
                  <SourceLinkChip sourceId={doc.sourceId} referenceDate={referenceDate} compact />
                </li>
              );
            })}
          </ul>
        )}

        {guidance.checkWithUtilityDocuments.length > 0 && (
          <>
            <h3 className="ecn-subheading">Unverified — confirm in writing with DISCOM</h3>
            <ul className="ecn-doc-list">
              {guidance.checkWithUtilityDocuments.map((doc) => {
                const badge = DOC_BADGE_MAP[doc.verificationStatus];
                return (
                  <li key={doc.id} className="ecn-doc-item ecn-doc-item--muted">
                    <div className="ecn-doc-item__head">
                      <strong>{doc.name}</strong>
                      <span className={`ecn-badge ${badge.className}`}>
                        <span aria-hidden="true">{badge.symbol}</span> {badge.label}
                      </span>
                    </div>
                    <p>{doc.caveat}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {guidance.notSufficientAloneDocuments.length > 0 && (
          <>
            <h3 className="ecn-subheading">Typically NOT sufficient alone</h3>
            <ul className="ecn-doc-list">
              {guidance.notSufficientAloneDocuments.map((doc) => {
                const badge = DOC_BADGE_MAP[doc.verificationStatus];
                return (
                  <li key={doc.id} className="ecn-doc-item ecn-doc-item--warn">
                    <div className="ecn-doc-item__head">
                      <strong>{doc.name}</strong>
                      <span className={`ecn-badge ${badge.className}`}>
                        <span aria-hidden="true">{badge.symbol}</span> {badge.label}
                      </span>
                    </div>
                    <p>{doc.caveat}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

export function JurisdictionComparePanel({ tenancySituation, referenceDate }) {
  const [selectedIds, setSelectedIds] = useState(['delhi', 'tamil_nadu', 'west_bengal']);

  const toggleState = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const rows = useMemo(
    () => compareJurisdictions(selectedIds, tenancySituation, referenceDate),
    [selectedIds, tenancySituation, referenceDate]
  );

  return (
    <section className="ecn-card">
      <h2 className="ecn-card__title">Compare Up to 3 Jurisdictions Side-by-Side</h2>
      <p className="ecn-muted">
        Electricity rules vary sharply by State Electricity Regulatory Commission (SERC). Select
        up to 3 jurisdictions below to compare rules for{' '}
        <strong>{TENANCY_SITUATION_META[tenancySituation]?.label}</strong>.
      </p>

      <fieldset className="ecn-fieldset">
        <legend className="ecn-legend">Choose up to 3 States / UTs</legend>
        <div className="ecn-chip-grid">
          {STATE_PROFILES.map((profile) => {
            const active = selectedIds.includes(profile.id);
            return (
              <button
                key={profile.id}
                type="button"
                className={`ecn-chip-btn ${active ? 'ecn-chip-btn--active' : ''}`}
                aria-pressed={active}
                onClick={() => toggleState(profile.id)}
              >
                {active ? '✓ ' : ''}
                {profile.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="ecn-compare-grid">
        {rows.map((col) => (
          <article key={col.stateId} className="ecn-compare-card">
            <div className="ecn-compare-card__head">
              <h3>{col.name}</h3>
              <StatusBadge status={col.verificationStatus} />
            </div>
            <p className="ecn-muted">{col.regulator}</p>
            <dl className="ecn-dl">
              <div>
                <dt>NOC-absent route</dt>
                <dd>{col.nocAbsentRoute}</dd>
              </div>
              <div>
                <dt>Informal settlement proof</dt>
                <dd>{col.informalSettlementNote}</dd>
              </div>
              <div>
                <dt>Special deposit rule</dt>
                <dd>
                  {col.specialDepositMultiplier || 'No verified multiplier — confirm normal DISCOM schedule'}
                </dd>
              </div>
              <div>
                <dt>Verified doc options here</dt>
                <dd>
                  {col.verifiedDocCount === 0
                    ? 'None verified in catalog — verify locally'
                    : col.verifiedDocNames.join('; ')}
                </dd>
              </div>
              <div>
                <dt>Wayleave / right-of-way</dt>
                <dd>{col.requiresWayleaveCheck ? 'Explicitly flagged (Annexure-B1)' : 'Check if cables cross third-party land'}</dd>
              </div>
              <div>
                <dt>Open data gaps</dt>
                <dd>
                  {col.unverifiedGapCount} gap(s)
                  {col.hasStaleSource ? ' · includes stale (>180d) source' : ''}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

export function SafetyChecklistPanel({ checkedSafetyIds, onToggleSafety, referenceDate }) {
  const checkedCount = checkedSafetyIds.length;
  const totalCount = SAFETY_REQUIREMENTS.length;

  return (
    <section className="ecn-card">
      <div className="ecn-card__head-row">
        <div>
          <h2 className="ecn-card__title">Electrical Safety Readiness Checklist</h2>
          <p className="ecn-muted">
            Based on the CEA (Measures relating to Safety and Electric Supply) Regulations, 2023
            and Electricity Act Section 135. Self-check only — not an official electrical
            inspection certificate.
          </p>
        </div>
        <span className="ecn-progress-pill" aria-live="polite">
          {checkedCount}/{totalCount} checked
        </span>
      </div>

      <div className="ecn-alert ecn-alert--danger" role="note">
        <strong>Life safety first:</strong> Never touch live wires, meter seals, or overhead
        cables. In fire, shock, or flood-water emergencies call <strong>112</strong>; for downed
        lines or transformer faults call <strong>1912</strong>.
      </div>

      <ul className="ecn-safety-list">
        {SAFETY_REQUIREMENTS.map((item) => {
          const checked = checkedSafetyIds.includes(item.id);
          return (
            <li key={item.id} className={`ecn-safety-item ecn-safety-item--${item.severity}`}>
              <label className="ecn-check-label">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleSafety(item.id)}
                />
                <span>
                  <span className="ecn-safety-item__title">
                    {item.title}{' '}
                    <span className="ecn-layer-pill">{item.severity.toUpperCase()}</span>
                  </span>
                  <span className="ecn-safety-item__detail">{item.detail}</span>
                </span>
              </label>
              <SourceLinkChip sourceId={item.sourceId} referenceDate={referenceDate} compact />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function GrievanceAndLogPanel({
  stateId,
  tenancySituation,
  priorityEmergency,
  followUpEntries,
  onAddEntry,
  onDeleteEntry,
  onClearEntries,
  referenceDate,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [entryStage, setEntryStage] = useState('preparing_documents');
  const [submittedDate, setSubmittedDate] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [noSensitiveConfirmed, setNoSensitiveConfirmed] = useState(false);
  const [errors, setErrors] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [redactionAlert, setRedactionAlert] = useState([]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback('');
    const candidate = {
      shortLabel,
      stateId,
      tenancySituation,
      stage: entryStage,
      submittedDate: submittedDate.trim(),
      nextFollowUpDate: nextFollowUpDate.trim(),
      notes,
      noSensitiveDataConfirmed: noSensitiveConfirmed,
    };
    const validation = validateFollowUpEntry(candidate);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    if (followUpEntries.length >= MAX_LOCAL_RECORDS) {
      setErrors([`Local log limit (${MAX_LOCAL_RECORDS} entries) reached. Remove an old entry first.`]);
      return;
    }
    const detected = [
      ...detectSensitivePatterns(shortLabel),
      ...detectSensitivePatterns(notes),
    ];
    setRedactionAlert(Array.from(new Set(detected)));
    setErrors([]);

    const saved = sanitizeFollowUpForStorage({
      ...candidate,
      id: `ecn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    onAddEntry(saved);
    setShortLabel('');
    setSubmittedDate('');
    setNextFollowUpDate('');
    setNotes('');
    setNoSensitiveConfirmed(false);
    setFeedback('Saved locally in your browser only. Nothing was sent to any server or DISCOM.');
  };

  const downloadFile = (content, filename, mimeType) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setFeedback(`Prepared local download: ${filename}`);
    } catch {
      setFeedback('Could not start file download in this browser environment.');
    }
  };

  return (
    <div className="ecn-stack">
      <section className="ecn-card">
        <h2 className="ecn-card__title">Grievance &amp; Escalation Routes</h2>
        <p className="ecn-muted">
          Always request a written refusal or objection citing the Supply Code clause. Keep copies
          securely offline.
        </p>

        <ol className="ecn-ladder">
          {GRIEVANCE_STAGES.map((stage) => (
            <li
              key={stage.id}
              className={`ecn-ladder__item ${stage.level === 0 && priorityEmergency ? 'ecn-ladder__item--urgent' : ''}`}
            >
              <div className="ecn-ladder__head">
                <span className="ecn-layer-pill">Level {stage.level}</span>
                <h3>{stage.title}</h3>
              </div>
              <p>
                <strong>Authority:</strong> {stage.authority}
              </p>
              <p>
                <strong>Timeline note:</strong> {stage.timelineNote}
              </p>
              <p>
                <strong>When to use:</strong> {stage.triggerCondition}
              </p>
              <ul className="ecn-bullet-list">
                {stage.actionSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
              <SourceLinkChip sourceId={stage.sourceId} referenceDate={referenceDate} compact />
            </li>
          ))}
        </ol>
      </section>

      <section className="ecn-card">
        <h2 className="ecn-card__title">Personal Local Follow-Up Log (Browser-Only)</h2>
        <p className="ecn-muted">
          Keep private reminders for yourself. Do NOT enter Aadhaar, PAN, phone numbers, meter/CA
          numbers, or house numbers — any detected patterns are automatically redacted before
          saving.
        </p>

        <form className="ecn-form" onSubmit={handleSubmit} noValidate>
          {errors.length > 0 && (
            <div className="ecn-alert ecn-alert--danger" role="alert">
              <strong>Please fix before saving:</strong>
              <ul className="ecn-bullet-list">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {redactionAlert.length > 0 && (
            <div className="ecn-alert ecn-alert--warning" role="status">
              <strong>Privacy shield redacted:</strong> {redactionAlert.join(', ')}. Avoid typing
              personal or utility account identifiers into local notes.
            </div>
          )}

          {feedback && (
            <div className="ecn-alert ecn-alert--success" role="status" aria-live="polite">
              {feedback}
            </div>
          )}

          <div className="ecn-form-grid">
            <div className="ecn-field">
              <label htmlFor="ecn-log-label">Short label (non-personal)</label>
              <input
                id="ecn-log-label"
                type="text"
                maxLength={100}
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                placeholder="e.g. Sub-division inquiry"
              />
            </div>

            <div className="ecn-field">
              <label htmlFor="ecn-log-stage">Current stage</label>
              <select
                id="ecn-log-stage"
                value={entryStage}
                onChange={(e) => setEntryStage(e.target.value)}
              >
                {FOLLOW_UP_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {STAGE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="ecn-field">
              <label htmlFor="ecn-log-submitted">Inquiry / filing date (optional)</label>
              <input
                id="ecn-log-submitted"
                type="date"
                value={submittedDate}
                onChange={(e) => setSubmittedDate(e.target.value)}
              />
            </div>

            <div className="ecn-field">
              <label htmlFor="ecn-log-next">Next follow-up date (optional)</label>
              <input
                id="ecn-log-next"
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
              />
            </div>

            <div className="ecn-field ecn-field--full">
              <label htmlFor="ecn-log-notes">Notes (redacted automatically before saving)</label>
              <textarea
                id="ecn-log-notes"
                rows={3}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Do not enter Aadhaar, phone, OTP, CA/meter numbers, or full street address."
              />
            </div>
          </div>

          <label className="ecn-check-label ecn-confirm-row">
            <input
              type="checkbox"
              checked={noSensitiveConfirmed}
              onChange={(e) => setNoSensitiveConfirmed(e.target.checked)}
            />
            <span>
              I confirm this note contains no Aadhaar, PAN, meter/account numbers, phone numbers,
              or uploaded documents.
            </span>
          </label>

          <div className="ecn-btn-row">
            <button type="submit" className="ecn-btn ecn-btn--primary">
              Save Local Follow-Up Note
            </button>
          </div>
        </form>

        <div className="ecn-divider" />

        <div className="ecn-card__head-row">
          <h3 className="ecn-subheading">Saved local notes ({followUpEntries.length})</h3>
          {followUpEntries.length > 0 && (
            <div className="ecn-btn-row">
              <button
                type="button"
                className="ecn-btn ecn-btn--secondary"
                onClick={() =>
                  downloadFile(
                    buildFollowUpExportCsv(followUpEntries),
                    'electricity-connection-notes.csv',
                    'text/csv;charset=utf-8'
                  )
                }
              >
                Export CSV
              </button>
              <button
                type="button"
                className="ecn-btn ecn-btn--secondary"
                onClick={() =>
                  downloadFile(
                    buildFollowUpExportJson(followUpEntries),
                    'electricity-connection-notes.json',
                    'application/json'
                  )
                }
              >
                Export JSON
              </button>
              <button
                type="button"
                className="ecn-btn ecn-btn--danger"
                onClick={() => {
                  onClearEntries();
                  setFeedback('Cleared all local follow-up notes from this browser.');
                }}
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {followUpEntries.length === 0 ? (
          <EmptyState
            compact
            title="No local follow-up notes yet"
            message="Use the form above to record non-sensitive reminders. Nothing leaves your browser."
          />
        ) : (
          <ul className="ecn-log-list">
            {followUpEntries.map((entry) => (
              <li key={entry.id} className="ecn-log-item">
                <div className="ecn-log-item__head">
                  <strong>{entry.shortLabel}</strong>
                  <span className="ecn-badge ecn-badge--partial">
                    {STAGE_LABELS[entry.stage] || entry.stage}
                  </span>
                </div>
                <p className="ecn-muted">
                  State: {entry.stateId} · Situation:{' '}
                  {TENANCY_SITUATION_META[entry.tenancySituation]?.shortLabel ||
                    entry.tenancySituation}{' '}
                  · Saved: {entry.updatedAt}
                  {entry.nextFollowUpDate ? ` · Follow-up: ${entry.nextFollowUpDate}` : ''}
                </p>
                {entry.notes && <p>{entry.notes}</p>}
                <button
                  type="button"
                  className="ecn-btn ecn-btn--small"
                  onClick={() => {
                    onDeleteEntry(entry.id);
                    setFeedback('Removed local follow-up note.');
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function PrepNoteBuilderPanel({ guidance, checkedSafetyIds }) {
  const [customNote, setCustomNote] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const draft = useMemo(
    () => buildPrivacySafePrepDraft({ guidance, customNote, checkedSafetyIds }),
    [guidance, customNote, checkedSafetyIds]
  );

  const detected = useMemo(() => detectSensitivePatterns(customNote), [customNote]);

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="ecn-card">
      <h2 className="ecn-card__title">Preparation Note Builder (NOT an Application)</h2>
      <p className="ecn-muted">
        Generate a printable, non-sensitive checklist to carry to an authorised DISCOM office or
        reference while applying on the official portal. Nothing is submitted anywhere.
      </p>

      <div className="ecn-field">
        <label htmlFor="ecn-prep-note-input">Optional non-sensitive questions to ask the desk</label>
        <textarea
          id="ecn-prep-note-input"
          rows={3}
          maxLength={500}
          value={customNote}
          onChange={(e) => setCustomNote(e.target.value)}
          placeholder="Example: Please share the Supply Code clause for tenant indemnity bond and written fee estimate."
        />
      </div>

      {detected.length > 0 && (
        <div className="ecn-alert ecn-alert--warning" role="status">
          <strong>Auto-redacted in preview:</strong> {detected.join(', ')}. Do not include account
          or identity numbers.
        </div>
      )}

      <pre className="ecn-draft" aria-live="polite">
        {draft}
      </pre>

      <div className="ecn-btn-row">
        <button type="button" className="ecn-btn ecn-btn--primary" onClick={copyDraft}>
          {copied ? 'Copied to clipboard' : 'Copy Preparation Note'}
        </button>
        <button
          type="button"
          className="ecn-btn ecn-btn--secondary"
          onClick={() => window.print()}
        >
          Print Note
        </button>
      </div>
    </section>
  );
}

export function SourcesAndFreshnessPanel({ referenceDate }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');

  const [issueType, setIssueType] = useState('broken_official_link');
  const [stateName, setStateName] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [note, setNote] = useState('');
  const [draftErrors, setDraftErrors] = useState([]);
  const [draftMarkdown, setDraftMarkdown] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);

  const sources = useMemo(
    () => listAssessedSources({ referenceDate, statusFilter, query }),
    [referenceDate, statusFilter, query]
  );

  const handleGenerateDraft = (event) => {
    event.preventDefault();
    const res = buildCorrectionIssueDraft(
      { issueType, stateName, officialUrl: officialUrl.trim(), note },
      referenceDate
    );
    if (!res.ok) {
      setDraftErrors(res.errors);
      setDraftMarkdown('');
      return;
    }
    setDraftErrors([]);
    setDraftMarkdown(res.markdown);
    setCopiedDraft(false);
  };

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(draftMarkdown);
      setCopiedDraft(true);
    } catch {
      setCopiedDraft(false);
    }
  };

  return (
    <div className="ecn-stack">
      <section className="ecn-card">
        <h2 className="ecn-card__title">Official Source Provenance &amp; Freshness Directory</h2>
        <p className="ecn-muted">
          Freshness checked against <strong>{referenceDate}</strong>. Records older than 180 days
          turn <strong>Stale</strong>. Missing, conflicting, superseded, and unavailable items are
          kept visible intentionally rather than silently hidden.
        </p>

        <div className="ecn-form-grid">
          <div className="ecn-field">
            <label htmlFor="ecn-source-search">Search sources</label>
            <input
              id="ecn-source-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. DERC, Form-6, 2024, Wayleave, CEA"
            />
          </div>
          <div className="ecn-field">
            <label htmlFor="ecn-source-filter">Filter by verification status</label>
            <select
              id="ecn-source-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="verified">Verified</option>
              <option value="partially_verified">Partially verified</option>
              <option value="stale">Stale (&gt;180 days)</option>
              <option value="superseded">Superseded</option>
              <option value="conflicting">Conflicting</option>
              <option value="unavailable">Unavailable</option>
              <option value="missing">Missing</option>
            </select>
          </div>
        </div>

        {sources.length === 0 ? (
          <EmptyState
            compact
            title="No sources match this filter"
            message="Try clearing your search text or selecting All statuses."
            actionLabel="Show all sources"
            onAction={() => {
              setQuery('');
              setStatusFilter('all');
            }}
          />
        ) : (
          <div className="ecn-source-grid">
            {sources.map((src) => (
              <SourceLinkChip key={src.id} sourceId={src.id} referenceDate={referenceDate} />
            ))}
          </div>
        )}
      </section>

      <section className="ecn-card">
        <h2 className="ecn-card__title">Draft a Source Gap / Correction Report</h2>
        <p className="ecn-muted">
          Spot a moved link, outdated Supply Code clause, or missing State profile? Build a
          sanitized draft below (no personal data collected; nothing is sent automatically).
        </p>

        <form className="ecn-form" onSubmit={handleGenerateDraft} noValidate>
          {draftErrors.length > 0 && (
            <div className="ecn-alert ecn-alert--danger" role="alert">
              <ul className="ecn-bullet-list">
                {draftErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="ecn-form-grid">
            <div className="ecn-field">
              <label htmlFor="ecn-corr-type">Issue type</label>
              <select
                id="ecn-corr-type"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
              >
                {CORRECTION_ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {CORRECTION_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div className="ecn-field">
              <label htmlFor="ecn-corr-state">State / UT (optional)</label>
              <input
                id="ecn-corr-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Kerala"
              />
            </div>
            <div className="ecn-field ecn-field--full">
              <label htmlFor="ecn-corr-url">Official HTTPS URL (optional)</label>
              <input
                id="ecn-corr-url"
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="ecn-field ecn-field--full">
              <label htmlFor="ecn-corr-note">What needs updating? (avoid personal details)</label>
              <textarea
                id="ecn-corr-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Describe the regulation amendment, broken page, or missing State Supply Code."
              />
            </div>
          </div>

          <button type="submit" className="ecn-btn ecn-btn--primary">
            Generate Sanitized Report Draft
          </button>
        </form>

        {draftMarkdown && (
          <div className="ecn-draft-wrap">
            <pre className="ecn-draft" aria-live="polite">
              {redactResidentNote(draftMarkdown, { max: 1600, multiline: true })}
            </pre>
            <button type="button" className="ecn-btn ecn-btn--secondary" onClick={copyMarkdown}>
              {copiedDraft ? 'Copied draft' : 'Copy Draft Markdown'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function GlossaryPanel() {
  return (
    <section className="ecn-card">
      <h2 className="ecn-card__title">Plain-Language Glossary</h2>
      <p className="ecn-muted">
        Clear explanations of common electricity law and utility terms used in this guide.
      </p>
      <dl className="ecn-glossary-grid">
        {GLOSSARY_TERMS.map((entry) => (
          <div key={entry.term} className="ecn-glossary-item">
            <dt>{entry.term}</dt>
            <dd>{entry.plain}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
