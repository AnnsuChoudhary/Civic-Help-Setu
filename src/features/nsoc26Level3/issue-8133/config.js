export const config = {
  "slug": "cremation-burial-disruption",
  "title": "Emergency public cremation and burial facility disruption complaint workflow",
  "intro": "Prepare respectful reports about public cremation or burial facility disruption, published service interruptions, accessibility barriers and unclear municipal arrangements.",
  "caution": "Do not enter family names, deceased-person details, religious identifiers or private case information. Confirm current operating arrangements directly with the responsible local authority.",
  "formTitle": "Prepare a facility disruption report",
  "formDescription": "Use the public facility name or area and describe only the service disruption.",
  "recordsTitle": "Local facility disruption drafts",
  "recordLabel": "Facility disruption report",
  "primaryField": "facilityName",
  "secondaryFields": [
    "district",
    "disruptionType",
    "observedOn"
  ],
  "duplicateFields": [
    "facilityName",
    "district"
  ],
  "freshnessField": "observedOn",
  "staleAfterDays": 7,
  "fields": [
    {
      "name": "facilityName",
      "label": "Public facility name / reference",
      "type": "text",
      "required": true
    },
    {
      "name": "facilityType",
      "label": "Facility type",
      "type": "select",
      "required": true,
      "options": [
        "Public crematorium",
        "Public burial ground",
        "Municipal service facility",
        "Other"
      ]
    },
    {
      "name": "district",
      "label": "District / municipal area",
      "type": "text",
      "required": true
    },
    {
      "name": "disruptionType",
      "label": "Published or observed disruption",
      "type": "select",
      "required": true,
      "options": [
        "Temporary closure",
        "Access disruption",
        "Published service interruption",
        "Unclear municipal arrangement",
        "Public facility maintenance issue"
      ]
    },
    {
      "name": "observedOn",
      "label": "Date observed or notice published",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official municipal notice or grievance URL",
      "type": "url",
      "required": false
    },
    {
      "name": "summary",
      "label": "Non-sensitive service description",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Use respectful, neutral language.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-2",
      "label": "Do not enter names or details of deceased persons or families.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-3",
      "label": "Check the municipal authority's current facility notice.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-4",
      "label": "Distinguish an official closure notice from an unverified observation.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-5",
      "label": "Check accessibility and alternative public arrangements where published.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-6",
      "label": "Use the official municipal complaint channel.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    },
    {
      "id": "check-7",
      "label": "Keep private family documents outside this public-information tool.",
      "detail": "Confirm the published municipal arrangement while protecting family privacy."
    }
  ],
  "steps": [
    "Identify the municipal body or public authority responsible for the facility.",
    "Check the latest operating notice and any revised service arrangement.",
    "Prepare a non-identifying description of the disruption.",
    "Contact the authority through its published grievance route.",
    "Check the authority's updated notice before advising others about availability."
  ],
  "sourcePolicy": "The workspace is not a booking system and does not confirm facility capacity, operating hours or service availability. Do not use it to publish private funeral or family information.",
  "emptyMessage": "No facility disruption drafts are stored locally.",
  "exportName": "cremation-burial-disruption",
  "storageKey": "civic-help-setu-8133",
  "issue": 8133,
  "reviewMode": false,
  "sources": []
};
