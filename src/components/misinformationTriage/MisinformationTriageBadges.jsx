/**
 * @file MisinformationTriageBadges.jsx
 * @description Banners, source provenance cards, and loading/empty/offline/error/unavailable
 * states for the Civic Misinformation Triage Arena (#3535).
 */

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
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/misinformationTriageSchema.js';

export function SyntheticAndNonInferenceBanner({
  nonPartisanNotice,
  nonInferenceNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="mta-banner-stack"
      aria-label={t('triageArena.noticesAriaLabel', 'Fictional data and educational scope notices')}
    >
      <div className="mta-notice mta-notice--synthetic">
        <div className="mta-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="mta-notice__body">
          <span className="mta-pill mta-pill--synthetic">
            {t('triageArena.syntheticBadge', 'FICTIONAL & SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="mta-notice__text">
            {isPlainLanguage
              ? t(
                  'triageArena.nonPartisanPlain',
                  'All messages and wards here are fictional examples. You never need to enter Aadhaar, bank details, passwords, OTPs, or real documents.'
                )
              : nonPartisanNotice}
          </p>
        </div>
      </div>

      <div className="mta-notice mta-notice--non-inference">
        <div className="mta-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="mta-notice__body">
          <strong>
            {t(
              'triageArena.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span className="mta-notice__text">
            {isPlainLanguage
              ? t(
                  'triageArena.nonInferencePlain',
                  'Your score only tracks verification practice habits. It never decides real scheme eligibility, trustworthiness, or personal risk.'
                )
              : nonInferenceNotice}
          </span>
        </div>
      </div>
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline = true, t }) {
  if (isOnline) return null;
  return (
    <div className="mta-notice mta-notice--offline" role="status" aria-live="polite">
      <div className="mta-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="mta-notice__body">
        <strong>{t('triageArena.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'triageArena.offlineBody',
            'Your connection appears offline. Bundled fictional scenarios and local progress saving remain playable, while external .gov.in verification links require an internet connection.'
          )}
        </span>
      </div>
    </div>
  );
}

export function TriageLoadingState({ t }) {
  return (
    <section
      className="mta-card mta-state-card"
      role="status"
      aria-live="polite"
      aria-label={t('triageArena.loadingLabel', 'Loading fictional triage scenarios')}
    >
      <div className="mta-state-card__header">
        <RefreshCw size={20} className="mta-spin" aria-hidden="true" />
        <h2>{t('triageArena.loadingTitle', 'Loading Fictional Civic Message Scenarios...')}</h2>
      </div>
      <p className="mta-muted-text">
        {t(
          'triageArena.loadingBody',
          'Preparing non-partisan verification rounds, dated reference records, and local privacy safeguards.'
        )}
      </p>
    </section>
  );
}

export function TriageErrorState({ error, onRetry, t }) {
  return (
    <section className="mta-card mta-state-card mta-state-card--error" role="alert">
      <div className="mta-state-card__header">
        <AlertTriangle size={20} aria-hidden="true" />
        <h2>{t('triageArena.errorTitle', 'Unable to Load Triage Scenarios')}</h2>
      </div>
      <p className="mta-muted-text">
        {typeof error === 'string' && error.trim()
          ? error
          : t(
              'triageArena.errorFallback',
              'The scenario pack could not be verified. Please retry loading the bundled scenarios.'
            )}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="mta-btn mta-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          <span>{t('triageArena.retryBtn', 'Retry Loading Scenarios')}</span>
        </button>
      )}
    </section>
  );
}

export function TriageEmptyState({ onReset, t }) {
  return (
    <section className="mta-card mta-state-card" role="status">
      <div className="mta-state-card__header">
        <BookOpen size={20} aria-hidden="true" />
        <h2>{t('triageArena.emptyTitle', 'No Triage Scenarios Loaded')}</h2>
      </div>
      <p className="mta-muted-text">
        {t(
          'triageArena.emptyBody',
          'No playable fictional message rounds are currently available in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="mta-btn mta-btn--primary" onClick={onReset}>
          <span>{t('triageArena.resetPackBtn', 'Restore Default Scenario Pack')}</span>
        </button>
      )}
    </section>
  );
}

export function UnavailableScenarioState({ scenario, onSwitchAvailable, isPlainLanguage, t }) {
  const reason = resolveTextVariant(scenario, 'unavailableReason', isPlainLanguage);
  return (
    <section className="mta-card mta-state-card mta-state-card--warning" role="status">
      <div className="mta-state-card__header">
        <ShieldAlert size={20} aria-hidden="true" />
        <h2>{t('triageArena.unavailableTitle', 'Scenario Pack Temporarily Unavailable')}</h2>
      </div>
      <p className="mta-muted-text">
        {reason ||
          t(
            'triageArena.unavailableFallback',
            'This scenario pack is awaiting source-review confirmation. No unverified claims are fabricated.'
          )}
      </p>
      {typeof onSwitchAvailable === 'function' && (
        <button type="button" className="mta-btn mta-btn--primary" onClick={onSwitchAvailable}>
          <span>{t('triageArena.switchAvailableBtn', 'Switch to Available Fictional Pack')}</span>
        </button>
      )}
    </section>
  );
}

export function SourceReferenceCard({
  source,
  provenance: providedProvenance = null,
  referenceDate = new Date(),
  isPlainLanguage = false,
  t,
}) {
  const provenance =
    providedProvenance || evaluateSourceProvenance(source, referenceDate);

  const isUnverified = !provenance.isVerified;
  const isStale = provenance.isVerified && provenance.isStale;

  return (
    <article
      className={`mta-source-card ${
        isUnverified
          ? 'mta-source-card--unverified'
          : isStale
            ? 'mta-source-card--stale'
            : 'mta-source-card--verified'
      }`}
    >
      <div className="mta-source-card__top">
        <span
          className={`mta-pill ${
            isUnverified
              ? 'mta-pill--danger'
              : isStale
                ? 'mta-pill--warning'
                : 'mta-pill--success'
          }`}
        >
          {isUnverified ? (
            <ShieldAlert size={13} aria-hidden="true" />
          ) : isStale ? (
            <AlertTriangle size={13} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={13} aria-hidden="true" />
          )}
          <span>{provenance.statusLabel}</span>
        </span>
        <span className="mta-code-tag">{source.id}</span>
      </div>

      <h4 className="mta-source-card__title">
        {resolveTextVariant(source, 'title', isPlainLanguage)}
      </h4>
      <p className="mta-source-card__summary">{source.summary}</p>

      <dl className="mta-source-meta">
        <div>
          <dt>{t('triageArena.metaJurisdiction', 'Jurisdiction')}</dt>
          <dd>{source.jurisdiction || 'Unspecified'}</dd>
        </div>
        <div>
          <dt>{t('triageArena.metaEffectiveDate', 'Effective Date')}</dt>
          <dd>{source.effectiveDate || 'Not dated (Flagged)'}</dd>
        </div>
        <div>
          <dt>{t('triageArena.metaReviewedDate', 'Last Reviewed')}</dt>
          <dd>{source.lastReviewedDate || 'Unreviewed'}</dd>
        </div>
      </dl>

      {provenance.flags.length > 0 && (
        <p className="mta-source-flags" role="note">
          <strong>{t('triageArena.flagsLabel', 'Provenance Flags:')}</strong>{' '}
          {provenance.flags.join(', ')}
        </p>
      )}

      {source.referenceUrl && (
        <a
          className="mta-source-link"
          href={source.referenceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{t('triageArena.viewOfficialSource', 'Inspect Official Reference Domain')}</span>
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export function ProvenanceAndSourcesPanel({
  provenanceSummary,
  referenceDate = new Date(),
  isPlainLanguage = false,
  t,
}) {
  if (!provenanceSummary) return null;

  const flaggedEntries = [
    ...(provenanceSummary.staleOfficial || []),
    ...(provenanceSummary.unverifiedInputs || []),
  ];

  return (
    <section
      className="mta-card mta-provenance-panel"
      aria-labelledby="mta-provenance-heading"
    >
      <div className="mta-provenance-header">
        <div>
          <h2 id="mta-provenance-heading" className="mta-section-title">
            {t(
              'triageArena.provenanceHeading',
              'Reference Provenance, Jurisdiction & Freshness Ledger'
            )}
          </h2>
          <p className="mta-muted-text">
            {t(
              'triageArena.provenanceSubtitle',
              'Every official reference shows its jurisdiction and effective date. Stale (>180 days) and unverified viral sources are visibly flagged.'
            )}
          </p>
        </div>
        {provenanceSummary.hasFlaggedSources && (
          <span className="mta-pill mta-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              {t('triageArena.flaggedSummaryBadge', 'Stale or Unverified Material Flagged')}
            </span>
          </span>
        )}
      </div>

      <div className="mta-provenance-columns">
        <div className="mta-provenance-group">
          <h3 className="mta-group-heading">
            {t('triageArena.verifiedGroupHeading', 'Verified Official Dated References')} (
            {provenanceSummary.verifiedOfficial.length})
          </h3>
          <div className="mta-source-grid">
            {provenanceSummary.verifiedOfficial.map(({ source, provenance }) => (
              <SourceReferenceCard
                key={source.id}
                source={source}
                provenance={provenance}
                referenceDate={referenceDate}
                isPlainLanguage={isPlainLanguage}
                t={t}
              />
            ))}
          </div>
        </div>

        <div className="mta-provenance-group">
          <h3 className="mta-group-heading">
            {t('triageArena.flaggedGroupHeading', 'Stale or Unverified References (Flagged)')} (
            {flaggedEntries.length})
          </h3>
          <div className="mta-source-grid">
            {flaggedEntries.map(({ source, provenance }) => (
              <SourceReferenceCard
                key={source.id}
                source={source}
                provenance={provenance}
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
