# Courier and Private Parcel Loss, Damage and Delivery-Proof Dispute Guide (`#3329`)

## Overview
- **Issue**: `#3329` — `[NSOC26][level2][feature] Courier and Private Parcel Loss, Damage and Delivery-Proof Dispute Guide`
- **Domain**: `consumer-protection-private-courier-disputes`
- **Source Version**: `2026.12.19-cpa-2019-private-courier` (last verified `2026-12-19`)
- **Service Module**: [`src/services/issue3329CourierParcelDisputeGuideService.js`](../src/services/issue3329CourierParcelDisputeGuideService.js)
- **Test Suite**: [`src/services/issue3329CourierParcelDisputeGuideService.test.js`](../src/services/issue3329CourierParcelDisputeGuideService.test.js)

## Service Boundary (Separate from India Post)
- Covers **private courier and parcel operators** only (Blue Dart, DTDC, Delhivery, DHL Express India, FedEx India, Xpressbees, Ecom Express, Shadowfax, Safexpress, Trackon, Allcargo Gati, Ekart, Amazon Shipping, and other registered private carriers).
- `detectIndiaPostBoundary()` detects India Post / Speed Post / Registered Post keywords and 13-character UPU S10 tracking IDs ending in `IN` (`[A-Z]{2}\d{9}IN`) and redirects users to India Post CRM (`https://crmportal.indiapost.gov.in`, `https://www.indiapost.gov.in`, Helpline `1800 266 6868` / `1924`) and CPGRAMS (`https://pgportal.gov.in`).

## Official Consumer Channels & Verified Provider Links
- **National Consumer Helpline (NCH / INGRAM)**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000` | WhatsApp: `+91 8800001915`
- **e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)**: `https://e-jagriti.gov.in` / `https://edaakhil.nic.in`
- **Department of Consumer Affairs**: `https://consumeraffairs.gov.in`
- **India Code (CPA 2019 & Carriage by Road Act, 2007)**: `https://www.indiacode.nic.in`
- **National Cyber Crime Reporting Portal (Fake Courier / Customs Scam Alert)**: `https://cybercrime.gov.in` | Helpline: `1930`
- **Verified Private Courier Support Directory**: `PRIVATE_COURIER_PROVIDERS` with HTTPS-validated support/grievance URLs (`isVerifiedProviderUrl()`).

## Acceptance Criteria Coverage
1. **Capture Tracking Reference Locally, Booking Party and Service Provider**:
   - `captureLocalShipmentRecord()` captures the tracking/AWB reference strictly locally (`localOnlyStorage: true`, `remoteUploadEnabled: false`), records `bookingParty` (`direct_sender`, `ecommerce_seller_or_marketplace`, `recipient_self_booked_or_to_pay`, `corporate_or_third_party_shipper`) and `userRole` (`sender` / `recipient`), and resolves the private courier provider via `lookupPrivateCourierProvider()`.
2. **Explain Sender/Recipient Complaint Routes and Relevant Consumer Remedies**:
   - `resolveComplaintRouteAndRemedies()` and `resolveConsumerCommissionTier()` explain direct consignor vs. beneficiary standing, e-commerce marketplace accountability under the Consumer Protection (E-Commerce) Rules, 2020, pre-litigation NCH escalation, pecuniary Consumer Commission tiers under CPA 2019 (`<= ₹50L` District, `> ₹50L–₹2Cr` State, `> ₹2Cr` National; 2-year limitation under Section 69), Carriage by Road Act, 2007 Section 16 notice context, and unilateral receipt liability-cap disclaimers.
3. **Provide Proof-of-Value, Packaging and Delivery-Evidence Checklist**:
   - `EVIDENCE_CHECKLIST_ITEMS` and `buildCourierEvidenceChecklist()` structure evidence across `proof_of_booking`, `proof_of_value`, `packaging_evidence`, and `delivery_proof_evidence`, tailored to lost, damaged, misdelivered, ghost-delivered ("marked delivered without receipt"), and reverse-pickup disputes.
4. **Link to Verified Provider Channels and Avoid Exposing Full Addresses Publicly**:
   - `buildVerifiedProviderAndConsumerLinks()`, `detectAddressAndPII()`, `redactAddressAndPII()`, `maskTrackingReference()`, `generateCourierDisputePackage()`, and `exportCourierDisputeText()` link only to verified HTTPS provider and `.gov.in`/`.nic.in` endpoints while stripping full street/house/building/PIN addresses and PII from public-safe outputs.

## Verification
```bash
npx vitest run src/services/issue3329CourierParcelDisputeGuideService.test.js
npx eslint src/services/issue3329CourierParcelDisputeGuideService.js src/services/issue3329CourierParcelDisputeGuideService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3329CourierParcelDisputeGuideService.js
npm run contracts:check
npm run build
```
