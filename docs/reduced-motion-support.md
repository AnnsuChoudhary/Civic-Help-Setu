# Reduced-motion behaviour

The stylesheet respects the operating-system `prefers-reduced-motion: reduce` setting across the application.

## What changes

- Smooth scrolling becomes immediate.
- Non-essential animation duration is reduced to a near-instant value and animation iterations are limited.
- Transition delays and durations are removed.
- Decorative fades, glow movement, parallax movement, skeleton pulsing, and hover lift transforms are disabled.

## What stays available

- Page content remains visible.
- Buttons, links, inputs, and other controls remain interactive.
- Focus indicators and active navigation states remain visible.
- Validation errors, success messages, and progress state continue to communicate through text, borders, and colour.
- The user's explicit in-app reduced-motion preference continues to work independently of the operating-system preference.

The goal is to remove motion, not information. When adding a new animation, prefer a static state that remains understandable when motion is disabled. Do not rely on animation alone to communicate a status change.
