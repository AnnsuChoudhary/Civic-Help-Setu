# Shelter admission document and continuity planner

## Boundaries and journeys

Residents choose a state, inspect a public source and prepare questions about a missing document. They can record their own enquiry, follow-up and response dates, save a session draft, clear it or print a reviewed summary. The checklist contains suggested questions. The responsible shelter or referring office decides what evidence it accepts and whether admission is possible. This tool does not allocate beds, waive documents, submit applications or track official case status. For immediate danger, contact local emergency services or a trusted local support service.

Visitors may flag a source using a fixed reason. Site reviewers with an explicitly scoped administrator account inspect flags against the original authority source, then verify or withhold the listing. Administrators maintain the catalog, review account scopes and inspect the audit history. These actions affect site guidance only. No user case details are sent to reviewers.

## Sources

The catalog contains national references and one Delhi state-level reference. It does not claim district or local-body coverage. The location selectors narrow any future local records and do not establish jurisdiction over a particular shelter.

- [DAY-NULM shelter operational guidelines](https://nulm.gov.in/PDF/NULM_Mission/NULM-SUH-Guidelines.pdf), section 15. Historical guidance, publication date not established.
- [Ministry of Housing and Urban Affairs night shelter reply](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246969&lang=1&reg=1), 30 March 2026. The reply states the mission ended in September 2024.
- [Delhi State Urban Livelihoods Mission shelter page](https://sulm.delhi.gov.in/sulm/shelter-urban-homeless-suh), implementation section. Publication date not established.
- [Ministry of Women and Child Development Shakti Sadan FAQ](https://wcd.gov.in/offerings/shakti-sadan), referral question. Publication date not established.
- [Mission Shakti guidelines](https://spniwcd.wcd.gov.in/uploads/pdf/Mission_Shakti_Guidelines.pdf), 14 July 2022. Historical scheme guidance, with current local arrangements requiring confirmation.

The feature maintainer reviews links and source wording at least every 90 days and when an authority publishes a change. The threshold is an editorial reminder. It does not determine a document's legal validity. Missing publication dates remain unknown. The stored verification timestamp has day precision. Never infer a document waiver, mandatory evidence, current availability or an admission outcome from these references.

## Schema and maintenance

Each catalog record has a stable ID, issuer, programme, kind and ordered source snapshots. A snapshot contains its version, previous version, title, official URL, section, publication date if known, verification date and timestamp, status and explanatory text. Issuer metadata supplies jurisdiction and allowed host. Optional district and local-body fields must match the configured state. Invalid records and conflicting duplicate IDs are withheld. Keep previous snapshots and increment the version when changing a source. Add the authority and jurisdiction explicitly when extending coverage.

The shared municipal review store records revisions and audit events in the `shelterAdmissionSourceReviews` collection. It deduplicates repeated flags and uses a source digest to invalidate decisions after content changes. Public flags contain only the catalog ID, version, revision and reason. The API checks the administrator role, active Clerk session and explicit jurisdiction on the server. Configure `CLERK_SECRET_KEY`, `FIREBASE_SERVICE_ACCOUNT` and restricted Clerk public metadata before enabling review. Assign a specific jurisdiction where possible and reserve `*` for authorized global administrators. The in-process rate limiter is per instance and should be backed by deployment-level abuse controls. Apply the deployment retention policy to review records and events.

Private plans contain only categories, coarse location selections, checklist choices and personal milestone dates. They stay in memory unless explicitly saved to session storage. Signed-in drafts use an account-specific local key. Avoid saving on shared devices and clear drafts when finished. The app accepts no document uploads or free-text case narratives. Export and print require review of the current summary. Personal milestones do not represent official decisions.

To correct a listing, flag it, check the original source and use a scoped administrator account to verify or withhold it. Inspect the audit history after a decision. Preserve prior source versions when publishing a correction. Roll back the catalog and route together if necessary, and recheck source digests after rollback.

## Manual QA

1. Follow the Services link on a phone and desktop. Use Tab, Shift+Tab and Enter to filter Delhi and another state. Confirm state records do not cross boundaries and reset restores results.
2. Choose a source, select a missing-document category and record dates in order. Check invalid and future dates, save and recover a session draft, then clear it.
3. Use a screen reader to check headings, form labels, status announcements and focus after selecting a source. Zoom to 200 percent. Review the summary before print or download.
4. Disconnect and reconnect. Bundled references should remain readable with an offline warning. Check failed review requests and retry.
5. With synthetic scoped administrator accounts, flag the same source twice, review it, inspect its audit history and verify a different jurisdiction cannot decide or read that history.
