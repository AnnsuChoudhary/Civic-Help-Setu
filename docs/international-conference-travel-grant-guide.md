# International Conference Travel Grant and Academic Funding Finder

Issue: #4008

## Objective

Create a directory and eligibility workflow for Indian students and researchers seeking public grants for overseas conferences, workshops, and academic events.

## Acceptance criteria

- Organise opportunities by applicant type, discipline, career stage, and event purpose.
- Record funding components, deadlines, documents, and official application links.
- Provide a reusable application-document checklist.
- Show source and verification dates; distinguish active from expired calls.

## Scope & Opportunity Matrix

Organize grant records across four filterable dimensions:

- **Applicant type:** Undergraduate/master's student, PhD scholar, postdoctoral fellow, faculty/scientist, or independent researcher.
- **Discipline:** STEM, medicine and life sciences, social sciences, humanities, engineering, or interdisciplinary.
- **Career stage:** Early-career researcher, doctoral candidate, mid-career faculty, or senior investigator.
- **Event purpose:** Paper/poster presentation, invited talk, workshop/summer school, or academic symposium.

Each entry should list:

- **Funding components:** Airfare/travel cap, registration fee, accommodation/per diem, visa fee coverage, and reimbursement vs. advance rules.
- **Deadlines & call status:** Submission window, event-date lead time, and explicit status (`active`, `upcoming`, `rolling`, `expired`, or `paused`).
- **Required documents:** Abstract/paper acceptance letter, supervisor/head-of-institution endorsement, budget breakdown, CV, and host invitation.
- **Official application link:** Canonical government, regulator, or institutional portal URL.

## Reusable Application-Document Checklist

- [ ] Official letter of acceptance (oral/poster presentation or invited participation)
- [ ] Institutional No Objection Certificate (NOC) / endorsement from supervisor or HoD
- [ ] Detailed budget estimate (economy airfare, registration fee, local stay, visa fee)
- [ ] Updated academic CV and publication list (if required by the scheme)
- [ ] Copy of first page of paper/abstract and conference brochure or official programme URL
- [ ] Declaration of non-duplication or disclosure of other partial funding received
- [ ] Post-event utilization certificate, boarding passes, and attendance proof template

## Source & jurisdiction metadata

Every published record must include:

- Issuing authority / funding agency (e.g., ANRF/SERB, DBT, ICMR, ICSSR, UGC, or institutional schemes)
- Jurisdiction / eligibility coverage (all-India, central institution, or state-specific)
- Canonical official source URL
- Publication / effective date
- Verification date and next-review date
- Freshness status (`active`, `missing`, `stale`, `conflicting`, `expired`, or `unverified`)

Clearly separate official scheme requirements from general guidance. Do not imply guaranteed eligibility, approval, or grant disbursement.

## Privacy rules

Minimize personal data. Do not collect, store, log, or place sensitive identifiers (such as Aadhaar, passport numbers, bank account numbers, passwords, or exact home addresses) in URLs, logs, or analytics.

## Accessibility and testing

Ensure full keyboard operation, screen-reader announcements, sufficient color contrast, 200%/400% zoom support, responsive mobile layout, and clear empty, loading, error, and outdated-source states.

## Test fixtures & manual QA

Clearly label all sample entries as test fixtures so they cannot be mistaken for verified public calls.

1. Open the guide route and verify headings, focus order, and source dates.
2. Check filtering by applicant type, discipline, career stage, and event purpose, including empty/no-result recovery messages.
3. Verify active, upcoming, expired, stale, and unverified statuses are visually distinct.
4. Confirm no sensitive personal data is requested or exposed in URLs/logs.
5. Test narrow mobile viewport, 200% zoom, keyboard-only, and offline states.

## Source review procedure

Maintainers must record the official source title, issuing authority, canonical URL, publication/effective date, verification date, next-review date, and freshness status. Future API integrations should enforce server-side validation, role-scoped moderation, duplicate-safe/retry-safe writes, and a privacy-safe audit trail.
