# Consumer Product Recall & Unsafe Goods Public Alert Aggregator (#3823)

## Overview

The Consumer Product Recall and Unsafe Goods Public Alert Aggregator (`/product-recalls`, `/services/product-recalls`) provides a jurisdiction-aware, non-advisory civic workflow for inspecting dated official regulator and manufacturer recall notices, matching product models and batch/lot codes, reviewing supersession and amendment history, and preparing private device-local safety checklists and printable case summaries.

## Reusable Domain Models

Defined in `src/data/productRecallFixtures.js` and normalized in `src/services/productRecallService.js`:

- **Authority Model (`normalizeAuthorityModel`)**: Central/state regulators (`CCPA`, `FSSAI`, `BIS`, `CDSCO`, `MH-FDA`, `TN-FS`) and cross-checked manufacturer voluntary bulletins (`MFR-NOTICE`) with portal URLs, helplines, and verification dates.
- **Geography Model (`normalizeGeographyModel`)**: Reuses `src/services/jurisdictionService.js` (`national`, `state`, `district`, `local`, and `unknown`). Records with `unknown` jurisdiction are never assumed to apply nationally.
- **Category Model (`normalizeCategoryModel`)**: Kitchen/household appliances, packaged food & infant nutrition, medicines & home medical devices, helmets & automotive safety gear, electronics/chargers, and toys/children's products.
- **Status & Freshness Model (`evaluateRecallVerificationAndProvenance`)**: Distinguishes `active_recall`, `amended`, `superseded`, `closed_resolved`, `conflicting_notice`, `awaiting_verification`, and `unavailable`, flags records verified more than 180 days ago (`DEFAULT_RECALL_MAX_AGE_DAYS = 180`), and lists missing fields transparently.
- **Effective Dates Model (`normalizeEffectiveDatesModel`)**: Stores `publicationDate`, `verificationDate`, `effectiveFrom`, and `effectiveTo` as strict ISO dates (`YYYY-MM-DD`) or `null` when unspecified.

## Non-Inference, Traceability & Data Separation Guarantees

- **No invented legal conclusions or deadlines**: Missing deadlines, fees, compensation terms, or batch scopes remain `null` / explicitly marked missing and are never inferred.
- **No false safety clearances**: When official batch data is incomplete, stale (>180 days), conflicting, superseded, or unverified, `matchProductModelAndBatch` reports uncertainty rather than declaring a product safe.
- **Official Data vs. User Observations**: Official regulator/manufacturer records carry dated URLs and verification dates; user observations are forced to `recordOrigin: 'user_observation'` and `verificationState: 'unverified_pending_human_review'`.
- **Human Review & Audit History**: Corrections, conflicts (`conflicting_notice`), extracted clauses (`extractedClauses`), and sensitive submissions pass through `createHumanReviewSubmission` and `transitionHumanReviewDecision`, appending immutable `auditHistory` entries.
- **Zero Credentials / Privacy Boundary**: `checkRecallPrivacyBoundary` and `sensitiveStorageGuardService.js` (`chs_product_recall_aggregator_v1`, `consentRequired: true`) reject passwords, API keys, JWTs, Aadhaar/PAN, phone numbers, emails, and UPI/bank account identifiers.

## Accessibility, Multilingual & Low-Bandwidth Support

- **Multilingual UI (`src/data/productRecallMessages.js`)**: Integrates with `LanguageContext` (`en`, `hi`, `bn`, `ta`) with explicit fallback banner when partial translations apply.
- **Plain-Language & Glossary**: Plain-language toggle simplifies journey headings and hazard summaries; `CONTEXTUAL_GLOSSARY` explains recall terms with source citations.
- **Screen Readers & Keyboard Navigation**: Semantic landmarks (`<section>`, `<aside>`), `aria-live="polite"` announcements, `aria-pressed` / `aria-expanded` toggles, and `:focus-visible` outlines.
- **Low-Bandwidth & Print**: Compact low-bandwidth toggle trims decorative chrome; printable case summary uses `fillTextPrintWindow` and `@media print` styles without raw HTML injection.

## Verification

- `npx vitest run src/services/productRecallService.test.js src/services/productRecallStorage.test.js src/pages/ProductRecallAggregatorPage.test.jsx`
- `npm run lint:security`
- `npm run build`
