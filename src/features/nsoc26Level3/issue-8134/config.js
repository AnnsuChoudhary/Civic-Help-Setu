export const config = {
  "slug": "shelter-service-gap-escalation",
  "title": "Public emergency shelter overcrowding and service gap authority escalation guide",
  "intro": "Prepare reports about publicly observable shelter service gaps such as inaccessible sanitation, unclear registration instructions, missing accessibility support or a published closure.",
  "caution": "Do not publish occupancy estimates, resident identities, shelter security arrangements or sensitive shelter locations. Community reports remain unverified until an authorised agency reviews them.",
  "formTitle": "Prepare a shelter service-gap report",
  "formDescription": "Describe a public service gap without identifying residents or disclosing protected shelter information.",
  "recordsTitle": "Local shelter gap reports",
  "recordLabel": "Shelter service-gap report",
  "primaryField": "gapCategory",
  "secondaryFields": [
    "district",
    "shelterType",
    "observedOn"
  ],
  "duplicateFields": [
    "gapCategory",
    "district"
  ],
  "freshnessField": "observedOn",
  "staleAfterDays": 7,
  "fields": [
    {
      "name": "gapCategory",
      "label": "Observed service gap",
      "type": "select",
      "required": true,
      "options": [
        "Accessible sanitation",
        "Registration instructions unclear",
        "Accessibility support unavailable",
        "Published closure or interruption",
        "Water or basic service disruption",
        "Other public service gap"
      ]
    },
    {
      "name": "district",
      "label": "District / public service area",
      "type": "text",
      "required": true
    },
    {
      "name": "shelterType",
      "label": "Shelter category",
      "type": "select",
      "required": true,
      "options": [
        "Government relief shelter",
        "Municipal shelter",
        "Public temporary facility",
        "Not known"
      ]
    },
    {
      "name": "observedOn",
      "label": "Date observed",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official shelter notice or authority URL",
      "type": "url",
      "required": false
    },
    {
      "name": "publicReference",
      "label": "Public shelter or notice reference",
      "type": "text",
      "required": false
    },
    {
      "name": "summary",
      "label": "Non-identifying public observation",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Do not disclose resident names, room numbers or shelter security details.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-2",
      "label": "Avoid estimating occupancy or publishing capacity figures from observation.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-3",
      "label": "Record only a publicly observable service gap.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-4",
      "label": "Check the official shelter notice and district authority.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-5",
      "label": "Mark community observations as unverified.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-6",
      "label": "Do not photograph or identify residents.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    },
    {
      "id": "check-7",
      "label": "Use the official emergency channel for immediate threats to life.",
      "detail": "Protect shelter residents and distinguish observations from verified authority information."
    }
  ],
  "steps": [
    "Confirm the responsible district disaster management or municipal authority.",
    "Check the official shelter notice for current access and service information.",
    "Submit a privacy-safe report through the authority's official channel.",
    "Retain the complaint reference without publishing it alongside sensitive details.",
    "Update the public note only when an authorised agency confirms a change."
  ],
  "sourcePolicy": "This tool does not display shelter occupancy, resident lists or live operational status. Community observations are local drafts and must not be presented as verified agency findings.",
  "emptyMessage": "No service-gap reports have been saved in this browser.",
  "exportName": "shelter-service-gap",
  "storageKey": "civic-help-setu-8134",
  "issue": 8134,
  "reviewMode": false,
  "sources": []
};
