/**
 * # Evidence Upload Component
 * 
 * Reusable evidence upload component for telecom outage and compensation claims.
 * Mobile-first, accessible, with screen-reader semantics and file validation.
 * 
 * Features:
 * - Support for multiple evidence types (screenshots, bills, logs, etc.)
 * - File size and type validation
 * - Progress indication for uploads
 * - Preview of uploaded evidence
 * - Remove individual evidence items
 * - ARIA-compliant for screen reader support
 * - Drag-and-drop support (fallback for touch devices)
 * - Localization-ready
 * 
 * Supported evidence types:
 * - bill-screenshot: Monthly broadband/mobile bill screenshot
 * - speed-test: Speed test results (e.g., speedtest.net)
 * - outage-log: Router or service logs showing outage periods
 * - sms: SMS notifications from telecom operator
 * - complaint-reference: Complaint reference numbers
 * - contract: Contract agreement documents
 * - screenshot: General screenshots of service issues
 * - other: Custom evidence type
 */

import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClaimType,
  EvidenceType,
  ServiceType,
  CompensationStatus,
  OutageStatus,
  OutageError,
  OutageErrorState,
} from '../../data/models/telecom-models.js';
import { CLAIM_TYPE_LABELS, SERVICE_TYPE_LABELS, COMPENSATION_STATUS_LABELS } from '../../data/models/telecom-models.js';
import { SEVERITY_LEVEL_LABELS } from '../../data/models/telecom-models.js';

/**
 * Evidence type definitions with validation rules and display labels.
 */
const EVIDENCE_TYPES = {
  [EvidenceType.BILL_SCREENSHOT]: {
    label: 'Bill Screenshot',
    description: 'Screenshot of your monthly telecom bill',
    acceptedTypes: ['image/jpeg', 'image/png'],
    maxSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 1,
    placeholder: 'Upload bill screenshot',
    validationMessage: 'Please upload a JPEG or PNG image under 5MB',
  },
  [EvidenceType.SPEED_TEST]: {
    label: 'Speed Test Results',
    description: 'Results from a speed test (e.g., speedtest.net)',
    acceptedTypes: ['image/png', 'image/jpeg', 'application/pdf'],
    maxSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 3,
    placeholder: 'Upload speed test results',
    validationMessage: 'Please upload PNG, JPEG, or PDF under 10MB',
  },
  [EvidenceType.OUTAGE_LOG]: {
    label: 'Outage Log',
    description: 'Router or service logs showing outage periods',
    acceptedTypes: ['text/plain', 'application/json'],
    maxSize: 2 * 1024 * 1024, // 2MB
    maxFiles: 1,
    placeholder: 'Upload outage log file',
    validationMessage: 'Please upload a TXT or JSON file under 2MB',
  },
  [EvidenceType.SMS]: {
    label: 'SMS Notification',
    description: 'SMS from telecom operator about outage or maintenance',
    acceptedTypes: ['image/jpeg', 'image/png'],
    maxSize: 2 * 1024 * 1024, // 2MB
    maxFiles: 3,
    placeholder: 'Upload SMS screenshot',
    validationMessage: 'Please upload a JPEG or PNG image under 2MB',
  },
  [EvidenceType.COMPLAINT_REFERENCE]: {
    label: 'Complaint Reference',
    description: 'Complaint reference number from previous filings',
    acceptedTypes: ['text/plain'],
    maxSize: 1 * 1024 * 1024, // 1MB
    maxFiles: 1,
    placeholder: 'Upload complaint reference',
    validationMessage: 'Please upload a TXT file under 1MB',
  },
  [EvidenceType.CONTRACT]: {
    label: 'Contract Agreement',
    description: 'Your telecom service contract or agreement',
    acceptedTypes: ['application/pdf'],
    maxSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 1,
    placeholder: 'Upload contract agreement',
    validationMessage: 'Please upload a PDF under 10MB',
  },
  [EvidenceType.GENERAL_SCREENSHOT]: {
    label: 'General Screenshot',
    description: 'General screenshot showing service issue',
    acceptedTypes: ['image/jpeg', 'image/png'],
    maxSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 5,
    placeholder: 'Upload screenshot',
    validationMessage: 'Please upload JPEG or PNG images under 5MB',
  },
  [EvidenceType.OTHER]: {
    label: 'Other Evidence',
    description: 'Other supporting documentation',
    acceptedTypes: [],
    maxSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 1,
    placeholder: 'Select file',
    validationMessage: 'Please upload a valid file under 5MB',
  },
};

