# Packaged Commodity MRP, Net-Quantity and Label-Declaration Complaint Guide (`#3323`)

## Overview
- **Issue**: `#3323` — `[NSOC26][level2][feature] Packaged Commodity MRP, Net-Quantity and Label-Declaration Complaint Guide`
- **Domain**: `consumer-protection-legal-metrology`
- **Source Version**: `2026.12.18-lm-pc-rules-2011` (`Legal Metrology Act, 2009` & `Legal Metrology (Packaged Commodities) Rules, 2011`, last verified `2026-12-18`)
- **Service Module**: [`src/services/issue3323PackagedCommodityMrpLabelGuideService.js`](../src/services/issue3323PackagedCommodityMrpLabelGuideService.js)
- **Test Suite**: [`src/services/issue3323PackagedCommodityMrpLabelGuideService.test.js`](../src/services/issue3323PackagedCommodityMrpLabelGuideService.test.js)

## Official Sources & Complaint Channels
All official links use verified HTTPS `.gov.in` / `.nic.in` endpoints with explicit `lastVerified` (`2026-12-18`) and freshness checks:
- **National Consumer Helpline (NCH / INGRAM)**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000`
- **Department of Consumer Affairs — Legal Metrology Division & State Controller Directory**: `https://consumeraffairs.gov.in`
- **e-Maap (National Legal Metrology Portal)**: `https://emaap.gov.in`
- **e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)**: `https://e-jagriti.gov.in` / `https://edaakhil.nic.in`
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in`
- **NPPA Pharma Jan Samadhan (DPCO 2013 Medicines Exemption Redirect)**: `https://nppaipdms.gov.in` | Helpline: `1800-111-255`

## Acceptance Criteria Coverage
1. **Explain Relevant Declarations Using Current Legal Metrology Rules**:
   - `MANDATORY_DECLARATIONS`, `RULE_EXEMPTIONS_AND_SPECIAL_CASES`, `explainMandatoryDeclarations()`, and `calculateExpectedUnitSalePrice()` cover Rule 6(1) Principal Display Panel declarations (manufacturer/packer/importer, country of origin, generic name, net quantity, month/year of manufacture/packing/import, best-before/use-by, tax-inclusive MRP, consumer care details), Rule 6(10) e-commerce listing disclosures (including the month/year webpage proviso), Rule 6(11) Unit Sale Price (USP) calculation & rounding, Rule 18(2) retail MRP rules, and Rule 26 exemptions (`<= 10 g / 10 ml`, immediate-consumption fast food, DPCO 2013 drugs, wholesale/bulk packs).
2. **Provide Photo/Receipt Checklist and State Legal Metrology Controller Directory**:
   - `PHOTO_RECEIPT_CHECKLIST` and `buildPhotoReceiptChecklist()` guide evidence capture across front/MRP/net-quantity/USP/origin/date panels, itemized GST/POS bills, e-commerce screenshots, intact sealed-pack preservation, and PII redaction.
   - `STATE_LEGAL_METROLOGY_DIRECTORY`, `lookupStateMetrologyController()`, and `filterStateMetrologyDirectory()` provide a searchable State/UT Legal Metrology Controller directory with verified `.gov.in` / `.nic.in` portals and Central DoCA directory fallback.
3. **Distinguish a Suspected Discrepancy from a Verified Violation**:
   - `SUSPECTED_VS_VERIFIED_NOTICE`, `SUSPECTED_VS_VERIFIED_COMPARISON`, `classifyPackagedCommodityObservation()`, and `evaluateOfficialInspectionOutcome()` enforce that consumer price/weight/label observations are classified strictly as suspected discrepancies (`isVerifiedViolation: false`) until inspected by an empowered Legal Metrology Officer (checking MPE, tare weight, "when packed" rules, and Rule 26 exemptions) or adjudicated by a Consumer Commission.
4. **Link to Official Complaint Channels and Display Source Version**:
   - `OFFICIAL_COMPLAINT_CHANNELS`, `buildComplaintEscalationRoutes()`, `SOURCE_VERSION_INFO`, `getSourceVersionDisplay()`, `generatePackagedCommodityReport()`, and `exportPackagedCommodityReportText()` surface official complaint routes and display the exact source version and freshness status in overviews and exported reports.

## Verification
```bash
npx vitest run src/services/issue3323PackagedCommodityMrpLabelGuideService.test.js
npx eslint src/services/issue3323PackagedCommodityMrpLabelGuideService.js src/services/issue3323PackagedCommodityMrpLabelGuideService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
