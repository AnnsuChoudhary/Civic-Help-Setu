const journey = {
  "id": "digital-accessibility",
  "issue": 4061,
  "title": "Digital accessibility complaints and standards",
  "category": "Digital rights",
  "summary": "Find official disability-rights channels for inaccessible websites, apps and public services.",
  "tasks": [
    "Describe inaccessible task and assistive technology involved.",
    "Record page, service and date without private account information.",
    "Check provider's accessibility contact and complaint process.",
    "Identify public-sector accessibility or equality regulator where applicable.",
    "Request accessible response format and retain complaint reference."
  ],
  "caution": "Standards and complaint jurisdiction differ between public and private services and countries.",
  "resources": [
    {
      "name": "Primary official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://www.un.org/development/desa/disabilities/convention-on-the-rights-of-persons-with-disabilities.html",
      "note": "Confirm current scope and procedure on the source website."
    },
    {
      "name": "Additional official starting point",
      "jurisdiction": "Verify destination applicability",
      "url": "https://commission.europa.eu/",
      "note": "Confirm current scope and procedure on the source website."
    }
  ]
  ,workflow: {
    "title": "Digital accessibility issue tracker",
    "description": "Use this guided intake to structure a request or appeal and track the official response. Avoid entering confidential or identifying case information.",
    "fields": [
      {
        "id": "service",
        "label": "Website / app / service",
        "type": "text",
        "required": false
      },
      {
        "id": "barrier",
        "label": "Barrier type",
        "type": "select",
        "options": [
          "Keyboard navigation",
          "Screen reader",
          "Captions / audio",
          "Contrast / text",
          "Forms / authentication",
          "Other"
        ],
        "required": false
      },
      {
        "id": "device",
        "label": "Assistive technology / device",
        "type": "text",
        "required": false
      },
      {
        "id": "impact",
        "label": "What task is blocked?",
        "type": "textarea",
        "required": false
      }
    ],
    "documents": [
      "Page or feature location and date observed",
      "Steps to reproduce without sharing personal data",
      "Assistive technology and browser details",
      "Accessible support channel and requested remediation"
    ],
    "actions": [
      "Check the official procedure, eligibility, time limits and accepted submission channel.",
      "Keep dated copies of notices and submitted requests in a secure place.",
      "For court deadlines, urgent legal risks or protected disclosures, obtain qualified jurisdiction-specific support."
    ]
  }
};
export default journey;
