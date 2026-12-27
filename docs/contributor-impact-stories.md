# Contributor Impact Stories & Civic Outcomes Showcase

## Overview
Implemented for issue #6563, this showcase connects merged changes in **Civic Help Setu** to the relevant service area and user need while keeping evidence standards strict and attribution fair across contribution roles.

It is mounted on the Open Source Community page (`/open-source#impact-stories`) via `src/components/community/ContributorImpactStories.jsx`, powered by:
- `src/services/contributorImpactStoriesService.js` — schema, template, validation engine, filters, and correction request workflow helpers.
- `src/data/contributorImpactStories.js` — curated stories grounded in verified merged pull requests from Git history.
- `src/components/community/ContributorImpactStories.css` — mobile-first, accessible styling (`prefers-reduced-motion`, 44px touch targets, safe wrapping).

## Evidence & Claim Rules
1. **Verifiable project work link required:** Every story must reference a valid `https://github.com/GoldRay19/Civic-Help-Setu/...` pull request or commit URL.
2. **Potential benefits vs. measured outcomes:** Potential benefits describe *who may benefit* and remain labeled as unmeasured. Measured outcomes are stored separately in `measuredOutcomes`.
3. **Evidence required for quantitative claims:** Percentages, counts (citizens/users/requests/etc.), multipliers, and numeric deltas require a valid `evidenceUrl`, `evidenceType`, `sourceLabel`, and `verifiedAt` date inside `measuredOutcomes`.
4. **No unsupported impact claims:** Claims of citizen impact, service adoption, or government endorsement are rejected unless backed by matching evidence (`user-research`, `service-analytics`, or `official-record`).

## Impact Story Template (Markdown)

```markdown
## Impact Story: <Concise, factual title of merged change>

- **Story ID:** `story-pr-<number>`
- **Civic Domain:** <food-safety | social-welfare | health | education | accessibility | contributor-experience>
- **Service Area:** <Relevant Civic Help Setu service area or module>
- **Verifiable Project Work:** https://github.com/GoldRay19/Civic-Help-Setu/pull/<number> (commit `<short-sha>`)
- **Evidence Basis:** <Repository Merge & Diff | Automated Test Suite | User Study / Feedback | Usage Analytics | Official Government / Partner Record>

### User Need
<Concrete civic or contributor problem this change aims to address>

### What Changed
<Factual summary of what was added or changed in the merged PR>

### Who May Benefit & Potential Benefits (Unmeasured)
<Specific group who may benefit, stated carefully as potential>
- <Unmeasured expected benefit — do not state as a guaranteed or achieved outcome>

### Measured Outcomes (Evidence Required)
- None recorded yet. Do not claim citizen impact, service adoption, or government endorsement without evidence.

### Remaining Limitations
<Remaining gaps, unverified assumptions, jurisdictional limits, or follow-up work>

### Multi-Contributor Attribution
- **Author:** <Name (@handle)> — <Specific verifiable work performed>
- **Reviewer:** <Name (@handle)> — <Review or merge record>
- **Tester / QA:** <Name (@handle)> — <Tests or verification performed>
- **Designer / UX:** <Name (@handle)> — <UI/UX or accessibility design work>
- **Documentation:** <Name (@handle)> — <Docs, guides, or plain-language notes>
```

## Multi-Contributor Attribution
Attribution supports five distinct roles:
- `author`
- `reviewer`
- `tester`
- `designer`
- `documentation`

Roles without verifiable evidence in Git history are transparently shown as **"Not recorded — request attribution update"** instead of inventing names.

## Correction & Attribution Update Workflow
Contributors can click **Suggest correction or attribution update** on any story card to:
1. Choose a request type (`correction`, `attribution-update`, `evidence-update`, or `claim-review`).
2. Specify the contribution role and verifiable supporting link (required for attribution and evidence updates).
3. Save a local draft request (status: `pending-maintainer-review`) or withdraw it at any time.
4. Open a pre-filled GitHub issue targeting `https://github.com/GoldRay19/Civic-Help-Setu/issues/new` for maintainer review.
