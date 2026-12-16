# Medicine Overcharging and Price-Ceiling Complaint Preparation Guide (`#3289`)

## Overview
- **Issue**: #3289 (`[NSOC26][level2][feature] Medicine Overcharging and Price-Ceiling Complaint Preparation Guide`)
- **Domain**: `healthcare-consumer-protection`
- **Service Module**: `src/services/issue3289MedicineOverchargingGuideService.js`
- **Test Suite**: `src/services/issue3289MedicineOverchargingGuideService.test.js`

## Official Sources & Complaint Channels
- **NPPA Official Portal & Price Notifications**: `https://nppa.gov.in` / `https://www.nppaindia.nic.in` (DPCO 2013 Gazette / S.O. Ceiling Price Notifications, last verified `2026-12-16`)
- **Pharma Sahi Daam & Pharma Jan Samadhan (Unified IPDMS Portal)**: `https://nppaipdms.gov.in` | Toll-Free Helpline: `1800-111-255` (last verified `2026-12-16`)
- **Department of Pharmaceuticals (DPCO 2013 Framework)**: `https://pharma-dept.gov.in` (last verified `2026-12-16`)
- **National Consumer Helpline (NCH)**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000` (last verified `2026-12-16`)
- **CDSCO & State Drug Control Authorities**: `https://cdsco.gov.in` (tampered/defaced MRP or missing batch/expiry labels, last verified `2026-12-16`)

## Key Capabilities & Boundaries
1. **Pack-Size, Formulation, and Tax/Price Display Distinctions**: Explains per-unit pro-rata calculations for strips/bottles/cut-strips, exact salt/strength/dosage-form/scheduled vs. non-scheduled matching, and the difference between tax-inclusive printed MRP and ex-GST NPPA ceiling-price notifications.
2. **MRP vs. Charged & Ceiling-Price Comparison (`compareMedicineCharge`)**: Computes pro-rata expected MRP for full or loose-unit purchases, detects retail overcharges (including extra GST billed on top of MRP), and optionally evaluates ex-GST NPPA ceiling prices + applicable GST slabs.
3. **Official Complaint Route Locator (`locateOfficialComplaintRoute`)**: Maps retail overcharging, DPCO ceiling-price violations, loose-unit billing mismatches, and tampered/missing MRP labels to NPPA Pharma Jan Samadhan, NCH, and State Drug Control / CDSCO routes.
4. **Receipt-and-Pack-Photo Evidence Checklist (`generateEvidenceChecklist`)**: Builds a local-only checklist covering printed MRP, composition/strength/pack size, batch/mfg/expiry dates, itemized bill, and payment proof with automatic PII redaction on local notes.
5. **Strict Non-Clinical Boundary**: Never recommends medicine substitutions, dosage changes, or treatment decisions, and explicitly refuses clinical prompts while directing users to their prescribing doctor or qualified clinician.

## Verification
```bash
npx vitest run src/services/issue3289MedicineOverchargingGuideService.test.js
```
