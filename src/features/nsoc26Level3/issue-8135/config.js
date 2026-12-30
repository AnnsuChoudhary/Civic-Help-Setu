export const config = {
  "slug": "emergency-childcare-safe-care",
  "title": "Emergency public childcare and safe temporary care service navigator",
  "intro": "Find and compare official temporary childcare, child-protection and family-support service notices during disasters or large-scale disruptions, with provider authorisation and source dates.",
  "caution": "Never publish a child's name, image, school, exact location or case details. Use only authorised government or formally recognised services; informal offers are not verified care providers.",
  "formTitle": "Record an officially announced childcare service",
  "formDescription": "Capture public service metadata only. Do not enter child or family case information.",
  "recordsTitle": "Temporary care service directory drafts",
  "recordLabel": "Childcare service entry",
  "primaryField": "serviceName",
  "secondaryFields": [
    "district",
    "providerAuthority",
    "serviceType"
  ],
  "duplicateFields": [
    "serviceName",
    "district"
  ],
  "freshnessField": "verifiedOn",
  "staleAfterDays": 14,
  "fields": [
    {
      "name": "serviceName",
      "label": "Published service name",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceType",
      "label": "Service type",
      "type": "select",
      "required": true,
      "options": [
        "Temporary childcare",
        "Child protection referral",
        "Family support",
        "Anganwadi continuity",
        "Emergency helpline or desk"
      ]
    },
    {
      "name": "district",
      "label": "District / coverage area",
      "type": "text",
      "required": true
    },
    {
      "name": "providerAuthority",
      "label": "Authorising government authority",
      "type": "text",
      "required": true
    },
    {
      "name": "eligibility",
      "label": "Published eligibility summary",
      "type": "textarea",
      "required": false
    },
    {
      "name": "verifiedOn",
      "label": "Date service information was checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official service notice URL",
      "type": "url",
      "required": true
    },
    {
      "name": "accessibility",
      "label": "Published accessibility information",
      "type": "textarea",
      "required": false
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Confirm the service is announced by an authorised government body.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-2",
      "label": "Check whether the provider is formally recognised for the stated service.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-3",
      "label": "Verify the district and coverage area from the notice.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-4",
      "label": "Record published eligibility without adding assumptions.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-5",
      "label": "Check source date and whether the service is still active.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-6",
      "label": "Do not publish child identities, photos or case histories.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    },
    {
      "id": "check-7",
      "label": "Use official child-protection channels for urgent safeguarding concerns.",
      "detail": "Confirm the provider, district scope and safeguarding information through an official source."
    }
  ],
  "steps": [
    "Check the district child protection unit and state child welfare department notices.",
    "Confirm provider authorisation and service coverage directly with the authority.",
    "Explain access steps only where they are officially published.",
    "Refer urgent child-protection concerns to the official helpline or competent authority.",
    "Recheck the listing before sharing it with a family."
  ],
  "sourcePolicy": "This directory is not a provider accreditation system or child case-management service. Listings remain unverified until an authorised authority confirms the service and its current availability.",
  "emptyMessage": "No official temporary care listings have been added to this local directory.",
  "exportName": "emergency-childcare-directory",
  "storageKey": "civic-help-setu-8135",
  "issue": 8135,
  "reviewMode": false,
  "sources": []
};
