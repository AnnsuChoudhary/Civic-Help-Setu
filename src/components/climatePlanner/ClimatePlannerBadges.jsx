import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/climatePlannerSchema';

export function SyntheticAndNonInferenceBanner({
  pack,
  isPlainLanguage = false,
  t = null,
  language = 'en',
}) {
  const syntheticText = resolveTextVariant(
    pack?.syntheticNotice,
    isPlainLanguage,
    t,
    language
  );
  const nonInferenceText = resolveTextVariant(
    pack?.nonInferenceNotice,
    isPlainLanguage,
    t,
    language
  );

  return (
    <section
      className="ctp-banner-grid"
      aria-label="Simulation safety and educational notices"
    >
      <div className="ctp-notice ctp-notice--info" role="note">
        <ShieldCheck size={18} aria-hidden="true" className="ctp-notice__icon" />
        <div>
          <strong>Synthetic Data Only (Zero Personal Data Required): </strong>
          <span>{syntheticText}</span>{' '}
          <span>
            Never enter Aadhaar, bank details, passwords, OTPs, or personal documents.
          </span>
        </div>
      </div>
      <div className="ctp-notice ctp-notice--neutral" role="note">
        <BookOpen size={18} aria-hidden="true" className="ctp-notice__icon" />
        <div>
          <strong>Educational Practice — Not a Legal Assessment: </strong>
          <span>{nonInferenceText}</span>
        </div>
      </div>
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline }) {
  if (isOnline) return null;
  return (
    <div className="ctp-notice ctp-notice--warning" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" className="ctp-notice__icon" />
      <div>
        <strong>Offline Mode Active: </strong>
        <span>
          Your browser appears offline. All synthetic ward maps, climate adapters, and official source summaries remain playable locally.
        </span>
      </div>
    </div>
  );
}

export function ConsentPrivacyBar({
  consentGranted,
  storageAvailable = true,
  hasSavedSession = false,
  onToggleConsent,
  onResetProgress,
  onDeleteAllData,
  statusNote = '',
}) {
  return (
    <section className="ctp-card ctp-consent-bar" aria-label="Local progress persistence and privacy">
      <div className="ctp-consent-bar__row">
        <div className="ctp-consent-bar__control">
          <label className="ctp-checkbox-label">
            <input
              type="checkbox"
              checked={consentGranted}
              disabled={!storageAvailable}
              onChange={(e) => onToggleConsent?.(e.target.checked)}
            />
            <span>
              Save practice progress locally on this device (explicit consent; zero personal data)
            </span>
          </label>
          {!storageAvailable && (
            <p className="ctp-muted ctp-small">
              Device storage is unavailable in this environment; you can still play without saving.
            </p>
          )}
        </div>
        <div className="ctp-consent-bar__actions">
          <button
            type="button"
            className="ctp-btn ctp-btn--secondary"
            onClick={onResetProgress}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset Ward</span>
          </button>
          {(consentGranted || hasSavedSession) && (
            <button
              type="button"
              className="ctp-btn ctp-btn--danger-outline"
              onClick={onDeleteAllData}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Delete Saved Data</span>
            </button>
          )}
        </div>
      </div>
      {statusNote && (
        <p className="ctp-status-note" role="status" aria-live="polite">
          {statusNote}
        </p>
      )}
    </section>
  );
}

