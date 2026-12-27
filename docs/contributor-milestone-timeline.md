# Contributor Milestone Timeline and Personal Achievement Journey (#6562)

## Overview
Provides contributors with a chronological, verifiable timeline of meaningful moments in their Civic Help Setu journey — such as first contribution, first merged pull request, first code review, major release participation, earned evidence-backed badges, and maintainer-confirmed recognition — without inventing milestones for empty or partially available histories.

## Files Added / Updated
- `src/services/contributorMilestoneTimelineService.js` — pure domain engine for identity resolution, deduplication, ordering, corrections/retractions, date filtering, privacy enforcement, completeness reporting, and shareable summaries.
- `src/services/contributorMilestoneTimelineService.test.js` — unit tests covering ordering, duplicates, delayed webhooks, corrections, retractions, renamed GitHub accounts, deleted/inaccessible records, badge ledger integration, privacy preferences, date filters, and empty/partial states.
- `src/components/community/ContributorMilestoneTimeline.jsx` — accessible, responsive timeline UI with compact/expanded modes, sort toggle, date presets & custom ranges, owner privacy controls, public preview, and shareable summary panel.
- `src/components/community/ContributorMilestoneTimeline.css` — styling aligned with the Open Source hub palette, responsive breakpoints, focus-visible indicators, and `prefers-reduced-motion` support.
- `src/components/community/ContributorMilestoneTimeline.test.jsx` — SSR and interactive React Testing Library tests.
- `src/pages/OpenSource.jsx` — mounts the `#milestone-timeline` section on `/open-source`.

## Key Guarantees
1. **Deduplication & Deterministic Ordering**: Computes canonical keys per contributor across paginated API responses and delayed/replayed webhooks (`idempotencyKey`, `canonicalKey`, `badgeId`, singleton `first_*` types, `externalId`, `prNumber`, `reviewId`, `releaseTag`, `commitSha`, `id`). Orders deterministically by timestamp, milestone type rank, sequence, and canonical key.
2. **Verification & Source Transparency**: Every milestone explicitly identifies both its source (e.g. `GitHub Pull Request`, `Badge Ledger`, `Maintainer Record`) and its verification status (`Automatically verified` vs. `Maintainer-confirmed`). Integrates directly with `ContributorBadgeLedger` records from `src/services/contributorBadgeService.js`.
3. **Corrections & Retractions**: Explicit corrections increment `revision`, preserve the previous snapshot in `correctionHistory`, and surface a maintainer/system correction note. Retracted records are excluded cleanly without placeholder entries.
4. **Renamed Accounts & Unavailable Records**: Resolves renamed GitHub handles via stable immutable `accountId` and alias history, annotating historical entries (`Recorded under @old-handle`). Deleted or inaccessible records clear external URLs, block unsafe URL schemes (`javascript:`, `data:`), and explain why links are unavailable.
5. **Privacy Controls**: Contributors can hide individual events or switch their entire timeline between `Public` and `Private`. Public views redact private timelines completely (including counts and alias history) and exclude hidden events from both UI and shareable summaries.
6. **Honest Empty & Partial Histories**: When no verified milestones are available or upstream sources fail/rate-limit, clear explanations are shown without fabricating accomplishments.

## Running Tests
```bash
npx vitest run src/services/contributorMilestoneTimelineService.test.js src/components/community/ContributorMilestoneTimeline.test.jsx
```
