# Civic Dictionary presentation notes

The dictionary entry view separates three concepts that readers often encounter together: the abbreviation, its formal expansion, and a plain-language explanation.

## Content source

The explanation is read from the curated `plainLanguageExplanation` field in the civic acronym data. The presentation component does not infer a definition from an unknown acronym and does not rewrite legal or administrative wording.

## Optional enrichment

Examples and related terms are shown only when the data entry explicitly contains non-empty strings for those fields. Empty strings, whitespace-only strings, and non-string values are ignored. This keeps incomplete editorial records from producing empty headings or list items.

## Reading experience

The explanation has a clear introductory label, a comfortable line height, and a constrained measure for long text. Optional examples use a semantic list. Existing category tags, copy-citation controls, and related-service navigation remain separate from the definition itself.

## Review checklist

When editing an acronym record, confirm that the expansion matches the official source, that the plain-language explanation preserves the underlying meaning, and that examples are illustrative rather than new eligibility rules. If a definition is uncertain, omit it until reviewed instead of generating a likely expansion.
