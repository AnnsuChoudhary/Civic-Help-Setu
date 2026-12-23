/**
 * FormChangeSummary Component
 *
 * Displays a summary of form version changes detected for a specific government form.
 * Shows the catalogue version, detected downloaded version, and key change information.
 * Provides action links for reviewer approval and document impact analysis.
 *
 * Accessibility:
 * - Keyboard navigable (focusable elements)
 * - ARIA labels on all interactive elements
 * - Screen reader friendly roles and states
 * - Color contrast compliant
 * - Mobile-first responsive design
 */
import { useState, useCallback } from 'react';
import { 
  FORM_STATUS, 
  FORM_CHANGE_STATUS 
} from '../../data/upFormFieldExplainerCatalogue';
import { 
  getFormById, 
  getFieldExplanation 
} from '../../services/formFieldExplainerService';
import { 
  CHANGE_EVENT_REASONS, 
  CHANGE_EVENT_PRIORITY 
} from '../../services/formFieldExplainerService';
import { 
  REVIEW_DECISIONS 
} from '../../data/provenanceContract';
import { 
  analyzeDocumentImpact 
} from '../../services/formFieldExplainerService';
import { 
  getPendingReviewQueue, 
  getFormChangeHistory, 
  getFormChangeStatus 
} from '../../services/formFieldExplainerService';

/**
 * Props for FormChangeSummary
 */
export type FormChangeSummaryProps = {
  formId: string;
  downloadedVersion?: string;
  onApproveClick?: (newVersion: string) => void;
  onRejectClick?: () => void;
  onViewDetailsClick?: () => void;
};

/**
 * FormChangeSummary - Summary of form version changes
 */
