# Environmental source comment workspace

Open `/environmental-consultation-builder` and select **Source comment workspace**.
The workspace extends the existing consultation builder. Its catalogue project
examples are illustrative and should not be used as verified project notices.

## Journey

1. Check the actual project notice, EIA summary, report and any corrigenda at the
   issuing authority. Add the official HTTPS document link, a page or section,
   and the passage you want to discuss.
2. Choose water, air, biodiversity, traffic, livelihood or health. Enter your
   concern and question in your own words. Optional private evidence references
   identify a page or section of a local file.
3. Review and edit the resulting draft. Save it in the current session or
   download the text. The workspace does not submit comments.
4. Record a hearing date, published channel or acknowledgement only when known.
   Each record keeps its notice link. Missing information remains unknown.

## Sources and limitations

The guidance links to the original [EIA Notification, 2006](https://cpc.parivesh.nic.in/writereaddata/ENV/EnvironmentalImpactAssessmentNotification-2006/so1533.pdf)
and the [MoEFCC circular on public hearings](https://parivesh.nic.in/publicdocument/UPLOAD_OM_NOTIFICATION/IA_DOCS/Manual/168_OM_09_10_2014.pdf).
These are historical primary documents. Check amendments and the current
project-specific notice with the responsible authority. The application does
not independently verify a user-pasted passage or a hearing date, fetch a
document, determine compliance, or identify a legal violation.

The source link is checked for an official government hostname. That check
does not establish the document's authenticity or current applicability.
PDF links with an optional viewer page open at that page where the viewer
supports it. Printed page numbers can differ from viewer pages. Section
references are displayed for manual lookup.

## Privacy and accessibility

The workspace keeps passages, drafts, evidence references and notice details in
memory. Selected files are not read, uploaded or included in the draft.
Refreshing or leaving the page discards the session. Downloads contain the
editable draft and any evidence labels you chose to include, so review them
before sharing. Do not enter personal identifiers or confidential information.
The text-only workspace makes no automatic document requests. Controls use
native labels and keyboard-operable elements.

## Verification and maintenance

Run

```bash
npx vitest run src/services/environmentalCommentWorkspace.test.js \
  src/components/environmentalConsultation/SourceCommentWorkspace.test.jsx \
  src/pages/EnvironmentalConsultationBuilderPage.test.jsx
```

Manually check tab navigation with arrow keys, a long PDF page reference, a
missing hearing notice, editing and downloading a draft, and narrow-screen
layout. Content maintainers should review the official references after
amendments and update the guidance and this document together. The application
does not maintain a live project-notice feed.
