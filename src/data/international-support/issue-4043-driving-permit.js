const journey = {
  "id": "driving-permit",
  "issue": 4043,
  "title": "International driving permit and foreign driving rules",
  "category": "Travel",
  "summary": "Check licence recognition, permit needs, age limits, vehicle categories and insurance.",
  "tasks": [
    "Identify destination and length of stay.",
    "Check recognition of an Indian driving licence.",
    "Confirm whether an International Driving Permit is required and who may issue it.",
    "Check vehicle class, minimum age and translation requirements.",
    "Confirm insurance cover and local road rules before driving."
  ],
  "caution": "An International Driving Permit is not a standalone licence and does not guarantee permission to drive.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://parivahan.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/driving",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Driving permit eligibility organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "licenceCountry",
        "label": "Issuing country",
        "type": "text",
        "required": false
      },
      {
        "id": "destination",
        "label": "Destination country",
        "type": "text",
        "required": false
      },
      {
        "id": "licenceType",
        "label": "Licence type",
        "type": "select",
        "options": [
          "Full",
          "Provisional",
          "Commercial",
          "Other"
        ],
        "required": false
      },
      {
        "id": "stay",
        "label": "Expected stay",
        "type": "select",
        "options": [
          "Short visit",
          "Temporary residence",
          "Long-term residence"
        ],
        "required": false
      }
    ],
    "documents": [
      "Current driving licence",
      "Passport and residence evidence",
      "Certified translation if required",
      "Official permit application and photo requirements"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  }
};

export default journey;
