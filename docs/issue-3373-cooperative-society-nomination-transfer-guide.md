# Cooperative Society Nomination and Membership Transfer After Death Guide (`#3373`)

## Overview
- **Issue**: #3373 (`[NSOC26][level2][feature] Cooperative Society Nomination and Membership Transfer After Death Guide`)
- **Domain**: `cooperative-society-nomination-transfer`
- **Service Module**: `src/services/issue3373CooperativeSocietyNominationTransferService.js`
- **Test Suite**: `src/services/issue3373CooperativeSocietyNominationTransferService.test.js`

## Implemented Capabilities
1. **State-Specific Nominee vs. Legal-Heir Explainer (`getNomineeVsLegalHeirExplainer`, `STATE_LEGAL_PROFILES`, `NOMINEE_VS_LEGAL_HEIR_MATRIX`)**:
   - Explains that a nominee acts as a statutory recipient / provisional representative (including Maharashtra `Sec. 154B-13` provisional membership for housing societies) and **not** as an absolute owner defeating legal heirs' succession rights.
   - Covers **Maharashtra** (`MCS Act, 1960` Sec. 30 & Sec. 154B-13, `MCS Rules, 1961`, Model Bye-Laws 32–36), **Delhi** (`DCS Act, 2003` Sec. 28, `DCS Rules, 2007` Rule 24), **West Bengal** (`WBCS Act, 2006` Sec. 76, 79, 80 & *Indrani Wahi (2016)*), **Karnataka** (`KCS Act, 1959` Sec. 23), **Multi-State Cooperative Societies** (`MSCS Act, 2002` Sec. 36 & 2023 Amendment), **Other States**, and explicitly distinguishes **Apartment Ownership Associations (AOAs / RWAs)**.
2. **Society & Registrar Document Checklists (`getDocumentChecklists`, `SOCIETY_DOCUMENT_CHECKLIST`, `REGISTRAR_ESCALATION_CHECKLIST`)**:
   - Separates society-level submission requirements (by scenario: valid nomination, intestate/no nomination, Will/Probate, contested heir dispute) from Registrar escalation documents.
   - Includes a privacy-safe local-only checklist progress and status-note tracker (`localStorage`) and XSS-safe printable family packet HTML with `[FILL OFFLINE]` placeholders.
3. **Official Forms & Dispute-Resolution Routes (`OFFICIAL_FORM_LINKS`, `OFFICIAL_SOURCES`, `DISPUTE_RESOLUTION_ROUTES`, `evaluateNominationTransferScenario`)**:
   - Links to official `.gov.in` / `.nic.in` portals (`sahakarayukta.maharashtra.gov.in`, `mahasahakar.maharashtra.gov.in`, `rcs.delhi.gov.in`, `cooperation.wb.gov.in`, `sahakara.karnataka.gov.in`, `crcs.gov.in`, `cooperation.gov.in`, `indiacode.nic.in`, `services.india.gov.in`, `services.ecourts.gov.in`, `nalsa.gov.in`, `pgportal.gov.in`).
   - Routes society delay/refusal or unlawful transfer-fee demands to the competent Registrar (`RCS`/`CRCS`), cooperative nomination/bye-law disputes to Cooperative Courts/Arbitrators, and inheritance/title/Will disputes to Civil/Probate Courts.
4. **Mandatory Title & Inheritance Disclaimer (`TITLE_AND_INHERITANCE_DISCLAIMER`)**:
   - Explicitly states that cooperative society membership transfer or share transmission does **not** automatically settle underlying property title or inheritance disputes.

## Verification
```bash
npx vitest run src/services/issue3373CooperativeSocietyNominationTransferService.test.js
npx eslint src/services/issue3373CooperativeSocietyNominationTransferService.js src/services/issue3373CooperativeSocietyNominationTransferService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3373CooperativeSocietyNominationTransferService.js
npm run build
```
