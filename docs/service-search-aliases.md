# Maintaining service search aliases

The directory's production ranker uses the alias catalogue in
`src/services/serviceSearchAliases.js` as a bounded relevance signal. It supplements
the existing title, description, category, department, transliteration and typo
signals; it does not replace the service record or change its official name.

## Adding an alias safely

1. Choose the canonical phrase that already appears in the service catalogue.
2. Add only common, recognisable alternate names, abbreviations or transliterations.
3. Keep aliases specific enough to distinguish the intended service.
4. Avoid generic words such as "form", "apply", "card" or "certificate" as standalone
   aliases.
5. Add a positive test for the alternate phrase and a negative test for an unrelated
   service.
6. Check that a longer natural-language query still expands the phrase.

The normalizer applies Unicode NFKC, lowercases text and collapses punctuation and
spacing. Phrase matching works when a known alias appears inside a longer query, so
"please help with janam praman patra" can still resolve to the birth-certificate
canonical term.

## Ranking behaviour

Alias matches are deliberately bounded. Exact service title matching in the
production ranking engine retains its own higher score. An alias match should help
a citizen discover a relevant service without making every record containing a
generic token appear in the results.

The catalogue also contains Hindi transliterations and common English spelling
variants. Add a transliteration only when it is a recognisable form used by citizens;
do not invent translations for legal or scheme names.

## False-positive review

For each new alias, test at least one unrelated service. Short abbreviations can be
ambiguous in other contexts. If a term regularly matches unrelated records, remove
it or restrict it to a longer phrase. The search result must still link to the
existing service record and its official sources; an alias is only a discovery aid.

Run:

```bash
npx vitest run src/services/serviceSearchAliases.test.js src/services/searchRankingEngine.test.js
```
