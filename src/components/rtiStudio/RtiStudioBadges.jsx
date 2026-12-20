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
import { resolveTextVariant } from '../../data/rtiStudioSchema.js';

/**
 * Displays loading, empty, offline, error, or unavailable-content states
 * with accessible live-region semantics and recovery actions.
 */
export function StudioStateNotice({
  state,
  errorMessage = '',
  onRetry = null,
  onRestart = null,
  t = (_k, fb) => fb,
}) {
  if (!state) return null;

  if (state === 'offline') {
    return (
      <div
        className="rti-state-banner rti-state-banner--offline"
        role="status"
        aria-live="polite"
      >
        <WifiOff size={18} aria-hidden="true" />
        <div>
          <strong>{t('rtiStudio.offlineTitle', 'Offline Practice Active')}</strong>
          <p>
            {t(
              'rtiStudio.offlineBody',
              'You are currently offline. All synthetic RTI puzzles continue to work locally; external statute links are paused until connection returns.'
            )}
          </p>
        </div>
      </div>
    );
  }

  const config = {
    loading: {
      icon: <Loader2 size={22} className="rti-spin" aria-hidden="true" />,
      role: 'status',
      title: t('rtiStudio.loadingTitle', 'Loading RTI Request Design Studio…'),
      body: t(
        'rtiStudio.loadingBody',
        'Validating scenario schemas, fictional department files, and source provenance.'
      ),
    },
    empty: {
      icon: <Database size={22} aria-hidden="true" />,
      role: 'status',
      title: t('rtiStudio.emptyTitle', 'No RTI Practice Scenarios Available'),
      body: t(
        'rtiStudio.emptyBody',
        'This scenario pack has no active levels. Reload the default synthetic studio pack or try again.'
      ),
    },
    error: {
      icon: <AlertTriangle size={22} aria-hidden="true" />,
      role: 'alert',
      title: t('rtiStudio.errorTitle', 'Unable to Load Scenario Pack'),
      body:
        errorMessage ||
        t(
          'rtiStudio.errorBody',
          'Something went wrong while loading the RTI studio scenarios.'
        ),
    },
    unavailable: {
      icon: <ShieldAlert size={22} aria-hidden="true" />,
      role: 'alert',
      title: t('rtiStudio.unavailableTitle', 'Scenario Content Unavailable'),
      body:
        errorMessage ||
        t(
          'rtiStudio.unavailableBody',
          'This scenario pack failed schema or safety validation and cannot be displayed.'
        ),
    },
  }[state];

  if (!config) return null;

  return (
    <section
      className={`rti-state-card rti-state-card--${state}`}
      role={config.role}
      aria-live="polite"
    >
      <div className="rti-state-card__icon">{config.icon}</div>
      <div className="rti-state-card__content">
        <h2>{config.title}</h2>
        <p>{config.body}</p>
        <div className="rti-state-card__actions">
          {typeof onRetry === 'function' && (
            <button
              type="button"
              className="btn btn-primary rti-btn"
              onClick={onRetry}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>{t('rtiStudio.retryAction', 'Retry')}</span>
            </button>
          )}
          {typeof onRestart === 'function' && (
            <button
              type="button"
              className="btn btn-secondary rti-btn"
              onClick={onRestart}
            >
              <span>{t('rtiStudio.resetAction', 'Reset Studio')}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Clearly marks synthetic/fictional data and reminds users never to enter Aadhaar, bank, or OTP data.
 */
export function SyntheticPracticeBanner({
  syntheticNotice,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  const message = resolveTextVariant(syntheticNotice, {
    plainLanguage: isPlainLanguage,
    t,
  });

  return (
    <div
      className="rti-notice-banner rti-notice-banner--synthetic"
      role="note"
      aria-label={t('rtiStudio.syntheticAriaLabel', 'Synthetic practice data notice')}
    >
      <Info size={18} aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

/**
 * Explicitly states that game scores never infer legal outcomes, eligibility, credibility, or risk.
 */
export function NonInferenceNotice({
  nonInferenceNotice,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  const message = resolveTextVariant(nonInferenceNotice, {
    plainLanguage: isPlainLanguage,
    t,
  });

  return (
    <div
      className="rti-notice-banner rti-notice-banner--non-inference"
      role="note"
      aria-label={t('rtiStudio.nonInferenceAriaLabel', 'Non-inference learning disclaimer')}
    >
      <ShieldCheck size={18} aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

/**
 * Explicit-consent local persistence bar with separate Reset Progress and Delete Saved Data actions.
 */
export function ConsentPrivacyBar({
  consentGranted,
  onToggleConsent,
  onResetProgress,
  onDeleteAllData,
  storageMessage = '',
  t = (_k, fb) => fb,
}) {
  return (
    <section
      className="rti-panel rti-consent-panel"
      aria-labelledby="rti-consent-heading"
    >
      <div className="rti-panel__header">
        <h2 id="rti-consent-heading" className="rti-panel__title">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>{t('rtiStudio.consentTitle', 'Practice Progress & Privacy Controls')}</span>
        </h2>
        <span className="rti-meta-pill">
          {consentGranted
            ? t('rtiStudio.consentOn', 'Consent Granted (Local Browser Only)')
            : t('rtiStudio.consentOff', 'Not Saved (Consent Required)')}
        </span>
      </div>

      <label className="rti-consent-checkbox">
        <input
          type="checkbox"
          checked={consentGranted}
          onChange={(e) => onToggleConsent(e.target.checked)}
        />
        <span>
          {t(
            'rtiStudio.consentCheckbox',
            'Save my RTI practice progress locally in this browser (optional, explicit consent required).'
          )}
        </span>
      </label>

      <div className="rti-consent-actions">
        <button
          type="button"
          className="btn btn-secondary rti-btn"
          onClick={onResetProgress}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>{t('rtiStudio.resetProgress', 'Reset Progress')}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary rti-btn rti-btn--danger"
          onClick={onDeleteAllData}
        >
          <Trash2 size={15} aria-hidden="true" />
          <span>{t('rtiStudio.deleteAllData', 'Delete Saved Data')}</span>
        </button>
      </div>

      {storageMessage && (
        <p className="rti-storage-status" role="status" aria-live="polite">
          {storageMessage}
        </p>
      )}
    </section>
  );
}

/**
 * Displays jurisdiction, effective date, review date, and separates verified official
 * sources from stale (>180 days) or unverified references.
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
    <section
      className="rti-panel rti-provenance-panel"
      aria-labelledby="rti-provenance-heading"
    >
      <div className="rti-panel__header">
        <h2 id="rti-provenance-heading" className="rti-panel__title">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            {t(
              'rtiStudio.provenanceTitle',
              'Source Provenance, Jurisdiction & Review Status'
            )}
          </span>
        </h2>
        <span className="rti-meta-pill">
          Dataset {dataVersion || 'unknown'} • Reviewed {reviewedAt || 'unknown'}
        </span>
      </div>

      {flaggedList.length > 0 && (
        <div className="rti-flagged-callout" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            {t('rtiStudio.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}:{' '}
            {flaggedList.length} reference{flaggedList.length === 1 ? '' : 's'} marked
            stale (&gt;180 days) or unverified.
          </span>
        </div>
      )}

      <div className="rti-provenance-grid">
        <div className="rti-provenance-column">
          <h3>
            {t(
              'rtiStudio.verifiedSourcesHeading',
              'Verified Official Standards & Statutes'
            )}
          </h3>
          <ul className="rti-source-list">
            {verifiedList.map((src) => (
              <li key={src.id} className="rti-source-item rti-source-item--verified">
                <div className="rti-source-item__top">
                  <strong>{src.title}</strong>
                  <span className="rti-badge rti-badge--verified">Verified Official</span>
                </div>
                <p className="rti-source-item__meta">
                  Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} •
                  Reviewed: {src.reviewedAt}
                </p>
                <p className="rti-source-item__notes">{src.notes}</p>
                {isOnline ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rti-source-link"
                  >
                    <span>Official reference</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="rti-source-offline">
                    Offline — external reference link paused
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="rti-provenance-column">
          <h3>
            {t(
              'rtiStudio.unverifiedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedList.length === 0 ? (
            <p className="rti-muted">No stale or unverified references in this pack.</p>
          ) : (
            <ul className="rti-source-list">
              {flaggedList.map((src) => (
                <li key={src.id} className="rti-source-item rti-source-item--flagged">
                  <div className="rti-source-item__top">
                    <strong>{src.title}</strong>
                    <span className="rti-badge rti-badge--warning">
                      {src.isUnverified ? 'Unverified Material' : 'Stale (>180d)'}
                    </span>
                  </div>
                  <p className="rti-source-item__meta">
                    Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} •
                    Reviewed: {src.reviewedAt}
                  </p>
                  <p className="rti-source-item__notes">{src.notes}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
