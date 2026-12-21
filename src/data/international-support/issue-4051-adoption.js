const journey = {
  "id": "adoption",
  "issue": 4051,
  "title": "International adoption and child safeguarding",
  "category": "Family and documents",
  "summary": "Find competent authorities and safeguards for inter-country adoption; no private matching.",
  "tasks": [
    "Contact competent central authority before taking action.",
    "Check whether relevant countries participate in the Hague adoption framework.",
    "Use only officially authorised channels and accredited bodies where required.",
    "Ask for written guidance on eligibility and child safeguards.",
    "Report pressure for private payment or informal placement to authorities."
  ],
  "caution": "This tool does not arrange adoption or facilitate private placements. Avoid unverified intermediaries.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.hcch.net/en/instruments/conventions",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://cara.wcd.gov.in/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Intercountry adoption pathway organiser",
    "description": "Use this guided intake to organise the facts and questions to confirm with the relevant authority or regulated provider.",
    "fields": [
      {
        "id": "origin",
        "label": "Child's country of origin",
        "type": "text",
        "required": false
      },
      {
        "id": "receiving",
        "label": "Prospective parent's residence country",
        "type": "text",
        "required": false
      },
      {
        "id": "stage",
        "label": "Current stage",
        "type": "select",
        "options": [
          "Exploring",
          "Eligibility assessment",
          "Approved / matched",
          "Court or authority process",
          "Post-placement"
        ],
        "required": false
      },
      {
        "id": "authority",
        "label": "Accredited authority / agency",
        "type": "text",
        "required": false
      }
    ],
    "documents": [
      "Official intercountry adoption authority guidance",
      "Accreditation and eligibility confirmation",
      "Child safeguarding and consent documentation",
      "Immigration, court and post-placement reporting requirements"
    ],
    "actions": [
      "Confirm the competent authority and current procedure for the countries involved.",
      "Keep copies of correspondence and official reference numbers securely.",
      "Do not enter identity numbers, financial credentials or confidential case documents in this planner."
    ]
  }
};
export default journey;
