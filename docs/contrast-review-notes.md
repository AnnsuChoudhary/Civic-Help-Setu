# Contrast review notes

The contrast improvement is token-based so existing pages receive stronger neutral text without each component introducing its own colour values.

## Theme coverage

Dark and light themes each define secondary, tertiary, muted, and interactive-border tokens. Keep these values in the theme roots so theme switching remains consistent.

## Secondary action states

Secondary buttons should provide a visible focus outline for keyboard users. Disabled buttons should have a distinct background/border, a not-allowed cursor, and no hover lift. A disabled control should not look like an ordinary actionable button.

## Authoring guidance

Use `--text-secondary` for explanatory copy and `--text-tertiary` for metadata only when the value remains readable at the rendered size. Avoid hard-coded mid-grey values in new components. Pair status colours with visible text or icons so status does not depend on hue alone.

Automated CSS contract tests protect the token names and expected state selectors. They do not replace manual contrast-ratio checks when introducing new foreground/background combinations.
