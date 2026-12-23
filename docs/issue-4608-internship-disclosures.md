# Internship disclosures · #4608

Open /internship-work-hours-safety. The two host columns distinguish internship notices from institutional services. Availability for individual interns needs confirmation. The IIST summer notice is separate from year-round internships. A missing field means no statement was found in the reviewed notice. The student checklist is held in the page only.

## Sources checked 2026-12-23

- IIT Hyderabad — [SURE 2026](https://iith.ac.in/news/2026/03/10/Summer-Undergraduate-Research-Exposure/), [Inclusive Study Centre](https://library.iith.ac.in/isc/) and [Internal Committee](https://icc.iith.ac.in/).
- IIST — [Summer internships](https://www.iist.ac.in/summer-internship) and [Ombudsperson](https://iist.ac.in/ombudsperson).

Recheck each excerpt and its applicability when a new cycle opens. Maintain the initial sources and host domains in data.js. Store subsequent decisions through the review workflow. No automated scraping or safety scores.

## Server and moderation

Configure CLERK_SECRET_KEY, FIREBASE_SERVICE_ACCOUNT and a stable INTERNSHIP_REVIEW_SECRET of at least 32 characters. After confirming representation through an independent published institutional channel, a Clerk administrator sets privateMetadata.internshipHost to iith or iist. Remove this grant when representation ends. A different account with publicMetadata.role admin reviews on the same page.

GET /api/internship-disclosures returns approved changes. Only administrators see the pending queue. POST uses a Clerk bearer session and the current revision. Submit field, scope, quote and a public HTTPS URL on the assigned host domain with action submit. Reviewers send target and action reject, replace or conflict. Refresh after conflicts. Compare original wording, date, scope and the absence of private details before approving. Never publish allegations or personal contacts. Pattern checks cannot detect all identifiers. A conflict keeps both statements. A replacement keeps earlier material in history.

Firestore internshipDisclosures/history-v1 uses a transaction and pseudonymous actor keys. One pending record per host and field. Submissions pause at 480 events with space for decisions through 500. Arrange restricted archival before that limit. Rejected excerpts remain server-side for audit. Restrict access and review retention under deployment policy. No analytics events or student answers are sent by the portal.

Run npm test -- src/components/internshipDisclosures api/_lib/handlers/internship-disclosures.test.js and npm run build. Validate live roles and Firestore in staging. The shared dispatcher must load successfully for corrections to work.
