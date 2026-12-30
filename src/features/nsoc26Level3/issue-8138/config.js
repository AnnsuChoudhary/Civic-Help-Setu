export const config = {
  "slug": "emergency-water-tanker-schedule",
  "title": "Public emergency water tanker schedule and supply failure escalation hub",
  "intro": "Compare officially published emergency tanker schedules and supply-point notices, record missed-service reports and prepare locality-specific escalation notes without claiming live vehicle tracking.",
  "caution": "Schedules can change because of access, weather and operations. This tool does not show live tanker positions, guarantee delivery times or confirm water quality.",
  "formTitle": "Add a published schedule or missed-service record",
  "formDescription": "Record the source and publication date. Do not include household identity numbers or private contact details.",
  "recordsTitle": "Local supply notices and reports",
  "recordLabel": "Water supply record",
  "primaryField": "locality",
  "secondaryFields": [
    "provider",
    "serviceDate",
    "serviceType"
  ],
  "duplicateFields": [
    "locality",
    "serviceDate"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 2,
  "fields": [
    {
      "name": "serviceType",
      "label": "Record type",
      "type": "select",
      "required": true,
      "options": [
        "Published tanker schedule",
        "Public supply point notice",
        "Missed scheduled service",
        "Supply failure escalation"
      ]
    },
    {
      "name": "locality",
      "label": "Ward / locality",
      "type": "text",
      "required": true
    },
    {
      "name": "provider",
      "label": "Water provider / authority",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceDate",
      "label": "Published service date",
      "type": "date",
      "required": true
    },
    {
      "name": "publishedWindow",
      "label": "Published time window",
      "type": "text",
      "required": false
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date source was checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official schedule or complaint URL",
      "type": "url",
      "required": true
    },
    {
      "name": "statusNote",
      "label": "Notice or failure details",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Confirm the ward or service boundary from an official source.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-2",
      "label": "Check whether the schedule is current for the stated date.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-3",
      "label": "Distinguish planned service from a resident-reported missed delivery.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-4",
      "label": "Check for duplicate schedules from overlapping providers.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-5",
      "label": "Do not infer vehicle location or arrival time.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-6",
      "label": "Use the official water authority grievance channel for failures.",
      "detail": "Verify this detail against the current official water service notice."
    },
    {
      "id": "check-7",
      "label": "Escalate water quality concerns through the designated public health authority.",
      "detail": "Verify this detail against the current official water service notice."
    }
  ],
  "steps": [
    "Confirm the water provider and ward-level service responsibility.",
    "Compare the service date and published window with the latest official notice.",
    "Record missed service as a report, not an authority-confirmed outage.",
    "Use the official complaint channel and keep its acknowledgement.",
    "Check for revised schedules before sharing any notice."
  ],
  "sourcePolicy": "No live tanker GPS, dispatch API or water-quality feed is connected. Schedules remain source-attributed snapshots; expired or unverified records must not be described as current.",
  "emptyMessage": "No schedule or missed-service records have been saved in this browser.",
  "exportName": "emergency-water-tanker",
  "storageKey": "civic-help-setu-8138",
  "issue": 8138,
  "reviewMode": false,
  "sources": []
};
