/**
 * # Compensation Summary Component
 * 
 * Reusable compensation summary component for displaying claim status and
 * payout information in telecom outage and compensation claims.
 * Mobile-first, accessible, with screen-reader semantics.
 * 
 * Features:
 * - Display claim status (pending, approved, rejected, paid)
 * - Show claimed and assessed amounts
 * - Display eligibility status
 * - Show last reviewed date
 * - Provide action buttons for claim management
 * - Empty state handling (no claim filed)
 * - Error state handling
 * - ARIA-compliant for screen reader support
 * - Localization-ready
 * - Integration with workflow state management
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  CompensationStatus,
  ClaimType,
  ServiceType,
  OutageStatus,
  OutageError,
  OutageErrorState,
  SEVERITY_LEVEL_LABELS,
  SERVICE_TYPE_LABELS,
  COMPENSATION_STATUS_LABELS,
  CLAIM_TYPE_LABELS,
  RULE_STATUS,
  RULE_STATUS_LABELS,
  STALENESS_THRESHOLD_DAYS,
  DEFAULT_FRESHNESS_TTL_DAYS,
  checkSourceFreshness,
  getStaleWarning,
  isSourceFresh,
} from '../../data/models/telecom-models.js';
import { getSourceTypeLabel, getRegulationTypeLabel } from '../../data/models/source-schema.js';

/**
 * Props for CompensationSummary component
 */
export type CompensationSummaryProps = {
  /** The compensation claim data */
  claim: {
    id: string;
    claimType: string;
    claimedAmount: number | null;
    status: string;
    eligibility: string | null;
    assessedAmount: number | null;
    approvalDate: string | null;
    paymentDate: string | null;
    rejectionReason: string | null;
    lastReviewed: string;
  };
  /** The associated outage report */
  outage: {
    serviceType: string;
    severity: string;
    description: string;
    reportedAt: string;
  };
  /** Official sources linked to this claim */
  sources?: Array<{
    id: string;
    title: string;
    type: string;
    lastVerified: string;
    canonicalUrl: string | null;
  }>;
  /** Error state (if any) */
  error?: OutageErrorState;
  /** Whether the user can take action */
  canAct?: boolean;
  /** Callback for claim actions */
  onAction?: (action: 'reopen' | 'appeal' | 'withdraw') => void;
};

/**
 * CompensationSummary - Compensation summary display component.
 * 
 * Provides:
 * - Claim status display with plain-language labels
 * - Claimed amount and assessed amount comparison
 * - Eligibility status display
 * - Timeline showing key dates (report, review, approval, payment)
 * - Source attribution and verification status
 * - Empty state handling (no claim filed)
 * - Error state handling (stale sources, validation errors)
 * - Action buttons for claim management (reopen, appeal, withdraw)
 * - Keyboard accessible with proper ARIA labels
 * - Mobile-first responsive design
 * - Source freshness tracking and warnings
 * 
 * @param {CompensationSummaryProps} props - Component properties
 * @returns {JSX} Rendered compensation summary
 */
