import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CORRIDOR_TYPES,
  ESCALATION_LADDER,
  GUIDE_META,
  ISSUE_TYPES,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  buildCorrectionDraft,
  buildEscalationPacket,
  detectRepeatPatterns,
  evaluateSourceStatus,
  filterSources,
  getSourceHealthSummary,
} from './engine.js';
import { detectSensitiveSignals, redactGuideText } from './privacy.js';
import {
  ALLOWED_CORRECTION_TYPES,
  ALLOWED_HAZARD_ANSWERS,
  ALLOWED_LOG_STATUSES,
  ALLOWED_WATER_DEPTHS,
  DEFAULT_REFERENCE_DATE,
  validateEvidenceEntryInput,
} from './schema.js';
import { GLOSSARY_TERMS } from './translations.js';

const DEPTH_LABELS = Object.freeze({
  none: 'No standing water (dry)',
  ankle: 'Ankle-deep (low)',
  calf: 'Calf-deep (moderate — caution)',
  knee_plus: 'Knee-deep or higher (severe — do not enter)',
  unknown: 'Unknown / not safely observable',
});

const STATUS_LABELS = Object.freeze({
  draft: 'Local draft only',
  submitted_externally: 'Submitted on official portal',
  acknowledged: 'Acknowledged by agency',
  no_response: 'No substantive response yet',
  reopened: 'Reopened / recurred',
  resolved: 'Observed resolved',
});

const CORRECTION_LABELS = Object.freeze({
  outdated_url: 'Outdated or broken official URL',
  authority_change: 'Agency / jurisdiction change',
  conflicting_guidance: 'Conflicting multi-agency guidance',
  missing_deadline_or_fee: 'Verified fee or SLA update',
  accessibility_issue: 'Accessibility barrier',
  privacy_concern: 'Privacy / redaction concern',
});

export function StatusBadge({ state = 'unverified', label = '' }) {
  const safeState = String(state || 'unverified').toLowerCase();
  const text = label || `[${safeState.toUpperCase()}]`;
  return (
    <span className={`ufg-badge ufg-badge--${safeState}`}>
      {text}
    </span>
  );
}

export function ProvenanceMeta({ referenceDate = DEFAULT_REFERENCE_DATE, state = 'verified', badgeText = '' }) {
  return (
    <div className="ufg-provenance" aria-label="Rule provenance">
      <StatusBadge state={state} label={badgeText} />
      <span>
        <strong>Framework:</strong> {GUIDE_META.ruleVersion}
      </span>
      <span>
        <strong>Last reviewed:</strong> {referenceDate}
      </span>
      <span>
        <strong>Data nature:</strong> Static reference (no live portal sync)
      </span>
    </div>
  );
}

