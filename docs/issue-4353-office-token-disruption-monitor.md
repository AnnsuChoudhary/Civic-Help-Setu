# Public Office Appointment Token and Counter Service Disruption Monitor (#4353)

## 1. Existing Codebase Review (Gap Analysis)
Before implementing #4353, the existing Civic Help Setu codebase was reviewed:
- `OfficeServiceHoursWorkspace` (`#2843`, `/office-service-hours`): tracks static weekly opening hours and municipal holidays, without appointment/token modes, multi-tier authority provenance, counter disruption monitoring, private evidence uploads, or structured escalation checklists.
- `CounterAppointmentWorkspace` (`#2844`, `/counter-appointments`): local slot booking simulator rather than primary-source notice monitoring or disruption reporting.
- `OfficeQueueObservatoryWorkspace` (`#1411/#1715`, `/office-queue-observatory`): ephemeral 60-minute crowd wait-time board rather than versioned primary-source timing/token rules with review intervals, conflict/stale resolution, appeals, or evidence attachments.
- `QueueTokenFairnessFeedbackPage` (`#3589`, `/queue-feedback`): anonymous one-shot fairness feedback survey.
- `ServiceAppointmentHeatmapPage` (`/service-appointment-heatmap`): slot availability calendar view.

None of those features cover the end-to-end scope of #4353.

## 2. Target Audiences, Permissions, Journey States & Non-Goals
- **Audiences**:
  1. Residents and caregivers verifying office timings, token windows, appointment rules, and active counter disruptions before visiting.
  2. Visitors logging repeated counter disruptions with optional private evidence files.
  3. Jurisdiction-scoped moderators/administrators verifying primary sources, resolving conflicts/appeals, and retiring stale notices.
- **Permissions**:
  - Public/unauthenticated & `citizen`: read published records, filter/export checklists & evidence indexes without registration, submit rate-limited PII-checked disruption signals and corrections/appeals, save private drafts/evidence scoped strictly to their own workspace/account.
  - `admin` / `reviewer` (verified via Clerk `publicMetadata` + jurisdiction scope): ingest sources, transition review states (`pending` -> `approved` | `correction_needed` | `rejected` -> `retired`), resolve appeals, inspect PII-scrubbed audit log.
- **Journey States**: `loading` -> `ready` / `empty` / `offline` / `partial` / `failure` -> filter/inspect -> optional private disruption log + evidence strip -> editable summary + mandatory confirmation review -> export/print or external official portal handoff.
- **Explicit Non-Goals**: No automated token booking, no restricted portal scraping, no claim of official government portal submission, and no public publication of personal identifiers or unverified allegations.

## 3. Authority Levels, Provenance & Review Intervals
Supports `central` (14d default), `state` (14d), `district` (7d), `municipal` (7d), and `institutional` (30d) authorities. Every source captures `sourceName`, `authority`, `authorityLevel`, `jurisdiction`, `url`, `issueDate`, `lastCheckedAt`, and `reviewIntervalDays`. Records with unresolved conflicts cannot transition to `approved` without an explicit resolution note.

## 4. Privacy, Evidence Stripping & Residual Risks
- Public views use `toPublicMonitorRecord` and `toPublicDisruptionSummary` (zero reporter IDs, raw allegation text, or file references).
- Uploaded evidence allows `.txt`, `.png`, `.jpg/.jpeg`, `.pdf` up to 2 MB; rejects HTML/SVG/spoofed magic bytes.
- `.txt` strips BOM/control chars/markup; `.png` strips non-critical chunks (`tEXt`, `iTXt`, `zTXt`, `eXIf`, `tIME`); `.jpg/.jpeg` strips `APP1`-`APP15` and `COM` EXIF/GPS segments; filenames are replaced with content-hash synthetic names.
- **Residual Risk**: Client-side PDF handling verifies `%PDF-` header and discards the filename, but internal PDF `/Info` or XMP streams are not rewritten in browser-only mode. This residual risk is disclosed both in UI and docs.

## 5. Safe Schema Migration & Rollback Plan
- Schema version `1.0.0` (`SUPPORTED_SCHEMA_VERSIONS: ['0.9.0', '1.0.0']`).
- `migrateMonitorState` upcasts `0.9.0` records non-destructively (backfilling `reviewState` and `missingFields`).
- `rollbackMonitorState(state, '0.9.0')` cleanly strips `1.0.0`-only derived fields (`missingFields`) and restores `schemaVersion: '0.9.0'` without deleting core records or audit history.

## 6. Acceptance Metrics
- **Accuracy**: 100% of seeded primary records carry authority, URL, issueDate, lastCheckedAt, reviewIntervalDays, and explicit separation of binding requirements vs explanatory notes vs unverified reports.
- **Security**: Server-side Clerk RBAC, jurisdiction enforcement, CSRF/Origin checks, rate limiting (`429`), duplicate suppression (`409`), PII scrubbing, and zero cross-account draft leakage.
- **Accessibility**: Semantic landmarks, keyboard tablist navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), visible focus outlines, `>= 44px` touch targets, `aria-live` status updates, and print/responsive layout rules.
- **Performance**: Low-bandwidth mode toggle, local offline fallback, zero heavy media dependencies.

## 7. Manual QA Checklist
1. Open `/office-token-monitor` logged out -> verify all 5 authority levels render, stale/conflict/missing-field warnings show, and export buttons work after checking the review confirmation box.
2. Filter by authority level, jurisdiction, date, status, and sort order -> verify match reasons and ordering banner update; click `Reset all filters` -> verify full list restores.
3. Open `Report Disruption (Private)` -> enter a phone number -> verify real-time PII block prevents submission; upload an invalid `.html` or spoofed `.png` -> verify rejection; upload a `.txt` -> verify sanitized name and metadata-strip notice appear.
4. Open `Checklist & Summary` -> verify `Copy Summary` / `Export` / `Print` remain disabled until the review confirmation checkbox is checked, and exported text contains source URL, issue date, last checked date, and non-submission disclaimer.
5. Sign in as `admin` vs `citizen` -> verify moderation controls and `/api/office-token-disruption-monitor/review-queue` reject citizens (`403`), block approving unresolved conflict records (`409`), and record audit entries on valid transitions.
