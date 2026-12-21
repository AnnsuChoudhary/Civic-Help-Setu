# Return-to-top behaviour and route scope

The floating control is available on long content pages after the visitor has scrolled beyond the useful threshold. It is not restricted to service detail routes.

## Visibility

The helper accepts a pathname and scroll position. It shows the control when the scroll position is finite and greater than 300 pixels. Short account flows such as login, signup, and email verification are excluded.

## Route transitions

The component reads the current pathname from React Router. Its scroll listener is recreated when the route changes, immediately re-evaluating visibility and avoiding a stale route decision.

## Reduced motion

The click handler checks the browser's reduced-motion preference at activation time. It uses immediate scrolling when the preference is enabled and smooth scrolling otherwise.

The component remains a native button with the existing translated accessible label.
