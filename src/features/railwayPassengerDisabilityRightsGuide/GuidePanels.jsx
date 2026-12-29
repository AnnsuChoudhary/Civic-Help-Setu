import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  ACCESSIBLE_CONTACTS,
  ASSISTANCE_CHECKLIST_ITEMS,
  CARD_VALIDITY_GUIDE,
  COMPANION_CONCESSION_CATEGORIES,
  GAP_TOPIC_OPTIONS,
  JURISDICTION_PROFILES,
  OFFICIAL_SOURCES,
  POLICY_VS_STATION_MATRIX,
  RAIL_CLASS_MIN_CHARGES,
  TDR_RULES_SUMMARY,
} from './catalog.js';
import {
  buildAssistancePlan,
  buildFollowUpCsv,
  buildGapReportDraft,
  buildPrivacySafeDraft,
  buildRedactedExportJson,
  evaluateRefundAndTdrGuidance,
  filterOfficialSources,
  getSourcesByIds,
} from './engine.js';
import { detectSensitiveSignals, redactGuideText } from './privacy.js';
import {
  ALLOWED_FOLLOW_UP_STAGES,
  DEFAULT_REFERENCE_DATE,
  validateFollowUpEntry,
} from './schema.js';
import { RAILWAY_GLOSSARY } from './translations.js';

export function StatusBadge({ status = 'verified', label = '' }) {
  const safeStatus = ['verified', 'stale', 'expired', 'conflicting', 'unavailable'].includes(status)
    ? status
    : 'unavailable';
  const fallback = {
    verified: 'Verified',
    stale: 'Stale',
    expired: 'Expired',
    conflicting: 'Conflicting',
    unavailable: 'Unavailable',
  }[safeStatus];
  return (
    <span className={`rpr-badge rpr-badge--${safeStatus}`}>
      {label || fallback}
    </span>
  );
}

