import React from 'react';
import { Info } from 'lucide-react';

/**
 * Adds a visible and screen-reader-friendly explanation to an unavailable
 * action. The caller remains responsible for the real disabled condition.
 *
 * Example:
 * <DisabledActionHint reason="Choose a district first">
 *   <button disabled>Continue</button>
 * </DisabledActionHint>
 */
export default function DisabledActionHint({
  children,
  reason,
  title = 'Why is this unavailable?',
  className = '',
  id,
}) {
  const message = typeof reason === 'string' ? reason.trim() : '';
  if (!message) return children;

  const hintId = id || 'disabled-action-hint';
  return (
    <div className={`disabled-action-hint ${className}`.trim()}>
      <div className="disabled-action-hint__control">
        {children}
      </div>
      <p
        id={hintId}
        className="disabled-action-hint__reason"
        role="note"
      >
        <Info size={14} aria-hidden="true" />
        <span>
          <strong className="disabled-action-hint__title">{title}</strong>
          {message}
        </span>
      </p>
    </div>
  );
}

/**
 * Return a concise explanation for common form prerequisites. Keep the
 * messages factual: callers should only use a key when its condition applies.
 */
export function getDisabledActionReason({
  missingFields = [],
  isLoading = false,
  hasSelection = true,
  isAuthenticated = true,
  isExpired = false,
} = {}) {
  if (isLoading) return 'Please wait while this information is being loaded.';
  if (isExpired) return 'This application window has ended. Check the official portal for the next available window.';
  if (!isAuthenticated) return 'Sign in to continue with this action.';
  if (!hasSelection) return 'Select an option before continuing.';
  const fields = missingFields
    .filter((field) => typeof field === 'string' && field.trim())
    .map((field) => field.trim());
  if (fields.length === 1) return `Complete the ${fields[0]} field to continue.`;
  if (fields.length > 1) return `Complete these fields to continue: ${fields.join(', ')}.`;
  return '';
}
