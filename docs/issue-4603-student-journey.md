# Student journey reporting (#4603)

The fee reimbursement guide offers one voluntary report per explicit consent. Reading counts requires no contribution. Uncheck to discard a draft. Successful and failed requests reset consent. No automatic events, persistent browser identifiers, offline queue or free text. Global Privacy Control disables contributions. A submitted increment cannot be linked back for withdrawal.

## Data flow and interpretation

POST /api/student-journey accepts only consent true and four enumerations in src/components/studentJourney/metrics.js. Never extend this schema with student attributes, identifiers, documents or precise locations. The browser omits credentials and referrers. The handler bypasses replay and cache storage and increments a Firestore map in a transaction. One Admin-only studentJourneyWeeks document per UTC Monday holds counts and expiresAt. No event records or client timestamps are written.

GET reads the three previous complete weeks. Each service, broad region, stage and event combination independently needs ten reports. Round down to five and withhold totals and partial weeks to limit subtraction attacks. Ten is a publication policy for reports, not a guarantee of ten people or formal anonymity. Small cohorts are underrepresented. Repeat submissions, selection bias, connectivity and manipulation can distort counts. Never infer conversion, eligibility, unique users, agency performance or a missed deadline. Review repeated difficulty or stopping signals for guide improvements separately from reported office waits.

## Release and audit checklist

- Deployment maintainers must configure Firebase Admin and deploy firebase/firestore.indexes.json. Verify TTL is active for studentJourneyWeeks.expiresAt and direct client access is denied. Expiry is Monday plus 28 days. Reads exclude expired weeks immediately. Requests also sweep expired documents. Background TTL deletion is asynchronous.
- Verify hosting, gateway, tracing and backup settings separately. Infrastructure may process IP addresses. Disable request body capture, identity enrichment and analytics replay on this endpoint. Never join counts to access logs.
- Before rollout and after schema changes, run the tests below. In staging submit synthetic reports, inspect stored keys, check suppression at nine, publication after week close, expiry and physical deletion. Record deployment revision, reviewer, UTC date and pass/fail in the release review without payloads. Monitor contention on the weekly document before scaling.
- Any change to dimensions, retention or thresholds needs a privacy review. Avoid publishing overlapping releases that expose suppressed cells.

```sh
npm test -- src/components/studentJourney api/_lib/handlers/student-journey.test.js src/pages/StudentFeeReimbursementGuidePage.test.jsx
```
