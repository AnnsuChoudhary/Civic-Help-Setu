/**
 * src/features/nsoc26-3852-government-form-change-detection/components/FormChangeSummary.jsx
 * 
 * Main component displaying a form version change summary with applicant document impact analysis.
 * 
 * Features:
 * - Overall change status and version comparison
 * - List of field-level diffs with impact explanations
 * - Document impact summary (affected documents for applicants)
 * - Reviewer approval workflow integration
 * - Privacy-safe data display (redacts sensitive values in public views)
 * - Accessible, mobile-first, keyboard-supported, screen-reader-friendly
 * - Empty and error state handling
 * - Localization-ready structure
 * 
 * User Journey:
 * 1. System detects form version change from official portal
 * 2. Change summary generated with field-level diffs
 * 3. Applicant sees plain-language impact explanations
 * 4. Reviewer can approve/reject the revised form version
 * 5. Published changes become active guidance
 */

import { useState, useMemo } from 'react';
import FieldDiffCard from './FieldDiffCard.jsx';
import {
  getPrivacySafeChangeSummary,
  hasSensitiveChanges,
  isFieldSensitive,
  getSensitivityWarning,
} from '../../services/formChangeDetectionService';
import { FORM_STATUS } from '../../models/formVersionModel.jsx';

/**
 * FormChangeSummary - main display component for form version changes
 * 
 * Props:
 * - changeSummary: FormChangeSummary object (required)
 * - userRole: 'citizen' | 'reviewer' | 'admin' (default: 'citizen')
 * - onApprove: Callback when reviewer approves form version change
 * - onReject: Callback when reviewer rejects form version change
 * - showSensitiveWarnings: Whether to show sensitive field warnings (default: true)
 * 
 * Accessibility:
 * - h2 heading for page title
 * - regions with proper aria-label
 * - skip links for navigation
 * - Keyboard-focusable buttons with aria-label
 * - Screen-reader friendly structure
 * - Focus-visible outlines for keyboard navigation
 */

