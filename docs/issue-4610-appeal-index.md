# Education benefit appeals · #4610

Open /student-support/education-grievance-evidence. Filters run in memory and never use chronology entries. The page links to public originals without fetching or copying case files. External PDFs may identify parties.

## Editorial workflow

1. Maintain the catalogue in src/components/educationAppeals/index.js. Check the issuer, original URL, date, section or page, scope and subsequent notices. Keep a historical circular tied to its own session. Reserve supersession language for explicit replacement.
2. Use neutral titles and public docket numbers. Omit party names, IDs, contact details and personal narratives from every field including drafts. Drafts are in distributed source code. Automated pattern checks cannot detect all personal information.
3. A second human editor checks the summary against the original and confirms redaction in a reviewed PR. Append an approvals entry with id, author and reviewer aliases such as editor-alpha and editor-beta, ISO date, decision approve and a literal snapshot string. Generate that string by calling snapshot on the reviewed record once. Never compute approval snapshots dynamically. Changes invalidate the approval. Append reject to hide a lesson or withdraw to hide the record. Git history and repository permissions supply attribution and access control. Alias checks alone cannot authenticate reviewers.
4. Recheck before each academic session and when notices change. Run npm test -- src/components/educationAppeals src/pages/StudentEducationGrievanceEvidencePage.test.jsx.

## 2026-12-23 initial catalogue

UGC 2023 Gazette text via a college-hosted copy, DTU procedure via the indexed text of page 3 of its scanned notice, two UGC fee circulars and one Delhi High Court decision. DTU date follows the notification filename. Confirm it against the scan during human review. No human approvals recorded.
