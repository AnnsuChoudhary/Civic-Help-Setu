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
} from '../../data/transitRescueSchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="ptr-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="ptr-notice ptr-notice--synthetic">
        <div className="ptr-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="ptr-notice__body">
          <span className="ptr-pill ptr-pill--synthetic">
            {t('transitRescue.syntheticBadge', 'FICTIONAL / SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="ptr-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="ptr-notice ptr-notice--non-inference">
        <div className="ptr-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="ptr-notice__body">
          <strong>
            {t(
              'transitRescue.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'transitRescue.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or personal documents are collected. Your puzzle score never determines legal eligibility, transit concession entitlement, credibility, or risk.'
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
      className="ptr-card ptr-assumptions-card"
      aria-labelledby="ptr-assumptions-heading"
    >
      <div className="ptr-assumptions-header">
        <div className="ptr-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="ptr-assumptions-heading" className="ptr-section-title">
              {t(
                'transitRescue.assumptionsTitle',
                'Puzzle Assumptions (Transparent & Non-Forecast)'
              )}
            </h2>
            <p className="ptr-muted-text">
              {t(
                'transitRescue.assumptionsSubtitle',
                'Every fare cap, bus headway, and transfer buffer below is a simplified educational model rather than a live timetable.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="ptr-btn ptr-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="ptr-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('transitRescue.hideAssumptions', 'Hide Assumptions')
            : t('transitRescue.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="ptr-assumptions-body" className="ptr-assumptions-table-wrap">
          <table className="ptr-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('transitRescue.colParameter', 'Parameter')}</th>
                <th scope="col">{t('transitRescue.colAssumedValue', 'Synthetic Assumption')}</th>
                <th scope="col">{t('transitRescue.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="ptr-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="ptr-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="ptr-muted-text">({item.unit})</span>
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

export function ComplaintRoutesPanel({
  complaintRoutes = [],
  sourcesMap = {},
  isPlainLanguage = false,
  t,
}) {
  if (!Array.isArray(complaintRoutes) || complaintRoutes.length === 0) return null;

  return (
    <section
      className="ptr-card ptr-complaints-panel"
      aria-labelledby="ptr-complaints-heading"
    >
      <div className="ptr-complaints-header">
        <Megaphone size={18} aria-hidden="true" />
        <div>
          <h2 id="ptr-complaints-heading" className="ptr-section-title">
            {t(
              'transitRescue.complaintsTitle',
              'Service-Complaint & Accessibility Escalation Routes'
            )}
          </h2>
          <p className="ptr-muted-text">
            {t(
              'transitRescue.complaintsSubtitle',
              'Educational guide to official grievance paths when buses skip stops, lifts fail, or fares are overcharged—using operational trip details only.'
            )}
          </p>
        </div>
      </div>

      <div className="ptr-complaints-grid">
        {complaintRoutes.map((route) => (
          <article key={route.id} className="ptr-complaint-card">
            <div className="ptr-complaint-card__top">
              <span className="ptr-code-tag">{route.id}</span>
              <span className="ptr-pill ptr-pill--accent">{route.slaWindow}</span>
            </div>
            <h3 className="ptr-complaint-card__trigger">
              {resolveTextVariant(route.triggerCondition, isPlainLanguage, t)}
            </h3>
            <dl className="ptr-complaint-dl">
              <div>
                <dt>{t('transitRescue.primaryChannel', 'Primary Desk')}</dt>
                <dd>{resolveTextVariant(route.primaryChannel, isPlainLanguage, t)}</dd>
              </div>
              <div>
                <dt>{t('transitRescue.escalationChannel', 'Escalation Authority')}</dt>
                <dd>{resolveTextVariant(route.escalationChannel, isPlainLanguage, t)}</dd>
              </div>
              <div>
                <dt>{t('transitRescue.evidenceToNote', 'Non-Sensitive Evidence to Note')}</dt>
                <dd>{resolveTextVariant(route.evidenceToNote, isPlainLanguage, t)}</dd>
              </div>
            </dl>
            <div className="ptr-complaint-sources">
              {(route.sourceIds || []).map((id) => {
                const src = sourcesMap[id];
                if (!src) return null;
                return (
                  <span key={id} className="ptr-code-tag">
                    {src.authorityName} ({src.effectiveDate})
                  </span>
                );
              })}
            </div>
          </article>
        ))}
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
      className={`ptr-source-card ${
        provenance.isUnverified
          ? 'ptr-source-card--unverified'
          : provenance.isStale
            ? 'ptr-source-card--stale'
            : 'ptr-source-card--verified'
      }`}
    >
      <div className="ptr-source-card__top">
        <span
          className={`ptr-pill ${
            provenance.isUnverified
              ? 'ptr-pill--danger'
              : provenance.isStale
                ? 'ptr-pill--warning'
                : 'ptr-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('transitRescue.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('transitRescue.staleBadge', 'Official — Stale Review (>180d)')
              : t('transitRescue.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="ptr-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="ptr-source-card__title">{source.title}</h4>
      <p className="ptr-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="ptr-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ptr-source-link"
        >
          <span>{t('transitRescue.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="ptr-source-unverified-note">
          {t(
            'transitRescue.noOfficialLinkNote',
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
      className="ptr-card ptr-provenance-panel"
      aria-labelledby="ptr-provenance-heading"
    >
      <div className="ptr-provenance-header">
        <div className="ptr-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="ptr-provenance-heading" className="ptr-section-title">
            {t(
              'transitRescue.provenanceTitle',
              'Source Provenance, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="ptr-pill ptr-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('transitRescue.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="ptr-provenance-grid">
        <div className="ptr-provenance-col">
          <h3 className="ptr-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('transitRescue.verifiedSourcesHeading', 'Verified Official Transport & Accessibility References')}
          </h3>
          <div className="ptr-source-list">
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

        <div className="ptr-provenance-col">
          <h3 className="ptr-subheading ptr-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'transitRescue.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="ptr-muted-text">
              {t('transitRescue.noFlaggedSources', 'All referenced sources are currently verified and within review window.')}
            </p>
          ) : (
            <div className="ptr-source-list">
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
    <div className="ptr-notice ptr-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('transitRescue.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'transitRescue.offlineBody',
            'Your connection appears offline. Bundled synthetic transit corridors and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function TransitLoadingState({ t }) {
  return (
    <div className="ptr-card ptr-state-panel" role="status" aria-live="polite">
      <div className="ptr-skeleton-bar ptr-skeleton-bar--wide" />
      <div className="ptr-skeleton-bar ptr-skeleton-bar--med" />
      <div className="ptr-skeleton-bar" />
      <p className="ptr-muted-text">
        {t('transitRescue.loadingMessage', 'Loading synthetic public transit corridors...')}
      </p>
    </div>
  );
}

export function TransitErrorState({ error, onRetry, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'transitRescue.errorFallback',
          'Unable to load or validate the transit rescue scenario pack.'
        );
  return (
    <div className="ptr-card ptr-state-panel ptr-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('transitRescue.errorTitle', 'Transit Puzzle Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="ptr-btn ptr-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('transitRescue.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function TransitEmptyState({ onReset, t }) {
  return (
    <div className="ptr-card ptr-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('transitRescue.emptyTitle', 'No Transit Scenarios Loaded')}</h2>
      <p className="ptr-muted-text">
        {t(
          'transitRescue.emptyBody',
          'No last-mile route stages or transit corridors are currently configured in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="ptr-btn ptr-btn--secondary" onClick={onReset}>
          {t('transitRescue.reloadDefault', 'Restore Default Synthetic Pack')}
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
    <div className="ptr-card ptr-state-panel ptr-state-panel--warning" role="status" aria-live="polite">
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('transitRescue.unavailableTitle', 'Corridor Data Temporarily Unavailable')}
      </h2>
      <p className="ptr-unavailable-label">
        <strong>{resolveTextVariant(scenario?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="ptr-btn ptr-btn--primary" onClick={onSelectFallback}>
          {t('transitRescue.switchToAvailable', 'Switch to Available Synthetic Corridor')}
        </button>
      )}
    </div>
  );
}
