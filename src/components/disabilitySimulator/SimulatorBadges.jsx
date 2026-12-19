import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';

/**
 * Displays loading, empty, offline, error, or unavailable-content states
 * with proper ARIA roles and recovery actions.
 */
export function SimulatorStateNotice({
  stateKind,
  title,
  message,
  onRetry,
  onReset,
}) {
  if (!stateKind) return null;

  const isError = stateKind === 'error';
  const isOffline = stateKind === 'offline';
  const isLoading = stateKind === 'loading';
  const isUnavailable = stateKind === 'unavailable';

  const Icon = isLoading
    ? Loader2
    : isOffline
      ? WifiOff
      : isError || isUnavailable
        ? AlertTriangle
        : Info;

  return (
    <section
      className={`dbs-state-notice dbs-state-notice--${stateKind}`}
      role={isError || isOffline ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <div className="dbs-state-notice__header">
        <Icon
          size={20}
          aria-hidden="true"
          className={isLoading ? 'dbs-spin-icon' : ''}
        />
        <h2>{title}</h2>
      </div>
      <p>{message}</p>
      <div className="dbs-state-notice__actions">
        {onRetry && (
          <button type="button" className="dbs-btn dbs-btn--secondary" onClick={onRetry}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
        {onReset && (
          <button type="button" className="dbs-btn dbs-btn--secondary" onClick={onReset}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Switch to available jurisdiction</span>
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Displays jurisdiction, effective date, verification provenance, and flags
 * any stale or unverified material.
 */
export function ProvenanceBanner({
  stateRule,
  dataVersion,
  reviewedAt,
  verifiedSources = [],
  userReportedSources = [],
  flaggedSources = [],
  t = (_k, fallback) => fallback,
}) {
  return (
    <section
      className="dbs-panel dbs-provenance-panel"
      aria-labelledby="dbs-provenance-heading"
    >
      <div className="dbs-panel__top">
        <h2 id="dbs-provenance-heading">
          {t('disabilitySimulator.provenanceHeading', 'Jurisdiction, Effective Date & Source Provenance')}
        </h2>
        <span className="dbs-meta-pill">
          Data v{dataVersion || 'unknown'} · Reviewed {reviewedAt || 'unlisted'}
        </span>
      </div>

      {stateRule && (
        <dl className="dbs-provenance-grid">
          <div>
            <dt>Jurisdiction</dt>
            <dd>{stateRule.stateName} ({stateRule.stateCode})</dd>
          </div>
          <div>
            <dt>Effective Date</dt>
            <dd>{stateRule.effectiveDate || 'Not yet verified'}</dd>
          </div>
          <div>
            <dt>Designated Authority</dt>
            <dd>{stateRule.authorityName}</dd>
          </div>
          <div>
            <dt>Availability Status</dt>
            <dd>
              {stateRule.availability === 'available' ? (
                <span className="dbs-badge dbs-badge--verified">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>Configured &amp; Verified Rules</span>
                </span>
              ) : (
                <span className="dbs-badge dbs-badge--warning">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>Unverified / Unavailable State Rules</span>
                </span>
              )}
            </dd>
          </div>
        </dl>
      )}

      {flaggedSources.length > 0 && (
        <div className="dbs-flag-banner" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Stale or Unverified Material Flagged ({flaggedSources.length}):</strong>{' '}
            {flaggedSources
              .map((src) => {
                const reasons = [];
                if (src.provenance?.isUnverified) reasons.push('unverified');
                if (src.provenance?.isStale) reasons.push('stale review date');
                return `${src.title} (${reasons.join(', ')})`;
              })
              .join('; ')}
          </div>
        </div>
      )}

      <div className="dbs-split-sources">
        <div className="dbs-source-column dbs-source-column--verified">
          <h3>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Verified Statutory &amp; Official Requirements</span>
          </h3>
          {verifiedSources.length === 0 ? (
            <p className="dbs-muted">No verified state-specific official sources listed yet.</p>
          ) : (
            <ul className="dbs-source-list">
              {verifiedSources.map((src) => (
                <li key={src.id} className="dbs-source-item">
                  <div className="dbs-source-item__head">
                    <strong>{src.title}</strong>
                    <span className="dbs-badge dbs-badge--verified">VERIFIED</span>
                  </div>
                  <p>{src.summary}</p>
                  <p className="dbs-source-meta">
                    Jurisdiction: {src.jurisdiction} · Effective: {src.effectiveDate || 'N/A'} · Reviewed: {src.reviewedAt || 'N/A'}
                  </p>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dbs-external-link"
                    >
                      <span>Official source</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="dbs-source-column dbs-source-column--reported">
          <h3>
            <ShieldAlert size={16} aria-hidden="true" />
            <span>User-Reported Experiences (Unverified)</span>
          </h3>
          {userReportedSources.length === 0 ? (
            <p className="dbs-muted">No user-reported barrier notes attached to this jurisdiction.</p>
          ) : (
            <ul className="dbs-source-list">
              {userReportedSources.map((src) => (
                <li key={src.id} className="dbs-source-item">
                  <div className="dbs-source-item__head">
                    <strong>{src.title}</strong>
                    <span className="dbs-badge dbs-badge--unverified">
                      UNVERIFIED{src.provenance?.isStale ? ' · STALE' : ''}
                    </span>
                  </div>
                  <p>{src.summary}</p>
                  <p className="dbs-source-meta">
                    Reported context: {src.jurisdiction} · Logged: {src.reviewedAt || 'Unlisted'} · Not an official legal rule
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Privacy notice, synthetic sample badge, explicit browser-storage consent,
 * and reset/delete controls.
 */
export function ConsentPrivacyBar({
  syntheticNotice,
  consentGranted,
  savedAt,
  storageMessage,
  onToggleConsent,
  onResetProgress,
  onDeleteAllData,
  t = (_k, fallback) => fallback,
}) {
  return (
    <section
      className="dbs-panel dbs-privacy-panel"
      aria-labelledby="dbs-privacy-heading"
    >
      <div className="dbs-panel__top">
        <h2 id="dbs-privacy-heading">
          <Lock size={18} aria-hidden="true" />
          <span>{t('disabilitySimulator.privacyHeading', 'Synthetic Practice Data & Consent Controls')}</span>
        </h2>
        <span className="dbs-badge dbs-badge--synthetic">SYNTHETIC PRACTICE DATA</span>
      </div>

      <p className="dbs-privacy-copy">{syntheticNotice}</p>

      <div className="dbs-consent-controls">
        <label className="dbs-consent-toggle">
          <input
            type="checkbox"
            checked={consentGranted}
            onChange={(event) => onToggleConsent(event.target.checked)}
          />
          <span>
            Save my simulator progress in this browser only (explicit consent). Never stores Aadhaar, bank, or OTP data.
          </span>
        </label>

        <div className="dbs-consent-actions">
          <button
            type="button"
            className="dbs-btn dbs-btn--secondary"
            onClick={onResetProgress}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Restart Journey</span>
          </button>

          <button
            type="button"
            className="dbs-btn dbs-btn--danger"
            onClick={onDeleteAllData}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete Saved Data &amp; Revoke Consent</span>
          </button>
        </div>
      </div>

      <div className="dbs-storage-status" role="status" aria-live="polite">
        <Database size={14} aria-hidden="true" />
        <span>
          {storageMessage ||
            (consentGranted
              ? savedAt
                ? `Progress saved locally (${savedAt.slice(0, 10)}).`
                : 'Consent active — progress will save locally as you advance.'
              : 'No browser progress is saved until you opt in above.')}
        </span>
      </div>
    </section>
  );
}
