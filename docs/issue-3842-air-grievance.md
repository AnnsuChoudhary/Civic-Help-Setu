# Air grievances · #3842

Open /environmental-consultation-builder and select Air grievances. Use the state, district and concern lists. The optional OpenStreetMap link sends only the public district and state. Map results are approximate. No location permission is needed.

## Routing and maintenance

The environmental consultation maintainers own src/components/airGrievance/model.js. The embedded snapshot was checked on 23 December 2026. No validity period was supplied for these directory entries. Recheck all links at least every 30 days and when a department changes channels. Verification age is an editorial warning, never a legal deadline.

- New Delhi and South Delhi use [Green Delhi](https://aqi.delhi.gov.in/) for dust, burning and industrial smoke. For dust and waste burning see [Delhi Environment's DPCC contact](https://environment.delhi.gov.in/environment/ambient-air-quality). Vehicle smoke points to the [Transport Department directory](https://transport.delhi.gov.in/transport/whos-who) for confirmation. [PGMS](https://pgms.delhi.gov.in/) is a service grievance route.
- Chennai and Coimbatore use the [TNPCB help desk](https://www.tnpcb.gov.in/helpdesk.php) for general pollution intake and [Tamil Nadu CM Helpline](https://cmhelpline.tnega.org/portal/en/kb/articles/about-us) for departmental referrals. Confirm category responsibility, especially for vehicles.
- [US EPA sensor FAQ](https://www.epa.gov/air-sensor-toolbox/frequent-questions-about-air-sensors) supplies technical context only. No measurement is used to determine a violation.

For new coverage add a unique state and district pair, check category overrides and referral wording, record the source dates, update all four languages and test stale and conflicting records. Preserve previous versions in Git. Source or authority changes invalidate saved status on restore. Offline mode cannot verify live availability. Unlisted or conflicting areas require local confirmation.

## Privacy and review

The loaded page works offline. A cold start may need a connection. Entries stay in memory across consultation tabs. Changing area, concern or account, clearing the case, or leaving the page clears the log. The consultation storage toggle does not persist air notes. Save a private plaintext JSON file only on a trusted device. Restore it under the same selections. Delete files separately. Summaries omit notes but retain district and times. Review before sharing. Input checks cannot identify every personal detail.

Local human review uses the existing Review tab and consultation storage preferences. Only preset metadata is queued. A reviewer checks district coverage, the correction or the conflicting sources and records a decision. No external filing, remote review or automatic change to the official directory occurs.

## QA

Run npm test -- airGrievance environmentalConsultation crz. Tests use synthetic observations. Check keyboard focus from Review with ArrowLeft, language changes, offline entry and layout at 360, 768 and 1280 pixels. Save and restore a draft, confirm duplicates are blocked and inspect summary and review queue for unintended note disclosure.
