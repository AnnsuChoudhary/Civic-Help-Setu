import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/municipalContractSchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="mcm-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="mcm-notice mcm-notice--synthetic">
        <div className="mcm-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="mcm-notice__body">
          <span className="mcm-pill mcm-pill--synthetic">
            {t('contractMonitor.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="mcm-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="mcm-notice mcm-notice--non-inference">
        <div className="mcm-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="mcm-notice__body">
          <strong>
            {t(
              'contractMonitor.nonInferenceHeading',
              'Educational Only — No Legal, Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'contractMonitor.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or personal documents are collected. Gameplay scores never evaluate real vendors, officials, legal entitlement, or risk.'
            )}
          </span>
        </div>
      </div>
    </section>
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
      className="mcm-card mcm-assumptions-card"
      aria-labelledby="mcm-assumptions-heading"
    >
      <div className="mcm-assumptions-header">
        <div className="mcm-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="mcm-assumptions-heading" className="mcm-section-title">
              {t(
                'contractMonitor.assumptionsTitle',
                'Audit Thresholds & Modeling Assumptions (Synthetic)'
              )}
            </h2>
            <p className="mcm-muted-text">
              {t(
                'contractMonitor.assumptionsSubtitle',
                'Every threshold below is an educational rule-of-thumb for comparing synthetic contract records.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="mcm-btn mcm-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="mcm-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('contractMonitor.hideAssumptions', 'Hide Assumptions')
            : t('contractMonitor.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="mcm-assumptions-body" className="mcm-table-wrap">
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">{t('contractMonitor.colParameter', 'Parameter')}</th>
                <th scope="col">{t('contractMonitor.colAssumedValue', 'Synthetic Rule')}</th>
                <th scope="col">{t('contractMonitor.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="mcm-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="mcm-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="mcm-muted-text">({item.unit})</span>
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

export function SourceReferenceCard({ source, referenceDate = new Date(), t }) {
  const provenance =
    source.provenance ||
    evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  return (
    <article
      className={`mcm-source-card ${
        provenance.isUnverified
          ? 'mcm-source-card--unverified'
          : provenance.isStale
            ? 'mcm-source-card--stale'
            : 'mcm-source-card--verified'
      }`}
    >
      <div className="mcm-source-card__top">
        <span
          className={`mcm-pill ${
            provenance.isUnverified
              ? 'mcm-pill--danger'
              : provenance.isStale
                ? 'mcm-pill--warning'
                : 'mcm-pill--success'
          }`}
        >
          {provenance.statusLabel}
        </span>
        <span className="mcm-code-tag">{source.id}</span>
      </div>

      <h3 className="mcm-source-card__title">{source.title}</h3>
      <p className="mcm-source-card__meta">
        <span>
          <strong>{t('contractMonitor.authorityLabel', 'Authority:')}</strong>{' '}
          {source.authority}
        </span>
        <span>
          <strong>{t('contractMonitor.jurisdictionLabel', 'Jurisdiction:')}</strong>{' '}
          {source.jurisdiction}
        </span>
        <span>
          <strong>{t('contractMonitor.effectiveDateLabel', 'Effective Date:')}</strong>{' '}
          {source.effectiveDate}
        </span>
        {source.lastVerifiedAt && (
          <span>
            <strong>{t('contractMonitor.lastVerifiedLabel', 'Last Verified:')}</strong>{' '}
            {source.lastVerifiedAt}
          </span>
        )}
      </p>

      {source.summary && <p className="mcm-source-card__summary">{source.summary}</p>}

      {provenance.warningReason && (
        <div className="mcm-source-warning" role="note">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>{provenance.warningReason}</span>
        </div>
      )}

      {source.url && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mcm-source-link"
        >
          <span>{t('contractMonitor.openOfficialSource', 'Official Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export function ProvenanceAndSourcesPanel({
  provenanceSummary,
  referenceDate = new Date(),
  t,
}) {
  if (!provenanceSummary) return null;
  const { sources = [], verifiedCount, staleCount, unverifiedCount } = provenanceSummary;

  return (
    <section
      className="mcm-card mcm-sources-panel"
      aria-labelledby="mcm-sources-heading"
    >
      <div className="mcm-sources-header">
        <div>
          <h2 id="mcm-sources-heading" className="mcm-section-title">
            <BookOpen size={18} aria-hidden="true" />{' '}
            {t(
              'contractMonitor.sourcesHeading',
              'Official Procurement References & Verification Status'
            )}
          </h2>
          <p className="mcm-muted-text">
            {t(
              'contractMonitor.sourcesSubtitle',
              'Every legal or public-works rule shows its jurisdiction, effective date, and freshness. Stale or unverified items are explicitly flagged.'
            )}
          </p>
        </div>
        <div className="mcm-sources-counts">
          <span className="mcm-pill mcm-pill--success">
            <CheckCircle2 size={13} aria-hidden="true" /> {verifiedCount} Verified
          </span>
          {staleCount > 0 && (
            <span className="mcm-pill mcm-pill--warning">
              <AlertTriangle size={13} aria-hidden="true" /> {staleCount} Stale
            </span>
          )}
          {unverifiedCount > 0 && (
            <span className="mcm-pill mcm-pill--danger">
              <ShieldAlert size={13} aria-hidden="true" /> {unverifiedCount} Unverified
            </span>
          )}
        </div>
      </div>

      <div className="mcm-sources-grid">
        {sources.map((src) => (
          <SourceReferenceCard
            key={src.id}
            source={src}
            referenceDate={referenceDate}
            t={t}
          />
        ))}
      </div>
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline = true, t }) {
  if (isOnline) return null;
  return (
    <div className="mcm-notice mcm-notice--offline" role="status" aria-live="polite">
      <div className="mcm-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="mcm-notice__body">
        <strong>{t('contractMonitor.offlineTitle', 'Offline Mode Active:')}</strong>{' '}
        <span>
          {t(
            'contractMonitor.offlineBody',
            'Your device appears offline. All synthetic contract dossiers and scoring run locally in your browser; external reference links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function MonitorLoadingState({ t }) {
  return (
    <section
      className="mcm-card mcm-state-card"
      role="status"
      aria-live="polite"
      aria-label="Loading municipal contract monitor"
    >
      <div className="mcm-skeleton mcm-skeleton--title" />
      <div className="mcm-skeleton mcm-skeleton--line" />
      <div className="mcm-skeleton mcm-skeleton--line" />
      <p className="mcm-muted-text">
        {t(
          'contractMonitor.loadingLabel',
          'Loading synthetic municipal contract dossiers and provenance checks...'
        )}
      </p>
    </section>
  );
}

export function MonitorEmptyState({ onReset = null, t }) {
  return (
    <section className="mcm-card mcm-state-card" role="region" aria-label="Empty scenario pack">
      <Info size={24} aria-hidden="true" />
      <h2>{t('contractMonitor.emptyTitle', 'No Contract Scenarios Available')}</h2>
      <p className="mcm-muted-text">
        {t(
          'contractMonitor.emptyBody',
          'The contract monitor scenario pack has no playable levels right now.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="mcm-btn mcm-btn--primary" onClick={onReset}>
          <RefreshCw size={15} aria-hidden="true" />{' '}
          {t('contractMonitor.reloadDefaultPack', 'Load Default Scenarios')}
        </button>
      )}
    </section>
  );
}

export function MonitorErrorState({ error, onRetry = null, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'contractMonitor.genericError',
          'Unable to load or validate the municipal contract scenario pack.'
        );

  return (
    <section className="mcm-card mcm-state-card mcm-state-card--error" role="alert">
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>{t('contractMonitor.errorTitle', 'Monitor Pack Unavailable')}</h2>
      <p className="mcm-muted-text">{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="mcm-btn mcm-btn--primary" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" />{' '}
          {t('contractMonitor.retryAction', 'Retry')}
        </button>
      )}
    </section>
  );
}

export function UnavailableScenarioState({
  scenario,
  isPlainLanguage = false,
  onSelectAvailable,
  t,
}) {
  return (
    <section
      className="mcm-card mcm-state-card mcm-state-card--warning"
      role="status"
      aria-live="polite"
    >
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>
        {t('contractMonitor.unavailableTitle', 'Contract Dossier Temporarily Unavailable')}
      </h2>
      <p className="mcm-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectAvailable === 'function' && (
        <button
          type="button"
          className="mcm-btn mcm-btn--primary"
          onClick={onSelectAvailable}
        >
          {t(
            'contractMonitor.switchAvailableAction',
            'Switch to Available Synthetic Contract'
          )}
        </button>
      )}
    </section>
  );
}
