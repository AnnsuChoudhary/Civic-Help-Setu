import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  LifeBuoy,
  Loader2,
  LogOut,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { MIGRATION_HELPLINES } from '../../data/safeMigrationScenarios.js';

/**
 * Displays loading, empty, offline, error, or unavailable-content states
 * while keeping emergency-safe exit and helpline access intact.
 */
export function GameStateNotice({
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
    loading: <Loader2 size={22} className="smg-spin" aria-hidden="true" />,
    empty: <Database size={22} aria-hidden="true" />,
    offline: <WifiOff size={22} aria-hidden="true" />,
    error: <ShieldAlert size={22} aria-hidden="true" />,
    unavailable: <AlertTriangle size={22} aria-hidden="true" />,
  };

  const role = stateKind === 'error' ? 'alert' : 'status';

  return (
    <section
      className={`smg-state-notice smg-state-notice--${stateKind} ${compact ? 'smg-state-notice--compact' : ''}`}
      role={role}
      aria-live={stateKind === 'error' ? 'assertive' : 'polite'}
    >
      <div className="smg-state-notice__icon">{iconMap[stateKind] || iconMap.unavailable}</div>
      <div className="smg-state-notice__body">
        <h2 className="smg-state-notice__title">{title}</h2>
        <p className="smg-state-notice__message">{message}</p>
        {(actionLabel || secondaryActionLabel) && (
          <div className="smg-state-notice__actions">
            {actionLabel && onAction && (
              <button type="button" className="btn btn-primary smg-btn" onClick={onAction}>
                <RefreshCw size={15} aria-hidden="true" />
                <span>{actionLabel}</span>
              </button>
            )}
            {secondaryActionLabel && onSecondaryAction && (
              <button type="button" className="btn btn-secondary smg-btn" onClick={onSecondaryAction}>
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
 * Always-available Emergency-Safe Exit & Quick Wipe strip.
 */
export function EmergencySafeExitBar({
  onOpenHelplines,
  onQuickExit,
  onQuickExitAndWipe,
  helplinesOpen = false,
  t = (_key, fallback) => fallback,
}) {
  return (
    <section
      className="smg-safe-exit-bar"
      aria-label={t('safeMigration.safeExitBarLabel', 'Emergency-Safe Exit & Rapid Helplines')}
    >
      <div className="smg-safe-exit-bar__copy">
        <div className="smg-safe-exit-bar__badge">
          <LifeBuoy size={16} aria-hidden="true" />
          <span>{t('safeMigration.safeExitTitle', 'Emergency-Safe Exit & Support')}</span>
        </div>
        <p className="smg-safe-exit-bar__text">
          {t(
            'safeMigration.safeExitSubtitle',
            'If someone threatens you, holds your original IDs, or blocks you from leaving, use Safe Exit or call 112 / 14434 / 15100.'
          )}
        </p>
      </div>

      <div className="smg-safe-exit-bar__actions">
        <button
          type="button"
          className="btn btn-secondary smg-btn smg-btn--safety"
          onClick={onOpenHelplines}
          aria-expanded={helplinesOpen}
          aria-controls="smg-helplines-panel"
        >
          <PhoneCall size={15} aria-hidden="true" />
          <span>{t('safeMigration.openHelplines', 'Safety Plan & Helplines')}</span>
        </button>

        {onQuickExit && (
          <button
            type="button"
            className="btn btn-secondary smg-btn smg-btn--exit"
            onClick={onQuickExit}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>{t('safeMigration.quickExit', 'Quick Safe Exit')}</span>
          </button>
        )}

        {onQuickExitAndWipe && (
          <button
            type="button"
            className="btn btn-secondary smg-btn smg-btn--wipe"
            onClick={onQuickExitAndWipe}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>{t('safeMigration.quickExitWipe', 'Exit & Clear Device Data')}</span>
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Offline-ready Emergency Helplines & Safe-Exit Action Checklist panel.
 */
export function EmergencyHelplinesPanel({
  isOpen,
  onClose,
  helplines = MIGRATION_HELPLINES,
  t = (_key, fallback) => fallback,
}) {
  if (!isOpen) return null;

  return (
    <section
      id="smg-helplines-panel"
      className="smg-helplines-panel"
      role="region"
      aria-labelledby="smg-helplines-heading"
    >
      <div className="smg-helplines-panel__header">
        <div>
          <h2 id="smg-helplines-heading" className="smg-helplines-panel__title">
            {t('safeMigration.helplinesPanelTitle', 'Emergency-Safe Exit Steps & Official Helplines')}
          </h2>
          <p className="smg-helplines-panel__subtitle">
            {t(
              'safeMigration.helplinesPanelSubtitle',
              'Available offline on this page. No personal information or login is needed to read or dial these numbers.'
            )}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary smg-btn"
          onClick={onClose}
          aria-label={t('safeMigration.closeHelplines', 'Close safety plan and helplines')}
        >
          <X size={16} aria-hidden="true" />
          <span>{t('common.cancel', 'Close')}</span>
        </button>
      </div>

      <div className="smg-helplines-checklist">
        <h3 className="smg-section-subheading">
          {t('safeMigration.safeExitChecklistHeading', '4 Immediate Safe-Exit Steps')}
        </h3>
        <ol className="smg-checklist-ol">
          <li>Move to a bright public location (railway/bus station, police booth, or market) and keep your original IDs with you.</li>
          <li>Share your exact street address, landmark, and supervisor/hostel name with a trusted family member or friend.</li>
          <li>Call <strong>112</strong> if movement is blocked or you feel physically unsafe; call <strong>181</strong> for women&apos;s safety or <strong>1098</strong> if a minor is at risk.</li>
          <li>Call <strong>14434</strong> (Labour Helpline) or <strong>15100</strong> (NALSA Free Legal Aid) for unpaid wages or retained documents, and <strong>1930</strong> for advance-fee payment scams.</li>
        </ol>
      </div>

      <div className="smg-helpline-grid">
        {helplines.map((line) => {
          const cleanDigits = String(line.number).replace(/[^0-9+]/g, '');
          return (
            <article key={line.id} className="smg-helpline-card">
              <div className="smg-helpline-card__top">
                <span className="smg-pill smg-pill--verified">{line.category}</span>
                <span className="smg-helpline-card__avail">{line.availability}</span>
              </div>
              <h3 className="smg-helpline-card__name">{line.name}</h3>
              <p className="smg-helpline-card__purpose">{line.purpose}</p>
              <div className="smg-helpline-card__footer">
                <a className="btn btn-primary smg-btn" href={`tel:${cleanDigits}`}>
                  <PhoneCall size={14} aria-hidden="true" />
                  <span>Call {line.number}</span>
                </a>
                {line.officialUrl && (
                  <a
                    className="smg-source-link"
                    href={line.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Official site</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Explicit consent & privacy bar—prevents persistence without opt-in and provides reset/delete controls.
 */
export function ConsentPrivacyBar({
  consentGranted,
  onToggleConsent,
  onResetProgress,
  onDeleteAll,
  storageMessage,
  t = (_key, fallback) => fallback,
}) {
  return (
    <section
      className="smg-consent-bar"
      aria-label={t('safeMigration.consentSectionLabel', 'Local Progress Consent & Privacy Controls')}
    >
      <div className="smg-consent-bar__left">
        <label className="smg-consent-checkbox-label">
          <input
            type="checkbox"
            checked={consentGranted}
            onChange={(e) => onToggleConsent(e.target.checked)}
            className="smg-checkbox"
          />
          <span>
            {t(
              'safeMigration.consentCheckbox',
              'Save my practice progress locally in this browser (optional, explicit consent required).'
            )}
          </span>
        </label>
        <p className="smg-consent-bar__note">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>
            {t(
              'safeMigration.noSensitiveDataNote',
              'Privacy guarantee: Never enter real Aadhaar, bank account, IFSC, password, OTP, or document uploads. Stored data stays on this device only.'
            )}
          </span>
        </p>
        {storageMessage && (
          <p className="smg-consent-bar__status" role="status" aria-live="polite">
            {storageMessage}
          </p>
        )}
      </div>

      <div className="smg-consent-bar__actions">
        <button type="button" className="btn btn-secondary smg-btn" onClick={onResetProgress}>
          <RefreshCw size={14} aria-hidden="true" />
          <span>{t('safeMigration.resetProgress', 'Reset Progress')}</span>
        </button>
        <button type="button" className="btn btn-secondary smg-btn smg-btn--danger" onClick={onDeleteAll}>
          <Trash2 size={14} aria-hidden="true" />
          <span>{t('safeMigration.deleteAllData', 'Delete Saved Data')}</span>
        </button>
      </div>
    </section>
  );
}

/**
 * Displays dataset versioning, jurisdiction/effective dates, stale/unverified flags,
 * and separates official verified sources from unverified community reports.
 */
export function ProvenanceBanner({
  versionStatus,
  corridorProvenance,
  t = (_key, fallback) => fallback,
}) {
  if (!versionStatus || !corridorProvenance) return null;

  const { corridor, verifiedRequirements, userReportedExperiences } = corridorProvenance;
  const hasStaleOrUnverified =
    versionStatus.staleSourceCount > 0 ||
    versionStatus.unverifiedSourceCount > 0 ||
    versionStatus.isPackStale;

  return (
    <section
      className="smg-provenance"
      aria-labelledby="smg-provenance-heading"
    >
      <div className="smg-provenance__header">
        <div>
          <h2 id="smg-provenance-heading" className="smg-provenance__title">
            <Info size={18} aria-hidden="true" />
            <span>{t('safeMigration.provenanceTitle', 'Source Provenance, Jurisdiction & Review Status')}</span>
          </h2>
          <p className="smg-provenance__meta">
            <span>Dataset {versionStatus.dataVersion}</span>
            <span>Schema v{versionStatus.schemaVersion}</span>
            <span>Pack reviewed {versionStatus.reviewedAt}</span>
            {corridor?.effectiveDate && <span>Corridor effective {corridor.effectiveDate}</span>}
          </p>
        </div>

        {hasStaleOrUnverified && (
          <div className="smg-pill smg-pill--warning" role="status">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              {t('safeMigration.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
              {` (${versionStatus.staleSourceCount} stale, ${versionStatus.unverifiedSourceCount} unverified)`}
            </span>
          </div>
        )}
      </div>

      <div className="smg-provenance__columns">
        <div className="smg-provenance__col smg-provenance__col--verified">
          <h3 className="smg-provenance__col-title">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{t('safeMigration.verifiedSourcesHeading', 'Verified Statutory & Official Sources')}</span>
          </h3>
          {verifiedRequirements.length === 0 ? (
            <p className="smg-muted">No verified corridor sources loaded for this selection.</p>
          ) : (
            <ul className="smg-source-list">
              {verifiedRequirements.map((src) => (
                <li key={src.id} className="smg-source-item">
                  <div className="smg-source-item__top">
                    <strong>{src.title}</strong>
                    <div className="smg-source-item__badges">
                      <span className="smg-pill smg-pill--verified">Verified Official</span>
                      {src.provenance.isStale && (
                        <span className="smg-pill smg-pill--warning">STALE_SOURCE (&gt;180d)</span>
                      )}
                    </div>
                  </div>
                  <p className="smg-source-item__meta">
                    {src.authority} • Jurisdiction: {src.jurisdiction} • Effective: {src.effectiveDate} • Reviewed: {src.reviewedAt}
                  </p>
                  <p className="smg-source-item__summary">{src.summary}</p>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="smg-source-link"
                    >
                      <span>{src.url}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="smg-provenance__col smg-provenance__col--unverified">
          <h3 className="smg-provenance__col-title">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{t('safeMigration.unverifiedSourcesHeading', 'User-Reported Experiences (Unverified)')}</span>
          </h3>
          {userReportedExperiences.length === 0 ? (
            <p className="smg-muted">No community field reports attached to this corridor.</p>
          ) : (
            <ul className="smg-source-list">
              {userReportedExperiences.map((src) => (
                <li key={src.id} className="smg-source-item smg-source-item--unverified">
                  <div className="smg-source-item__top">
                    <strong>{src.title}</strong>
                    <div className="smg-source-item__badges">
                      <span className="smg-pill smg-pill--warning">UNVERIFIED_SOURCE</span>
                      {src.provenance.isStale && (
                        <span className="smg-pill smg-pill--warning">STALE_SOURCE</span>
                      )}
                    </div>
                  </div>
                  <p className="smg-source-item__meta">
                    {src.authority} • Scope: {src.jurisdiction} • Noted: {src.effectiveDate} • Reviewed: {src.reviewedAt}
                  </p>
                  <p className="smg-source-item__summary">{src.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
