# Service catalogue validation

The service directory is maintained as structured records in `src/data/services.js`.
Run the validator before submitting catalogue edits:

```bash
npm run services:validate
```

The command is read-only. It imports the actual ESM catalogue and inspects the exported
`MOCK_SERVICES` array; it does not rewrite, normalize, or auto-correct contributor data.
A non-zero exit code means one or more records need attention.

## Checks performed

- Required text fields: `id`, `name`, `category`, `department`, and
  `shortDescription`.
- Stable service identifiers must use lowercase kebab-case and must be unique.
- Category names are checked against `SERVICE_CATEGORIES` in
  `src/data/serviceCategories.js`, the same list used by the service form and imports.
- `officialSources`, when present, must be an array of objects.
- Every source URL must be an absolute HTTP or HTTPS URL. Script, data, and other
  executable URL schemes are rejected.
- A source `lastVerified` value must be a real calendar date in `YYYY-MM-DD` form;
  impossible dates such as February 31 are rejected.

## Reading a report

Each issue includes a record location, field path, stable error code, and a short
message. For example:

```text
[ invalid-url ] src/data/services.js[4] → officialSources[0].url: Use a valid http(s) URL.
```

Fix the source record rather than suppressing the validation error. If a category is
genuinely needed, add it to the shared category catalogue and review the places that
consume that list before changing a service record.

## Contributor workflow

1. Edit the service record and keep the official source title and URL together.
2. Confirm the source belongs to the authority responsible for the service.
3. Use the actual review date; do not substitute the date a record was edited.
4. Run `npm run services:validate`.
5. Run the focused service-data tests and the normal project test suite.
6. Include the validator output in the pull request description when changing a
   large batch of records.

## What the validator does not prove

A structurally valid record is not automatically factually correct. The command does
not verify government websites over the network, prove that a URL is an official
authority, establish legal eligibility, or certify a fee or processing time. Those
claims still require human source review. A passing result means only that the
catalogue conforms to the checks described above.

The validator intentionally avoids silently changing records. Contributors remain
responsible for reviewing the source evidence and preserving jurisdiction-specific
conditions in the service content.
