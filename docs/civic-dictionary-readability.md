# Civic dictionary entry presentation

Each dictionary entry should make the official expansion and the plain-language explanation visually distinct.

## Reading order

1. Acronym or abbreviation.
2. Official expanded form.
3. Plain-language explanation, introduced with **In everyday language**.
4. Optional examples or related terms only when editorially supplied in the data record.
5. Existing category and related-service links.

## Content integrity

The presentation component does not generate definitions. It renders only the `plainLanguageExplanation` field already maintained in `src/data/civicAcronyms.js`. Optional examples and related terms are omitted unless present as non-empty strings. This keeps legal and administrative meanings grounded in the curated source data.

## Accessibility and layout

- Meaning text uses a readable line height and a constrained reading measure.
- The visible label distinguishes the explanation from the formal expansion.
- Optional lists retain semantic list markup.
- Long explanations can wrap naturally on narrow screens.
- Existing filtering, alphabetical navigation, citation copying, and service links are unchanged.

When updating a definition, review the underlying data entry rather than adding one-off wording to the page component.
