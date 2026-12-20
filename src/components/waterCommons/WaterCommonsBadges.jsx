import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  Megaphone,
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
} from '../../data/waterCommonsSchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="wcs-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="wcs-notice wcs-notice--synthetic">
        <div className="wcs-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="wcs-notice__body">
          <span className="wcs-pill wcs-pill--synthetic">
            {t('waterCommons.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="wcs-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="wcs-notice wcs-notice--non-inference">
        <div className="wcs-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="wcs-notice__body">
          <strong>
            {t(
              'waterCommons.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'waterCommons.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or documents are collected. Your simulation score never determines legal water entitlement, subsidy eligibility, tariff category, credibility, or household risk.'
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
      className="wcs-card wcs-assumptions-card"
      aria-labelledby="wcs-assumptions-heading"
    >
      <div className="wcs-assumptions-header">
        <div className="wcs-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="wcs-assumptions-heading" className="wcs-section-title">
              {t(
                'waterCommons.assumptionsTitle',
                'Model Assumptions (Transparent & Non-Forecast)'
              )}
            </h2>
            <p className="wcs-muted-text">
              {t(
                'waterCommons.assumptionsSubtitle',
                'Every simulated metric uses explicit educational assumptions rather than live aquifer or municipal forecasts.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="wcs-btn wcs-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="wcs-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('waterCommons.hideAssumptions', 'Hide Assumptions')
            : t('waterCommons.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="wcs-assumptions-body" className="wcs-assumptions-table-wrap">
          <table className="wcs-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('waterCommons.colParameter', 'Parameter')}</th>
                <th scope="col">{t('waterCommons.colAssumedValue', 'Synthetic Assumption')}</th>
                <th scope="col">{t('waterCommons.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="wcs-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="wcs-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="wcs-muted-text">({item.unit})</span>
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

export function ReportingPathwaysPanel({
  pathways = [],
  sourcesMap = {},
  isPlainLanguage = false,
  t,
}) {
  if (!Array.isArray(pathways) || pathways.length === 0) return null;

  return (
    <section
      className="wcs-card wcs-pathways-panel"
      aria-labelledby="wcs-pathways-heading"
    >
      <div className="wcs-pathways-header">
        <Megaphone size={18} aria-hidden="true" />
        <div>
          <h2 id="wcs-pathways-heading" className="wcs-section-title">
            {t(
              'waterCommons.reportingPathwaysTitle',
              'Community Reporting Pathways (Privacy-Safe Civic Escalation)'
            )}
          </h2>
          <p className="wcs-muted-text">
            {t(
              'waterCommons.reportingPathwaysSubtitle',
              'How residents can report pipe leaks, contamination alerts, drying wells, or unfair supply using location codes and evidence—without personal IDs or OTPs.'
            )}
          </p>
        </div>
      </div>

      <div className="wcs-pathways-grid">
        {pathways.map((pathway) => {
          const citedSource = sourcesMap?.[pathway.sourceId];
          return (
            <article key={pathway.id} className="wcs-pathway-card">
              <h3 className="wcs-pathway-card__title">
                {resolveTextVariant(pathway.issueType, isPlainLanguage, t)}
              </h3>
              <dl className="wcs-pathway-dl">
                <div>
                  <dt>{t('waterCommons.firstContactLabel', 'First Point of Contact')}</dt>
                  <dd>{resolveTextVariant(pathway.firstPointOfContact, isPlainLanguage, t)}</dd>
                </div>
                <div>
                  <dt>{t('waterCommons.escalationLabel', 'Escalation Channel')}</dt>
                  <dd>{resolveTextVariant(pathway.escalationChannel, isPlainLanguage, t)}</dd>
                </div>
                <div>
                  <dt>{t('waterCommons.evidenceLabel', 'Helpful Evidence (No PII)')}</dt>
                  <dd>{resolveTextVariant(pathway.evidenceToCollect, isPlainLanguage, t)}</dd>
                </div>
              </dl>

              <div className="wcs-pathway-card__footer">
                {citedSource && (
                  <span className="wcs-muted-text wcs-pathway-source">
                    Ref: {citedSource.jurisdiction} ({citedSource.effectiveDate})
                  </span>
                )}
                {pathway.internalRoute && (
                  <Link className="wcs-source-link" to={pathway.internalRoute}>
                    {t('waterCommons.openCivicTool', 'Open Civic Help Setu Guide')}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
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
      className={`wcs-source-card ${
        provenance.isUnverified
          ? 'wcs-source-card--unverified'
          : provenance.isStale
            ? 'wcs-source-card--stale'
            : 'wcs-source-card--verified'
      }`}
    >
      <div className="wcs-source-card__top">
        <span
          className={`wcs-pill ${
            provenance.isUnverified
              ? 'wcs-pill--danger'
              : provenance.isStale
                ? 'wcs-pill--warning'
                : 'wcs-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('waterCommons.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('waterCommons.staleBadge', 'Official — Stale Review (>180d)')
              : t('waterCommons.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="wcs-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="wcs-source-card__title">{source.title}</h4>
      <p className="wcs-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="wcs-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="wcs-source-link"
        >
          <span>{t('waterCommons.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="wcs-source-unverified-note">
          {t(
            'waterCommons.noOfficialLinkNote',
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
      className="wcs-card wcs-provenance-panel"
      aria-labelledby="wcs-provenance-heading"
    >
      <div className="wcs-provenance-header">
        <div className="wcs-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="wcs-provenance-heading" className="wcs-section-title">
            {t(
              'waterCommons.provenanceTitle',
              'Source Provenance, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="wcs-pill wcs-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('waterCommons.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="wcs-provenance-grid">
        <div className="wcs-provenance-col">
          <h3 className="wcs-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('waterCommons.verifiedSourcesHeading', 'Verified Official Water & Sanitation References')}
          </h3>
          <div className="wcs-source-list">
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

        <div className="wcs-provenance-col">
          <h3 className="wcs-subheading wcs-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'waterCommons.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="wcs-muted-text">
              {t('waterCommons.noFlaggedSources', 'All referenced sources are currently verified and within review window.')}
            </p>
          ) : (
            <div className="wcs-source-list">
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
    <div className="wcs-notice wcs-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('waterCommons.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'waterCommons.offlineBody',
            'Your connection appears offline. Bundled synthetic watershed scenarios and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function SimulatorLoadingState({ t }) {
  return (
    <div className="wcs-card wcs-state-panel" role="status" aria-live="polite">
      <div className="wcs-skeleton-bar wcs-skeleton-bar--wide" />
      <div className="wcs-skeleton-bar wcs-skeleton-bar--med" />
      <div className="wcs-skeleton-bar" />
      <p className="wcs-muted-text">
        {t('waterCommons.loadingMessage', 'Loading synthetic local water commons scenarios...')}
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
          'waterCommons.errorFallback',
          'Unable to load or validate the water commons scenario pack.'
        );
  return (
    <div className="wcs-card wcs-state-panel wcs-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('waterCommons.errorTitle', 'Simulator Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="wcs-btn wcs-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('waterCommons.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function SimulatorEmptyState({ onReset, t }) {
  return (
    <div className="wcs-card wcs-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('waterCommons.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="wcs-muted-text">
        {t(
          'waterCommons.emptyBody',
          'No water commons stages or watershed scenarios are currently configured in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="wcs-btn wcs-btn--secondary" onClick={onReset}>
          {t('waterCommons.reloadDefault', 'Restore Default Synthetic Pack')}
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
    <div className="wcs-card wcs-state-panel wcs-state-panel--warning" role="status" aria-live="polite">
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('waterCommons.unavailableTitle', 'Scenario Data Temporarily Unavailable')}
      </h2>
      <p className="wcs-unavailable-label">
        <strong>{resolveTextVariant(scenario?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="wcs-btn wcs-btn--primary" onClick={onSelectFallback}>
          {t('waterCommons.switchToAvailable', 'Switch to Available Synthetic Watershed')}
        </button>
      )}
    </div>
  );
}
