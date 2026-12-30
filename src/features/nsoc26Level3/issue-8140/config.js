export const config = {
  "issue": 8140,
  "slug": "emergency-relief-language-assistance",
  "title": "Public emergency relief grievance language assistance and form preparation workspace",
  "intro": "Help residents understand official disaster-relief grievance forms, prepare non-sensitive information, identify language assistance and export a reviewable draft without submitting it.",
  "caution": "Do not enter Aadhaar, bank, account, health or other sensitive identifiers. Language support availability must be confirmed with the issuing authority; this tool does not certify translations.",
  "formTitle": "Prepare a relief grievance summary",
  "formDescription": "Use plain language and avoid names, full identity numbers, bank details or confidential case information.",
  "recordsTitle": "Prepared grievance drafts",
  "recordLabel": "Relief grievance draft",
  "primaryField": "grievanceTopic",
  "secondaryFields": [
    "state",
    "preferredLanguage",
    "reliefProgramme"
  ],
  "duplicateFields": [
    "grievanceTopic",
    "state"
  ],
  "freshnessField": "formCheckedOn",
  "staleAfterDays": 90,
  "fields": [
    {
      "name": "state",
      "label": "State / union territory",
      "type": "text",
      "required": true
    },
    {
      "name": "district",
      "label": "District",
      "type": "text",
      "required": true
    },
    {
      "name": "reliefProgramme",
      "label": "Relief programme / order",
      "type": "text",
      "required": true
    },
    {
      "name": "grievanceTopic",
      "label": "Grievance topic",
      "type": "select",
      "required": true,
      "options": [
        "Application delay",
        "Eligibility clarification",
        "Payment or benefit discrepancy",
        "Relief material issue",
        "Correction to published record",
        "Other"
      ]
    },
    {
      "name": "preferredLanguage",
      "label": "Preferred language",
      "type": "select",
      "required": true,
      "options": [
        "Hindi",
        "English",
        "Urdu",
        "Bengali",
        "Tamil",
        "Telugu",
        "Marathi",
        "Gujarati",
        "Kannada",
        "Malayalam",
        "Odia",
        "Other"
      ]
    },
    {
      "name": "formCheckedOn",
      "label": "Date official form was checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official form or grievance portal URL",
      "type": "url",
      "required": true
    },
    {
      "name": "summary",
      "label": "Non-sensitive issue summary",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "programme",
      "label": "Identify the relief programme and issuing department",
      "detail": "Confirm the exact scheme, relief order or public notice."
    },
    {
      "id": "form",
      "label": "Open the current official grievance form",
      "detail": "Avoid old PDFs, forwarded messages and unofficial copies."
    },
    {
      "id": "language",
      "label": "Check whether language assistance is actually offered",
      "detail": "Confirm the helpdesk or interpreter with the authority."
    },
    {
      "id": "meaning",
      "label": "Preserve the meaning of official instructions",
      "detail": "Do not change legal terms, eligibility conditions or deadlines."
    },
    {
      "id": "privacy",
      "label": "Remove sensitive identifiers from the draft",
      "detail": "Never enter identity, bank, medical or account details."
    },
    {
      "id": "attachments",
      "label": "Check required attachments and formats",
      "detail": "Use the authority's current list; do not upload private records here."
    },
    {
      "id": "ack",
      "label": "Retain the official acknowledgement after submission",
      "detail": "The local note is not an application or receipt."
    }
  ],
  "steps": [
    "Confirm the relief programme, order number and responsible state or district office.",
    "Check the latest official grievance form and its revision date.",
    "Ask the authority whether assistance is available in the preferred language.",
    "Review the prepared summary before any official submission.",
    "Use the authority's own portal or counter and retain its acknowledgement."
  ],
  "sourcePolicy": "The workspace stores a browser-local preparation draft. It does not translate certified legal text, connect to a government form API or submit grievances. Add only current official form and helpdesk links for the relevant jurisdiction.",
  "emptyMessage": "Prepared grievance notes remain in this browser until removed or exported.",
  "exportName": "emergency-relief-grievance",
  "storageKey": "civic-help-setu-8140"
};
