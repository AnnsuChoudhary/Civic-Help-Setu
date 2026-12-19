# Government School Transfer Certificate and Inter-State Admission Equivalence Guide (`#3831`)

## Purpose & Core Guardrails

The Government School Transfer Certificate and Inter-State Admission Equivalence Guide (`/school-transfer-guide` and `/services/school-transfer-guide`) provides a plain-language civic workflow covering:
- **School Transfer Certificates (TC / SLC)** and statutory protection against withheld TCs under **RTE Act 2009 Section 5** (Classes I–VIII).
- **Missing or Lost Records** (RTE Section 14 age declarations, UDISE+ PEN lookup, and DigiLocker digital parity under **IT Rules 2016 Rule 9A**).
- **Mid-Year & Inter-State Transfers** (DEO/BEO countersignature checks, Board Migration Certificates, and Class IX–XII registration cutoff conflicts).
- **Inter-Board Equivalence** across State Boards, CBSE, CISCE, NIOS, and KVS/NVS via COBSE and State Board portals.

### Mandatory Guardrails
1. **No fabricated or guaranteed outcomes**: `NON_GUARANTEE_NOTICE` explicitly states that school admission, seat allotment, fee waivers, and board equivalence approvals rest with the receiving school, DEO/BEO, and Examination Board.
2. **Jurisdiction & Exam Year Visibility**: Every journey summary, rule card, printable packet, and API payload surfaces `jurisdiction` (`originState` / `destState` / `level`) and `schemeOrExamYear`.
3. **Privacy-by-Default**: Never requests OTPs, passwords, Aadhaar numbers, student names, roll numbers, or uploaded report cards. `hasProhibitedSensitiveInput()` and `findSensitiveInputReasons()` actively block sensitive patterns in notes, search, and correction reports.
4. **Separation of Official Guidance & User Reports**: Bundled/synced official rules (`recordOrigin: 'official_verified'`) are strictly separated from citizen-submitted reports (`recordOrigin: 'user_report'`, `verified: false`), which enter a Clerk-authenticated human verification queue (`SchoolTransferCorrectionReviewQueue`).

---

## Architecture & Key Files

| File | Responsibility |
| --- | --- |
| `src/data/schoolTransferEquivalenceData.js` | Jurisdiction-aware authorities, rules, fee schedules, board equivalence matrix, contextual terminology, and initial correction history |
| `src/data/schoolTransferEquivalenceFixtures.js` | Reusable test fixtures for 180-day boundary cases, expired sources, stale links, duplicate records, and unavailable services |
| `src/data/schoolTransferEquivalenceMessages.js` | Multilingual UI dictionaries (`en`, `hi`, `bn`, `ta`) with explicit English fallback detection |
| `src/services/schoolTransferEquivalenceService.js` | Pure domain evaluation, freshness/stale-link detection, duplicate detection, privacy validation, printable summary & shareable URL builders |
| `src/services/schoolTransferEquivalenceStorage.js` | Consent-gated device-only `localStorage` (`chs_school_transfer_guide_v1`) registered in `STORAGE_INVENTORY_ALLOWLIST` |
| `src/pages/SchoolTransferEquivalenceGuide.jsx` | Accessible, low-bandwidth-ready React workflow with printable summary (`@media print`) and correction submission |
| `src/components/admin/SchoolTransferCorrectionReviewQueue.jsx` | Admin portal human verification queue (`Approve` / `Reject`) |
| `api/_lib/handlers/school-transfer-equivalence.js` | Serverless API (`GET`, `POST`, moderation `GET ?view=moderation`, `PATCH`) with duplicate rejection and auditable history |

---

## Source Verification, Lifecycle States & Auditable Correction History

- **180-Day Freshness Threshold**: `evaluateSourceFreshness()` keeps sources verified within `<= 180` days as `active` and transitions sources `> 180` days old to `expired`. Records lacking a valid `YYYY-MM-DD` verification timestamp are marked `awaiting_verification`.
- **Explicit Anomaly States**:
  - `changed_notice`: Displays superseding circular summary and change date.
  - `conflicting_rules`: Highlights divergent board/state rules side-by-side with resolution steps.
  - `stale_link`: Flags broken or 404 official URLs explicitly.
  - `unavailable`: Surfaces state/board coverage gaps transparently instead of guessing fees or timelines.
- **Auditable Correction History**: Every moderator `PATCH` decision appends an immutable audit record (`createCorrectionHistoryEntry`) recording `targetRecordId`, `jurisdiction`, `schemeOrExamYear`, `previousStatus -> newStatus`, `rationale`, `officialSourceUrl`, `reviewedBy`, and `reviewedAt`.

---

## Automated Verification Commands

```bash
npx vitest run src/services/schoolTransferEquivalenceService.test.js src/pages/SchoolTransferEquivalenceGuide.test.jsx tests/school-transfer-equivalence-api.test.js
npx eslint -c eslint.security.config.js src/pages/SchoolTransferEquivalenceGuide.jsx src/services/schoolTransferEquivalenceService.js src/services/schoolTransferEquivalenceStorage.js src/components/admin/SchoolTransferCorrectionReviewQueue.jsx
npm run contracts:check
npm run build
```
