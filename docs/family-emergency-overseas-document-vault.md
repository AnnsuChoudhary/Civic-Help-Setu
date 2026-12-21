# Indian Family Emergency Contact and Overseas Document Access Vault (#3961)

An opt-in, encrypted, local-first emergency preparedness vault helping travelling Indians prepare a secure, time-bounded, revocable emergency brief for trusted family — covering selected contact hints, policy references, official Indian Mission & consular portals, and document-location hints without storing passport scans or financial credentials.

## Routes & Key Files

- **Routes**: `/family-emergency-vault`, `/overseas-emergency-vault`, `/services/family-emergency-vault` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Typed Models, Canonical Source Registry, Edge Fixtures & Multilingual Copy**: `src/data/familyEmergencyVaultData.js`
- **Encryption, 3-Layer Routing, Freshness, Sharing & Privacy Service**: `src/services/familyEmergencyVaultService.js`
- **Consent-Gated Encrypted Local Storage & Revocation Lifecycle**: `src/services/familyEmergencyVaultStorage.js` (allowlisted as `chs_family_emergency_vault_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Accessible, Printable & Low-Bandwidth UI**: `src/pages/FamilyEmergencyVaultPage.jsx`, `src/pages/FamilyEmergencyVaultPage.css`
- **Tests**:
  - Unit tests: `src/services/familyEmergencyVaultService.test.js`
  - Integration tests: `src/services/familyEmergencyVaultStorage.test.js`
  - End-to-end UI, accessibility, multilingual & offline tests: `src/pages/FamilyEmergencyVaultPage.test.jsx`

## Typed Models & Source Governance

1. **Seven Runtime-Validated Models** (`validateCountryModel`, `validateLanguageModel`, `validateAuthorityModel`, `validateSourceModel`, `validateConsentModel`, `validateUserControlledDataModel`, `validateWorkflowStateModel`).
2. **Strict 3-Layer Separation (`RULE_LAYERS`)**:
   - **Indian Authority & Consular Mission Rules (`INDIAN_AUTHORITY`)**: MEA MADAD (`madad.gov.in`), MEA Official Missions Directory (`mea.gov.in`), Passport Seva Emergency Certificate & Lost Passport rules (`passportindia.gov.in`), eMigrate / PBBY (`emigrate.gov.in`), and CPV Apostille (`mea.gov.in/apostille.htm`).
   - **Destination-Country Government Rules (`DESTINATION_GOVERNMENT`)**: UAE (`AE` ICP/MOHRE), UK (`GB` UKVI), Germany (`DE` Auswärtiges Amt), Singapore (`SG` MOM/ICA), Saudi Arabia (`SA` stale/conflicting alert corridor), and `XX` unsupported fallback.
   - **Third-Party Provider Policies (`THIRD_PARTY_PROVIDER`)**: Outsourced consular/passport intake providers (`VFS Global`, `BLS International`) and commercial insurance policy boundaries — explicitly separated so commercial policies never impersonate sovereign missions.
3. **Freshness Monitoring & Stale/Conflicting Suppression**:
   - `evaluateSourceFreshness()` inspects `effectiveDate`, `lastVerifiedAt`, `expiresAt`, `staleAfterDays` (`60` for `HIGH` impact, `90` default), `linkHealth`, `conflictsWith[]`, and `reviewerStatus`.
   - Stale, expired, broken-link, conflicting, or unreviewed sources (`SA` corridor fixtures) automatically set `suppressed: true`, withhold actionable guidance, and route users directly to canonical `https://` portals.
   - `FamilyVaultSourceReviewStore` preserves append-only `versionHistory[]` snapshots and requires authorized reviewer roles plus sanitized rationales for queue decisions.

## Translation Review & Provenance

- `en`, `hi`, `bn`, and `ta` carry `REVIEWED` translations preserving canonical statutory terms (`MADAD`, `Emergency Certificate (EC)`, `PBBY`, `eVisa`, `Aufenthaltstitel`).
- `te` is flagged `LIMITED_REVIEW_PENDING` (`MACHINE_TRANSLATED_NEEDS_REVIEW`) with a user-facing legal-review disclosure banner.
- Unsupported languages (`fr`) resolve to `UNSUPPORTED_LANGUAGE` and fall back deterministically to reviewed English (`SOURCE_FALLBACK`).

## Privacy, Local Encryption & Revocation Behaviour

- **Opt-In Consent & Bounded Retention**: Disabled by default (`storageConsentGranted: false`, `shareOptIn: false`). When enabled, enforces `7`, `30`, or `90`-day retention windows and purges expired records automatically on read.
- **Authenticated Local Encryption**: Uses `vaultCryptoService.js` (`PBKDF2-HMAC-SHA256` with 16-byte random salt + `AES-256-GCM` with 12-byte random IV and AAD header binding). The local passphrase is held only in memory while unlocked and wiped on lock, expiry, or deletion.
- **Zero-Credential & No-Scan Defaults**: `passportScansStored` and `financialCredentialsStored` are fixed `false`. `validateNoCredentialsOrSensitiveData()` rejects passwords, OTPs, PINs, CVVs, Aadhaar, PAN, raw passport numbers, raw phone numbers, emails, IFSC codes, card numbers, JWTs, and base64 document scans.
- **Revocable Family Share Grants & Sanitized Access Logs**: Time-bounded grants reveal only user-selected scopes (`MISSIONS_AND_RULES`, `EMERGENCY_CONTACTS`, `POLICY_REFERENCES`, `DOCUMENT_HINTS`, `READINESS_CHECKLIST`), support immediate revocation (`SHARE_GRANT_REVOKED`), and record sanitized access logs free of passphrases or sensitive hints.
- **URLs, Analytics & Logs**: `buildPublicShareUrlQueryString()` and `buildSafeAuditMetadata()` allowlist only non-sensitive UI routing keys (`country`, `lang`, `lowBw`, `plain`, `tab`) and scrubbed metadata.

## Extension Steps

1. **Add a Country Corridor**: Add a `CountryModel` to `COUNTRY_MODELS`, add `AuthorityModel` and `SourceModel` entries with canonical `https://` URLs and `versionHistory[]`, and map rule items in `VAULT_RULE_ITEMS`.
2. **Add a Language**: Add a `LanguageModel` to `LANGUAGE_MODELS` and populate `UI_COPY`, `VAULT_RULE_ITEMS`, `PREPARATION_CHECKLIST_ITEMS`, and `EMERGENCY_GLOSSARY`.
3. **Update Official Sources**: Append immutable snapshots to `versionHistory[]` (or decide queued items via `FamilyVaultSourceReviewStore.decideReviewItem`) and validate with `validateSourceModel()` and `evaluateSourceFreshness()`.

## Verification Commands

```bash
npx vitest run src/services/familyEmergencyVaultService.test.js src/services/familyEmergencyVaultStorage.test.js src/pages/FamilyEmergencyVaultPage.test.jsx
npx eslint src/data/familyEmergencyVaultData.js src/services/familyEmergencyVaultService.js src/services/familyEmergencyVaultStorage.js src/pages/FamilyEmergencyVaultPage.jsx src/services/familyEmergencyVaultService.test.js src/services/familyEmergencyVaultStorage.test.js src/pages/FamilyEmergencyVaultPage.test.jsx src/App.jsx src/utils/diagnostics.js src/services/sensitiveStorageGuardService.js
npm run lint:security
npm run contracts:check
npm run build
```