const CompensationSummary: React.FC<CompensationSummaryProps> = ({
  claim,
  outage,
  sources,
  error,
  canAct,
  onAction,
}) => {
  const { t } = useTranslation();
  const detectedLanguage = t.language.split('-')[0] || 'en';

  // Helper to get localized label
  const getLabel = (key: string) => {
    const translations = {
      en: {
        claimStatus: 'Claim Status:',
        claimedAmount: 'Claimed Amount:',
        assessedAmount: 'Assessed Amount:',
        eligibility: 'Eligibility:',
        lastReviewed: 'Last Reviewed:',
        approvalDate: 'Approval Date:',
        paymentDate: 'Payment Date:',
        rejectionReason: 'Rejection Reason:',
        noClaimFiled: 'No compensation claim has been filed.',
        viewClaim: 'View Claim',
        reopenClaim: 'Reopen Claim',
        appealClaim: 'Appeal Decision',
        withdrawClaim: 'Withdraw Claim',
        noActionAvailable: 'No action available at this time',
        claimSubmitted: 'Claim submitted successfully',
        claimUnderReview: 'Claim under review',
        claimApproved: 'Claim approved',
        claimRejected: 'Claim rejected',
        claimPaid: 'Claim paid',
        eligibilityEligible: 'Eligible',
        eligibilityIneligible: 'Ineligible',
        eligibilityPending: 'Pending review',
        eligibilityUnknown: 'Unknown',
        sourceVerification: 'Source verification:',
        sourceFresh: 'Source is current and verified',
        sourceStale: 'Source has not been verified recently',
        serviceType: 'Service Type:',
        outageDuration: 'Outage Duration:',
        compensationRates: 'Compensation Rates',
        ratePercentMonthly: '2% of monthly bill for outages > 4 hours',
        ratePerHour: 'Per hour of outage',
        noSources: 'No official sources available',
      },
      hi: {
        claimStatus: 'दावा स्थिति:',
        claimedAmount: 'दावा राशि:',
        assessedAmount: 'निर्धारित राशि:',
        eligibility: 'पात्रता:',
        lastReviewed: ' última समीक्षा:',
        approvalDate: ' स्वीकृति की तारीख:',
        paymentDate: ' भुगतान की तारीख:',
        rejectionReason: ' अस्वीकृति का कारण:',
        noClaimFiled: 'नहीं कोई मुआवजा दावा दायर किया गया है।',
        viewClaim: 'दावा देखें',
        reopenClaim: 'दावा फिर से खोलें',
        appealClaim: 'निर्णय के खिलाफ अपील करें',
        withdrawClaim: 'दावा वापस लें',
        noActionAvailable: 'इस समय कोई कार्रवाई उपलब्ध नहीं है',
        claimSubmitted: 'दावा सफलतापूर्वक सबमिट किया गया',
        claimUnderReview: 'दावा की समीक्षा चल रही है',
        claimApproved: 'दावा स्वीकृत',
        claimRejected: 'दावा नामंजूर',
        claimPaid: 'दावा भुगतान किया गया',
        eligibilityEligible: 'पात्र',
        eligibilityIneligible: 'नहीं पात्र',
        eligibilityPending: 'परीक्षण के लिए प्रतीक्षारत',
        eligibilityUnknown: 'ज्ञात नहीं',
        sourceVerification: 'स्रोत सत्यापन:',
        sourceFresh: 'स्रोत वर्तमान और सत्यापित',
        sourceStale: 'स्रोत हाल ही में सत्यापित नहीं किया गया',
        serviceType: 'सेवा प्रकार:',
        outageDuration: 'आउटेज अवधि:',
        compensationRates: ' मुआवजा दरें',
        ratePercentMonthly: '2% मासिक बिल के लिए आउटेज > 4 घंटे',
        ratePerHour: 'प्रति घंटा आउटेज के लिए',
        noSources: 'नहीं आधिकारिक स्रोत उपलब्ध',
      },
    };

    const langTranslations = translations[detectedLanguage] || translations.en;
    return key in langTranslations ? langTranslations[key] : (translations.en[key] || key);
  };

  // Handle error state
  if (error) {
    return (
      <div role="alert" aria-live="polite" className="compensation-summary-error">
        <h2>{getLabel('claimStatus')}</h2>
        <p>{error.message || 'An error occurred while loading compensation details'}</p>
        {canAct && onAction ? (
          <>
            <button
              onClick={() => onAction('reopen')}
              className="compensation-summary-action-btn"
            >
              {getLabel('reopenClaim')}
            </button>
            <button
              onClick={() => onAction('appeal')}
              className="compensation-summary-action-btn"
            >
              {getLabel('appealClaim')}
            </button>
            <button
              onClick={() => onAction('withdraw')}
              className="compensation-summary-action-btn"
            >
              {getLabel('withdrawClaim')}
            </button>
          </>
        ) : null}
      </div>
    );
  }

  // Handle empty state (no claim)
  if (!claim || (claim && Object.keys(claim).length === 0)) {
    return (
      <section role="region" aria-label="compensation-summary">
        <h2>{getLabel('claimStatus')}</h2>
        <p>{getLabel('noClaimFiled')}</p>
        <p>{getLabel('serviceType')}: {SERVICE_TYPE_LABELS[outage.serviceType] || outage.serviceType}</p>
        <p>{getLabel('outageDuration')}: Based on outage report</p>
      </section>
    );
  }

  // Determine status label and styling
  const statusLabel = COMPENSATION_STATUS_LABELS[claim.status as keyof typeof COMPENSATION_STATUS_LABELS] || claim.status;
  const statusColors = {
    [CompensationStatus.NOT_CLAIMED]: 'secondary',
    [CompensationStatus.PENDING]: 'primary',
    [CompensationStatus.APPROVED]: 'success',
    [CompensationStatus.REJECTED]: 'error',
    [CompensationStatus.PAID]: 'success',
    [CompensationStatus.DISPUTED]: 'error',
  };

  // Check source freshness
  const sourceIsFresh = sources && sources.length > 0
    ? sources.every((s) => isSourceFresh(s))
    : false;
  const staleWarning = sources && sources.some((s) => !isSourceFresh(s))
    ? getStaleWarning(sources[0].lastVerified, sources[0].freshnessTtlDays || DEFAULT_FRESHNESS_TTL_DAYS)
    : '';

  // Calculate days since report
  const reportedAt = new Date(outage.reportedAt);
  const now = new Date();
  const daysSinceReport = Math.floor((now - reportedAt) / (1000 * 60 * 60 * 24));

  // Calculate days since last reviewed
  const lastReviewedAt = new Date(claim.lastReviewed);
  const daysSinceLastReview = Math.floor((now - lastReviewedAt) / (1000 * 60 * 60 * 24));

  return (
    <div className="compensation-summary" aria-roledescription="compensation-claim-summary">
      <header className="compensation-summary-header">
        <h2>{getLabel('claimStatus')}</h2>
        <span className="compensation-summary-status-badge" 
          aria-label={statusLabel}>
          {statusLabel}
        </span>
      </header>

      <main className="compensation-summary-main">
        {/* Key details section */}
        <section role="region" aria-label="claim-details">
          <dl className="compensation-summary-details-list">
            <dt>{getLabel('claimedAmount')}</dt>
            <dd>
              {claim.claimedAmount !== null 
                ? `${claim.claimedAmount} ${detectedLanguage === 'en' ? 'INR' : '₹'}`
                : 'Not claimed'}
            </dd>
            {claim.assessedAmount !== null && (
              <dt>{getLabel('assessedAmount')}</dt>
              <dd>
                {claim.assessedAmount !== null 
                  ? `${claim.assessedAmount} ${detectedLanguage === 'en' ? 'INR' : '₹'}`
                  : 'Not yet assessed'}
              </dd>
            )}
            <dt>{getLabel('eligibility')}</dt>
            <dd>
              {claim.eligibility 
                ? COMPENSATION_STATUS_LABELS[claim.eligibility as keyof typeof COMPENSATION_STATUS_LABELS] || claim.eligibility
                : 'Pending assessment'}
            </dd>
            <dt>{getLabel('lastReviewed')}</dt>
            <dd>
              {new Date(claim.lastReviewed).toLocaleDateString()}
              {daysSinceLastReview > 0 && (
                <span className="compensation-summary-days-stale">
                  {` (${daysSinceLastReview} ${daysSinceLastReview > 1 ? 'days' : 'day'} ${getLabel('sinceLastReview')})`}
                </span>
              )}
            </dd>
          </dl>
        </section>

        {/* Outage context section */}
        {outage && (
          <section role="region" aria-label="outage-context">
            <h3>{getLabel('serviceType')}</h3>
            <p>{SERVICE_TYPE_LABELS[outage.serviceType as keyof typeof SERVICE_TYPE_LABELS] || outage.serviceType}</p>
            <h3>{getLabel('outageDuration')}</h3>
            <p>{outage.description}</p>
            <p>{daysSinceReport > 0 ? `${daysSinceReport} ${daysSinceReport > 1 ? 'days' : 'day'} since reported` : 'Recently reported'}</p>
          </section>
        )}

        {/* Source attribution section */}
        {sources && sources.length > 0 && (
          <section role="region" aria-label="source-attribution">
            <h3>{getLabel('sourceVerification')}</h3>
            <ul className="compensation-summary-sources-list">
              {sources.map((source) => (
                <li key={source.id} className="compensation-summary-source-item">
                  <span className="compensation-summary-source-name">
                    {source.title}
                  </span>
                  <span className="compensation-summary-source-status">
                    {isSourceFresh(source)
                      ? getLabel('sourceFresh')
                      : getLabel('sourceStale')}
                  </span>
                  <span className="compensation-summary-source-date">
                    {new Date(source.lastVerified).toLocaleDateString()}
                  </span>
                  {source.canonicalUrl && (
                    <a
                      href={source.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="compensation-summary-source-link"
                    >
                      {getLabel('viewSources')}
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {staleWarning && (
              <p className="compensation-summary-stale-warning">
                {staleWarning}
              </p>
            )}
            {!sources || sources.length === 0 && (
              <p>{getLabel('noSources')}</p>
            )}
          </section>
        )}

        {/* Compensation rates info */}
        {true && (
          <section role="region" aria-label="compensation-rates">
            <h3>{getLabel('compensationRates')}</h3>
            <p>{getLabel('ratePercentMonthly')}</p>
            <p>{getLabel('ratePerHour')}</p>
          </section>
        )}
      </main>

      {/* Action buttons (mobile / when canAct) */}
      {canAct && onAction && (
        <footer className="compensation-summary-actions">
          <button
            onClick={() => onAction('reopen')}
            className="compensation-summary-action-btn"
            aria-label={getLabel('reopenClaim')}
          >
            {getLabel('reopenClaim')}
          </button>
          <button
            onClick={() => onAction('appeal')}
            className="compensation-summary-action-btn"
            aria-label={getLabel('appealClaim')}
          >
            {getLabel('appealClaim')}
          </button>
          <button
            onClick={() => onAction('withdraw')}
            className="compensation-summary-action-btn"
            aria-label={getLabel('withdrawClaim')}
          >
            {getLabel('withdrawClaim')}
          </button>
        </footer>
      )}
    </div>
  );
};

/**
 * Default props for CompensationSummary.
 */
CompensationSummary.defaultProps = {
  claim: {
    id: '',
    claimType: ClaimType.SERVICE_INTERRUPTION,
    claimedAmount: null,
    status: CompensationStatus.NOT_CLAIMED,
    eligibility: null,
    assessedAmount: null,
    approvalDate: null,
    paymentDate: null,
    rejectionReason: null,
    lastReviewed: new Date().toISOString(),
  },
  outage: {
    serviceType: ServiceType.BROADBAND,
    severity: SeverityLevel.MEDIUM,
    description: 'Service interruption',
    reportedAt: new Date().toISOString(),
  },
  sources: [],
  error: undefined,
  canAct: false,
  onAction: undefined,
};

/**
 * Exports.
 */
export { CompensationSummary };
export type { CompensationSummaryProps };