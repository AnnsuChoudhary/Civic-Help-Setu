/**
 * Purpose selector component for Foreign Remittance Purpose monitor (#3951)
 *
 * Allows users to select a transfer purpose. Purpose-aware routing is applied
 * based on the selected purpose. Distinguishes RBI/FEMA requirements from
 * bank-specific processes. Uncertain or changing requirements are flagged.
 *
 * Accessibility:
 * - Keyboard navigable
 * - ARIA labels provided
 * - Focus-visible states
 * - Responsive layout
 */

import { useState, useCallback } from 'react';
import {
  TRANSACTION_PURPOSE,
  TRANSACTION_PURPOSE_LABELS,
  AUTHORITY,
  AUTHORITY_LABELS,
  RULE_STATUS,
  RULE_STATUS_LABELS,
} from '../../data/models/remittance-models';

const PURPOSES = [
  { value: TRANSACTION_PURPOSE.EDUCATION, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.EDUCATION] },
  { value: TRANSACTION_PURPOSE.FAMILY_MAINTENANCE, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.FAMILY_MAINTENANCE] },
  { value: TRANSACTION_PURPOSE.MEDICAL_EXPENSES, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.MEDICAL_EXPENSES] },
  { value: TRANSACTION_PURPOSE.GIFT, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.GIFT] },
  { value: TRANSACTION_PURPOSE.EMPLOYMENT_INCOME, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.EMPLOYMENT_INCOME] },
  { value: TRANSACTION_PURPOSE.PENSION, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.PENSION] },
  { value: TRANSACTION_PURPOSE.BUSINESS_INVESTMENT, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.BUSINESS_INVESTMENT] },
  { value: TRANSACTION_PURPOSE.REAL_ESTATE, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.REAL_ESTATE] },
  { value: TRANSACTION_PURPOSE.FAMILY_SUPPORT, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.FAMILY_SUPPORT] },
  { value: TRANSACTION_PURPOSE.OTHER, label: TRANSACTION_PURPOSE_LABELS[TRANSACTION_PURPOSE.OTHER] },
];

// Purposes that have dedicated RBI/FEMA guidance
const GUIDED_PURPOSES = new Set([
  TRANSACTION_PURPOSE.EDUCATION,
  TRANSACTION_PURPOSE.MEDICAL_EXPENSES,
  TRANSACTION_PURPOSE.FAMILY_MAINTENANCE,
  TRANSACTION_PURPOSE.GIFT,
]);

// Purposes that involve pension-specific rules
const PENSION_PURPOSES = new Set([
  TRANSACTION_PURPOSE.PENSION,
]);

export function usePurposeSelector(initialPurpose = TRANSACTION_PURPOSE.EDUCATION) {
  const [selectedPurpose, setSelectedPurpose] = useState(initialPurpose);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [expandedTerm, setExpandedTerm] = useState(null);

  const handlePurposeSelect = useCallback(
    (purposeValue) => {
      setSelectedPurpose(purposeValue);
      setIsMenuOpen(false);
    },
    [setSelectedPurpose]
  );

  const hasDedicatedGuidance = useCallback(
    (purposeValue) => GUIDED_PURPOSES.has(purposeValue),
    [GUIDED_PURPOSES]
  );

  const isPensionPurpose = useCallback(
    (purposeValue) => PENSION_PURPOSES.has(purposeValue),
    [PENSION_PURPOSES]
  );

  const getPurposeLabel = useCallback(
    (purposeValue) => TRANSACTION_PURPOSE_LABELS[purposeValue] || purposeValue,
    []
  );

  const getAuthorityForPurpose = useCallback(
    (purposeValue) => {
      const purposeToAuthority = {
        [TRANSACTION_PURPOSE.EDUCATION]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.MEDICAL_EXPENSES]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.GIFT]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.PENSION]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.BUSINESS_INVESTMENT]: AUTHORITY.AUTHORIZED_DEALER,
        [TRANSACTION_PURPOSE.REAL_ESTATE]: AUTHORITY.AUTHORIZED_DEALER,
        [TRANSACTION_PURPOSE.EMPLOYMENT_INCOME]: AUTHORITY.AUTHORIZED_DEALER,
        [TRANSACTION_PURPOSE.FAMILY_SUPPORT]: AUTHORITY.RBI,
        [TRANSACTION_PURPOSE.OTHER]: AUTHORITY.UNKNOWN,
      };
      return purposeToAuthority[purposeValue] || AUTHORITY.UNKNOWN;
    },
    []
  );

  const getRuleStatusForPurpose = useCallback(
    (purposeValue) => {
      const purposeToStatus = {
        [TRANSACTION_PURPOSE.EDUCATION]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.MEDICAL_EXPENSES]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.GIFT]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.PENSION]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.BUSINESS_INVESTMENT]: RULE_STATUS.STALE,
        [TRANSACTION_PURPOSE.REAL_ESTATE]: RULE_STATUS.STALE,
        [TRANSACTION_PURPOSE.EMPLOYMENT_INCOME]: RULE_STATUS.STALE,
        [TRANSACTION_PURPOSE.FAMILY_SUPPORT]: RULE_STATUS.ACTIVE,
        [TRANSACTION_PURPOSE.OTHER]: RULE_STATUS.UNKNOWN,
      };
      return purposeToStatus[purposeValue] || RULE_STATUS.UNKNOWN;
    },
    []
  );

  return {
    selectedPurpose,
    isMenuOpen,
    hasDedicatedGuidance,
    isPensionPurpose,
    getPurposeLabel,
    getAuthorityForPurpose,
    getRuleStatusForPurpose,
    setSelectedPurpose,
    setIsMenuOpen,
    setExpandedTerm,
    handlePurposeSelect,
    PURPOSE_LABELS: TRANSACTION_PURPOSE_LABELS,
  };
}

