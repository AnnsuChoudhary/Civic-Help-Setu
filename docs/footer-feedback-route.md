# Footer feedback route

The Community group in the site footer exposes the existing structured feedback workflow at `/structured-feedback`.

## Why this destination

The route is already registered in the application and renders `StructuredFeedbackWorkspace`. Linking to it keeps feedback inside the product and avoids inventing an email address or a new external form.

## Link behaviour

- Uses React Router navigation.
- Shows the text label **Share feedback**.
- Provides a descriptive accessible name.
- Treats the icon as decorative.
- Does not open a new tab or leave the application origin.

## Ownership and maintenance

The structured feedback page owns the form fields, validation, submission, and privacy notices. The footer component only provides discovery. If the workflow route changes, update the footer component and its tests. Do not duplicate the form in the footer or bypass the workflow's validation and consent behaviour.
