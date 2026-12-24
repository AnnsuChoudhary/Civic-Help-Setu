# Public Civic Data Quality, Correction Request and Dataset Version Lineage Portal (#4906)

## 1. Existing Codebase Audit & Gap Analysis
- `src/pages/LineageExplorerWorkspace.jsx` (#777) traces statutory civic guide rules and gazettes (`knowledge_sources`, `provenance_edges`), not tabular public civic dataset schemas, missingness/duplicate/range/cross-version drift validation, or dataset correction evidence bundles.
- `src/services/openDataLicenseProvenanceRegistryService.js` (#1711) and `src/services/issue1457DataCorrectionProvenanceAppealService.js` (#1457) provide standalone utility classes without dataset version lineage, SHA-256 snapshot immutability, statistical anomaly vs confirmed error separation, or portal UI/API integration.
- `src/features/3856-correction-portal/` (#3856) is an unwired TypeScript helper directory with no validation rule engine, checksum verification, or route/API integration.

This feature delivers a complete vertical slice (`/data-quality-lineage`, `/api/data-quality-lineage`) without modifying unrelated files or mutating source datasets.

## 2. Core Guarantees & Non-Endorsement Policy
1. **Provenance Transparency:** Every dataset view displays `owner`, `publicationFrequency`, `licence` (defaulting explicitly to `Unknown` when unverified), `schema`, `sourceUrl` (HTTPS validated), `versionLabel`, and `retrievedAt`.
2. **Immutable Version Metadata & Checksums:** Each version computes deterministic SHA-256 `contentChecksum` and `metadataChecksum` digests (`verifyVersionIntegrity`) and rejects attempts to overwrite published versions (`ERR_IMMUTABLE_VERSION` / HTTP `409`).
3. **Configurable & Reproducible Validation:** Supports configurable thresholds for missingness, duplicate primary/composite keys, numeric/date/LGD geographic code ranges, cross-version drift (schema changes, row volume delta, missingness jumps, geo share shifts), and statistical Z-score outliers, returning a deterministic `reproducibilityToken` and rule-by-rule explanations.
4. **Statistical Anomalies vs Confirmed Source Errors:** Confirmed structural/domain violations are separated from statistical anomalies (`STATISTICAL_ANOMALY`). Automated anomalies are **never** labelled as fraud, corruption, or misconduct (`FORBIDDEN_ACCUSATORY_TERMS` enforced via `enforceNeutralLanguage`).
5. **Non-Modification & Non-Endorsement:** Source datasets are frozen read-only records. Validation scores, drift outputs, and correction bundles carry explicit disclaimers noting that derived metrics do not imply official endorsement by any publishing authority.

## 3. Permissions, Privacy & Storage Isolation
- **Public Visitor:** Browse datasets, verify checksums, run reproducible validation checks, compare versions, download Validation Reports (`.json`, `.md`, `.csv`), and export Correction Evidence Bundles (`.json`, `.md`) without mandatory login.
- **Signed-In Citizen:** Save consent-gated local drafts (`chs_data_quality_portal_v1`) and server-side actor-isolated drafts (`dqp-<sha256>`), and appeal rejected/needs-correction items.
- **Reviewer / Admin (`publicMetadata` + `PERMISSIONS['dataQualityPortal.review' | 'dataQualityPortal.audit']`):** Moderate correction requests and dataset provenance states (blocks approving `Unknown` licence records with `409`) with hash-chained audit logs.
- **PII Guard:** Rejects Aadhaar, PAN, mobile numbers, emails, IFSC codes, bank numbers, JWTs, and raw binary uploads across client storage and API endpoints.

## 4. Schema Migration & Rollback
- Client storage supports non-destructive migration (`chs-data-quality-portal/v0` -> `v1`) via `migrateDataQualityPortalState()` and safe downgrade via `rollbackDataQualityPortalState()`.
- Server persistence uses `api/_lib/dataQualityPortalStore.js` (`dataQualityDatasets`, `dataQualityCorrectionRequests`, `dataQualityDrafts`, `dataQualityAudit`), failing closed (`503`) in deployed environments when Firestore Admin SDK is unavailable.
