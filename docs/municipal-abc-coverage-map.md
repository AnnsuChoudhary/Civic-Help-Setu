# Municipal Animal Birth Control Programme Coverage & Sterilization Transparency Map

> Civic Help Setu is an independent civic-information platform. This transparency map helps residents inspect verified legal frameworks, zone-level aggregate transparency layouts, published contractor/AWO disclosure criteria, and jurisdiction-separated complaint channels. It does **not** represent a government authority, fabricate live sterilization counts, guarantee outcomes, or expose exact animal/feeder locations.

## Routes & Discoverability
- Primary route: `/municipal-abc-coverage-map`
- Aliases: `/abc-coverage-map`, `/sterilization-transparency-map`
- Linked from `src/pages/Services.jsx`, `src/components/Navbar.jsx` (Explore & sidebar), and registered in `src/components/RouteMetadata.jsx` and `src/utils/diagnostics.js`.

## Differentiation from Existing ABC Pages (No Duplication)
| Existing Route | Capability |
| --- | --- |
| `/stray-animal-workspace` | Rabies PEP calculator, ABC Rules 2023 compliance auditor, feeder charter & statutory drafter |
| `/municipal-animal-birth-control-directory` | Simple 8-field authority-finder checklist |
| `/animal-birth-control-schedule` | Simple ward schedule note-taking template |
| `/municipal-animal-birth-control-transparency-register` | Form-style register checklist for service categories |
| `/municipal-abc-coverage-map` **(New)** | Accessible schematic zone coverage map (offline/low-bandwidth, zero GPS pins), structured provenance & amendment history, contractor/AWO disclosure checks, aggregate coverage separation, duplicate/stale/conflict review workflow & consent-gated draft notes |

## Architecture & Modules
- Data catalog: `src/data/abcCoverageMapData.js`
- Domain logic & governance engine: `src/services/abcCoverageMapService.js`
- Consent-gated storage: `src/services/abcCoverageMapStorage.js` (`chs_abc_coverage_map_v1`)
- Reusable UI components:
  - `src/components/abcCoverageMap/AbcSchematicCoverageMap.jsx`
  - `src/components/abcCoverageMap/AbcRecordCard.jsx`
  - `src/components/abcCoverageMap/AbcReviewGovernancePanel.jsx`
- Feature page & styles: `src/pages/AbcCoverageMapPage.jsx`, `src/pages/AbcCoverageMapPage.css`
- Locales: `src/locales/{en,hi,bn,ta}.json` (`nav.abcCoverageMap`, `abcCoverageMap.*`)
- Permissions: `abcCoverageMap.review` and `abcCoverageMap.audit` in `src/services/accessControl.js` (admin-only)

## Privacy & Safety Safeguards
- Zero real personal data, credentials, phone numbers, emails, tender amounts, or exact GPS coordinates in fixtures or code.
- Runtime PII detector blocks passwords, OTPs, Aadhaar-like numbers, PAN, IFSC, bank accounts, emails, phone numbers, JWTs, and decimal GPS coordinates in both public records and private notes.
- Private notes are always stamped `USER-ENTERED NOTE — NOT OFFICIAL STATUS`.
- Local storage (`chs_abc_coverage_map_v1`) requires explicit opt-in consent, isolates drafts by account scope, supports immediate clear, and purges stored data on consent withdrawal.

## Governance, Freshness & Audit Chain
- Records carry `issuingAuthority`, `jurisdictionLevel`, `sourceUrl` (`http(s)` validated), `publicationDate`, `effectiveDate`, `lastVerifiedAt`, `verificationStatus`, `contentType`, `sourceVersion`, `amendmentHistory`, `reviewFlags`, and `reviewerNotes`.
- Automatic freshness evaluation flags verified records past their 90-day review window as `stale`.
- Duplicate detection checks normalized title/authority/jurisdiction, matching URL + jurisdiction, and high token similarity.
- `createAbcCoverageGovernanceEngine()` enforces `accessControl.js` permissions and maintains a hash-chained change log verifiable via `verifyAuditChain()`.

## Verification Commands
```bash
npx vitest run src/services/abcCoverageMapService.test.js src/services/abcCoverageMapStorage.test.js src/pages/AbcCoverageMapPage.test.jsx tests/abc-coverage-map-regression.test.jsx src/services/accessControl.test.js src/services/sensitiveStorageGuardService.test.js src/utils/diagnostics.test.js
npm run lint:security
npx eslint src/data/abcCoverageMapData.js src/services/abcCoverageMapService.js src/services/abcCoverageMapStorage.js src/components/abcCoverageMap/AbcSchematicCoverageMap.jsx src/components/abcCoverageMap/AbcRecordCard.jsx src/components/abcCoverageMap/AbcReviewGovernancePanel.jsx src/pages/AbcCoverageMapPage.jsx
npm run build
```

## Official Top-Level Portals Referenced
- https://dahd.nic.in/ — Ministry of Fisheries, Animal Husbandry & Dairying (ABC Rules, 2023)
- https://awbi.gov.in/ — Animal Welfare Board of India
- https://www.indiacode.nic.in/ — India Code Archive (historical ABC Rules, 2001 reference)
- https://ncdc.mohfw.gov.in/ — National Rabies Control Programme (human bite care boundary)
- https://services.india.gov.in/ — National Government Services Portal
- https://mohua.gov.in/ — Ministry of Housing and Urban Affairs
- https://pgportal.gov.in/ — CPGRAMS (central government grievances only)
