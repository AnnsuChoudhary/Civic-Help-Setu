export const config = {
  "slug": "public-works-repair-escalation",
  "title": "Emergency public works contractor failure and urgent repair escalation tracker",
  "intro": "Connect public observations about urgent road, drainage, water and facility defects with published work orders, responsible departments and formal escalation routes.",
  "caution": "A resident observation is not an engineering inspection. Do not enter unsafe worksites, operate equipment or claim that a contractor breached a contract without an official finding.",
  "formTitle": "Prepare a public works defect report",
  "formDescription": "Use approximate public asset details and a published work-order reference if available.",
  "recordsTitle": "Local public works issue register",
  "recordLabel": "Public works issue",
  "primaryField": "assetType",
  "secondaryFields": [
    "district",
    "responsibleDepartment",
    "observedOn"
  ],
  "duplicateFields": [
    "assetType",
    "district"
  ],
  "freshnessField": "observedOn",
  "staleAfterDays": 30,
  "fields": [
    {
      "name": "assetType",
      "label": "Public asset type",
      "type": "select",
      "required": true,
      "options": [
        "Road",
        "Drainage",
        "Water infrastructure",
        "Public building",
        "Street lighting",
        "Other public facility"
      ]
    },
    {
      "name": "issueCategory",
      "label": "Observed defect",
      "type": "select",
      "required": true,
      "options": [
        "Urgent repair needed",
        "Worksite abandoned",
        "Published work delayed",
        "Repeated defect",
        "Public access disruption"
      ]
    },
    {
      "name": "district",
      "label": "District / locality",
      "type": "text",
      "required": true
    },
    {
      "name": "responsibleDepartment",
      "label": "Responsible department",
      "type": "text",
      "required": false
    },
    {
      "name": "workOrderReference",
      "label": "Published work-order reference",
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
      "name": "sourceUrl",
      "label": "Official work order / notice URL",
      "type": "url",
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
      "label": "Use an approximate location and public asset type.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-2",
      "label": "Check for a published work order or project notice.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-3",
      "label": "Separate a resident observation from an official inspection finding.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-4",
      "label": "Do not enter a worksite or approach machinery.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-5",
      "label": "Do not allege contractor misconduct without verified evidence.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-6",
      "label": "Keep reporter identity and private contact details out of the public draft.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    },
    {
      "id": "check-7",
      "label": "Use the department's official grievance and escalation channel.",
      "detail": "Keep observations factual and distinguish public records from authority findings."
    }
  ],
  "steps": [
    "Identify the asset-owning department and municipal or public works jurisdiction.",
    "Check the public work order, project reference and published milestones.",
    "Prepare a neutral defect report with date and approximate location.",
    "Submit through the official complaint route and retain its acknowledgement.",
    "Track status only against published authority updates or a confirmed response."
  ],
  "sourcePolicy": "No public procurement or work-order API is connected. Contractor performance and repair status are not independently verified; show only source-backed public work-order details.",
  "emptyMessage": "Add a public asset observation or published work-order reference.",
  "exportName": "public-works-repair-escalation",
  "storageKey": "civic-help-setu-8125",
  "issue": 8125,
  "reviewMode": false,
  "sources": []
};
