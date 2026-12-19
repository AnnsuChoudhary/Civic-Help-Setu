# Public Cremation and Burial Ground Booking Transparency & Fee Receipt Audit (#3830)

## Overview
- **Issue**: #3830
- **Routes**: `/cremation-booking-fee-audit`, `/services/cremation-booking-fee-audit`
- **Workspace**: `src/pages/CremationBookingFeeAuditWorkspace.jsx` (`CremationBookingFeeAuditWorkspace.css`)
- **Data Structures & Fixtures**: `src/data/cremationBookingFeeAuditData.js`
- **Multilingual Copy**: `src/data/cremationBookingFeeAuditI18n.js` (`en`, `hi`, `bn`, `ta`)
- **Domain Service**: `src/services/cremationBookingFeeAuditService.js`
- **Consent-Gated Storage**: `src/services/cremationBookingFeeAuditStorage.js` (`chs_cremation_booking_fee_audit_v1` in `sensitiveStorageGuardService.js`)

## Core Architecture & Safeguards

1. **Jurisdiction-Aware Data Structures (`cremationBookingFeeAuditData.js`)**
   - `createJurisdictionAuthority`, `createFacilityServiceRecord`, `createBookingChannel`, `createFeeComponent`, `createEffectiveDateWindow`, and `createSourceProvenance`.
   - Every authority, service, booking channel, fee component, and checklist item links directly to a dated official source (`sourceName`, `sourceUrl`, `circularRef`, `effectiveFrom`, `validUntil`, `lastVerified`, `schemeYear`).
   - Dataset integrity validator (`validateBookingFeeAuditDataset`) rejects duplicate IDs, duplicate `(authorityId, facilityName, pincode)` signatures, invalid jurisdictions, invalid pincodes, and forbidden keys (`otp`, `password`, `aadhaar`, `pan`, `deceasedName`, `liveSlots`, etc.).

2. **Explicit Handling of Notices, Missing Data, Conflicts, Stale Links & Unavailability**
   - `evaluateSourceFreshness` classifies provenance as `fresh`, `aging`, `expired` (either past `validUntil` or >180 days), `future-dated`, or `unknown`.
   - `evaluateLinkHealth` surfaces `active`, `stale`, `broken`, and `unverified` URL states.
   - `evaluateRecordAnomalies` explicitly flags `changed_notice`, `conflicting_rules`, `missing_data`, `stale_link`, `expired_source`, and `service_unavailable` without fabricating missing fee schedules or live slot availability.

3. **Separation of Official Records vs. User Reports & Human Verification Queue**
   - Official entries carry `recordOrigin: 'official_published_record'`; citizen submissions carry `recordOrigin: 'user_submitted_report'` and start as `pending_review`.
   - `authorizeHumanVerifier` & `moderateUserReport` restrict verification transitions (`approve_verified`, `flag_conflict`, `reject`, `mark_resolved`) to `admin`, `verifier`, and `municipal_auditor` roles (with state-scoping for non-admin verifiers), generating an auditable `correctionHistory` entry with a deterministic `CB-FEE-*` verification seal.

4. **Privacy-by-Default & Zero-Outcome-Guarantee**
   - `detectSensitiveSubmissionData` and `redactSensitiveSubmissionText` block OTPs, passwords, Aadhaar, PAN, Indian phone numbers, emails, personal UPI handles, bank account numbers, JWTs, and deceased personal/clinical records.
   - Consent-gated browser persistence (`chs_cremation_booking_fee_audit_v1`) writes zero data until explicit opt-in and supports JSON export and full consent withdrawal purge.
   - Accessible UI supports keyboard arrow-key tab navigation, ARIA labels/live regions, multilingual copy (`en`, `hi`, `bn`, `ta`), low-bandwidth text mode, and printable evidence summaries.

## Verification
Run targeted tests:
```bash
npx vitest run src/services/cremationBookingFeeAuditService.test.js src/services/cremationBookingFeeAuditStorage.test.js src/pages/CremationBookingFeeAuditWorkspace.test.jsx
```
