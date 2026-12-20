# Lift and escalator safety certificate lookup and entrapment complaint route guide

Issue: #3148

## Safety purpose

This guide helps residents, visitors, and building managers locate official lift
and escalator licensing/inspection authorities and follow safe reporting routes.
It strictly separates emergency entrapment incidents from routine certificate
queries and **prohibits self-rescue instructions** or attempting to open lift
doors.

## Emergency vs. routine flow

1. **Emergency entrapment**: Display immediate safe actions prominently before
   any lookup fields — stay calm, use the cabin alarm/intercom, call verified
   emergency services, and wait for trained responders. Never pry open doors or
   attempt self-rescue.
2. **Routine certificate query**: Select jurisdiction/state to identify the
   competent lift inspectorate or licensing authority.
3. **Inspection checklist**: Check for displayed certificate number, last
   inspection date, validity/expiry date, and authorized maintenance contact.
4. **Building manager reminder**: Allow recording a local maintenance reminder
   without publishing resident personal data.
5. **Summary**: Produce a privacy-minimized checklist and direct the user to
   official inspectorate channels.

## Jurisdiction metadata

Every published regional route requires issuing authority (state lift
inspectorate / electrical inspectorate), jurisdiction, official source URL,
publication date, verification date, effective and expiry/review dates, and
freshness status (`missing`, `stale`, `conflicting`, `expired`, or `unverified`).
State lift rules vary; never extrapolate one state's rules to another.

## Accessibility and testing

Test emergency warning prominence, keyboard navigation, focus order,
screen-reader announcements, 200%/400% zoom, mobile viewport, missing
certificate data, expired dates, state rule variants, and offline fallback.

## Privacy

Do not collect resident names, flat numbers, phone numbers, or sensitive data in
maintenance reminders or lookup queries. Do not place incident text or exact
addresses in URLs, logs, or analytics.

## Test fixtures

Clearly mark sample inspectorate records and certificate templates as test
fixtures so they cannot be mistaken for verified public records.

## Manual QA

1. Open the lift safety guide route.
2. Verify emergency entrapment actions appear first and prohibit self-rescue.
3. Confirm emergency flow is visually and structurally separated from routine
   certificate lookup.
4. Check certificate checklist handles missing and expired dates clearly.
5. Record a maintenance reminder and verify no resident data is published.
6. Test keyboard navigation, screen-reader labels, zoom, and offline states.

## Source review procedure

Maintainers must record official source title, issuing authority, canonical URL,
publication date, verification date, next-review date, and freshness status.
Future API integrations should enforce server-side validation, role-scoped
moderation, duplicate-safe/retry-safe writes, and a privacy-safe audit trail.
