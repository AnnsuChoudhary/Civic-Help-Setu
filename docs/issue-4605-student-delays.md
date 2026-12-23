# Student service timelines · #4605

Open Student Support → Education grievance evidence. Select a specific service, confirm the scope, enter your dates and check the office notice. The dashboard makes no eligibility or breach determination.

## Source audit

The initial catalogue was checked 23 December 2026. Each service in src/components/studentDelays/standards.js links to its official material. The IIT Kanpur order is limited to FARE Fellows. The DU schedule is historical. The UGC estimate assumes calendar days only when the student confirms that the cited refund policy applies. The NMMSS Level 1 schedule retains the October 1 and October 31 notices. The latter moved the indexed cutoff from November 15 to November 30. Keep versions in publication order, append revised cutoffs and test both sides of the change. Use separate service IDs for changed duration rules to preserve prior estimates.

Comparisons use the current civil date in India and exclude the receipt day. Working days exclude weekends and user-confirmed gazetted holidays. Fixed cutoffs are compared by date without estimating individual processing times. Blank, incomplete and exceptional states withhold a duration comparison. No pause length is assumed.

## Privacy and moderated publication

One browser-local record is saved only on request. It persists until cleared or replaced. No automatic reporting, remote persistence or identifiers. The dashboard is excluded from printing. Students should avoid shared devices.

Public counts are an editorial import. Moderators must validate scope, deduplicate reports and independently check privacy in the private intake system. Keep the decision log and raw evidence outside the repository. Use only random 32-character lowercase hexadecimal report IDs, service, decision and privacyChecked. Never use student identifiers. Generate a candidate release locally with the following command from the repository root.

```sh
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {publicCounts} from './src/components/studentDelays/standards.js'; console.log(JSON.stringify(publicCounts(JSON.parse(readFileSync(0,'utf8')))))" < /private/path/reviewed.json
```

Review the aggregate for disclosure risk across releases before updating totals.json through code review. Only approved, privacy-checked rows count. Groups below five are suppressed and larger counts rounded down to multiples of five. This is a local privacy design choice. No initial public reports were supplied. No public report submission form or live moderation backend is included.

Run npm test -- src/components/studentDelays src/pages/StudentEducationGrievanceEvidencePage.test.jsx.