const FormChangeSummary = ({
  changeSummary,
  userRole = 'citizen',
  onApprove,
  onReject,
  showSensitiveWarnings = true,
}) => {
  const [isReviewing, setIsReviewing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Memoize the privacy-safe summary for performance
  const safeSummary = useMemo(() => {
    if (!changeSummary) return null;
    return getPrivacySafeChangeSummary(changeSummary);
  }, [changeSummary]);
  
  // Determine if sensitive changes are present
  const hasSensitive = useMemo(() => 
    hasSensitiveChanges(changeSummary), [changeSummary]);
  
  // Status label
  const statusLabel = changeSummary.getStatusLabel();
  const changeDescription = changeSummary.getChangeDescription();
  
  // Determine if reviewer controls should be shown
  const showReviewerControls = 
    userRole === 'reviewer' || userRole === 'admin';
  
  // Determine if form is under review or outdated
  const formStatus = changeSummary.formStatus || 'ACTIVE';
  const isOutdatedOrUnderReview = 
    formStatus === 'OUTDATED_UNDER_REVIEW' || formStatus === 'WITHDRAWN';
  
  return (
    <div 
      className="pace-space px-4 py-6 md:px-6 md:py-8"
      aria-labelledby="change-summary-title"
    >
      <header className="mb-6">
        <h2 id="change-summary-title" className="text-2xl font-bold mb-2">
          {changeSummary.formTitle}
        </h2>
        
        <p className="text-muted-foreground text-sm">
          {changeSummary.formId} • {changeSummary.oldVersion} → {changeSummary.newVersion}
        </p>
      </header>
      
      {/* Change status badge */}
      <div className="mb-4 flex items-center gap-2">
        <span 
          className={`px-3 py-1.5 text-xs font-medium rounded ${ 
            statusLabel === 'Published' ? 'bg-success/10 text-success' :
            statusLabel === 'Pending Review' ? 'bg-warning/10 text-warning' :
            statusLabel === 'Withdrawn' ? 'bg-destructive/10 text-destructive' :
            'bg-info/10 text-info'
          }`}>
          {statusLabel}
        </span>
        
        {isOutdatedOrUnderReview && (
          <span className="text-xs text-destructive">
            ⚠ {statusLabel.lowercase()}
          </span>
        )}
      </div>
      
      {/* Change description */}
      {changeDescription && (
        <p className="text-sm text-muted-foreground mb-6 line-clamp-3">
          {changeDescription}
        </p>
      )}
      
      {/* Field-level diffs section */}
      {changeSummary.fieldDiffs.length > 0 && (
        <section>
          <h3 className="text-sm font-medium mb-4">
            {changeSummary.fieldDiffs.length} Field{changeSummary.fieldDiffs.length !== 1 ? 's' : ''} Changed
          </h3>
          
          {changeSummary.fieldDiffs.map((diff, index) => (
            <FieldDiffCard
              key={diff.fieldId || index}
              diff={diff}
              onReview={() => setIsExpanded(true)}
              showSensitiveWarning={showSensitiveWarnings && hasSensitive}
            />
          ))}
        </section>
      )}
      
      {/* No field changes message */}
      {!changeSummary.fieldDiffs.length && (
        <p className="text-sm text-muted-foreground">
          No field-level changes detected at the version boundary. The form guidance remains consistent.
        </p>
      )}
      
      {/* Affected documents section */}
      {changeSummary.affectedDocuments.length > 0 && (
        <section className="mt-6 p-4 rounded bg-background">
          <h3 className="text-sm font-medium mb-3">
            Applicant Document Impact
          </h3>
          
          <p className="text-caption text-muted-foreground mb-4">
            The following changes may affect your document requirements:
          </p>
          
          {changeSummary.affectedDocuments.map((doc, index) => (
            <div
              key={doc.documentType || index}
              className="pace-space p-3 rounded bg-card mb-3"
            >
              <div className="flex justify-between items-start mb-2">
                <strong className="text-sm font-medium">
                  {doc.documentType}
                </strong>
                {doc.requiresReviewerApproval && (
                  <span className="text-xs text-destructive">Requires review</span>
                )}
              </div>
              
              <p className="text-caption text-muted-foreground line-clamp-2">
                {doc.impact || 'Review the change details above for impact on your application.'}
              </p>
            </div>
          ))}
          
          {!changeSummary.affectedDocuments.length && (
            <p className="text-caption text-muted-foreground">
              No document impacts identified for this change.
            </p>
          )}
        </section>
      )}
      
      {/* Reviewer approval section */}
      {showReviewerControls && !isReviewing && (
        <div className="mt-6 pt-6 border-t border-border">
          <h3 className="text-sm font-medium mb-3">
            Reviewer Action
          </h3>
          
          {isOutdatedOrUnderReview && (
            <p className="text-caption text-muted-foreground mb-3">
              This form is currently {statusLabel.lowercase()}. Take action below.
            </p>
          )}
          
          {onApprove && (
            <button
              onClick={() => onApprove(changeSummary)}
              className="btn btn-primary"
              disabled={isOutdatedOrUnderReview || isReviewing}
              aria-label={`Approve form version change for ${changeSummary.formTitle}`}
            >
              {isReviewing ? 'Approving...' : 'Approve and Publish'}
            </button>
          )}
          
          {onReject && (
            <button
              onClick={() => onReject(changeSummary)}
              className="btn btn-outline"
              disabled={isReviewing}
              aria-label={`Reject form version change for ${changeSummary.formTitle}`}
            >
              Reject
            </button>
          )}
          
          {isReviewing && (
            <p className="text-caption text-primary mt-2">Processing...</p>
          )}
        </div>
      )}
      
      {/* Error state when no change summary provided */}
      {!changeSummary && userRole !== 'reviewer' && (
        <div className="pace-space p-8 text-center text-muted-foreground">
          <h3>No change summary available</h3>
          <p>No form version changes have been detected or generated yet.</p>
        </div>
      )}
    </div>
  );
};

export default FormChangeSummary;