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
} from '../../data/accessibilityRouteSchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="arb-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="arb-notice arb-notice--synthetic">
        <div className="arb-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="arb-notice__body">
          <span className="arb-pill arb-pill--synthetic">
            {t('routeBuilder.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="arb-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="arb-notice arb-notice--non-inference">
        <div className="arb-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="arb-notice__body">
          <strong>
            {t(
              'routeBuilder.nonInferenceHeading',
              'Educational Only — No Eligibility, Risk, Credibility, or Entitlement Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'routeBuilder.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or personal documents are collected. Gameplay scores never determine disability status, legal entitlement, credit risk, or live street routing.'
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
      className="arb-card arb-assumptions-card"
      aria-labelledby="arb-assumptions-heading"
    >
      <div className="arb-assumptions-header">
        <div className="arb-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="arb-assumptions-heading" className="arb-section-title">
              {t(
                'routeBuilder.assumptionsTitle',
                'Accessibility Model Assumptions (Transparent & Educational)'
              )}
            </h2>
            <p className="arb-muted-text">
              {t(
                'routeBuilder.assumptionsSubtitle',
                'Each barrier check uses simplified educational thresholds from national standards rather than live municipal survey telemetry.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="arb-btn arb-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="arb-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('routeBuilder.hideAssumptions', 'Hide Assumptions')
            : t('routeBuilder.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="arb-assumptions-body" className="arb-assumptions-table-wrap">
          <table className="arb-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('routeBuilder.colParameter', 'Parameter')}</th>
                <th scope="col">{t('routeBuilder.colAssumedValue', 'Educational Rule')}</th>
                <th scope="col">{t('routeBuilder.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="arb-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="arb-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="arb-muted-text">({item.unit})</span>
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
      className={`arb-source-card ${
        provenance.isUnverified
          ? 'arb-source-card--unverified'
          : provenance.isStale
            ? 'arb-source-card--stale'
            : 'arb-source-card--verified'
      }`}
    >
      <div className="arb-source-card__top">
        <span
          className={`arb-pill ${
            provenance.isUnverified
              ? 'arb-pill--danger'
              : provenance.isStale
                ? 'arb-pill--warning'
                : 'arb-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('routeBuilder.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('routeBuilder.staleBadge', 'Official — Stale Review (>180d)')
              : t('routeBuilder.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="arb-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="arb-source-card__title">{source.title}</h4>
      <p className="arb-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="arb-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="arb-source-link"
        >
          <span>{t('routeBuilder.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="arb-source-unverified-note">
          {t(
            'routeBuilder.noOfficialLinkNote',
            'No verified official URL — treated strictly as unverified illustrative feedback.'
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
  const { verifiedOfficial = [], flaggedSources = [] } = provenanceSummary;
  const hasFlaggedSources = flaggedSources.length > 0;

  return (
    <section
      className="arb-card arb-provenance-panel"
      aria-labelledby="arb-provenance-heading"
    >
      <div className="arb-provenance-header">
        <div className="arb-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="arb-provenance-heading" className="arb-section-title">
            {t(
              'routeBuilder.provenanceTitle',
              'Accessibility Standards, Jurisdiction & Source Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="arb-pill arb-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('routeBuilder.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="arb-provenance-grid">
        <div className="arb-provenance-col">
          <h3 className="arb-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t(
              'routeBuilder.verifiedSourcesHeading',
              'Verified Official Accessibility Standards'
            )}
          </h3>
          <div className="arb-source-list">
            {verifiedOfficial.map((item) => (
              <SourceReferenceCard
                key={item.id}
                source={item}
                referenceDate={referenceDate}
                t={t}
              />
            ))}
          </div>
        </div>

        <div className="arb-provenance-col">
          <h3 className="arb-subheading arb-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'routeBuilder.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedSources.length === 0 ? (
            <p className="arb-muted-text">
              {t(
                'routeBuilder.noFlaggedSources',
                'All referenced sources are currently verified and within review window.'
              )}
            </p>
          ) : (
            <div className="arb-source-list">
              {flaggedSources.map((item) => (
                <SourceReferenceCard
                  key={item.id}
                  source={item}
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
    <div className="arb-notice arb-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('routeBuilder.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'routeBuilder.offlineBody',
            'Your connection appears offline. Bundled fictional route scenarios and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function RouteBuilderLoadingState({ t }) {
  return (
    <div className="arb-card arb-state-panel" role="status" aria-live="polite">
      <div className="arb-skeleton-bar arb-skeleton-bar--wide" />
      <div className="arb-skeleton-bar arb-skeleton-bar--med" />
      <div className="arb-skeleton-bar" />
      <p className="arb-muted-text">
        {t('routeBuilder.loadingMessage', 'Loading fictional accessibility route scenarios...')}
      </p>
    </div>
  );
}

export function RouteBuilderErrorState({ error, onRetry, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'routeBuilder.errorFallback',
          'Unable to load or validate the accessibility route scenario pack.'
        );
  return (
    <div className="arb-card arb-state-panel arb-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('routeBuilder.errorTitle', 'Route Builder Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="arb-btn arb-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('routeBuilder.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function RouteBuilderEmptyState({ onReset, t }) {
  return (
    <div className="arb-card arb-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('routeBuilder.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="arb-muted-text">
        {t(
          'routeBuilder.emptyBody',
          'No fictional corridors or repair stages are currently configured in this scenario pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="arb-btn arb-btn--secondary" onClick={onReset}>
          {t('routeBuilder.reloadDefault', 'Restore Default Fictional Pack')}
        </button>
      )}
    </div>
  );
}

export function UnavailableScenarioState({
  scenario,
  isPlainLanguage = false,
  onSelectFallback,
  t,
}) {
  return (
    <div
      className="arb-card arb-state-panel arb-state-panel--warning"
      role="status"
      aria-live="polite"
    >
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('routeBuilder.unavailableTitle', 'Corridor Data Temporarily Unavailable')}
      </h2>
      <p className="arb-unavailable-label">
        <strong>{resolveTextVariant(scenario?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>{resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}</p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="arb-btn arb-btn--primary" onClick={onSelectFallback}>
          {t('routeBuilder.switchToAvailable', 'Switch to Available Fictional Corridor')}
        </button>
      )}
    </div>
  );
}
