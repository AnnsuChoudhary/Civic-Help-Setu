export const config = {
  "slug": "roadwork-excavation-hazard-report",
  "title": "Emergency public roadwork and excavation hazard authority reporting tool",
  "intro": "Prepare a privacy-conscious report about exposed excavations, missing barricades, damaged worksite protection or blocked pedestrian access, with a road-owner and jurisdiction check.",
  "caution": "Do not approach, enter, touch or attempt to repair an excavation. Keep a safe distance and follow local emergency instructions. This tool cannot determine hazard severity or confirm that a site is safe.",
  "formTitle": "Prepare a road hazard report",
  "formDescription": "Use an approximate public location. Do not include faces, vehicle plates, home interiors or identifying details.",
  "recordsTitle": "Local hazard report drafts",
  "recordLabel": "Road hazard report",
  "primaryField": "hazardType",
  "secondaryFields": [
    "locality",
    "roadOwner",
    "observedOn"
  ],
  "duplicateFields": [
    "hazardType",
    "locality"
  ],
  "freshnessField": "observedOn",
  "staleAfterDays": 14,
  "fields": [
    {
      "name": "hazardType",
      "label": "Observed hazard",
      "type": "select",
      "required": true,
      "options": [
        "Open excavation",
        "Missing or damaged barricade",
        "Uncovered utility opening",
        "Blocked footpath",
        "Unsafe temporary diversion",
        "Debris obstructing public access",
        "Other"
      ]
    },
    {
      "name": "locality",
      "label": "Approximate location / landmark",
      "type": "text",
      "required": true
    },
    {
      "name": "roadOwner",
      "label": "Likely road-owning agency",
      "type": "select",
      "required": true,
      "options": [
        "Municipal body",
        "State PWD",
        "National highway authority",
        "Development authority",
        "Utility agency",
        "Unknown"
      ]
    },
    {
      "name": "observedOn",
      "label": "Date observed",
      "type": "date",
      "required": true
    },
    {
      "name": "worksiteReference",
      "label": "Public worksite or permit reference",
      "type": "text",
      "required": false
    },
    {
      "name": "sourceUrl",
      "label": "Official work notice or authority URL",
      "type": "url",
      "required": false
    },
    {
      "name": "summary",
      "label": "Non-identifying observations",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Stay outside the affected or barricaded area.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-2",
      "label": "Use a landmark or approximate public location only.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-3",
      "label": "Note the observation date and visible condition.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-4",
      "label": "Do not confront workers or move barriers.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-5",
      "label": "Check whether a public work notice names the road owner.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-6",
      "label": "Remove faces, number plates and private details from evidence.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    },
    {
      "id": "check-7",
      "label": "Use the official emergency channel if there is immediate danger.",
      "detail": "Confirm this step before sharing a report or contacting an authority."
    }
  ],
  "steps": [
    "Identify whether the road belongs to a municipal, state, national or utility authority.",
    "Check published work notices and permit details where available.",
    "Send the report through the verified authority channel, not this local workspace.",
    "Retain the official complaint reference and check status with the authority.",
    "Do not return to the hazard area to gather additional evidence."
  ],
  "sourcePolicy": "No live GIS, permit database or agency-routing service is connected. Agency selection is a preparation aid only; confirm the road owner through official work notices or the relevant public authority.",
  "emptyMessage": "Create a local draft using an approximate location and safe observations.",
  "exportName": "road-excavation-hazard",
  "storageKey": "civic-help-setu-8139",
  "issue": 8139,
  "reviewMode": false,
  "sources": []
};
