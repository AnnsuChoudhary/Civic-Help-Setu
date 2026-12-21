# Contributing service records

This guide explains how to add or update a public service record in Civic Help Setu. It describes the repository's current data model and validation flow; it does not create a public API or authorise contributors to publish unverified government information.

## Before editing

1. Check whether the service already exists in `src/data/services.js` and whether an admin-managed record or an existing guide already covers it.
2. Confirm the responsible jurisdiction and authority. A state-specific process must not be described as nationwide.
3. Prefer primary sources: the responsible department or statutory authority, an official government portal, legislation, rules, gazette notifications, or official circulars.
4. Record the source name, canonical HTTPS URL, and the date it was actually checked. Do not invent a verification date or treat a page visit as a source review.
5. Separate confirmed requirements from advice. If a document, fee, office, timeline, or eligibility condition is not confirmed by an authoritative source, say so explicitly or leave it unknown.
6. Do not add citizen personal data. Service catalogue records are public reference data.

## Canonical record location and contract

Built-in records live in `src/data/services.js`. The application reads them through `src/services/serviceCatalog.js` (`getAllServices`, `getServiceById`). The schema is implemented in `src/data/serviceContract.js` and its tests are in `src/data/serviceContract.test.js`.

The full, versioned field contract is maintained in [Service data contract](./SERVICE_DATA_CONTRACT.md). Required fields currently include:

| Field | Expected value |
| --- | --- |
| `id` | Unique lowercase slug |
| `name`, `shortDescription` | Non-empty strings |
| `category` | A value from the application's `SERVICE_CATEGORIES` |
| `department` | Responsible department or authority |
| `type` | Delivery mode, e.g. `Online` or `Online / Offline` |
| `difficulty` | `Easy`, `Medium`, or `Hard` |
| `feeType` | `free` or `paid`; do not infer this from a missing fee |
| `speedDays` | Non-negative integer |
| `eligibility`, `documents` | Arrays of plain-text strings |
| `steps` | At least one object with `title` and `description` |
| `fees`, `processingTime` | Plain-language descriptions; qualify conditional or unknown values |
| `officialSources` | At least one source with `name` and an HTTPS `url` |
| `lastVerified` | Actual source-check date in `YYYY-MM-DD` format |

Optional fields and validation rules are defined in the contract document and validator. Do not add undocumented fields without updating the contract, validator, tests, and documentation together.

## Worked example

This small example uses a non-sensitive public service record shape. The source URL is illustrative only; replace it with the exact official source actually checked before submitting a real record.

```js
{
  id: 'sample-public-service',
  name: 'Sample Public Service',
  shortDescription: 'A concise description of the service and its jurisdiction.',
  category: 'Certificates',
  department: 'Name of the responsible public authority',
  type: 'Online / Offline',
  difficulty: 'Medium',
  feeType: 'paid',
  speedDays: 0,
  eligibility: ['Eligibility condition confirmed by the responsible authority.'],
  documents: ['Document explicitly listed by the responsible authority.'],
  steps: [
    {
      title: 'Check the official instructions',
      description: 'Read the current instructions from the responsible authority.'
    }
  ],
  fees: 'Fee not confirmed in the reviewed source; contact the responsible authority.',
  processingTime: 'No general processing guarantee found in the reviewed source.',
  officialSources: [
    {
      name: 'Responsible authority — official service page',
      url: 'https://example.gov.in/',
      verified: true,
      lastVerified: 'YYYY-MM-DD'
    }
  ],
  lastVerified: 'YYYY-MM-DD',
  warnings: ['Replace this example with verified, service-specific information.']
}
```

Do not copy the placeholder URL or date into a real record. A missing or unconfirmed fee is not evidence that the service is free. Use the appropriate unknown/conditional wording and preserve the source's exact scope.

## Updating an existing record

- Preserve the existing `id` so service links, saved references, and related records continue to resolve.
- Make the smallest factual change needed; do not rewrite unrelated guidance.
- Update `lastVerified` only after checking the relevant official source. Keep source-level `lastVerified` dates aligned with the sources actually reviewed.
- When a rule differs by state, district, date, applicant category, or application route, state that condition next to the requirement.
- Keep historical or disputed claims out of the authoritative record unless the data model explicitly supports them.
- Never replace an official destination with an unofficial intermediary link.

## Validation and tests

Use Node.js 22 (22.19.0 or newer) and the committed lockfile:

```bash
npm ci
npm run contracts:check
npx vitest run src/data/serviceContract.test.js src/services/serviceCatalog.test.js src/services/serviceCatalogImportValidationService.test.js
npm run lint
npm test
npm run build
```

Run the focused tests while iterating, then run the full checks before opening the pull request. If a command is not available in the current checkout, report that rather than claiming it passed.

## Pull request checklist

- [ ] The record is not a duplicate and its jurisdiction is explicit.
- [ ] Every material requirement is supported by an authoritative source.
- [ ] All official source URLs use HTTPS and were checked on the recorded date.
- [ ] Unknown, conditional, and disputed information is labelled honestly.
- [ ] No personal or sensitive data is included.
- [ ] The record passes the service contract and focused tests.
- [ ] The PR explains what changed and links to the relevant issue.
