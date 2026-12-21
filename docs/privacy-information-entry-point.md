# Privacy information entry point

The footer's Legal group links to the platform's existing privacy information page. The entry point includes a short explanation of the privacy controls available from that area.

## Verified destination

The link uses the existing internal `/privacy` route. The privacy page currently exposes information and controls related to consent preferences, audit information, retention, data export, and available data-management actions. The footer does not create a second policy or point to an unverified external destination.

## Wording guardrails

The summary describes what visitors can review. It does not say that the application collects no data, that all data is stored only locally, or that every personal-data flow has the same retention period. Those claims require implementation-level verification and should not be inferred from a link label.

## Accessibility

The link has a descriptive accessible name and a visible label. The icon is decorative. The explanation uses the existing secondary-text token and wraps within a constrained width so it remains readable on narrow footer columns.

## Maintenance

If the privacy route or the controls available on the privacy page change, update this summary and its regression tests together. Keep the summary factual and short; detailed processing information belongs on the privacy page itself.
