import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  STAKEHOLDER_ROLES_META,
  STAKEHOLDER_ROLE_IDS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/publicHearingRoleplaySchema';

export function SyntheticAndNonInferenceBanner({
  nonForecastNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="phr-banner-stack"
      aria-label="Synthetic data and educational scope notice"
    >
      <div className="phr-notice phr-notice--synthetic">
        <div className="phr-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="phr-notice__body">
          <span className="phr-pill phr-pill--synthetic">
            {t('hearingRoleplay.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="phr-notice__text">
            {resolveTextVariant(nonForecastNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="phr-notice phr-notice--non-inference">
        <div className="phr-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="phr-notice__body">
          <strong>
            {t(
              'hearingRoleplay.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'hearingRoleplay.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or personal documents are needed to play. Fairness scores are strictly educational and never infer legal eligibility, risk, credibility, or entitlement.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function StakeholderRoleSelector({
  selectedRoleId,
  onSelectRole,
  rolePriorities = {},
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="phr-card phr-roles-card"
      aria-labelledby="phr-roles-heading"
    >
      <div className="phr-section-head">
        <div className="phr-title-wrap">
          <Users size={18} aria-hidden="true" />
          <div>
            <h2 id="phr-roles-heading" className="phr-section-title">
              {t(
                'hearingRoleplay.rolesHeading',
                'Select Your Lead Stakeholder Role (Multi-Role Hearing)'
              )}
            </h2>
            <p className="phr-muted-text">
              {t(
                'hearingRoleplay.rolesSubheading',
                'Choose which community perspective you lead during this hearing while negotiating fairness across all five groups.'
              )}
            </p>
          </div>
        </div>
      </div>

      <div
        className="phr-roles-grid"
        role="group"
        aria-label="Stakeholder role selection"
      >
        {STAKEHOLDER_ROLE_IDS.map((roleId) => {
          const meta = STAKEHOLDER_ROLES_META[roleId];
          const isSelected = selectedRoleId === roleId;
          const scenarioFocus = rolePriorities?.[roleId];

          return (
            <button
              key={roleId}
              type="button"
              className={`phr-role-btn ${isSelected ? 'is-selected' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectRole(roleId)}
            >
              <div className="phr-role-btn__top">
                <span className="phr-role-name">
                  {isPlainLanguage ? meta.plainLabel : meta.label}
                </span>
                {isSelected && (
                  <span className="phr-pill phr-pill--accent">
                    {t('hearingRoleplay.activeRoleBadge', 'Lead Role')}
                  </span>
                )}
              </div>
              <p className="phr-role-focus">
                {scenarioFocus || (isPlainLanguage ? meta.plainFocus : meta.focus)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function EvidenceSubmissionPanel({
  evidenceCatalog = [],
  submittedEvidenceIds = [],
  sourcesMap = {},
  onToggleEvidence,
  isPlainLanguage = false,
  referenceDate = new Date(),
  t,
}) {
  return (
    <section
      className="phr-card phr-evidence-dossier"
      aria-labelledby="phr-evidence-dossier-heading"
    >
      <div className="phr-section-head">
        <div className="phr-title-wrap">
          <FileCheck2 size={18} aria-hidden="true" />
          <div>
            <h3 id="phr-evidence-dossier-heading" className="phr-section-title">
              {t(
                'hearingRoleplay.evidenceSubmissionHeading',
                'Submit Evidence to the Hearing Record'
              )}
            </h3>
            <p className="phr-muted-text">
              {t(
                'hearingRoleplay.evidenceSubmissionHint',
                'Inspect each item’s official date and verification status before submitting it into the documented record. Unverified rumours or stale circulars trigger provenance warnings.'
              )}
            </p>
          </div>
        </div>
        <span className="phr-pill phr-pill--neutral">
          {submittedEvidenceIds.length} / {evidenceCatalog.length}{' '}
          {t('hearingRoleplay.submittedCountLabel', 'Submitted')}
        </span>
      </div>

      <div className="phr-evidence-cards-grid">
        {evidenceCatalog.map((item) => {
          const isSubmitted = submittedEvidenceIds.includes(item.id);
          const source = sourcesMap?.[item.sourceId] || null;
          const provenance = evaluateSourceProvenance(
            source,
            referenceDate,
            DEFAULT_STALE_AFTER_DAYS
          );
          const roleMeta = STAKEHOLDER_ROLES_META[item.submittedByRole];

          return (
            <article
              key={item.id}
              className={`phr-evidence-card ${isSubmitted ? 'is-submitted' : ''} ${
                provenance.isUnverified
                  ? 'phr-evidence-card--unverified'
                  : provenance.isStale
                    ? 'phr-evidence-card--stale'
                    : ''
              }`}
            >
              <div className="phr-evidence-card__top">
                <span
                  className={`phr-pill ${
                    provenance.isUnverified
                      ? 'phr-pill--danger'
                      : provenance.isStale
                        ? 'phr-pill--warning'
                        : 'phr-pill--success'
                  }`}
                >
                  {provenance.isUnverified
                    ? t('hearingRoleplay.unverifiedBadge', 'Unverified Input (Flagged)')
                    : provenance.isStale
                      ? t('hearingRoleplay.staleBadge', 'Official — Stale Review (>180d)')
                      : t('hearingRoleplay.verifiedBadge', 'Verified Official Evidence')}
                </span>
                <span className="phr-code-tag">
                  {isPlainLanguage ? roleMeta?.plainLabel : roleMeta?.label}
                </span>
              </div>

              <h4 className="phr-evidence-card__title">
                {resolveTextVariant(item.title, isPlainLanguage, t)}
              </h4>
              <p className="phr-evidence-card__summary">
                {resolveTextVariant(item.summary, isPlainLanguage, t)}
              </p>
              {source && (
                <p className="phr-source-card__meta">
                  {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed:{' '}
                  {source.reviewedAt}
                </p>
              )}
              <p className="phr-evidence-card__note">
                {resolveTextVariant(item.reviewNote, isPlainLanguage, t)}
              </p>

              <button
                type="button"
                className={`phr-btn ${isSubmitted ? 'phr-btn--secondary' : 'phr-btn--ghost'}`}
                aria-pressed={isSubmitted}
                onClick={() => onToggleEvidence(item.id)}
              >
                {isSubmitted
                  ? t('hearingRoleplay.withdrawEvidenceBtn', 'Submitted (Remove from Record)')
                  : t('hearingRoleplay.submitEvidenceBtn', 'Submit to Hearing Record')}
              </button>
            </article>
          );
        })}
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
      className="phr-card phr-assumptions-card"
      aria-labelledby="phr-assumptions-heading"
    >
      <div className="phr-assumptions-header">
        <div className="phr-assumptions-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <div>
            <h2 id="phr-assumptions-heading" className="phr-section-title">
              {t(
                'hearingRoleplay.assumptionsTitle',
                'Fairness Model Assumptions (Transparent & Non-Binding)'
              )}
            </h2>
            <p className="phr-muted-text">
              {t(
                'hearingRoleplay.assumptionsSubtitle',
                'Every fairness score uses transparent educational weights rather than real legal adjudication.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="phr-btn phr-btn--ghost"
          aria-expanded={isOpen}
          aria-controls="phr-assumptions-body"
          onClick={onToggle}
        >
          {isOpen
            ? t('hearingRoleplay.hideAssumptions', 'Hide Assumptions')
            : t('hearingRoleplay.showAssumptions', 'Show Assumptions')}
        </button>
      </div>

      {isOpen && (
        <div id="phr-assumptions-body" className="phr-assumptions-table-wrap">
          <table className="phr-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('hearingRoleplay.colParameter', 'Parameter')}</th>
                <th scope="col">{t('hearingRoleplay.colAssumedValue', 'Synthetic Assumption')}</th>
                <th scope="col">{t('hearingRoleplay.colRationale', 'Why It Matters')}</th>
              </tr>
            </thead>
            <tbody>
              {assumptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="phr-code-tag">{item.id}</span>{' '}
                    <strong>{resolveTextVariant(item.parameter, isPlainLanguage, t)}</strong>
                  </td>
                  <td>
                    <span className="phr-assumption-val">{item.assumedValue}</span>{' '}
                    <span className="phr-muted-text">({item.unit})</span>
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
      className={`phr-source-card ${
        provenance.isUnverified
          ? 'phr-source-card--unverified'
          : provenance.isStale
            ? 'phr-source-card--stale'
            : 'phr-source-card--verified'
      }`}
    >
      <div className="phr-source-card__top">
        <span
          className={`phr-pill ${
            provenance.isUnverified
              ? 'phr-pill--danger'
              : provenance.isStale
                ? 'phr-pill--warning'
                : 'phr-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('hearingRoleplay.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('hearingRoleplay.staleBadge', 'Official — Stale Review (>180d)')
              : t('hearingRoleplay.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="phr-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="phr-source-card__title">{source.title}</h4>
      <p className="phr-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="phr-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="phr-source-link"
        >
          <span>{t('hearingRoleplay.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="phr-source-unverified-note">
          {t(
            'hearingRoleplay.noOfficialLinkNote',
            'No verified official URL — treated strictly as unverified illustrative input.'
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
      className="phr-card phr-provenance-panel"
      aria-labelledby="phr-provenance-heading"
    >
      <div className="phr-provenance-header">
        <div className="phr-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="phr-provenance-heading" className="phr-section-title">
            {t(
              'hearingRoleplay.provenanceTitle',
              'Source Provenance, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="phr-pill phr-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('hearingRoleplay.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="phr-provenance-grid">
        <div className="phr-provenance-col">
          <h3 className="phr-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('hearingRoleplay.verifiedSourcesHeading', 'Verified Official Statutory & Consultation References')}
          </h3>
          <div className="phr-source-list">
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

        <div className="phr-provenance-col">
          <h3 className="phr-subheading phr-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'hearingRoleplay.flaggedSourcesHeading',
              'Stale or Unverified References (Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="phr-muted-text">
              {t('hearingRoleplay.noFlaggedSources', 'All referenced sources are currently verified and within review window.')}
            </p>
          ) : (
            <div className="phr-source-list">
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
    <div className="phr-notice phr-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('hearingRoleplay.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'hearingRoleplay.offlineBody',
            'Your connection appears offline. Bundled synthetic hearing scenarios and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function StudioLoadingState({ t }) {
  return (
    <div className="phr-card phr-state-panel" role="status" aria-live="polite">
      <div className="phr-skeleton-bar phr-skeleton-bar--wide" />
      <div className="phr-skeleton-bar phr-skeleton-bar--med" />
      <div className="phr-skeleton-bar" />
      <p className="phr-muted-text">
        {t('hearingRoleplay.loadingMessage', 'Loading synthetic public hearing scenarios...')}
      </p>
    </div>
  );
}

export function StudioErrorState({ error, onRetry, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'hearingRoleplay.errorFallback',
          'Unable to load or validate the public hearing roleplay scenario pack.'
        );
  return (
    <div className="phr-card phr-state-panel phr-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('hearingRoleplay.errorTitle', 'Roleplay Studio Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="phr-btn phr-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('hearingRoleplay.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function StudioEmptyState({ onReset, t }) {
  return (
    <div className="phr-card phr-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('hearingRoleplay.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="phr-muted-text">
        {t(
          'hearingRoleplay.emptyBody',
          'No public hearing stages or community proposals are currently configured in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="phr-btn phr-btn--secondary" onClick={onReset}>
          {t('hearingRoleplay.reloadDefault', 'Restore Default Synthetic Pack')}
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
    <div className="phr-card phr-state-panel phr-state-panel--warning" role="status" aria-live="polite">
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('hearingRoleplay.unavailableTitle', 'Proposal Data Temporarily Unavailable')}
      </h2>
      <p className="phr-unavailable-label">
        <strong>{resolveTextVariant(scenario?.label, isPlainLanguage, t)}</strong>
      </p>
      <p>
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="phr-btn phr-btn--primary" onClick={onSelectFallback}>
          {t('hearingRoleplay.switchToAvailable', 'Switch to Available Synthetic Proposal')}
        </button>
      )}
    </div>
  );
}
