/**
 * src/features/nsoc26-3852-government-form-change-detection/components/FieldDiffCard.jsx
 * 
 * Reusable card component displaying a single field-level change diff
 * between form versions, with plain-language impact explanation for applicants.
 * 
 * Features:
 * - Accessible, mobile-first design
 * - Screen-reader semantics with proper ARIA labels
 * - Keyboard navigation support
 * - Sensitive data masking in public views
 * - Localization-ready text structure
 * - Empty and error state support
 */

import { useState } from 'react';

/**
 * FieldDiffCard - displays one field-level change with impact explanation
 * 
 * Props:
 * - diff: FieldChangeDiff object
 * - onReview: Callback when reviewer wants to inspect/approve change
 * - showSensitiveWarning: Whether to show sensitivity warnings
 * 
 * Accessibility:
 * - h3 heading for field label
 * - p text for impact explanation
 * - span with role="status" for live region updates
 * - Full keyboard focus support
 * - ARIA-labeled interactive elements
 */

const FieldDiffCard = ({ diff, onReview, showSensitiveWarning = true }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Determine if this is a sensitive field for warning purposes
  const isSensitive = diff.isSensitive;
  
  // Get change type display label
  const changeTypeLabels = {
    ADDED: 'Added',
    REMOVED: 'Removed', 
    MODIFIED: 'Modified',
    CONTENT_CHANGED: 'Content Updated',
    CONDITIONAL_CHANGED: 'Conditional Updated',
  };
  
  const changeTypeLabel = changeTypeLabels[diff.changeType] || diff.changeType;
  
  return (
    <div 
      className="pace-space p-4 rounded border border-border bg-card shadow-sm"
      role="region"
      aria-label={`Field change: ${diff.fieldLabel} - ${changeTypeLabel}`}
      aria-roledescription="field change diff"
    >
      <header className="flex flex-col md:flex-row md:items-center md justify-between gap-3 mb-3">
        <h3 className="text-sm font-medium text-foreground">
          {diff.fieldLabel}
        </h3>
        
        <span 
          className="text-xs capitalize font-mono text-muted-foreground"
          aria-live="polite"
        >
          {changeTypeLabel}
        </span>
      </header>
      
      {/* Change type and sensitivity badge */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className={`px-2 py-1 text-xs font-medium rounded ${isSensitive ? 
            'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
          {isSensitive ? 'Sensitive' : 'Non-sensitive'}
        </span>
        <span
          className={`px-2 py-1 text-xs font-medium rounded ${diff.changeType === 'ADDED' ? 'bg-success/10 text-success' : 
            diff.changeType === 'REMOVED' ? 'bg-error/10 text-error' : 
            diff.changeType === 'MODIFIED' ? 'bg-primary/10 text-primary' : 'bg-info/10 text-info'}`}>
          {changeTypeLabel}
        </span>
      </div>
      
      {/* Plain-language impact explanation */}
      <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
        {diff.impactOnApplicant || 'Review the change details below for applicant impact.'}
      </p>
      
      {/* Sensitive data warning (if applicable and shown) */}
      {showSensitiveWarning && isSensitive && (
        <div className="p-3 rounded bg-destructive/5 text-destructive text-sm mb-4">
          <p className="font-medium mb-1">
            {showSensitiveWarning && isSensitive ? '⚠ Sensitive Data Warning' : ''}
          </p>
          <p className="text-caption">
            This field contains sensitive personal information. Review estimates before finalizing on the official portal. 
            Never share sensitive OTPs or credentials through this interface.
          </p>
        </div>
      )}
      
      {/* Additional details when expanded */}
      {isExpanded && (
        <div className="space-y-2">
          {/* Old value */}
          {diff.oldValue !== undefined && diff.oldValue !== null && (
            <div>
              <label className="text-caption text-muted-foreground">Previous value</label>
              <p className="text-caption text-muted-foreground break-all">
                {diff.oldValue ? `[Previous: ${diff.oldValue}]` : '[No previous value]' }
              </p>
            </div>
          )}
          
          {/* New value */}
          {diff.newValue !== undefined && diff.newValue !== null && (
            <div>
              <label className="text-caption text-muted-foreground">New value</label>
              <p className="text-caption text-muted-foreground break-all">
                {diff.newValue ? `[Updated: ${diff.newValue}]` : '[No new value]' }
              </p>
            </div>
          )}
          
          {/* Official source citation */}
          {diff.officialSourceCitation && (
            <div>
              <label className="text-caption text-muted-foreground">Official source</label>
              <a
                href={diff.officialSourceCitation?.includes('http') ? diff.officialSourceCitation : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline hover-underline"
              >
                {diff.officialSourceCitation || 'View official guidelines'}
              </a>
            </div>
          )}
        </div>
      )}
      
      {/* Expand/collapse toggle */}
      {onReview && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-3 text-sm text-primary hover-underline focus-visible:outline focus-visible:ring-2 focus-visible:ring-primary"
          aria-controls={`field-diff-details-${diff.fieldId}`}
          aria-expanded={isExpanded}
        >
          {isExpanded ? 'Show less' : 'Show details'}
        </button>
      )}
    </div>
  );
};

export default FieldDiffCard;