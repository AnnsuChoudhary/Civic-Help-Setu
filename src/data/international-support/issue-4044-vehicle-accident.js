const journey = {
  "id": "vehicle-accident",
  "issue": 4044,
  "title": "Overseas vehicle accident evidence and insurance",
  "category": "Travel",
  "summary": "Prepare safety-first steps and an evidence record after a road accident abroad.",
  "tasks": [
    "Move to safety and contact local emergency services when needed.",
    "Follow local police and reporting requirements.",
    "Record date, location and parties without obstructing responders.",
    "Photograph damage only when safe and lawful.",
    "Notify the insurer through its verified claims channel and retain the reference."
  ],
  "caution": "This is not emergency assistance or legal advice. Contact local emergency services in immediate danger.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/indian-missions-abroad-new.htm",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Road incident evidence organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "incidentDate",
        "label": "Incident date",
        "type": "date",
        "required": false
      },
      {
        "id": "location",
        "label": "Incident location",
        "type": "text",
        "required": false
      },
      {
        "id": "injury",
        "label": "Was anyone injured?",
        "type": "select",
        "options": [
          "No",
          "Yes",
          "Unsure"
        ],
        "required": false
      },
      {
        "id": "report",
        "label": "Police / insurer reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Emergency or police report reference",
      "Insurer and policy contact details",
      "Photographs and witness contact details where lawful",
      "Repair estimates, receipts and medical documents kept securely"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  }
};

export default journey;
