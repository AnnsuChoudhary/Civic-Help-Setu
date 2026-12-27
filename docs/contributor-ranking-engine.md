# Transparent Multi-Signal Contributor Ranking Engine (#6559)

## Overview & Fairness Principles

Civic Help Setu connects verified public project activity to explainable, fair, and inclusive contributor recognition.

- **Not raw commits alone:** Rankings never rely on raw commit count alone. Code and non-code contributions are recognized side by side.
- **Not a measure of personal worth:** Ranks are a lightweight recognition snapshot of verifiable public activity — they do **not** imply a contributor's personal worth or the quality of all their work.
- **Configurable single source of truth:** All categories, weights, cycle caps, tier thresholds, review rules, tie-breaking rules, exclusion statuses, and transparency statements live in [`src/data/contributorRankingConfig.js`](../src/data/contributorRankingConfig.js) (`v2.0.0`). UI components read from this config instead of hard-coding thresholds.

---

## Recognized Contribution Categories (9 Types)

| Category ID | Label | Type | Base Weight | Cycle Cap | Review Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `merged_code` | Merged Code | Code | +20 pts (`feature: 25`, `bugfix: 18`, `refactor: 16`, `chore: 10`) | Uncapped | Merged into default branch after maintainer review |
| `issue_resolution` | Issue Resolution | Non-code | +10 pts | 60 pts | Confirmed reproduction, clarification, or linked resolution |
| `documentation` | Documentation | Non-code | +12 pts | 60 pts | Substantive guides, docs, or translations; capped to curb micro-edit churn |
| `testing` | Testing & QA | Code | +15 pts | Uncapped | Unit, integration, regression, or QA tests verifying real behavior |
| `accessibility` | Accessibility | Non-code | +18 pts | Uncapped | Verified WCAG AA, ARIA, keyboard, or screen-reader fixes |
| `design` | Design & UX | Non-code | +16 pts | 80 pts | Public design specs, Figma prototypes, or approved UI/UX work |
| `research` | Research & Verification | Non-code | +15 pts | 75 pts | Official government portal/fee/policy verification with cited sources |
| `reviews` | Reviews & Critique | Non-code | +8 pts | 80 pts | Substantive inline feedback (excludes generic "LGTM" / "+1" / short comments) |
| `community_support` | Community Support | Non-code | +10 pts | 60 pts | Mentoring, onboarding, and helpful discussion/triage support |

---

## Exclusion & Documented Exception Rules

The following items are **excluded from qualifying totals** unless a maintainer records a documented exception:

- `spam` / invalid submissions
- `duplicate` work
- `abandoned` pull requests or stale issues
- `unmerged` or reverted changes
- `removed` upstream GitHub records
- `bot` / automated accounts (`[bot]`, `dependabot`, `renovate`, `github-actions`, `allcontributors`, `codecov`)
- Raw commit-only records (`sourceType: 'commit'`)
- Low-signal review comments shorter than 15 characters or matching generic patterns (`"LGTM"`, `"+1"`, `"looks good"`, `"approved"`, `"thanks"`)

**Documented exceptions** must record:
- `approvedBy` (maintainer/admin handle)
- `reason` (plain-language justification)
- optional `documentedUrl` (public HTTPS reference link)

When upstream GitHub data changes or is deleted after an exception or attribution lock was applied, reconciliation preserves the historical decision and flags `needsReview: true` for maintainer review.

---

## Progressive Recognition Tiers

| Tier ID | Label | Minimum Score | Certificate Issued |
| :--- | :--- | :--- | :--- |
| `INITIATE` | Initiate | 0 pts | Entry tier (no certificate) |
| `APPRENTICE` | Apprentice | 30 pts | Apprentice Contributor Certificate |
| `BUILDER` | Builder | 75 pts | Civic Builder Certificate |
| `CORE_STEWARD` | Core Steward | 150 pts | Core Steward Certificate |
| `FELLOW` | Fellow | 300 pts | Civic Help Setu Fellow Certificate |

---

## Tie-Handling Rules (Plain Language)

1. **Higher qualifying score** across all 9 categories.
2. **Broader contribution diversity** (number of distinct qualifying categories).
3. **More verified qualifying events** (excluding spam, duplicates, and raw commits).
4. **Earlier milestone completion** (earliest timestamp reaching the current tier threshold).
5. **Alphabetical handle** (case-insensitive deterministic fallback). Exact score ties are always visibly labeled as tied along with the tie-break rule used.

---

## Personal Progress, Attribution Reports & Maintainer Governance

- Contributors can inspect their qualifying activity, excluded activity (with reasons), next milestone progress, suggested diverse ways to advance, and badge/certificate history in `ContributorRecognitionDashboard`.
- Any contributor can submit an attribution error report with an optional public HTTPS evidence link.
- **Permission control:** Manual score adjustments, attribution corrections, documented exceptions, edge-case resolutions, and audit trail inspection require `maintainer` or `admin` role (`ContributionGovernanceStore`).
- **Mandatory reason & immutable audit trail:** Every maintainer action requires a clear reason (≥ 5 chars) and appends a frozen before/after audit record.

---

## Periodic & Annual Recaps

- `generatePeriodicRecap()` produces privacy-safe annual/quarterly/monthly summaries celebrating diverse code and non-code categories with links to public work.
- Private fields (`email`, `privateNotes`, `ip`, `token`, etc.) and embedded email addresses are stripped automatically.
- Recaps never expose penalties, spam lists, revocations, or public demotions/shaming.
- `formatRecapMarkdown()` exports shareable Markdown recaps.

---

## Data Limitations

- GitHub API rate limits and pagination windows may temporarily delay recent activity.
- Offline mentorship, private security reports, community calls, and external research are not automatically visible to GitHub ingestion and may require maintainer attribution.
- Edited, reverted, or deleted GitHub records are reconciled on the next recalculation cycle; previously issued awards keep immutable revocation tombstones if reversed.
- Automated bot accounts are excluded from rankings and recognition awards.

---

## Backward Compatibility & Verification

Legacy exports (`SCORING_WEIGHTS`, `CONTRIBUTOR_TIERS`, `isBotAccount`, `resolveContributorTier`, `calculateContributorScore`, `ContributorRankingEngine`) remain intact for existing callers.

Run tests:
```bash
npx vitest run src/services/contributorRankingService.test.js src/services/contributorActivityService.test.js src/services/contributorBadgeService.test.js src/components/community/ContributorRecognitionDashboard.test.jsx
```
