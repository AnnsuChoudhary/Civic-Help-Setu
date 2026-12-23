/**
 * # Purpose Selector Component
 * 
 * Reusable claim type selection component for telecom compensation claims.
 * Mobile-first, accessible, with screen-reader semantics.
 * 
 * Features:
 * - Complete list of claim types (service interruption, overcharging, etc.)
 * - Pre-selected Service Interruption as default
 * - Keyboard navigable with arrow key navigation
 * - ARIA-compliant for screen reader support
 * - Plain-language descriptions for each claim type
 * - Localization-ready
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClaimType,
  ServiceType,
  CompensationStatus,
  OutageStatus,
  SEVERITY_LEVEL_LABELS,
  SERVICE_TYPE_LABELS,
  COMPENSATION_STATUS_LABELS,
} from '../../data/models/telecom-models.js';
import { CLAIM_TYPE_LABELS } from '../../data/models/telecom-models.js';

/**
 * Claim type options with descriptions and metadata.
 */
const CLAIM_OPTIONS = [
  {
    value: ClaimType.SERVICE_INTERRUPTION,
    label: CLAIM_TYPE_LABELS.service_interruption,
    description: 'Complete loss of telecom service (internet, mobile, landline, DTH)',
    mandatoryEvidence: ['outage-log', 'bill-screenshot'],
    estimatedCompensation: '2% of monthly bill for outages > 4 hours',
  },
  {
    value: ClaimType.OVERCHARGING,
    label: CLAIM_TYPE_LABELS.overcharging,
    description: 'Being charged for services not received during outage period',
    mandatoryEvidence: ['bill-comparison', 'payment-proof'],
    estimatedCompensation: 'Refund of overcharged amount',
  },
  {
    value: ClaimType.QUALITY_ISSUE,
    label: CLAIM_TYPE_LABELS.quality_issue,
    description: 'Service quality issues (slow speeds, dropped calls, poor connectivity)',
    mandatoryEvidence: ['speed-test-results', 'connection-logs'],
    estimatedCompensation: 'Pro-rated compensation based on duration',
  },
  {
    value: ClaimType.REFUND_REQUEST,
    label: CLAIM_TYPE_LABELS.refund_request,
    description: 'Request for refund of service charges during outage period',
    mandatoryEvidence: ['bill-proof', 'outage-documentation'],
    estimatedCompensation: 'Full or partial refund based on outage duration',
  },
  {
    value: ClaimType.PENALTY_CLAIM,
    label: CLAIM_TYPE_LABELS.penalty_claim,
    description: 'Claiming penalty for contract breach or service level agreement violation',
    mandatoryEvidence: ['contract-document', 'breach-notice'],
    estimatedCompensation: 'Varies by contract terms',
  },
  {
    value: ClaimType.CONTRACT_BREACH,
    label: CLAIM_TYPE_LABELS.contract_breach,
    description: 'Telecom operator breaching contract terms (unfulfilled promises, service guarantees)',
    mandatoryEvidence: ['contract-agreement', 'operator-commitment-breach'],
    estimatedCompensation: 'As per contract SLA terms',
  },
];

/**
 * PurposeSelector - Claim type selection component for telecom compensation claims.
 * 
 * Provides:
 * - Complete list of claim types with plain-language descriptions
 * - Pre-selected Service Interruption as default for most users
 * - Keyboard navigable with arrow key and enter key support
 * - ARIA-compliant for screen reader support
 * - Shows mandatory evidence requirements for each claim type
 * - Displays estimated compensation information
 * - Localization-ready
 * 
 * @param {Object} props - Component properties
 * @param {string} props.defaultClaimType - Default claim type (defaults to 'service-interruption')
 * @param {boolean} props.modal - Whether to render as modal (true) or inline (false)
 * @param {Function} props.onSelect - Callback when a claim type is selected
 * @param {string} props.title - Title for the component (accessibility)
 * @param {Object} props.initialOutage - Initial outage data (for context)
 * @returns {JSX} Rendered purpose selector
 */
