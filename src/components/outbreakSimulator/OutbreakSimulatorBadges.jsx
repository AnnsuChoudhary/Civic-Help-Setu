import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/outbreakSimulatorSchema';

const SIGNAL_TYPE_META = {
  anonymised_signal: {
    label: 'Anonymised Signal',
    plainLabel: 'Anonymous Health Report',
    className: 'ohs-pill--accent',
  },
  dated_advisory: {
    label: 'Dated Official Advisory',
    plainLabel: 'Dated Official Notice',
    className: 'ohs-pill--success',
  },
  stale_circular: {
    label: 'Stale Circular (Check Date)',
    plainLabel: 'Old Notice (Check Date)',
    className: 'ohs-pill--warning',
  },
  unverified_rumour: {
    label: 'Unverified Rumour / Forward',
    plainLabel: 'Unchecked Rumour',
    className: 'ohs-pill--danger',
  },
};

export function SyntheticAndNonClinicalBanner({
  nonClinicalNotice,
  nonInferenceNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="ohs-banner-stack"
      aria-label="Fictional data, non-clinical boundary, and educational scope notice"
    >
      <div className="ohs-notice ohs-notice--synthetic">
        <div className="ohs-notice__icon" aria-hidden="true">
          <Stethoscope size={18} />
        </div>
        <div className="ohs-notice__body">
          <div className="ohs-pill-row">
            <span className="ohs-pill ohs-pill--synthetic">
              {t('outbreakSim.syntheticBadge', 'FICTIONAL & ANONYMISED DATA')}
            </span>
            <span className="ohs-pill ohs-pill--success">
              {t('outbreakSim.nonClinicalBadge', 'NO DIAGNOSIS OR TREATMENT ADVICE')}
            </span>
          </div>
          <p className="ohs-notice__text">
            {resolveTextVariant(nonClinicalNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="ohs-notice ohs-notice--non-inference">
        <div className="ohs-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="ohs-notice__body">
          <strong>
            {t(
              'outbreakSim.nonInferenceHeading',
              'Educational Only — Zero Real PII & No Risk/Eligibility Inference:'
            )}
          </strong>{' '}
          <span>
            {resolveTextVariant(nonInferenceNotice, isPlainLanguage, t)}
          </span>
        </div>
      </div>
    </section>
  );
}

export function SignalFeedCard({ item, source, isPlainLanguage = false, referenceDate, t }) {
  const meta = SIGNAL_TYPE_META[item.signalType] || SIGNAL_TYPE_META.anonymised_signal;
  const provenance = source ? evaluateSourceProvenance(source, referenceDate) : null;

  return (
    <article className="ohs-feed-card" aria-label={`Dossier item ${item.anonymisedId}`}>
      <div className="ohs-feed-card__top">
        <span className={`ohs-pill ${meta.className}`}>
          {isPlainLanguage ? meta.plainLabel : meta.label}
        </span>
        <span className="ohs-code-tag">{item.anonymisedId}</span>
        <span className="ohs-feed-card__meta">
          {t('outbreakSim.reportedDateLabel', 'Date')}: {item.reportedDate}
        </span>
      </div>
      <p className="ohs-feed-card__channel">
        <strong>{t('outbreakSim.channelLabel', 'Channel')}:</strong> {item.channel}
      </p>
      <p className="ohs-feed-card__excerpt">
        {resolveTextVariant(item.excerpt, isPlainLanguage, t)}
      </p>
      {source && (
        <div className="ohs-feed-card__source-line">
          <span>
            {t('outbreakSim.sourceIssuerLabel', 'Issuer')}: {source.authorityName}
          </span>
          {provenance?.isFlagged && (
            <span className="ohs-pill ohs-pill--warning">
              {provenance.flags.includes('UNVERIFIED_SOURCE')
                ? t('outbreakSim.flagUnverifiedShort', 'Flagged: Unverified')
                : t('outbreakSim.flagStaleShort', 'Flagged: Stale Date')}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

export function AssumptionsPanel({
  assumptions = [],
  isOpen = true,
  onToggle,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="ohs-card ohs-assumptions-card"
      aria-labelledby="ohs-assumptions-heading"
    >
      <div className="ohs-assumptions-header">
        <div className="ohs-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="ohs-assumptions-heading" className="ohs-section-title">
              {t(
                'outbreakSim.assumptionsTitle',
                'Simulator Rules & Transparency Assumptions'
              )}
            </h2>
            <p className="ohs-muted-text">
              {t(
                'outbreakSim.assumptionsSubtitle',
                'Every report and score below follows explicit educational rules—never live clinical diagnostics or real patient records.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="ohs-btn ohs-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="ohs-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('outbreakSim.hideAssumptions', 'Hide Rules')
            : t('outbreakSim.showAssumptions', 'Show Rules')}
        </button>
      </div>

      {isOpen && (
        <div id="ohs-assumptions-body" className="ohs-assumptions-table-wrap">
          <table className="ohs-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('outbreakSim.colParameter', 'Parameter')}</th>
                <th scope="col">{t('outbreakSim.colAssumedValue', 'Rule / Boundary')}</th>
                <th scope="col">{t('outbreakSim.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="ohs-code-tag">{item.id}</span>
                    <div className="ohs-param-name">
                      {resolveTextVariant(item.parameter, isPlainLanguage, t)}
                    </div>
                  </td>
                  <td>
                    <strong>{item.assumedValue}</strong>{' '}
                    <span className="ohs-muted-text">({item.unit})</span>
                  </td>
                  <td>{resolveTextVariant(item.rationale, isPlainLanguage, t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function SourceReferenceCard({
  source,
  referenceDate,
  isPlainLanguage = false,
  t,
}) {
  if (!source) return null;
  const provenance = evaluateSourceProvenance(source, referenceDate);

  return (
    <article
      className={`ohs-source-card ${
        provenance.isFlagged
          ? provenance.isOfficial
            ? 'ohs-source-card--stale'
            : 'ohs-source-card--unverified'
          : 'ohs-source-card--verified'
      }`}
    >
      <div className="ohs-source-card__top">
        <span
          className={`ohs-pill ${
            !provenance.isOfficial || !provenance.isVerified
              ? 'ohs-pill--danger'
              : provenance.isStale
              ? 'ohs-pill--warning'
              : 'ohs-pill--success'
          }`}
        >
          {provenance.isFlagged ? (
            <AlertTriangle size={13} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={13} aria-hidden="true" />
          )}
          {provenance.badgeLabel}
        </span>
        <span className="ohs-source-card__meta">
          {source.jurisdiction} • {t('outbreakSim.effectiveLabel', 'Effective')}{' '}
          {source.effectiveDate} • {t('outbreakSim.reviewedLabel', 'Reviewed')}{' '}
          {source.reviewedAt}
        </span>
      </div>

      <h3 className="ohs-source-card__title">{source.title}</h3>
      <p className="ohs-source-card__authority">{source.authorityName}</p>
      <p className="ohs-source-card__summary">
        {resolveTextVariant(source.summary, isPlainLanguage, t)}
      </p>

      {provenance.flags.length > 0 && (
        <div className="ohs-flag-row" role="note">
          {provenance.flags.map((flag) => (
            <span key={flag} className="ohs-code-tag">
              {flag}
            </span>
          ))}
        </div>
      )}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ohs-source-link"
        >
          <span>{t('outbreakSim.openOfficialPortal', 'Verify on Official Portal')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="ohs-source-unverified-note">
          {t(
            'outbreakSim.unverifiedNote',
            'Flagged unverified forward: No official portal URL exists. Do not treat as public health guidance.'
          )}
        </p>
      )}
    </article>
  );
}

export function ProvenanceAndSourcesPanel({
  provenanceSummary,
  referenceDate,
  isPlainLanguage = false,
  t,
}) {
  const {
    verifiedOfficial = [],
    staleOfficial = [],
    unverifiedInputs = [],
    hasFlaggedSources = false,
    staleThresholdDays = DEFAULT_STALE_AFTER_DAYS,
  } = provenanceSummary || {};

  return (
    <section
      className="ohs-card ohs-provenance-card"
      aria-labelledby="ohs-provenance-heading"
    >
      <div className="ohs-provenance-header">
        <div>
          <h2 id="ohs-provenance-heading" className="ohs-section-title">
            {t(
              'outbreakSim.provenanceTitle',
              'Dated Public Health References & Rumour Flags'
            )}
          </h2>
          <p className="ohs-muted-text">
            {t(
              'outbreakSim.provenanceSubtitle',
              `Official circulars older than ${staleThresholdDays} days since review or unattributed social forwards are visibly flagged.`
            )}
          </p>
        </div>
        {hasFlaggedSources && (
          <span className="ohs-pill ohs-pill--warning">
            <ShieldAlert size={14} aria-hidden="true" />
            {t('outbreakSim.flaggedBadge', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="ohs-provenance-grid">
        <div className="ohs-provenance-column">
          <h3 className="ohs-subheading">
            <BookOpen size={16} aria-hidden="true" />
            {t('outbreakSim.verifiedGroupTitle', 'Verified Official Health References')}
          </h3>
          <div className="ohs-source-list">
            {verifiedOfficial.map((entry) => (
              <SourceReferenceCard
                key={entry.source.id}
                source={entry.source}
                referenceDate={referenceDate}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            ))}
          </div>
        </div>

        <div className="ohs-provenance-column">
          <h3 className="ohs-subheading ohs-subheading--warn">
            <FileWarning size={16} aria-hidden="true" />
            {t(
              'outbreakSim.flaggedGroupTitle',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          <div className="ohs-source-list">
            {[...staleOfficial, ...unverifiedInputs].map((entry) => (
              <SourceReferenceCard
                key={entry.source.id}
                source={entry.source}
                referenceDate={referenceDate}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline, t }) {
  if (isOnline) return null;
  return (
    <div className="ohs-notice ohs-notice--offline" role="status" aria-live="polite">
      <div className="ohs-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="ohs-notice__body">
        <strong>{t('outbreakSim.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'outbreakSim.offlineBody',
            'You are currently offline. Bundled fictional outbreak scenarios and local consent-based progress continue working on your device, while external official health links require internet access.'
          )}
        </span>
      </div>
    </div>
  );
}

export function SimulatorLoadingState({ t }) {
  return (
    <section className="ohs-card ohs-state-panel" role="status" aria-live="polite">
      <p className="ohs-muted-text">
        {t('outbreakSim.loadingText', 'Loading synthetic outbreak communication scenarios...')}
      </p>
      <div className="ohs-skeleton-bar ohs-skeleton-bar--wide" aria-hidden="true" />
      <div className="ohs-skeleton-bar ohs-skeleton-bar--med" aria-hidden="true" />
    </section>
  );
}

export function SimulatorErrorState({ error, onRetry, t }) {
  return (
    <section className="ohs-card ohs-state-panel ohs-state-panel--error" role="alert">
      <div className="ohs-pill ohs-pill--danger">
        <AlertTriangle size={14} aria-hidden="true" />
        {t('outbreakSim.errorBadge', 'Scenario Pack Error')}
      </div>
      <h2 className="ohs-section-title">
        {t('outbreakSim.errorHeading', 'Unable to Load Outbreak Simulator Data')}
      </h2>
      <p className="ohs-muted-text">
        {typeof error === 'string'
          ? error
          : t(
              'outbreakSim.errorFallback',
              'The scenario schema failed validation or could not be loaded.'
            )}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="ohs-btn ohs-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('outbreakSim.retryBtn', 'Retry Loading Scenarios')}
        </button>
      )}
    </section>
  );
}

export function SimulatorEmptyState({ onReset, t }) {
  return (
    <section className="ohs-card ohs-state-panel" role="status">
      <div className="ohs-pill ohs-pill--neutral">
        <Info size={14} aria-hidden="true" />
        {t('outbreakSim.emptyBadge', 'No Scenarios Available')}
      </div>
      <h2 className="ohs-section-title">
        {t('outbreakSim.emptyHeading', 'No Practice Scenarios Loaded')}
      </h2>
      <p className="ohs-muted-text">
        {t(
          'outbreakSim.emptyBody',
          'There are currently no active outbreak communication levels in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="ohs-btn ohs-btn--primary" onClick={onReset}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('outbreakSim.reloadDefaultPackBtn', 'Reload Default Fictional Pack')}
        </button>
      )}
    </section>
  );
}

export function UnavailableScenarioState({
  scenario,
  onSelectFallback,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="ohs-card ohs-state-panel ohs-state-panel--warning"
      role="status"
      aria-live="polite"
    >
      <div className="ohs-pill ohs-pill--warning">
        <AlertTriangle size={14} aria-hidden="true" />
        {t('outbreakSim.unavailableBadge', 'Scenario Content Unavailable')}
      </div>
      <h2 className="ohs-section-title">
        {resolveTextVariant(scenario?.title, isPlainLanguage, t)}
      </h2>
      <p className="ohs-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectFallback === 'function' && (
        <button
          type="button"
          className="ohs-btn ohs-btn--primary"
          onClick={onSelectFallback}
        >
          {t('outbreakSim.switchAvailableBtn', 'Switch to Available Fictional Drill')}
        </button>
      )}
    </section>
  );
}
