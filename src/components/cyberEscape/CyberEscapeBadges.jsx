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
} from '../../data/cyberSafetySchema';

export function SyntheticSafetyAndNonInferenceBanner({
  educationalNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="cse-banner-stack"
      aria-label={t(
        'cyberEscape.noticesRegionLabel',
        'Synthetic scenario and educational privacy notices'
      )}
    >
      <div className="cse-notice cse-notice--synthetic">
        <div className="cse-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="cse-notice__body">
          <span className="cse-pill cse-pill--synthetic">
            {t('cyberEscape.syntheticBadge', 'FICTIONAL MOCK SCREENS ONLY')}
          </span>
          <p className="cse-notice__text">
            {resolveTextVariant(educationalNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="cse-notice cse-notice--non-inference">
        <div className="cse-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="cse-notice__body">
          <strong>
            {t(
              'cyberEscape.nonInferenceHeading',
              'Educational Only — No Legal Eligibility, Risk, Credibility, or Entitlement Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'cyberEscape.nonInferenceBody',
              'Never enter real Aadhaar, bank account numbers, passwords, OTPs, or documents. Practice scores are strictly educational and never assess real-world risk, eligibility, or credibility.'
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
      className={`cse-source-card ${
        provenance.isUnverified
          ? 'cse-source-card--unverified'
          : provenance.isStale
            ? 'cse-source-card--stale'
            : 'cse-source-card--verified'
      }`}
    >
      <div className="cse-source-card__top">
        <span
          className={`cse-pill ${
            provenance.isUnverified
              ? 'cse-pill--danger'
              : provenance.isStale
                ? 'cse-pill--warning'
                : 'cse-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('cyberEscape.unverifiedBadge', 'Unverified Content (Flagged)')
            : provenance.isStale
              ? t('cyberEscape.staleBadge', 'Official — Stale Review (>180d)')
              : t('cyberEscape.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="cse-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="cse-source-card__title">{source.title}</h4>
      <p className="cse-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="cse-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="cse-source-link"
        >
          <span>{t('cyberEscape.openOfficialSource', 'Open official portal reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="cse-source-unverified-note">
          {t(
            'cyberEscape.noOfficialUrl',
            'Flagged unverified forward: no official .gov.in portal link is attached.'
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
  const { verifiedFreshSources = [], flaggedSources = [] } = provenanceSummary;

  return (
    <section
      className="cse-card cse-sources-panel"
      aria-labelledby="cse-sources-heading"
    >
      <div className="cse-sources-header">
        <BookOpen size={18} aria-hidden="true" />
        <div>
          <h2 id="cse-sources-heading" className="cse-section-title">
            {t(
              'cyberEscape.sourcesTitle',
              'Dated Official References & Flagged Content'
            )}
          </h2>
          <p className="cse-muted-text">
            {t(
              'cyberEscape.sourcesSubtitle',
              'Verified national cyber-safety channels with jurisdiction and effective dates. Stale (>180 days) or unverified items are separated and flagged.'
            )}
          </p>
        </div>
      </div>

      <div className="cse-sources-group">
        <h3 className="cse-subheading">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>
            {t(
              'cyberEscape.verifiedHeading',
              'Verified Official Cyber-Safety References'
            )}
          </span>
        </h3>
        <div className="cse-sources-grid">
          {verifiedFreshSources.map((src) => (
            <SourceReferenceCard
              key={src.id}
              source={src}
              referenceDate={referenceDate}
              t={t}
            />
          ))}
        </div>
      </div>

      {flaggedSources.length > 0 && (
        <div className="cse-sources-group cse-sources-group--flagged">
          <h3 className="cse-subheading cse-subheading--warning">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>
              {t(
                'cyberEscape.flaggedHeading',
                'Stale or Unverified References (Flagged)'
              )}
            </span>
          </h3>
          <div className="cse-sources-grid">
            {flaggedSources.map((src) => (
              <SourceReferenceCard
                key={src.id}
                source={src}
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

export function OfflineNoticeBanner({ isOnline = true, t }) {
  if (isOnline) return null;
  return (
    <div className="cse-notice cse-notice--offline" role="status" aria-live="polite">
      <div className="cse-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="cse-notice__body">
        <strong>{t('cyberEscape.offlineHeading', 'Offline Mode Active:')}</strong>{' '}
        <span>
          {t(
            'cyberEscape.offlineBody',
            'Bundled synthetic escape-room scenarios work offline. External official reporting links require an active connection when you are ready to open them.'
          )}
        </span>
      </div>
    </div>
  );
}

export function EscapeLoadingState({ t }) {
  return (
    <div className="cse-card cse-state-card" role="status" aria-live="polite">
      <RefreshCw size={22} className="cse-spin" aria-hidden="true" />
      <h2>{t('cyberEscape.loadingTitle', 'Loading cyber-safety escape rooms...')}</h2>
      <p className="cse-muted-text">
        {t(
          'cyberEscape.loadingBody',
          'Preparing fictional service account scenarios and mock screens.'
        )}
      </p>
    </div>
  );
}

export function EscapeErrorState({ error, onRetry = null, t }) {
  return (
    <div className="cse-card cse-state-card cse-state-card--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('cyberEscape.errorTitle', 'Unable to Load Escape Room')}</h2>
      <p className="cse-muted-text">{String(error)}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="cse-btn cse-btn--primary" onClick={onRetry}>
          {t('cyberEscape.retryLoad', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function EscapeEmptyState({ onResetPack = null, t }) {
  return (
    <div className="cse-card cse-state-card" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('cyberEscape.emptyTitle', 'No Escape Rooms Available')}</h2>
      <p className="cse-muted-text">
        {t(
          'cyberEscape.emptyBody',
          'No cyber-safety rooms are loaded in the current scenario pack.'
        )}
      </p>
      {typeof onResetPack === 'function' && (
        <button type="button" className="cse-btn cse-btn--secondary" onClick={onResetPack}>
          {t('cyberEscape.restorePack', 'Restore Default Scenarios')}
        </button>
      )}
    </div>
  );
}

export function UnavailableScenarioState({
  scenario,
  isPlainLanguage = false,
  onSelectDefault,
  t,
}) {
  return (
    <div className="cse-card cse-state-card cse-state-card--warning" role="status">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>
        {resolveTextVariant(scenario?.title, isPlainLanguage, t) ||
          t('cyberEscape.unavailableTitle', 'Scenario Content Unavailable')}
      </h2>
      <p className="cse-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t) ||
          t(
            'cyberEscape.unavailableFallback',
            'This scenario pack is pending official source verification.'
          )}
      </p>
      {typeof onSelectDefault === 'function' && (
        <button
          type="button"
          className="cse-btn cse-btn--primary"
          onClick={onSelectDefault}
        >
          {t('cyberEscape.switchToAvailable', 'Switch to Available Scenario A')}
        </button>
      )}
    </div>
  );
}
