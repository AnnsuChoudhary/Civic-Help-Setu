# RTI deadline and first-appeal preparation

The existing RTI Preparation Engine opens on the focused deadline planner. The other workspace tabs remain available.

## Sources and scope

The planner uses the [Right to Information Act, 2005](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_26_36_00004_200522_1517807322955&filename=a2005-22.pdf&type=actfile), especially sections 5, 6, 7, 8–11 and 19. The source catalogue records the verification date. [DoPT](https://rti.dopt.gov.in/) provides guidance and links to state portals. [RTI Online](https://rtionline.gov.in/) covers listed Central authorities. The [CIC](https://www.cic.gov.in/second-appeal) explains Central second appeals. State filing rules and fees must be confirmed with the relevant state authority.

Authority suggestions are subject and jurisdiction based. They identify likely record holders for confirmation. The planner does not identify a definitive officer, determine disclosure, submit applications or make legal decisions.

## Date handling

Dates are user-entered calendar dates. The planner uses the receipt date and the selected circumstances to show indicative dates. For a transfer it requires the receiving authority's receipt date before estimating a response. For a fee notice it requires the payment date and excludes the entered interval. Life or liberty matters and combinations of special circumstances require direct confirmation. The planner does not calculate a precise 48-hour deadline from a date alone.

First appeal estimates use the recorded decision receipt or estimated response expiry. The ordinary first-appeal disposal estimate uses the authority's receipt date. The extended limit is measured from filing and requires recorded reasons. Second appeal estimates use the recorded first-appeal decision or the selected estimated disposal period. Check the applicable trigger, exceptions, holidays and local filing process with the authority. Late appeals may be admitted on sufficient cause under section 19.

## Privacy and exports

The focused planner keeps entries in page memory and never submits them. With explicit consent, structured dates, selections, checklist items and the optional masked payment suffix can be saved in browser session storage for that tab. Drafts and record references are excluded from the saved session. Users can resume or delete it. Avoid saving on shared devices. The suffix is excluded from exports unless explicitly selected. Do not enter credentials, full payment references or personal details. Review the summary before downloading text or using the browser's print-to-PDF option. PDF tagging and accessibility depend on the browser and its settings.

## Maintenance and verification

Update the source catalogue and statutory constants in `src/services/rtiDeadlinePlanner.js` after reviewing amendments and official guidance. Add tests for any new jurisdiction or rule. Run `npx vitest run src/services/rtiDeadlinePlanner.test.js src/components/rtiDeadlinePlanner/RtiDeadlinePlanner.test.jsx src/pages/RtiPreparationEnginePage.test.jsx`.

For manual QA, select Central, State and Local routes, then exercise no reply, partial reply, transfer and fee-notice scenarios. Check keyboard navigation, narrow layouts, source links, text download and print preview. Confirm private suffixes are absent unless included. This focused planner currently uses English content; the surrounding workspace retains its language controls.