export function SafeChecklistPanel({
  issueType,
  checklistItems,
  checkedIds,
  onToggleItem,
}) {
  const checkedSet = useMemo(() => new Set(checkedIds || []), [checkedIds]);
  const completedCount = checklistItems.filter((item) => checkedSet.has(item.id)).length;
  const activeIssue = ISSUE_TYPES.find((item) => item.id === issueType) || ISSUE_TYPES[0];

  return (
    <section className="ufg-card" aria-labelledby="ufg-checklist-heading">
      <h2 id="ufg-checklist-heading">Safe Observation & Pre-Filing Checklist</h2>
      <p className="ufg-muted">
        Adapted for <strong>{activeIssue.label}</strong> ({completedCount} of {checklistItems.length} checked).
        Your checklist stays strictly in this browser.
      </p>

      <div className="ufg-banner ufg-banner--warning" role="note">
        <strong>Personal safety first:</strong> {activeIssue.safetyWarning} Never upload or attach
        personal documents, IDs, or photos containing bystanders’ faces or vehicle plates here — this guide
        intentionally accepts <strong>zero file uploads</strong>.
      </div>

      <ul className="ufg-checklist">
        {checklistItems.map((item) => {
          const isChecked = checkedSet.has(item.id);
          return (
            <li key={item.id} className="ufg-checklist__item">
              <label className="ufg-check-label">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleItem(item.id)}
                />
                <span>
                  <span className="ufg-tag">{item.group.toUpperCase()}</span>{' '}
                  {item.label}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const INITIAL_LOG_FORM = Object.freeze({
  incidentDate: '',
  incidentTime: '',
  issueType: 'blocked_drain',
  corridorType: 'municipal_ward',
  waterDepth: 'ankle',
  electricalHazard: 'no',
  localityTag: '',
  agencyLabel: '',
  status: 'draft',
  isRepeat: false,
  summary: '',
});

export function EvidenceLogPanel({
  entries,
  defaultIssueType,
  defaultCorridorType,
  onAddEntry,
  onUpdateStatus,
  onRemoveEntry,
  onLoadSampleLog,
  onClearLog,
  onExportCsv,
  onAnnounce,
}) {
  const [form, setForm] = useState({
    ...INITIAL_LOG_FORM,
    issueType: defaultIssueType || 'blocked_drain',
    corridorType: defaultCorridorType || 'municipal_ward',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formErrors, setFormErrors] = useState([]);
  const [privacyNotice, setPrivacyNotice] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSuccessNotice('');
    setPrivacyNotice('');

    const validation = validateEvidenceEntryInput(form);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setFormErrors(validation.errors);
      onAnnounce?.(`Validation error: ${validation.errors[0]}`);
      return;
    }

    const combinedText = `${form.localityTag} ${form.agencyLabel} ${form.summary}`;
    const detected = detectSensitiveSignals(combinedText);
    const safeEntry = {
      id: `local-${Date.now()}-${entries.length + 1}`,
      dataKind: 'user_local_draft',
      incidentDate: form.incidentDate.trim(),
      incidentTime: form.incidentTime.trim(),
      issueType: form.issueType,
      corridorType: form.corridorType,
      waterDepth: form.waterDepth,
      electricalHazard: form.electricalHazard,
      localityTag: redactGuideText(form.localityTag, { max: 80, multiline: false }),
      agencyLabel: redactGuideText(form.agencyLabel, { max: 120, multiline: false }),
      status: form.status,
      isRepeat: Boolean(form.isRepeat),
      summary: redactGuideText(form.summary, { max: 500, multiline: true }),
    };

    setFieldErrors({});
    setFormErrors([]);
    onAddEntry(safeEntry);

    if (detected.length > 0) {
      setPrivacyNotice(
        `Sensitive details (${detected.join(', ')}) were automatically redacted before adding this local entry.`,
      );
    }
    setSuccessNotice('Incident added to your local evidence log (not sent to any server).');
    onAnnounce?.('Incident added to local evidence log.');
    setForm({
      ...INITIAL_LOG_FORM,
      issueType: form.issueType,
      corridorType: form.corridorType,
    });
  };

  return (
    <div className="ufg-stack">
      <section className="ufg-card" aria-labelledby="ufg-log-form-heading">
        <div className="ufg-card__header-row">
          <div>
            <h2 id="ufg-log-form-heading">Local Evidence Log (No File Uploads)</h2>
            <p className="ufg-muted">
              Record dated observations and agency handoffs to track recurring flooding. Avoid pasting
              names, phone numbers, Aadhaar, house numbers, GPS coordinates, or live government docket IDs.
            </p>
          </div>
          <div className="ufg-toolbar__group">
            <button type="button" className="ufg-btn ufg-btn--secondary" onClick={onLoadSampleLog}>
              Load illustrative sample
            </button>
            <button
              type="button"
              className="ufg-btn ufg-btn--secondary"
              onClick={onExportCsv}
              disabled={entries.length === 0}
            >
              Export CSV
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {formErrors.length > 0 && (
            <div className="ufg-banner ufg-banner--warning" role="alert">
              <strong>Please fix the following before logging:</strong>
              <ul className="ufg-list-tight">
                {formErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {privacyNotice && (
            <div className="ufg-banner ufg-banner--offline" role="status">
              <strong>[REDACTED]</strong> {privacyNotice}
            </div>
          )}

          {successNotice && (
            <div className="ufg-banner ufg-banner--success" role="status">
              <strong>[SAVED LOCALLY]</strong> {successNotice}
            </div>
          )}

          <div className="ufg-grid ufg-grid--2">
            <div className="ufg-field">
              <label htmlFor="ufg-log-date">Incident date (YYYY-MM-DD) *</label>
              <input
                id="ufg-log-date"
                type="date"
                value={form.incidentDate}
                onChange={(e) => updateField('incidentDate', e.target.value)}
                aria-invalid={Boolean(fieldErrors.incidentDate)}
                aria-describedby={fieldErrors.incidentDate ? 'ufg-log-date-err' : undefined}
              />
              {fieldErrors.incidentDate && (
                <span id="ufg-log-date-err" className="ufg-field-error">
                  {fieldErrors.incidentDate}
                </span>
              )}
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-time">Optional time (24h HH:MM)</label>
              <input
                id="ufg-log-time"
                type="time"
                value={form.incidentTime}
                onChange={(e) => updateField('incidentTime', e.target.value)}
                aria-invalid={Boolean(fieldErrors.incidentTime)}
                aria-describedby={fieldErrors.incidentTime ? 'ufg-log-time-err' : undefined}
              />
              {fieldErrors.incidentTime && (
                <span id="ufg-log-time-err" className="ufg-field-error">
                  {fieldErrors.incidentTime}
                </span>
              )}
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-issue">Issue type *</label>
              <select
                id="ufg-log-issue"
                value={form.issueType}
                onChange={(e) => updateField('issueType', e.target.value)}
              >
                {ISSUE_TYPES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-corridor">Road / agency jurisdiction *</label>
              <select
                id="ufg-log-corridor"
                value={form.corridorType}
                onChange={(e) => updateField('corridorType', e.target.value)}
              >
                {CORRIDOR_TYPES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-depth">Water depth band *</label>
              <select
                id="ufg-log-depth"
                value={form.waterDepth}
                onChange={(e) => updateField('waterDepth', e.target.value)}
              >
                {ALLOWED_WATER_DEPTHS.map((depth) => (
                  <option key={depth} value={depth}>
                    {DEPTH_LABELS[depth]}
                  </option>
                ))}
              </select>
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-electrical">Electrical hazard observed? *</label>
              <select
                id="ufg-log-electrical"
                value={form.electricalHazard}
                onChange={(e) => updateField('electricalHazard', e.target.value)}
              >
                {ALLOWED_HAZARD_ANSWERS.map((ans) => (
                  <option key={ans} value={ans}>
                    {ans === 'yes'
                      ? 'Yes — sparking/submerged equipment or wire'
                      : ans === 'unsure'
                        ? 'Unsure (poles/boxes near water)'
                        : 'No electrical hazard observed'}
                  </option>
                ))}
              </select>
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-locality">General locality / junction label *</label>
              <input
                id="ufg-log-locality"
                type="text"
                placeholder="e.g., Market Junction, Ward 12 (no house no.)"
                value={form.localityTag}
                onChange={(e) => updateField('localityTag', e.target.value)}
                aria-invalid={Boolean(fieldErrors.localityTag)}
                aria-describedby={fieldErrors.localityTag ? 'ufg-log-locality-err' : undefined}
              />
              {fieldErrors.localityTag && (
                <span id="ufg-log-locality-err" className="ufg-field-error">
                  {fieldErrors.localityTag}
                </span>
              )}
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-agency">Agency contacted (optional)</label>
              <input
                id="ufg-log-agency"
                type="text"
                placeholder="e.g., Municipal Drain Wing / PWD"
                value={form.agencyLabel}
                onChange={(e) => updateField('agencyLabel', e.target.value)}
              />
            </div>

            <div className="ufg-field">
              <label htmlFor="ufg-log-status">Local follow-up status *</label>
              <select
                id="ufg-log-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
              >
                {ALLOWED_LOG_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="ufg-field ufg-field--checkbox-center">
              <label className="ufg-check-label">
                <input
                  type="checkbox"
                  checked={form.isRepeat}
                  onChange={(e) => updateField('isRepeat', e.target.checked)}
                />
                <span>Mark as repeat complaint / recurring spot</span>
              </label>
            </div>
          </div>

          <div className="ufg-field ufg-mt-sm">
            <label htmlFor="ufg-log-summary">Plain-language observation summary *</label>
            <textarea
              id="ufg-log-summary"
              rows={3}
              placeholder="Briefly describe blockage, duration, or handoff (no names, phone numbers, or live complaint IDs)."
              value={form.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              aria-invalid={Boolean(fieldErrors.summary)}
              aria-describedby={fieldErrors.summary ? 'ufg-log-summary-err' : undefined}
            />
            {fieldErrors.summary && (
              <span id="ufg-log-summary-err" className="ufg-field-error">
                {fieldErrors.summary}
              </span>
            )}
          </div>

          <div className="ufg-actions-row">
            <button type="submit" className="ufg-btn ufg-btn--primary">
              Add to local evidence log
            </button>
            {entries.length > 0 && (
              <button type="button" className="ufg-btn ufg-btn--danger-outline" onClick={onClearLog}>
                Clear all log entries
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="ufg-card" aria-labelledby="ufg-log-list-heading">
        <h3 id="ufg-log-list-heading">Logged Incidents ({entries.length})</h3>
        {entries.length === 0 ? (
          <EmptyState
            title="No incidents logged yet"
            message="Add your first observation above or load the illustrative sample pair to see how repeat-complaint detection works."
            actionLabel="Load illustrative sample"
            onAction={onLoadSampleLog}
            compact
          />
        ) : (
          <ul className="ufg-entry-list">
            {entries.map((entry) => (
              <li key={entry.id} className="ufg-entry-card">
                <div className="ufg-entry-card__top">
                  <div className="ufg-badges-row">
                    {entry.dataKind === 'illustrative_demo' && (
                      <StatusBadge state="illustrative" label="[ILLUSTRATIVE]" />
                    )}
                    {(entry.electricalHazard === 'yes' || entry.issueType === 'electrical_hazard') && (
                      <StatusBadge state="emergency" label="[ELECTRICAL RISK]" />
                    )}
                    {entry.isRepeat && (
                      <StatusBadge state="conflicting" label="[REPEAT]" />
                    )}
                    <strong>{entry.incidentDate}{entry.incidentTime ? ` ${entry.incidentTime}` : ''}</strong>
                    <span className="ufg-muted">— {entry.localityTag}</span>
                  </div>
                  <button
                    type="button"
                    className="ufg-btn ufg-btn--small ufg-btn--secondary"
                    onClick={() => onRemoveEntry(entry.id)}
                    aria-label={`Remove entry from ${entry.incidentDate} at ${entry.localityTag}`}
                  >
                    Remove
                  </button>
                </div>
                <p className="ufg-entry-meta">
                  <strong>Issue:</strong> {entry.issueType.replaceAll('_', ' ')} |{' '}
                  <strong>Corridor:</strong> {entry.corridorType.replaceAll('_', ' ')} |{' '}
                  <strong>Depth:</strong> {entry.waterDepth} |{' '}
                  <strong>Electrical:</strong> {entry.electricalHazard}
                  {entry.agencyLabel ? ` | Agency: ${entry.agencyLabel}` : ''}
                </p>
                <p>{entry.summary}</p>
                <div className="ufg-entry-card__footer">
                  <label htmlFor={`ufg-status-${entry.id}`}>Update status:</label>
                  <select
                    id={`ufg-status-${entry.id}`}
                    value={entry.status}
                    onChange={(e) => onUpdateStatus(entry.id, e.target.value)}
                  >
                    {ALLOWED_LOG_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function RepeatEscalationPanel({
  entries,
  stateId,
  referenceDate = DEFAULT_REFERENCE_DATE,
  onDownloadPacket,
}) {
  const patterns = useMemo(() => detectRepeatPatterns(entries), [entries]);
  const [selectedLocality, setSelectedLocality] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const effectiveLocality =
    selectedLocality && patterns.some((p) => p.localityKey === selectedLocality)
      ? selectedLocality
      : '';

  const packetText = useMemo(
    () =>
      buildEscalationPacket({
        entries,
        stateId,
        localityKey: effectiveLocality,
        referenceDate,
      }),
    [entries, stateId, effectiveLocality, referenceDate],
  );

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(packetText);
        setCopyStatus('Copied redacted escalation summary to clipboard.');
      } else {
        setCopyStatus('Clipboard unavailable — use the download button instead.');
      }
    } catch {
      setCopyStatus('Clipboard blocked — use the download button instead.');
    }
  };

  return (
    <div className="ufg-stack">
      <section className="ufg-card" aria-labelledby="ufg-repeat-heading">
        <h2 id="ufg-repeat-heading">Repeat Complaint Pattern Detection</h2>
        <p className="ufg-muted">
          When 2 or more entries share the same locality label (or are marked repeat/recurring),
          this guide highlights multi-agency handoffs and builds an escalation chronology you can review offline.
        </p>

        {patterns.length === 0 ? (
          <EmptyState
            title="No repeat pattern detected yet"
            message="Add at least two entries with the same general locality label — or mark an entry as recurring — in Tab 3 (Evidence Log)."
            compact
          />
        ) : (
          <ul className="ufg-pattern-list">
            {patterns.map((pattern) => (
              <li key={pattern.localityKey} className="ufg-entry-card">
                <div className="ufg-entry-card__top">
                  <div className="ufg-badges-row">
                    <strong>{pattern.localityLabel}</strong>
                    <StatusBadge state="conflicting" label={`[${pattern.count} LOGGED]`} />
                    {pattern.isMultiAgency && (
                      <StatusBadge state="incomplete" label="[MULTI-AGENCY]" />
                    )}
                    {pattern.hasElectricalFlag && (
                      <StatusBadge state="emergency" label="[ELECTRICAL]" />
                    )}
                    {pattern.hasDemoEntries && (
                      <StatusBadge state="illustrative" label="[INCLUDES SAMPLE]" />
                    )}
                  </div>
                  <button
                    type="button"
                    className="ufg-btn ufg-btn--small ufg-btn--secondary"
                    onClick={() => setSelectedLocality(pattern.localityKey)}
                  >
                    Focus in draft
                  </button>
                </div>
                <p className="ufg-entry-meta">
                  Date range: {pattern.firstDate} to {pattern.lastDate}
                  {pattern.spanDays !== null ? ` (${pattern.spanDays} days)` : ''} | Unresolved/open:{' '}
                  {pattern.unresolvedCount}
                </p>
                <p>{pattern.recommendation}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ufg-card" aria-labelledby="ufg-packet-heading">
        <div className="ufg-card__header-row">
          <h3 id="ufg-packet-heading">Redacted Escalation Summary Draft (Not Sent)</h3>
          <div className="ufg-toolbar__group">
            {effectiveLocality && (
              <button
                type="button"
                className="ufg-btn ufg-btn--small ufg-btn--secondary"
                onClick={() => setSelectedLocality('')}
              >
                Show all entries
              </button>
            )}
            <button type="button" className="ufg-btn ufg-btn--secondary" onClick={handleCopy}>
              Copy draft
            </button>
            <button
              type="button"
              className="ufg-btn ufg-btn--primary"
              onClick={() => onDownloadPacket(packetText)}
            >
              Download draft (.txt)
            </button>
          </div>
        </div>
        {copyStatus && (
          <p className="ufg-muted" role="status" aria-live="polite">
            {copyStatus}
          </p>
        )}
        <pre className="ufg-pre" tabIndex={0}>
          {packetText}
        </pre>
      </section>

      <section className="ufg-card" aria-labelledby="ufg-ladder-heading">
        <h3 id="ufg-ladder-heading">4-Step Civic & Statutory Escalation Ladder</h3>
        <ol className="ufg-ladder">
          {ESCALATION_LADDER.map((item) => (
            <li key={item.step} className="ufg-ladder__item">
              <strong>
                Step {item.step}: {item.level}
              </strong>
              <p className="ufg-entry-meta">
                <strong>Authority:</strong> {item.authority}
              </p>
              <p>{item.action}</p>
              <p className="ufg-muted">{item.note}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function SourcesPanel({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [includeDemo, setIncludeDemo] = useState(true);

  const summary = useMemo(
    () => getSourceHealthSummary(OFFICIAL_SOURCES, referenceDate),
    [referenceDate],
  );
  const results = useMemo(
    () =>
      filterSources(OFFICIAL_SOURCES, {
        query,
        stateFilter,
        tierFilter,
        includeDemo,
        referenceDate,
      }),
    [query, stateFilter, tierFilter, includeDemo, referenceDate],
  );

  const clearFilters = () => {
    setQuery('');
    setStateFilter('all');
    setTierFilter('all');
    setIncludeDemo(true);
  };

  return (
    <section className="ufg-card" aria-labelledby="ufg-sources-heading">
      <h2 id="ufg-sources-heading">Official Sources & Freshness Directory</h2>
      <p className="ufg-muted">
        Every statutory rule and authority reference links to an HTTPS <code>.gov.in</code> or{' '}
        <code>.nic.in</code> domain. Records older than 180 days relative to {referenceDate} are
        automatically promoted to <strong>[OUTDATED]</strong>. Missing, conflicting, and unavailable
        items are shown transparently.
      </p>

      <div className="ufg-summary-grid" role="region" aria-label="Source health summary">
        <div className="ufg-stat">
          <strong>{summary.total}</strong>
          <span>Total records</span>
        </div>
        <div className="ufg-stat">
          <strong>{summary.verified}</strong>
          <span>Verified</span>
        </div>
        <div className="ufg-stat">
          <strong>{summary.outdated}</strong>
          <span>Outdated (&gt;180d)</span>
        </div>
        <div className="ufg-stat">
          <strong>{summary.conflicting}</strong>
          <span>Conflicting</span>
        </div>
        <div className="ufg-stat">
          <strong>{summary.incomplete}</strong>
          <span>Incomplete</span>
        </div>
        <div className="ufg-stat">
          <strong>{summary.unavailable}</strong>
          <span>Unavailable</span>
        </div>
      </div>

      <div className="ufg-grid ufg-grid--3 ufg-mt-sm">
        <div className="ufg-field">
          <label htmlFor="ufg-src-search">Search sources</label>
          <input
            id="ufg-src-search"
            type="search"
            placeholder="e.g., NDMA, Delhi, CEA, NHAI"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="ufg-field">
          <label htmlFor="ufg-src-state">Freshness status</label>
          <select
            id="ufg-src-state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="outdated">Outdated (&gt;180d)</option>
            <option value="conflicting">Conflicting</option>
            <option value="incomplete">Incomplete</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>

        <div className="ufg-field">
          <label htmlFor="ufg-src-tier">Authority tier</label>
          <select
            id="ufg-src-tier"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
          >
            <option value="all">All tiers</option>
            <option value="central">Central</option>
            <option value="state">State</option>
            <option value="district">District</option>
            <option value="local_body">Local body (ULB)</option>
          </select>
        </div>
      </div>

      <div className="ufg-mt-sm">
        <label className="ufg-check-label">
          <input
            type="checkbox"
            checked={includeDemo}
            onChange={(e) => setIncludeDemo(e.target.checked)}
          />
          <span>Include illustrative edge-case records ([ILLUSTRATIVE])</span>
        </label>
      </div>

      {results.length === 0 ? (
        <div className="ufg-mt-md">
          <EmptyState
            title="No matching sources found"
            message="Try adjusting your search keywords or resetting the status and tier filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
            compact
          />
        </div>
      ) : (
        <ul className="ufg-source-list ufg-mt-md">
          {results.map((src) => (
            <li key={src.id} className="ufg-entry-card">
              <div className="ufg-badges-row">
                <StatusBadge state={src.evaluated.state} label={src.evaluated.badgeText} />
                {src.evaluated.isDemo && (
                  <StatusBadge state="illustrative" label="[ILLUSTRATIVE]" />
                )}
                <span className="ufg-tag">{src.tier.toUpperCase()}</span>
              </div>
              <h3 className="ufg-source-title">{src.title}</h3>
              <p className="ufg-entry-meta">
                <strong>Authority:</strong> {src.authority} | <strong>Geography:</strong>{' '}
                {src.geography} | <strong>Last verified:</strong> {src.lastVerifiedAt}
                {src.evaluated.ageDays !== null ? ` (${src.evaluated.ageDays}d ago)` : ''}
              </p>
              <p>{src.covers}</p>
              <p className="ufg-entry-meta">
                <strong>Fee:</strong> {src.feeNote} | <strong>Deadline/SLA:</strong>{' '}
                {src.deadlineNote}
              </p>
              {src.evaluated.warnings.length > 0 && (
                <ul className="ufg-warn-list">
                  {src.evaluated.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              )}
              {src.evaluated.safeUrl && (
                <p className="ufg-mt-xs">
                  <a href={src.evaluated.safeUrl} target="_blank" rel="noopener noreferrer">
                    Open official source ({src.evaluated.safeUrl})
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CorrectionReportPanel({ referenceDate = DEFAULT_REFERENCE_DATE, onDownloadDraft }) {
  const [form, setForm] = useState({
    issueType: 'outdated_url',
    geography: '',
    officialUrl: '',
    summary: '',
  });
  const [result, setResult] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const built = buildCorrectionDraft(form, referenceDate);
    setResult(built);
  };

  return (
    <section className="ufg-card" aria-labelledby="ufg-corr-heading">
      <h2 id="ufg-corr-heading">Report Outdated, Missing, or Conflicting Information</h2>
      <p className="ufg-muted">
        Generate a sanitized, unsent JSON draft locally to submit as a GitHub issue or maintainer
        update. Nothing is sent from this browser, and personal data is blocked before generation.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        {result && !result.ok && (
          <div className="ufg-banner ufg-banner--warning" role="alert">
            <strong>Could not generate draft:</strong>
            <ul className="ufg-list-tight">
              {result.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {result && result.ok && (
          <div className="ufg-banner ufg-banner--success" role="status">
            <strong>Local draft ready (not sent).</strong> Review and copy or download the JSON below.
          </div>
        )}

        <div className="ufg-grid ufg-grid--2">
          <div className="ufg-field">
            <label htmlFor="ufg-corr-type">Type of update or gap *</label>
            <select
              id="ufg-corr-type"
              value={form.issueType}
              onChange={(e) => setForm((prev) => ({ ...prev, issueType: e.target.value }))}
            >
              {ALLOWED_CORRECTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {CORRECTION_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="ufg-field">
            <label htmlFor="ufg-corr-geo">Affected State / UT / District / City *</label>
            <input
              id="ufg-corr-geo"
              type="text"
              placeholder="e.g., Karnataka — Bengaluru"
              value={form.geography}
              onChange={(e) => setForm((prev) => ({ ...prev, geography: e.target.value }))}
              aria-invalid={Boolean(result?.fieldErrors?.geography)}
            />
          </div>
        </div>

        <div className="ufg-field ufg-mt-sm">
          <label htmlFor="ufg-corr-url">Optional official HTTPS URL (.gov.in / .nic.in)</label>
          <input
            id="ufg-corr-url"
            type="url"
            placeholder="https://example.gov.in/"
            value={form.officialUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, officialUrl: e.target.value }))}
            aria-invalid={Boolean(result?.fieldErrors?.officialUrl)}
          />
        </div>

        <div className="ufg-field ufg-mt-sm">
          <label htmlFor="ufg-corr-summary">Summary of correction (15–1000 chars, no PII) *</label>
          <textarea
            id="ufg-corr-summary"
            rows={4}
            placeholder="Describe what changed, which source conflicts, or which deadline/helpline needs re-verification."
            value={form.summary}
            onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
            aria-invalid={Boolean(result?.fieldErrors?.summary)}
          />
        </div>

        <div className="ufg-actions-row">
          <button type="submit" className="ufg-btn ufg-btn--primary">
            Generate local correction draft
          </button>
          {result?.ok && (
            <button
              type="button"
              className="ufg-btn ufg-btn--secondary"
              onClick={() => onDownloadDraft(result.draftJson)}
            >
              Download JSON draft
            </button>
          )}
        </div>
      </form>

      {result?.ok && (
        <pre className="ufg-pre ufg-mt-md" tabIndex={0}>
          {result.draftJson}
        </pre>
      )}
    </section>
  );
}

export function GlossaryPanel({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  return (
    <section className="ufg-card" aria-labelledby="ufg-glossary-heading">
      <h2 id="ufg-glossary-heading">Plain-Language Civic & Monsoon Glossary</h2>
      <dl className="ufg-glossary">
        {GLOSSARY_TERMS.map((item) => {
          const src = OFFICIAL_SOURCES.find((s) => s.id === item.sourceId);
          const evaluated = src ? evaluateSourceStatus(src, referenceDate) : null;
          return (
            <div key={item.term} className="ufg-entry-card">
              <dt className="ufg-glossary__term">{item.term}</dt>
              <dd className="ufg-glossary__def">
                <p>{item.plain}</p>
                {src && evaluated?.safeUrl && (
                  <small>
                    Source:{' '}
                    <a href={evaluated.safeUrl} target="_blank" rel="noopener noreferrer">
                      {src.authority}
                    </a>{' '}
                    ({evaluated.badgeText}, verified {src.lastVerifiedAt})
                  </small>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
