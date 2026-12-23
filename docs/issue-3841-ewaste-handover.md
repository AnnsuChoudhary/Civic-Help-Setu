# Producer take-back and receipt checks · #3841

Open /ewaste-collection and select a state, district and channel. This panel complements the existing directory and optional receipt form. It does not copy receipt fields or issue an authentication result. A consumer checks the issuer, date, place, item count and reference independently. A mismatched or unexpected pickup prompts a pause and direct confirmation. It does not establish fraud.

## Sources and upkeep

The e-waste guide maintainers own the embedded catalogue in src/components/ewasteHandover/model.js. The initial snapshot was checked on 23 December 2026.

- [MPCB March 2024 directory, page 2](https://www.mpcb.gov.in/sites/default/files/Establishment%20of%20MPCB/Seniority%20list/2014/Authorised_E-Waste_Recyclers_%26_Refurbishers-March-2024.pdf#page=2) lists Nagpur entry 15 and Pune entry 17. The comparison uses the authorisation dates, separately from consent dates. The end day is inclusive in India. An elapsed listing may have been renewed.
- [TNPCB 2025 directory, page 63](https://tnpcb.gov.in/PDF/Updates/Whats_New/Recyclers_Directory_2025.pdf#page=63) supplies Chennai entry 4. Its validity is unknown here.
- [CPCB registration FAQ](https://eprewastecpcb.in/assets/PDF/faqewaste.pdf#page=7) supplies national context. [LG India](https://www.lg.com/in/recycling/) and [Samsung India](https://www.samsung.com/in/sustainability/environment/) describe producer programmes. A district example does not establish local acceptance or a producer relationship.

Recheck source links and dates every 90 days, at expiry and after a correction. Keep prior versions in Git. Add only documented districts and official source hosts. Keep dates null when unavailable. Multiple matching records suppress guidance until reviewed. Test category selection, expiry, duplicate reports and source replacement before publishing. A checked date records editorial review only. The app cannot query live registration or validate a specific agent.

## Privacy and review

The district list works without a map. Opening OpenStreetMap sends the public district and state only. The loaded page works offline. A cold start may require connectivity. Switching selections, clearing or leaving removes the in-memory case. Version 1 JSON files contain plaintext private notes. Keep them on a trusted device and delete downloaded copies separately. Only open your own matching draft, up to 16 KB. Restore validates locally. Changed sources reset the stage and checks while retaining the warning and note. Text exports omit notes but include district, warning and checklist status. Input filters cannot detect every identifier.

Review requests contain only preset district, source, channel and reason metadata. The existing Environmental Consultation Builder Review tab uses same-device storage preferences. Save before navigating. A person should compare the directory with current regulator evidence and record a decision there. Corrections require a separate catalogue edit. There is no remote submission or automatic publication.

## QA

Run npm test -- ewaste environmentalConsultation. Tests use synthetic user input. Check keyboard navigation and Hindi at narrow and wide widths. Select Nagpur to check expired listing messaging and Chennai for unknown validity. Mark all receipt items and verify that authenticity remains unresolved. Test offline saving, clearing, restoring and note exclusion from the text summary.
