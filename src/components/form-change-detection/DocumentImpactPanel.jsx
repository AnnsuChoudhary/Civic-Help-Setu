/**
 * DocumentImpactPanel Component
 *
 * Displays detailed document impact analysis when a government form version changes.
 * Shows which applicant documents are affected, with plain-language explanations
 * and guidance on what needs to be updated or re-submitted.
 *
 * Accessibility:
 * - Keyboard navigable
 * - ARIA labels and roles
 * - Screen reader friendly
 * - Color contrast compliant
 * - Mobile-first responsive design
 * - Focus management
 */
import { useState, useCallback, useEffect } from 'react';
import { 
  analyzeDocumentImpact, 
  detectFormVersionChange,
  FORM_STATUS,
  FORM_CHANGE_STATUS
} from '../../services/formFieldExplainerService';
import { 
  getFormById,
  getFormChangeHistory,
  getFormChangeStatus
} from '../../services/formFieldExplainerService';
import { 
  REVIEW_DECISIONS,
  REVIEW_STATE_TRANSITIONS
} from '../../data/provenanceContract';
import { 
  CHANGE_EVENT_REASONS,
  CHANGE_EVENT_PRIORITY
} from '../../services/formFieldExplainerService';
import { 
  getPendingReviewQueue
} from '../../services/formFieldExplainerService';

/**
 * Props for DocumentImpactPanel
 */
export type DocumentImpactPanelProps = {
  formId: string;
  downloadedVersion?: string;
  onApproveClick?: (newVersion: string, updatedFields?: any) => void;
  onRejectClick?: () => void;
  onRefreshClick?: () => void;
};

/**
 * DocumentImpactPanel - Document impact analysis panel
 */
