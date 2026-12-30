export const config = {
  "slug": "sanitation-worker-safety-support",
  "title": "Public emergency sanitation worker safety complaint and support navigator",
  "intro": "Identify official labour, municipal and occupational safety channels for reports about unsafe emergency sanitation work, unavailable protective support, delayed wages or missing relief.",
  "caution": "Do not enter hazardous areas or handle unknown waste. This guide is not workplace safety training or emergency medical support. Worker identity and employer-sensitive details must stay private.",
  "formTitle": "Prepare a privacy-safe worker support enquiry",
  "formDescription": "Do not include a worker's name, phone number, identity number, exact home address or confidential employer record.",
  "recordsTitle": "Local support enquiry drafts",
  "recordLabel": "Worker support enquiry",
  "primaryField": "issueCategory",
  "secondaryFields": [
    "district",
    "responsibleAuthority",
    "observedOn"
  ],
  "duplicateFields": [
    "issueCategory",
    "district"
  ],
  "freshnessField": "sourceCheckedOn",
  "staleAfterDays": 90,
  "fields": [
    {
      "name": "issueCategory",
      "label": "Support or complaint category",
      "type": "select",
      "required": true,
      "options": [
        "Unsafe work conditions",
        "Protective equipment unavailable",
        "Delayed wages",
        "Emergency relief access",
        "Occupational injury support",
        "Other"
      ]
    },
    {
      "name": "district",
      "label": "District / municipality",
      "type": "text",
      "required": true
    },
    {
      "name": "responsibleAuthority",
      "label": "Authority or board (if known)",
      "type": "text",
      "required": false
    },
    {
      "name": "observedOn",
      "label": "Date of incident / issue",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceCheckedOn",
      "label": "Date official process was checked",
      "type": "date",
      "required": true
    },
    {
      "name": "sourceUrl",
      "label": "Official labour or municipal support URL",
      "type": "url",
      "required": true
    },
    {
      "name": "summary",
      "label": "Non-identifying summary",
      "type": "textarea",
      "required": true
    }
  ],
  "checklist": [
    {
      "id": "check-1",
      "label": "Move away from immediate hazards and follow official safety instructions.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-2",
      "label": "Avoid handling unknown, biomedical or chemical waste.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-3",
      "label": "Do not expose worker names or identity documents in a public report.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-4",
      "label": "Record the issue category and approximate district only.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-5",
      "label": "Check whether the matter belongs to labour, municipal or occupational safety authority.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-6",
      "label": "Preserve wage or work records privately for the authorised process.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    },
    {
      "id": "check-7",
      "label": "Use emergency medical services for immediate injury or danger.",
      "detail": "Keep the report non-identifying and follow official workplace safety instructions."
    }
  ],
  "steps": [
    "Identify the relevant labour department, municipal body or welfare board.",
    "Check the current official grievance and worker support process.",
    "Prepare a non-identifying summary and list supporting documents privately.",
    "Submit through the authorised channel and retain its acknowledgement.",
    "Seek legal aid or worker welfare support if the complaint is unresolved."
  ],
  "sourcePolicy": "No worker case-management backend or confidential referral channel is connected. Drafts are local to the browser and should not contain identifying worker or employer details.",
  "emptyMessage": "Prepare a local, non-identifying support enquiry.",
  "exportName": "sanitation-worker-support",
  "storageKey": "civic-help-setu-8136",
  "issue": 8136,
  "reviewMode": false,
  "sources": []
};
