# Noise case builder · #3843

Open /noise-permission-information. The district list works independently of the optional OpenStreetMap search. Search sends the public district and state only. A map label cannot establish jurisdiction.

## Source maintenance

Environmental services maintainers should review the district records in src/components/noiseCases/model.js every 30 days and whenever an order changes. Open each link, compare the issuing office, scope and period, have a second reader check the dates and Hindi explanation, then update checked and the fixtures. Keep revisions in Git. Revisit year-specific comparisons whenever the notice changes. Never carry holiday dates into another year.

* North and South Goa use the Goa DIP 2026 special-day notice, their respective collector service page or citizen charter and Goa Police citizen services. The period applies to the special notice only. An overlap in the half-open interval from 22:00 to midnight IST identifies time alone. Occasion, application and decision remain unverified.
* New Delhi uses the Delhi Environment brochure and Delhi noise portal rules and complaint form. No expiry or event-specific exception is assumed.
* Each record stores its three original URLs and a common check date. This is an embedded snapshot. A network failure cannot establish permission status. Missing and conflicting districts suppress the local workflow. Add a unique state and district pair, selector option, source-specific copy and tests before enabling another jurisdiction.

## Privacy and review

The loaded page works offline. It does not guarantee a cold offline launch. Entries are held in memory and cleared on district change, session reset or unmount. Save only on a private device. Version 1 JSON includes plaintext notes. Reopen in the same district. A changed source revision returns the manual status to checking. Delete downloaded copies separately. Text summaries omit notes but retain times and district. Review before sharing. Input filters cannot detect all identifiers.

The existing Environmental consultation Review tab handles district checks, corrections and source conflicts on the same device under its storage preferences. Reviewers should compare the cited notice and district authority and record a rationale. Only preset metadata enters this queue. No remote reviewer, official complaint or registry change is triggered. Maintainers must separately approve catalogue edits.

## Verification

Run npm test -- src/components/noiseCases. Synthetic fixtures cover ambiguity, duplicates, failed lookup, source change, IST boundaries, privacy and offline interaction. Check keyboard-only selection at 360, 768 and 1280 pixels. Switch languages, log two incidents offline, save JSON, clear, restore, then confirm exported text omits private notes. Check that an invalid file leaves the existing log intact.
