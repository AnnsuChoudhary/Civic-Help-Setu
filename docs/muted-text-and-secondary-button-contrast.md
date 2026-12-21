# Muted text and secondary button contrast

The global theme tokens now use stronger neutral text values in both supported themes. The same token names remain in place so existing components inherit the improvement without a large component-by-component rewrite.

## Token intent

- `--text-primary`: headings and primary content.
- `--text-secondary`: supporting descriptions and body copy.
- `--text-tertiary`: metadata and low-priority labels; still intended to remain readable.
- `--text-muted`: subdued copy used by older components.
- `--border-interactive`: a visible outline for secondary actions on hover.

## Button states

Secondary buttons receive an explicit keyboard focus ring. Disabled controls use a distinct muted treatment and do not lift or glow on hover. Focus, disabled, and hover states remain independent of colour-only status messaging.

When adding new muted text, use the shared token rather than hard-coded grey values. For new status messages, pair colour with visible wording or an icon with an accessible name.
