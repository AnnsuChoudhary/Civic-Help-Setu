# Home category descriptions

The home page category cards describe the type of help a visitor can find, rather than listing only example document names.

## Editorial approach

- Start with an action or a visitor question.
- Use plain words before administrative terms.
- Mention representative topics without implying that every service in a category is available in every state.
- Keep each category description distinct.
- Preserve the existing `/services?cat=...` destination so the cards continue to open the same filtered directory.

The data is maintained in `src/data/homeCategoryGuidance.js`. The card component is intentionally presentational and refuses incomplete records, keeping content and layout concerns separate.