export function SourceLinksRow({ sourceIds = [], referenceDate = DEFAULT_REFERENCE_DATE }) {
  const sources = useMemo(
    () => getSourcesByIds(sourceIds, referenceDate),
    [sourceIds, referenceDate],
  );
  if (sources.length === 0) return null;
  return (
    <div className="rpr-source-row">
      <strong className="rpr-source-row__label">Sources &amp; verification:</strong>
      <ul className="rpr-source-chips">
        {sources.map((src) => (
          <li key={src.id} className="rpr-source-chip">
            <StatusBadge status={src.freshness.status} label={src.freshness.badgeLabel} />{' '}
            {src.safeUrl ? (
              <a href={src.safeUrl} target="_blank" rel="noopener noreferrer">
                {src.title}
              </a>
            ) : (
              <span>{src.title} (no verified live URL)</span>
            )}{' '}
            <span className="rpr-meta">
              [{src.jurisdiction.replace(/_/g, ' ')} ·{' '}
              {src.lastVerifiedDate ? `checked ${src.lastVerifiedDate}` : 'date not verified'}]
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SensitiveWarningBanner({ text = '' }) {
  const signals = useMemo(() => detectSensitiveSignals(text), [text]);
  if (signals.length === 0) return null;
  return (
    <div className="rpr-banner rpr-banner--warning" role="alert">
      <strong>Privacy guard triggered ({signals.join(', ')}):</strong>{' '}
      Sensitive personal or booking data was detected. It will be automatically redacted before saving locally, exporting, or generating drafts. Do not enter PNR, UDID, diagnoses, Aadhaar/PAN, passwords, or OTPs.
    </div>
  );
}

export function AssistancePolicyPanel({
  draft,
  onUpdateDraft,
  referenceDate = DEFAULT_REFERENCE_DATE,
  announce,
}) {
  const [planResult, setPlanResult] = useState(null);

  const toggleNeed = (id) => {
    const current = Array.isArray(draft.needs) ? draft.needs : [];
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    onUpdateDraft({ needs: next });
  };

  const toggleChecklist = (id) => {
    const current = Array.isArray(draft.checkedIds) ? draft.checkedIds : [];
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    onUpdateDraft({ checkedIds: next });
  };

  const handleBuildPlan = (event) => {
    event.preventDefault();
    const res = buildAssistancePlan(draft, referenceDate);
    setPlanResult(res);
    if (res.ok) {
      announce(
        res.covered
          ? 'Assistance preparation plan generated. Station-level availability still requires direct confirmation.'
          : 'Selected jurisdiction is outside Indian Railways scope.',
      );
    } else {
      announce('Please fix the highlighted planner fields.');
    }
  };

  return (
    <section aria-labelledby="rpr-assistance-heading">
      <h2 id="rpr-assistance-heading" className="rpr-section-title">
        Assistance Requests &amp; Policy vs. Station-Level Availability
      </h2>
      <p className="rpr-lead">
        Indian Railways publishes national accessibility policies, but actual wheelchair stock, BOV fees, lift uptime, and attendant availability vary by station and are NOT guaranteed live.
      </p>

      <form className="rpr-card" onSubmit={handleBuildPlan} noValidate>
        <div className="rpr-grid rpr-grid--2">
          <div className="rpr-field">
            <label htmlFor="rpr-jurisdiction">Rail Jurisdiction</label>
            <select
              id="rpr-jurisdiction"
              value={draft.jurisdiction}
              onChange={(e) => onUpdateDraft({ jurisdiction: e.target.value })}
              aria-invalid={Boolean(planResult?.errors?.jurisdiction)}
              aria-describedby={planResult?.errors?.jurisdiction ? 'rpr-err-jurisdiction' : undefined}
            >
              {JURISDICTION_PROFILES.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.label}
                </option>
              ))}
            </select>
            {planResult?.errors?.jurisdiction && (
              <span id="rpr-err-jurisdiction" className="rpr-error" role="alert">
                {planResult.errors.jurisdiction}
              </span>
            )}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ticket-channel">Booking Channel</label>
            <select
              id="rpr-ticket-channel"
              value={draft.ticketChannel}
              onChange={(e) => onUpdateDraft({ ticketChannel: e.target.value })}
            >
              <option value="e_ticket">IRCTC E-Ticket (Online / App)</option>
              <option value="counter_ticket">PRS Counter Ticket (Physical Window)</option>
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-journey-date">Planned Journey Date (Optional, YYYY-MM-DD)</label>
            <input
              id="rpr-journey-date"
              type="date"
              value={draft.journeyDate}
              onChange={(e) => onUpdateDraft({ journeyDate: e.target.value })}
              aria-invalid={Boolean(planResult?.errors?.journeyDate)}
            />
            {planResult?.errors?.journeyDate && (
              <span className="rpr-error" role="alert">{planResult.errors.journeyDate}</span>
            )}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-station-note">Station Names Only (No PNR / IDs)</label>
            <input
              id="rpr-station-note"
              type="text"
              placeholder="e.g., Pune Jn to Dadar (Central Railway)"
              value={draft.stationNote}
              onChange={(e) => onUpdateDraft({ stationNote: e.target.value })}
            />
          </div>
        </div>

        <SensitiveWarningBanner text={draft.stationNote} />

        <fieldset className="rpr-fieldset">
          <legend>Select assistance or accessible facilities to check</legend>
          <div className="rpr-checkbox-grid">
            {POLICY_VS_STATION_MATRIX.map((service) => (
              <label key={service.id} className="rpr-check-item">
                <input
                  type="checkbox"
                  checked={draft.needs.includes(service.id)}
                  onChange={() => toggleNeed(service.id)}
                />
                <span>{service.serviceName}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rpr-grid rpr-grid--2">
          <label className="rpr-check-item">
            <input
              type="checkbox"
              checked={draft.travellingWithEscort}
              onChange={(e) => onUpdateDraft({ travellingWithEscort: e.target.checked })}
            />
            <span>Planning to travel with a companion / escort</span>
          </label>

          {draft.travellingWithEscort && (
            <div className="rpr-field">
              <label htmlFor="rpr-concession-cat">Published Reference Category (Non-Medical)</label>
              <select
                id="rpr-concession-cat"
                value={draft.concessionCategoryId}
                onChange={(e) => onUpdateDraft({ concessionCategoryId: e.target.value })}
              >
                {COMPANION_CONCESSION_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.title}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button type="submit" className="rpr-btn rpr-btn--primary">
          Build Assistance Checklist Plan
        </button>
      </form>

      {planResult?.ok && (
        <div className="rpr-card rpr-card--highlight" role="region" aria-live="polite" aria-label="Generated assistance plan">
          <h3>Generated Preparation Plan</h3>
          {!planResult.covered ? (
            <div className="rpr-banner rpr-banner--warning">
              <strong>Outside Indian Railways Scope:</strong> {planResult.nonScopeNotice}
            </div>
          ) : (
            <>
              <div className="rpr-split">
                <div className="rpr-panel-box">
                  <h4>National Policy (Rule Level)</h4>
                  <ul className="rpr-list">
                    {planResult.nationalPolicyItems.map((item) => (
                      <li key={item.id}>
                        <strong>{item.serviceName}:</strong> {item.policyLevel}{' '}
                        <span className="rpr-meta">Fee rule: {item.feeStatus}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rpr-panel-box rpr-panel-box--warn">
                  <h4>Station-Level Availability (Must Verify Locally)</h4>
                  <ul className="rpr-list">
                    {planResult.stationAvailabilityChecks.map((item) => (
                      <li key={item.id}>
                        <strong>{item.serviceName}</strong> ({item.stationNote}):{' '}
                        <StatusBadge status="unavailable" label="Not Verified Live" />{' '}
                        {item.stationAvailability} <em>How to confirm:</em> {item.howToConfirm}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p><strong>Companion / Escort Note:</strong> {planResult.companionConcessionNote}</p>
              <p><strong>Booking Channel Guidance:</strong> {planResult.bookingChannelTip}</p>
              <p className="rpr-meta">
                Safeguards: Independent guide · Not affiliated with Indian Railways · Does not book wheelchairs, verify medical eligibility, or guarantee availability.
              </p>
            </>
          )}
        </div>
      )}

      <div className="rpr-card">
        <h3>Full Policy vs. Station-Level Availability Matrix</h3>
        <div className="rpr-table-wrap">
          <table className="rpr-table">
            <thead>
              <tr>
                <th>Facility / Assistance</th>
                <th>National Policy</th>
                <th>Station-Level Reality (Separate)</th>
                <th>Fee / Deposit Status</th>
              </tr>
            </thead>
            <tbody>
              {POLICY_VS_STATION_MATRIX.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.serviceName}</strong></td>
                  <td>
                    {row.policyLevel}
                    <SourceLinksRow sourceIds={row.sourceIds} referenceDate={referenceDate} />
                  </td>
                  <td>
                    <StatusBadge status="unavailable" label="Confirm Locally" />{' '}
                    {row.stationAvailability}
                    <br />
                    <small><strong>Confirm via:</strong> {row.howToConfirm}</small>
                  </td>
                  <td>{row.feeStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rpr-card">
        <h3>Journey Preparation Checklist ({draft.checkedIds.length}/{ASSISTANCE_CHECKLIST_ITEMS.length})</h3>
        <ul className="rpr-checklist">
          {ASSISTANCE_CHECKLIST_ITEMS.map((item) => (
            <li key={item.id}>
              <label className="rpr-check-item">
                <input
                  type="checkbox"
                  checked={draft.checkedIds.includes(item.id)}
                  onChange={() => toggleChecklist(item.id)}
                />
                <span>
                  <span className="rpr-stage-tag">{item.stage}</span> {item.label}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ConcessionsPanel({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  return (
    <section aria-labelledby="rpr-concessions-heading">
      <h2 id="rpr-concessions-heading" className="rpr-section-title">
        Companion / Escort Concessions &amp; Certificate Boundaries
      </h2>
      <div className="rpr-banner rpr-banner--info">
        <strong>Non-Medical Boundary:</strong> This guide does NOT assess medical conditions, calculate disability percentage, or approve eligibility. Published Indian Railways fare concession categories are narrower than the 21 disabilities recognized under the RPwD Act, 2016. Only an authorized Government Medical Practitioner / Medical Board and the DRM Commercial office certify eligibility.
      </div>

      <div className="rpr-grid rpr-grid--2">
        {COMPANION_CONCESSION_CATEGORIES.map((cat) => (
          <article key={cat.id} className="rpr-card">
            <h3>{cat.title}</h3>
            <p><strong>Companion / Escort Rule:</strong> {cat.escortRule}</p>
            <p><strong>Published Class Bands:</strong> {cat.classBands}</p>
            <p className="rpr-meta"><strong>Medical Authority:</strong> {cat.medicalBoundary}</p>
            <SourceLinksRow sourceIds={cat.sourceIds} referenceDate={referenceDate} />
          </article>
        ))}
      </div>

      <div className="rpr-card">
        <h3>Divyangjan Photo ID Card Validity Windows (Reference Summary)</h3>
        <div className="rpr-table-wrap">
          <table className="rpr-table">
            <thead>
              <tr>
                <th>Certificate / Age Group</th>
                <th>Typical Validity</th>
                <th>Renewal / Check Note</th>
              </tr>
            </thead>
            <tbody>
              {CARD_VALIDITY_GUIDE.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.label}</strong></td>
                  <td>{row.validity}</td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLinksRow sourceIds={['src-divyangjan-id', 'src-swavlamban']} referenceDate={referenceDate} />
      </div>
    </section>
  );
}

export function RefundsTdrPanel({
  draft,
  onUpdateDraft,
  referenceDate = DEFAULT_REFERENCE_DATE,
  announce,
}) {
  const [result, setResult] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const res = evaluateRefundAndTdrGuidance(draft, referenceDate);
    setResult(res);
    if (res.ok) {
      announce(
        res.covered
          ? `Indicative refund guidance ready: ${res.statusLabel}. Always defer to official IRCTC or PRS status.`
          : 'Selected jurisdiction is outside Indian Railways refund rules.',
      );
    } else {
      announce('Refund checker has validation errors. Please review highlighted fields.');
    }
  };

  return (
    <section aria-labelledby="rpr-refunds-heading">
      <h2 id="rpr-refunds-heading" className="rpr-section-title">
        Cancellation, Refunds &amp; TDR Rights Checker
      </h2>
      <p className="rpr-lead">
        Explains Indian Railways rules under the Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015 — strictly separate from DGCA airline rules.
      </p>

      <form className="rpr-card" onSubmit={handleSubmit} noValidate>
        <div className="rpr-grid rpr-grid--2">
          <div className="rpr-field">
            <label htmlFor="rpr-ref-jurisdiction">Jurisdiction</label>
            <select
              id="rpr-ref-jurisdiction"
              value={draft.jurisdiction}
              onChange={(e) => onUpdateDraft({ jurisdiction: e.target.value })}
            >
              {JURISDICTION_PROFILES.map((profile) => (
                <option key={profile.id} value={profile.id}>{profile.label}</option>
              ))}
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-channel">Ticket Channel</label>
            <select
              id="rpr-ref-channel"
              value={draft.ticketChannel}
              onChange={(e) => onUpdateDraft({ ticketChannel: e.target.value })}
            >
              <option value="e_ticket">IRCTC E-Ticket (Online)</option>
              <option value="counter_ticket">PRS Counter Ticket (Physical)</option>
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-state">Booking State</label>
            <select
              id="rpr-ref-state"
              value={draft.bookingState}
              onChange={(e) => onUpdateDraft({ bookingState: e.target.value })}
            >
              <option value="confirmed">Confirmed (Regular)</option>
              <option value="tatkal">Confirmed Tatkal</option>
              <option value="rac">RAC (Reservation Against Cancellation)</option>
              <option value="waitlisted">Waitlisted (WL)</option>
              <option value="partially_used">Partially Used Journey</option>
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-reason">Cancellation / Disruption Reason</label>
            <select
              id="rpr-ref-reason"
              value={draft.disruptionReason}
              onChange={(e) => onUpdateDraft({ disruptionReason: e.target.value })}
            >
              <option value="normal_cancel">Passenger-initiated normal cancellation</option>
              <option value="train_cancelled">Train cancelled by Railways</option>
              <option value="train_late_gt_3h">Train running late &gt; 3 hours (not travelled)</option>
              <option value="ac_failure">AC failure during journey</option>
              <option value="lower_class">Forced to travel in lower class</option>
              <option value="partially_confirmed_party">Party ticket partially confirmed / WL (none travelled)</option>
              <option value="accessibility_or_berth_issue">Accessibility / Divyangjan coach or berth failure</option>
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-class">Travel Class</label>
            <select
              id="rpr-ref-class"
              value={draft.railClass}
              onChange={(e) => onUpdateDraft({ railClass: e.target.value })}
            >
              {Object.entries(RAIL_CLASS_MIN_CHARGES).map(([code, info]) => (
                <option key={code} value={code}>{info.label}</option>
              ))}
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-hours">Hours Before Scheduled Departure</label>
            <input
              id="rpr-ref-hours"
              type="number"
              step="0.5"
              value={draft.hoursBeforeDeparture}
              onChange={(e) => onUpdateDraft({ hoursBeforeDeparture: e.target.value })}
              aria-invalid={Boolean(result?.errors?.hoursBeforeDeparture)}
              aria-describedby={result?.errors?.hoursBeforeDeparture ? 'rpr-err-hours' : undefined}
            />
            {result?.errors?.hoursBeforeDeparture && (
              <span id="rpr-err-hours" className="rpr-error" role="alert">
                {result.errors.hoursBeforeDeparture}
              </span>
            )}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-fare">Total Ticket Fare Paid in ₹ (Optional, Indicative Only)</label>
            <input
              id="rpr-ref-fare"
              type="number"
              min="0"
              placeholder="e.g., 1200"
              value={draft.farePaidInr}
              onChange={(e) => onUpdateDraft({ farePaidInr: e.target.value })}
              aria-invalid={Boolean(result?.errors?.farePaidInr)}
            />
            {result?.errors?.farePaidInr && (
              <span className="rpr-error" role="alert">{result.errors.farePaidInr}</span>
            )}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-ref-pax">Passengers on Ticket (1–6)</label>
            <input
              id="rpr-ref-pax"
              type="number"
              min="1"
              max="6"
              value={draft.passengerCount}
              onChange={(e) => onUpdateDraft({ passengerCount: e.target.value })}
              aria-invalid={Boolean(result?.errors?.passengerCount)}
            />
            {result?.errors?.passengerCount && (
              <span className="rpr-error" role="alert">{result.errors.passengerCount}</span>
            )}
          </div>
        </div>

        <label className="rpr-check-item">
          <input
            type="checkbox"
            checked={draft.isConcessionalTicket}
            onChange={(e) => onUpdateDraft({ isConcessionalTicket: e.target.checked })}
          />
          <span>This is a Divyangjan / companion concessional ticket</span>
        </label>

        <button type="submit" className="rpr-btn rpr-btn--primary">
          Check Indicative Refund &amp; TDR Rules
        </button>
      </form>

      {result?.ok && (
        <div className="rpr-card rpr-card--highlight" role="region" aria-live="polite" aria-label="Indicative refund guidance">
          <div className="rpr-banner rpr-banner--info">
            <strong>{result.estimateLabel || 'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS'}</strong>
          </div>
          <h3>{result.statusLabel || result.jurisdiction?.label}</h3>
          <p><strong>Channel Rule:</strong> {result.channelRule}</p>
          <p><strong>Deadline:</strong> {result.deadline}</p>
          <p><strong>Deduction Summary:</strong> {result.deductionSummary}</p>
          {result.tdrAction && <p><strong>Next Action:</strong> {result.tdrAction}</p>}
          {result.requiresCertificate && (
            <div className="rpr-banner rpr-banner--warning">
              <strong>Certificate Required:</strong> Obtain a TTE / Guard / Station Master Certificate (GC/EFT) before leaving the train or station.
            </div>
          )}

          {result.indicativeEstimate && (
            <div className="rpr-panel-box">
              <h4>Indicative Calculation (Excludes GST &amp; Non-Refundable Gateway Fees)</h4>
              <p>
                Fare entered: ₹{result.indicativeEstimate.totalFarePaidInr} ·
                Estimated base deduction ({result.indicativeEstimate.passengerCount} pax): ₹{result.indicativeEstimate.estimatedBaseDeductionInr} ·
                <strong> Indicative refund estimate: ₹{result.indicativeEstimate.estimatedIndicativeRefundInr}</strong>
              </p>
            </div>
          )}

          <div className="rpr-caveats">
            <h4>Caveats &amp; Source Conflicts</h4>
            <ul className="rpr-list">
              {result.conflictsAndCaveats.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
          <SourceLinksRow sourceIds={(result.sources || []).map((s) => s.id)} referenceDate={referenceDate} />
        </div>
      )}

      <div className="rpr-card">
        <h3>Key TDR &amp; Disruption Deadlines Reference</h3>
        <div className="rpr-table-wrap">
          <table className="rpr-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Deadline</th>
                <th>Deduction / Assessment</th>
                <th>GC/EFT Cert?</th>
              </tr>
            </thead>
            <tbody>
              {TDR_RULES_SUMMARY.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.label}</strong></td>
                  <td>{row.deadline}</td>
                  <td>{row.deduction}</td>
                  <td>{row.certificateNeeded ? 'Yes (required)' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function ContactsEscalationPanel({ draft, referenceDate = DEFAULT_REFERENCE_DATE, announce }) {
  const [draftKind, setDraftKind] = useState('assistance_request');
  const [zone, setZone] = useState('');
  const [summary, setSummary] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const previewText = useMemo(
    () =>
      buildPrivacySafeDraft({
        draftKind,
        station: draft.stationNote,
        zone,
        journeyDate: draft.journeyDate,
        ticketChannel: draft.ticketChannel,
        summary,
      }),
    [draftKind, draft.stationNote, zone, draft.journeyDate, draft.ticketChannel, summary],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewText);
      setCopyStatus('Copied redacted draft to clipboard. Nothing was sent anywhere.');
      announce('Redacted draft copied to clipboard.');
    } catch {
      setCopyStatus('Clipboard unavailable — select and copy the text box manually.');
    }
  };

  return (
    <section aria-labelledby="rpr-contacts-heading">
      <h2 id="rpr-contacts-heading" className="rpr-section-title">
        Accessible Contacts, Escalation Ladder &amp; Safe Draft Builder
      </h2>

      <div className="rpr-grid rpr-grid--2">
        {ACCESSIBLE_CONTACTS.map((contact) => (
          <article key={contact.id} className="rpr-card">
            <span className="rpr-stage-tag">{contact.level}</span>
            <h3>{contact.channel}</h3>
            <p><strong>How to reach:</strong> {contact.contact}</p>
            <p><strong>Accessibility note:</strong> {contact.accessibilityNote}</p>
            <p className="rpr-meta"><strong>Handles:</strong> {contact.handles}</p>
            <SourceLinksRow sourceIds={[contact.sourceId]} referenceDate={referenceDate} />
          </article>
        ))}
      </div>

      <div className="rpr-card">
        <h3>Privacy-Safe Request / Escalation Draft Builder</h3>
        <p className="rpr-meta">
          Prepares a local text draft you can copy into RailMadad, an email to DRM/CCM, CPGRAMS, or CCPD. Sensitive fields are automatically redacted.
        </p>
        <div className="rpr-grid rpr-grid--2">
          <div className="rpr-field">
            <label htmlFor="rpr-draft-kind">Draft Type</label>
            <select
              id="rpr-draft-kind"
              value={draftKind}
              onChange={(e) => setDraftKind(e.target.value)}
            >
              <option value="assistance_request">Station Disability Assistance Request</option>
              <option value="refund_grievance">Refund / TDR / Accessibility Escalation</option>
            </select>
          </div>
          <div className="rpr-field">
            <label htmlFor="rpr-draft-zone">Zone / Division (Optional)</label>
            <input
              id="rpr-draft-zone"
              type="text"
              placeholder="e.g., Central Railway / Mumbai Division"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            />
          </div>
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-draft-summary">Non-Sensitive Summary (Do NOT enter PNR, UDID, phone, or diagnosis)</label>
          <textarea
            id="rpr-draft-summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Example: Lift on platform 2 out of service; requesting step-free boarding assistance."
          />
        </div>
        <SensitiveWarningBanner text={`${zone} ${summary}`} />
        <pre className="rpr-pre" aria-label="Privacy-safe draft preview">{previewText}</pre>
        <div className="rpr-actions">
          <button type="button" className="rpr-btn rpr-btn--primary" onClick={handleCopy}>
            Copy Redacted Draft
          </button>
          {copyStatus && <span className="rpr-meta" role="status">{copyStatus}</span>}
        </div>
      </div>
    </section>
  );
}

export function FollowUpPanel({
  draft,
  onUpdateDraft,
  onDownload,
  announce,
}) {
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState('planned');
  const [date, setDate] = useState(DEFAULT_REFERENCE_DATE);
  const [nextActionDate, setNextActionDate] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  const entries = Array.isArray(draft.followUps) ? draft.followUps : [];

  const handleAdd = (event) => {
    event.preventDefault();
    const validation = validateFollowUpEntry({ title, stage, date, nextActionDate });
    if (!validation.valid) {
      setErrors(validation.errors);
      announce('Follow-up entry has validation errors.');
      return;
    }
    const cleanEntry = {
      id: `fu-${Date.now()}-${entries.length + 1}`,
      title: redactGuideText(title, { max: 140, multiline: false }),
      stage,
      date,
      nextActionDate,
      note: redactGuideText(note, { max: 300, multiline: true }),
    };
    onUpdateDraft({ followUps: [cleanEntry, ...entries] });
    setTitle('');
    setNote('');
    setNextActionDate('');
    setErrors({});
    announce('Follow-up entry added locally (redacted).');
  };

  const handleDelete = (id) => {
    onUpdateDraft({ followUps: entries.filter((item) => item.id !== id) });
    announce('Follow-up entry removed.');
  };

  return (
    <section aria-labelledby="rpr-followup-heading">
      <h2 id="rpr-followup-heading" className="rpr-section-title">
        Local Follow-Up Log (No Government Sync)
      </h2>

      <form className="rpr-card" onSubmit={handleAdd} noValidate>
        <div className="rpr-grid rpr-grid--2">
          <div className="rpr-field">
            <label htmlFor="rpr-fu-title">Short Non-Sensitive Label</label>
            <input
              id="rpr-fu-title"
              type="text"
              placeholder="e.g., Called 139 for boarding ramp check"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <span className="rpr-error" role="alert">{errors.title}</span>}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-fu-stage">Stage</label>
            <select id="rpr-fu-stage" value={stage} onChange={(e) => setStage(e.target.value)}>
              {ALLOWED_FOLLOW_UP_STAGES.map((st) => (
                <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-fu-date">Date (YYYY-MM-DD)</label>
            <input
              id="rpr-fu-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={Boolean(errors.date)}
            />
            {errors.date && <span className="rpr-error" role="alert">{errors.date}</span>}
          </div>

          <div className="rpr-field">
            <label htmlFor="rpr-fu-next">Next Follow-Up Date (Optional)</label>
            <input
              id="rpr-fu-next"
              type="date"
              value={nextActionDate}
              onChange={(e) => setNextActionDate(e.target.value)}
            />
          </div>
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-fu-note">Note (auto-redacted; do NOT enter PNR/UDID/phone)</label>
          <textarea
            id="rpr-fu-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <SensitiveWarningBanner text={`${title} ${note}`} />
        <button type="submit" className="rpr-btn rpr-btn--primary">Add Local Log Entry</button>
      </form>

      <div className="rpr-card">
        <div className="rpr-actions rpr-actions--between">
          <h3>Saved Entries ({entries.length})</h3>
          <div className="rpr-actions">
            <button
              type="button"
              className="rpr-btn"
              onClick={() =>
                onDownload(
                  'railway-rights-followups.csv',
                  buildFollowUpCsv(entries),
                  'text/csv;charset=utf-8',
                )
              }
            >
              Export CSV (Safe)
            </button>
            <button
              type="button"
              className="rpr-btn"
              onClick={() =>
                onDownload(
                  'railway-rights-plan.json',
                  buildRedactedExportJson({ followUps: entries, checklistCount: draft.checkedIds.length }),
                  'application/json;charset=utf-8',
                )
              }
            >
              Export JSON (Redacted)
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            title="No follow-up entries yet"
            message="Add a non-sensitive milestone above to track assistance enquiries or refund/TDR steps locally in your browser."
            compact
          />
        ) : (
          <ul className="rpr-list">
            {entries.map((item) => (
              <li key={item.id} className="rpr-followup-row">
                <div>
                  <strong>{item.title}</strong>{' '}
                  <span className="rpr-stage-tag">{item.stage.replace(/_/g, ' ')}</span>
                  <div className="rpr-meta">
                    Date: {item.date}
                    {item.nextActionDate ? ` · Next check: ${item.nextActionDate}` : ''}
                  </div>
                  {item.note && <p>{item.note}</p>}
                </div>
                <button
                  type="button"
                  className="rpr-btn rpr-btn--danger"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Remove entry ${item.title}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate = DEFAULT_REFERENCE_DATE }) {
  const [jurisdiction, setJurisdiction] = useState('all');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterOfficialSources({
        sources: OFFICIAL_SOURCES,
        jurisdiction,
        status,
        query,
        referenceDate,
      }),
    [jurisdiction, status, query, referenceDate],
  );

  const resetFilters = () => {
    setJurisdiction('all');
    setStatus('all');
    setQuery('');
  };

  return (
    <section aria-labelledby="rpr-sources-heading">
      <h2 id="rpr-sources-heading" className="rpr-section-title">
        Official Sources &amp; Transparent Freshness Audit
      </h2>
      <p className="rpr-lead">
        Reference date: <strong>{referenceDate}</strong>. Records older than 180 days, conflicting summaries, expired notices, and unavailable live APIs are explicitly surfaced instead of hidden or invented.
      </p>

      <div className="rpr-card rpr-grid rpr-grid--3">
        <div className="rpr-field">
          <label htmlFor="rpr-src-jurisdiction">Filter by Jurisdiction</label>
          <select
            id="rpr-src-jurisdiction"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
          >
            <option value="all">All jurisdictions</option>
            <option value="indian_railways_national">Indian Railways (National)</option>
            <option value="zonal_divisional_railway">Zonal / Divisional Railway</option>
            <option value="statutory_disability_body">DEPwD / CCPD Statutory</option>
            <option value="consumer_and_administrative">CPGRAMS / Administrative</option>
          </select>
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-src-status">Filter by Status</label>
          <select id="rpr-src-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="stale">Stale (&gt;180d or missing date)</option>
            <option value="conflicting">Conflicting</option>
            <option value="expired">Expired</option>
            <option value="unavailable">Unavailable / Gap</option>
          </select>
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-src-query">Search Sources</label>
          <input
            id="rpr-src-query"
            type="search"
            placeholder="e.g., wheelchair, CCPD, clerkage"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching sources found"
          message="No official source entries match the current filters."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="rpr-grid rpr-grid--2">
          {filtered.map((source) => (
            <article key={source.id} className="rpr-card">
              <div className="rpr-source-head">
                <StatusBadge status={source.freshness.status} label={source.freshness.badgeLabel} />
                <span className="rpr-stage-tag">
                  {source.dataKind === 'illustrative_edge_case' ? 'Illustrative Edge Case' : 'Official Reference'}
                </span>
              </div>
              <h3>{source.title}</h3>
              <p className="rpr-meta">
                <strong>Authority:</strong> {source.authority} · <strong>Jurisdiction:</strong>{' '}
                {source.jurisdiction.replace(/_/g, ' ')}
              </p>
              <p>{source.scope}</p>
              {source.freshness.warning && (
                <p className="rpr-warning-inline"><strong>Note:</strong> {source.freshness.warning}</p>
              )}
              <p className="rpr-meta">
                Last verified: {source.lastVerifiedDate || 'Not verified'}
                {source.expiresOn ? ` · Expired: ${source.expiresOn}` : ''}
              </p>
              {source.safeUrl ? (
                <a href={source.safeUrl} target="_blank" rel="noopener noreferrer" className="rpr-link">
                  Open official link
                </a>
              ) : (
                <span className="rpr-meta">No verified public URL available.</span>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function GapReportPanel({ announce }) {
  const [sourceId, setSourceId] = useState(GAP_TOPIC_OPTIONS[0]?.id || 'src-ir-portal');
  const [issueType, setIssueType] = useState('outdated_rule');
  const [proposedOfficialUrl, setProposedOfficialUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [result, setResult] = useState(null);

  const handleGenerate = (event) => {
    event.preventDefault();
    const res = buildGapReportDraft({ sourceId, issueType, proposedOfficialUrl, summary });
    setResult(res);
    announce(res.ok ? 'Sanitized data-gap report draft generated.' : 'Please fix the highlighted gap-report fields.');
  };

  return (
    <section aria-labelledby="rpr-gap-heading">
      <h2 id="rpr-gap-heading" className="rpr-section-title">
        Report Outdated, Conflicting, or Missing Official Data
      </h2>
      <form className="rpr-card" onSubmit={handleGenerate} noValidate>
        <div className="rpr-grid rpr-grid--2">
          <div className="rpr-field">
            <label htmlFor="rpr-gap-source">Affected Source or Topic</label>
            <select id="rpr-gap-source" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              {GAP_TOPIC_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="rpr-field">
            <label htmlFor="rpr-gap-type">Discrepancy Type</label>
            <select id="rpr-gap-type" value={issueType} onChange={(e) => setIssueType(e.target.value)}>
              <option value="outdated_rule">Outdated rule / amendment</option>
              <option value="broken_link">Broken or moved official link</option>
              <option value="conflicting_info">Conflicting official circular</option>
              <option value="missing_station_info">Missing station-level note</option>
              <option value="translation_issue">Translation / plain-language clarity</option>
            </select>
          </div>
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-gap-url">Proposed Official HTTPS URL (Optional)</label>
          <input
            id="rpr-gap-url"
            type="url"
            placeholder="https://indianrailways.gov.in/..."
            value={proposedOfficialUrl}
            onChange={(e) => setProposedOfficialUrl(e.target.value)}
            aria-invalid={Boolean(result?.errors?.proposedOfficialUrl)}
          />
          {result?.errors?.proposedOfficialUrl && (
            <span className="rpr-error" role="alert">{result.errors.proposedOfficialUrl}</span>
          )}
        </div>
        <div className="rpr-field">
          <label htmlFor="rpr-gap-summary">Description (No personal or booking data)</label>
          <textarea
            id="rpr-gap-summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            aria-invalid={Boolean(result?.errors?.summary)}
          />
          {result?.errors?.summary && (
            <span className="rpr-error" role="alert">{result.errors.summary}</span>
          )}
        </div>
        <SensitiveWarningBanner text={summary} />
        <button type="submit" className="rpr-btn rpr-btn--primary">
          Generate Sanitized Gap Report Draft
        </button>
      </form>

      {result?.ok && (
        <div className="rpr-card rpr-card--highlight" role="status">
          <h3>Generated Contributor Draft (Not Submitted Automatically)</h3>
          <pre className="rpr-pre">{result.markdown}</pre>
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel() {
  return (
    <section aria-labelledby="rpr-glossary-heading">
      <h2 id="rpr-glossary-heading" className="rpr-section-title">
        Plain-Language Railway Accessibility &amp; Refund Glossary
      </h2>
      <div className="rpr-grid rpr-grid--2">
        {RAILWAY_GLOSSARY.map((item) => (
          <article key={item.term} className="rpr-card">
            <h3>{item.term}</h3>
            <p>{item.definition}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
