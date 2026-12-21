# Active navigation review checklist

An active destination should be understandable in expanded and collapsed navigation layouts.

## Required cues

- The active link has `aria-current="page"`.
- The active link has a visible visual treatment.
- The current-state label is shown only on the active destination.
- The decorative marker is hidden from assistive technology.
- Inactive destinations do not inherit the active class or current label.

## Nested routes and aliases

The services link remains active on service detail routes. Nearby-office aliases and other existing route aliases continue to be handled by the shared route matcher. When adding an alias, update the active-route tests so the navigation does not point users to the wrong section.

## Responsive review

The active label is intentionally short and reduces slightly on very narrow screens. The link label itself remains visible and remains the primary accessible name.
