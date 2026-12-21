# Indian Cultural Delegation and Artist Mobility Support Directory

Issue: #4011

## Objective

Build a service directory for Indian artists and cultural groups travelling abroad for exhibitions, performances, residencies, and exchange programmes.

## Acceptance criteria

- Catalogue relevant public cultural bodies, grants, and official application channels.
- Include invitation, passport, visa, insurance, equipment, and customs planning checklists.
- Support solo artists and group delegations.
- Mark deadlines and eligibility as source-dependent and time-sensitive.

## Public Cultural Bodies & Grant Channels

Directory entries cover national and institutional channels (deadlines and eligibility are **source-dependent and time-sensitive** — always verify directly on the official portal before applying):

- **Indian Council for Cultural Relations (ICCR):** Outbound cultural delegations, empanelment, and international exchange support.
- **Ministry of Culture (Government of India):** Grants for cultural promotion, international festivals, and bilateral exchange schemes.
- **National Academies:** Sangeet Natak Akademi, Lalit Kala Akademi, and Sahitya Akademi mobility or representation calls where active.
- **Zonal Cultural Centres & State Academies:** State-level artist travel assistance and nomination routes (jurisdiction varies by state).

## Solo Artist vs. Group Delegation Planning

- **Solo artists:** Individual invitation letter, portfolio/CV, solo residency or exhibition terms, personal travel insurance, and individual visa appointment.
- **Group delegations:** Designated group leader/manager, complete member roster, institutional endorsement, collective invitation specifying all participants, coordinated visa filing, and shared equipment manifest.

## Travel & Customs Planning Checklist

- [ ] **Invitation:** Official host letter stating venue, dates, programme role, and financial coverage.
- [ ] **Passport & visa:** Valid passport with required blank pages; confirm the correct cultural/performance/work visa category (tourist visas may prohibit paid or public performances).
- [ ] **Insurance:** Medical, travel, cancellation, and instrument/artwork transit coverage.
- [ ] **Equipment & customs:** Serialized inventory of musical instruments, stage gear, or artworks; check ATA Carnet or temporary import/export requirements (including CITES rules for restricted materials in instruments).
- [ ] **Tax & remuneration:** Review written fee terms, withholding tax, and per-diem arrangements before departure.

## Source & jurisdiction metadata

Every published record must include issuing authority, jurisdiction, canonical official source URL, publication/effective date, verification date, next-review date, and freshness status (`active`, `missing`, `stale`, `conflicting`, `expired`, or `unverified`). Mark all deadlines and eligibility criteria as **source-dependent and time-sensitive**.

## Privacy rules

Minimize personal data. Do not collect, store, log, or place sensitive identifiers (such as Aadhaar, passport numbers, bank account numbers, passwords, or exact home addresses) in URLs, logs, or analytics.

## Accessibility and testing

Ensure full keyboard operation, screen-reader announcements, sufficient color contrast, 200%/400% zoom support, responsive mobile layout, and clear empty, loading, error, and outdated-source states.

## Test fixtures & manual QA

Clearly label all sample entries as test fixtures so they cannot be mistaken for verified public records.

1. Open the guide route and verify headings, focus order, and source dates.
2. Check filtering for solo artists vs. group delegations and empty/no-result recovery messages.
3. Verify deadlines and time-sensitive notices are clearly labeled alongside status tags.
4. Confirm no sensitive personal data is requested or exposed in URLs/logs.
5. Test narrow mobile viewport, 200% zoom, keyboard-only, and offline states.

## Source review procedure

Maintainers must record the official source title, issuing authority, canonical URL, publication/effective date, verification date, next-review date, and freshness status. Future API integrations should enforce server-side validation, role-scoped moderation, duplicate-safe/retry-safe writes, and a privacy-safe audit trail.
