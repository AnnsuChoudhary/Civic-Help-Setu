# Route metadata maintenance

The route metadata controller keeps browser titles and descriptions synchronized with the current client-side route.

## Content guidelines

- Titles should identify the current page and retain the product name.
- Descriptions should be concise, factual, and useful when shown in search or browser previews.
- Service-detail routes use a generic title until a trusted human-readable service name is available.
- Unknown routes receive a generic fallback instead of leaving a stale title from the previous page.

## Matching and navigation

Metadata is selected from the pathname, so query parameters such as search filters do not create duplicate page titles. Trailing slashes are normalized before route matching. The controller updates the existing description meta element or creates one if the document does not have it.

## Adding a route

When a new major public route is introduced, add a metadata entry and a resolver test. Do not add a title that implies an official government affiliation, guaranteed outcome, or application submission capability that the page does not provide.
