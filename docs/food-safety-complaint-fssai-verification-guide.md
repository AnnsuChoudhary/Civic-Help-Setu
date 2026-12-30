# Food Safety Complaint Investigation and FSSAI Licence Verification (`#6935`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/food-safety-complaint-fssai-verification-guide`
  - Route registry file: [`src/learn/routes/food-safety-complaint-fssai-verification-guide.js`](../src/learn/routes/food-safety-complaint-fssai-verification-guide.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, leaving `src/App.jsx`, `Navbar.jsx`, and other shared files untouched).
- **Feature directory:** [`src/features/foodSafetyComplaintVerification/`](../src/features/foodSafetyComplaintVerification/)
  - `schema.js` — Strict validators for ISO calendar dates, official source entries, FSSAI 14-digit structural input, local follow-up entries, and source-correction drafts.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus extra redaction for OTPs, vehicle plates, IFSC/UPI, house/flat numbers, bank accounts, payment-card strings, and order/invoice/complaint/RTI/sample reference IDs. Also enforces HTTPS-only URLs and CSV formula-injection neutralization.
  - `catalog.js` — Statutory & portal references (`official_reference`), 10 state/UT profiles + generic fallback, Central/State/District/Local-Body jurisdiction matrix, 8 issue categories (including urgent illness override and PDS/ration distinction), investigation stages, evidence checklist, escalation ladder, and transparent edge-case records (`stale`, `unavailable`, `conflicting`).
  - `engine.js` — Pure functions for source freshness (`>180 days` stale detection, missing/future date checks, unavailable/conflicting/expired/superseded statuses), offline 14-digit FSSAI structural inspection (`officialStatusVerified: false`), jurisdiction-aware routing, redacted draft generation, correction-report formatting, and JSON/CSV exports.
  - `storage.js` — Offline-first `localStorage` persistence with pre-save redaction, corruption guards, and in-memory fallback.
  - `translations.js` — Bilingual UI copy (`en`, `hi`) and statutory glossary.
  - `GuidePanels.jsx` — Accessible sub-panels for FSSAI structure check, investigation stages, evidence & redacted draft builder, local follow-up log, escalation ladder, source freshness directory, gap/correction reporting, and glossary.
  - `FoodSafetyComplaintVerificationGuide.jsx` — Responsive, keyboard-accessible main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, and `@media print`.

## Data Flow & Privacy Boundaries
1. **Strictly client-side:** No user input, FSSAI lookup, complaint draft, or follow-up note is transmitted to any backend or government server.
2. **Offline persistence:** State saves under `chs_food_safety_complaint_verification_v1` in `localStorage` after running `sanitizeFollowUpForStorage` / `sanitizePublicFssaiNumber` (falls back to memory if storage is blocked). Users can wipe everything with **Clear local notes**.
3. **PII minimization:** Free-text notes run through `minimizeForExternal` and extra food-safety redaction patterns before saving locally or generating downloadable `.txt`/`.json`/`.csv` outputs. Unspaced 14-digit public business FSSAI identifiers are preserved only inside the dedicated public-business field.
4. **Medical & receipt safeguard:** The UI explicitly warns users never to enter medical records or unmasked receipts here; attach those only directly inside the official government portal if required.
5. **Emergency safeguard:** Acute illness/poisoning selections immediately display a prominent `112` / `108` medical care alert so residents never delay treatment for paperwork.

## FSSAI 14-Digit Verification Boundary
- The offline structural checker explains standard format positions:
  - Digit 1: `1` = Licence (Central or State), `2` = Basic Registration (petty FBO)
  - Digits 2–3: `00` = Central Licensing Authority indicator; other two-digit codes denote State/UT (verify exact mapping on FoSCoS)
  - Digits 4–5: Two-digit issue year indicator
  - Digits 6–8: Sub-division / Designated or Registering Officer code
  - Digits 9–14: 6-digit sequential enrolment number
- **It never claims live validity.** Every result sets `officialStatusVerified: false` and links directly to `https://foscos.fssai.gov.in/` so users confirm active/expired/suspended status directly with FSSAI.

## Assumptions, Limitations & Edge Cases
1. **Independent platform:** Not affiliated with FSSAI, any State FDA/Commissionerate, or local urban bodies.
2. **No predicted fees or SLAs:** Complaint timelines, lab turnaround, penalties, and FSAT limitation periods are intentionally marked *Not verified — check official portal*.
3. **PDS / Ration shop distinction:** Ration quantity/entitlement disputes belong to State Food & Civil Supplies (NFSA), not solely FSSAI. Karnataka, Rajasthan, and West Bengal notes explicitly warn citizens not to confuse PDS portals with Food Safety enforcement.
4. **Municipal separation:** Municipal Health Trade Licences and FSSAI licences are distinct statutory requirements (`src-conflicting-municipal` illustrates this transparently).
5. **Freshness & unavailable links:** `src-up-fsda` (`2026-03-15`) visibly demonstrates `>180 days` stale detection relative to `2026-12-30`; `src-kl-unavailable` demonstrates transparent handling when a verified HTTPS link is pending.

## Source Maintenance & Correction Reporting
- Re-verify all `OFFICIAL_SOURCES` URLs every **90–180 days**, updating `lastVerifiedDate`, `dataStatus`, and `GUIDE_META.ruleVersion` in `catalog.js`.
- Never delete caveats or invent replacement links when a portal changes — mark `dataStatus` as `'stale'`, `'conflicting'`, or `'unavailable'` and route safely to FoSCoS (`https://foscos.fssai.gov.in/consumergrievance/`).
- Users and contributors can use the **Report Gap** tab to generate a PII-redacted correction draft for a GitHub issue.
- Re-run tests, lint, security lint, and build after any catalog or rule update.

## Official Sources Reviewed (`2026-12-30`)
- Food Safety and Standards Act, 2006: `https://www.indiacode.nic.in/`
- FSSAI Main Regulatory Website: `https://www.fssai.gov.in/`
- FoSCoS (Licence Verification & FBO Search): `https://foscos.fssai.gov.in/`
- Food Safety Connect (Consumer Grievance): `https://foscos.fssai.gov.in/consumergrievance/`
- FSSAI Hygiene Rating Scheme: `https://hygiene.fssai.gov.in/`
- FoSCoS Food Recall Information: `https://foscos.fssai.gov.in/food-recall`
- FDA Maharashtra: `https://fda.maharashtra.gov.in/` & `https://complaints.mahafda.in/`
- Tamil Nadu FSDA: `https://foodsafety.tn.gov.in/`
- Delhi Dept. of Food Safety: `https://foodsafety.delhi.gov.in/`
- FDCA Gujarat: `https://fdca.gujarat.gov.in/`
- Telangana Commissionerate of Food Safety: `https://foodsafety.telangana.gov.in/`
- UP FSDA: `https://upfsda.org/` (flagged stale)
- CPGRAMS: `https://pgportal.gov.in/`
- National Consumer Helpline (1915): `https://consumerhelpline.gov.in/`

## Verification Commands
```bash
npx vitest run src/features/foodSafetyComplaintVerification src/learn/LearnRoutes.test.jsx
npx eslint src/features/foodSafetyComplaintVerification src/learn/routes/food-safety-complaint-fssai-verification-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/foodSafetyComplaintVerification src/learn/routes/food-safety-complaint-fssai-verification-guide.js
npm run build
```
