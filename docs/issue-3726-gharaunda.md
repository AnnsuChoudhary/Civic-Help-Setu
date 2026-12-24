# Gharaunda directory · #3726

Open /samarth-navigator#gharaunda. This separate panel uses the existing National Trust navigator, state/UT codes, connectivity signal and Samarth provenance checks. The Samarth admission calculator and capacity rules do not supply Gharaunda guidance.

## Sources and scope

- [National Trust Gharaunda scheme](https://nationaltrust.nic.in/gharaunda-scheme/) updated 16 January 2026. Check the beneficiary eligibility and enrolment sections separately from organisation enrolment. The age wording and document note differ at 18. Two reimbursement tables give different values. Do not calculate household fees or assume funding.
- [Ministry release of 6 August 2024](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2042009&lang=2&reg=48) and [Annexure A](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/aug/doc202486366201.pdf#page=2). Only the 20 standalone Gharaunda rows are included. Localities follow the printed table. Row 5 spans pages. A historical record does not establish present registration. Avoid copying contact numbers, names of contact people or seat counts.
- [National Trust register](https://thenationaltrust.in/content/centre-sanctioned-list.php) is the external handoff for current listing checks. Reconfirm the location, registration and vacancy directly before travelling. No live register integration or automatic admission assessment is provided.

## Maintenance

Accessibility service maintainers should review before 90 days and on every revision. Last checked 23 December 2026. In catalog.js the scheme source applies to each admission step and age explanation. Records contain issuer, jurisdiction, official URL, publication or update day, last verification day and reference status. The shared evaluator flags stale or invalid evidence. Active describes the reference alone. Unavailable, paused, expired and unverified references do not establish current operations.

For a new jurisdiction verify its existing code and the precise standalone scheme, locality, annexure and row. Add a dated source and scope identifiers to the edition before mixing registers. Preserve previous versions in Git. Keep unverified organisations separate and obtain human verification before adding them. Test new combinations and update the snapshot count. Translate labels and admission steps together with a reviewed English fallback. Preserve official organisation names.

## Privacy and QA

No notes, uploaded records, private search URLs or analytics are created by this panel. State, locality, age band and check marks remain in memory. Closing clears them. A downloaded correction contains only the selected issue and public information. Delete local copies separately. The user chooses whether to send feedback. External websites have their own privacy practices.

Run npm test -- gharaunda samarth. Open with Enter, select Madhya Pradesh and Betul and expect two results. Choose Assam to check the empty state. Test the exactly-18 warning, clear focus, English fallback, stale and failed loads and offline after loading. Check report previews for personal details. Test forced colours and 200% text at 360, 768 and 1280 pixels. With a screen reader check the expansion state, select labels, result announcements, report disclosure and focus return.
