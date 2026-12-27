import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_POND_REFERENCE_DATE,
  JURISDICTION_TIERS,
  OBSERVATION_CATEGORIES,
  ORIGIN_TYPES,
  buildEvidenceChronology,
  isDuplicateObservation,
  validateObservationInput,
} from '../../services/communityPondEncroachmentService.js';
import { FreshnessBadge, JurisdictionBadge, OriginBadge } from './PondBadges.jsx';

export default function EvidenceChronologyPanel({
  selectedJurisdiction,
  observations,
  officialRecords,
  onAddObservation,
  onRemoveObservation,
}) {
  const [observedDate, setObservedDate] = useState(DEFAULT_POND_REFERENCE_DATE);
  const [category, setCategory] = useState('boundary_change');
  const [generalLocation, setGeneralLocation] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const scopedObservations = observations.filter(
    (o) => !o.jurisdictionTier || o.jurisdictionTier === selectedJurisdiction
  );
  const scopedRecords = officialRecords.filter((r) => r.jurisdictionTier === selectedJurisdiction);
  const timeline = buildEvidenceChronology(scopedObservations, scopedRecords);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrors([]);
    setStatusMsg('');

    const candidate = {
      observedDate,
      category,
      jurisdictionTier: selectedJurisdiction,
      generalLocation,
      evidenceRef,
      note,
    };

    const validation = validateObservationInput(candidate, DEFAULT_POND_REFERENCE_DATE);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (isDuplicateObservation(observations, validation.sanitized)) {
      setErrors([
        'A very similar observation for the same date and category is already in your chronology.',
      ]);
      return;
    }

    onAddObservation({
      ...validation.sanitized,
      observationId: `obs-${Date.now()}`,
      isSynthetic: false,
      createdAt: new Date().toISOString(),
    });
    setGeneralLocation('');
    setEvidenceRef('');
    setNote('');
    setStatusMsg(
      'Added as a user-entered observation. It is NOT treated as official case status.'
    );
  };

  return (
    <section aria-labelledby="pond-chronology-heading" className="chs-pond-section">
      <div className="chs-pond-section-head">
        <h2 id="pond-chronology-heading">Dated Evidence Chronology</h2>
        <p>
          User-entered observations are visually separated from source-linked official public records so personal notes are never presented as official case status.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="chs-pond-card chs-pond-form" noValidate>
        <h3>Add a Dated User Observation (Optional)</h3>
        <p className="chs-pond-hint">
          Do NOT enter Aadhaar, PAN, OTPs, passwords, phone numbers, email addresses, bank details, or exact sensitive GPS coordinates. Keep raw photos stored locally on your own device.
        </p>

        {errors.length > 0 && (
          <div className="chs-pond-banner chs-pond-banner-danger" role="alert">
            <ul>
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {statusMsg && (
          <div className="chs-pond-banner chs-pond-banner-success" role="status" aria-live="polite">
            {statusMsg}
          </div>
        )}

        <div className="chs-pond-form-grid">
          <div>
            <label htmlFor="obs-date">Observation date</label>
            <input
              id="obs-date"
              type="date"
              value={observedDate}
              max={DEFAULT_POND_REFERENCE_DATE}
              onChange={(e) => setObservedDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="obs-category">Category</label>
            <select
              id="obs-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {OBSERVATION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="obs-location">General location / ward (no exact GPS)</label>
            <input
              id="obs-location"
              type="text"
              value={generalLocation}
              onChange={(e) => setGeneralLocation(e.target.value)}
              placeholder="e.g., Ward 14, north bund area"
            />
          </div>
          <div>
            <label htmlFor="obs-ref">Local evidence label / masked ref (optional)</label>
            <input
              id="obs-ref"
              type="text"
              value={evidenceRef}
              onChange={(e) => setEvidenceRef(e.target.value)}
              placeholder="e.g., photo-set-02 or ack-masked"
            />
          </div>
        </div>

        <div className="chs-pond-field">
          <label htmlFor="obs-note">Neutral factual observation (min 10 characters)</label>
          <textarea
            id="obs-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Describe what you observed and when, without accusing named individuals or asserting legal conclusions."
            required
          />
        </div>

        <div className="chs-pond-form-footer">
          <span className="chs-pond-hint">
            Active authority scope:{' '}
            <strong>
              {JURISDICTION_TIERS.find((t) => t.id === selectedJurisdiction)?.label}
            </strong>
          </span>
          <button type="submit" className="chs-pond-btn chs-pond-btn-primary">
            <Plus size={16} aria-hidden="true" /> Add user observation
          </button>
        </div>
      </form>

      <div className="chs-pond-timeline">
        <h3>Combined Timeline ({timeline.length} entries)</h3>
        {timeline.length === 0 ? (
          <div className="chs-pond-empty">
            <p>No observations or official records yet for this authority boundary.</p>
          </div>
        ) : (
          <ol className="chs-pond-timeline-list">
            {timeline.map((item) => {
              const isUserNote = item.origin === ORIGIN_TYPES.USER_NOTE;
              return (
                <li
                  key={item.id}
                  className={`chs-pond-timeline-item ${isUserNote ? 'is-user-note' : 'is-official'}`}
                >
                  <div className="chs-pond-badge-row">
                    <span className="chs-pond-date">{item.date || 'Date unspecified'}</span>
                    <OriginBadge origin={item.origin} />
                    <JurisdictionBadge tierId={item.jurisdictionTier} />
                    {!isUserNote && <FreshnessBadge status={item.verificationStatus} />}
                    {item.isSynthetic && (
                      <span className="chs-pond-badge chs-pond-status-neutral">
                        Illustrative sample
                      </span>
                    )}
                  </div>
                  <h4>{item.title}</h4>
                  <p>{item.detail}</p>
                  {item.location && (
                    <p className="chs-pond-meta-line">
                      <strong>General location:</strong> {item.location}
                    </p>
                  )}
                  {item.evidenceRef && (
                    <p className="chs-pond-meta-line">
                      <strong>Evidence ref:</strong> <code>{item.evidenceRef}</code>
                    </p>
                  )}
                  {isUserNote && onRemoveObservation && (
                    <button
                      type="button"
                      className="chs-pond-btn chs-pond-btn-ghost chs-pond-btn-sm"
                      onClick={() => onRemoveObservation(item.id)}
                      aria-label={`Remove observation from ${item.date}`}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Remove note
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
