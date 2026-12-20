import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trees,
  WifiOff,
} from 'lucide-react';
import {
  CLAIM_RIGHT_TYPES,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/forestCommonsSchema';

export function SyntheticAndNonInferenceBanner({
  educationalNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="fcg-banner-stack"
      aria-label="Fictional data and educational scope notice"
    >
      <div className="fcg-notice fcg-notice--synthetic">
        <div className="fcg-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="fcg-notice__body">
          <span className="fcg-pill fcg-pill--synthetic">
            {t('forestGame.syntheticBadge', 'FICTIONAL VILLAGE SCENARIOS')}
          </span>
          <p className="fcg-notice__text">
            {resolveTextVariant(educationalNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="fcg-notice fcg-notice--non-inference">
        <div className="fcg-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="fcg-notice__body">
          <strong>
            {t(
              'forestGame.nonInferenceHeading',
              'Educational Only — No Legal Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'forestGame.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or land documents are collected. Gameplay scores never determine statutory FRA entitlement, claim credibility, or compliance risk.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function RightsVsDutiesLegend({ isPlainLanguage = false, t }) {
  const entries = Object.values(CLAIM_RIGHT_TYPES);
  return (
    <section
      className="fcg-card fcg-legend-card"
      aria-labelledby="fcg-legend-heading"
    >
      <div className="fcg-legend-header">
        <Trees size={18} aria-hidden="true" />
        <div>
          <h2 id="fcg-legend-heading" className="fcg-section-title">
            {t(
              'forestGame.legendTitle',
              'Forest Commons Key: Rights vs. Ecological Duties'
            )}
          </h2>
          <p className="fcg-muted-text">
            {t(
              'forestGame.legendSubtitle',
              'Distinguish individual family tenure from shared community rights and statutory conservation safeguards.'
            )}
          </p>
        </div>
      </div>

      <div className="fcg-legend-grid">
        {entries.map((item) => (
          <div key={item.id} className="fcg-legend-item">
            <span className={`fcg-pill ${item.badgeClass}`}>
              {isPlainLanguage ? item.plainLabel : item.label}
            </span>
            <p className="fcg-legend-item__legal">{item.legalBasis}</p>
          </div>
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
      className={`fcg-source-card ${
        provenance.isUnverified
          ? 'fcg-source-card--unverified'
          : provenance.isStale
            ? 'fcg-source-card--stale'
            : 'fcg-source-card--verified'
      }`}
    >
      <div className="fcg-source-card__top">
        <span
          className={`fcg-pill ${
            provenance.isUnverified
              ? 'fcg-pill--danger'
              : provenance.isStale
                ? 'fcg-pill--warning'
                : 'fcg-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('forestGame.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('forestGame.staleBadge', 'Official — Stale Review (>180d)')
              : t('forestGame.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="fcg-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed:{' '}
          {source.reviewedAt}
        </span>
      </div>

      <h4 className="fcg-source-card__title">{source.title}</h4>
      <p className="fcg-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="fcg-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="fcg-source-link"
        >
          <span>
            {t('forestGame.openOfficialSource', 'View Official Portal Reference')}
          </span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="fcg-source-unverified-note">
          {t(
            'forestGame.noOfficialLinkNote',
            'No verified official URL — flagged as unverified and non-authoritative.'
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
  const flaggedItems = [
    ...provenanceSummary.staleOfficial,
    ...provenanceSummary.unverifiedInputs,
  ];
  const freshVerified = provenanceSummary.verifiedOfficial.filter(
    (item) => !item.provenance.isStale
  );

  return (
    <section
      className="fcg-card fcg-provenance-panel"
      aria-labelledby="fcg-provenance-heading"
    >
      <div className="fcg-provenance-header">
        <BookOpen size={18} aria-hidden="true" />
        <div>
          <h2 id="fcg-provenance-heading" className="fcg-section-title">
            {t(
              'forestGame.sourcesTitle',
              'Verified Statutory & Ecological Source Registry'
            )}
          </h2>
          <p className="fcg-muted-text">
            {t(
              'forestGame.sourcesSubtitle',
              'Legal and biodiversity references display jurisdiction and effective dates. Stale or unverified items are flagged separately.'
            )}
          </p>
        </div>
      </div>

      {provenanceSummary.hasFlaggedSources && (
        <div className="fcg-alert fcg-alert--warning" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {t('forestGame.flaggedHeading', 'Stale or Unverified Material Flagged:')}
            </strong>{' '}
            <span>
              {provenanceSummary.staleOfficial.length} stale official reference(s) and{' '}
              {provenanceSummary.unverifiedInputs.length} unverified input(s) are
              isolated below so players know not to rely on them as current law.
            </span>
          </div>
        </div>
      )}

      <div className="fcg-source-group">
        <h3 className="fcg-group-label">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>
            {t(
              'forestGame.verifiedGroup',
              'Verified Official Forest & Biodiversity References'
            )}
          </span>
        </h3>
        <div className="fcg-source-grid">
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

      {flaggedItems.length > 0 && (
        <div className="fcg-source-group fcg-source-group--flagged">
          <h3 className="fcg-group-label">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>
              {t(
                'forestGame.flaggedGroup',
                'Stale or Unverified References (Flagged)'
              )}
            </span>
          </h3>
          <div className="fcg-source-grid">
            {flaggedItems.map(({ source, provenance }) => (
              <SourceReferenceCard
                key={source.id}
                source={{ ...source, provenance }}
                referenceDate={referenceDate}
                t={t}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline, t }) {
  if (isOnline) return null;
  return (
    <div
      className="fcg-notice fcg-notice--offline"
      role="status"
      aria-live="polite"
    >
      <div className="fcg-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="fcg-notice__body">
        <strong>
          {t('forestGame.offlineHeading', 'Offline Practice Mode Active:')}
        </strong>{' '}
        <span>
          {t(
            'forestGame.offlineBody',
            'You are currently offline. All fictional village scenarios and game mechanics run locally in your browser, while external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function GameLoadingState({ t }) {
  return (
    <section
      className="fcg-card fcg-state-card"
      role="status"
      aria-live="polite"
    >
      <RefreshCw size={24} className="fcg-spin" aria-hidden="true" />
      <h2 className="fcg-section-title">
        {t(
          'forestGame.loadingTitle',
          'Loading fictional forest commons scenarios…'
        )}
      </h2>
      <p className="fcg-muted-text">
        {t(
          'forestGame.loadingBody',
          'Validating schema version, village commons zones, and source citations.'
        )}
      </p>
    </section>
  );
}

export function GameErrorState({ error, onRetry, t }) {
  return (
    <section className="fcg-card fcg-state-card fcg-state-card--error" role="alert">
      <ShieldAlert size={26} aria-hidden="true" />
      <h2 className="fcg-section-title">
        {t('forestGame.errorTitle', 'Unable to Load Forest Commons Game')}
      </h2>
      <p className="fcg-muted-text">
        {typeof error === 'string' && error.trim().length > 0
          ? error
          : t(
              'forestGame.errorFallback',
              'The game scenario pack could not be validated cleanly.'
            )}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="fcg-btn fcg-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('forestGame.retryBtn', 'Retry Loading Game')}
        </button>
      )}
    </section>
  );
}

export function GameEmptyState({ onReset, t }) {
  return (
    <section className="fcg-card fcg-state-card">
      <Trees size={26} aria-hidden="true" />
      <h2 className="fcg-section-title">
        {t('forestGame.emptyTitle', 'No Forest Village Scenarios Loaded')}
      </h2>
      <p className="fcg-muted-text">
        {t(
          'forestGame.emptyBody',
          'No playable stages or synthetic village maps were found in the current pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="fcg-btn fcg-btn--primary" onClick={onReset}>
          {t('forestGame.restoreDefaultBtn', 'Restore Default Village Pack')}
        </button>
      )}
    </section>
  );
}

export function UnavailableScenarioState({ scenario, isPlainLanguage, onSwitchDefault, t }) {
  return (
    <section className="fcg-card fcg-state-card fcg-state-card--warning" role="status">
      <AlertTriangle size={26} aria-hidden="true" />
      <h2 className="fcg-section-title">
        {t('forestGame.unavailableTitle', 'Village Scenario Temporarily Unavailable')}
      </h2>
      <p className="fcg-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSwitchDefault === 'function' && (
        <button
          type="button"
          className="fcg-btn fcg-btn--primary"
          onClick={onSwitchDefault}
        >
          {t('forestGame.switchAvailableBtn', 'Switch to Available Fictional Village')}
        </button>
      )}
    </section>
  );
}
