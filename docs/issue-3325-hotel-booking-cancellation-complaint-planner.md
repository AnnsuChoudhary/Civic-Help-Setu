# Hotel Booking Cancellation and Undelivered-Service Consumer Complaint Planner (`#3325`)

## Overview
- **Issue**: `#3325` — `[NSOC26][level2][feature] Hotel Booking Cancellation and Undelivered-Service Consumer Complaint Planner`
- **Domain**: `consumer-protection-hospitality-travel`
- **Source Version**: `2026.12.19-cpa-2019-hotel-booking` (`Consumer Protection Act, 2019`, `Consumer Protection (E-Commerce) Rules, 2020`, `Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021`, last verified `2026-12-19`)
- **Service Module**: [`src/services/issue3325HotelBookingComplaintPlannerService.js`](../src/services/issue3325HotelBookingComplaintPlannerService.js)
- **Test Suite**: [`src/services/issue3325HotelBookingComplaintPlannerService.test.js`](../src/services/issue3325HotelBookingComplaintPlannerService.test.js)

## Official Sources & Consumer Complaint Channels
All official links use verified HTTPS `.gov.in` / `.nic.in` endpoints with explicit `lastVerified` (`2026-12-19`) and freshness checks:
- **National Consumer Helpline (NCH / INGRAM)**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000`
- **e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commissions)**: `https://e-jagriti.gov.in` / `https://edaakhil.nic.in`
- **Department of Consumer Affairs**: `https://consumeraffairs.gov.in`
- **Ministry of Tourism & NIDHI+ Classification Portal**: `https://tourism.gov.in` / `https://nidhi.tourism.gov.in`
- **CPGRAMS (Public-Sector Tourism Corporation Properties)**: `https://pgportal.gov.in`

## Acceptance Criteria Coverage
1. **Record Booking Source, Cancellation Policy and Communication Dates Locally**:
   - `BOOKING_SOURCES`, `BOOKING_SOURCE_PROFILES`, `CANCELLATION_POLICY_TYPES`, `PROMISED_AMENITY_CATALOG`, `buildBookingComparisonRecord()`, `summarizeCancellationTimelineAndCharges()`, `saveHotelBookingCaseLocally()`, `loadLocalHotelComplaintPlanner()`, `appendCommunicationEntry()`, `updateCaseChecklistProgress()`, `removeLocalHotelCase()`, and `clearLocalHotelComplaintPlanner()` store and organize booking sources, cancellation policies/timelines, promised vs. observed amenities, and chronologically sorted communication dates locally in browser storage (`chs_issue3325_hotel_complaint_planner_v1`) with PII redaction and zero remote upload.
2. **Explain Seller/Platform Escalation and Consumer Complaint Options**:
   - `buildHotelEscalationOptions()`, `resolveConsumerCommissionTier()`, `CONSUMER_COMMISSION_TIERS`, and `OFFICIAL_CONSUMER_CHANNELS` outline property/front-desk escalation, OTA/platform Grievance Officer escalation (48-hour acknowledgement / 1-month redressal framework under E-Commerce Rules, 2020), informational card/payment dispute context, NCH (`1915`), e-Jagriti / e-Daakhil District/State/National Commission pecuniary tiers, and CPGRAMS for public-sector tourism properties.
3. **Provide a Receipt, Listing and Correspondence Evidence Checklist**:
   - `EVIDENCE_CHECKLIST_ITEMS` and `buildHotelEvidenceChecklist()` organize mandatory and scenario-specific evidence across `receipt`, `listing`, `correspondence`, and `privacy` categories (booking vouchers, GST/payment invoices, pre-booking cancellation snapshots, original listing/amenity archives, date-stamped condition photos, check-in denial/replacement receipts, seller/OTA correspondence trails, and PII redaction checks).
4. **Keep the Tool Informational and Avoid Determining Liability Automatically**:
   - `INFORMATIONAL_NON_ADJUDICATION_NOTICE`, `ISSUE_3325_METADATA.determinesLiabilityAutomatically = false`, `legalLiabilityStatus: 'undetermined_informational_only'`, and `neutralizeAccusatoryLanguage()` enforce strict informational boundaries: the planner never concludes legal fault, contract breach, or binding refund liability, and reframes conclusive/accusatory free-text terms into neutral factual descriptions.

## Verification
```bash
npx vitest run src/services/issue3325HotelBookingComplaintPlannerService.test.js
npx eslint src/services/issue3325HotelBookingComplaintPlannerService.js src/services/issue3325HotelBookingComplaintPlannerService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
