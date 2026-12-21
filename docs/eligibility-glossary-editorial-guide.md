# Eligibility glossary editorial guide

The eligibility glossary is a reading aid shown alongside the published criteria on
service detail pages. It explains recurring words without replacing the legal,
scheme-specific or jurisdiction-specific conditions in the source record.

## Editorial rules

- Keep definitions short and understandable without removing legal meaning.
- Mark a definition for verification when the applicable authority, qualifying period,
  income unit, age reference date or issuing body can vary.
- Do not infer that a person qualifies for a service from a glossary definition.
- Do not turn a general definition into a universal document or eligibility rule.
- Preserve the original service eligibility text; the glossary is additional context.
- Add a term only when it appears repeatedly in the catalogue or is a common barrier
  to understanding the published criteria.

## Contextual display

The service detail page extracts glossary terms that appear in the service's
eligibility text, short description or warnings. It displays only those matching
terms, so unrelated definitions do not distract from the current service. If no
term is matched, the page explains that the original eligibility criteria remain
unchanged.

## Verification status

Terms marked `verify` require editorial confirmation against the official authority
for the particular service. This status is intentionally visible to maintainers and
citizens. A glossary definition should not be marked general merely because the
phrase is commonly used; the meaning may still depend on state or scheme rules.

## Testing

Run:

```bash
npx vitest run src/data/eligibilityGlossary.test.js
```

Add a test for every new term. Include a positive contextual match, a negative
unrelated phrase and a verification warning whenever the definition depends on a
specific programme or jurisdiction.
