# Print-friendly civic checklist verification

Use this checklist when reviewing the print stylesheet change for issue #5128.

## Desktop browser

- [ ] Open a service guide that contains a multi-step checklist.
- [ ] Open the browser print preview.
- [ ] Confirm the page title and checklist headings remain visible.
- [ ] Confirm short checklist steps and document rows are not split across pages where practical.
- [ ] Confirm the primary site navigation, footer navigation and decorative toolbar controls are hidden.
- [ ] Confirm source links remain readable and their destination URLs appear in print output.
- [ ] Confirm checkbox markers and list indentation remain understandable in grayscale.
- [ ] Confirm the print layout uses the available page width without clipping long URLs.

## Narrow viewport and long checklist

- [ ] Open the same guide at a mobile-width viewport before invoking print.
- [ ] Confirm the page still presents the complete checklist and does not require horizontal scrolling.
- [ ] Print a checklist long enough to span multiple pages.
- [ ] Confirm headings are not stranded at the bottom of a page.
- [ ] Confirm a checklist item remains grouped where the browser can honour page-break rules.
- [ ] Confirm the printed output does not include sticky navigation or floating controls.

## Regression checks

- [ ] Confirm the normal on-screen guide layout is unchanged outside print media.
- [ ] Confirm links still navigate normally in the interactive page.
- [ ] Confirm browser print preview can still be cancelled without changing checklist state.
- [ ] Repeat with a guide that has no checklist and confirm there is no empty print-only panel.

Browser print engines differ; these are manual visual checks, not claims that every browser will honour every page-break hint.
