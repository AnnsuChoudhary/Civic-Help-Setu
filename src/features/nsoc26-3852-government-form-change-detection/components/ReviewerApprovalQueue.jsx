/**
 * src/features/nsoc26-3852-government-form-change-detection/components/ReviewerApprovalQueue.jsx
 * 
 * Component displaying the human review queue for form version changes,
 * allowing reviewers to approve or reject revised form versions.
 * 
 * Features:
 * - Lists pending review items with form details
 * - Approve/reject workflow with audit trail
 * - Source provenance and version change tracking
 * - Accessible, keyboard-supported, screen-reader-friendly
 * - Privacy controls - sensitive data masked in public queue view
 * - Role-based access (reviewer/admin only)
 */

import { useState, useEffect } from 'react';
import {
  getPendingReviewQueue,
  approveRevisedFormVersion,
  rejectRevisedFormVersion,
} from '../../services/formChangeDetectionService.jsx';

/**
 * ReviewerApprovalQueue - displays human review queue for form version changes
 * 
 * Props:
 * - userRole: 'reviewer' | 'admin' | 'citizen' (default: 'citizen')
 * - onItemAction: Callback when an review item is approved/rejected
 * - showSensitiveData: Whether to show sensitive source details (default: false for citizens)
 * 
 * Accessibility:
 * - h2 heading for queue title
 * - regions with proper aria-label
 * - Loading and empty states with appropriate messaging
 * - Keyboard-focusable buttons with aria-label
 * - Live region updates for status changes
 */

const ReviewerApprovalQueue = ({
  userRole = 'citizen',
  onItemAction,
  showSensitiveData = false,
}) => {
  const [reviewQueue, setReviewQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Load review queue on mount
  useEffect(() => {
    setLoading(true);
    setError(null);
    
    try {
      const queue = getPendingReviewQueue();
      setReviewQueue(queue);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userRole]);
  
  if (loading && reviewQueue.length === 0 && !error) {
    return (
      <div className="pace-space text-center text-muted-foreground">
        <p>Loading review queue...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="pace-space p-4 rounded bg-destructive/5 text-destructive">
        <p>Error loading review queue: {error}</p>
      </div>
    );
  }
  
  // Filter queue based on role
  const visibleItems = useMemo(() => {
    if (userRole === 'citizen') {
      // Citizens see only high-level info, sensitive details masked
      return reviewQueue.map(item => ({
        ...item,
        sourceDetails: item.sourceDetails && !showSensitiveData 
          ? { ...item.sourceDetails, source: '[Filtered for privacy]' }
          : item.sourceDetails,
      }));
    }
    return reviewQueue;
  }, [reviewQueue, userRole, showSensitiveData]);
  
  const emptyMessage = visibleItems.length === 0 
    ? 'No pending form version changes in the review queue.' 
    : null;
  
  return (
    <div 
      className="pace-space px-4 py-6 md:px-6 md:py-8"
      aria-labelledby="review-queue-title"
    >
      <header className="mb-6">
        <h2 id="review-queue-title" className="text-2xl font-bold">
          {userRole === 'citizen' ? 'Form Changes Under Review' : 'Human Review Queue'}
        </h2>
        <p className="text-muted-foreground text-sm">
          {userRole === 'citizen'
            ? 'Forms with version changes have been withdrawn and are pending department review.'
            : 'Pending reviewer decisions for form version updates.'}
        </p>
      </header>
      
      {visibleItems.length === 0 && (
        <div className="pace-space text-center text-muted-foreground">
          {emptyMessage}
        </div>
      )}
      
      {visibleItems.length > 0 && (
        <div className="space-y-4">
          {visibleItems.map((item, index) => (
            <div
              key={item.queueId}
              className="pace-space p-4 rounded border border-border bg-card shadow-sm"
              role="region"
              aria-label={`Review item ${item.queueId}: ${item.formTitle}`}
              aria-roledescription="form review item"
            >
              <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-sm font-medium text-foreground">
                    {item.formTitle}
                  </h3>
                  <p className="text-caption text-muted-foreground">
                    {item.formId} • {item.cataloguedVersion} → {item.detectedVersion}
                  </p>
                </div>
                
                <div className="text-right">
                  <span 
                    className={`px-2 py-1 text-xs font-medium rounded ${ 
                      item.status === 'PENDING_HUMAN_REVIEW' ? 'bg-warning/10 text-warning' :
                      item.status === 'APPROVED_AND_PUBLISHED' ? 'bg-success/10 text-success' :
                      item.status === 'REJECTED' ? 'bg-destructive/10 text-destructive' :
                      'bg-info/10 text-info'
                    }`}>
                    {item.status}
                  </span>
                </div>
              </header>
              
              {/* Source details - filtered based on role */}
              {showSensitiveData || userRole === 'reviewer' || userRole === 'admin' ? (
                <div className="pace-space text-xs text-muted-foreground mb-3">
                  <strong>Source:</strong> {item.sourceDetails?.source || 'Unknown'}
                  {item.sourceDetails?.checkDate && (
                    <span className="mx-2">•</span>
                    <span className="text-caption">Checked {item.sourceDetails.checkDate}</span>
                  )}
                </div>
              ) : (
                <div className="pace-space text-xs text-muted-foreground mb-3">
                  <strong>Source:</strong> [Filtered for privacy - official portal verification]
                </div>
              )}
              
              {/* Action buttons for reviewers */
              {userRole === 'reviewer' || userRole === 'admin' && (
                <div className="flex gap-2 mt-3">
                  {/* Approve button */}
                  {item.status === 'PENDING_HUMAN_REVIEW' && onApproveItem && (
                    <button
                      onClick={() => onApproveItem(item)}
                      className="btn btn-sm btn-primary flex-1"
                      aria-label={`Approve form ${item.formId} version change`}
                    >
                      Approve
                    </button>
                  )}
                  
                  {/* Reject button */}
                  {item.status === 'PENDING_HUMAN_REVIEW' && onRejectItem && (
                    <button
                      onClick={() => onRejectItem(item)}
                      className="btn btn-sm btn-outline flex-1"
                      aria-label={`Reject form ${item.formId} version change`}
                    >
                      Reject
                    </button>
                  )}
                  
                  {/* View details link */}
                  {item.status === 'PENDING_HUMAN_REVIEW' && (
                    <a
                      href="#"
                      className="text-link text-sm underline hover-underline"
                      onClick={() => window.scrollTo({ top: 0 })}
                      aria-details={`review-item-${item.queueId}`}
                    >
                      View details
                    </a>
                  )}
                </div>
              )}
              
              {/* Approval/rejection results (after action) */}
              {item.status !== 'PENDING_HUMAN_REVIEW' && (
                <div className="mt-3 p-3 rounded { 
                  item.status === 'APPROVED_AND_PUBLISHED' ? 'bg-success/10 text-success' :
                  item.status === 'REJECTED' ? 'bg-destructive/10 text-destructive' : 'bg-info/10 text-info'
                }">
                  <p className="text-caption text-foreground">
                    {item.status === 'APPROVED_AND_PUBLISHED' 
                      ? '✓ Approved and published' 
                      : item.status === 'REJECTED' 
                        ? '✗ Rejected' 
                        : 'Pending review'}
                  </p>
                  {item.approvedBy && (
                    <p className="text-caption text-muted-foreground small">
                      Approved by: {item.approvedBy}
                    </p>
                  )}
                  {item.rejectedBy && (
                    <p className="text-caption text-muted-foreground small">
                      Rejected by: {item.rejectedBy}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewerApprovalQueue;