# Land record preparation worksheet

The existing land mutation planner at `/land-mutation-planner` includes a focused worksheet for mutation, clerical correction, map, title and certified-copy requests. It supplements the existing planner. Mutation entries do not establish title. The worksheet does not calculate shares, determine ownership, submit applications or provide legal advice.

## Sources and scope

`src/services/landMutationPreparation.js` contains the source registry and state routing. Uttar Pradesh and Maharashtra have separately described terminology and office pointers drawn from the linked revenue codes and official portals. Other states and territories receive an unverified routing message and the Department of Land Resources programme overview. The checklist items are preparation suggestions, not a list of legally mandatory documents. Confirm requirements, office hierarchy and any appeal route with the relevant authority. The Uttar Pradesh mutation-order review pointer links to section 35 of the Revenue Code. No unsourced appeal deadline is provided.

The registry records issuing authority, canonical URL, publication date when known and the date the source was checked. A 90-day editorial freshness window flags references for rechecking. A checked link does not establish that the law is unchanged. Maintainers should review source amendments and portal availability before changing routing, and record changes in the repository history. A qualified local reviewer should verify any additional state rules before publication.

## Data and exports

The worksheet requests no names, land identifiers or document uploads. Checklist selections and user-entered dates stay in memory until the user explicitly saves them in browser local storage. Save, resume and delete are user initiated. Draft text remains in memory and can be edited before export. Browser storage is not encrypted and should be used only on a trusted device. Clearing saved data does not remove downloaded copies. The text and print exports include source links and verification dates. No data is transmitted by this worksheet.

## Maintenance and manual checks

Add a state only after verifying the official source and its jurisdiction. Add source metadata and a distinct regional entry, then test the route and unsupported-state fallback. Review the linked sources when laws or portals change. Record the reviewer and date in the change history.

Run `npx vitest run src/services/landMutationPreparation.test.js src/components/landMutation/MutationPreparation.test.jsx src/pages/LandMutationCasePlannerPage.test.jsx` and `npm run build`. In the browser, open the worksheet using the keyboard, select each request type, check a document, add a date and review the draft. Test save, resume, delete, print and download on a narrow screen. Confirm that the original planner remains available and that an unsupported state shows a verification warning.
