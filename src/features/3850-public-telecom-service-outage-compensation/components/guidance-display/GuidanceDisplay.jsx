/**
 * # Guidance Display Component
 * 
 * Reusable component for displaying telecom outage and compensation guidance.
 * Mobile-first, accessible, with screen-reader semantics.
 * 
 * Features:
 * - Plain-language explanations of outage rights and compensation
 * - Source attribution and verification status
 * - Empty and error state handling
 * - Keyboard navigable
 * - Localization-ready
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { OutageError, OutageErrorState, ServiceType, SeverityLevel, CompensationStatus, RULE_STATUS, RULE_STATUS_LABELS } from '../../data/models/telecom-models.js';
import { checkSourceFreshness, getStaleWarning, isSourceFresh } from '../../data/models/source-schema.js';
import { SEVERITY_LEVEL_LABELS, AUTHORITY_LABELS, COMPENSATION_STATUS_LABELS, CLAIM_TYPE_LABELS, SERVICE_TYPE_LABELS } from '../../data/models/telecom-models.js';

/**
 * Props for GuidanceDisplay component
 */
export type GuidanceDisplayProps = {
  /** The current workflow step */
  currentStep: string;
  /** The outage report data (if available) */
  outageReport?: {
    serviceType: string;
    severity: string;
    description: string;
    reportedAt: string;
  };
  /** The compensation claim data (if available) */
  compensationClaim?: {
    status: string;
    amount: number | null;
    eligibility: string | null;
  };
  /** Official sources linked to this state */
  sources?: Array<{
    id: string;
    title: string;
    verificationStatus: string;
    lastVerified: string;
  }>;
  /** Error state (if any) */
  error?: OutageErrorState;
  /** Whether the user has consented to data sharing */
  userConsent?: {
    dataShare: boolean;
    receiveUpdates: boolean;
    anonymizedAnalytics: boolean;
  };
};

/**
 * GuidanceDisplay - Reusable component for displaying telecom outage and compensation guidance.
 * 
 * Provides:
 * - Plain-language explanations of user rights and compensation eligibility
 * - Source provenance and verification status display
 * - Empty state handling (no outage reported, no claim filed)
 * - Error state handling (offline, stale data, validation errors)
 * - Keyboard accessible with proper ARIA labels
 * - Mobile-first responsive design
 * 
 * @param {GuidanceDisplayProps} props - Component properties
 * @returns {JSX} Rendered guidance display
 */
