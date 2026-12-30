# Emergency childcare and temporary care navigator

## Purpose
Help residents identify and verify officially announced temporary childcare, child protection and family support services during disasters or major disruptions, with district routing and safeguarding checks.

## Safety and privacy
Do not enter children's names, photographs, school identifiers, addresses, case histories or health information. Do not rely on informal offers or unverified providers. If a child is in immediate danger, contact the appropriate emergency or child-protection authority directly; this page is not a placement service.

## Authority ownership
Service responsibility may be split across the district administration, statutory child-welfare authorities, municipal bodies, welfare departments and facility operators. Confirm the competent office for the exact locality and service. Do not treat an informal provider, forwarded contact or community post as proof of authorisation or availability.

## User workflow
1. Read the safety and privacy notice.
2. Record only a general locality and non-identifying service concern.
3. Check the latest official notice and the issuing authority.
4. Confirm provider or facility authorisation, coverage and current process through the competent government department.
5. Use the official referral or complaint route independently.
6. Keep case references and personal family information private; do not enter them into this page.

## Data and notice lifecycle
Every notice should identify its issuer, jurisdiction, source URL, last-checked date and status. Corrections, withdrawals and closures should remain distinguishable from active notices. Missing data must be labelled unknown or unavailable, not interpreted as confirmation of service.

## Safeguarding requirements
Do not publish names, photos, personal addresses, school details, case histories, medical information, resident counts or protected facility/security details. A future production implementation must use a confidential, access-controlled referral process and comply with applicable child-protection and privacy obligations.

## Testing and update process
Tests cover required field validation, source-backed notice records, catalogue registration and the unavailable-live-feed state. A production directory needs an identified source steward, official authorisation records, review dates, correction history, role-based publishing and an incident response process for inaccurate listings.

## Limitations
This client-side guide does not arrange childcare or accommodation, verify a provider, determine eligibility, measure shelter capacity, inspect a facility, dispatch emergency help or submit a case. It includes no live local contacts or current availability claims. Production use requires authority-approved data, secure backend workflows and safeguarding review.

## Specialist provider-verification workflow

The specialist tab separates a public service listing from an actual child-protection referral. It allows maintainers to review broad service coverage, provider category, published service type, accessibility information, authority source and last-check date. It does not collect a child case or make a placement.

### Safeguarding and privacy rules

The platform must not request or publish a child's name, date of birth, phone number, school/roll number, medical or allergy details, disability record, photograph, case-file number or family address. Do not add free-text fields that invite a parent or child to describe a sensitive case.

A referral to a competent authority may require additional information through that authority's own protected channel. This page should direct users to that process without copying sensitive information into the civic guide platform.

### Provider verification states

| State | Meaning | Public behaviour |
|---|---|---|
| Awaiting confirmation | A service has been mentioned but authorisation is not established | Do not present as an authorised provider |
| Unverified | Source or last-check date is missing | Show uncertainty and require a fresh check |
| Authority-confirmed | Competent authority confirmation is recorded by a maintainer | Reconfirm before making a referral |
| Published | Local directory status after review | Still subject to source freshness |
| Suspended | Listing is paused pending review | Do not recommend as currently available |
| Withdrawn | Authority or maintainer has withdrawn the listing | Retain a withdrawal state; do not show as active |

A publicly visible provider name or social media post is not sufficient evidence of authorisation. The source must be an authority-published notice or official directory, and the maintainer must record the last date checked.

### Minimum directory record

- broad district or service area;
- publicly named provider;
- provider category;
- authority authorisation state;
- published service type;
- accessibility information where officially supplied;
- official source URL;
- last-checked date;
- local review status.

No child-level record is part of the directory schema.

### Accessibility and safe access

Where an official source publishes information about physical accessibility, language support, opening arrangements or safe access procedures, the maintainer may summarise those details with a source link. Do not infer availability, capacity, staffing, eligibility or operating hours. If the authority has not published a detail, display “not supplied” rather than guessing.

### User-facing referral steps

1. Identify the district or broad service area.
2. Open the current child-protection or district authority source.
3. Confirm that the service is publicly announced and authorised.
4. Review the authority's published eligibility and access process, if available.
5. Contact the authority through its official channel.
6. Share sensitive child/family details only through the protected official process and only when required.
7. Keep the authority's acknowledgement privately; the local reference is not a referral receipt.

### Maintainer review procedure

1. Confirm the source publisher is the competent district or child-protection authority.
2. Check provider authorisation, not merely provider name or publicity.
3. Verify that the notice applies to the selected district and service type.
4. Record the exact source URL and last-checked date.
5. Confirm accessibility information from the same or another official source.
6. Re-check a listing before referral if the source is stale.
7. Suspend or withdraw a listing when the authority changes its status.
8. Preserve a correction history in any future backend.
9. Do not import child case files or personal referral details into the public directory.
10. Escalate unclear safeguarding status to an authorised maintainer.

### Test coverage and production boundary

Tests cover child personal-data detection, source URL validation, provider authorisation before publication, duplicate listing detection, stale/unverified provider states, constrained status transitions, local reference disclaimers and export safety.

The current feature is a front-end service navigator. It does not verify providers against a live government registry, process child-protection referrals, perform background checks, confirm capacity, store child records, or provide emergency placement. A production implementation requires an authority-owned source, safeguarding review, access controls, privacy impact assessment and a separate secure referral channel.
