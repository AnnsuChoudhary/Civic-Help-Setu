# Footer feedback entry point

The footer exposes the existing structured feedback workflow so visitors can find a route to share suggestions without searching the navigation.

## Destination

- Route: `/structured-feedback`
- Route owner: `StructuredFeedbackWorkspace` in `src/App.jsx`
- Link label: **Share feedback**

## Interaction and accessibility

- The link uses React Router navigation and therefore stays within the application.
- The visible label remains present when icons are hidden or not announced.
- The Lucide icon is decorative and carries `aria-hidden="true"`.
- The link has a descriptive accessible name for screen-reader users.
- The destination is a known route already registered by the application.

## Scope

This change only exposes an existing destination. It does not create a second feedback form, add a new external service, or publish a contact email address. Existing feedback validation, submission, and privacy behaviour remain owned by the destination page.

## Maintenance

If the feedback workflow is renamed, update the footer link and the regression test together. Do not replace this route with an invented email address or an unverified external URL.
