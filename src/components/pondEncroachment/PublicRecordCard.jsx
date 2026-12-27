import { useState } from 'react';
import { ExternalLink, Flag, History } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { FreshnessBadge, JurisdictionBadge, OriginBadge } from './PondBadges.jsx';

export default function PublicRecordCard({ record, freshness, onFlagIssue, lowBandwidth = false }) {
  const [showHistory, setShowHistory] = useState(false);
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [flagType, setFlagType] = useState('stale');
  const [flagNote, setFlagNote] = useState('');
  const [flagMessage, setFlagMessage] = useState('');

  const safeUrl = safeHttpUrl(record.sourceUrl);
  const history = Array.isArray(record.versionHistory) ? record.versionHistory : [];

  const handleFlagSubmit = (e) => {
    e.preventDefault();
    if (!onFlagIssue) return;
    const res = onFlagIssue(record.recordId, { issueType: flagType, note: flagNote });
    if (res?.ok) {
      setFlagMessage('Flag recorded for reviewer attention (does not alter official status).');
      setFlagNote('');
      setShowFlagForm(false);
    } else {
      setFlagMessage(res?.error || res?.reason || 'Sign in or provide a short factual reason to flag this record.');
    }
  };

  return (
    <article
      className="chs-pond-card"
      aria-labelledby={`pond-rec-title-${record.recordId}`}
      data-status={freshness.status}
    >
      <div className="chs-pond-card-head">
        <div className="chs-pond-badge-row">
          <JurisdictionBadge tierId={record.jurisdictionTier} />
          <FreshnessBadge status={freshness.status} />
          <OriginBadge origin={record.origin} />
          {record.isSynthetic && (
            <span className="chs-pond-badge chs-pond-status-neutral">
              Illustrative synthetic sample
            </span>
          )}
        </div>
        <h3 id={`pond-rec-title-${record.recordId}`} className="chs-pond-card-title">
          {record.title}
        </h3>
      </div>

      <dl className="chs-pond-meta-grid">
        <div>
          <dt>Issuing authority</dt>
          <dd>{record.issuingAuthority}</dd>
        </div>
        <div>
          <dt>Jurisdiction boundary</dt>
          <dd>{record.jurisdictionLabel}</dd>
        </div>
        <div>
          <dt>Published / effective date</dt>
          <dd>{record.effectiveDate || record.publicationDate || 'Not specified'}</dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>
            {record.lastVerifiedAt || 'Not verified'}
            {freshness.daysSinceVerification !== null && (
              <span> ({freshness.daysSinceVerification} day(s) ago)</span>
            )}
          </dd>
        </div>
      </dl>

      {!lowBandwidth && <p className="chs-pond-card-summary">{record.summary}</p>}

      {freshness.reason && (
        <p className="chs-pond-freshness-note">
          <strong>Status detail:</strong> {freshness.reason}
        </p>
      )}

      {record.caveat && (
        <p className="chs-pond-caveat">
          <strong>Important caveat:</strong> {record.caveat}
        </p>
      )}

      {record.flaggedForReview && (
        <p className="chs-pond-flag-banner" role="status">
          Flagged for editorial review — verify directly on the official authority website.
        </p>
      )}

      <div className="chs-pond-card-actions">
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="chs-pond-btn chs-pond-btn-secondary"
          >
            <ExternalLink size={15} aria-hidden="true" /> Open official source
          </a>
        ) : (
          <span className="chs-pond-badge chs-pond-status-danger">Source URL unavailable</span>
        )}

        <button
          type="button"
          className="chs-pond-btn chs-pond-btn-ghost"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((prev) => !prev)}
        >
          <History size={15} aria-hidden="true" /> Amendment history ({history.length})
        </button>

        {onFlagIssue && (
          <button
            type="button"
            className="chs-pond-btn chs-pond-btn-ghost"
            aria-expanded={showFlagForm}
            onClick={() => setShowFlagForm((prev) => !prev)}
          >
            <Flag size={15} aria-hidden="true" /> Flag issue
          </button>
        )}
      </div>

      {showHistory && (
        <div className="chs-pond-history-box">
          <h4>Preserved Version &amp; Amendment History (v{record.version || 1})</h4>
          {history.length === 0 ? (
            <p>No prior amendments recorded.</p>
          ) : (
            <ol>
              {history.map((entry) => (
                <li key={`${record.recordId}-v${entry.version}-${entry.updatedAt}`}>
                  <strong>v{entry.version}</strong> ({entry.updatedAt}, status: <em>{entry.status}</em>) — {entry.summary}
                  {entry.changedBy ? ` [${entry.changedBy}]` : ''}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {showFlagForm && (
        <form onSubmit={handleFlagSubmit} className="chs-pond-inline-form">
          <div className="chs-pond-form-row">
            <div>
              <label htmlFor={`flag-type-${record.recordId}`}>Issue type</label>
              <select
                id={`flag-type-${record.recordId}`}
                value={flagType}
                onChange={(e) => setFlagType(e.target.value)}
              >
                <option value="stale">Stale / outdated source</option>
                <option value="conflicting">Conflicting information</option>
                <option value="unavailable">Broken / unavailable link</option>
                <option value="incomplete">Missing authority or dates</option>
                <option value="superseded">Superseded by newer notice</option>
              </select>
            </div>
            <div className="chs-pond-grow">
              <label htmlFor={`flag-note-${record.recordId}`}>Short factual reason (no PII)</label>
              <input
                id={`flag-note-${record.recordId}`}
                type="text"
                value={flagNote}
                onChange={(e) => setFlagNote(e.target.value)}
                placeholder="Describe what needs re-verification..."
                required
              />
            </div>
          </div>
          <button type="submit" className="chs-pond-btn chs-pond-btn-primary">
            Submit review flag
          </button>
        </form>
      )}

      {flagMessage && (
        <p className="chs-pond-feedback" role="status" aria-live="polite">
          {flagMessage}
        </p>
      )}
    </article>
  );
}
