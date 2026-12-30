export const config = {
  "slug": "housing-habitability-inspection-referral",
  "title": "Emergency public housing habitability inspection and temporary accommodation referral guide",
  "intro": "Help residents identify official municipal inspection, disaster housing support, tenant and owner assistance, temporary accommodation and documented appeal channels after a serious housing disruption.",
  "caution": "This platform cannot assess structural safety from photographs or text. Follow official evacuation instructions and do not re-enter a building that authorities have restricted.",
  "formTitle": "Prepare an inspection or accommodation referral",
  "formDescription": "Do not include full home addresses, names of occupants, identity numbers or photographs containing personal information.",
  "recordsTitle": "Local housing referral drafts",
  "recordLabel": "Housing referral",
  "primaryField": "requestType",
  "secondaryFields": [
    "district",
    "housingType",
    "observedOn"
  ],
  "duplicateFields": [
    "requestType",
    "district"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 90,
  "fields": [
    {
      "name": "requestType",
      "label": "Support requested",
      "type": "select",
      "required": true,
      "options": [
        "Municipal habitability inspection",
        "Temporary accommodation referral",
        "Disaster housing assistance",
        "Tenant support / legal aid",
        "Repair or rehabilitation information"
      ]
    },
    {
      "name": "district",
      "label": "District / municipal area",
      "type": "text",
      "required": true
    },
    {
      "name": "housingType",
      "label": "Housing type",
      "type": "select",
      "required": true,
      "options": [
        "Rented accommodation",
        "Owner-occupied home",
        "Public housing",
        "Informal settlement",
        "Other / prefer not to say"
      ]
    },
    {
      "name": "observedOn",
      "label": "Date of disruption",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date official process checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official inspection / relief / legal aid URL",
      "type": "url",
      "required": true
    },
    {
      "name": "summary",
      "label": "Non-identifying description of service need",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Follow official evacuation or restricted-entry instructions.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-2",
      "label": "Do not use this platform to decide whether a building is safe.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-3",
      "label": "Use the district or municipal authority for inspection requests.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-4",
      "label": "Check eligibility and process from the current official relief notice.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-5",
      "label": "Keep tenancy, ownership and identity documents private.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-6",
      "label": "Use verified legal aid and temporary accommodation referrals.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    },
    {
      "id": "check-7",
      "label": "Record the official application or complaint acknowledgement separately.",
      "detail": "Follow official evacuation advice and keep household identity information private."
    }
  ],
  "steps": [
    "Confirm whether the matter is an emergency, municipal inspection request or welfare referral.",
    "Identify the district disaster management authority and municipal engineering office.",
    "Check the current relief, rehabilitation and tenant support rules.",
    "Use the official application channel and request an acknowledgement.",
    "Seek legal aid for disputes about access, tenancy or compensation."
  ],
  "sourcePolicy": "The guide is not an engineering assessment, tenancy adjudication or accommodation booking service. Referrals must be verified with the competent authority before sharing.",
  "emptyMessage": "Prepare a local referral note without adding a full address or occupant identity.",
  "exportName": "housing-habitability-referral",
  "storageKey": "civic-help-setu-8123",
  "issue": 8123,
  "reviewMode": false,
  "sources": []
};
