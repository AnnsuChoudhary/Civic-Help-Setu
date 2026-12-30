export const config = {
  "slug": "ferry-river-crossing-notices",
  "title": "Public emergency ferry and river crossing suspension notice directory",
  "intro": "Track official ferry and river-crossing suspension, reopening and alternate public service notices during floods or severe weather, with route and operator filters.",
  "caution": "Never infer that a crossing is operating from community posts or old timetables. Do not use unofficial crossings; follow the current instructions of the authorised operator and local emergency authority.",
  "formTitle": "Record an official ferry notice",
  "formDescription": "Record the published route, operator, issue date and source. Do not create estimated reopening times.",
  "recordsTitle": "Ferry suspension and reopening notices",
  "recordLabel": "Ferry notice",
  "primaryField": "routeName",
  "secondaryFields": [
    "operator",
    "noticeType",
    "publishedOn"
  ],
  "duplicateFields": [
    "routeName",
    "operator"
  ],
  "freshnessField": "publishedOn",
  "staleAfterDays": 1,
  "fields": [
    {
      "name": "routeName",
      "label": "Ferry / crossing route",
      "type": "text",
      "required": true
    },
    {
      "name": "operator",
      "label": "Authorised operator / authority",
      "type": "text",
      "required": true
    },
    {
      "name": "noticeType",
      "label": "Notice type",
      "type": "select",
      "required": true,
      "options": [
        "Suspension",
        "Restricted service",
        "Reopening notice",
        "Alternate public service",
        "Safety advisory"
      ]
    },
    {
      "name": "publishedOn",
      "label": "Notice publication date",
      "type": "date",
      "required": true
    },
    {
      "name": "effectiveWindow",
      "label": "Published effective period",
      "type": "text",
      "required": false
    },
    {
      "name": "sourceUrl",
      "label": "Official operator / district notice URL",
      "type": "url",
      "required": true
    },
    {
      "name": "accessibility",
      "label": "Published accessibility information",
      "type": "textarea",
      "required": false
    },
    {
      "name": "noticeSummary",
      "label": "Summary of official notice",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Confirm the notice is issued by the authorised operator or district authority.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-2",
      "label": "Check route name and operator identity.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-3",
      "label": "Record publication and effective dates exactly as stated.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-4",
      "label": "Check for a later suspension or reopening notice.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-5",
      "label": "Do not infer service from weather reports or social posts.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-6",
      "label": "Do not recommend unofficial crossings or routes.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    },
    {
      "id": "check-7",
      "label": "Share an official alternative service notice only if published.",
      "detail": "Confirm route scope, effective dates and operator authority before sharing."
    }
  ],
  "steps": [
    "Open the operator or district administration's current notice.",
    "Check whether the notice applies to the exact route and date.",
    "Confirm any alternate service with its authorised operator.",
    "Use offline contact information published by the authority if connectivity is limited.",
    "Recheck the latest notice before travelling."
  ],
  "sourcePolicy": "No vessel tracking, live timetable or weather-to-service inference is connected. An expired or conflicting notice must be marked uncertain until the operator publishes an update.",
  "emptyMessage": "No official ferry notices have been recorded locally.",
  "exportName": "ferry-suspension-notices",
  "storageKey": "civic-help-setu-8124",
  "issue": 8124,
  "reviewMode": false,
  "sources": []
};
