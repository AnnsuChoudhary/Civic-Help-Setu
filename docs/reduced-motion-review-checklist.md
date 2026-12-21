# Reduced-motion implementation checklist

The global system-preference rule supplements the application's existing user-controlled motion setting.

## When adding animation

1. Confirm that motion communicates something essential.
2. If it is decorative, provide a static state.
3. Do not use animation as the only signal for success, error, selection, or progress.
4. Verify that keyboard focus remains visible when transitions are shortened.
5. Check that smooth scrolling becomes immediate when reduced motion is requested.

## Coverage

The global rule covers CSS animations and transitions, pseudo-elements, smooth scrolling, decorative fades, glow/parallax movement, and hover lift. It intentionally leaves content, layout, focus outlines, and controls in place.

## Manual review

A browser test should be performed with the operating-system reduced-motion setting enabled. Confirm that page content remains readable and that buttons, navigation, form validation, and status announcements still work.
