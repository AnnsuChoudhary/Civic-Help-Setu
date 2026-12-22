# Foreign Professional Licence Recognition and Indian Return-to-Practice Guide

Issue: #4014

## Objective

Create a navigator for Indian professionals trained abroad who want to understand recognition or licensing requirements before practising in India.

## Acceptance criteria

- Support configurable professions and qualification countries.
- Identify the relevant Indian regulator or professional body using official sources.
- Explain exam, internship, registration, and document steps where applicable.
- Clearly separate general information from regulator decisions.

## Configurable Profession & Regulator Mapping

| Profession | Primary Indian Regulator / Body | Typical Return-to-Practice Steps (Verify Current Rules) |
|---|---|---|
| Medicine | National Medical Commission (NMC) | Eligibility check, screening exam (e.g., FMGE/NExT as notified), mandatory internship, state/national medical registration |
| Dentistry | Dental Council of India (DCI) | Qualification recognition check, screening examination/assessment, clinical internship, registration |
| Pharmacy | Pharmacy Council of India (PCI) | Degree/syllabus equivalence review, statutory registration with state pharmacy council |
| Nursing | Indian Nursing Council (INC) | Foreign qualification recognition, verification, state nursing council registration |
| Law | Bar Council of India (BCI) | Recognition of foreign law university, bridge/qualifying exam if applicable, All India Bar Examination (AIBE), enrolment |
| Architecture | Council of Architecture (CoA) | Qualification equivalence assessment, registration under the Architects Act |

Rows must also support filtering by **qualification country** (since bilateral recognition rules, accredited-institution lists, and internship exemptions vary by awarding jurisdiction).

## General Steps Checklist

- [ ] Verify whether the foreign university/institution is recognised by the relevant Indian regulator.
- [ ] Prepare authenticated degree certificates, transcripts, and syllabus/clinical-hours logs.
- [ ] Check required screening/qualifying examinations and application windows.
- [ ] Confirm mandatory supervised internship or bridge-programme requirements in India.
- [ ] Apply for provisional/permanent registration with the central or state council before practising.

> **Important:** This guide provides **general information only**. Final recognition, exam eligibility, internship exemptions, and registration decisions are made exclusively by the statutory regulator under current law.

## Source & jurisdiction metadata

Every published record must include issuing authority, jurisdiction, canonical official source URL, publication/effective date, verification date, next-review date, and freshness status (`missing`, `stale`, `conflicting`, `expired`, or `unverified`). Clearly separate general information from regulator decisions.

## Privacy rules

Minimize personal data. Do not collect, store, log, or place sensitive identifiers (such as Aadhaar, passport numbers, registration numbers, bank details, or passwords) in URLs, logs, or analytics.

## Accessibility and testing

Ensure full keyboard operation, screen-reader announcements, sufficient color contrast, 200%/400% zoom support, responsive mobile layout, and clear empty, loading, error, and outdated-source states.

## Test fixtures & manual QA

Clearly label all sample entries as test fixtures so they cannot be mistaken for verified public records.

1. Open the guide route and verify headings, focus order, and source dates.
2. Check filtering by profession and qualification country, including empty/no-result states.
3. Verify the separation between general information and official regulator decisions.
4. Confirm no sensitive personal data is requested or exposed in URLs/logs.
5. Test narrow mobile viewport, 200% zoom, keyboard-only, and offline states.

## Source review procedure

Maintainers must record the official source title, issuing authority, canonical URL, publication/effective date, verification date, next-review date, and freshness status. Future API integrations should enforce server-side validation, role-scoped moderation, duplicate-safe/retry-safe writes, and a privacy-safe audit trail.
