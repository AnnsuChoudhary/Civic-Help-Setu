# Contributor Recognition Nomination and Peer Appreciation Workflow

## Overview
Issue #6564 introduces a fair, human-reviewed nomination workflow so eligible community members can appreciate peers for meaningful contributions that automated metrics (such as commit counts or PR volume) often overlook.

The workflow is intentionally built around **qualitative evidence, respectful review, privacy-by-default publication, and anti-pressure safeguards**. It never creates popularity votes, public rankings, or public shaming of unsuccessful nominees.

---

## Recognition Categories & Review Criteria

| Category ID | Title | What It Recognizes | Review Criteria |
| :--- | :--- | :--- | :--- |
| `MENTORSHIP_ONBOARDING` | Mentorship & Onboarding | Guiding newcomers through setup, first PRs, issue reproduction, or respectful code feedback. | Names a concrete interaction or artifact; shows patience, clarity, and welcoming tone. |
| `QUIET_INFRASTRUCTURE` | Quiet Infrastructure | Maintenance, triage, flaking-test fixes, dependency hygiene, or tooling work that keeps the project healthy. | Points to a specific fix, review, or maintenance effort with clear community impact. |
| `ACCESSIBILITY_CARE` | Accessibility & Inclusion | WCAG improvements, keyboard/screen-reader care, plain-language edits, or multilingual support. | Describes the barrier addressed and how the work improved access for real users. |
| `CIVIC_DATA_STEWARDSHIP` | Civic Data Stewardship | Careful source verification, official portal checks, outdated-record flags, or schema accuracy. | References verified civic data work grounded in official sources. |
| `COMMUNITY_SUPPORT` | Community Support & Triage | Reproducing bugs, answering questions, de-escalating threads, or helping coordinate releases. | Cites specific helpful support that saved others time or strengthened trust. |
| `DOCUMENTATION_CLARITY` | Documentation & Clarity | Clear guides, diagrams, troubleshooting notes, or concise onboarding docs. | Explains what became easier to understand and links to the doc/thread when available. |

---

## Nomination Requirements (No Popularity Votes)

Every nomination requires:
1. **Eligible nominator**: Authenticated, non-anonymous community member not suspended from nominating.
2. **Nominee handle**: Valid GitHub-style handle (normalized lowercase, self-nomination blocked).
3. **Category**: One of the six defined categories above.
4. **Specific contribution example**: Concrete description or reference (20–500 chars), such as a PR, issue, review thread, guide, or mentoring moment.
5. **Short explanation**: Qualitative rationale explaining *why* the contribution mattered (30–800 chars).
6. **Optional evidence URL**: Must use `https://` when provided.

Explicitly forbidden:
- Vote totals, upvotes, endorsement counters, popularity scores, or ranking positions.
- Personal identifying information (Aadhaar, PAN, mobile numbers, personal email addresses, voter IDs, passport numbers).
- Self-nominations.

---

## Maintainer Review Queue & Conflict-of-Interest Guidance

Only authenticated maintainers (`role === 'admin'`) may access the review queue, record decisions, review confidential reports, or read the audit log.

### Conflict-of-Interest (COI) Policy
Before recording any decision, a reviewer must confirm they have no conflict of interest:
1. **No self-review**: Maintainers cannot review a nomination where they are the nominee.
2. **No nominating-party review**: Maintainers cannot review a nomination they submitted.
3. **Disclose close ties**: Maintainers who are direct teammates, co-authors on the exact contribution, relatives, or in a supervisory/financial relationship with the nominee or nominator must **recuse themselves** (`recuseNomination`) so another maintainer can review.
4. **Decision notes required**: Every `approved`, `declined`, or `needs_more_info` action requires written decision notes (15–1000 chars) explaining the rationale.

---

## Lifecycle States & Respectful Notifications

```mermaid
flowchart TD
    A["submitted"] --> B["needs_more_info"]
    B -->|"Nominator responds"| A
    A --> C["approved"]
    A --> D["declined (private)"]
    A --> E["withdrawn (private)"]
    B --> E
    C -->|"Recipient chooses public or anonymous_public"| F["published"]
    C -->|"Recipient chooses private or pending_consent"| G["private appreciation only"]
    F -->|"Recipient opts out"| G
```

