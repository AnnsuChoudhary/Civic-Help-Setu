# Foreign university offer checks (#3934)

Open International Services and expand “Study abroad · Verify a university offer before paying”. Students compare their own records with official sources. There is no live database lookup, authentication, payment, application or recognition decision.

## Coverage and sources

The source catalogue in `src/components/offerCheck/plan.js` contains the official URLs, issuers, verification dates and available effective periods. “Not established” means no effective date is asserted. A publication date is separate from commencement.

- England covers the Office for Students register, GOV.UK awarding bodies, Home Office student sponsors and Engineering Council course search. Oxford graduate offer, fees and fraud pages apply only to the matching example.
- The US route separates Department of Education accreditation records, DHS school search and ABET programme checks. Stanford graduate offers, billing, scam guidance and the 2026–27 tuition refund schedule apply only to that example.
- Indian UGC equivalence and the Ministry of Social Justice and Empowerment’s 2026–27 National Overseas Scholarship criteria are separate enquiries. No loan or family planning suggestion establishes a scheme condition.
- Other providers retain applicable country checks. Unmapped countries, regulated courses, conflicting records and suspicious payments require independent confirmation. No programme listing, agent or payee is pre-verified.

## Review history

Version 1.0 (2026-12-21) introduces the two graduate routes. International Services maintainers own updates. Recheck each URL, scope, academic year and wording before release, on policy changes and every 90 days. Record changes here, update individual verification dates and bump the plan version for changed tasks. Future, invalid or 90-day-old verification dates pause source-specific tasks. References remain available for direct checks.

Human sign-off pending. Reviewers should confirm campus and award distinctions, scholarship round wording, refund exclusions, keyboard order, screen reader announcements and printed output.

## Privacy and reminders

Only fixed choices, task flags and optional UTC dates are used. Save writes a versioned sessionStorage snapshot for this tab. Restore rejects copies aged 24 hours or more. Opening the page, returning focus or changing connectivity triggers expiry cleanup. Clear removes the saved copy. Changes require another explicit save. Avoid shared devices. This component makes no network requests or analytics calls and adds no URL parameters. Loaded content works offline. External links require connectivity.

Text and print include choices and dates. Calendar files use task numbers and a one-day alarm for unfinished current or future dates. Import and sharing are manual. Calendar settings determine delivery. Clearing cannot recall exported copies.

## Checks

Run `npm test -- src/components/offerCheck src/pages/InternationalServicesAccessPage.test.jsx src/components/fellowshipNavigator` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/offer-check-browser.mjs` with CHROME_PATH set if Chrome is outside the default macOS location. The browser fixture pins the review window, then advances it to exercise stale guidance. Downloads and print are intercepted.
