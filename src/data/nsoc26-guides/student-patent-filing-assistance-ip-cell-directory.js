export default {
  "id": "4851",
  "title": "Student Patent Filing Assistance and Intellectual Property Cell Directory",
  "summary": "A referral and preparation guide for locating institutional intellectual-property cells and public patent assistance resources.",
  "focus": "Explains where to seek support and how to prepare an initial enquiry; it is not patentability advice or a substitute for a registered patent professional.",
  "jurisdictionNote": "Patent filing routes, fees, forms, applicant categories and assistance eligibility depend on current Indian patent rules and the relevant support programme.",
  "steps": [
    {
      "title": "Identify the support need and relevant programme",
      "detail": "Identify the institution's Intellectual Property Rights (IPR) cell, incubation centre or designated innovation office."
    },
    {
      "title": "Locate the official institutional or public support office",
      "detail": "Check the official cell page for services, office hours, mentor contacts and any published support programme."
    },
    {
      "title": "Confirm applicable rules and scope",
      "detail": "Review the Indian Patent Office's current filing guidance and identify whether the question concerns a patent, design, trademark or copyright."
    },
    {
      "title": "Prepare a safe initial enquiry",
      "detail": "Prepare a non-confidential invention summary for an initial enquiry; do not publish enabling technical details before obtaining appropriate advice."
    },
    {
      "title": "Verify eligibility and formal filing requirements",
      "detail": "Ask the institutional cell whether a patent facilitator, public scheme or fee concession may apply and request the current written criteria."
    },
    {
      "title": "Retain official records and follow up",
      "detail": "Keep filing acknowledgements and correspondence private; use the official Patent Office portal for formal filings and status checks."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Identify the event or IP support need",
      "detail": "Identify the institution's Intellectual Property Rights (IPR) cell, incubation centre or designated innovation office."
    },
    {
      "id": "item-2",
      "label": "Find the current official authority or institutional contact",
      "detail": "Check the official cell page for services, office hours, mentor contacts and any published support programme."
    },
    {
      "id": "item-3",
      "label": "Check the latest rules and eligibility",
      "detail": "Review the Indian Patent Office's current filing guidance and identify whether the question concerns a patent, design, trademark or copyright."
    },
    {
      "id": "item-4",
      "label": "Prepare a non-sensitive enquiry and required materials",
      "detail": "Prepare a non-confidential invention summary for an initial enquiry; do not publish enabling technical details before obtaining appropriate advice."
    },
    {
      "id": "item-5",
      "label": "Confirm the official application or filing channel",
      "detail": "Ask the institutional cell whether a patent facilitator, public scheme or fee concession may apply and request the current written criteria."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written guidance",
      "detail": "Keep filing acknowledgements and correspondence private; use the official Patent Office portal for formal filings and status checks."
    }
  ],
  "scenarios": [
    {
      "title": "A student is unsure whether an idea is patentable",
      "response": "Ask the IPR cell or a qualified patent professional for an assessment; this guide does not determine novelty or patentability."
    },
    {
      "title": "The invention has already been publicly disclosed",
      "response": "Seek prompt professional guidance about the effect of disclosure under applicable rules before assuming filing options remain available."
    },
    {
      "title": "The institution has no listed IPR cell",
      "response": "Check the official IP India resources and the institution's research or incubation office for the current referral contact."
    }
  ],
  "sourceHints": [
    "IP India: https://ipindia.gov.in/ — official patent, design and trademark information and e-filing access.",
    "Cell for IPR Promotion and Management: https://cipam.gov.in/ — public IPR awareness and support information.",
    "Use the institution's official IPR cell or incubation centre page for current local assistance details."
  ],
  "workflow": {
    "heading": "Patent and intellectual-property support enquiry",
    "description": "Prepare a non-confidential request to an institutional IPR cell or public patent assistance office.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution or incubator",
        "type": "text",
        "required": true
      },
      {
        "name": "ipType",
        "label": "Type of intellectual property",
        "type": "select",
        "required": true,
        "options": [
          "Patent",
          "Industrial design",
          "Trademark",
          "Copyright",
          "Not sure"
        ]
      },
      {
        "name": "inventionStage",
        "label": "Invention disclosure stage",
        "type": "select",
        "required": true,
        "options": [
          "Idea only",
          "Prototype",
          "Research completed",
          "Already disclosed or published",
          "Application already filed"
        ]
      },
      {
        "name": "supportOffice",
        "label": "IPR cell or support office",
        "type": "text",
        "required": false
      },
      {
        "name": "supportQuestion",
        "label": "Non-confidential support question",
        "type": "textarea",
        "required": true
      },
      {
        "name": "officialUrl",
        "label": "Official IPR cell or Patent Office URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Locate the institution's IPR cell or an official public patent support programme.",
      "Use a non-confidential summary for initial contact; avoid public disclosure of enabling technical details.",
      "Ask about confidentiality, ownership, inventor attribution, fees and any facilitator arrangement.",
      "Use the official Patent Office portal and qualified professional advice for formal filings."
    ]
  }
};