### Notification Rules
- Status changes (`submitted`, `needs_more_info`, `resubmitted`, `approved`, `declined`, `published`, `unpublished`, `reported`) generate respectful, non-punitive notification records.
- **No shaming**: Declined nominations never send discouraging or public notices. Only constructive, private guidance is emitted to the nominator when their notification preference allows it.
- **User preference enforcement**: Each member controls:
  - `enabled` (master switch)
  - `events.needs_more_info`
  - `events.approved`
  - `events.declined`
  - `events.published`
  - `events.reported`
  - `respectfulDigest` (batch non-urgent notices)

---

## Recipient Visibility & Publication Privacy

Publication is **privacy-by-default**: an approved nomination is **never** published automatically.

| Visibility Preference | Public Wall Behavior |
| :--- | :--- |
| `pending_consent` (default) | Hidden from public wall; awaits recipient choice. |
| `private` | Never published; recipient can still view appreciation privately. |
| `anonymous_public` | Published with category, appreciation note, and approval date — **no nominee handle or identity**. |
| `public` | Published with nominee handle, category, appreciation note, and approval date — **no vote totals, no ranks, no nominator identity unless explicitly separate**. |

Recipients may change their visibility preference or withdraw publication at any time; opting out immediately removes the item from the public wall and records an audit entry.

---

## Nomination Limits, Anti-Pressure Safeguards & Reporting

To prevent repeated nominations from becoming a pressure or spam mechanism:
- **Duplicate active block**: A nominator cannot hold two active (`submitted` or `needs_more_info`) nominations for the same nominee and category.
- **Per-pair cooldown**: After a nomination is `approved` or `declined`, the same nominator must wait **30 days** before nominating the same nominee in the same category again.
- **Rolling nominator limit**: Each nominator may submit at most **5 nominations per 30 days**.
- **Per-nominee pause**: Any contributor can set `acceptNominations: false` to respectfully pause incoming nominations without public notice or shaming.
- **Confidential reporting**: Authenticated members or recipients can report a nomination for `PRESSURE_OR_HARASSMENT`, `SPAM_OR_DUPLICATE`, `CONFLICT_OF_INTEREST`, `INACCURATE_EXAMPLE`, or `PRIVACY_CONCERN`. Reported nominations are flagged for maintainer review with zero public exposure.

---

## Audit Trail

Every state transition, COI recusal, decision note, visibility change, publication toggle, report, and moderation resolution appends an immutable record to the audit log containing:
- `auditId` (`rec_audit_<timestamp>_<entropy>`)
- `action`
- `nominationId` (when applicable)
- `actorId` and `actorRole`
- `summary` / `decisionNotes` (PII-checked)
- `previousState` / `nextState`
- `timestamp`

---

## API Reference

Mounted at `/api/contributor-recognition-nominations` (responses include `Cache-Control: no-store` and never enter shared cache):

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/contributor-recognition-nominations` | Public | Categories, review criteria, limits, and consented public recognitions (no vote counts, no rankings, no declined nominees). |
| `GET` | `/api/contributor-recognition-nominations/my` | Member | Caller's submitted nominations, received approved appreciations, privacy preferences, notification preferences, and notifications. |
| `POST` | `/api/contributor-recognition-nominations` | Member | Submit a new peer nomination. |
| `POST` | `/api/contributor-recognition-nominations/:id/respond` | Nominator | Supply requested information for a `needs_more_info` nomination. |
| `POST` | `/api/contributor-recognition-nominations/:id/withdraw` | Nominator | Withdraw an active nomination. |
| `POST` | `/api/contributor-recognition-nominations/:id/report` | Member | Submit a confidential report on a nomination. |
| `PATCH` | `/api/contributor-recognition-nominations/preferences` | Member | Update recipient visibility preference, `acceptNominations`, and notification preferences. |
| `GET` | `/api/contributor-recognition-nominations/review-queue` | Maintainer | Filterable review queue, reports, and COI guidance. |
| `POST` | `/api/contributor-recognition-nominations/:id/recuse` | Maintainer | Declare a conflict of interest and recuse from reviewing a nomination. |
| `POST` | `/api/contributor-recognition-nominations/:id/decision` | Maintainer | Record `approved`, `declined`, or `needs_more_info` with COI confirmation and required decision notes. |
| `POST` | `/api/contributor-recognition-nominations/reports/:reportId/resolve` | Maintainer | Resolve a confidential report with documented moderation notes. |
| `GET` | `/api/contributor-recognition-nominations/audit-log` | Maintainer | Inspect the immutable audit trail. |

---

## Verification

```bash
npx vitest run \
  src/services/contributorRecognitionNominationService.test.js \
  api/_lib/handlers/contributor-recognition-nominations.test.js \
  src/components/community/ContributorRecognitionNomination.test.jsx
```
