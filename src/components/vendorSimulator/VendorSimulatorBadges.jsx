import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/streetVendorSimulatorSchema';

export function SyntheticAndNonInferenceBanner({
  disclaimerNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="svs-banner-stack"
      aria-label="Synthetic scenario and educational non-inference notice"
    >
      <div className="svs-notice svs-notice--synthetic">
        <div className="svs-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="svs-notice__body">
          <span className="svs-pill svs-pill--synthetic">
            {t('vendorSim.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="svs-notice__text">
            {resolveTextVariant(disclaimerNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="svs-notice svs-notice--non-inference">
        <div className="svs-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="svs-notice__body">
          <strong>
            {t(
              'vendorSim.nonInferenceHeading',
              'Educational Only — No Legal Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'vendorSim.nonInferenceBody',
              'Never enter real Aadhaar, bank details, passwords, OTPs, or personal documents. Gameplay scores are purely educational and never determine legal entitlement, CoV approval, eviction immunity, or loan eligibility.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function SourceReferenceCard({ source, referenceDate = new Date(), t }) {
  const provenance =
    source.provenance ||
    evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  return (
    <article
      className={`svs-source-card ${
        provenance.isUnverified
          ? 'svs-source-card--unverified'
          : provenance.isStale
            ? 'svs-source-card--stale'
            : 'svs-source-card--verified'
      }`}
    >
      <div className="svs-source-card__top">
        <span
          className={`svs-pill ${
            provenance.isUnverified
              ? 'svs-pill--danger'
              : provenance.isStale
                ? 'svs-pill--warning'
                : 'svs-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('vendorSim.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('vendorSim.staleBadge', 'Official — Stale Review (>180d)')
              : t('vendorSim.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="svs-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="svs-source-card__title">{source.title}</h4>
      <p className="svs-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="svs-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="svs-source-link"
        >
          <span>{t('vendorSim.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="svs-source-unverified-note">
          {t(
            'vendorSim.noOfficialLinkNote',
            'No verified official URL — flagged as unverified content and excluded from legal guidance.'
          )}
        </p>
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
  const {
    verifiedOfficial = [],
    unverifiedInputs = [],
    staleOfficial = [],
    hasFlaggedSources,
  } = provenanceSummary;

  const flaggedItems = [...staleOfficial, ...unverifiedInputs];
  const freshVerified = verifiedOfficial.filter((item) => !item.provenance.isStale);

  return (
    <section
      className="svs-card svs-provenance-panel"
      aria-labelledby="svs-provenance-heading"
    >
      <div className="svs-provenance-header">
        <div className="svs-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="svs-provenance-heading" className="svs-section-title">
            {t(
              'vendorSim.provenanceTitle',
              'Official Source Configuration, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="svs-pill svs-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('vendorSim.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="svs-provenance-grid">
        <div className="svs-provenance-col">
          <h3 className="svs-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('vendorSim.verifiedSourcesHeading', 'Verified Official Statute & ULB References')}
          </h3>
          <div className="svs-source-list">
            {freshVerified.map(({ source, provenance }) => (
              <SourceReferenceCard
                key={source.id}
                source={{ ...source, provenance }}
                referenceDate={referenceDate}
                t={t}
              />
            ))}
          </div>
        </div>

        <div className="svs-provenance-col">
          <h3 className="svs-subheading svs-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'vendorSim.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="svs-muted-text">
              {t(
                'vendorSim.noFlaggedSources',
                'All referenced sources are currently verified and within the 180-day review window.'
              )}
            </p>
          ) : (
            <div className="svs-source-list">
              {flaggedItems.map(({ source, provenance }) => (
                <SourceReferenceCard
                  key={source.id}
                  source={{ ...source, provenance }}
                  referenceDate={referenceDate}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline, t }) {
  if (isOnline) return null;
  return (
    <div className="svs-notice svs-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('vendorSim.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'vendorSim.offlineBody',
            'Your connection appears offline. Bundled synthetic scenarios, evidence locker items, and consent-gated local progress work offline; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function SimulatorLoadingState({ t }) {
  return (
    <div className="svs-card svs-state-panel" role="status" aria-live="polite">
      <div className="svs-skeleton-bar svs-skeleton-bar--wide" />
      <div className="svs-skeleton-bar svs-skeleton-bar--med" />
      <div className="svs-skeleton-bar" />
      <p className="svs-muted-text">
        {t(
          'vendorSim.loadingMessage',
          'Loading synthetic street vendor scenarios, State/ULB rules, and evidence cases...'
        )}
      </p>
    </div>
  );
}

export function SimulatorErrorState({ error, onRetry, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'vendorSim.errorFallback',
          'Unable to load or validate the street vendor scenario pack.'
        );
  return (
    <div className="svs-card svs-state-panel svs-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('vendorSim.errorTitle', 'Simulator Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="svs-btn svs-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('vendorSim.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function SimulatorEmptyState({ onReset, t }) {
  return (
    <div className="svs-card svs-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('vendorSim.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="svs-muted-text">
        {t(
          'vendorSim.emptyBody',
          'No street vendor simulation stages or State/ULB configurations are currently available in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="svs-btn svs-btn--secondary" onClick={onReset}>
          {t('vendorSim.reloadDefault', 'Restore Default Synthetic Pack')}
        </button>
      )}
    </div>
  );
}

export function UnavailableUlbScenarioState({
  ulbConfig,
  isPlainLanguage = false,
  onSelectFallback,
  t,
}) {
  return (
    <div
      className="svs-card svs-state-panel svs-state-panel--warning"
      role="status"
      aria-live="polite"
    >
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('vendorSim.unavailableTitle', 'State / ULB Rule Pack Temporarily Unavailable')}
      </h2>
      <p className="svs-unavailable-label">
        <strong>{resolveTextVariant(ulbConfig?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>{resolveTextVariant(ulbConfig?.unavailableReason, isPlainLanguage, t)}</p>
      {typeof onSelectFallback === 'function' && (
        <button
          type="button"
          className="svs-btn svs-btn--primary"
          onClick={onSelectFallback}
        >
          {t('vendorSim.switchToAvailable', 'Switch to Available Synthetic State/ULB')}
        </button>
      )}
    </div>
  );
}
