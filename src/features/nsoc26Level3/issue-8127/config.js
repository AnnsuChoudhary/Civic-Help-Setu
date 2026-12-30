export const config = {
  "slug": "telecom-outage-relief-access",
  "title": "Emergency public internet and telecom outage grievance and relief access navigator",
  "intro": "Prepare telecom outage reports, identify official operator and regulator grievance routes, and keep offline-readable alternatives available when digital services are disrupted.",
  "caution": "Never enter phone passwords, OTPs, SIM PINs or full subscriber identity data. This tool does not show live network coverage or guarantee restoration times.",
  "formTitle": "Prepare a telecom outage grievance",
  "formDescription": "Use an approximate locality and provider. Keep subscriber identifiers and private account details out of the draft.",
  "recordsTitle": "Local outage and grievance drafts",
  "recordLabel": "Telecom outage report",
  "primaryField": "operator",
  "secondaryFields": [
    "district",
    "serviceType",
    "observedOn"
  ],
  "duplicateFields": [
    "operator",
    "district"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 3,
  "fields": [
    {
      "name": "operator",
      "label": "Telecom operator / provider",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceType",
      "label": "Affected service",
      "type": "select",
      "required": true,
      "options": [
        "Mobile voice",
        "Mobile data",
        "Fixed broadband",
        "Public Wi-Fi",
        "Emergency communication access"
      ]
    },
    {
      "name": "district",
      "label": "District / approximate locality",
      "type": "text",
      "required": true
    },
    {
      "name": "observedOn",
      "label": "Outage start / observation date",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date official outage information checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Operator or regulator grievance URL",
      "type": "url",
      "required": true
    },
    {
      "name": "impact",
      "label": "Non-sensitive service impact",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Check whether the issue is local, provider-wide or device-specific without sharing credentials.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-2",
      "label": "Record the approximate locality, provider and observation date.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-3",
      "label": "Use the operator's official complaint channel first where required.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-4",
      "label": "Escalate unresolved complaints through the current regulator process.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-5",
      "label": "Keep offline emergency numbers and printed instructions available.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-6",
      "label": "Do not share OTPs, passwords or SIM authentication codes.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    },
    {
      "id": "check-7",
      "label": "Do not assume a public Wi-Fi point is available unless officially listed.",
      "detail": "Use official operator or regulator information and keep subscriber credentials private."
    }
  ],
  "steps": [
    "Check the operator's official outage and maintenance notices.",
    "Register a complaint using the operator's own verified channel.",
    "Retain the complaint docket or service request reference privately.",
    "Escalate unresolved complaints through the current DoT/TRAI consumer grievance process.",
    "Use available non-digital emergency communication options if connectivity remains unavailable."
  ],
  "sourcePolicy": "No carrier network API or outage telemetry is connected. Outage status and restoration estimates must come only from the operator or competent public authority and must be timestamped.",
  "emptyMessage": "No outage grievance drafts have been saved in this browser.",
  "exportName": "telecom-outage-grievance",
  "storageKey": "civic-help-setu-8127",
  "issue": 8127,
  "reviewMode": false,
  "sources": []
};
