# Commit-Based Contributor Certificates

## Overview

The contributor recognition page at `/contributor-certificates` uses GitHub's public, paginated repository Contributors API. It displays human contributors, each contributor's commit contribution count, the total repository commit contributions, certificate tiers, and milestone badges.

The leaderboard refreshes when the page loads and when a visitor selects **Refresh GitHub data**. Counts are all-time repository-scoped records, not monthly or NSOC-only totals.

> **Scope notice:** Certificates and badges are community recognition for open-source contributions. They are not government-accredited qualifications, academic degrees, or employment certifications.

## What is counted

- GitHub's repository Contributors API `contributions` field is used as the contributor's commit contribution count.
- The repository total is the sum of the displayed human contributors' commit contribution counts.
- This is a repository-scoped commit metric. It does not include issues, discussions, reviews, or activity across a contributor's full GitHub profile.
- Pull requests are not used to calculate scores, tiers, or badges and are not displayed on the recognition page.
- Automated accounts such as `[bot]`, Dependabot, Renovate, GitHub Actions, and All Contributors are excluded.
- Contributors with zero reported commit contributions are not shown.
- The page shows a verified leaderboard only after all available contributor pages have been fetched successfully. If GitHub rate limits, a request fails, or the pagination safety limit is reached, returned records are marked partial and are not treated as confirmed certificate eligibility.

## Certificate criteria

| Repository commit contributions | Recognition tier | Certificate title |
| :---: | :--- | :--- |
| 1–2 | First Contribution | Contributor Certificate |
| 3–4 | Community Builder | Community Builder Certificate |
| 5–9 | Core Contributor | Core Contributor Certificate |
| 10+ | Project Champion | Project Champion Certificate |

The highest tier whose minimum threshold has been reached is displayed for each contributor.

## Automatic milestone badges

| Commit contributions | Badge |
| :---: | :--- |
| 1 | First Commit |
| 3 | Rising Contributor |
| 5 | Civic Builder |
| 10 | Project Champion |
| 20 | Community Steward |

Badges accumulate as the contributor reaches each threshold.

## Repository owner acknowledgement

The page displays the signature-style acknowledgement **Esha Jha — Repository Owner, Civic Help Setu**. This is a visual acknowledgement on the page, not a cryptographic or legally verified signature.

## Data source and implementation

- Repository: [GoldRay19/Civic-Help-Setu](https://github.com/GoldRay19/Civic-Help-Setu)
- Data service: `src/services/githubContributorsService.js` — `fetchAllContributorsPaginated()`
- Page: `src/pages/ContributorCertificatesPage.jsx`
- Styles: `src/pages/ContributorCertificatesPage.css`

GitHub's public API rate limits and pagination availability can delay or temporarily prevent a complete refresh. The page must not silently substitute sample accounts or partial API results for verified repository totals.

The public certificate verification route remains available at `/verify-certificate`. Appearing as eligible on the leaderboard is not, by itself, proof that a certificate has already been formally issued.
