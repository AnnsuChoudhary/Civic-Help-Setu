# State Open School Admission, Subject Change and Practical Examination Navigator (`#6491`)

- **Issue**: `#6491` — `[NSOC26][level3][feature] State Open School Admission, Subject Change and Practical Examination Navigator`
- **Route**: `/learn/state-open-school-navigator`
- **Route Module**: `src/learn/routes/state-open-school-navigator.js` (auto-discovered by `src/learn/LearnRoutes.jsx`; zero edits to `src/App.jsx` or shared navigation/locale files)
- **Feature Directory**: `src/features/stateOpenSchoolNavigator/`

## Overview & Non-Submission Guarantee

Civic Help Setu provides an independent, plain-language navigator covering:

1. **Open schooling admissions** (recognition check, stream/block selection, documents, Study Centre / Accredited Institution assignment).
2. **Subject change, addition & record corrections** (maximum subject limits, first-exam restrictions, practical-subject sync, Transfer of Credit notes).
3. **Practical examination, PCP & TMA requirements** (practical record files, hall ticket + learner ID, PwBD scribe/accommodation note).
4. **Fee receipt verification & payment reconciliation** (pending/failed debits, double debits, official fee schedule comparison, unreceipted-cash warnings).
5. **Results, certificate issuance & digital records** (AB/RW mismatches, physical dispatch tracking, DigiLocker/NAD & ABC/APAAR verification).

> **Important:** This workflow does **not** connect to NIOS or any State Open School portal, does **not** submit applications, does **not** accept fees, and does **not** verify learner eligibility or guarantee outcomes (`canSubmitApplication: false`, `canVerifyEligibility: false`).

## Supported Boards & Official Sources

All links are restricted via `ALLOWED_AUTHORITY_HOSTS` in `src/features/stateOpenSchoolNavigator/catalog.js` and validated with `isSafeAuthorityUrl()` (HTTPS only, no embedded credentials, allowlisted domain suffix).

- **National**: NIOS (`nios.ac.in`, `sdmis.nios.ac.in`, `results.nios.ac.in`, `voc.nios.ac.in`)
- **State Open Schools**: RSOS (`rsos.rajasthan.gov.in`), MPSOS (`mpsos.nic.in`), BBOSE (`bboseonline.bihar.gov.in`), SCOLE-Kerala (`scolekerala.org`), APOSS (`apopenschool.ap.gov.in`), TOSS (`telanganaopenschool.org`), CGSOS (`sos.cg.nic.in`), WBCROS (`wbcros.ac.in`), HOS/BSEH (`bseh.org.in`), MSBOS/MSBSHSE (`mahahsscboard.in`, `msbos.mh-ssc.ac.in`), BOSSE Sikkim (`bosse.ac.in`)
- **State/UT Fallback**: Explicit `Other State / UT` fallback directing learners to COBSE (`cobse.org.in`), Ministry of Education (`education.gov.in`), and District Education Officers when a state-specific catalog record is unavailable
- **Oversight & Digital Record Portals**: DigiLocker/NAD (`nad.digilocker.gov.in`), ABC/APAAR (`abc.gov.in`), CPGRAMS (`pgportal.gov.in`), National Consumer Helpline (`consumerhelpline.gov.in`), National Cyber Crime Reporting Portal (`cybercrime.gov.in`)
- **Fake / Lookalike Domain Warnings**: Highlights public warnings for non-government lookalike domains (e.g., UPSOSB `upsosb.up.gov.in` vs fake `.ac.in`/`.in` variants, MSBOS vs private acronyms, and MPSOS `.nic.in` verification).

## Deadline Versions & Freshness Handling

Each board and deadline version carries an explicit `versionLabel`, `versionStatus` (`current`, `superseded`, `stale`, `unavailable`), `jurisdiction`, `officialUrl`, and `lastVerifiedDate`.

- **Fresh**: verified within `<= 45` days of the selected reference date
- **Aging**: `46–90` days since verification (prompts manual re-verification)
- **Stale / Superseded**: `> 90` days or marked superseded archive (explicit warning banner)
- **Unavailable**: missing date/URL or when the **Simulate unavailable source data** toggle is enabled

## Privacy & Sample Data

- All checklists and enquiry drafts stay **local to the browser** (with SSR-safe in-memory fallback); persistence runs only when the user clicks **Save progress locally** / **Save notes locally**, and can be wiped via **Clear local data**.
- `privacy.js` automatically detects and redacts emails, Indian phone numbers, Aadhaar, PAN, UPI IDs, bank/UTR/transaction references, long numeric IDs, and credential/OTP patterns.
- Enrolment/roll/receipt references entered in the draft builder are masked to their last 4 characters (`XXXX-4821`).
- CSV exports neutralize formula injection (`CWE-1236`) and redact PII before quoting.
- Built-in demo scenarios are synthetic and visibly labelled `SAMPLE DATA — NON-PERSONAL`.

## Accessibility & Responsive Design

- Single semantic `<h1>`, landmark regions, breadcrumb navigation, and high-contrast light/dark theme tokens (`navigator.css`).
- Keyboard-accessible ARIA tabs (`ArrowLeft`, `ArrowRight`, `Home`, `End`).
- Live status announcements via `role="status" aria-live="polite"`.
- Form validation with `aria-invalid` and `aria-describedby` error messages, progressbar semantics, and horizontal-scroll-safe tables on mobile viewports.

## Verification Commands

```bash
npx vitest run src/features/stateOpenSchoolNavigator/ src/learn/LearnRoutes.test.jsx
npx eslint src/features/stateOpenSchoolNavigator/ src/learn/routes/state-open-school-navigator.js
npx eslint -c eslint.security.config.js src/features/stateOpenSchoolNavigator/ src/learn/routes/state-open-school-navigator.js
npm run build
```
