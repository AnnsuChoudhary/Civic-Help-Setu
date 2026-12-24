# Page layout token adoption

The page-width and spacing tokens provide a common baseline for ordinary application pages while preserving room for specialized layouts.

## Token reference

- `--page-max-width` keeps primary content aligned.
- `--page-gutter` scales horizontal padding between small and wide viewports.
- `--section-space-y` sets a fluid vertical rhythm.
- `--content-gap` keeps card and grid spacing consistent.

The existing `--max-w-content` token remains available as a fallback to reduce migration risk.

## Grid safety

Grid columns use `minmax(0, 1fr)`, allowing long content to wrap within its available track. This is especially important for service names, department labels, and translated copy.

## Exceptions

Map canvases, comparison tables, dense dashboards, and long-form reading pages may require a different measure. Those local overrides should be deliberate and should not change the shared container defaults for unrelated pages.
