# Shared page width and spacing system

The shared layout layer now exposes four page-level tokens:

| Token | Purpose |
| --- | --- |
| `--page-max-width` | Common maximum width for content containers |
| `--page-gutter` | Fluid horizontal page padding |
| `--section-space-y` | Responsive vertical section rhythm |
| `--content-gap` | Consistent spacing between grid items |

## Implementation notes

The existing `--max-w-content` token remains as a fallback for components that still reference it. The shared `.container`, `.section`, and `.grid-2/3/4` utilities use the new tokens. Grid tracks use `minmax(0, 1fr)` so long labels and URLs can shrink within their column instead of forcing horizontal overflow.

## Safe adoption

Specialized layouts may continue to define a local maximum width or spacing when the content genuinely needs a different measure, such as a map, dense data table, or long-form reading surface. Prefer the shared tokens for ordinary page headings, card grids, and action groups. Do not add another hard-coded page gutter without a documented reason.

The responsive grid breakpoints are unchanged.
