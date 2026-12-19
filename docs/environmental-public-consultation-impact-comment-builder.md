# Environmental Public Consultation Impact Comment Builder (#3812)

Routes: `/environmental-consultation-builder` and `/services/environmental-consultation-builder`

## Overview
A jurisdiction-aware, privacy-preserving civic workflow for navigating Environmental Impact Assessment (EIA) and public hearing notices, building evidence-linked comments across **water**, **air**, **biodiversity**, and **livelihood** domains, tracking acknowledgement/authority responses, managing private case milestones with downloadable chronology exports, and moderating corrections/conflicts through a human review queue.

## Architecture & Files
- **Domain Models & Fixtures (`src/data/environmentalConsultationData.js`)**:
  - Explicitly models `authority` (`level`, `officialPortalUrl`), `geography` (`state`, `district`, `blockOrTaluka`, `ecoZone`), `serviceCategory`, and `effectivePeriod` (`effectiveFrom`, `effectiveTo`, `hearingDate`, `commentDeadline`, `status`).
  - Covers Central MoEFCC/PARIVESH Category A (`CENTRAL-MOEFCC-CAT-A`), `UP-SEIAA-UPPCB`, `MH-SEIAA-MPCB` (with stale >180-day baseline annex and conflicting notice/corrigendum dates), `OD-SEIAA-OSPCB`, and an explicitly incomplete/unavailable jurisdiction (`UK-UNVERIFIED-DRAFT`).
  - Includes multilingual copy & glossary (`en`, `hi`, `bn`, `ta`), plain-language steps, and role-specific checklists.
- **Workflow Service (`src/services/environmentalConsultationService.js`)**:
  - `lookupConsultationContext` and `evaluateSourceFreshnessAndConflicts`: evaluate source freshness (`fresh` <= 90d, `aging` <= 180d, `stale` > 180d, `unknown`), surface conflicting notices and unavailable fields, and enforce `inferredLegalOutcome: null`, `inferredEligibility: null`, `inferredCompensationAmount: null`.
  - `submitCommunityObservation` & `getVisibleCommunityObservations`: distinguish `official_verified` from `community_observation`, enforce duplicate detection, block credentials/PII (passwords, OTPs, JWTs, Aadhaar, PAN, bank details, phones, emails), and keep observations `private` by default unless explicitly opted into moderation (`pending_moderation` -> `shared_moderated`).
  - `buildImpactCommentDraft` & `updateCommentResponseStatus`: bind comments to official EIA/hearing document citations (`pageNumber`, `clauseRef`, `officialUrl`) and track submission/response status without inferring legal outcomes.
  - `addCaseMilestone`, `exportDownloadableChronology`, `submitHumanReviewItem`, and `processHumanReviewDecision`: manage private milestones, export Markdown/JSON chronologies, enforce `.gov.in`/`.nic.in` HTTPS URLs for official record approvals, and record immutable audit history.
- **Consent-Gated Storage (`src/services/environmentalConsultationStorage.js`)**:
  - Registered in `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`) under `chs_environmental_consultation_builder_v1`.
- **Accessible UI (`src/pages/EnvironmentalConsultationBuilderPage.jsx`, `src/pages/EnvironmentalConsultationBuilderPage.css`)**:
  - Keyboard-navigable 6-tab workflow (`ArrowLeft`/`ArrowRight`/`Home`/`End`), screen-reader `aria-live="polite"` status announcements, Low-Bandwidth Mode toggle, multilingual selector (`en`, `hi`, `bn`, `ta`), and downloadable chronology.

## Verification
```bash
npx vitest run src/services/environmentalConsultationStorage.test.js src/services/environmentalConsultationService.test.js src/pages/EnvironmentalConsultationBuilderPage.test.jsx
```

## Rollback
Remove `/environmental-consultation-builder` and `/services/environmental-consultation-builder` routes from `src/App.jsx`, `src/utils/diagnostics.js`, and `src/components/Navbar.jsx`, and remove `chs_environmental_consultation_builder_v1` from `src/services/sensitiveStorageGuardService.js`.
