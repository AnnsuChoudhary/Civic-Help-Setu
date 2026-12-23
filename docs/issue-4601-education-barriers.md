# Education accessibility reports (#4601)

Open /accessibility-conformance. The student panel shares only service, task and barrier codes with explicit consent. The local findings tracker below it has separate storage and roles. Its role selector grants no moderation privileges.

## Privacy and interpretation

POST /api/education-barriers rejects additional fields. No narrative, disability, account, location or attachment is needed. The client omits credentials and referrers. Manual notes stay in the page and should contain no personal details. The API increments a pending counter per group. It stores no individual report to identify or withdraw. GET returns only approved groups, rounded down to five, and projected status history. No direct client Firestore access is needed.

Repeat submissions can inflate counts. A report is a signal for review, never proof of a violation. Unknown portals and centres are broad categories and cannot receive a service-specific resolution. The owner links identify institutions, not complaint endpoints. Reports are not sent to them.

## Moderation runbook

Restrict the CLI and Firebase Admin credentials to authorised moderators. Keep Firestore client access denied for educationBarrierGroups. Check gateway and hosting logs for request capture before release. Use a staging database first.

```sh
node scripts/moderate-education-barriers.mjs list
node scripts/moderate-education-barriers.mjs publish ignou-reader-apply 7
node scripts/moderate-education-barriers.mjs working ignou-reader-apply 0
node scripts/moderate-education-barriers.mjs retest ignou-reader-apply 0
node scripts/moderate-education-barriers.mjs verified ignou-reader-apply 0
```

The last number is the expected pending count from list. Review the batch for anomalies and reproduce the task before publication. Use discard instead of publish for invalid batches. Each publication needs at least five pending reports. Reload if counts change. Commands after publication are independent decisions. Only record working or retest after checking a remediation update. Use verified after successful manual retesting, or reopened if the barrier recurs. Keep the supporting evidence and operator identity in a restricted review log. Public provenance consists of the UTC date and structured moderator decision. No automatic status inference or public notes.

## Manual review notes

Use the [W3C WCAG 2.2 recommendation](https://www.w3.org/TR/WCAG22/) for the following sample checks.

| Criterion | Task and expected observation |
| --- | --- |
| 2.1.1 | Complete the task without a pointer and operate every control. |
| 4.1.2 | With a screen reader, confirm control names, roles and changing states. |
| 1.2.2 | Compare prerecorded speech and meaningful sounds with caption content and timing. |
| 3.1.1 | Inspect the document language and confirm pronunciation with a speech tool. |
| 1.3.1 | Navigate document headings and confirm header associations in data tables. |

Record browser, assistive technology, task, expected behaviour, actual behaviour and retest date privately. The checks cover digital interactions only. Neither this sample nor automated testing establishes full conformance.

Run npm test -- src/components/educationBarriers api/_lib/handlers/education-barriers.test.js src/pages/AccessibilityConformanceTrackerPage.test.jsx
