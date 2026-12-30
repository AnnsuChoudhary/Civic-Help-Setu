export const config = {
  "slug": "school-meal-nutrition-continuity",
  "title": "Emergency public school meal and child nutrition service continuity navigator",
  "intro": "Help families and school communities find official continuity notices for school meals and child nutrition services during closures, disasters or local service interruptions.",
  "caution": "Do not collect child-level records, health information, student names or photographs. A school closure does not automatically confirm a particular alternative meal distribution arrangement.",
  "formTitle": "Record an official meal continuity notice",
  "formDescription": "Capture the district and published service notice only. Do not enter individual student information.",
  "recordsTitle": "Meal continuity notice drafts",
  "recordLabel": "Meal continuity notice",
  "primaryField": "noticeReference",
  "secondaryFields": [
    "district",
    "serviceType",
    "noticeDate"
  ],
  "duplicateFields": [
    "noticeReference",
    "district"
  ],
  "freshnessField": "noticeDate",
  "staleAfterDays": 14,
  "fields": [
    {
      "name": "noticeReference",
      "label": "Notice title / public reference",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceType",
      "label": "Nutrition service",
      "type": "select",
      "required": true,
      "options": [
        "PM POSHAN school meal",
        "Anganwadi supplementary nutrition",
        "Alternative distribution arrangement",
        "Grievance / service interruption notice"
      ]
    },
    {
      "name": "district",
      "label": "District / education block",
      "type": "text",
      "required": true
    },
    {
      "name": "issuingAuthority",
      "label": "Issuing education or welfare authority",
      "type": "text",
      "required": true
    },
    {
      "name": "noticeDate",
      "label": "Notice date",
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
      "name": "continuityArrangement",
      "label": "Published alternative arrangement",
      "type": "textarea",
      "required": true
    },
    {
      "name": "statusNote",
      "label": "Revision or uncertainty note",
      "type": "textarea",
      "required": false
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Check whether the notice is issued by the education or child development authority.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-2",
      "label": "Confirm school, block and district coverage from the notice.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-3",
      "label": "Distinguish an approved alternative arrangement from a suggestion.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-4",
      "label": "Check for conflicting or superseding school notices.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-5",
      "label": "Do not record individual children or beneficiary details.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-6",
      "label": "Check the official grievance route for missed meals or service gaps.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    },
    {
      "id": "check-7",
      "label": "Recheck the source date before sharing the arrangement.",
      "detail": "Confirm district coverage and service instructions from the official education or welfare notice."
    }
  ],
  "steps": [
    "Confirm the responsible education department, district office or ICDS authority.",
    "Open the current PM POSHAN or state nutrition continuity notice.",
    "Compare school-level communication with the district or state authority notice.",
    "Use the official grievance channel for a missed or disrupted service.",
    "Share only the published arrangement and its source date."
  ],
  "sourcePolicy": "No school MIS, beneficiary register or live meal distribution data is connected. The navigator stores public notice metadata only and must never be used to track individual children.",
  "emptyMessage": "Add a source-backed public continuity notice to this local register.",
  "exportName": "school-meal-continuity",
  "storageKey": "civic-help-setu-8128",
  "issue": 8128,
  "reviewMode": false,
  "sources": []
};
