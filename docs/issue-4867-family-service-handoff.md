# Inter-state family service handoff

The existing portability workspace exposes the graph at
`/interstate-welfare-handover` and in its Family service handoff tab. It compares
prior and destination states or union territories for ration access, PM-JAY
hospital access and construction-worker board processes. A similar service or
the same programme does not establish a legal transfer or eligibility.
The user confirms pending applications, evidence acceptance and local processes
with the responsible authorities. This tool does not submit or transfer cases.

## Data and provenance

* `src/data/familyServiceHandoff.js` contains the versioned source catalogue,
  central rules, state context and office links. A rule records its layer,
  jurisdiction, effective date where known, revision, source IDs and evidence
  guidance. Source dates distinguish publication, scheme start and an unstated
  date. State office links currently cover selected services in Maharashtra and
  Odisha; other office mappings require confirmation.
* Central ration sources are the Department of Food and Public Distribution's
  2015 order, 2024 and 2025 amendments and ONORC FAQ. PM-JAY sources are the
  National Health Authority's HBP 2.2 manual and grievance guidance. State links
  describe local offices or processes only. The source catalogue contains the
  canonical links and verification dates.
* The graph evaluates effective and superseded rules separately from service
  equivalence. Conflicting modes in the same layer and jurisdiction, stale
  sources and user flags require review. Missing portability rules remain
  unknown. A 180-day freshness window is a product review interval, not a legal
  deadline. Unstated source dates remain unstated.
* `src/services/familyServiceHandoff.js` validates local events, checklist
  progress and corrections. When a saved source revision or URL changes, it
  records the previous and new version fingerprints and detection date.
  Corrections are local flags, not submissions to an authority.

## Privacy and exports

The workspace works in memory by default. The existing portability storage
requires explicit consent, is scoped to the current actor and can be removed
by withdrawing consent or deleting the workspace. On shared devices, avoid
saving. The graph accepts only broad household groups, dates and an optional
four-character reference suffix. Do not enter names, full references, documents
or credentials. The printable and downloadable summaries include source links,
review dates and local events. Exports remain under the user's control.
No graph data is placed in URLs or sent to authorities.

## Maintenance and manual review

The civic content maintainers should review official sources before the freshness
window expires and whenever notices change. Check each rule's applicability,
effective date, supersession and source link with the responsible authority
before changing it. Increment the source revision when content changes, retain
the previous revision in version control and add a dated review note in the
change history. Add state office links only after checking the official source.
Keep source conflicts unresolved until a human reviewer confirms the scope.
Translations in English, Hindi, Bengali and Tamil should be reviewed alongside
the source-language copy.

Manual QA includes keyboard tab navigation, state and service changes, separate
household/dependant checklists, a flagged source, print and download, consent
and deletion, narrow screens and offline use after the workspace loads. Confirm
that unknown offices and stale sources are labelled and that no official
submission is claimed. Automated tests cover routing, source conflicts and
freshness, version changes, validation, persistence and localized controls.
