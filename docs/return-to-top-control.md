# Return-to-top control

The floating return-to-top control is shown only after the visitor has scrolled beyond the useful threshold on a service detail page.

## Visibility rule

- Route must match `/services/:id`.
- Scroll position must be greater than 300 pixels.
- The directory, home page, eligibility checker, and unrelated utility routes do not show the floating control.

## Motion and accessibility

The control remains a native button with a translated accessible name. Its click handler checks `prefers-reduced-motion`: users who request reduced motion receive an immediate scroll, while other users receive smooth scrolling.

The visibility helper is exported so route and threshold behaviour can be tested without mocking browser scroll events. The component cleans up its scroll listener whenever the route changes or the component unmounts.
