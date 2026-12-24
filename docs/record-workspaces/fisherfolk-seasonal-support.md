# Fisherfolk seasonal closure and marine accident support (#3786)

Open `/learn/workspaces/fisherfolk-seasonal-support` from the record workspace index. The guide reuses the existing local record workspace, its printable text packet and its opt-in device storage.

## Coverage and provenance

The notice index in `src/services/fisherfolkSeasonalSupport.js` contains Kerala portal entries for 2025 and 2026 only. Dates are the periods described by the government index, with the portal date shown separately. The 2026 linked PDF could not be opened during review. Confirm the full order, scope, amendments and current applicability with the department. The 2025 entry describes a different season. Neither entry establishes permission to fish or eligibility for relief.

The workspace links the Kerala, Goa, Odisha, Tamil Nadu, West Bengal and Puducherry fisheries authorities or their published materials. Other states and territories require official confirmation. Contact numbers are taken from the Kerala and Goa department pages and the 2020 Indian Coast Guard maritime search and rescue manual. No source supplies a contact expiry date, so the interface labels current availability unconfirmed. The historical national PMMSY guidelines are context only; current scheme terms must be checked separately. No benefit amounts or deadlines are inferred.

The fisheries content maintainer should check state notices and contact pages before each season and whenever a revision is reported. Source links, check dates, index limitations and history are kept with the data. The 90-day review indicator is an editorial reminder. A designated fisheries reviewer should verify original orders, scope, contact availability and any revisions before publishing changes. Independent human sign-off remains outstanding.

## Data and privacy

Notice entries carry state, reference, portal date, inclusive period, scope, source ID and verification notes. A replacement is recognized only when explicitly linked to an earlier notice for the same state and scope and dated later. Conflicting dates without a replacement remain visible for review. Contact records have a source, checked date and optional validity end; expired records do not display the number.

Case events contain broad category, date and user-reported status. Optional private notes are omitted from exported packets. Device persistence is off by default; the user can enable it and erase saved records. Checklist ticks and routing answers remain on the page. Exports are local and user-controlled. Do not enter names, vessel identifiers, banking details or medical information. Shared devices and downloaded files may expose information to other device users.

## Maintenance and manual QA

1. Check the original state notification and amendments, effective period, jurisdiction, scope and source date. Preserve prior entries. Link a replacement only when the order explicitly says it replaces the earlier one.
2. Recheck contacts against the issuing authority, record known expiry dates and remove obsolete numbers. Add the source URL and verification date for each new record.
3. Add a state office and official source only after verification. Unknown jurisdictions must continue to show a confirmation route.
4. Run the workspace tests and build. Open the route at narrow and desktop widths, navigate all controls with the keyboard, test offline after loading, and print or download a packet. Confirm private notes are absent.
5. Review source accessibility, language and local applicability with a fisheries specialist. Offline use depends on the page and its assets already being available; current notices cannot be fetched offline.

Tests cover synthetic revisions, conflicting dates, invalid dates, expired contacts, unsupported states, source links, private exports and local persistence.
