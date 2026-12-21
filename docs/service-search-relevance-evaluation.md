# Service search relevance evaluation

Run the deterministic catalogue evaluation with:

```bash
node scripts/evaluateServiceSearch.mjs
```

The command uses the real `MOCK_SERVICES` catalogue and the production
`rankAndFilterServices` implementation. It creates a repeatable smoke set from
service records with stable IDs and non-empty names, then searches each service by
its published title. It does not call an external model or depend on network access.

## Metrics

- **Precision@k**: fraction of the first `k` returned results that are relevant.
  Missing result slots count as non-relevant, so a short result list is not rewarded.
- **Recall@k**: fraction of the expected relevant IDs found in the first `k` results.
- **MRR**: reciprocal rank of the first relevant result, averaged across queries.
- **nDCG@k**: discounted ranking quality for the expected relevant IDs.
- **Hit rate**: fraction of evaluated queries with at least one relevant result.

The evaluator reports every query, expected IDs and returned IDs so contributors can
diagnose ranking regressions rather than relying on one aggregate score.

## Adding a reviewed query

Add a case to `SEARCH_RELEVANCE_CASES` in
`src/services/searchRelevanceEvaluation.js`:

```js
{
  query: 'the phrase a citizen is likely to search',
  relevantIds: ['stable-service-id'],
  description: 'Why this service is relevant to the query.',
}
```

Use IDs that exist in the catalogue. A case with no query or no relevant IDs is
reported as skipped rather than silently counted as a miss. Prefer a small balanced
set that covers exact titles, common alternate names, spelling variants, colloquial
phrases and distinct services that should not match.

## Interpreting failures

A low score is a prompt to inspect the returned IDs and the service data. It is not
permission to broaden synonyms until unrelated services appear. Keep the following
guardrails:

- An exact service title should remain highly ranked.
- Similar names in different jurisdictions should not be treated as interchangeable.
- Generic words such as "certificate", "scheme" or "application" should not dominate
  distinctive terms.
- A result should be relevant to the query, not merely share a department or portal.
- Add a regression case when a false positive or false negative is discovered.

The smoke command uses the first 30 valid catalogue records to keep execution quick.
The reusable evaluator accepts a curated case list and can be run from Vitest for
more representative regression coverage. Run the full test suite before merging
changes to the ranking engine.
