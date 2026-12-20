import { useState } from 'react';
import { MessageSquareWarning, Send } from 'lucide-react';
import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions';
import { OBSERVATION_KINDS } from '../../data/fareRevisionContract';
import { validateMismatchSubmission } from '../../services/fareRevisionExplainerService';
import { FARE_REVISION_RECORDS } from '../../data/fareRevisionRecords';

export default function MismatchReportFormPanel({
  selectedRecord,
  isOnline = true,
  records = FARE_REVISION_RECORDS,
}) {
  const [form, setForm] = useState({
    observationKind: 'fare_overcharge_mismatch',
    state: selectedRecord?.geography?.state || 'Delhi',
    city: selectedRecord?.geography?.city || '',
    routeOrZoneLabel: selectedRecord?.geography?.zoneOrCorridor || '',
    observedDetail: '',
    officialSourceUrl: '',
    sourceDate: '',
    effectiveDate: '',
    website_trap: '',
  });
  const [status, setStatus] = useState({ loading: false, error: '', message: '' });
  const [sessionSubmissions, setSessionSubmissions] = useState([]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      recordId: selectedRecord?.id || 'coverage-gap',
      authorityId: selectedRecord?.authority?.id || 'other-unlisted',
    };

    const validation = validateMismatchSubmission(payload, records);
    if (!validation.valid) {
      setStatus({ loading: false, error: validation.errors.join(' '), message: '' });
      return;
    }

    if (!isOnline) {
      setStatus({
        loading: false,
        error: 'You are currently offline. Mismatch submissions require an active connection and cannot be sent offline.',
        message: '',
      });
      return;
    }

    setStatus({ loading: true, error: '', message: '' });
    try {
      const response = await fetch('/api/fare-revision-explainer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.details?.join(' ') || result.error || 'Submission failed.');
      }
      setSessionSubmissions((prev) => [
        {
          id: result.id || `local-${Date.now()}`,
          observationKind: payload.observationKind,
          routeOrZoneLabel: payload.routeOrZoneLabel,
          observedDetail: payload.observedDetail,
          reviewStatus: 'pending_review',
          publishedToOfficialCatalog: false,
          submittedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setForm((prev) => ({
        ...prev,
        observedDetail: '',
        officialSourceUrl: '',
        sourceDate: '',
        effectiveDate: '',
        website_trap: '',
      }));
      setStatus({
        loading: false,
        error: '',
        message: result.message || 'Submitted for human review. Kept separate from official fare records.',
      });
    } catch (err) {
      setStatus({ loading: false, error: err.message, message: '' });
    }
  };

  return (
    <section className="fre-panel" aria-labelledby="fre-report-heading">
      <div className="fre-panel-header">
        <h3 id="fre-report-heading" className="fre-panel-title-inline">
          <MessageSquareWarning size={18} aria-hidden="true" />
          <span>Passenger Mismatch Report &amp; Source Correction (Human-Reviewed)</span>
        </h3>
      </div>
      <p className="fre-panel-desc">
        <strong>Official vs. User-Submitted Boundary:</strong> Submissions enter a human-review queue and are never automatically published into official fare tables. Do not include credentials, pass numbers, phone numbers, emails, or Aadhaar/PAN.
      </p>

      <form className="fre-report-form" onSubmit={handleSubmit}>
        <div className="fre-form-grid">
          <label className="fre-field">
            <span>Observation / Correction Type</span>
            <select
              value={form.observationKind}
              onChange={(e) => setForm({ ...form, observationKind: e.target.value })}
            >
              {OBSERVATION_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>

          <label className="fre-field">
            <span>State / Union Territory</span>
            <select
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            >
              {INDIAN_STATES_AND_UTS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="fre-field">
            <span>City / District</span>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g., Bengaluru"
            />
          </label>

          <label className="fre-field">
            <span>Route / Corridor / Zone Label</span>
            <input
              type="text"
              required
              value={form.routeOrZoneLabel}
              onChange={(e) => setForm({ ...form, routeOrZoneLabel: e.target.value })}
              placeholder="e.g., Route 500D Stage 3"
            />
          </label>
        </div>

        <label className="fre-field">
          <span>Observed Mismatch or Source Change Details (min 15 chars, no PII)</span>
          <textarea
            rows={3}
            required
            minLength={15}
            maxLength={1000}
            value={form.observedDetail}
            onChange={(e) => setForm({ ...form, observedDetail: e.target.value })}
            placeholder="Describe the fare discrepancy, concession refusal, or new circular reference without personal identifiers."
          />
        </label>

        <div className="fre-form-grid">
          <label className="fre-field">
            <span>Official Source URL (required for source corrections)</span>
            <input
              type="url"
              value={form.officialSourceUrl}
              onChange={(e) => setForm({ ...form, officialSourceUrl: e.target.value })}
              placeholder="https://..."
            />
          </label>
          <label className="fre-field">
            <span>Source Publication Date</span>
            <input
              type="date"
              value={form.sourceDate}
              onChange={(e) => setForm({ ...form, sourceDate: e.target.value })}
            />
          </label>
          <label className="fre-field">
            <span>Effective Date (if stated)</span>
            <input
              type="date"
              value={form.effectiveDate}
              onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
            />
          </label>
        </div>

        <label className="fre-honeypot" aria-hidden="true">
          Leave this field empty
          <input
            tabIndex={-1}
            autoComplete="off"
            value={form.website_trap}
            onChange={(e) => setForm({ ...form, website_trap: e.target.value })}
          />
        </label>

        <button type="submit" className="fre-btn fre-btn-primary" disabled={status.loading}>
          <Send size={14} aria-hidden="true" />
          <span>{status.loading ? 'Submitting…' : 'Submit for Human Review'}</span>
        </button>

        {status.message && (
          <p className="fre-status-note" role="status">
            {status.message}
          </p>
        )}
        {status.error && (
          <p className="fre-error-banner" role="alert">
            {status.error}
          </p>
        )}
      </form>

      {sessionSubmissions.length > 0 && (
        <div className="fre-session-observations" aria-label="Your unverified observations awaiting review">
          <h4>Unverified Observations Submitted in This Session</h4>
          <ul>
            {sessionSubmissions.map((obs) => (
              <li key={obs.id}>
                <span className="fre-pill fre-pill-unverified">Pending Human Review · Not Official</span>{' '}
                <strong>{obs.routeOrZoneLabel}</strong>: {obs.observedDetail}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