function PurposeList({ onSelect, isOpen, onClose, purposeLabels, hasGuidance, ruleStatus }) {
  return (
    <ul
      role="listbox"
      aria-modal="true"
      aria-labelledby="purpose-selector-label"
      className="purpose-list"
      onMouseDown={(e) => e.preventDefault()}
    >
      {PURPOSES.map((purpose) => {
        const hasGuid = hasGuidance(purpose.value);
        const status = ruleStatus(purpose.value);
        const isPension = purpose.value === TRANSACTION_PURPOSE.PENSION;
        const className = 'purpose-item';

        return (
          <li
            key={purpose.value}
            role="option"
            tabIndex={0}
            className={className}
            onClick={() => onSelect(purpose.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(purpose.value);
              }
            }}
            style={{
              display: 'list-item',
            }}
          >
            <span className="purpose-item-status">
              {status ? <span className="status-dot" title={RULE_STATUS_LABELS[status]} /> : null}
            </span>
            {isPension && (
              <span className="purpose-item-pension-marker">
                📬
              </span>
            )}
            <span className="purpose-item-label">{purposeLabels[purpose.value]}</span>
            {hasGuid && (
              <span className="purpose-item-guidance-badge">
                📋
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

PurposeList.propTypes = {};

PurposeList.defaultProps = {};

export default function PurposeSelector({
  initialPurpose = TRANSACTION_PURPOSE.EDUCATION,
  onPurposeChange,
  showGuidanceIndicators = true,
}) {
  const {
    selectedPurpose,
    isMenuOpen,
    hasDedicatedGuidance,
    isPensionPurpose,
    getPurposeLabel,
    getAuthorityForPurpose,
    getRuleStatusForPurpose,
    setSelectedPurpose,
    setIsMenuOpen,
    setExpandedTerm,
    handlePurposeSelect,
    PURPOSE_LABELS,
  } = usePurposeSelector(initialPurpose);

  const purposeLabel = getPurposeLabel(selectedPurpose);
  const authority = getAuthorityForPurpose(selectedPurpose);
  const ruleStatus = getRuleStatusForPurpose(selectedPurpose);
  const hasDedicatedGuidanceFlag = hasDedicatedGuidance(selectedPurpose);

  const handleToggle = useCallback(() => setIsMenuOpen(!isMenuOpen), [setIsMenuOpen]);

  return (
    <div className="purpose-selector">
      <button
        className="purpose-selector-button"
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-controls="purpose-listbox"
        aria-expanded={isMenuOpen}
      >
        {purposeLabel}
        {isPensionPurpose(selectedPurpose) && (
          <span className="purpose-selector-pension-indicator">
            📬
          </span>
        )}
      </button>

      {isMenuOpen && (
        <div
          className="purpose-selector-dropdown"
          id="purpose-listbox"
          role="dialog"
          aria-label="Select transfer purpose for remittance guidance"
        >
          <PurposeList
            onSelect={handlePurposeSelect}
            isOpen={isMenuOpen}
            onClose={setIsMenuOpen}
            purposeLabels={PURPOSE_LABELS}
            hasGuidance={hasDedicatedGuidance}
            ruleStatus={ruleStatus}
          />
          {PURPOSES.length > 0 && (
            <p className="purpose-selector-note">
              {hasDedicatedGuidanceFlag
                ? 'Dedicated RBI/FEMA guidance available'
                : 'Guidance varies by destination; consult your authorised dealer'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