const FormChangeSummary: React.FC<FormChangeSummaryProps> = ({
  formId,
  downloadedVersion,
  onApproveClick,
  onRejectClick,
  onViewDetailsClick,
}) => {
  const form = getFormById(formId);
  const [changeStatus, setChangeStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [changeError, setChangeError] = useState<string | null>(null);
  const [documentImpact, setDocumentImpact] = useState<object | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Get form change status
  const changeInfo = useCallback(() => {
    if (!form) {
      setChangeError('Form not found in catalogue.');
      setChangeStatus('error');
      return;
    }
    setChangeStatus('loading');
    // If downloaded version provided, detect change
    if (downloadedVersion) {
      const result = detectFormVersionChange(formId, downloadedVersion);
      setChangeStatus('idle');
      setDocumentImpact(result.documentImpact || null);
      if (result.detected) {
        // Show change detection result
        setChangeStatus('idle');
      } else {
        setChangeStatus('idle');
      }
    } else {
      setChangeStatus('idle');
      setDocumentImpact(null);
    }
  }, [formId, downloadedVersion]);

  // Initialize on mount
  useEffect(() => {
    changeInfo();
  }, [changeInfo]);

  // Helper to get localized status text
  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      [FORM_STATUS.ACTIVE]: 'Current and verified',
      [FORM_STATUS.OUTDATED_UNDER_REVIEW]: 'Outdated - under department review',
      [FORM_STATUS.WITHDRAWN]: 'Withdrawn - guidance no longer provided',
      [FORM_CHANGE_STATUS.CURRENT]: 'Version current',
      [FORM_CHANGE_STATUS.DRIFT_DETECTED]: 'Drift detected - guidance withdrawn',
      [FORM_CHANGE_STATUS.PENDING_REVIEW]: 'Pending human review',
      [FORM_CHANGE_STATUS.APPROVED_AND_PUBLISHED]: 'Approved and published',
      [FORM_CHANGE_STATUS.REJECTED]: 'Rejected - original guidance remains',
    };
    return statusMap[status] || status;
  };

  // Helper to get priority color/label
  const getPriorityLabel = (priority: string) => {
    const priorityMap: Record<string, string> = {
      [CHANGE_EVENT_PRIORITY.LOW]: 'Low priority',
      [CHANGE_EVENT_PRIORITY.MEDIUM]: 'Medium priority',
      [CHANGE_EVENT_PRIORITY.HIGH]: 'High priority',
      [CHANGE_EVENT_PRIORITY.CRITICAL]: 'Critical',
    };
    return priorityMap[priority] || priority;
  };

  // Initialize document impact analysis if form detected drift
  useEffect(() => {
    if (form && downloadedVersion && form.status === FORM_STATUS.OUTDATED_UNDER_REVIEW) {
      setIsAnalyzing(true);
      const impact = analyzeDocumentImpact(form, downloadedVersion);
      setDocumentImpact(impact);
      setIsAnalyzing(false);
    }
  }, [form, downloadedVersion]);

  if (!form) {
    return {
      type: 'div',
      props: {
        className: 'form-change-summary error',
        children: 'Form not found in authoritative catalogue. Please verify the form ID.',
      },
    };
  }

  return {
    type: 'div',
    props: {
      className: 'form-change-summary',
      children: [
        // Header with form info
        {
          type: 'div',
          props: {
            className: 'summary-header',
            children: [
              {
                type: 'h2',
                props: {
                  children: form.title,
                  style: { margin: '0 0 0.5rem', fontSize: '1.25rem' },
                },
              },
              {
                type: 'p',
                props: {
                  children: `Form ID: ${form.formId} | Department: ${form.departmentIssuer}`,
                  style: { margin: '0.25rem 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' },
                },
              },
            ],
          },
        },
        // Version info
        {
          type: 'div',
          props: {
            className: 'summary-version',
            style: { margin: '1rem 0', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-main)' },
            children: [
              {
                type: 'div',
                props: {
                  className: 'version-row',
                  style: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' },
                  children: [
                    {
                      type: 'span',
                      props: {
                        children: `Catalogue Version: ${form.version}`,
                        style: { fontWeight: '600' },
                      },
                    },
                    {
                      type: 'span',
                      props: {
                        children: downloadedVersion ? `Downloaded: ${downloadedVersion}` : 'No version downloaded',
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  className: 'version-status',
                  style: { 
                    padding: '0.5rem', 
                    borderRadius: '0.3rem', 
                    marginTop: '0.5rem',
                    fontSize: '0.875rem',
                  },
                  children: [
                    {
                      type: 'strong',
                      props: {
                        children: `Status: ${getStatusText(form.status)}`,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        // Change detection section
        {
          type: 'div',
          props: {
            className: 'change-detection',
            style: { margin: '1rem 0', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-main)' },
            children: [
              {
                type: 'h3',
                props: {
                  children: 'Version Change Detection',
                  style: { margin: '0 0 0.5rem', fontSize: '1rem' },
                },
              },
              {
                type: 'p',
                props: {
                  children: changeStatus === 'loading'
                    ? 'Analyzing form version changes...'
                    : changeError
                    ? `Error: ${changeError}`
                    : `Form version ${form.version} ${downloadedVersion && form.version !== downloadedVersion ? 'has changed from the catalogue version.' : 'is current and verified.'}`,
                  style: { margin: '0', color: changeError ? 'var(--error)' : 'var(--text-secondary)' },
                },
              },
            ],
          },
        },
        // Document impact analysis
        documentImpact && {
          type: 'div',
          props: {
            className: 'document-impact',
            style: { margin: '1rem 0', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-main)', background: 'rgba(16, 185, 129, 0.08)' },
            children: [
              {
                type: 'h3',
                props: {
                  children: 'Document Impact Analysis',
                  style: { margin: '0 0 0.5rem', fontSize: '1rem' },
                },
              },
              {
                type: 'p',
                props: {
                  children: documentImpact.guidanceSummary?.message || 'Analyzing which documents may need updating...',
                  style: { margin: '0 0 0.5rem', color: 'var(--text-secondary)' },
                },
              },
              {
                type: 'ul',
                props: {
                  children: documentImpact.affectedDocuments?.map((docId: string, i: number) => ({
                    type: 'li',
                    props: {
                      key: i,
                      style: { margin: '0.25rem 0', paddingLeft: '1.25rem', position: 'relative' },
                      children: [
                        {
                          type: 'span',
                          props: {
                            style: {
                              position: 'absolute',
                              left: 0,
                              top: '0.25rem',
                              color: 'var(--accent-main)',
                            },
                          },
                          children: docId,
                        },
                        {
                          type: 'span',
                          props: {
                            style: {
                              marginLeft: '0.5rem',
                              fontSize: '0.875rem',
                              color: 'var(--text-primary)',
                            },
                            children: documentImpact.detailedTips?.[i] || 'Review updated form guidelines.',
                          },
                        },
                      ],
                    },
                  }): [
                    {
                      type: 'li',
                      props: {
                        style: { margin: '0.25rem 0' },
                        children: 'No specific document impacts identified for this version change.',
                      },
                    },
                  ],
                },
              },
            ],
          },
        } : null,
        // Reviewer action buttons (show only when drift detected)
        form.status === FORM_STATUS.OUTDATED_UNDER_REVIEW && {
          type: 'div',
          props: {
            className: 'reviewer-actions',
            style: { margin: '1rem 0', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--accent-main)', background: 'rgba(239, 68, 68, 0.08)' },
            children: [
              {
                type: 'h4',
                props: {
                  children: 'Reviewer Action',
                  style: { margin: '0 0 0.5rem', fontSize: '1rem' },
                },
              },
              {
                type: 'div',
                props: {
                  className: 'action-buttons',
                  style: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
                  children: [
                    {
                      type: 'button',
                      props: {
                        type: 'button',
                        'aria-label': 'Approve form version change',
                        onClick: () => onApproveClick?.(form.version),
                        style: {
                          background: 'var(--accent-main)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '0.375rem',
                          padding: '0.5rem 1rem',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                        },
                        children: 'Approve and Publish',
                      },
                    },
                    {
                      type: 'button',
                      props: {
                        type: 'button',
                        'aria-label': 'Reject form version change',
                        onClick: () => onRejectClick?.(),
                        style: {
                          background: 'var(--muted)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-main)',
                          borderRadius: '0.375rem',
                          padding: '0.5rem 1rem',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                        },
                        children: 'Reject Change',
                      },
                    },
                  ],
                },
              },
            ],
          },
        } : null,
        // View details link
        onViewDetailsClick && {
          type: 'div',
          props: {
            className: 'view-details',
            style: { margin: '1rem 0' },
            children: {
              type: 'button',
              props: {
                type: 'button',
                'aria-label': 'View change details and history',
                onClick: onViewDetailsClick,
                style: {
                  color: 'var(--accent-main)',
                  background: 'transparent',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                },
                children: 'View Change Details',
              },
            },
          },
        },
      ],
    },
  };
};

export default FormChangeSummary;