export function SourceReferenceCard({ source, referenceDate }) {
  const prov = evaluateSourceProvenance(source, { referenceDate });

  return (
    <article
      className={`ctp-source-card ${
        prov.isUnverified
          ? 'ctp-source-card--unverified'
          : prov.isStale
            ? 'ctp-source-card--stale'
            : 'ctp-source-card--verified'
      }`}
    >
      <div className="ctp-source-card__header">
        <span
          className={`ctp-pill ${
            prov.isUnverified
              ? 'ctp-pill--danger'
              : prov.isStale
                ? 'ctp-pill--warning'
                : 'ctp-pill--success'
          }`}
        >
          {prov.isUnverified ? (
            <AlertTriangle size={13} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={13} aria-hidden="true" />
          )}
          <span>{prov.badgeLabel}</span>
        </span>
        {prov.flags.map((flag) => (
          <span key={flag} className="ctp-code-flag">
            {flag}
          </span>
        ))}
      </div>
      <h4 className="ctp-source-card__title">{source.title}</h4>
      <p className="ctp-small ctp-muted">{source.summary}</p>
      <dl className="ctp-source-meta">
        <div>
          <dt>Authority</dt>
          <dd>{source.authority}</dd>
        </div>
        <div>
          <dt>Jurisdiction</dt>
          <dd>{source.jurisdiction}</dd>
        </div>
        <div>
          <dt>Effective Date</dt>
          <dd>{source.effectiveDate}</dd>
        </div>
        <div>
          <dt>Last Reviewed</dt>
          <dd>{source.reviewedAt}</dd>
        </div>
      </dl>
      {source.url && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ctp-source-link"
        >
          <span>Official Reference</span>
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export function ProvenanceAndSourcesPanel({
  provenance,
  sources = {},
  evidenceIds = null,
  referenceDate = new Date(),
  title = 'Dated Official Sources & Verification Status',
}) {
  const list = Array.isArray(evidenceIds)
    ? evidenceIds.map((id) => sources[id]).filter(Boolean)
    : Object.values(sources);

  const officialItems = list.filter((s) => s.sourceType === 'verified_official');
  const unverifiedItems = list.filter((s) => s.sourceType !== 'verified_official');

  return (
    <section className="ctp-card ctp-sources-panel" aria-label={title}>
      <div className="ctp-sources-panel__head">
        <h3 className="ctp-section-title">
          <Database size={18} aria-hidden="true" />
          <span>{title}</span>
        </h3>
        {provenance && (
          <p className="ctp-small ctp-muted">
            {provenance.verifiedFresh.length} verified fresh •{' '}
            {provenance.staleSources.length} stale (&gt;180d) •{' '}
            {provenance.unverifiedSources.length} unverified community note(s)
          </p>
        )}
      </div>

      {officialItems.length > 0 && (
        <div className="ctp-sources-group">
          <h4 className="ctp-subheading">Official Reference Standards (Dated &amp; Jurisdiction-Tagged)</h4>
          <div className="ctp-sources-grid">
            {officialItems.map((src) => (
              <SourceReferenceCard key={src.id} source={src} referenceDate={referenceDate} />
            ))}
          </div>
        </div>
      )}

      {unverifiedItems.length > 0 && (
        <div className="ctp-sources-group ctp-sources-group--unverified">
          <h4 className="ctp-subheading">
            Unverified Field Observations (Flagged — Not Official Guidance)
          </h4>
          <div className="ctp-sources-grid">
            {unverifiedItems.map((src) => (
              <SourceReferenceCard key={src.id} source={src} referenceDate={referenceDate} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function PlannerLoadingState() {
  return (
    <div className="ctp-card ctp-state-box" role="status" aria-live="polite" aria-busy="true">
      <RefreshCw size={24} aria-hidden="true" />
      <h2>Loading Climate Adaptation Town Planner</h2>
      <p className="ctp-muted">
        Preparing synthetic ward grids, adaptation interventions, and dated official source checks...
      </p>
    </div>
  );
}

export function PlannerEmptyState({ onResetPack }) {
  return (
    <div className="ctp-card ctp-state-box" role="status" aria-live="polite">
      <BookOpen size={24} aria-hidden="true" />
      <h2>No Ward Scenarios Loaded</h2>
      <p className="ctp-muted">
        No planning scenarios are currently available in this dataset.
      </p>
      {typeof onResetPack === 'function' && (
        <button type="button" className="ctp-btn ctp-btn--primary" onClick={onResetPack}>
          Load Default Synthetic Wards
        </button>
      )}
    </div>
  );
}

export function PlannerErrorState({ message, onRetry }) {
  return (
    <div className="ctp-card ctp-state-box ctp-state-box--error" role="alert" aria-live="assertive">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>Unable to Load Town Planner</h2>
      <p className="ctp-muted">
        {message || 'An unexpected issue prevented loading the synthetic scenario pack.'}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="ctp-btn ctp-btn--primary" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Retry Loading</span>
        </button>
      )}
    </div>
  );
}

export function UnavailableContentState({ title, reason, actionLabel, onFallback }) {
  return (
    <div className="ctp-card ctp-state-box ctp-state-box--warning" role="status" aria-live="polite">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{title || 'Scenario or Regional Adapter Unavailable'}</h2>
      <p className="ctp-muted">{reason}</p>
      {typeof onFallback === 'function' && (
        <button type="button" className="ctp-btn ctp-btn--primary" onClick={onFallback}>
          {actionLabel || 'Switch to Available Synthetic Ward'}
        </button>
      )}
    </div>
  );
}
