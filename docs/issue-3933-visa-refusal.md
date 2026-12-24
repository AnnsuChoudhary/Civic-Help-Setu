# Visa refusal planner (#3933)

Open International Services and expand “Visa refusal”. Choose the destination, category and closest wording. Use the comparison to check visitor and student evidence without changing the active plan. Changing choices clears current targets and ticks.

## Scope and source review

The catalogue in `src/components/visaRefusal/plan.js` records canonical URLs, issuers, verification dates and effective-date availability. No commencement dates have been inferred from page updates.

- US Department of State Visa Denials covers 214(b) reapplication and separates 221(g) document requests from administrative processing. Only the missing-information branch displays the one-year submission window. Visitor Visa and Student Visa cover B and F/M evidence.
- UK Government Standard Visitor and Student visa pages cover purpose and finances. The tribunal guidance covers appeal scope. Overseas administrative review timing is shown only for a UK Student refusal with all three conditions confirmed. This tool does not assess entitlement.
- Unsupported, conflicting, sensitive and unclear cases receive general planning prompts. Resolve urgent questions with the issuing office or qualified immigration counsel. No Indian or service-provider decision rules are applied.

Version 1.0, 2026-12-21 UTC. International Services maintainers should review links, conditions and source wording before release, after policy changes and every 90 days. Record changes here, update verified dates per source and bump the version when tasks change. Missing, future or 90-day-old verification dates suppress specific guidance. Links remain for direct confirmation.

Human review pending. Reviewers should check the separate date triggers, appeal scope, official wording, screen reader announcements, keyboard order and printed checklist.

## Privacy and limitations

No free text, uploads, analytics, URL parameters or external API calls are used by the planner. Links open on user action. The loaded page works offline. Reconnect to check official pages. The optional sessionStorage snapshot holds choices, task flags, dates, version and save time. Restore rejects copies aged 24 hours or more. Cleanup runs on mount, focus and connectivity changes. Clear removes the snapshot. Avoid shared devices.

Printouts and timeline files reveal the selected refusal grounds. Keep them private. Clearing cannot recall copies. Calendar exports contain numbered unfinished tasks with UTC-based personal target dates and a one-day alert. Import manually into a trusted calendar. Delivery depends on calendar settings. No legal deadline is calculated.

## Verification

Run `npm test -- src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx src/components/marriage` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173. Run `node tests/visa-refusal-browser.mjs` with CHROME_PATH if Chrome is outside its default macOS location. The mobile test intercepts print and downloads and advances the clock to test stale guidance.
