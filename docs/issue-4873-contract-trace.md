# Public project traceability

The Open Contracting workspace includes a local public-record timeline.
The initial award is from the National Highways Authority of India's
[award report](https://nhai.gov.in/nhai/sites/default/files/mix_file/MIS_Awarded_year_03-02-2025.pdf),
page 1, row 1. The recorded SHA-256 is for the PDF retrieved on
24 December 2026. The project grouping is inferred from the award title.
Missing stages are unavailable in this workspace.

## Import

Choose a public government document and a JSON manifest of up to 64 KB.
The document limit is 20 MB. The document hash must match the manifest.
The browser reads both files locally. Do not include private addresses,
personal details or restricted infrastructure information.

Required manifest fields are `id`, `series`, `project`, `kind`, `date`,
`state`, `relationship` and `source`. Supported kinds are project, tender,
award, work_order, variation, inspection and completion. Dates use
YYYY-MM-DD. Use the full Indian state or union territory name.
Use the same series, kind and project for successive versions. Retrieval
timestamps determine version order. Optional fields are `amount` with
`currency` set to INR crore, `scope` and `contractor`.

The source object requires `url` (HTTPS government domain), `authority`,
`locator` (page or section), `sha256` (64 lowercase hex characters) and
`retrieved` (ISO timestamp). A matching hash establishes correspondence
with the supplied file only. Reviewers must check the source and its
relationship to the project independently.

## Review and export

Imported relationships start as inferred. Local review decisions are
included in the exported JSON bundle. The bundle contains the selected
project's records, citations, hashes and review decisions. It does not
contain original documents. The workspace is held in memory, so export
before leaving. Review decisions are local assessments and do not amend
official records. Imported records are never published automatically.
