// Guide data module. Export the object so Vite can load it through import.meta.glob.
export default {
  "id": "4836",
  "title": "Student Apprenticeship Contract Modification and Early Exit Checklist",
  "summary": "Prepare a safe, documented route for requesting apprenticeship contract amendments or ending an apprenticeship before its scheduled completion.",
  "focus": "Contract amendments and termination must follow the Apprentices Act, applicable rules, contract terms and competent authority process. This guide does not provide legal advice or determine penalties.",
  "jurisdictionNote": "Apprenticeship contract changes and early termination depend on the registered contract, trade, establishment, applicable rules and the relevant Apprenticeship Adviser or authority.",
  "steps": [
    {
      "title": "Retrieve the registered contract and current terms",
      "detail": "Check the contract reference, trade, establishment, training period, stipend terms and registered parties."
    },
    {
      "title": "Classify the requested change",
      "detail": "Separate a correction to personal or establishment details from a change in trade, duration, workplace or termination."
    },
    {
      "title": "Check the governing rules and approval route",
      "detail": "Read the current Apprenticeship Rules, contract conditions and portal instructions; identify who must approve the change."
    },
    {
      "title": "Discuss the proposed change with the establishment",
      "detail": "Request the reason, effective date, notice requirements and any training or assessment consequences in writing."
    },
    {
      "title": "Submit the amendment or exit request through the official process",
      "detail": "Use the registered portal or competent authority route and retain the submission reference."
    },
    {
      "title": "Confirm the final contract status",
      "detail": "Obtain written confirmation of amendment or termination and ask how attendance, stipend settlement and completion records are handled."
    }
  ],
  "checklist": [
    {
      "id": "contract",
      "label": "Save a copy of the registered apprenticeship contract",
      "detail": "Keep the reference number private and share it only through verified channels."
    },
    {
      "id": "change",
      "label": "Describe the requested amendment or exit reason",
      "detail": "Keep the explanation factual and avoid sharing unrelated personal information."
    },
    {
      "id": "rules",
      "label": "Check notice, approval and effective-date provisions",
      "detail": "Do not rely only on verbal assurances."
    },
    {
      "id": "establishment",
      "label": "Request the establishment's written response",
      "detail": "Record the date and the designated contact."
    },
    {
      "id": "submission",
      "label": "Use the registered portal or competent authority",
      "detail": "Never provide portal passwords or OTPs to an intermediary."
    },
    {
      "id": "closure",
      "label": "Obtain written final status and settlement details",
      "detail": "Check training records and any certificate or experience-document process."
    }
  ],
  "scenarios": [
    {
      "title": "Establishment agrees verbally but portal details remain unchanged",
      "response": "Ask for the required amendment submission and approval steps; treat the registered contract as unchanged until confirmed."
    },
    {
      "title": "Apprentice wants to leave before completion",
      "response": "Check contract terms and applicable rules, then request written guidance on notice, effective date and consequences."
    },
    {
      "title": "Parties disagree about the exit date or settlement",
      "response": "Preserve the contract and correspondence and seek guidance from the competent Apprenticeship Adviser."
    }
  ],
  "sourceHints": [
    "Apprenticeship India: https://www.apprenticeshipindia.gov.in/",
    "Directorate General of Training: https://dgt.gov.in/",
    "Ministry of Skill Development and Entrepreneurship: https://www.msde.gov.in/",
    "Use the Regional Directorate of Apprenticeship Training or Board of Apprenticeship Training / Practical Training route where applicable."
  ],
  "workflow": {
    "heading": "Apprenticeship contract change and exit planner",
    "description": "Organise a non-sensitive amendment or exit enquiry for the establishment and competent authority.",
    "fields": [
      {
        "name": "contractType",
        "label": "Apprenticeship trade / contract type",
        "type": "text",
        "required": true
      },
      {
        "name": "establishment",
        "label": "Establishment name",
        "type": "text",
        "required": true
      },
      {
        "name": "request",
        "label": "Requested action",
        "type": "select",
        "required": true,
        "options": [
          "Correct contract details",
          "Change trade or training terms",
          "Change establishment details",
          "Request early termination",
          "Clarify exit settlement"
        ]
      },
      {
        "name": "reason",
        "label": "Short factual reason",
        "type": "textarea",
        "required": true
      },
      {
        "name": "effectiveDate",
        "label": "Proposed effective date",
        "type": "date",
        "required": false
      },
      {
        "name": "sourceUrl",
        "label": "Official contract or rule URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Review the registered contract and the current applicable Apprenticeship Rules.",
      "Ask the establishment and competent authority to confirm the approval and notice process.",
      "Submit through the registered official channel and retain acknowledgement.",
      "Obtain written confirmation of the final contract status and any training-record or settlement steps."
    ]
  }
};
