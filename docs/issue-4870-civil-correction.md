# Civil record correction guide

The guide is integrated into /birth-death-correction. It distinguishes the
event location, original registration location, residence, relationship and
requested correction. It never changes a civil register.

The initial scoped route covers Delhi birth records where event and
registration both indicate Delhi. The Delhi Chief Registrar's charter cites
section 15 and Delhi Rule 11. Lok Nayak Hospital's published process is
limited to that institution. Death records and other jurisdictions require
confirmation with the office holding the original entry. Residence alone
does not establish the competent registrar.

## Sources and review

Source URLs, scope, publication or update information and verification dates
are in `src/components/civilCorrection/rules.js`. An effective date is
marked unknown where the source does not state one. Review the latest state
rules and charter before expanding coverage. Do not generalise the hospital's
medico-legal case affidavit instruction to all corrections.

Users can flag apparently conflicting readings. The review queue stores
source IDs, broad jurisdiction, correction type and interpretations only.
Editors with the existing admin role can load pending reviews and record
a decision. Decisions do not modify official guidance. The service requires
Firebase Admin and Clerk configuration. When unavailable, a local review
packet can be exported for manual handoff.

## Checks

Test Delhi and unknown jurisdictions, different event and registration
locations, death records, conflicting readings, hospital scope and print
output. Verify that an ordinary user cannot load editor reviews. Check
keyboard navigation and the source links on mobile and desktop.
