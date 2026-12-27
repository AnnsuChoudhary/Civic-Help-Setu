# GitHub-Merged-PR Contributor Certificates

## Overview

The contributor recognition page at `/contributor-certificates` reads the repository's public, paginated GitHub pull-request history and calculates each human contributor's recognition from pull requests that were actually merged into `main` (or the repository's default branch).

The leaderboard and badge progress are refreshed from GitHub when the page loads and when a visitor selects **Refresh GitHub data**. It is an all-time repository total, not a monthly or NSOC-only count.

> **Scope notice:** Certificates and badges are community recognition for open-source contributions. They are not government-accredited qualifications, academic degrees, or employment certifications.

## Certificate criteria

| Merged pull requests | Recognition tier | Certificate title |
| :---: | :--- | :--- |
| 1–2 | First Contribution | Contributor Certificate |
| 3–4 | Community Builder | Community Builder Certificate |
| 5–9 | Core Contributor | Core Contributor Certificate |
| 10+ | Project Champion | Project Champion Certificate |

The highest tier whose minimum threshold has been reached is displayed for each contributor. The total is based on distinct merged PR numbers attributed to that GitHub username.

## Automatic milestone badges

| Milestone | Badge |
| :---: | :--- |
| 1 merged PR | First Merge |
| 3 merged PRs | Rising Contributor |
| 5 merged PRs | Civic Builder |
| 10 merged PRs | Project Champion |
| 20 merged PRs | Community Steward |

Badges accumulate; reaching a later milestone does not remove earlier badges.

## Inclusion and exclusion rules

- A PR counts only when GitHub reports a non-null `merged_at` timestamp.
- Open PRs, closed-but-unmerged PRs, and issue counts do not count toward these PR-based tiers.
- Automated accounts such as `[bot]`, Dependabot, Renovate, GitHub Actions, All Contributors, and Codecov are excluded.
- Each PR number is counted once, even if GitHub pagination returns a duplicate record.
- The public GitHub username is the contributor identity. The page does not infer legal names, email addresses, or private activity.
- The page shows a verified leaderboard only after all available pages have been fetched successfully. If GitHub rate limits, the request fails, or the pagination safety limit is reached, the page labels returned records as partial and does not present them as confirmed certificate eligibility.
- Reverted, removed, or disputed contributions may require maintainer review before a formal certificate is issued.

## Data source and implementation

- Repository: [`GoldRay19/Civic-Help-Setu`](https://github.com/GoldRay19/Civic-Help-Setu)
- Data service: `src/services/githubContributorsService.js` — `fetchAllMergedPullRequests()`
- Page: `src/pages/ContributorCertificatesPage.jsx`
- Styles: `src/pages/ContributorCertificatesPage.css`

The GitHub API is public and unauthenticated in the browser. Its rate limits and pagination availability can delay or temporarily prevent a complete refresh. The page must not silently substitute synthetic sample accounts or partial API results for verified repository totals.

## Verification

Check the live merged PR list at:

[`https://github.com/GoldRay19/Civic-Help-Setu/pulls?q=is%3Apr+is%3Amerged`](https://github.com/GoldRay19/Civic-Help-Setu/pulls?q=is%3Apr+is%3Amerged)

The public certificate verification route remains available at `/verify-certificate`. A contributor appearing as eligible on the leaderboard is not, by itself, proof that a certificate has already been formally issued.
