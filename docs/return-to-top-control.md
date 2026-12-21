# Return-to-top control

The floating return-to-top control is shown after the visitor has scrolled beyond the useful threshold on a content page. Short account flows are excluded.

## Visibility rule

- Scroll position must be greater than 300 pixels.
- Long service, directory, eligibility, privacy, and other content pages can show the control.
- Short login, signup, and email-verification flows are excluded.

## Motion and accessibility

The control remains a native button with a translated accessible name. Its click handler checks `prefers-reduced-motion`: users who request reduced motion receive an immediate scroll, while other users receive smooth scrolling.

The visibility helper is exported so route and threshold behaviour can be tested without mocking browser scroll events. The component cleans up its scroll listener whenever the route changes or the component unmounts.
