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
} from '../../data/energyTransitionSchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="ces-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="ces-notice ces-notice--synthetic">
        <div className="ces-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="ces-notice__body">
          <span className="ces-pill ces-pill--synthetic">
            {t('energySim.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="ces-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="ces-notice ces-notice--non-inference">
        <div className="ces-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="ces-notice__body">
          <strong>
            {t(
              'energySim.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'energySim.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or documents are collected. Your simulator score never determines legal entitlement, PM Surya Ghar subsidy eligibility, tariff category, or credit risk.'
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
      className="ces-card ces-assumptions-card"
      aria-labelledby="ces-assumptions-heading"
    >
      <div className="ces-assumptions-header">
        <div className="ces-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="ces-assumptions-heading" className="ces-section-title">
              {t(
                'energySim.assumptionsTitle',
                'Model Assumptions (Transparent & Non-Forecast)'
              )}
            </h2>
            <p className="ces-muted-text">
              {t(
                'energySim.assumptionsSubtitle',
                'Every simulated metric below uses simplified educational assumptions rather than live utility forecasts.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="ces-btn ces-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="ces-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('energySim.hideAssumptions', 'Hide Assumptions')
            : t('energySim.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="ces-assumptions-body" className="ces-assumptions-table-wrap">
          <table className="ces-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('energySim.colParameter', 'Parameter')}</th>
                <th scope="col">{t('energySim.colAssumedValue', 'Synthetic Assumption')}</th>
                <th scope="col">{t('energySim.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="ces-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="ces-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="ces-muted-text">({item.unit})</span>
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
      className={`ces-source-card ${
        provenance.isUnverified
          ? 'ces-source-card--unverified'
          : provenance.isStale
            ? 'ces-source-card--stale'
            : 'ces-source-card--verified'
      }`}
    >
      <div className="ces-source-card__top">
        <span
          className={`ces-pill ${
            provenance.isUnverified
              ? 'ces-pill--danger'
              : provenance.isStale
                ? 'ces-pill--warning'
                : 'ces-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('energySim.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('energySim.staleBadge', 'Official — Stale Review (>180d)')
              : t('energySim.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="ces-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="ces-source-card__title">{source.title}</h4>
      <p className="ces-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="ces-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ces-source-link"
        >
          <span>{t('energySim.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="ces-source-unverified-note">
          {t(
            'energySim.noOfficialLinkNote',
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
  const { verifiedOfficial = [], unverifiedInputs = [], staleOfficial = [], hasFlaggedSources } =
    provenanceSummary;

  const flaggedItems = [...staleOfficial, ...unverifiedInputs];
  const freshVerified = verifiedOfficial.filter((item) => !item.provenance.isStale);

  return (
    <section
      className="ces-card ces-provenance-panel"
      aria-labelledby="ces-provenance-heading"
    >
      <div className="ces-provenance-header">
        <div className="ces-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="ces-provenance-heading" className="ces-section-title">
            {t(
              'energySim.provenanceTitle',
              'Source Provenance, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="ces-pill ces-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('energySim.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="ces-provenance-grid">
        <div className="ces-provenance-col">
          <h3 className="ces-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('energySim.verifiedSourcesHeading', 'Verified Official Policy & Grid References')}
          </h3>
          <div className="ces-source-list">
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

        <div className="ces-provenance-col">
          <h3 className="ces-subheading ces-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'energySim.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="ces-muted-text">
              {t('energySim.noFlaggedSources', 'All referenced sources are currently verified and within review window.')}
            </p>
          ) : (
            <div className="ces-source-list">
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
    <div className="ces-notice ces-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('energySim.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'energySim.offlineBody',
            'Your connection appears offline. Bundled synthetic scenarios and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function SimulatorLoadingState({ t }) {
  return (
    <div className="ces-card ces-state-panel" role="status" aria-live="polite">
      <div className="ces-skeleton-bar ces-skeleton-bar--wide" />
      <div className="ces-skeleton-bar ces-skeleton-bar--med" />
      <div className="ces-skeleton-bar" />
      <p className="ces-muted-text">
        {t('energySim.loadingMessage', 'Loading synthetic community energy scenarios...')}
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
          'energySim.errorFallback',
          'Unable to load or validate the energy transition scenario pack.'
        );
  return (
    <div className="ces-card ces-state-panel ces-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('energySim.errorTitle', 'Simulator Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="ces-btn ces-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('energySim.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function SimulatorEmptyState({ onReset, t }) {
  return (
    <div className="ces-card ces-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('energySim.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="ces-muted-text">
        {t(
          'energySim.emptyBody',
          'No community energy transition stages or feeder scenarios are currently configured in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="ces-btn ces-btn--secondary" onClick={onReset}>
          {t('energySim.reloadDefault', 'Restore Default Synthetic Pack')}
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
    <div className="ces-card ces-state-panel ces-state-panel--warning" role="status" aria-live="polite">
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('energySim.unavailableTitle', 'Scenario Data Temporarily Unavailable')}
      </h2>
      <p className="ces-unavailable-label">
        <strong>{resolveTextVariant(scenario?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="ces-btn ces-btn--primary" onClick={onSelectFallback}>
          {t('energySim.switchToAvailable', 'Switch to Available Synthetic Feeder')}
        </button>
      )}
    </div>
  );
}
