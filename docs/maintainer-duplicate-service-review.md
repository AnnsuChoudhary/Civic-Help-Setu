# Maintainer duplicate-service review

The Admin area already contains a duplicate and near-duplicate review workspace.
Open **Admin → Duplicate Services** to inspect candidate pairs. The detector is an
advisory tool: a similarity score is evidence for a human review, not proof that two
records represent the same legal service.

## What the detector compares

The comparison model considers:

- Stable record identifiers such as `id`, `serviceCode`, `externalId`,
  `registryId` and other source identifiers.
- Service title similarity, including distinctive words rather than generic suffixes.
- Department or governing authority.
- Service category as supporting evidence.
- Jurisdiction, including state, district and local-body information.
- Description overlap and official source/application URLs.

Category similarity contributes to the explanation and score, but it cannot by
itself make two records a duplicate. This is important because many unrelated public
services share broad categories such as Certificates or Social Welfare.

## Review workflow

1. Search or filter the candidate list by service title, department or identifier.
2. Compare the two records and inspect the stable identifiers and source links.
3. Check whether their jurisdictions and actual service outcomes are equivalent.
4. Add a short review note explaining the decision.
5. Mark the pair as confirmed duplicate or distinct. The status is a review decision,
   not an automatic change to the catalogue.
6. If a merge is appropriate, inspect the merge preview and confirm it explicitly.
   The existing merge workflow preserves source attributions and redirects archived
   records rather than silently deleting a record.

## Similarity thresholds

The panel exposes a sensitivity threshold. Lower thresholds show more possible pairs
and therefore more false positives; higher thresholds narrow the queue but can miss
less obvious duplicates. Reviewers should use the score to prioritise inspection,
not as a substitute for reading the record content.

## False-positive safeguards

- Distinctive title terms matter more than shared generic words.
- Different jurisdictions and unrelated official portals reduce the likelihood score.
- A matching category alone is deliberately insufficient.
- Missing stable identifiers are surfaced as a warning rather than guessed.
- Unicode tokenization preserves Hindi and other non-Latin service names for
  comparison instead of dropping their words.

## Testing

Run the focused tests:

```bash
npx vitest run src/services/duplicateServiceDetector.test.js src/components/admin/DuplicateServiceDetectorPanel.test.jsx
```

When adding a new matching rule, add both a positive pair and a plausible false
positive. In particular, test two different services in the same category and two
records that share a generic word such as "certificate" but concern different
subjects. Never change a review suggestion into an automatic merge or deletion.
