export const config = {
  "slug": "vaccine-cold-chain-continuity",
  "title": "Emergency cold-chain disruption and public vaccine service continuity tracker",
  "intro": "Track authorised health-department notices about vaccination service interruptions, affected sites, rescheduling instructions and official referral information during power or transport disruption.",
  "caution": "Only authorised health officials determine whether vaccine stock is usable. Do not publish sensitive inventory, security details or patient information, and do not infer stock safety from outage reports.",
  "formTitle": "Record an authorised vaccination service notice",
  "formDescription": "Use public service notices only. Do not enter patient details, vaccine batch numbers or sensitive stock information.",
  "recordsTitle": "Public vaccine service continuity notices",
  "recordLabel": "Vaccine continuity notice",
  "primaryField": "facilityName",
  "secondaryFields": [
    "district",
    "serviceStatus",
    "publishedOn"
  ],
  "duplicateFields": [
    "facilityName",
    "district"
  ],
  "freshnessField": "publishedOn",
  "staleAfterDays": 7,
  "fields": [
    {
      "name": "facilityName",
      "label": "Public vaccination facility / service name",
      "type": "text",
      "required": true
    },
    {
      "name": "district",
      "label": "District / service area",
      "type": "text",
      "required": true
    },
    {
      "name": "serviceStatus",
      "label": "Published service status",
      "type": "select",
      "required": true,
      "options": [
        "Temporarily interrupted",
        "Rescheduling announced",
        "Service resumed",
        "Alternative facility announced",
        "Status unclear"
      ]
    },
    {
      "name": "publishedOn",
      "label": "Notice publication date",
      "type": "date",
      "required": true
    },
    {
      "name": "issuingAuthority",
      "label": "Issuing health authority",
      "type": "text",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official health department notice URL",
      "type": "url",
      "required": true
    },
    {
      "name": "rescheduleInstructions",
      "label": "Published rescheduling guidance",
      "type": "textarea",
      "required": false
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Confirm the notice is issued by an authorised health department.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-2",
      "label": "Record the affected service and facility as published.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-3",
      "label": "Check for later rescheduling or reopening notices.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-4",
      "label": "Do not publish stock inventory, batch or security details.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-5",
      "label": "Do not assess vaccine usability or cold-chain compliance.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-6",
      "label": "Do not collect patient or beneficiary details.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    },
    {
      "id": "check-7",
      "label": "Refer residents to the official facility or health authority.",
      "detail": "Use only public notices and leave stock usability decisions to authorised health officials."
    }
  ],
  "steps": [
    "Check the district or state health department's official notice.",
    "Confirm the affected facility and service scope.",
    "Share only published rescheduling or alternative facility instructions.",
    "Direct clinical questions to authorised health professionals.",
    "Update the notice when the health authority publishes a correction."
  ],
  "sourcePolicy": "This tracker does not connect to temperature sensors, vaccine inventory or facility systems. Only authorised officials can determine stock usability and clinical service continuity.",
  "emptyMessage": "No public vaccination continuity notices have been recorded locally.",
  "exportName": "vaccine-service-continuity",
  "storageKey": "civic-help-setu-8119",
  "issue": 8119,
  "reviewMode": false,
  "sources": []
};
