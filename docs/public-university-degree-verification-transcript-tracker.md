# Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker (`#6493`)

## Route and Conflict-Free Scope

This feature is registered via `src/learn/routes/public-university-degree-verification-transcript-tracker.js` and auto-loaded by `src/learn/LearnRoutes.jsx` at:

`/learn/public-university-degree-verification-transcript-tracker`

No shared routing, navigation, or catalog files (`src/App.jsx`, `src/components/Navbar.jsx`, `src/data/services.js`, or existing `src/features/degreeCertificateTracker/`) are modified, preventing merge conflicts.

## Implemented Capabilities

- **Multi-University Guide (`catalog.js`, `engine.js`)**: Covers SPPU (Maharashtra / Pune), University of Mumbai (Maharashtra / Mumbai Suburban), University of Delhi (Delhi / Central), Anna University (Tamil Nadu / Chennai), BHU (Uttar Pradesh / Varanasi), IGNOU (National / Central Open — intentionally modeled stale example), and VTU (Karnataka / Belagavi — intentionally modeled unavailable example).
- **State, District & Department Variations**: Filter by state/UT, district/HQ region, university type (`central`, `state_public`, `state_technical`), source freshness, and search query. Tailors checklists and escalation steps between **Affiliated / Constituent College** and **Direct University Department / Open University** routes (falling back transparently when an institution does not use affiliated colleges).
- **Service Workflows**: Separate plain-language guides, required documents, official fee verification hints, and steps for **Degree Verification**, **Duplicate Certificate**, **Official Academic Transcript**, and **Dispatch & Re-Dispatch Tracking**.
- **Official Sources & Dated Provenance**: Displays authority, jurisdiction, link scope (`exam_branch`, `portal_homepage`, `statutory_grievance_portal`, `digital_wallet`, `national_regulator`, `postal_tracking`), official HTTPS URL (validated via `safeHttpUrl`), `lastVerifiedDate`, and freshness badge (`Current`, `Stale`, `Unavailable`, `Date Missing`).
- **Non-Submission & Payment Safety Guarantees**:
  - Explicitly states that this tool does not submit university applications, verify degree eligibility, collect payments, or fetch live postal tracking.
  - Does not fabricate unverified fee amounts or guarantee turnaround timelines.
  - Flags unofficial payment instructions (`upi://pay`, chat-app payment requests, agent/middleman/fast-track claims).
- **Privacy-Conscious Local Tracker (`privacy.js`, `storage.js`)**:
  - Persists non-sensitive tracking metadata locally in `localStorage` with safe in-memory fallback.
  - Automatically redacts OTPs, passwords, PINs, bank account numbers, IFSC codes, UPI IDs, card numbers, emails, phone numbers, Aadhaar/PAN-like IDs, and HTML tags before saving or exporting.
  - Masks references (`••••1234`) by default in UI tables and downloaded summaries.
  - Includes clearly labeled fictional sample records (`SAMPLE_TRACKER_CASES`) with zero real student PII.
- **Resilience, Accessibility & Print Support (`workspace.css`, `UniversityDegreeVerificationTracker.jsx`)**:
  - Single `<h1>`, skip link, keyboard-navigable `tablist`/`tab`/`tabpanel` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `role="progressbar"`, `role="status"`, `role="alert"`, `<caption class="udvt-sr-only">`, and `<th scope="col">`.
  - Supports dark and light themes, `44px` minimum touch targets, stacked mobile tables (`max-width: 720px`), empty/error/retry states, and `@media print` output.

## Privacy-Safe Sample Data

Sample entries inside `SAMPLE_TRACKER_CASES` use fictional placeholders (`DEMO-TR-2026-014`, `DEMO-DD-2026-029`, `DEMO-CONV-2026-003`) and `isSample: true`, rendered with a **Fictional sample** badge.

## Verification

```bash
npx vitest run src/features/universityDegreeVerificationTracker/ src/learn/LearnRoutes.test.jsx
npx eslint src/features/universityDegreeVerificationTracker/ src/learn/routes/public-university-degree-verification-transcript-tracker.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/universityDegreeVerificationTracker/ src/learn/routes/public-university-degree-verification-transcript-tracker.js
npm run build
```
