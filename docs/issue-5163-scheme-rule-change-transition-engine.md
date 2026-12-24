# Public Government Scheme Rule Change Impact and Beneficiary Transition Checklist Engine

Issue: #5163

## Objective

Help citizens and frontline helpers interpret government scheme rule changes, effective dates, transitional exemptions, and updated document checklists.

## Authority & Escalation Matrix

| Level | Authority / Body | Role |
|---|---|---|
| Frontline | CSC / Gram Panchayat / Municipal Facilitation Desk | Assisted re-verification, KYC/document update guidance, and local notice display. |
| District | District Nodal Officer / Line Department | Transitional exemption processing, beneficiary list corrections, and grievance intake. |
| State | State Scheme Directorate / Social Welfare Dept. | State implementation circulars, effective dates, and deadline extensions. |
| National | Concerned Union Ministry / myScheme Portal | Official Gazette notifications, scheme guidelines, and national eligibility rules. |

## Structured Preparation Checklists

### Rule-change verification

- [ ] Verify the official circular, notification date, and effective date (ignore unverified forwards).
- [ ] Compare old vs. updated eligibility criteria, income caps, or renewal frequencies.
- [ ] Check whether existing beneficiaries have a grace period or automatic migration.

### Transition checklist

- [ ] List newly required documents or portal re-verification steps.
- [ ] Confirm deadline for updating records to avoid interruption of benefits.
- [ ] Save submission acknowledgements and verify status through official portals only.

### Misinformation & privacy guard

- [ ] Never share OTPs, bank PINs, or passwords with callers claiming to update scheme KYC.
- [ ] Cross-check every fee claim against official government circulars.

## Source & Jurisdiction Metadata

- Primary official source: myScheme Official Portal (https://www.myscheme.gov.in/)
- Secondary official source: India.gov.in National Portal (https://www.india.gov.in/)
- Last verified: 2026-12-24
- Supported freshness statuses: `active`, `stale`, `conflicting`, `expired`

## Privacy & Accessibility

All interactive form inputs in `src/data/international-support/issue-5163-scheme-rule-change-transition-engine.js` remain in the current browser session only. Do not enter Aadhaar, passport numbers, bank account numbers, passwords, OTPs, or sensitive medical/identity records. Maintain full keyboard navigation, screen-reader status announcements, high contrast, and responsive layouts.

## Automated Testing

Verified via Vitest in `src/data/international-support/issue-5163-scheme-rule-change-transition-engine.test.jsx`.