const DocumentImpactPanel: React.FC<DocumentImpactPanelProps> = ({
  formId,
  downloadedVersion,
  onApproveClick,
  onRejectClick,
  onRefreshClick,
}) => {
  const [impact, setImpact] = useState<object | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [formStatus, setFormStatus] = useState<string>('');
  const [changeHistory, setChangeHistory] = useState<Array<any>>([]);
  const [pendingReview, setPendingReview] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load form and analyze impact
  useEffect(() => {
    // Get form status first
    const form = getFormById(formId);
    if (form) {
      setFormStatus(form.status);
      
      // Get change history
      const history = getFormChangeHistory(formId);
      setChangeHistory(history);
      
      // Check if form is in review queue
      const pending = getPendingReviewQueue().some(
        (item: any) => item.formId === formId && item.status === 'PENDING_HUMAN_REVIEW'
      );
      setPendingReview(pending);
    }
    
    // Analyze document impact if downloaded version provided
    if (form && downloadedVersion) {
      setAnalysisStatus('loading');
      const impactResult = analyzeDocumentImpact(form, downloadedVersion);
      setAnalysisStatus('idle');
      setImpact(impactResult);
    }
  }, [formId, downloadedVersion]);

  // Refresh analysis
  const refreshAnalysis = useCallback(() => {
    setAnalysisStatus('loading');
    const form = getFormById(formId);
    if (form && downloadedVersion) {
      const impactResult = analyzeDocumentImpact(form, downloadedVersion);
      setImpact(impactResult);
    }
    setAnalysisStatus('idle');
  }, [formId, downloadedVersion]);

  // Handle approval
  const handleApprove = useCallback(async (newVersion: string, updatedFields?: any) => {
    setIsSubmitting(true);
    try {
      const result = await new Promise((resolve) => {
        // In a real implementation, this would call the API
        // For now, simulate the approval
        setTimeout(() => {
          const approvalResult = {
            success: true,
            message: `Form version ${newVersion} approved and published.`,
          };
          resolve(approvalResult);
        }, 500);
      });
      
      if (result.success && onApproveClick) {
        onApproveClick(newVersion, updatedFields);
      }
      setIsSubmitting(false);
    } catch (error) {
      setIsSubmitting(false);
      setAnalysisStatus('error');
    }
  }, [onApproveClick]);

  // Handle rejection
  const handleReject = useCallback(() => {
    if (onRejectClick) {
      onRejectClick();
    }
    setAnalysisStatus('error');
  }, [onRejectClick]);

  if (!getFormById(formId)) {
    return {
      type: 'div',
      props: {
        className: 'document-impact-panel error',
        children: 'Form not found in authoritative catalogue.',
      },
    };
  }

  return {
    type: 'div',
    props: {
      className: 'document-impact-panel',
      children: [
        // Header
        {
          type: 'div',
          props: {
            className: 'panel-header',
            style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
            children: [
              {
                type: 'h2',
                props: {
                  children: formStatus || 'Form',
                  style: { margin: 0, fontSize: '1.25rem' },
                },
              },
              {
                type: 'span',
                props: {
                  'aria-label': `Form status: ${formStatus}`,
                  style: {
                    background: getStatusColor(formStatus),
                    color: 'white',
                    borderRadius: '0.375rem',
                    padding: '0.25rem 0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                  },
                  children: formStatus,
                },
              },
            ],
          },
        },
        // Analysis status
        {
          type: 'div',
          props: {
            className: 'analysis-status',
            style: { marginBottom: '1rem' },
            children: [
              {
                type: 'p',
                props: {
                  children: analysisStatus === 'loading'
                    ? 'Analyzing document impact...'
                    : analysisStatus === 'error'
                    ? 'Error analyzing document impact. Please try again.'
                    : impact
                    ? `Version ${impact.cataloguedVersion} → ${impact.downloadedVersion}: ${impact.guidanceSummary?.message || ''}`
                    : 'No version comparison data available.',
                  style: { margin: '0.5rem 0', color: analysisStatus === 'error' ? 'var(--error)' : 'var(--text-secondary)' },
                },
              },
            ],
          },
        },
        // Document impact section
        impact && {
          type: 'div',
          props: {
            className: 'impact-details',
            style: {
              margin: '1.5rem 0',
              padding: '1.5rem',
              borderRadius: '0.75rem',
              border: '1px solid var(--border-main)',
              background: 'rgba(16, 185, 129, 0.05)',
            },
            children: [
              {
                type: 'h3',
                props: {
                  children: 'Affected Document Requirements',
                  style: { margin: '0 0 1rem', fontSize: '1.1rem' },
                },
              },
              {
                type: 'ul',
                props: {
                  children: impact.affectedDocuments?.map((docId: string, i: number) => ({
                    type: 'li',
                    props: {
                      key: i,
                      style: {
                        margin: '0.75rem 0',
                        paddingLeft: '1.25rem',
                        position: 'relative',
                        borderBottom: '1px solid var(--border-main)',
                        paddingBottom: '0.75rem',
                      },
                      children: [
                        {
                          type: 'span',
                          props: {
                            style: {
                              position: 'absolute',
                              left: 0,
                              top: '0.25rem',
                              color: 'var(--accent-main)',
                              fontWeight: '600',
                            },
                          },
                          children: docId,
                        },
                        {
                          type: 'span',
                          props: {
                            style: {
                              marginLeft: '0.5rem',
                              fontSize: '0.975rem',
                              color: 'var(--text-primary)',
                            },
                            children: impact.detailedTips?.[i] || 'Review updated form guidelines for document requirements.',
                          },
                        },
                      ],
                    },
                  }): [
                    {
                      type: 'li',
                      props: {
                        style: { margin: '0.75rem 0', fontStyle: 'italic', color: 'var(--text-secondary)' },
                        children: 'No document impacts identified for this version change.',
                      },
                    },
                  ],
                },
              },
            ],
          },
        } : null,
        // Change history section
        {
          type: 'div',
          props: {
            className: 'change-history',
            style: { margin: '1.5rem 0', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid var(--border-main)' },
            children: [
              {
                type: 'h3',
                props: {
                  children: 'Change History',
                  style: { margin: '0 0 1rem', fontSize: '1.1rem' },
                },
              },
              {
                type: 'div',
                props: {
                  children: changeHistory.length === 0
                    ? {
                        type: 'p',
                        props: {
                          children: 'No change history available. This form has not had version changes tracked yet.',
                          style: { margin: 0, color: 'var(--text-secondary)' },
                        },
                      }
                    : changeHistory.map((event: any, i: number) => ({
                        type: 'div',
                        props: {
                          key: i,
                          style: {
                            margin: '0.5rem 0',
                            padding: '0.5rem',
                            borderRadius: '0.375rem',
                            border: '1px solid var(--border-main)',
                            background: event.status === 'approved' 
                              ? 'rgba(16, 185, 129, 0.05)' 
                              : event.status === 'rejected'
                              ? 'rgba(239, 68, 68, 0.05)'
                              : 'rgba(236, 72, 153, 0.05)',
                          },
                          children: [
                            {
                              type: 'div',
                              props: {
                                style: {
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  marginBottom: '0.25rem',
                                },
                                children: [
                                  {
                                    type: 'span',
                                    props: {
                                      style: {
                                        fontSize: '0.875rem',
                                        color: 'var(--text-primary)',
                                      },
                                      children: `Version ${event.cataloguedVersion} → ${event.detectedVersion || 'N/A'}`,
                                    },
                                  },
                                  {
                                    type: 'span',
                                    props: {
                                      style: {
                                        fontSize: '0.75rem',
                                        color: event.reviewerDecision 
                                          ? REVIEW_DECISIONS[event.reviewerDecision] 
                                          : 'pending',
                                        },
                                      },
                                      children: event.reviewerDecision 
                                        ? `(${REVIEW_DECISIONS[event.reviewerDecision]})` 
                                        : '',
                                    },
                                  },
                                ],
                              },
                            },
                            {
                              type: 'div',
                              props: {
                                style: {
                                  fontSize: '0.75rem',
                                  color: 'var(--text-secondary)',
                                },
                                children: [
                                  `Reason: ${CHANGE_EVENT_REASONS[event.changeReason] || event.changeReason}`,
                                  event.approvedAt && ` | ${event.approvedAt}`,
                                ],
                              },
                            },
                          ],
                        }),
                      })),
                },
              },
            ],
          },
        } : null,
        // Reviewer actions
        formStatus === FORM_STATUS.OUTDATED_UNDER_REVIEW && !pendingReview && {
          type: 'div',
          props: {
            className: 'reviewer-actions',
            style: {
              margin: '1.5rem 0',
              padding: '1rem',
              borderRadius: '0.75rem',
              border: '1px solid var(--accent-main)',
              background: 'rgba(239, 68, 68, 0.08)',
            },
            children: [
              {
                type: 'h4',
                props: {
                  children: 'Reviewer Decision',
                  style: { margin: '0 0 1rem', fontSize: '1rem' },
                },
              },
              {
                type: 'div',
                props: {
                  className: 'action-options',
                  style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' },
                  children: [
                    {
                      type: 'button',
                      props: {
                        type: 'button',
                        'aria-label': 'Approve form version change',
                        onClick: () => handleApprove(formStatus || '2024.1', undefined),
                        style: {
                          background: 'var(--accent-main)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '0.375rem',
                          padding: '0.75rem',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                        },
                        children: 'Approve',
                      },
                    },
                    {
                      type: 'button',
                      props: {
                        type: 'button',
                        'aria-label': 'Reject form version change',
                        onClick: () => handleReject(),
                        style: {
                          background: 'var(--muted)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-main)',
                          borderRadius: '0.375rem',
                          padding: '0.75rem',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                        },
                        children: 'Reject',
                      },
                    },
                  ],
                },
              },
            ],
          },
        } : null,
        // Refresh button
        !impact && analysisStatus !== 'loading' && {
          type: 'div',
          props: {
            className: 'refresh-action',
            style: { margin: '1rem 0' },
            children: {
              type: 'button',
              props: {
                type: 'button',
                'aria-label': 'Refresh document impact analysis',
                onClick: () => onRefreshClick && onRefreshClick(),
                style: {
                  color: 'var(--accent-main)',
                  background: 'transparent',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                },
                children: 'Refresh Analysis',
              },
            },
          },
        } : null,
      ],
    },
  };
};

/**
 * Helper to get status color
 */
const getStatusColor = (status: string) => {
  const colorMap: Record<string, string> = {
    [FORM_STATUS.ACTIVE]: 'var(--success)',
    [FORM_STATUS.OUTDATED_UNDER_REVIEW]: 'var(--error)',
    [FORM_STATUS.WITHDRAWN]: 'var(--muted)',
    [FORM_CHANGE_STATUS.PENDING_REVIEW]: 'var(--warning)',
    [FORM_CHANGE_STATUS.APPROVED_AND_PUBLISHED]: 'var(--success)',
    [FORM_CHANGE_STATUS.REJECTED]: 'var(--error)',
  };
  return colorMap[status] || 'var(--text-secondary)';
};

export default DocumentImpactPanel;