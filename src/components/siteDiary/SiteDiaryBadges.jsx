import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Database,
  FileWarning,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/siteDiarySchema';

/**
 * Displays the synthetic-data & non-inference notice so learners know no real
 * personal data is requested and practice scores never determine real outcomes.
 */
export function SyntheticDisclaimerBanner({ t }) {
  return (
    <section
      className="sdi-banner sdi-banner--info"
      aria-label={t('siteDiary.syntheticLabel', 'Synthetic training notice')}
    >
      <div className="sdi-banner__icon" aria-hidden="true">
        <ShieldCheck size={20} />
      </div>
      <div className="sdi-banner__body">
        <p className="sdi-banner__title">
          {t(
            'siteDiary.syntheticBannerTitle',
            'Synthetic Training Exercise • Zero Sensitive Data Required • Non-Inference'
          )}
        </p>
        <p className="sdi-banner__text">
          {t(
            'siteDiary.syntheticBannerText',
            'All site photos, measurement sheets, contractor logs, and citizen observations here are fictional sample data. Never enter Aadhaar, bank details, passwords, OTPs, or private documents. Practice scores reflect learning feedback only and never infer eligibility, credibility, legal outcomes, or contractor risk.'
          )}
        </p>
      </div>
    </section>
  );
}

/**
 * Explicit-consent local persistence bar with reset & delete controls.
 */
export function ConsentPrivacyBar({
  consentGranted,
  hasSavedSession,
  lastSavedAt,
  onToggleConsent,
  onResumeSaved,
  onResetProgress,
  onDeleteAllData,
  t,
}) {
  return (
    <section
      className="sdi-consent-bar"
      aria-label={t('siteDiary.consentSectionLabel', 'Progress saving and privacy controls')}
    >
      <label className="sdi-consent-bar__label">
        <input
          type="checkbox"
          checked={consentGranted}
          onChange={(e) => onToggleConsent(e.target.checked)}
        />
        <span>
          {t(
            'siteDiary.consentCheckbox',
            'Save my practice progress locally in this browser (optional, explicit consent required).'
          )}
        </span>
      </label>

      <div className="sdi-consent-bar__actions">
        {consentGranted && hasSavedSession && (
          <button
            type="button"
            className="sdi-btn sdi-btn--secondary"
            onClick={onResumeSaved}
          >
            {t('siteDiary.resumeSaved', 'Resume Saved Session')}
          </button>
        )}
        <button
          type="button"
          className="sdi-btn sdi-btn--secondary"
          onClick={onResetProgress}
        >
          <RotateCcw size={15} aria-hidden="true" />
          <span>{t('siteDiary.resetProgress', 'Reset Progress')}</span>
        </button>
        <button
          type="button"
          className="sdi-btn sdi-btn--danger"
          onClick={onDeleteAllData}
        >
          <Trash2 size={15} aria-hidden="true" />
          <span>{t('siteDiary.deleteAllData', 'Delete Saved Data')}</span>
        </button>
      </div>

      {consentGranted && lastSavedAt && (
        <p className="sdi-consent-bar__meta" role="status" aria-live="polite">
          {t('siteDiary.savedNotice', 'Local progress saved with your consent.')} ({lastSavedAt})
        </p>
      )}
    </section>
  );
}

/**
 * Handles loading, empty, offline, error, and unavailable-content states explicitly.
 */
