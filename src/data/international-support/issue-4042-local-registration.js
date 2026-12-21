const journey = {
  "id": "local-registration",
  "issue": 4042,
  "title": "Foreign local registration and new-arrival formalities",
  "category": "New arrival",
  "summary": "Identify address registration, resident-card, tax-number and other post-arrival steps.",
  "tasks": [
    "Confirm rules for your immigration or residence status.",
    "Find the official municipal or immigration portal.",
    "Check the deadline and appointment process.",
    "Prepare required identity and address evidence.",
    "Keep submission receipts and record renewal dates."
  ],
  "caution": "Confirm requirements with the competent authority; another person's deadline may not apply.",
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
      "url": "https://www.gov.uk/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Arrival registration planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "arrival",
        "label": "Arrival date",
        "type": "date",
        "required": false
      },
      {
        "id": "status",
        "label": "Residence / visa status",
        "type": "select",
        "options": [
          "Visitor",
          "Student",
          "Worker",
          "Family member",
          "Permanent resident",
          "Other"
        ],
        "required": false
      },
      {
        "id": "address",
        "label": "Address proof available",
        "type": "select",
        "options": [
          "Lease",
          "Host declaration",
          "Hotel / temporary stay",
          "Not yet available"
        ],
        "required": false
      },
      {
        "id": "office",
        "label": "Registration office / portal",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Passport and relevant visa or permit",
      "Proof of local address",
      "Entry record or arrival confirmation",
      "Appointment confirmation and copies"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  }
};

export default journey;
