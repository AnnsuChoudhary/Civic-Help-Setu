# Route-specific browser metadata

The application mounts one metadata controller inside the router. It watches the current pathname and updates the document title and meta description after client-side navigation.

## Supported routes

The initial map covers the home page, service directory and detail routes, eligibility checker, civic dictionary, privacy information, nearby offices, application tracking, assistant, open-source page, and structured feedback.

## Matching rules

- Exact route patterns are used for known top-level pages.
- Service details use a generic service-guide title because the route may contain a catalogue ID rather than a safe human-readable title.
- Trailing slashes are normalized.
- Unlisted routes receive a generic, non-empty fallback title and description.
- Query strings do not affect route metadata because matching uses the pathname.

## Maintenance

When adding a major public route, add its title and description to `ROUTE_METADATA` and extend the resolver tests. Keep descriptions concise, factual, and specific to the page. Avoid claims that the platform submits applications or makes official eligibility decisions.