export function InvestigatorStateNotice({
  state,
  errorMessage,
  unavailableReason,
  onRetry,
  onResetWorksite,
  t,
}) {
  if (!state) return null;

  const configs = {
    loading: {
      icon: <Database size={22} aria-hidden="true" />,
      tone: 'neutral',
      role: 'status',
      title: t('siteDiary.loadingTitle', 'Loading Public Works Investigation Pack…'),
      body: t(
        'siteDiary.loadingBody',
        'Preparing synthetic dated photos, measurement sheets, and chronology steps.'
      ),
    },
    empty: {
      icon: <Info size={22} aria-hidden="true" />,
      tone: 'neutral',
      role: 'status',
      title: t('siteDiary.emptyTitle', 'No Investigation Levels Available'),
      body: t(
        'siteDiary.emptyBody',
        'This scenario pack currently has no active levels or evidence cards to display.'
      ),
    },
    offline: {
      icon: <WifiOff size={22} aria-hidden="true" />,
      tone: 'warning',
      role: 'status',
      title: t('siteDiary.offlineTitle', 'Offline Mode Active — Synthetic Pack Ready'),
      body: t(
        'siteDiary.offlineBody',
        'You appear to be offline. All synthetic investigation levels, evidence cards, and hints work offline without external network calls.'
      ),
    },
    error: {
      icon: <AlertTriangle size={22} aria-hidden="true" />,
      tone: 'danger',
      role: 'alert',
      title: t('siteDiary.errorTitle', 'Unable to Load Investigation Scenario'),
      body:
        errorMessage ||
        t(
          'siteDiary.errorBody',
          'The scenario data failed validation or could not be loaded.'
        ),
    },
    unavailable: {
      icon: <FileWarning size={22} aria-hidden="true" />,
      tone: 'warning',
      role: 'status',
      title: t('siteDiary.unavailableTitle', 'Selected Worksite Records Unavailable'),
      body:
        unavailableReason ||
        t(
          'siteDiary.unavailableBody',
          'Official work orders and measurement sheets for this worksite are not yet published.'
        ),
    },
  };

  const cfg = configs[state];
  if (!cfg) return null;

  return (
    <div
      className={`sdi-state-notice sdi-state-notice--${cfg.tone}`}
      role={cfg.role}
      aria-live="polite"
    >
      <div className="sdi-state-notice__icon">{cfg.icon}</div>
      <div className="sdi-state-notice__content">
        <h3>{cfg.title}</h3>
        <p>{cfg.body}</p>
        <div className="sdi-state-notice__actions">
          {state === 'error' && typeof onRetry === 'function' && (
            <button type="button" className="sdi-btn sdi-btn--primary" onClick={onRetry}>
              {t('siteDiary.retryLoad', 'Retry')}
            </button>
          )}
          {state === 'unavailable' && typeof onResetWorksite === 'function' && (
            <button
              type="button"
              className="sdi-btn sdi-btn--primary"
              onClick={onResetWorksite}
            >
              {t('siteDiary.switchAvailableWorksite', 'Switch to Available Sample Worksite')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Displays source provenance (jurisdiction, effectiveDate, reviewedAt) and
 * visibly separates verified official/measurement sources from unverified or stale material.
 */
export function ProvenanceBanner({
  provenance,
  isPlainLanguage,
  t,
}) {
  if (!provenance) return null;
  const { verifiedSources = [], unverifiedSources = [], hasStaleOrUnverified, worksite } =
    provenance;

  return (
    <section
      className="sdi-provenance"
      aria-label={t('siteDiary.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}
    >
      <div className="sdi-provenance__header">
        <div>
          <h2 className="sdi-provenance__heading">
            {t('siteDiary.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}
          </h2>
          {worksite && (
            <p className="sdi-provenance__jurisdiction">
              <strong>{t('siteDiary.jurisdictionLabel', 'Jurisdiction')}:</strong>{' '}
              {worksite.jurisdiction} •{' '}
              <strong>{t('siteDiary.caseRefLabel', 'Synthetic Case')}:</strong>{' '}
              {worksite.syntheticCaseRef}
              {worksite.effectiveDate && (
                <>
                  {' '}
                  • <strong>{t('siteDiary.effectiveDateLabel', 'Effective Date')}:</strong>{' '}
                  {worksite.effectiveDate}
                </>
              )}
            </p>
          )}
        </div>

        {hasStaleOrUnverified && (
          <span className="sdi-pill sdi-pill--warning">
            <ShieldAlert size={14} aria-hidden="true" />
            <span>
              {t('siteDiary.staleOrUnverifiedFlag', 'Unverified or Stale Material Flagged')}
            </span>
          </span>
        )}
      </div>

      <div className="sdi-provenance__grid">
        <div className="sdi-provenance__group sdi-provenance__group--verified">
          <h3>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {t(
                'siteDiary.verifiedSourcesHeading',
                'Verified Official & Measurement Sources'
              )}
            </span>
          </h3>
          <ul className="sdi-source-list">
            {verifiedSources.map(({ source, provenance: rev }) => (
              <li key={source.id} className="sdi-source-item">
                <div className="sdi-source-item__top">
                  <span className="sdi-source-item__title">
                    {resolveTextVariant(source.title, isPlainLanguage, t)}
                  </span>
                  <span
                    className={`sdi-pill ${
                      rev.isStale ? 'sdi-pill--warning' : 'sdi-pill--verified'
                    }`}
                  >
                    {rev.isStale ? 'STALE_SOURCE (>180d)' : 'Verified'}
                  </span>
                </div>
                <p className="sdi-source-item__meta">
                  {source.authorityName} • Jurisdiction: {source.jurisdiction} • Effective:{' '}
                  {source.effectiveDate} • Reviewed: {source.reviewedAt}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="sdi-provenance__group sdi-provenance__group--unverified">
          <h3>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>
              {t(
                'siteDiary.unverifiedSourcesHeading',
                'Unverified Contractor & Citizen Observations'
              )}
            </span>
          </h3>
          <ul className="sdi-source-list">
            {unverifiedSources.map(({ source, provenance: rev }) => (
              <li key={source.id} className="sdi-source-item">
                <div className="sdi-source-item__top">
                  <span className="sdi-source-item__title">
                    {resolveTextVariant(source.title, isPlainLanguage, t)}
                  </span>
                  <span className="sdi-pill sdi-pill--unverified">
                    UNVERIFIED_SOURCE{rev.isStale ? ' • STALE_SOURCE' : ''}
                  </span>
                </div>
                <p className="sdi-source-item__meta">
                  {source.authorityName} • Jurisdiction: {source.jurisdiction} • Date:{' '}
                  {source.effectiveDate} • Needs official corroboration
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * Offline-safe inline SVG schematic representing dated synthetic field photos.
 */
export function SyntheticPhotoIllustration({ photoMeta, date, title }) {
  const isSiltBags = photoMeta?.visualScene === 'silt_bags_open_trench';

  return (
    <figure className="sdi-photo-card">
      <div className="sdi-photo-card__frame">
        <svg
          viewBox="0 0 360 150"
          className="sdi-photo-card__svg"
          role="img"
          aria-label={`${title} — ${photoMeta?.caption || 'Synthetic site diagram'}`}
        >
          <rect width="360" height="150" fill="#0f172a" rx="8" />
          <rect x="0" y="96" width="360" height="54" fill="#1e293b" />
          {/* Road kerb & drain channel */}
          <rect x="20" y="88" width="320" height="12" fill="#475569" rx="2" />
          <rect x="35" y="100" width="290" height="28" fill="#020617" stroke="#334155" strokeWidth="2" />

          {!isSiltBags ? (
            <>
              {/* Pre-excavation chalk marker & dry culvert mouth */}
              <line x1="60" y1="94" x2="290" y2="94" stroke="#facc15" strokeWidth="3" strokeDasharray="8 6" />
              <rect x="45" y="40" width="90" height="48" fill="#334155" rx="4" />
              <text x="90" y="68" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
                INLET 0m–15m
              </text>
              <text x="245" y="70" textAnchor="middle" fill="#facc15" fontSize="11" fontWeight="600">
                DRY CHALK LINE
              </text>
            </>
          ) : (
            <>
              {/* Open trench + piled silt bags along kerb */}
              <rect x="55" y="68" width="38" height="22" rx="6" fill="#92400e" stroke="#f59e0b" />
              <rect x="98" y="65" width="40" height="25" rx="6" fill="#78350f" stroke="#f59e0b" />
              <rect x="142" y="70" width="36" height="20" rx="6" fill="#92400e" stroke="#f59e0b" />
              <rect x="195" y="104" width="115" height="20" fill="#0ea5e9" opacity="0.45" />
              <text x="115" y="54" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="600">
                SILT BAGS ON KERB
              </text>
              <text x="252" y="118" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="600">
                OPEN 18m TRENCH
              </text>
            </>
          )}

          {/* Synthetic watermark & metadata stamp */}
          <rect x="10" y="10" width="185" height="22" rx="4" fill="rgba(15, 23, 42, 0.85)" stroke="#38bdf8" />
          <text x="18" y="25" fill="#7dd3fc" fontSize="10" fontWeight="700">
            SYNTHETIC PHOTO • {date}
          </text>
        </svg>
      </div>
      <figcaption className="sdi-photo-card__caption">
        <Camera size={14} aria-hidden="true" />
        <span>
          {photoMeta?.locationTag} — {photoMeta?.caption}
        </span>
      </figcaption>
    </figure>
  );
}
