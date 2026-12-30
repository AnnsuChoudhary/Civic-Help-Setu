import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CORRECTION_ISSUE_TYPES,
  DATA_QUALITY_STATUSES,
  DISCREPANCY_TYPES,
  GOVERNANCE_TIER_LABELS,
  GOVERNANCE_TIERS,
  LOCAL_BODY_TYPES,
  PAYMENT_CHANNELS,
  RECONCILIATION_STATUSES,
  RECONCILIATION_STATUS_LABELS,
  RECORD_PROVENANCE_TYPES,
} from './schema.js';
import {
  CATALOG_METADATA,
  OFFICIAL_SOURCES,
  RELATED_INTERNAL_LINKS,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import { filterOfficialSources, getSourceById } from './engine.js';
import {
  buildPrivacySafeCsv,
  buildRedactedCorrectionDraft,
  redactSensitiveText,
  validateMaskedCaseRef,
} from './privacy.js';

function FreshnessBadge({ freshness }) {
  if (!freshness) return null;
  const cls = `sp-badge sp-badge--${freshness.status}`;
  return <span className={cls}>{freshness.badgeLabel}</span>;
}

function InlineSourceCitation({ source }) {
  if (!source) return null;
  return (
    <div className="sp-source-inline">
      <div>
        <strong>Authority:</strong> {source.authority}
      </div>
      <div>
        <strong>Geography:</strong> {source.geography} · <strong>Rule:</strong> {source.ruleVersion} ·{' '}
        <strong>Last verified:</strong> {source.lastVerifiedDate}{' '}
        <FreshnessBadge freshness={source.freshness} />
      </div>
      {source.urlAllowed && source.safeUrl ? (
        <a
          className="sp-source-link"
          href={source.safeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {source.safeUrl}
        </a>
      ) : (
        <span className="sp-error-text">Official link blocked pending allowlist verification.</span>
      )}
    </div>
  );
}

export function PathwayPanel({
  plan,
  stateCode,
  localBodyType,
  channelId,
  discrepancyType,
  onStateChange,
  onLocalBodyChange,
  onChannelChange,
  onDiscrepancyChange,
}) {
  return (
    <section className="sp-panel" aria-labelledby="sp-pathway-heading">
      <h2 id="sp-pathway-heading">Guided Reconciliation Decision Path &amp; Authority Map</h2>
      <p className="sp-lead">
        Select your State/UT, local body layer, payment channel, and portal mismatch to identify
        which authority tier holds the next action. No personal identifiers are required.
      </p>

      <div className="sp-form-grid">
        <div className="sp-field">
          <label htmlFor="sp-state-select">State / Union Territory</label>
          <select
            id="sp-state-select"
            className="sp-select"
            value={stateCode}
            onChange={(e) => onStateChange(e.target.value)}
          >
            {STATE_PROFILES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name} — {item.portalName}
              </option>
            ))}
          </select>
        </div>

        <div className="sp-field">
          <label htmlFor="sp-local-body-select">Local Body / Community Tier</label>
          <select
            id="sp-local-body-select"
            className="sp-select"
            value={localBodyType}
            onChange={(e) => onLocalBodyChange(e.target.value)}
          >
            {LOCAL_BODY_TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sp-field">
          <label htmlFor="sp-channel-select">Scholarship Payment Channel</label>
          <select
            id="sp-channel-select"
            className="sp-select"
            value={channelId}
            onChange={(e) => onChannelChange(e.target.value)}
          >
            {PAYMENT_CHANNELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sp-field">
          <label htmlFor="sp-discrepancy-select">What mismatch are you seeing?</label>
          <select
            id="sp-discrepancy-select"
            className="sp-select"
            value={discrepancyType}
            onChange={(e) => onDiscrepancyChange(e.target.value)}
          >
            {DISCREPANCY_TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <article className="sp-card sp-card--highlight">
        <div>
          <span className="sp-tier-pill">
            Primary action tier: {GOVERNANCE_TIER_LABELS[plan.guidance.primaryTier]}
          </span>
        </div>
        <h3>{plan.guidance.headline}</h3>
        <p>{plan.guidance.summary}</p>
        <p>
          <strong>Plain-language meaning:</strong> {plan.matchedExplanation.plainMeaning}
        </p>
        <p>
          <strong>Important caution:</strong> {plan.matchedExplanation.caution}
        </p>
        <InlineSourceCitation source={plan.guidanceSource} />
      </article>

      {plan.cautions.length > 0 && (
        <div className="sp-notice sp-notice--caution" role="note">
          <h2>Transparent data notice</h2>
          <ul>
            {plan.cautions.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="sp-card-grid" aria-label="Four-tier governance responsibilities">
        {plan.tierBreakdown.map((tierItem) => (
          <article key={tierItem.tier} className="sp-card">
            <span className="sp-tier-pill">{tierItem.label}</span>
            <h3>{tierItem.authority}</h3>
            <p>{tierItem.responsibility}</p>
            <InlineSourceCitation source={tierItem.source} />
          </article>
        ))}
      </div>
    </section>
  );
}

export function DocumentsAndStagesPanel({ plan, checkedDocs, onToggleDoc, onClearCheckedDocs }) {
  const checkedSet = useMemo(() => new Set(checkedDocs), [checkedDocs]);

  return (
    <section className="sp-panel" aria-labelledby="sp-docs-heading">
      <h2 id="sp-docs-heading">Privacy-Safe Document Checklist &amp; Process Stages</h2>
      <p className="sp-lead">
        Prepare only the records needed to trace your disbursement across {plan.stateProfile.portalName}{' '}
        and PFMS. Checkboxes are saved locally on this device only.
      </p>

      <div className="sp-actions-row">
        <span className="sp-meta-pill">
          Checked {checkedDocs.filter((id) => plan.relevantDocuments.some((d) => d.id === id)).length}{' '}
          of {plan.relevantDocuments.length} relevant records
        </span>
        {checkedDocs.length > 0 && (
          <button type="button" className="sp-btn" onClick={onClearCheckedDocs}>
            Clear Checklist
          </button>
        )}
      </div>

      <ul className="sp-list">
        {plan.relevantDocuments.map((doc) => {
          const isChecked = checkedSet.has(doc.id);
          return (
            <li key={doc.id} className="sp-doc-item">
              <input
                id={`doc-${doc.id}`}
                type="checkbox"
                checked={isChecked}
                onChange={() => onToggleDoc(doc.id)}
              />
              <div>
                <label htmlFor={`doc-${doc.id}`}>
                  <strong>{doc.title}</strong>
                </label>
                <p>
                  <strong>Issued by:</strong> {doc.issuer} — {doc.purpose}
                </p>
                <p>
                  <strong>Privacy tip:</strong> {doc.privacyWarning}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <h3 style={{ marginTop: '1.5rem' }}>Five-Stage Disbursement Pipeline</h3>
      <div className="sp-card-grid">
        {plan.stages.map((item) => (
          <article key={item.stage} className="sp-card">
            <h3>
              <span className="sp-stage-num">{item.stage}</span>
              {item.title}
            </h3>
            <span className="sp-tier-pill">{GOVERNANCE_TIER_LABELS[item.ownerTier]}</span>
            <p>
              <strong>Typical actors:</strong> {item.typicalActors}
            </p>
            <p>{item.whatToCheck}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function StatusComparatorPanel({ referenceDate }) {
  return (
    <section className="sp-panel" aria-labelledby="sp-status-heading">
      <h2 id="sp-status-heading">PFMS vs. State Portal vs. Bank Status Comparator</h2>
      <p className="sp-lead">
        Cross-portal labels often appear contradictory because state sanction files, PFMS tokens,
        and NPCI bank credits update on separate batch schedules.
      </p>

      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead>
            <tr>
              <th scope="col">State Portal</th>
              <th scope="col">PFMS Status</th>
              <th scope="col">Bank Outcome</th>
              <th scope="col">Meaning &amp; Next Safe Step</th>
              <th scope="col">Official Reference</th>
            </tr>
          </thead>
          <tbody>
            {STATUS_EXPLANATIONS.map((row) => {
              const source = getSourceById(row.sourceId, referenceDate);
              return (
                <tr key={row.id}>
                  <td>{row.statePortalStatus}</td>
                  <td>
                    <strong>{row.pfmsStatus}</strong>
                  </td>
                  <td>{row.bankStatus}</td>
                  <td>
                    <p>{row.plainMeaning}</p>
                    <p>
                      <strong>Next step:</strong> {row.nextStep}
                    </p>
                    <p>
                      <strong>Caution:</strong> {row.caution}
                    </p>
                  </td>
                  <td>
                    {source && (
                      <>
                        <div>{source.authority}</div>
                        <div>
                          Verified: {source.lastVerifiedDate}{' '}
                          <FreshnessBadge freshness={source.freshness} />
                        </div>
                        {source.urlAllowed && source.safeUrl && (
                          <a
                            className="sp-source-link"
                            href={source.safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {source.safeUrl}
                          </a>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate }) {
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const results = useMemo(
    () => filterOfficialSources({ search, tier, status: statusFilter, referenceDate }),
    [search, tier, statusFilter, referenceDate],
  );

  const resetFilters = () => {
    setSearch('');
    setTier('all');
    setStatusFilter('all');
  };

  return (
    <section className="sp-panel" aria-labelledby="sp-sources-heading">
      <h2 id="sp-sources-heading">Official Sources &amp; Freshness Directory</h2>
      <p className="sp-lead">
        Every external link is restricted to an HTTPS allowlist. Rule version:{' '}
        <strong>{CATALOG_METADATA.ruleVersion}</strong> (reviewed {CATALOG_METADATA.lastCatalogReview}).
      </p>

      <div className="sp-form-grid">
        <div className="sp-field">
          <label htmlFor="sp-source-search">Search sources</label>
          <input
            id="sp-source-search"
            type="search"
            className="sp-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. PFMS, MahaDBT, Bihar, NPCI..."
          />
        </div>
        <div className="sp-field">
          <label htmlFor="sp-source-tier">Governance tier</label>
          <select
            id="sp-source-tier"
            className="sp-select"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
          >
            <option value="all">All tiers</option>
            {GOVERNANCE_TIERS.map((t) => (
              <option key={t} value={t}>
                {GOVERNANCE_TIER_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="sp-source-status">Data freshness / status</label>
          <select
            id="sp-source-status"
            className="sp-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {DATA_QUALITY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="sp-card" role="status" aria-live="polite">
          <h3>No matching official sources</h3>
          <p>No catalog entries matched your current search or freshness filters.</p>
          <div className="sp-actions-row">
            <button type="button" className="sp-btn sp-btn--primary" onClick={resetFilters}>
              Reset Source Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="sp-card-grid">
          {results.map((source) => (
            <article key={source.id} className="sp-card">
              <div className="sp-meta-row" style={{ margin: 0 }}>
                <span className="sp-tier-pill">{GOVERNANCE_TIER_LABELS[source.tier]}</span>
                <FreshnessBadge freshness={source.freshness} />
              </div>
              <h3>{source.title}</h3>
              <p>{source.notes}</p>
              <InlineSourceCitation source={source} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function RegisterAndCorrectionsPanel({
  entries,
  correctionDrafts,
  defaultStateCode,
  defaultChannelId,
  defaultDiscrepancyType,
  referenceDate,
  storageMode,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onLoadSamples,
  onSaveCorrectionDraft,
  onClearAllLocalData,
}) {
  const [maskedRef, setMaskedRef] = useState('');
  const [stateCode, setStateCode] = useState(defaultStateCode);
  const [channelId, setChannelId] = useState(defaultChannelId);
  const [discrepancyType, setDiscrepancyType] = useState(defaultDiscrepancyType);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [redactionNotice, setRedactionNotice] = useState('');
  const [csvPreview, setCsvPreview] = useState('');

  const [corrSourceId, setCorrSourceId] = useState('src-pfms');
  const [corrIssueType, setCorrIssueType] = useState('outdated_url');
  const [corrSummary, setCorrSummary] = useState('');
  const [corrUrl, setCorrUrl] = useState('');
  const [corrError, setCorrError] = useState('');

  const handleEntrySubmit = (e) => {
    e.preventDefault();
    const refCheck = validateMaskedCaseRef(maskedRef);
    if (!refCheck.valid) {
      setFormError(refCheck.error);
      return;
    }
    const redacted = redactSensitiveText(notes, 600);
    setFormError('');
    setRedactionNotice(
      redacted.redactedCount > 0
        ? `Auto-redacted sensitive patterns (${redacted.redactedCount}): ${redacted.findings
            .map((f) => f.label)
            .join(', ')}.`
        : 'Saved locally with no sensitive patterns detected.',
    );

    onAddEntry({
      id: `entry-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      maskedCaseRef: refCheck.normalized,
      stateCode,
      channelId,
      discrepancyType,
      status: 'draft_check',
      provenance: RECORD_PROVENANCE_TYPES.USER_ENTERED,
      notes: redacted.text || 'Follow-up note saved locally.',
      updatedAt: referenceDate,
    });
    setMaskedRef('');
    setNotes('');
  };

  const handleCorrectionSubmit = (e) => {
    e.preventDefault();
    if (!corrSummary.trim() || corrSummary.trim().length < 10) {
      setCorrError('Describe what changed or conflicts (at least 10 characters).');
      return;
    }
    setCorrError('');
    const draft = buildRedactedCorrectionDraft({
      sourceId: corrSourceId,
      issueType: corrIssueType,
      stateCode,
      summary: corrSummary,
      proposedOfficialUrl: corrUrl,
      referenceDate,
    });
    onSaveCorrectionDraft(draft);
    setCorrSummary('');
    setCorrUrl('');
  };

  return (
    <section className="sp-panel" aria-labelledby="sp-register-heading">
      <h2 id="sp-register-heading">Privacy-Safe Local Reconciliation Register</h2>
      <p className="sp-lead">
        Track masked follow-up notes locally (storage mode: <strong>{storageMode}</strong>).
        Sensitive patterns (Aadhaar, PAN, IFSC, bank account numbers, OTPs, phone numbers, emails,
        UTR numbers, and labeled names) are automatically redacted before saving.
      </p>

      <form onSubmit={handleEntrySubmit} noValidate>
        <div className="sp-form-grid">
          <div className="sp-field">
            <label htmlFor="sp-masked-ref">Masked Case Reference</label>
            <input
              id="sp-masked-ref"
              type="text"
              className="sp-input"
              value={maskedRef}
              onChange={(e) => setMaskedRef(e.target.value)}
              placeholder="e.g. SCH-MH-2026-XX41"
            />
          </div>
          <div className="sp-field">
            <label htmlFor="sp-entry-state">State / UT</label>
            <select
              id="sp-entry-state"
              className="sp-select"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              {STATE_PROFILES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="sp-entry-channel">Payment Channel</label>
            <select
              id="sp-entry-channel"
              className="sp-select"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
            >
              {PAYMENT_CHANNELS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="sp-entry-discrepancy">Discrepancy Type</label>
            <select
              id="sp-entry-discrepancy"
              className="sp-select"
              value={discrepancyType}
              onChange={(e) => setDiscrepancyType(e.target.value)}
            >
              {DISCREPANCY_TYPES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="sp-field">
          <label htmlFor="sp-entry-notes">Follow-Up Notes (auto-redacted locally)</label>
          <textarea
            id="sp-entry-notes"
            className="sp-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record dated portal status phrases and next check date (never paste OTPs or full bank numbers)."
          />
        </div>
        {formError && (
          <p className="sp-error-text" role="alert">
            {formError}
          </p>
        )}
        {redactionNotice && (
          <p className="sp-info-box" role="status">
            {redactionNotice}
          </p>
        )}
        <div className="sp-actions-row">
          <button type="submit" className="sp-btn sp-btn--primary">
            Save to Local Register
          </button>
          <button type="button" className="sp-btn" onClick={onLoadSamples}>
            Load Illustrative Samples
          </button>
          {entries.length > 0 && (
            <button
              type="button"
              className="sp-btn"
              onClick={() => setCsvPreview(buildPrivacySafeCsv(entries))}
            >
              Preview Safe CSV Export
            </button>
          )}
          <button type="button" className="sp-btn sp-btn--danger" onClick={onClearAllLocalData}>
            Clear All Local Data
          </button>
        </div>
      </form>

      {entries.length === 0 ? (
        <div className="sp-card" style={{ marginTop: '1rem' }} role="status">
          <h3>No reconciliation entries saved locally</h3>
          <p>
            Add a masked note above or load clearly labeled illustrative samples to preview status
            tracking.
          </p>
        </div>
      ) : (
        <div className="sp-table-wrap">
          <table className="sp-table">
            <thead>
              <tr>
                <th scope="col">Masked Ref</th>
                <th scope="col">State</th>
                <th scope="col">Status</th>
                <th scope="col">Provenance</th>
                <th scope="col">Notes (Redacted)</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <strong>{entry.maskedCaseRef}</strong>
                  </td>
                  <td>{entry.stateCode}</td>
                  <td>
                    <label htmlFor={`status-${entry.id}`} className="sp-visually-hidden">
                      Status for {entry.maskedCaseRef}
                    </label>
                    <select
                      id={`status-${entry.id}`}
                      className="sp-select"
                      value={entry.status}
                      onChange={(e) => onUpdateStatus(entry.id, e.target.value)}
                    >
                      {RECONCILIATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {RECONCILIATION_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {entry.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
                      ? 'Illustrative Sample'
                      : 'User Entered · Unconfirmed'}
                  </td>
                  <td>{entry.notes}</td>
                  <td>
                    <button
                      type="button"
                      className="sp-btn"
                      onClick={() => onDeleteEntry(entry.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {csvPreview && (
        <div className="sp-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="sp-csv-preview">Privacy-Safe CSV Preview (formula-neutralized)</label>
          <textarea id="sp-csv-preview" className="sp-textarea" readOnly value={csvPreview} />
        </div>
      )}

      <hr style={{ margin: '1.75rem 0', border: 0, borderTop: '1px solid #cbd5e1' }} />

      <h3>Source Correction Report Draft</h3>
      <p className="sp-lead">
        Spot an outdated portal URL, changed PFMS rule version, or conflicting state guideline?
        Prepare a redacted local draft (never automatically transmitted).
      </p>
      <form onSubmit={handleCorrectionSubmit} noValidate>
        <div className="sp-form-grid">
          <div className="sp-field">
            <label htmlFor="sp-corr-source">Official source</label>
            <select
              id="sp-corr-source"
              className="sp-select"
              value={corrSourceId}
              onChange={(e) => setCorrSourceId(e.target.value)}
            >
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.title}
                </option>
              ))}
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="sp-corr-type">Issue type</label>
            <select
              id="sp-corr-type"
              className="sp-select"
              value={corrIssueType}
              onChange={(e) => setCorrIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="sp-corr-url">Proposed official HTTPS URL (optional)</label>
            <input
              id="sp-corr-url"
              type="url"
              className="sp-input"
              value={corrUrl}
              onChange={(e) => setCorrUrl(e.target.value)}
              placeholder="https://pfms.nic.in/"
            />
          </div>
        </div>
        <div className="sp-field">
          <label htmlFor="sp-corr-summary">What changed or conflicts?</label>
          <textarea
            id="sp-corr-summary"
            className="sp-textarea"
            value={corrSummary}
            onChange={(e) => setCorrSummary(e.target.value)}
            placeholder="Describe the broken link, changed circular, or conflicting status wording (no personal data)."
          />
        </div>
        {corrError && (
          <p className="sp-error-text" role="alert">
            {corrError}
          </p>
        )}
        <div className="sp-actions-row">
          <button type="submit" className="sp-btn sp-btn--primary">
            Prepare Redacted Correction Draft
          </button>
        </div>
      </form>

      {correctionDrafts.length > 0 && (
        <ul className="sp-list">
          {correctionDrafts.map((draft) => (
            <li key={draft.draftId} className="sp-card">
              <div>
                <strong>{draft.draftId}</strong> · Draft Ready (transmitted: {String(draft.transmitted)})
              </div>
              <p>{draft.summary}</p>
              {draft.urlWarning && <p className="sp-error-text">URL omitted: {draft.urlWarning}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function EscalationAndSafetyPanel({ plan }) {
  return (
    <section className="sp-panel" aria-labelledby="sp-escalation-heading">
      <h2 id="sp-escalation-heading">Safe Escalation Ladder &amp; Related Guides</h2>
      <p className="sp-lead">
        Follow the lowest unresolved official tier first and keep dated masked acknowledgements.
        Civic Help Setu is not a grievance authority or legal representative.
      </p>

      <div className="sp-card-grid">
        {plan.escalations.map((step) => (
          <article key={step.level} className="sp-card">
            <div>
              <span className="sp-stage-num">{step.level}</span>
              <span className="sp-tier-pill">{GOVERNANCE_TIER_LABELS[step.tier]}</span>
            </div>
            <h3>{step.authority}</h3>
            <p>
              <strong>When to use:</strong> {step.whenToUse}
            </p>
            <p>
              <strong>Action:</strong> {step.action}
            </p>
            <InlineSourceCitation source={step.source} />
          </article>
        ))}
      </div>

      <h3 style={{ marginTop: '1.5rem' }}>Related Civic Help Setu Guides</h3>
      <div className="sp-link-grid">
        {RELATED_INTERNAL_LINKS.map((link) => (
          <Link key={link.path} className="sp-internal-link" to={link.path}>
            {link.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
