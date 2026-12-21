import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/civicLanguageDecoderSchema';

export function FictionalAndNonInferenceBanner({
  educationalDisclaimer,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="cld-banner-stack"
      aria-label="Fictional notice data and educational non-inference disclaimer"
    >
      <div className="cld-notice cld-notice--fictional">
        <div className="cld-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="cld-notice__body">
          <span className="cld-pill cld-pill--fictional">
            {t('languageDecoder.fictionalBadge', 'FICTIONAL SAMPLE NOTICES')}
          </span>
          <p className="cld-notice__text">
            {resolveTextVariant(educationalDisclaimer, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="cld-notice cld-notice--non-inference">
        <div className="cld-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="cld-notice__body">
          <strong>
            {t(
              'languageDecoder.nonInferenceHeading',
              'Educational Practice Only — Zero Personal Data & No Legal Eligibility Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'languageDecoder.nonInferenceBody',
              'Never enter real Aadhaar, bank account numbers, passwords, OTPs, or personal documents. Your puzzle score is purely educational and never infers legal eligibility, risk, credibility, or entitlement.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function NoticeDocumentCard({
  scenario,
  activeClauseId = null,
  showReviewedClauses = false,
  isPlainLanguage = false,
  t,
}) {
  if (!scenario || scenario.availability !== 'available') return null;

  return (
    <section
      className="cld-card cld-notice-doc"
      aria-labelledby="cld-notice-doc-heading"
    >
      <div className="cld-notice-doc__header">
        <div>
          <span className="cld-pill cld-pill--warning">
            {scenario.fictionalBadge}
          </span>
          <h2 id="cld-notice-doc-heading" className="cld-section-title" style={{ marginTop: '0.5rem' }}>
            {resolveTextVariant(scenario.title, isPlainLanguage, t)}
          </h2>
          <p className="cld-muted-text">
            <strong>{t('languageDecoder.authorityLabel', 'Issuing Office (Fictional):')}</strong>{' '}
            {scenario.issuingAuthority} ·{' '}
            <span className="cld-code-tag">{scenario.noticeCode}</span>
          </p>
        </div>

        <div className="cld-notice-doc__meta">
          <span className="cld-meta-chip">
            <MapPin size={13} aria-hidden="true" />
            <span>
              {t('languageDecoder.jurisdictionLabel', 'Jurisdiction')}: {scenario.jurisdiction}
            </span>
          </span>
          <span className="cld-meta-chip">
            <Calendar size={13} aria-hidden="true" />
            <span>
              {t('languageDecoder.effectiveDateLabel', 'Effective')}: {scenario.effectiveDate}
            </span>
          </span>
        </div>
      </div>

      <ol className="cld-clause-list">
        {(scenario.clauses || []).map((clause) => {
          const isActive = clause.id === activeClauseId;
          return (
            <li
              key={clause.id}
              className={`cld-clause-item ${isActive ? 'cld-clause-item--active' : ''}`}
              aria-current={isActive ? 'step' : undefined}
            >
              <div className="cld-clause-item__top">
                <span className="cld-clause-label">
                  <FileText size={14} aria-hidden="true" />
                  <span>{clause.label}</span>
                </span>
                {isActive && (
                  <span className="cld-pill cld-pill--accent">
                    {t('languageDecoder.activeClauseTag', 'Decoding Now')}
                  </span>
                )}
              </div>
              <p className="cld-clause-bureaucratic">{clause.bureaucraticText}</p>
              {showReviewedClauses && (
                <div className="cld-clause-plain">
                  <strong>
                    {t('languageDecoder.reviewedPlainTag', 'Reviewed Plain Language:')}
                  </strong>{' '}
                  {resolveTextVariant(clause.reviewedPlainText, isPlainLanguage, t)}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function SourceReferenceCard({ source, referenceDate = new Date(), t }) {
  const provenance =
    source.provenance ||
    evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  return (
    <article
      className={`cld-source-card ${
        provenance.isUnverified
          ? 'cld-source-card--unverified'
          : provenance.isStale
            ? 'cld-source-card--stale'
            : 'cld-source-card--verified'
      }`}
    >
      <div className="cld-source-card__top">
        <span
          className={`cld-pill ${
            provenance.isUnverified
              ? 'cld-pill--danger'
              : provenance.isStale
                ? 'cld-pill--warning'
                : 'cld-pill--success'
          }`}
        >
          {provenance.isUnverified ? (
            <ShieldAlert size={13} aria-hidden="true" />
          ) : provenance.isStale ? (
            <AlertTriangle size={13} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={13} aria-hidden="true" />
          )}
          <span>{provenance.statusLabel}</span>
        </span>
        <span className="cld-code-tag">{source.id}</span>
      </div>

      <h3 className="cld-source-card__title">{source.title}</h3>
      <p className="cld-muted-text">{source.summary}</p>

      <dl className="cld-source-meta">
        <div>
          <dt>{t('languageDecoder.authorityShort', 'Authority')}</dt>
          <dd>{source.authorityName}</dd>
        </div>
        <div>
          <dt>{t('languageDecoder.jurisdictionLabel', 'Jurisdiction')}</dt>
          <dd>{source.jurisdiction}</dd>
        </div>
        <div>
          <dt>{t('languageDecoder.effectiveDateLabel', 'Effective Date')}</dt>
          <dd>{source.effectiveDate}</dd>
        </div>
        <div>
          <dt>{t('languageDecoder.reviewedAtLabel', 'Last Reviewed')}</dt>
          <dd>
            {source.reviewedAt}
            {typeof provenance.ageDays === 'number' ? ` (${provenance.ageDays}d ago)` : ''}
          </dd>
        </div>
      </dl>

      {provenance.flags.length > 0 && (
        <div className="cld-source-flags" role="note">
          {provenance.flags.map((flag) => (
            <span key={flag} className="cld-flag-chip">
              {flag}
            </span>
          ))}
        </div>
      )}

      {source.url && !provenance.isUnverified && (
        <a
          className="cld-source-link"
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{t('languageDecoder.openOfficialRef', 'Official Reference Portal')}</span>
          <ExternalLink size={13} aria-hidden="true" />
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

  const flaggedSources = [
    ...provenanceSummary.staleOfficial,
    ...provenanceSummary.unverifiedInputs,
  ];

  return (
    <section
      className="cld-card cld-provenance-panel"
      aria-labelledby="cld-provenance-heading"
    >
      <div className="cld-provenance-header">
        <div className="cld-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <div>
            <h2 id="cld-provenance-heading" className="cld-section-title">
              {t(
                'languageDecoder.provenanceTitle',
                'Dated Official References & Unverified Content Flags'
              )}
            </h2>
            <p className="cld-muted-text">
              {t(
                'languageDecoder.provenanceSubtitle',
                'Every legal rule displays jurisdiction, effective date, and review freshness. Stale (>180 days) or unverified items are flagged separately.'
              )}
            </p>
          </div>
        </div>
        {provenanceSummary.hasFlaggedSources && (
          <span className="cld-pill cld-pill--warning" role="status">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>
              {t(
                'languageDecoder.flaggedCountBadge',
                'Stale or Unverified References Flagged'
              )}
            </span>
          </span>
        )}
      </div>

      <div className="cld-provenance-group">
        <h3 className="cld-subsection-title">
          {t(
            'languageDecoder.verifiedSourcesHeading',
            'Verified Official References'
          )}
        </h3>
        <div className="cld-source-grid">
          {provenanceSummary.verifiedOfficial.map(({ source, provenance }) => (
            <SourceReferenceCard
              key={source.id}
              source={{ ...source, provenance }}
              referenceDate={referenceDate}
              t={t}
            />
          ))}
        </div>
      </div>

      {flaggedSources.length > 0 && (
        <div className="cld-provenance-group">
          <h3 className="cld-subsection-title">
            {t(
              'languageDecoder.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          <div className="cld-source-grid">
            {flaggedSources.map(({ source, provenance }) => (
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

export function OfflineNoticeBanner({ t }) {
  return (
    <div className="cld-notice cld-notice--offline" role="status">
      <div className="cld-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="cld-notice__body">
        <strong>
          {t('languageDecoder.offlineHeading', 'Offline Practice Mode Active:')}
        </strong>{' '}
        <span>
          {t(
            'languageDecoder.offlineBody',
            'All bundled fictional notices, decoding stages, and consented local progress work offline. External official links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function DecoderLoadingState({ t }) {
  return (
    <div className="cld-card cld-state-card" role="status" aria-live="polite">
      <RefreshCw size={24} className="cld-spin" aria-hidden="true" />
      <h2 className="cld-section-title">
        {t('languageDecoder.loadingTitle', 'Loading Civic Language Decoder…')}
      </h2>
      <p className="cld-muted-text">
        {t(
          'languageDecoder.loadingBody',
          'Preparing fictional notice scenarios, reviewed plain-language guides, and source freshness checks.'
        )}
      </p>
    </div>
  );
}

export function DecoderErrorState({ error, onRetry, t }) {
  return (
    <div className="cld-card cld-state-card cld-state-card--error" role="alert">
      <ShieldAlert size={26} aria-hidden="true" />
      <h2 className="cld-section-title">
        {t('languageDecoder.errorTitle', 'Unable to Load Notice Scenarios')}
      </h2>
      <p className="cld-muted-text">
        {typeof error === 'string' && error.trim()
          ? error
          : t(
              'languageDecoder.errorFallback',
              'The fictional notice scenario pack failed validation or could not be loaded.'
            )}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="cld-btn cld-btn--primary" onClick={onRetry}>
          {t('languageDecoder.retryButton', 'Retry Loading Notices')}
        </button>
      )}
    </div>
  );
}

export function DecoderEmptyState({ onResetPack, t }) {
  return (
    <div className="cld-card cld-state-card" role="status">
      <Info size={24} aria-hidden="true" />
      <h2 className="cld-section-title">
        {t('languageDecoder.emptyTitle', 'No Notice Scenarios Available')}
      </h2>
      <p className="cld-muted-text">
        {t(
          'languageDecoder.emptyBody',
          'No fictional decoding levels are currently loaded in this scenario pack.'
        )}
      </p>
      {typeof onResetPack === 'function' && (
        <button type="button" className="cld-btn cld-btn--primary" onClick={onResetPack}>
          {t('languageDecoder.restoreDefaultPack', 'Restore Default Practice Notices')}
        </button>
      )}
    </div>
  );
}

export function UnavailableScenarioState({
  scenario,
  onSwitchAvailable,
  isPlainLanguage = false,
  t,
}) {
  return (
    <div className="cld-card cld-state-card cld-state-card--warning" role="status">
      <AlertTriangle size={26} aria-hidden="true" />
      <h2 className="cld-section-title">
        {t('languageDecoder.unavailableTitle', 'Notice Scenario Temporarily Unavailable')}
      </h2>
      <p className="cld-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSwitchAvailable === 'function' && (
        <button
          type="button"
          className="cld-btn cld-btn--primary"
          onClick={onSwitchAvailable}
        >
          {t('languageDecoder.switchAvailableBtn', 'Switch to Available Practice Notice')}
        </button>
      )}
    </div>
  );
}
