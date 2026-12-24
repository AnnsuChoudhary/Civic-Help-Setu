# Public hearing notice monitor

## Scope

The Official notice monitor tab in the existing Public Hearing Notice & Citizen Objection Readiness Hub provides a small, manually curated catalogue. It preserves source excerpts, links to the issuing authority, and separates non-official summaries from the original wording. The catalogue includes a historical Delhi Development Authority notice, a Maharashtra Pollution Control Board panel order and a Thane district notice listing. These records are examples of published material, not a complete or live register.

The DDA notice and MPCB order are linked as PDFs. The Thane record links to the official listing. A website listing period, scheduled hearing date or missing date does not establish a submission deadline. Confirm the applicable notice, corrigenda, participation conditions and accepted submission channel with the authority. The MPCB scheduled date has passed. No record here confirms a hearing took place or that comments are still accepted.

## Data and review

Edit `src/services/hearingNoticeMonitor.js` to add a source. Record its stable ID, authority, official URL, listing URL, publication date when available, checked date, exact excerpt, and any explicitly published hearing, venue, deadline or accessibility details. Use null for unknown fields. Keep translations of summaries separate from original text. Have a maintainer verify the source and translations before publishing changes.

Append revisions using the same ID, an increasing revision number and the previous revision as `supersedes`. Preserve the earlier snapshot. The catalogue flags conflicting revisions, broken revision chains and duplicate source URLs for review. The history displays changed fields. The 90-day review interval is a product reminder, not an official deadline. Check the original source and update the checked date only after reviewing it. Source links are not automatically fetched or monitored.

Users can record a possible correction locally. A correction does not modify the catalogue or notify an authority. Maintainers should review the original and any corrigendum before adding a new revision. Conflicting records have no selected current fields until resolved.

## Privacy and limitations

Drafts, checklist selections, correction notes and user-reported proof remain in component memory. Switching notices preserves them while the tab is open. Leaving the monitor, refreshing or clearing the session discards them. The download contains the selected notice and user-entered content only after the user reviews it. Do not enter personal identifiers or full receipts. No submission, contact, authority confirmation, background polling or account storage is performed. Offline use is limited to an already loaded page.

## Verification

Run `npx vitest run src/services/hearingNoticeMonitor.test.js src/components/hearingNoticeMonitor/HearingNoticeMonitor.test.jsx src/pages/PublicHearingObjectionHubPage.test.jsx`.

For manual review, open the hub and navigate to Official notice monitor with the keyboard. Switch notices, check missing dates and the listing-period label, open source links, prepare and edit a comment, record a local correction and a user-reported proof, and review before downloading. Check narrow-screen layout, visible focus, screen-reader labels and the language summaries. Verify source excerpts and dates against the authority documents before updating the catalogue.