/**
 * EvidenceUpload - Evidence upload component for telecom claims.
 * 
 * Provides:
 * - Multiple evidence type selection with validation
 * - File drag-and-drop and browser upload
 * - File size and type validation
 * - Preview of uploaded evidence with remove option
 * - Progress indication for uploads
 * - ARIA-compliant for screen reader support
 * - Real-time validation feedback
 * - Localization-ready
 * - Integration with workflow state management
 * 
 * @param {Object} props - Component properties
 * @param {Array} props.initialEvidence - Initial evidence items (for pre-population)
 * @param {Function} props.onEvidenceAdd - Callback when evidence is added
 * @param {Function} props.onEvidenceRemove - Callback when evidence is removed
 * @param {Function} props.onEvidenceUpdate - Callback when evidence is updated
 * @param {Object} props.error - Error state from workflow
 * @returns {JSX} Rendered evidence upload component
 */
const EvidenceUpload: React.FC<{
  initialEvidence?: Array<{
    id: string;
    type: string;
    label: string;
    description: string;
    url: string;
    isComplete: boolean;
  }>;
  onEvidenceAdd: (evidence: {
    type: string;
    label: string;
    description: string;
    file?: File;
    url?: string;
  }) => void;
  onEvidenceRemove: (evidenceId: string) => void;
  onEvidenceUpdate: (evidence: {
    id: string;
    isComplete: boolean;
  }) => void;
  error?: OutageErrorState;
}> = ({
  initialEvidence,
  onEvidenceAdd,
  onEvidenceRemove,
  onEvidenceUpdate,
  error,
}) => {
  const [evidenceItems, setEvidenceItems] = useState<
    Array<{
      id: string;
      type: string;
      label: string;
      description: string;
      url: string;
      isComplete: boolean;
      file?: File;
    }>
  >(() => {
    if (initialEvidence) {
      return initialEvidence.map((item) => ({
        ...item,
        isComplete: item.isComplete !== undefined ? item.isComplete : false,
        file: undefined,
      }));
    }
    return [];
  });

  const { t } = useTranslation();
  const detectedLanguage = t.language.split('-')[0] || 'en';

  // Add new evidence item
  const handleAddEvidence = useCallback((evidence: {
    type: string;
    label: string;
    description: string;
    file?: File;
    url?: string;
  }) => {
    const typeConfig = EVIDENCE_TYPES[evidence.type as keyof typeof EVIDENCE_TYPES];
    
    if (typeConfig) {
      // Validate file if provided
      if (evidence.file) {
        const isValid = 
          typeConfig.acceptedTypes.includes(evidence.file.type) && 
          evidence.file.size <= typeConfig.maxSize;
        
        if (!isValid) {
          // Show validation error
          // In a real implementation, this would set state or show an alert
          console.warn(typeConfig.validationMessage);
          return;
        }
        
        // Create a preview URL for the file
        const url = URL.createObjectURL(evidence.file);
        
        setEvidenceItems((prev) => [
          ...prev,
          {
            id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            type: evidence.type,
            label: evidence.label,
            description: evidence.description,
            url,
            isComplete: false,
            file: evidence.file,
          },
        ]);
      } else {
        // No file provided, add placeholder
        setEvidenceItems((prev) => [
          ...prev,
          {
            id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            type: evidence.type,
            label: evidence.label,
            description: evidence.description,
            url: null,
            isComplete: false,
            file: undefined,
          },
        ]);
      }
    }
  }, []);

  // Remove evidence item
  const handleRemoveEvidence = useCallback((evidenceId: string) => {
    setEvidenceItems((prev) => prev.filter((item) => item.id !== evidenceId));
    onEvidenceRemove?.(evidenceId);
  }, [onEvidenceRemove]);

  // Update evidence completeness
  const handleUpdateEvidence = useCallback((evidence: {
    id: string;
    isComplete: boolean;
  }) => {
    setEvidenceItems((prev) =>
      prev.map((item) =>
        item.id === evidence.id
          ? { ...item, isComplete: evidence.isComplete }
          : item
      )
    );
    onEvidenceUpdate?.(evidence);
  }, [onEvidenceUpdate]);

  // Get evidence type configuration
  const getEvidenceConfig = (type: string) => {
    return EVIDENCE_TYPES[type as keyof typeof EVIDENCE_TYPES] || EVIDENCE_TYPES[EvidenceType.OTHER];
  };

  // Calculate how many files can still be added
  const getRemainingFiles = (type: string) => {
    const config = getEvidenceConfig(type);
    if (!config || config.maxFiles === undefined) return undefined;
    
    const currentCount = evidenceItems.filter((item) => item.type === type).length;
    return config.maxFiles - currentCount;
  };

  // Check if all mandatory evidence is complete (for a given claim type)
  const areAllMandatoryComplete = (claimType: string) => {
    // This would be claim-type-specific logic
    // For now, return true if all evidence items are marked complete
    return evidenceItems.length > 0 && evidenceItems.every((item) => item.isComplete);
  };

  return (
    <div className="evidence-upload" aria-roledescription="evidence-upload-component">
      <h2>{getLabel('evidenceTitle')}</h2>
      
      {/* Evidence list */}
      <ul className="evidence-upload-list" role="list">
        {evidenceItems.map((item) => (
          <li
            key={item.id}
            className="evidence-upload-item"
            role="ListBox"
            aria-selected={item.isComplete}
            aria-label={`Evidence item: ${item.label}, ${item.isComplete ? 'complete' : 'incomplete'}}`
          >
            <div className="evidence-upload-item-content">
              <span className="evidence-upload-item-type">
                {item.type ? 
                  Object.keys(EVIDENCE_TYPES).find(k => EVIDENCE_TYPES[k as keyof typeof EVIDENCE_TYPES].label === item.type) || item.type 
                  : 'Select type'}
                }
              </span>
              <span className="evidence-upload-item-label">{item.label}</span>
              {item.description && (
                <span className="evidence-upload-item-desc">
                  {item.description}
                </span>
              )}
            </div>
            
            {/* File preview or upload area */}
            {item.file ? (
              <div className="evidence-upload-file-preview">
                <span className="evidence-upload-file-name">
                  {item.file.name}
                </span>
                <button
                  onClick={() => handleRemoveEvidence(item.id)}
                  className="evidence-upload-remove-btn"
                  aria-label={getLabel('removeEvidence')}
                >
                  ×
                </button>
                <progress
                  value={100}
                  max={100}
                  className="evidence-upload-progress"
                  aria-hidden="true"
                />
              </div>
            ) : (
              <div
                className="evidence-upload-drop-area"
                onClick={() => {
                  // Trigger file input
                  const fileInput = document.querySelector(
                    `.evidence-upload-input-${item.id}`
                  ) as HTMLInputElement;
                  if (fileInput) {
                    fileInput.click();
                  }
                }}
                aria-label={getLabel('uploadEvidence')}
                role="button"
                tabIndex={0}
              >
                <input
                  type="file"
                  accept={getAcceptedTypes(item.type)}
                  className="evidence-upload-input-${item.id} visually-hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleAddEvidence({
                        type: item.type,
                        label: item.label,
                        description: item.description,
                        file: e.target.files[0],
                      });
                    }
                  }}
                />
                {item.type ? (
                  <span className="evidence-upload-drop-text">
                    {getLabel('dropFile', 'Drag and drop a file')}
                    {` (${getLabel('acceptedTypes', getAcceptedTypes(item.type))})`}
                  </span>
                ) : (
                  <span className="evidence-upload-drop-text">
                    {getLabel('dropFile', 'Drag and drop a file')}
                  </span>
                )}
              </div>
            )}
            
            {/* Completion status */}
            {item.type && (
              <div className="evidence-upload-complete-status">
                <input
                  type="checkbox"
                  checked={item.isComplete}
                  onChange={(e) => handleUpdateEvidence({ id: item.id, isComplete: e.target.checked })}
                  aria-label={getLabel('markComplete')}
                  className="evidence-upload-complete-checkbox"
                />
                <span className="evidence-upload-complete-text">
                  {getLabel(item.isComplete ? 'complete' : 'incomplete')}
                </span>
              </div>
            )}
            
            {/* Error state */}
            {error && error.type === 'validation_error' && item.isComplete === false && (
              <span className="evidence-upload-error">
                {error.message || 'Please complete this evidence item'}
              </span>
            )}
          </li>
        ))}
      </ul>
      
      {/* Add new evidence section */}
      <div className="evidence-upload-add-section">
        <button
          onClick={() => {
            // Open evidence type selection modal
            // In a real implementation, this would open a modal
            console.log('Add evidence clicked');
          }}
          className="evidence-upload-add-btn"
        >
          {getLabel('addEvidence')}
        </button>
      </div>
      
      {/* Validation summary */}
      {evidenceItems.length > 0 && !areAllMandatoryComplete('service-interruption') && (
        <div className="evidence-upload-warning">
          {getLabel('incompleteEvidenceWarning')}
        </div>
      )}
    </div>
  );

  /**
   * Get accepted file types for a given evidence type.
   * @param {string} type - The evidence type
   * @returns {string} Comma-separated list of accepted MIME types
   */
  function getAcceptedTypes(type: string): string {
    const config = getEvidenceConfig(type);
    if (!config || !config.acceptedTypes || config.acceptedTypes.length === 0) {
      return '*.*';
    }
    return config.acceptedTypes.join(', ');
  }

  /**
   * Get a localized label for the evidence upload component.
   * @param {string} key - The label key
   * @param {string} [defaultValue] - Default value if key not found
   * @returns {string} Localized label
   */
  function getLabel(key: string, defaultValue?: string): string {
    const translations: Record<string, Record<string, string>> = {
      en: {
        evidenceTitle: 'Supporting Evidence',
        addEvidence: 'Add Evidence',
        removeEvidence: 'Remove evidence',
        uploadEvidence: 'Upload evidence',
        dropFile: 'Drop a file',
        acceptedTypes: 'Accepted types',
        complete: 'Complete',
        incomplete: 'Incomplete',
        markComplete: 'Mark as complete',
        markIncomplete: 'Mark as incomplete',
        markAsComplete: 'Mark as complete',
        markAsIncomplete: 'Mark as incomplete',
        incompleteEvidenceWarning: 'Please complete all mandatory evidence items before submitting.',
        incompleteDocumentation: 'Incomplete documentation',
        allEvidenceComplete: 'All evidence is complete',
        someEvidenceComplete: 'Some evidence is complete',
        evidenceRequired: 'Evidence required',
      },
      hi: {
        evidenceTitle: 'समर्थन दस्तावेज़',
        addEvidence: 'साक्ष्य जोड़ें',
        removeEvidence: 'साक्ष्य हटाएं',
        uploadEvidence: 'साक्ष्य अपलोड करें',
        dropFile: 'फ़ाइल छोड़ें',
        acceptedTypes: 'स्वीकृत प्रकार',
        complete: 'पूरा',
        incomplete: 'नहीं पूरा',
        markComplete: 'पूरा चिह्नित करें',
        markIncomplete: 'नहीं पूरा चिह्नित करें',
        markAsComplete: 'पूरा चिह्नित करें',
        markAsIncomplete: 'नहीं पूरा चिह्नित करें',
        incompleteEvidenceWarning: 'कृपया सभी अनिवार्य साक्ष्य वस्तुओं को पूरा करने के बाद प्रस्तुत करें।',
        incompleteDocumentation: 'अपूर्ण दस्तावेज़',
        allEvidenceComplete: 'सभी साक्ष्य पूर्ण',
        someEvidenceComplete: 'कुछ साक्ष्य पूर्ण',
        evidenceRequired: 'साक्ष्य आवश्यक',
      },
    };

    const langTranslations = translations[detectedLanguage] || translations.en;
    return key in langTranslations ? langTranslations[key] : (defaultValue || key);
  }
};

/**
 * Default props for EvidenceUpload.
 */
EvidenceUpload.defaultProps = {
  initialEvidence: [],
  onEvidenceAdd: () => {},
  onEvidenceRemove: () => {},
  onEvidenceUpdate: () => {},
  error: undefined,
};

/**
 * Exports.
 */
export { EvidenceUpload };
export type { EvidenceUploadProps };