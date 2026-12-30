export const config = {
  "issue": 8141,
  "slug": "emergency-service-directory-audit",
  "title": "Emergency response service directory data quality and authority audit dashboard",
  "intro": "A source-provenance and quality-review workspace for emergency service directory maintainers. Track ownership, verification dates, expiry, duplicates, broken links and correction queues without presenting unverified records as confirmed.",
  "caution": "Public safety information can change quickly. A missing or stale directory entry must never be treated as proof that a service is unavailable. Follow the issuing authority's current emergency instructions.",
  "formTitle": "Register a directory record for review",
  "formDescription": "Capture public service metadata only. Never enter staff personal details, private phone numbers or sensitive operational information.",
  "recordsTitle": "Directory quality review queue",
  "recordLabel": "Directory record",
  "primaryField": "serviceName",
  "secondaryFields": [
    "serviceType",
    "jurisdiction",
    "ownerAuthority"
  ],
  "duplicateFields": [
    "serviceName",
    "jurisdiction"
  ],
  "freshnessField": "verifiedOn",
  "staleAfterDays": 30,
  "reviewMode": true,
  "fields": [
    {
      "name": "serviceName",
      "label": "Public service name",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceType",
      "label": "Service category",
      "type": "select",
      "required": true,
      "options": [
        "Emergency control room",
        "Hospital",
        "Shelter",
        "Transport",
        "Water and utilities",
        "Relief service",
        "Other"
      ]
    },
    {
      "name": "jurisdiction",
      "label": "District / jurisdiction",
      "type": "text",
      "required": true
    },
    {
      "name": "ownerAuthority",
      "label": "Owning authority",
      "type": "text",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official source URL",
      "type": "url",
      "required": true
    },
    {
      "name": "verifiedOn",
      "label": "Last verified date",
      "type": "date",
      "required": true
    },
    {
      "name": "expiryDate",
      "label": "Published expiry date",
      "type": "date",
      "required": false
    },
    {
      "name": "qualityIssue",
      "label": "Quality issue",
      "type": "select",
      "required": true,
      "options": [
        "Broken link",
        "Duplicate record",
        "Missing owner",
        "Expired information",
        "Unclear jurisdiction",
        "Conflicting details",
        "Correction requested"
      ]
    }
  ],
  "checklist": [
    "Confirm the authority owns this service record.",
    "Open the source and verify it is an official publication.",
    "Check district and service-area boundaries.",
    "Compare for duplicate or overlapping entries.",
    "Check verification and expiry dates.",
    "Remove personal staff data from the public record.",
    "Record the correction reason and evidence.",
    "Request an independent second review before publishing."
  ],
  "steps": [
    "Confirm the source owner and jurisdiction with the responsible department.",
    "Check the current source page and capture its publication or update date.",
    "Resolve duplicate and conflicting records without merging uncertain identities.",
    "Keep an append-only change history in the production system before publication.",
    "Publish only through the authorised maintainer workflow and schedule the next review."
  ],
  "sourcePolicy": "This branch provides a local review queue only. No production directory API, staff identity provider or server-side audit ledger is connected. Only verified official URLs should be entered; record ownership and review decisions must be confirmed in the maintained source system.",
  "emptyMessage": "Add a public service record to begin a local quality review.",
  "exportName": "emergency-directory-audit",
  "storageKey": "civic-help-setu-8141"
};
