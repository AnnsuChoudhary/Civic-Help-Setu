# Public Water Supply Interruption Notice & Tanker Allocation Transparency Board (#3838)

## 1. Objective & Entry Points

Delivers an end-to-end, jurisdiction-aware civic workflow for official water supply interruption notices, municipal tanker booking rules and statutory tariffs, plain-language document checklists, private progress tracking with printable evidence summaries, privacy-safe ward service gap summaries, and a human verification queue with an auditable correction history.

- **Board component & domain module**: `src/features/3838-water-supply-notice-tanker-board/`
  - `waterSupplyBoardModel.js` — reusable jurisdiction-aware schemas, source provenance & timestamp checks, changed/expired/stale/broken/unavailable lifecycle handling, cross-source conflict detection, duplicate detection, sensitive-input/OTP blocking, `< 5` service-gap suppression, private progress & printable summary helpers, and auditable correction ledger.
  - `__fixtures__/waterSupplyBoardFixtures.js` — curated & synthetic edge-case fixtures.
  - `waterSupplyBoardLocales.js` — multilingual UI labels (`en`, `hi`, `bn`, `ta`) with explicit English official-source fallback notices.
  - `WaterSupplyTransparencyBoard.jsx` + `WaterSupplyTransparencyBoard.css` — WAI-ARIA keyboard-navigable, screen-reader-labelled, low-bandwidth-ready board UI.
- **Integrated pages**:
  - `/water-tanker` & `/water-tankers` (`src/pages/WaterTankerTracker.jsx`) — hosts the board as the **Interruption Notices & Transparency Board** tab alongside keyboard-navigable tabs (`ArrowLeft`, `ArrowRight`, `Home`, `End`), jurisdiction & effective-date provenance on authority cards (`WaterTankerAuthorityCard.jsx`), and privacy-hardened printable request logs (`WaterTankerRequestModal.jsx`).
  - `/water-notices` (`src/pages/WaterNoticesPage.jsx`) — embeds the transparency board below the area notice feed while preserving existing notice validation rules (`src/services/waterNoticeService.js`).
- **Verification queue & API**:
  - `/api/water-tanker-reports` (`api/_lib/handlers/water-tanker-reports.js`) — public `POST` intake for missed deliveries, notice corrections, stale/broken links, and conflicting rules; public `GET` suppressed ward aggregates (`< 5` hidden); Clerk-session + `admin` metadata gated `GET ?view=queue` and `PATCH` moderation endpoints.
  - Admin console queue: `src/components/admin/WaterTankerReviewQueue.jsx` inside `src/pages/Admin.jsx`.

## 2. Explicit Boundaries & Non-Claims

- **No guaranteed outcomes**: Does not guarantee tanker dispatch, booking acceptance, fee exemption, water potability, or legal relief.
- **Missing != safe or normal**: Missing notices or missing schedules never mean piped water supply is normal or water is safe to drink.
- **Separated content**: Official circulars/notices (`wsb-card--official`) are structurally and visually separated from unverified citizen observations and ward gap summaries (`wsb-card--observation`).
- **No speculative telemetry**: Live GPS tracking and speculative arrival ETAs are explicitly prohibited by contract validation (`FORBIDDEN_TANKER_FIELDS`).
- **Authoritative source language**: UI labels translate across `en`, `hi`, `bn`, and `ta`, while official government notices and statutory rules stay in authoritative English with explicit fallback status notices.

## 3. Jurisdiction, Provenance, and Edge-Case Handling

- **Visible jurisdiction & year**: Every notice, tanker rule, checklist, gap summary, printable sheet, and correction entry displays its normalized jurisdiction (`State`, `District`, `Local Body`, `Wards`) and applicable `tariffYear` / `noticeYear` + `effectiveFrom` / `effectiveTo`.
- **Per-item source provenance**: Every booking rule, statutory fee cap, procedure step, and interruption notice links to an official HTTPS `.gov.in` / `.nic.in` URL, issuing authority, and timezone-aware ISO verification timestamp (`verifiedAt`).
- **Changed notices**: Notices referencing an earlier ID via `corrects` archive the prior notice (`archivedBecause: 'corrected'`), display a visible diff/change banner, and automatically invalidate stale citizen checklist/stage progress when restoring saved `.json` drafts.
- **Expired, stale, broken & unavailable**: Notices past `effectiveTo` move to the archived drawer (`expired`). Stale check windows (`> freshnessDays` / `> 48h`), `broken` links, and `unavailable` portals display `role="alert"` warnings and never appear as current verified facts.
- **Conflicting sources & duplicates**: Outage vs restoration conflicts across different official domains, conflicting quality wording, and conflicting tariff rules are flagged side-by-side without guessing a winner. Duplicate IDs are skipped during import/snapshot building and conflicting duplicates are surfaced explicitly.

## 4. Privacy-by-Default & Security Controls

- **Never asks for secrets or sensitive IDs**: Inputs screen and block OTPs, passwords, PINs, Aadhaar, PAN, phone numbers, email addresses, bank/IFSC references, and exact flat/house/door numbers.
- **Memory-only progress by default**: Journey stage, document checklist, and private scratch notes stay in React component memory unless the citizen explicitly downloads a private `.json` draft or prints/downloads a masked `.txt` summary (which excludes private scratch notes).
- **Privacy-safe service gap summaries**: Ward counts `< 5` are suppressed (`Fewer than 5 (suppressed for privacy)`). Raw citizen descriptions are never exposed on public `GET` endpoints.
- **Server-side RBAC & audit trail**: Queue loading and review decisions verify an active Clerk session and `admin` `publicMetadata` role server-side, recording immutable entries in `auditTrail` and the board's auditable correction ledger.

## 5. Verification Commands

Run:

```bash
npx vitest run src/features/3838-water-supply-notice-tanker-board src/pages/WaterTankerTracker.test.jsx src/pages/WaterNoticesPage.test.jsx src/services/waterTankerService.test.js src/services/waterNoticeService.test.js src/data/waterTankerContract.test.js tests/water-tanker-reports.test.js src/components/admin/WaterTankerReviewQueue.test.jsx
npm run lint
npm run lint:security
npm run contracts:check
npm run build
```
