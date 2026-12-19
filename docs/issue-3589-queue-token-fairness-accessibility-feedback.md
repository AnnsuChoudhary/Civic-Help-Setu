# Government Office Queue Token Fairness and Accessibility Feedback (#3589)

## Overview
- **Issue**: #3589
- **Routes**: `/queue-feedback`, `/queue-token-fairness`
- **Page & Styles**:
  - `src/pages/QueueTokenFairnessFeedbackPage.jsx`
  - `src/pages/QueueTokenFairnessFeedbackPage.css`
- **Service Module**: `src/services/queueTokenFairnessFeedbackService.js`
- **Tests**:
  - `src/services/queueTokenFairnessFeedbackService.test.js`
  - `src/pages/QueueTokenFairnessFeedbackPage.test.jsx`

## Reused Codebase Patterns
- `CIVIC_OFFICES` from `src/data/locationOffices.js` for verified public-office directory metadata, helplines, hours, and portal URLs.
- `SERVICE_COUNTERS` from `src/services/civicOfficeQueueStatusBoardService.js` for standardized service-counter options.
- `safeHttpUrl` and `sanitizePlainText` from `src/utils/safeContent.js` for safe URL rendering and plain-text sanitization.

## Data Sources
1. **Official Office Directory (`CIVIC_OFFICES`)**: Supplies office names, jurisdictions, helplines, office hours, and `sourceUrl`/`portalUrl` values with directory review dates.
2. **Official National Grievance Channels**: Links to CPGRAMS (`https://pgportal.gov.in/`) and the Department of Empowerment of Persons with Disabilities (`https://disabilityaffairs.gov.in/`). Civic Help Setu does not submit directly to government portals; users take their printable visit note to official channels.
3. **Anonymous User Observations**: Submitted client-side without authentication and stored locally in `window.localStorage` under `civic_help_setu_queue_fairness_feedback_v1`.

## Privacy Boundaries
- **Zero Identity Collection**: No login, name, photo/face upload, phone number, email, Aadhaar/PAN, or token/slip number is required or accepted.
- **Disallowed Fields & PII Screening**: `validateQueueFeedbackInput` rejects disallowed payload keys (`name`, `photo`, `faceImage`, `tokenNumber`, `aadhaar`, `pan`, `phone`, `email`, `userId`, etc.) and `detectQueueFeedbackPII` blocks accidental 12-digit IDs, PANs, 10-digit phone numbers, emails, token/slip numbers (`token #123`), and self-identifying phrases.
- **Separation of Printable Note vs. Shared Trends**: The user's selected `visitDate` and sanitized `barrierNote` appear only on their local printable visit note and are stripped before persisting to the shared trend store (`saveAnonymousFeedbackRecord`), which retains only coarse `visitMonth` and categorical fields.
- **Minimum Privacy Threshold (`k = 5`)**: `computeAggregatedTrends` enforces `MIN_PRIVACY_THRESHOLD = 5` as a hard floor. Below 5 matching reports, all trend breakdowns and exact counts (`< 5 (suppressed)`) are hidden so an individual visit cannot be inferred or differenced. Above threshold, only aggregate category counts and percentages are returned—never individual records or dates.

## State Transitions
The form workflow uses a guarded reducer (`feedbackWorkflowReducer`) over `FEEDBACK_WORKFLOW_STATES`:
- `idle` -> `editing` (on field change) or `submitting` (on submit)
- `submitting` -> `submitted` | `validation_error` | `pii_rejected` | `storage_error`
- `validation_error` / `pii_rejected` / `storage_error` -> `editing` | `submitting` | `idle`
- `submitted` -> `editing` | `idle` | `submitting`

Trend visibility uses `evaluateTrendVisibilityState`:
- `0` -> `empty`
- `1..(k - 1)` -> `suppressed_below_threshold`
- `>= k` -> `visible`

## Failure States & Recovery
- **Validation Errors**: Missing counter/barriers, invalid or future calendar dates, or combining `none_observed` with barriers sets `validation_error` with field-level `aria-invalid` / `aria-describedby` messages and an `aria-live="assertive"` summary.
- **PII / Token Number Rejection**: Transitions to `pii_rejected` and blocks saving while live-warning the user before submission.
- **Storage Unavailable / Corrupt / Quota Exceeded**: `loadStoredFeedbackRecords` isolates corrupt JSON safely; `saveAnonymousFeedbackRecord` transitions to `storage_error` with a non-blocking warning while still delivering the generated printable visit note and official channel guidance.
- **Print / Clipboard Unavailable**: `window.print()` and `navigator.clipboard.writeText()` failures fall back gracefully to status messages (`Ctrl+P` / `Cmd+P`) and the plain-text `.txt` download action.
- **Missing Office Portal URL**: Unverified or unlisted offices safely fall back to helpline `1076` and national CPGRAMS/DEPwD portals via `safeHttpUrl`.

## Verification
```bash
npx vitest run src/services/queueTokenFairnessFeedbackService.test.js src/pages/QueueTokenFairnessFeedbackPage.test.jsx
```