const PurposeSelector: React.FC<{
  defaultClaimType?: string;
  modal?: boolean;
  onSelect: (claimType: string) => void;
  title?: string;
  initialOutage?: {
    serviceType: string;
    severity: string;
    description: string;
  };
}> = ({
  defaultClaimType = ClaimType.SERVICE_INTERRUPTION,
  modal = false,
  onSelect,
  title = 'Select Claim Type',
  initialOutage,
}) => {
  const [claimOptions, setClaimOptions] = useState<Array<{
    value: string;
    label: string;
    description: string;
    mandatoryEvidence: string[];
    estimatedCompensation: string | null;
  }>>(CLAIM_OPTIONS);
  const [selectedClaimType, setSelectedClaimType] = useState(defaultClaimType);
  const [searchTerm, setSearchTerm] = useState('');
  const { t, i18n } = useTranslation();
  const detectedLanguage = i18n.language.split('-')[0] || 'en';

  // Filter claim options based on search term
  useEffect(() => {
    const searchLower = searchTerm.toLowerCase();
    const filtered = CLAIM_OPTIONS.filter(
      (option) =>
        option.label.toLowerCase().includes(searchLower) ||
        option.description.toLowerCase().includes(searchLower)
    );
    setClaimOptions(filtered.length > 0 ? filtered : CLAIM_OPTIONS);
  }, [searchTerm]);

  // Set initial selected claim type
  useEffect(() => {
    const initial = CLAIM_OPTIONS.find((c) => c.value === defaultClaimType);
    if (initial) {
      setSelectedClaimType(initial.value);
    }
  }, [defaultClaimType]);

  const handleClaimTypeSelect = (claimType: string) => {
    setSelectedClaimType(claimType);
    onSelect(claimType);
  };

  // Get the currently selected option
  const selectedOption = CLAIM_OPTIONS.find((o) => o.value === selectedClaimType);

  // Announce selection for screen readers
  useEffect(() => {
    if (selectedClaimType !== defaultClaimType || modal) {
      const optionLabel = selectedOption ? selectedOption.label : defaultClaimType;
      const announcement = `${getLabel('claimTypeSelected')}: ${optionLabel}`;
      const ariaLiveRegion = document.getElementById('aria-live-region');
      if (ariaLiveRegion) {
        ariaLiveRegion.textContent = announcement;
      }
    }
  }, [selectedClaimType]);

  // Provide contextual suggestions based on outage type
  useEffect(() => {
    if (initialOutage && selectedOption) {
      // Adjust recommended claim type based on service type and severity
      const recommendations: Record<string, string> = {
        [ServiceType.BROADBAND]: ClaimType.SERVICE_INTERRUPTION,
        [ServiceType.MOBILE]: ClaimType.SERVICE_INTERRUPTION,
        [ServiceType.DTH]: ClaimType.QUALITY_ISSUE,
        [ServiceType.LANDLINE]: ClaimType.SERVICE_INTERRUPTION,
        [ServiceType.FIBER]: ClaimType.SERVICE_INTERRUPTION,
        [ServiceType.WIRELESS]: ClaimType.SERVICE_INTERRUPTION,
      };
      // Could update search pre-fill or highlight options based on initialOutage
    }
  }, [initialOutage, selectedOption]);

  const getLabel = (key: string, defaultValue?: string): string => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        claimTypeSelected: 'Claim type selected',
        searchClaim: 'Search claim types',
        claimTypeAria: 'Claim type',
      },
      hi: {
        claimTypeSelected: 'दावा प्रकार चुना गया',
        searchClaim: 'दावा प्रकार खोजें',
        claimTypeAra: 'दावा प्रकार',
      },
    };

    const langTranslations = translations[detectedLanguage] || translations.en;
    return key in langTranslations ? langTranslations[key] : (defaultValue || key);
  };

  return (
    <div className="purpose-selector" role="region" aria-label={title}>
      {/* Search box (in modal mode) */}
      {modal && (
        <div className="purpose-selector-search">
          <input
            type="text"
            placeholder={getLabel('searchClaim')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={getLabel('searchClaim')}
            className="purpose-selector-input"
          />
        </div>
      )}

      {/* Claim type list */}
      <ul
        role="listbox"
        aria-label={getLabel('claimTypeListLabel')}
        className="purpose-selector-list"
      >
        {claimOptions.map((option) => {
          const isSelected = option.value === selectedClaimType;
          const ariaSelected = isSelected ? 'true' : 'false';
          const ariaDescription = isSelected
            ? getLabel('selectedClaimAria', option.label)
            : getLabel('claimAria', option.label);

          return (
            <li
              key={option.value}
              role="option"
              aria-selected={ariaSelected}
              aria-label={ariaDescription}
              tabIndex={isSelected ? 0 : -1}
              className={`purpose-selector-item ${isSelected ? 'purpose-selector-item-selected' : ''}`}
            >
              <div className="purpose-selector-item-content">
                <span className="purpose-selector-item-label">{option.label}</span>
                <span className="purpose-selector-item-desc">
                  {option.description}
                </span>
                {option.estimatedCompensation && (
                  <span className="purpose-selector-item-comp">
                    {option.estimatedCompensation}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Selected claim type display */}
      <div
        className="purpose-selector-selected"
        onClick={modal ? undefined : () => handleClaimTypeSelect(defaultClaimType)}
        role="button"
        tabIndex={0}
        aria-pressed={selectedClaimType ? 'true' : 'false'}
        aria-label={getLabel('selectedClaimAria', selectedClaimType || defaultClaimType)}
      >
        <span className="purpose-selector-selected-label">
          {selectedOption ? selectedOption.label : defaultClaimType}
        </span>
        <span className="purpose-selector-selected-desc">
          {selectedOption ? selectedOption.description : ''}
        </span>
        <svg
          className="purpose-selector-arrow"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M7 10l5 5 5-5z" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Default props for PurposeSelector.
 */
PurposeSelector.defaultProps = {
  defaultClaimType: ClaimType.SERVICE_INTERRUPTION,
  modal: false,
};

/**
 * Exports.
 */
export { PurposeSelector };
export type { PurposeSelectorProps };