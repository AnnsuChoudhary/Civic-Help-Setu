const journey = {
  "id": "utility-setup",
  "issue": 4041,
  "title": "Overseas utility connection and disconnection",
  "category": "New arrival",
  "summary": "Plan electricity, water, gas and internet setup or closure, deposits and final bills.",
  "tasks": [
    "Confirm which providers serve the address.",
    "Check identity, occupancy and proof-of-address requirements.",
    "Record meter readings and photograph meters where lawful.",
    "Compare deposits, connection fees and cancellation notice periods.",
    "Save application references, contracts and final-bill receipts."
  ],
  "caution": "Provider rules and tenancy obligations vary. Never share passwords or full payment details.",
  "resources": [
    {
      "name": "Official authority / primary resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.gov.uk/browse/housing",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official resource",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.usa.gov/housing",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Utility connection planner",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant provider or authority.",
    "fields": [
      {
        "id": "service",
        "label": "Service",
        "type": "select",
        "options": [
          "Electricity",
          "Water",
          "Gas",
          "Internet",
          "Multiple services"
        ],
        "required": false
      },
      {
        "id": "moveDate",
        "label": "Move or closure date",
        "type": "date",
        "required": false
      },
      {
        "id": "property",
        "label": "Property status",
        "type": "select",
        "options": [
          "Tenant",
          "Owner",
          "Temporary accommodation",
          "Other"
        ],
        "required": false
      },
      {
        "id": "provider",
        "label": "Known provider / contact",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Proof of identity accepted by provider",
      "Tenancy or ownership evidence",
      "Meter readings and dated photographs",
      "Previous account reference and final bill"
    ],
    "actions": [
      "Verify destination-specific requirements with the competent official authority or provider.",
      "Keep copies of forms, correspondence and reference numbers in a secure location.",
      "Do not enter passport numbers, bank account numbers, passwords or other sensitive identifiers here."
    ]
  }
};

export default journey;
