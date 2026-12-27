# Court lists and hearing preparation (#6083)

Open /public-notice-archive and select Open court guide. This is a curated directory with historical changes. There is no live case feed, attendance determination or court submission. The optional sitting date matches the effective day of indexed changes in the selected jurisdiction. A missing match says nothing about whether a hearing will proceed.

## Source ownership

- Compare the [Supreme Court daily list](https://www.sci.gov.in/cause-list/) with [listing notices](https://www.sci.gov.in/listing-notices/). The linked 17 December 2026 notice concerns the next day's sitting. Confirm the PDF destination from the court index.
- Check the [Delhi High Court index](https://delhihighcourt.nic.in/web/cause-lists/cause-list) for the sitting, supplements and corrections. The 24 December 2026 correction covers one item only.
- Use [eCourts](https://services.ecourts.gov.in/ecourtindia_v6/) for district and taluka court selection. Store no session URLs or personal list entries. No local revision is bundled.

Archive editors check links and notices daily and after corrections. On load, 24 hours since the UTC check triggers a stale label. Past changes remain historical after midnight India time. The date lookup withholds stale matches. Unknown portal publication and effective dates are null. Never substitute a site update for an order date.

Use one stable ID per source chain in sources.js. Append sequential versions with checked time, reviewer role and reason. Preserve originals. Add new court scopes and exact allowed official paths in model.js. Mark disputed, missing or inaccessible records conflicting, incomplete or unavailable. Git review controls publication and preserves attribution. Residents cannot edit official records.

## Privacy and checks

The lookup date stays in memory. Only explicit Save stores checklist flags, dated preset actions and version keys per court and account. Guest storage is shared and unencrypted. Changed versions block recovery. Clear each draft on a shared device. Printing includes personal timeline entries and source URLs. Do not copy party names, case numbers or restricted records into examples.

Run Vitest on src/features/courtLists, src/features/noticeCalendar, PublicNoticeArchiveWorkspace and publicNoticeArchiveService. Tab from court through the date field to the first source. With fresh checks, 24 December 2026 matches the Delhi correction but no Supreme Court change. After expiry expect review guidance. Save and resume in each court and confirm isolation. Test offline, blocked storage, retry and print preview at narrow width.
