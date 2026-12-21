# Mobile navigation close behaviour

The drawer now has a dedicated close action inside its own header, in addition to the existing menu toggle and backdrop.

## Interaction contract

- The close action is visible while the drawer is open.
- Its touch target is at least 44 by 44 CSS pixels.
- The button has a visible title and a descriptive accessible name.
- The owning Navbar closes the drawer and returns focus to the menu toggle.
- The existing Escape handler, backdrop dismissal, route-change dismissal, and body-scroll lock remain in place.

## Keyboard and touch use

The close action is a native button, so it is reachable with Tab and activated with Enter or Space. The icon is decorative; the text name is announced by assistive technology. The control stays in the drawer header on narrow screens and wraps naturally with the existing drawer width.

This is an additional close affordance, not a replacement for the existing navigation toggle or backdrop.
