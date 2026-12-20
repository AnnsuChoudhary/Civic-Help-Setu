# Employee Provident Fund claim rejection reason and employer-response preparation guide

Issue: #3160

## Purpose

This guide provides a privacy-safe interpreter for user-selected EPFO claim
rejection reasons and transfer mismatches. It maps **only published** rejection
codes/reasons to source-backed explanations and marks unknown codes for
maintainer review instead of guessing.

## Citizen workflow

1. Select a published rejection reason or transfer-mismatch category (or flag an
   unknown code for maintainer review).
2. View separated action tracks:
   - **Employee action**: document checks and member-portal updates.
   - **Employer action**: KYC approval, joint declaration, or exit-date
     correction.
   - **EPFO office action**: claim re-processing, grievance review, or regional
     office escalation.
3. Complete a supporting-records checklist without entering UAN, Aadhaar, bank
   account numbers, or passwords.
4. Review official grievance and escalation routes (e.g., EPFiGMS) with current
   source verification dates.

## Source & jurisdiction metadata

Attach official EPFO circular/source URL, issuing authority, applicable
jurisdiction/regional office note, publication date, effective date,
verification date, and freshness status (`missing`, `stale`, `conflicting`,
`expired`, or `unverified`).

## Privacy rules

Never collect, log, store, or place in URLs: UAN, Aadhaar, PAN, bank account
details, IFSC, OTPs, or portal passwords.

## Accessibility and testing

Test unknown rejection codes, rule updates, source citations, sensitive input
prevention, accessible print output, keyboard operation, screen-reader
announcements, zoom, mobile layout, and offline fallback.

## Test fixtures & manual QA

Mark sample rejection-code entries as clearly labeled test fixtures.

1. Open the EPF claim rejection guide route.
2. Select a known rejection code and verify employee, employer, and EPFO actions
   are separated.
3. Enter an unknown code and verify it is flagged for maintainer review.
4. Confirm no field asks for UAN, Aadhaar, bank data, or passwords.
5. Print/preview the checklist and verify accessible output.
6. Verify source citations and dates are visible.

## Source review procedure

Maintainers must record source title, canonical EPFO URL, publication/circular
date, verification date, next-review date, and freshness status. Review unknown
codes submitted by users before publishing new mappings.
