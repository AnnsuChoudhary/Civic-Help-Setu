# Indian Student Foreign Credential Evaluation and Degree Recognition Planner

Issue: #4033

## Objective

Provide an official-source-backed civic support module and checklist for **Indian Student Foreign Credential Evaluation and Degree Recognition Planner** inside Civic-Help-Setu.

## Acceptance criteria

- Organise key steps, eligibility or readiness checks, and required documentation in plain language.
- Provide official government/regulator starting-point URLs with jurisdiction and verification metadata.
- Provide an interactive, session-only planning tool in `src/data/international-support/issue-4033-foreign-credential-evaluation-planner.js` auto-discovered by `InternationalSupportHub.jsx`.
- Include privacy rules prohibiting sensitive personal identifiers in URLs, logs, or analytics.

## Source & jurisdiction metadata

- Primary starting point: Association of Indian Universities (AIU) (https://www.aiu.ac.in/)
- Last verified: 2026-12-22
- Status: `active`

## Privacy & accessibility

Values entered in the interactive tool stay in the current page session only. Do not enter Aadhaar, passport numbers, bank account numbers, passwords, or medical records. Maintain keyboard accessibility, clear status announcements, and responsive layout.

## Automated testing

Verified with Vitest unit tests in `src/data/international-support/issue-4033-foreign-credential-evaluation-planner.test.jsx`.
