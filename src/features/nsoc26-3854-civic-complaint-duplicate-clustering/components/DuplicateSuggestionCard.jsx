/**
 * DuplicateSuggestionCard.jsx
 * 
 * Represents a single duplicate/related case suggestion card.
 * Accessible, mobile-first, with screen-reader semantics.
 */

import { useId } from 'react';
import { LINK_DECISIONS } from '../models/complaintModel.js';

/**
 * Confidence label mapping
 */
const CONFIDENCE_LABELS = Object.freeze({
  [0.8]: 'Very High',
  [0.6]: 'High',
  [0.45]: 'Moderate',
  [0]: 'Low',
});

/**
 * Classification styling/label
 */
const CLASSIFICATION_LABELS = Object.freeze({
  LIKELY_DUPLICATE: 'Likely Duplicate',
  RELATED_CASE: 'Related Case',
});

/**
 * Render a duplicate suggestion card
 */
function DuplicateSuggestionCard({ suggestion, onConfirm, onReject, onView }) {
  const id = useId();
  const confRank = Math.round(suggestion.confidence * 2) / 2; // round to .5 increments
  const classificationLabel = CLASSIFICATION_LABELS[suggestion.classification] || suggestion.classification;
  const confidenceLabel = CONFIDENCE_LABELS[confRank] || 'Low';

  return (
    <div
      role="region"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-details`}
      className "border rounded p-4 mb-3"
    >
      <h3 id={`${id}-title`} className="text-sm font-medium mb-2">
        {suggestion.candidateTitle} ({suggestion.candidateCaseId})
      </h3>
      
      <div className="text-xs text-muted-foreground mb-3">
        <p>{suggestion.confidenceReasons?.length > 0 ? suggestion.confidenceReasons.join('. ') : 'No specific reasons detected'}</p>
        <p className="text-caption">
          {classificationLabel} • {confidenceLabel} confidence
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-caption">
          <strong>Category:</strong> {suggestion.category || 'Not specified'}
        </p>
        <p className="text-caption">
          <strong>Jurisdiction:</strong> {suggestion.jurisdiction || 'Not specified'}
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onConfirm(suggestion.candidateCaseId)}
          className="btn btn-sm btn-accent"
          aria-label="Link as duplicate"
        >
          Link as Duplicate
        </button>
        <button
          onClick={() => onReject(suggestion.candidateCaseId)}
          className="btn btn-sm outline"
          aria-label="Mark as distinct from this complaint"
        >
          Mark as Distinct
        </button>
      </div>

      <button
        onClick={() => onView(suggestion.candidateCaseId)}
        className="text-link text-xs mt-2 block"
        aria-label="View full complaint details"
      >
        View full details
      </button>
    </div>
  );
}

/**
 * Empty state when no suggestions are available
 */
function NoSuggestionsState({ hasSearched, language }) {
  return (
    <div className="text-center py-8">
      {hasSearched ? (
        <p className="text-muted-foreground">
          {language === 'hi' ? 'नहीं मिला' : 'No duplicates found'}
        </p>
      ) : (
        <p className="text-muted-foreground">
          Search for duplicates will appear here after submitting a complaint
        </p>
      )}
    </div>
  );
}

/**
 * Error state when duplicate detection fails
 */
function DuplicateDetectionError({ error, onRetry, hasSearched }) {
  return (
    <div className="text-center py-8">
      {hasSearched && (
        <p className="text-error mb-2">Unable to detect duplicates at this time</p>
      )}
      <p className="text-sm text-muted-foreground">
        {error || 'Please try again later'}
      </p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="btn btn-sm secondary"
          aria-label="Retry duplicate detection"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export { DuplicateSuggestionCard, NoSuggestionsState, DuplicateDetectionError };
