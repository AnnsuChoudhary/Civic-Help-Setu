# CRZ and fisher community review (#3846)

Residents, fishing collectives and facilitators can open the **CRZ & fishing** tab at /environmental-consultation-builder. Use the state and district list or equivalent north-to-south diagram. Neither represents surveyed boundaries. Open the linked authority portal to identify the correct map sheet. Land classification, application rights, clearance, compensation and submission dates need independent confirmation.

## Coverage and provenance

The environment content maintainer owns src/components/crz/model.js. The public source check was on 2026-12-23. The chronology is a selected set of documents, not a consolidated legal text.

- [2019 central notification](https://tnsczma.tn.gov.in/assets/images/2019crz-english.pdf) and [24 November 2022 amendment](https://egazette.gov.in/WriteReadData/2022/240560.pdf) supply general context. Use the controlling text for precise definitions.
- Maharashtra includes Raigad and Ratnagiri from the [2023 approval letter](https://mczma.gov.in/sites/default/files/MoEFCC%20CZMP%20Approval%20Letter%2025082023_3.pdf). Only Raigad includes the [2020 hearing](https://mpcb.gov.in/index.php/en/node/5534).
- Kerala includes Ernakulam and Alappuzha. The [state procedure](https://envt.kerala.gov.in/wp-content/uploads/2025/02/SoP-CRZ-NOTIFICATION-2019-DOECC.pdf) records the approval date. Check the [2019 plan map index](https://www.keralaczma.gov.in/index.php/zone-maps/coastal-zone-maps-2019).

Review monthly and when authorities publish changes. Compare the original and revised documents, check the jurisdiction and document dates, retain historical entries and update the shared verification date only after checking all sources. Add district-specific notices under hearings. Keep validity end and comment deadlines unknown without direct evidence. The shared consultation service marks checks older than 180 days stale. A recent source check never establishes current applicability.

## Workflow and privacy

Pick fishing access or livelihood impacts, note a non-identifying evidence reference, describe observed effects and request a practical action. The stage is manual. Core controls and checklists follow the builder's English, Hindi, Bengali and Tamil settings. Document titles and some help remain in English. Translations are unofficial.

The workspace operates offline once loaded. Changing tabs, accounts or districts clears the in-memory text. Save a private schema-1 JSON file to resume in the same district. Changes to the sources, authority or check date reset the checks and return the draft to comparison. Keep the original file before any schema upgrade. Reject unsupported formats. Text summaries omit private notes. Both files are unencrypted. Avoid names, identifiers, exact fishing grounds and confidential locations. Automated screening is incomplete.

The existing local Review tab accepts a fixed reason, district and public source. It uses the builder's consent setting for persistence. A facilitator can check the source and record a rationale or request more evidence on that device. Local roles are workflow aids. They confer no publication authority. No government submission or remote moderation occurs. Publish source corrections only through maintainer-reviewed code changes.

## Verification

Run `npm test -- src/components/crz environmentalConsultation EnvironmentalConsultationBuilderPage` and `npm run build`. The tests use changed-source, missing lookup, ambiguous location and duplicate report fixtures. Check keyboard navigation from the overview with End then Left. Switch languages during an offline edit, compare the district diagram and list at 360, 768 and 1280 pixels, export both files, inspect the summary for private notes and confirm the local queue contains only the selected reason and source context.
