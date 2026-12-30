export const config = {
  "slug": "waste-biomedical-escalation",
  "title": "Emergency waste accumulation and biomedical waste collection escalation directory",
  "intro": "Separate household waste disruption from regulated biomedical waste collection issues and help residents or facilities identify the correct municipal or authorised operator escalation route.",
  "caution": "Do not touch, sort, move, open or transport biomedical or unknown waste. This is a reporting and authority-finding tool, not hazardous waste handling guidance.",
  "formTitle": "Prepare a waste collection escalation record",
  "formDescription": "Record public service information only. Do not enter patient names, clinical details or photographs of identifiable people.",
  "recordsTitle": "Local waste escalation records",
  "recordLabel": "Waste escalation record",
  "primaryField": "wasteStream",
  "secondaryFields": [
    "district",
    "responsibleAuthority",
    "observedOn"
  ],
  "duplicateFields": [
    "wasteStream",
    "district"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 30,
  "fields": [
    {
      "name": "wasteStream",
      "label": "Waste stream",
      "type": "select",
      "required": true,
      "options": [
        "Household / municipal solid waste",
        "Biomedical / regulated healthcare waste"
      ]
    },
    {
      "name": "issueCategory",
      "label": "Collection issue",
      "type": "select",
      "required": true,
      "options": [
        "Missed collection",
        "Accumulation at public location",
        "Authorised operator concern",
        "Facility collection interruption",
        "Unclear municipal responsibility"
      ]
    },
    {
      "name": "district",
      "label": "District / municipal area",
      "type": "text",
      "required": true
    },
    {
      "name": "responsibleAuthority",
      "label": "Municipal body / authorised operator",
      "type": "text",
      "required": false
    },
    {
      "name": "observedOn",
      "label": "Date observed",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date authority information checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official authority or authorised operator URL",
      "type": "url",
      "required": true
    },
    {
      "name": "summary",
      "label": "Non-technical, non-identifying observation",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Select the correct waste stream before preparing a report.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-2",
      "label": "Never handle or move biomedical or unknown waste.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-3",
      "label": "Do not mix household and regulated biomedical waste pathways.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-4",
      "label": "Check the authorised biomedical waste operator and facility responsibility.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-5",
      "label": "Use the municipal channel for household collection failures.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-6",
      "label": "Record source and last-checked date for operator information.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    },
    {
      "id": "check-7",
      "label": "Avoid patient, staff and facility security details.",
      "detail": "Keep the two waste streams separate and follow official handling and collection rules."
    }
  ],
  "steps": [
    "Identify whether the issue concerns municipal solid waste or regulated biomedical waste.",
    "For biomedical waste, confirm the authorised operator through the state pollution control board or competent authority.",
    "For household collection, confirm ward-level municipal responsibility.",
    "Report the service failure through the official channel without handling the waste.",
    "Keep the authority acknowledgement and follow its escalation process."
  ],
  "sourcePolicy": "No operator registry or live collection feed is connected. The directory does not certify operator authorisation; confirm current authorisation with the relevant state pollution control board or competent authority.",
  "emptyMessage": "No waste escalation records have been prepared locally.",
  "exportName": "waste-collection-escalation",
  "storageKey": "civic-help-setu-8129",
  "issue": 8129,
  "reviewMode": false,
  "sources": []
};
