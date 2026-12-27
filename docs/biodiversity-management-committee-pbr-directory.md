# District Biodiversity Management Committee and People’s Biodiversity Register Directory (`#6483`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/biodiversity-management-committee-pbr-directory`
  - Registry file: [`src/learn/routes/biodiversity-management-committee-pbr-directory.js`](../src/learn/routes/biodiversity-management-committee-pbr-directory.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, so shared routing files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
- **Feature directory:** [`src/features/biodiversityPbrDirectory/`](../src/features/biodiversityPbrDirectory/)
  - `catalog.js` — Official government source references (`dataKind: 'official_reference'`), statutory rules separated by jurisdiction tier (`national`, `state`, `district`, `local_body`, `department`), official access/correction/Form 11/grievance workflows, community-knowledge stewardship guidance, and clearly labeled fictional sample records (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language UI strings (`en`, `hi`) and glossary (`BMC`, `PBR`, `SBB`, `NBA`, `TSG`, `PIC`, `ABS`, `TKDL`, `Form 11`).
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus biodiversity-specific redaction for sensitive habitat/sacred-grove GPS coordinates, OTPs, bank/IFSC/UPI values, vehicle plates, and user-entered reference IDs.
  - `schema.js` — Strict validators for ISO dates, official source URLs, directory record provenance, and local request/correction drafts (including Prior Informed Consent confirmation when traditional knowledge is referenced).
  - `engine.js` — Pure logic for freshness/staleness detection (>180 days), locality/body-type/status/text filtering, data-health metrics, state-aware authority routing, and redacted printable draft summary generation.
  - `storage.js` — Offline-first `localStorage` draft storage with automatic pre-save redaction and safe in-memory fallback.
  - `ProcessAndKnowledgeGuide.jsx` — Official step-by-step access/correction pathways, local non-submitting request-draft builder, and community-knowledge stewardship guide.
  - `BiodiversityPbrDirectory.jsx` — Responsive, accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS supporting `:focus-visible`, `prefers-reduced-motion`, non-color-only status badges, and `@media print`.

## Data Provenance & Official Sources
All `official_reference` entries use verified government/statutory portals with visible `lastVerifiedAt` dates (reviewed `2026-12-27`):

| Reference | Issuing Authority | Source URL |
| --- | --- | --- |
| National Biodiversity Authority (NBA) | NBA, MoEFCC | `https://www.nbaindia.nic.in/` |
| NBA ABS E-Filing & BMC Member Portal (Form 11) | NBA | `https://absefiling.nbaindia.in/bmc/` |
| India Code (Biological Diversity Act, 2002 / 2023 Amendment) | Legislative Dept., Ministry of Law & Justice | `https://www.indiacode.nic.in/` |
| Traditional Knowledge Digital Library (TKDL) | CSIR & Ministry of AYUSH | `https://www.tkdl.res.in/` |
| Kerala State Biodiversity Board (KSBB) | KSBB | `https://www.keralabiodiversity.org/` |
| Maharashtra Forest Dept. (MSBB umbrella) | MSBB / Forest Dept. | `https://www.mahaforest.gov.in/` |
| Odisha Biodiversity Board (OBB) | OBB | `https://odishabiodiversityboard.in/` |
| Tamil Nadu Biodiversity Board (TNBB) | TNBB | `https://tnbb.tn.gov.in/` |
| Uttarakhand Biodiversity Board (UBB) | UBB | `https://sbb.uk.gov.in/` |
| Madhya Pradesh State Biodiversity Board (MPSBB) | MP Forest Dept. / MPSBB | `https://www.mpforest.gov.in/mpsbb` |
| CPGRAMS Public Grievance Portal | DARPG | `https://pgportal.gov.in/` |

### Privacy-Safe Sample Data (`dataKind: 'illustrative_demo'`)
All district/BMC/PBR records in `DEMO_DIRECTORY_RECORDS` are fictional sample records demonstrating:
- `verified`, `stale` (>180 days), `unavailable` (missing/unreachable link), `conflicting` (overlapping status notices), `incomplete` (missing date/version), and `superseded` (`v1` -> `v2`) states.
- **No live government feed is connected.** No phone numbers, emails, fees, deadlines, street addresses, or personal identities are fabricated.
- **No submission or eligibility verification claim:** Drafts remain local, redacted, and explicitly labeled unverified.

## Responsible Handling of Community Knowledge
1. **Prior Informed Consent (PIC):** Traditional/community knowledge should not be recorded or shared without voluntary informed consent from custodian communities.
2. **Location protection:** Exact GPS coordinates of sacred groves, rare medicinal plants, and threatened habitats are withheld and automatically redacted in local drafts.
3. **ABS & TKDL clarity:** Commercial/research access obligations flow through NBA/SBB/BMC mechanisms; TKDL covers codified prior art, whereas uncodified local knowledge carries distinct community-consent considerations.

## Verification Commands
```bash
npx vitest run src/features/biodiversityPbrDirectory src/learn/LearnRoutes.test.jsx
npx eslint src/features/biodiversityPbrDirectory src/learn/routes/biodiversity-management-committee-pbr-directory.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/biodiversityPbrDirectory src/learn/routes/biodiversity-management-committee-pbr-directory.js
```
