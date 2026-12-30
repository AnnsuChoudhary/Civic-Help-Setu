export const config = {
  "slug": "food-safety-incident-notices",
  "title": "Emergency public food safety incident notice and inspection authority tracker",
  "intro": "Track official food-safety incident notices affecting public distribution points, relief kitchens and community facilities, with issuing authority, affected area, corrections and complaint routes.",
  "caution": "The platform does not test food or determine whether food is safe or unsafe. Follow official recall, inspection and public-health instructions; do not rely on unverified community claims.",
  "formTitle": "Record an official food-safety notice",
  "formDescription": "Enter only published notice details. Do not name patients, complainants or private individuals.",
  "recordsTitle": "Incident notice register",
  "recordLabel": "Food-safety notice",
  "primaryField": "noticeTitle",
  "secondaryFields": [
    "affectedArea",
    "issuingAuthority",
    "noticeDate"
  ],
  "duplicateFields": [
    "noticeTitle",
    "affectedArea"
  ],
  "freshnessField": "noticeDate",
  "staleAfterDays": 30,
  "fields": [
    {
      "name": "noticeTitle",
      "label": "Official notice title / reference",
      "type": "text",
      "required": true
    },
    {
      "name": "incidentType",
      "label": "Notice category",
      "type": "select",
      "required": true,
      "options": [
        "Official recall",
        "Inspection notice",
        "Public advisory",
        "Complaint channel update",
        "Correction or withdrawal"
      ]
    },
    {
      "name": "affectedArea",
      "label": "Affected public area / facility type",
      "type": "text",
      "required": true
    },
    {
      "name": "issuingAuthority",
      "label": "Issuing authority",
      "type": "text",
      "required": true
    },
    {
      "name": "noticeDate",
      "label": "Notice publication date",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official notice URL",
      "type": "url",
      "required": true
    },
    {
      "name": "noticeStatus",
      "label": "Notice status",
      "type": "select",
      "required": true,
      "options": [
        "Active notice",
        "Corrected notice",
        "Withdrawn notice",
        "Status unclear"
      ]
    },
    {
      "name": "summary",
      "label": "Plain-language summary of published facts",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Confirm the notice is published by an authorised food-safety body.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-2",
      "label": "Record the issuing authority and original notice reference.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-3",
      "label": "Keep affected area and facility scope exactly as published.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-4",
      "label": "Check for later corrections, withdrawals or superseding notices.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-5",
      "label": "Separate public complaints from official inspection findings.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-6",
      "label": "Do not label food safe or unsafe based on user reports.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    },
    {
      "id": "check-7",
      "label": "Link to the official complaint or enforcement channel.",
      "detail": "Check the issuing authority's notice and later corrections before sharing."
    }
  ],
  "steps": [
    "Open the original authority notice and confirm its status.",
    "Check whether a later notice changes the affected product, area or date.",
    "Summarise only the facts stated by the issuing authority.",
    "Route new complaints through the official FSSAI or state authority channel.",
    "Update or withdraw the public summary when the authority changes its notice."
  ],
  "sourcePolicy": "The tracker stores a local copy of public notice metadata only. It does not ingest FSSAI feeds or make independent safety determinations; all status labels must match the issuing authority's current publication.",
  "emptyMessage": "Add an official notice reference to begin a local incident register.",
  "exportName": "food-safety-notices",
  "storageKey": "civic-help-setu-8137",
  "issue": 8137,
  "reviewMode": false,
  "sources": []
};
