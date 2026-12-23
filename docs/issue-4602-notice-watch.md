# Internship notice monitoring (#4602)

The student calendar at `/student-support/public-internship-calendar` shows the exact links in `src/components/noticeWatch/sources.json`. The initial coverage is the MEA portal, DRDO vacancies listing and one NITI Aayog guidelines PDF. A programme page is not proof that applications are open. Link checks are local and never fetch pasted addresses. Once a reviewed version exists, students can compare a saved copy locally against published SHA-256 hashes.

## Operator runbook

Use a dedicated persistent account on one machine with Node 22.12+ and dev dependencies. The operator and programme reviewer must confirm permission for automated retrieval, archival and publication of summaries for each source. Record the terms URL, decision, limits, reviewer and date in the deployment review. Keep checks disabled if permission is uncertain. The terms flag is operator attestation only.

After clearance schedule the following check per approved ID (mea, drdo or niti), staggered at least 25 hours apart per source or less frequently if required. Run serially. Each source has a separate origin. Keep one source per origin when extending the list.

```sh
node scripts/notice-watch/run.mjs check mea --terms-approved
node scripts/notice-watch/run.mjs show mea
```

Both requests use CivicNoticeWatch. A check reserves a day before network access, reads robots.txt first, honours crawl delay and Retry-After, and refuses redirects, unavailable policies and unsupported responses. Review failures manually. Never follow a replacement URL without allowlist and terms review. Check for a running process before removing a stale lock after a crash.

Back up the restricted ~/.civic-notice-watch directory. Source JSON holds retrieval times, last successful check, publication metadata if supplied, field hints and version history. Files named by SHA-256 preserve original bytes. Identical consecutive downloads update the check time. A return to an older hash creates another version. Never publish raw archives or render untrusted HTML in a privileged session.

## Human review and release

Compare the last two archived versions with the original issuer. Check eligibility, stipend, dates, hosts and application links even if the field heuristic missed them. HTML hints can include unrelated navigation. No scripts execute and linked documents are not crawled. PDF replacements require manual comparison. Confirm publication date from the issuer or omit the final argument if unknown. Never substitute retrieval time.

Only a designated human reviewer should run this command with the exact latest hash and a public reviewer handle.

```sh
node scripts/notice-watch/run.mjs approve mea "$HASH" "$REVIEWER" "$SUMMARY" "$YYYY_MM_DD"
```

This writes a candidate entry to reviews.json. Require protected branch review by a programme maintainer before merging and rebuilding. The CLI does not authenticate the reviewer. Check source, hash, public wording, absence of personal data and dates in the diff. Keep prior records. The feed is in-page only, with no outbound notifications. An empty feed means no reviews have been published. Never publish automated guesses or describe an unmatched copy as fraudulent.

Run synthetic checks without network access using the following command.

```sh
npm test -- scripts/notice-watch src/components/noticeWatch src/pages/StudentInternshipCalendarGuidePage.test.jsx
```
