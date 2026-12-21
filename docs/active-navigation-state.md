# Active navigation state

The drawer already marks active routes with `aria-current="page"` and an accent indicator. This enhancement adds a small visible **Current** label beside the marker so the active destination is understandable without relying on colour or a small dot alone.

## Behaviour

- The label is rendered only when the route matcher identifies the link as active.
- Inactive links keep their chevron and do not receive a current-page label.
- The semantic `aria-current="page"` remains on the link itself.
- The marker stays decorative and is hidden from the accessibility tree.
- The label scales slightly on very narrow screens without changing navigation targets.

## Route matching

The existing alias handling for services, nearby offices, and nested routes is unchanged. This is a presentation-only improvement to the active state.
