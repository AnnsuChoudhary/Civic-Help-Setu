const journey = {
  "id": "lost-property",
  "issue": 4045,
  "title": "International lost property and stolen belongings",
  "category": "Travel",
  "summary": "Find airport, transit, hotel, police and consular reporting routes.",
  "tasks": [
    "Identify the last known location and responsible venue or operator.",
    "Use the official lost-property portal or service desk.",
    "If theft is suspected, check local police reporting procedures.",
    "List item descriptions and proof of ownership securely.",
    "Contact banks, carriers or insurers through verified channels if needed."
  ],
  "caution": "Do not post passport numbers, full card numbers, passwords or recovery codes.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.mea.gov.in/consular-services.htm",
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
    "title": "Lost property report organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "item",
        "label": "Lost item category",
        "type": "select",
        "options": [
          "Passport / identity document",
          "Phone / electronics",
          "Wallet / payment card",
          "Luggage",
          "Other"
        ],
        "required": false
      },
      {
        "id": "lostDate",
        "label": "Date last seen",
        "type": "date",
        "required": false
      },
      {
        "id": "place",
        "label": "Last known location",
        "type": "text",
        "required": false
      },
      {
        "id": "reportRef",
        "label": "Police / lost-property reference",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Item description and distinguishing features",
      "Serial number recorded privately (do not paste here)",
      "Transport / venue ticket or booking reference",
      "Replacement or blocking confirmation"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  }
};

export default journey;
