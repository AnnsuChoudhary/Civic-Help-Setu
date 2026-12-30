export const config = {
  "slug": "public-building-structural-hazard",
  "title": "Emergency public building structural hazard complaint and inspection follow-up tracker",
  "intro": "Prepare reports about visible hazards in public buildings after storms, earthquakes or other incidents, and identify the relevant municipal engineering, public works or building authority.",
  "caution": "This platform cannot determine structural safety or replace professional inspection. Do not enter, climb onto or approach a visibly damaged building; follow official evacuation instructions.",
  "formTitle": "Prepare a public building hazard report",
  "formDescription": "Use an approximate public location and visible observations only. Do not enter an unsafe structure to gather evidence.",
  "recordsTitle": "Local building hazard drafts",
  "recordLabel": "Building hazard report",
  "primaryField": "buildingType",
  "secondaryFields": [
    "district",
    "hazardCategory",
    "observedOn"
  ],
  "duplicateFields": [
    "buildingType",
    "district"
  ],
  "freshnessField": "observedOn",
  "staleAfterDays": 7,
  "fields": [
    {
      "name": "buildingType",
      "label": "Public building type",
      "type": "select",
      "required": true,
      "options": [
        "School",
        "Hospital / health facility",
        "Government office",
        "Community facility",
        "Public market",
        "Other"
      ]
    },
    {
      "name": "hazardCategory",
      "label": "Visible hazard category",
      "type": "select",
      "required": true,
      "options": [
        "Visible cracking or falling material",
        "Storm or flood damage",
        "Damaged access or stairway",
        "Falling façade / ceiling material",
        "Other visible concern"
      ]
    },
    {
      "name": "district",
      "label": "District / approximate location",
      "type": "text",
      "required": true
    },
    {
      "name": "observedOn",
      "label": "Date observed",
      "type": "date",
      "required": true
    },
    {
      "name": "authority",
      "label": "Building owner / authority (if known)",
      "type": "text",
      "required": false
    },
    {
      "name": "sourceUrl",
      "label": "Official inspection / authority URL",
      "type": "url",
      "required": false
    },
    {
      "name": "summary",
      "label": "Non-identifying visual observation",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Keep away from the affected building and falling material.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-2",
      "label": "Do not enter or test the structure.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-3",
      "label": "Follow any evacuation, closure or cordon instructions.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-4",
      "label": "Record an approximate public location and observation date.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-5",
      "label": "Do not state that the building is safe or unsafe.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-6",
      "label": "Use official municipal engineering or public works channels.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    },
    {
      "id": "check-7",
      "label": "Use emergency services for immediate danger to life.",
      "detail": "Stay outside unsafe areas and rely on qualified authority inspections for safety decisions."
    }
  ],
  "steps": [
    "Identify the public building owner or competent municipal authority.",
    "Check whether the district administration has issued a closure or inspection notice.",
    "Prepare a non-identifying observation and safe approximate location.",
    "Submit through the official emergency or building inspection channel.",
    "Rely only on a qualified authority's inspection outcome for safety status."
  ],
  "sourcePolicy": "No structural image analysis, engineering inspection or emergency dispatch integration is provided. Reports are observations only and must not be converted into safety ratings.",
  "emptyMessage": "No building hazard reports have been saved locally.",
  "exportName": "public-building-hazard",
  "storageKey": "civic-help-setu-8118",
  "issue": 8118,
  "reviewMode": false,
  "sources": []
};
