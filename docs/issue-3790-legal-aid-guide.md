# Legal aid finder and case follow-up

The Legal Services Authority page opens on the focused guide. The existing eligibility, directory, guidance, timeline and review tabs remain available.

## Sources and routing

The guide cites the Legal Services Authorities Act, 1987, sections 12 and 13 through India Code. NALSA's legal-aid page and FAQs explain application and grievance routes. The official Legal Services Management System is linked for online applications. The NALSA directory is the fallback for states without a curated entry. The Supreme Court Legal Services Committee contact page is linked for Supreme Court matters.

The curated district entries use the Delhi SLSA directory and Karnataka SLSA district directory. Tamil Nadu and Maharashtra currently have state contact links only. A district listing does not establish territorial or subject-matter jurisdiction. Users should confirm with the authority. Taluk and High Court routes point to the state or national directory for confirmation. Contact details are transcribed from the linked official pages and may change.

Source records and their last-checked dates are in `src/services/legalAidCaseGuide.js`. Unknown publication dates are null. Maintain the source links, contact numbers, district names and translations together. Check the official page before changing the checked date. Add a district only when the linked authority lists it, and add a routing test. Other states and missing districts require official confirmation.

## Privacy and limits

The focused guide records only a milestone type and date in page memory. It does not collect names, case numbers or documents. Switching tabs retains the timeline until the page is left or refreshed. Clearing it removes the in-memory entries. A user can download a plain-text copy and should keep it private. Downloads are not submissions or confirmations of legal aid. The guide does not evaluate a case or endorse counsel. The separate legacy workspace has its own consent-based storage controls.

## Verification

Run `npx vitest run src/services/legalAidCaseGuide.test.js src/components/LegalAidCaseGuide.test.jsx src/pages/LegalServicesAuthorityPage.test.jsx`.

For manual review, open /legal-aid-guide, navigate tabs with arrow keys, select Delhi and a listed district, then select an unlisted state. Check source links and dates, switch each language, mark checklist items and record a counsel or hearing update. Check that the timeline survives tab changes, can be cleared and can be downloaded. Check narrow screens, focus visibility and screen-reader labels. Verify translations and current official contact information before release.