const GuidanceDisplay: React.FC<GuidanceDisplayProps> = ({
  currentStep,
  outageReport,
  compensationClaim,
  sources,
  error,
  userConsent,
}) => {
  const { t, i18n } = useTranslation();

  // Detect language from i18n or default to English
  const detectedLanguage = i18n.language.split('-')[0] || 'en';

  // Helper to get localized label
  const getLabel = (key: string) => {
    const translations = {
      en: {
        outageReportTitle: 'Service Outage Report',
        compensationClaimTitle: 'Compensation Claim',
        noOutageReported: 'No outage has been reported yet.',
        noClaimFiled: 'No compensation claim has been filed.',
        reportOutage: 'Report a Service Outage',
        fileClaim: 'File a Compensation Claim',
        serviceType: 'Service Type:',
        severity: 'Severity:',
        reportedAt: 'Reported on:',
        daysSinceReport: 'Days since report:',
        compensationEligibility: 'Compensation Eligibility:',
        claimStatus: 'Claim Status:',
        amountClaimed: 'Amount Claimed:',
        amountAssessed: 'Assessed Amount:',
        rejectionReason: 'Rejection Reason:',
        viewSources: 'View Sources',
        noSourcesAvailable: 'No official sources available for this guidance.',
        sourceVerification: 'Source verification status:',
        lastVerified: 'Last verified:',
        staleWarning: '⚠️ This source has not been recently verified. Verify with official channel before relying.',
        noStaleWarning: 'Source is current and verified.',
        dataShareConsent: 'Share data for follow-up updates',
        receiveUpdatesConsent: 'Receive updates about this claim',
        anonymizedAnalyticsConsent: 'Allow anonymized analytics',
        errorTitle: 'An error occurred',
        errorMessage: 'Please try again later.',
        retry: 'Retry',
        skip: 'Skip',
        continue: 'Continue',
      },
      // Hindi and other languages would be added via i18next
      hi: {
        outageReportTitle: 'सेवा आउटेज रिपोर्ट',
        compensationClaimTitle: 'compensation claim title',
        noOutageReported: 'नहीं अभी तक कोई आउटेज रिपोर्ट किया गया है।',
        noClaimFiled: 'नहीं कोई मुआवजा दावा दायर किया गया है।',
        reportOutage: 'सेवा आउटेज रिपोर्ट करें',
        fileClaim: 'मुआवजा दावा दायर करें',
        serviceType: 'सेवा प्रकार:',
        severity: 'गंभीरता:',
        reportedAt: 'रिपोर्ट किया गया:',
        daysSinceReport: 'रिपोर्ट के बाद के दिन:',
        compensationEligibility: ' मुआवजा पात्रता:',
        claimStatus: 'दावा स्थिति:',
        amountClaimed: 'दावा की गई राशि:',
        amountAssessed: 'निर्धारित राशि:',
        rejectionReason: '拒绝理由:',
        viewSources: 'View Sources',
        noSourcesAvailable: 'No official sources available for this guidance.',
        sourceVerification: 'Source verification status:',
        lastVerified: 'Last verified:',
        staleWarning: '⚠️ This source has not been recently verified. Verify with official channel before relying.',
        noStaleWarning: 'Source is current and verified.',
        dataShareConsent: 'Share data for follow-up updates',
        receiveUpdatesConsent: 'Receive updates about this claim',
        anonymizedAnalyticsConsent: 'Allow anonymized analytics',
        errorTitle: 'एक त्रुटि हुई',
        errorMessage: 'कृपया फिर से प्रयास करें।',
        retry: 'दोबारा कोशिश करें',
        skip: ' छोड़ें',
        continue: 'जारी रखें',
      },
    };

    // Get the translation for the detected language, fall back to English
    const langTranslations = translations[detectedLanguage] || translations.en;
    return langTranslations[key] || translations.en[key] || key;
  };

  // Handle error state
  if (error) {
    return (
      <div role="alert" aria-live="polite" className="guidance-error">
        <h2>{getLabel('errorTitle')}</h2>
        <p>{error.message || getLabel('errorMessage')}</p>
        <button
          onClick={() => window.location.reload()}
          className="guidance-retry-btn"
        >
          {getLabel('retry')}
        </button>
        <button className="guidance-skip-btn">
          {getLabel('skip')}
        </button>
      </div>
    );
  }

  // Handle empty states
  if (currentStep === 'outage-report' && !outageReport) {
    return (
      <section role="region" aria-label={getLabel('outageReportTitle')}>
        <h2>{getLabel('outageReportTitle')}</h2>
        <p>{getLabel('noOutageReported')}</p>
        <button
          onClick={() => {/* Navigate to outage report form */}
          }
          className="guidance-action-btn"
        >
          {getLabel('reportOutage')}
        </button>
      </section>
    );
  }

  if (currentStep === 'compensation-claim' && !compensationClaim) {
    return (
      <section role="region" aria-label={getLabel('compensationClaimTitle')}>
        <h2>{getLabel('compensationClaimTitle')}</h2>
        <p>{getLabel('noClaimFiled')}</p>
        <button
          onClick={() => {/* Navigate to claim form */}
          }
          className="guidance-action-btn"
        >
          {getLabel('fileClaim')}
        </button>
      </section>
    );
  }

  // Render the main guidance content
  return (
    <div className="guidance-display" aria-roledescription="telecom-outage-compensation-guidance">
      <header className="guidance-header">
        <h1>{currentStep === 'resolution' ? 'Claim Resolution' : currentStep === 'review' ? 'Under Review' : getLabel(`${currentStep}Title`)}</h1>
      </header>

      <main className="guidance-main">
        {/* Outage Report Section */}
        {outageReport && (
          <section role="region" aria-label="outage-details">
            <h2>{getLabel('outageReportTitle')}</h2>
            <dl className="guidance-details-list">
              <dt>{getLabel('serviceType')}</dt>
              <dd>{SERVICE_TYPE_LABELS[outageReport.serviceType] || outageReport.serviceType}</dd>
              <dt>{getLabel('severity')}</dt>
              <dd>{SEVERITY_LEVEL_LABELS[outageReport.severity] || outageReport.severity}</dd>
              <dt>{getLabel('reportedAt')}</dt>
              <dd>
                {new Date(outageReport.reportedAt).toLocaleDateString()}
                {new Date(outageReport.reportedAt).getTime() < Date.now()
                  ? ` (${Math.floor((Date.now() - new Date(outageReport.reportedAt)) / (1000 * 60 * 60 * 24))} ${Math.floor((Date.now() - new Date(outageReport.reportedAt)) / (1000 * 60 * 60 * 24)) > 1 ? 'days' : 'day'} ${getLabel('daysSinceReport')})`
                  : ''}
              </dd>
            </dl>
          </section>
        )}

        {/* Compensation Claim Section */}
        {compensationClaim && (
          <section role="region" aria-label="compensation-details">
            <h2>{getLabel('compensationClaimTitle')}</h2>
            <dl className="guidance-details-list">
              <dt>{getLabel('claimStatus')}</dt>
              <dd>{COMPENSATION_STATUS_LABELS[compensationClaim.status] || compensationClaim.status}</dd>
              {compensationClaim.amount !== null && (
                <dt>{getLabel('amountClaimed')}</dt>
                <dd>{compensationClaim.amount} {detectedLanguage === 'en' ? 'INR' : '₹'}</dd>
              )}
              {compensationClaim.eligibility && (
                <dt>{getLabel('compensationEligibility')}</dt>
                <dd>{compensationClaim.eligibility}</dd>
              )}
            </dl>
          </section>
        )}

        {/* Source Attribution Section */}
        {sources && sources.length > 0 && (
          <section role="region" aria-label="source-attribution">
            <h2>{getLabel('viewSources')}</h2>
            <ul className="guidance-sources-list">
              {sources.map((source) => (
                <li key={source.id} className="guidance-source-item">
                  <span className="guidance-source-name">
                    {source.title}
                  </span>
                  <span className="guidance-source-status">
                    {isSourceFresh(source)
                      ? getLabel('noStaleWarning')
                      : getLabel('staleWarning')}
                  </span>
                  <span className="guidance-source-date">
                    {new Date(source.lastVerified).toLocaleDateString()}
                  </span>
                  <a
                    href={source.canonicalUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="guidance-source-link"
                  >
                    {getLabel('viewSources')}
                  </a>
                </li>
              ))}
            </ul>
            {sources.some((s) => !isSourceFresh(s)) && (
              <p className="guidance-stale-warning">
                {getLabel('staleWarning')}
              </p>
            )}
          </section>
        )}

        {/* No sources available message */}
        {!sources || sources.length === 0} && (
          <p>{getLabel('noSourcesAvailable')}</p>
        )
      </main>

      {/* User Consent Section (mobile) */}
      {userConsent && (
        <footer className="guidance-consent">
          <p>{getLabel('dataShareConsent')}</p>
          <label>
            <input
              type="checkbox"
              checked={userConsent.dataShare}
              onChange={(e) => /* handle consent change */}
              disabled={!userConsent.canModify}
              aria-label={getLabel('dataShareConsent')}
            />
            {getLabel('dataShareConsent')}
          </label>
          <label>
            <input
              type="checkbox"
              checked={userConsent.receiveUpdates}
              onChange={(e) => /* handle consent change */}
              disabled={!userConsent.canModify}
              aria-label={getLabel('receiveUpdatesConsent')}
            />
            {getLabel('receiveUpdatesConsent')}
          </label>
          <label>
            <input
              type="checkbox"
              checked={userConsent.anonymizedAnalytics}
              onChange={(e) => /* handle consent change */}
              disabled={!userConsent.canModify}
              aria-label={getLabel('anonymizedAnalyticsConsent')}
            />
            {getLabel('anonymizedAnalyticsConsent')}
          </label>
        </footer>
      )}
    </div>
  );
};

/**
 * Default props for GuidanceDisplay.
 */
GuidanceDisplay.defaultProps = {
  currentStep: 'outage-report',
  outageReport: undefined,
  compensationClaim: undefined,
  sources: [],
  error: undefined,
  userConsent: undefined,
};

/**
 * Exports.
 */
export { GuidanceDisplay };
export type { GuidanceDisplayProps };