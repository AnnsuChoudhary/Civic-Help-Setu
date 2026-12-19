import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/captionQuestSchema.js';

/**
 * Displays loading, empty, offline, error, or unavailable-content states
 * with accessible live-region semantics and recovery actions.
 */
export function QuestStateNotice({
  stateKind,
  title,
  message,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}) {
  const iconMap = {
    loading: <Loader2 size={22} className="ccq-spin" aria-hidden="true" />,
    empty: <Database size={22} aria-hidden="true" />,
    offline: <WifiOff size={22} aria-hidden="true" />,
    error: <ShieldAlert size={22} aria-hidden="true" />,
    unavailable: <AlertTriangle size={22} aria-hidden="true" />,
  };

  const role = stateKind === 'error' ? 'alert' : 'status';

  return (
    <section
      className={`ccq-state-notice ccq-state-notice--${stateKind} ${compact ? 'ccq-state-notice--compact' : ''}`}
      role={role}
      aria-live={stateKind === 'error' ? 'assertive' : 'polite'}
    >
      <div className="ccq-state-notice__icon">{iconMap[stateKind] || iconMap.unavailable}</div>
      <div className="ccq-state-notice__body">
        <h2 className="ccq-state-notice__title">{title}</h2>
        <p className="ccq-state-notice__message">{message}</p>
        {(actionLabel || secondaryActionLabel) && (
          <div className="ccq-state-notice__actions">
            {actionLabel && onAction && (
              <button type="button" className="btn btn-primary ccq-btn" onClick={onAction}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{actionLabel}</span>
              </button>
            )}
            {secondaryActionLabel && onSecondaryAction && (
              <button type="button" className="btn btn-secondary ccq-btn" onClick={onSecondaryAction}>
                <span>{secondaryActionLabel}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Labels all scenario material as fictional/synthetic and confirms zero Aadhaar,
 * bank details, OTPs, or passwords are ever requested.
 */
export function SyntheticPracticeBanner({
  syntheticNotice,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  return (
    <section
      className="ccq-banner ccq-banner--synthetic"
      aria-label={t('captionQuest.syntheticBannerLabel', 'Synthetic practice data notice')}
    >
      <Info size={18} aria-hidden="true" />
      <p>{resolveTextVariant(syntheticNotice, isPlainLanguage, t)}</p>
    </section>
  );
}

/**
 * Explicitly warns that practice scores never infer legal compliance, notice validity,
 * citizen eligibility, credibility, or risk.
 */
export function NonInferenceNotice({
  nonInferenceNotice,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  return (
    <section
      className="ccq-banner ccq-banner--non-inference"
      aria-label={t('captionQuest.nonInferenceBannerLabel', 'Non-inference boundary notice')}
    >
      <ShieldAlert size={18} aria-hidden="true" />
      <p>{resolveTextVariant(nonInferenceNotice, isPlainLanguage, t)}</p>
    </section>
  );
}

/**
 * Explicit consent checkbox for local persistence, plus separate Reset Progress
 * and Delete Saved Data controls.
 */
export function ConsentPrivacyBar({
  consentGranted,
  onToggleConsent,
  onResetProgress,
  onDeleteAllData,
  storageMessage,
  t = (_k, fb) => fb,
}) {
  return (
    <section className="ccq-panel ccq-consent-panel" aria-labelledby="ccq-consent-heading">
      <div className="ccq-panel__header">
        <h2 id="ccq-consent-heading" className="ccq-panel__title">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>{t('captionQuest.privacyHeading', 'Progress Persistence & Privacy Controls')}</span>
        </h2>
      </div>

      <label className="ccq-consent-checkbox">
        <input
          type="checkbox"
          checked={consentGranted}
          onChange={(e) => onToggleConsent(e.target.checked)}
        />
        <span>
          {t(
            'captionQuest.consentCheckbox',
            'Save my practice progress locally in this browser (optional, explicit consent required).'
          )}
        </span>
      </label>

      <div className="ccq-consent-actions">
        <button
          type="button"
          className="btn btn-secondary ccq-btn"
          onClick={onResetProgress}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>{t('captionQuest.resetProgress', 'Reset Progress')}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary ccq-btn ccq-btn--danger"
          onClick={onDeleteAllData}
        >
          <Trash2 size={15} aria-hidden="true" />
          <span>{t('captionQuest.deleteAllData', 'Delete Saved Data')}</span>
        </button>
      </div>

      {storageMessage && (
        <p className="ccq-storage-status" role="status" aria-live="polite">
          {storageMessage}
        </p>
      )}
    </section>
  );
}

/**
 * Displays jurisdiction, effective date, review date, and splits verified official
 * sources from stale or unverified references.
 */
export function ProvenanceBanner({
  provenance,
  isOnline = true,
  dataVersion,
  reviewedAt,
  t = (_k, fb) => fb,
}) {
  const verifiedList = provenance?.verifiedOfficial || [];
  const flaggedList = provenance?.staleOrUnverified || [];

  return (
    <section className="ccq-panel ccq-provenance-panel" aria-labelledby="ccq-provenance-heading">
      <div className="ccq-panel__header">
        <h2 id="ccq-provenance-heading" className="ccq-panel__title">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{t('captionQuest.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}</span>
        </h2>
        <span className="ccq-meta-pill">
          Dataset {dataVersion || 'unknown'} • Reviewed {reviewedAt || 'unknown'}
        </span>
      </div>

      {flaggedList.length > 0 && (
        <div className="ccq-flagged-callout" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            {t('captionQuest.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}:{' '}
            {flaggedList.length} reference{flaggedList.length === 1 ? '' : 's'} marked stale (&gt;180 days) or unverified.
          </span>
        </div>
      )}

      <div className="ccq-provenance-grid">
        <div className="ccq-provenance-column">
          <h3>{t('captionQuest.verifiedSourcesHeading', 'Verified Official Standards & Statutes')}</h3>
          <ul className="ccq-source-list">
            {verifiedList.map((src) => (
              <li key={src.id} className="ccq-source-item ccq-source-item--verified">
                <div className="ccq-source-item__top">
                  <strong>{src.title}</strong>
                  <span className="ccq-badge ccq-badge--verified">Verified Official</span>
                </div>
                <p className="ccq-source-item__meta">
                  Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} • Reviewed: {src.reviewedAt}
                </p>
                <p className="ccq-source-item__notes">{src.notes}</p>
                {isOnline ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ccq-source-link"
                  >
                    <span>Official reference</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="ccq-source-offline">Offline — external reference link paused</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="ccq-provenance-column">
          <h3>{t('captionQuest.unverifiedSourcesHeading', 'Stale or Unverified References (Flagged)')}</h3>
          {flaggedList.length === 0 ? (
            <p className="ccq-muted">No stale or unverified references in this pack.</p>
          ) : (
            <ul className="ccq-source-list">
              {flaggedList.map((src) => (
                <li key={src.id} className="ccq-source-item ccq-source-item--flagged">
                  <div className="ccq-source-item__top">
                    <strong>{src.title}</strong>
                    <span className="ccq-badge ccq-badge--warning">
                      {src.isUnverified ? 'Unverified Material' : 'Stale (>180d)'}
                    </span>
                  </div>
                  <p className="ccq-source-item__meta">
                    Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} • Reviewed: {src.reviewedAt}
                  </p>
                  <p className="ccq-source-item__notes">{src.notes}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
