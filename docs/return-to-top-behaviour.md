# Return-to-top behaviour and route scope

The control is intentionally contextual: it appears on a service detail page only after the visitor has scrolled far enough for a return action to be useful.

## Visibility

The helper accepts a pathname and scroll position. It matches exactly one service identifier segment and requires a position greater than 300 pixels. Directory pages and nested feedback routes do not show the floating button.

## Route transitions

The component reads the current pathname from React Router. Its scroll listener is recreated when the route changes, immediately re-evaluating visibility and avoiding a stale route decision.

## Reduced motion

The click handler checks the browser's reduced-motion preference at activation time. It uses immediate scrolling when the preference is enabled and smooth scrolling otherwise.

The component remains a native button with the existing translated accessible label.
