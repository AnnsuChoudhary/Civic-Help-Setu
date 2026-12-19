/**
 * @file DataVizBadges.jsx
 * @description Safety, provenance, consent, non-inference, and state notices
 * for the Public Data Visualisation Challenge (#3549).
 */

import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/dataVizChallengeSchema.js';

export function SyntheticPracticeBanner({ scenarioPack, isPlainLanguage, t }) {
  const text = resolveTextVariant(scenarioPack?.syntheticNotice, isPlainLanguage, t);
  return (
    <div className="dvc-notice-banner dvc-notice-banner--synthetic" role="note">
      <Database size={18} aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}

export function NonInferenceNotice({ scenarioPack, isPlainLanguage, t }) {
  const text = resolveTextVariant(scenarioPack?.nonInferenceNotice, isPlainLanguage, t);
  return (
    <div className="dvc-notice-banner dvc-notice-banner--non-inference" role="note">
      <ShieldCheck size={18} aria-hidden="true" />
      <p>
        <strong>
          {t('dataVizChallenge.nonInferenceLabel', 'No Eligibility, Credibility, or Risk Inference: ')}
        </strong>
        {text}
      </p>
    </div>
  );
}

export function ConsentPrivacyBar({
  consentGranted,
  onToggleConsent,
  onResetProgress,
  onDeleteAllData,
  storageMessage,
  t,
}) {
  return (
    <section
      className="dvc-panel dvc-consent-bar"
      aria-label={t('dataVizChallenge.privacySectionLabel', 'Local Progress & Privacy Controls')}
    >
      <div className="dvc-consent-bar__row">
        <label className="dvc-checkbox-label">
          <input
            type="checkbox"
            checked={consentGranted}
            onChange={(e) => onToggleConsent(e.target.checked)}
          />
          <span>
            {t(
              'dataVizChallenge.consentCheckbox',
              'Save my data visualisation practice progress locally in this browser (optional, explicit consent required).'
            )}
          </span>
        </label>

        <div className="dvc-consent-bar__actions">
          <button type="button" className="dvc-btn dvc-btn--secondary" onClick={onResetProgress}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>{t('dataVizChallenge.resetProgress', 'Reset Progress')}</span>
          </button>
          <button type="button" className="dvc-btn dvc-btn--danger" onClick={onDeleteAllData}>
            <Trash2 size={15} aria-hidden="true" />
            <span>{t('dataVizChallenge.deleteAllData', 'Delete Saved Data')}</span>
          </button>
        </div>
      </div>

      {storageMessage && (
        <p className="dvc-storage-msg" role="status" aria-live="polite">
          {storageMessage}
        </p>
      )}
    </section>
  );
}

export function ProvenanceBanner({ provenance, isOnline, t }) {
  const verified = provenance?.verifiedOfficial || [];
  const flagged = provenance?.flaggedStaleOrUnverified || [];

  return (
    <section
      className="dvc-panel dvc-provenance"
      aria-label={t('dataVizChallenge.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}
    >
      <div className="dvc-panel__header">
        <h2 className="dvc-panel__title">
          {t('dataVizChallenge.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}
        </h2>
        {flagged.length > 0 && (
          <span className="dvc-pill dvc-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              {t('dataVizChallenge.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
            </span>
          </span>
        )}
      </div>

      <div className="dvc-provenance__grid">
        <div className="dvc-provenance__group">
          <h3 className="dvc-provenance__heading">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {t('dataVizChallenge.verifiedSourcesHeading', 'Verified Official Data Standards & Laws')}
            </span>
          </h3>
          <ul className="dvc-provenance__list">
            {verified.map((src) => (
              <li key={src.id} className="dvc-provenance__item">
                <div className="dvc-provenance__title-row">
                  <strong>{src.title}</strong>
                  <span className="dvc-pill dvc-pill--verified">Verified Official</span>
                </div>
                <p className="dvc-provenance__meta">
                  Authority: {src.authority} • Jurisdiction: {src.jurisdiction} • Effective:{' '}
                  {src.effectiveDate} • Reviewed: {src.reviewedAt}
                </p>
                {src.notes && <p className="dvc-provenance__notes">{src.notes}</p>}
                {isOnline ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dvc-provenance__link"
                  >
                    <span>Official reference</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="dvc-provenance__offline">
                    Offline — external reference link paused
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="dvc-provenance__group">
          <h3 className="dvc-provenance__heading dvc-provenance__heading--warn">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>
              {t(
                'dataVizChallenge.unverifiedSourcesHeading',
                'Stale or Unverified References (Flagged)'
              )}
            </span>
          </h3>
          <ul className="dvc-provenance__list">
            {flagged.map((src) => (
              <li key={src.id} className="dvc-provenance__item dvc-provenance__item--flagged">
                <div className="dvc-provenance__title-row">
                  <strong>{src.title}</strong>
                  <span className="dvc-pill dvc-pill--warning">
                    {src.isUnverified ? 'Unverified Source' : `Stale (${src.ageDays}d old)`}
                  </span>
                </div>
                <p className="dvc-provenance__meta">
                  Source: {src.authority} • Jurisdiction: {src.jurisdiction} • Effective:{' '}
                  {src.effectiveDate} • Last Checked: {src.reviewedAt}
                </p>
                {src.notes && <p className="dvc-provenance__notes">{src.notes}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function ChallengeStateNotice({
  state,
  error,
  validationErrors = [],
  onRetry,
  t,
}) {
  if (state === 'loading') {
    return (
      <div className="dvc-state-card" role="status" aria-live="polite">
        <Loader2 size={24} className="dvc-spin" aria-hidden="true" />
        <div className="dvc-state-card__content">
          <h2>{t('dataVizChallenge.loadingTitle', 'Loading data visualisation challenge')}</h2>
          <p>
            {t(
              'dataVizChallenge.loadingDesc',
              'Preparing synthetic civic datasets, chart configurations, and provenance records.'
            )}
          </p>
        </div>
      </div>
    );
  }

  if (state === 'empty') {
    return (
      <div className="dvc-state-card" role="status">
        <Info size={24} aria-hidden="true" />
        <div className="dvc-state-card__content">
          <h2>{t('dataVizChallenge.emptyTitle', 'No challenge levels available yet')}</h2>
          <p>
            {t(
              'dataVizChallenge.emptyDesc',
              'This synthetic scenario pack does not currently contain any active visualisation levels.'
            )}
          </p>
          {onRetry && (
            <div className="dvc-state-card__actions">
              <button type="button" className="dvc-btn dvc-btn--primary" onClick={onRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t('dataVizChallenge.reload', 'Reload Pack')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="dvc-state-card dvc-state-card--error" role="alert">
        <AlertTriangle size={24} aria-hidden="true" />
        <div className="dvc-state-card__content">
          <h2>{t('dataVizChallenge.errorTitle', 'Unable to load Data Visualisation Challenge')}</h2>
          <p>{typeof error === 'string' ? error : error?.message || 'Unexpected error.'}</p>
          {onRetry && (
            <div className="dvc-state-card__actions">
              <button type="button" className="dvc-btn dvc-btn--primary" onClick={onRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t('dataVizChallenge.retry', 'Retry')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (state === 'unavailable') {
    return (
      <div className="dvc-state-card dvc-state-card--error" role="alert">
        <AlertTriangle size={24} aria-hidden="true" />
        <div className="dvc-state-card__content">
          <h2>{t('dataVizChallenge.unavailableTitle', 'Scenario content unavailable')}</h2>
          <p>
            {t(
              'dataVizChallenge.unavailableDesc',
              'The requested dataset or scenario schema could not be validated.'
            )}
          </p>
          {validationErrors.length > 0 && (
            <ul className="dvc-error-list">
              {validationErrors.slice(0, 4).map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          )}
          {onRetry && (
            <div className="dvc-state-card__actions">
              <button type="button" className="dvc-btn dvc-btn--primary" onClick={onRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{t('dataVizChallenge.retry', 'Retry')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (state === 'offline') {
    return (
      <div className="dvc-state-banner--offline" role="status" aria-live="polite">
        <WifiOff size={18} aria-hidden="true" />
        <div>
          <strong>{t('dataVizChallenge.offlineTitle', 'Offline Practice Mode Active')}</strong>
          <p>
            {t(
              'dataVizChallenge.offlineDesc',
              'You are offline. Bundled synthetic datasets and charts continue to work locally; external reference links are paused until reconnected.'
            )}
          </p>
        </div>
      </div>
    );
  }

  return null;
}
