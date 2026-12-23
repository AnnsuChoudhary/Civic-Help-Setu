export default {
  "id": "4810",
  "title": "Student Research Fellowship Contingency Grant Expense Documentation Guide",
  "summary": "Help fellowship holders check their own sanction conditions and prepare auditable records for permitted contingency purchases, approvals and reimbursement.",
  "focus": "Contingency eligibility, annual limits, prior approval, asset ownership and reimbursement rules are scheme- and sanction-specific. This guide intentionally does not list assumed eligible categories or funding amounts; the sanction letter and current programme rules control.",
  "jurisdictionNote": "The funding agency sets scheme conditions while the host institution's finance or research office applies local purchase, tax, asset-register and audit procedures. Both may need to be checked.",
  "steps": [
    {
      "title": "Identify the fellowship and funding authority",
      "detail": "Record the scheme, award period, host institution and current sanction or award letter."
    },
    {
      "title": "Read the contingency clause before spending",
      "detail": "Check permitted purpose, limits, exclusions, prior approval and the financial year covered."
    },
    {
      "title": "Ask the institution finance office about procurement",
      "detail": "Confirm quotation, purchase approval, vendor, invoice, tax and payment procedures before ordering."
    },
    {
      "title": "Maintain item-level evidence",
      "detail": "Keep original invoices, payment proof, approval notes, delivery evidence and any required technical justification."
    },
    {
      "title": "Record assets and utilisation where required",
      "detail": "Ask whether purchased equipment must be tagged, entered in an asset register or retained by the institution."
    },
    {
      "title": "Submit the claim and respond to audit queries",
      "detail": "Use the official institutional process and keep acknowledgement, utilisation and clarification records."
    }
  ],
  "checklist": [
    {
      "id": "award",
      "label": "Save the fellowship sanction and current programme guidelines",
      "detail": "Use the version applicable to the award period."
    },
    {
      "id": "eligibility",
      "label": "Confirm the exact expense is permitted before purchase",
      "detail": "Do not rely on another fellow's reimbursement experience."
    },
    {
      "id": "approval",
      "label": "Obtain prior approval where the rules require it",
      "detail": "Keep the approving officer's written response."
    },
    {
      "id": "invoice",
      "label": "Retain original invoice and payment evidence",
      "detail": "Check that vendor and item details are legible."
    },
    {
      "id": "asset",
      "label": "Confirm inventory or asset-register requirements",
      "detail": "Ask who retains ownership and custody."
    },
    {
      "id": "claim",
      "label": "Keep the submitted claim and audit response",
      "detail": "Redact bank and personal identifiers when sharing examples."
    }
  ],
  "scenarios": [
    {
      "title": "A proposed purchase is not clearly listed",
      "response": "Seek written clarification from the funding agency or institution before committing funds."
    },
    {
      "title": "Invoice is missing or incomplete",
      "response": "Ask the finance office which correction or duplicate-invoice process is permitted; never fabricate a receipt."
    },
    {
      "title": "Audit asks for an asset record",
      "response": "Check the host institution's asset-register procedure and retain the acknowledgement."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/",
    "Anusandhan National Research Foundation: https://anrfonline.in/",
    "Council of Scientific and Industrial Research: https://www.csir.res.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected funding scheme, host institution, state and award year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Research Fellowship Contingency Grant Expense Documentation Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an approval, expense claim or fellowship report.",
    "fields": [
      {
        "name": "scheme",
        "label": "Fellowship / funding scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "host",
        "label": "Host institution",
        "type": "text",
        "required": true
      },
      {
        "name": "awardPeriod",
        "label": "Award / financial year",
        "type": "text",
        "required": true
      },
      {
        "name": "expense",
        "label": "Expense description (non-sensitive)",
        "type": "textarea",
        "required": true
      },
      {
        "name": "approval",
        "label": "Approval status",
        "type": "select",
        "required": true,
        "options": [
          "Not checked",
          "Clarification requested",
          "Prior approval required",
          "Approved",
          "Purchase completed",
          "Claim submitted",
          "Audit query received"
        ]
      },
      {
        "name": "guidelineUrl",
        "label": "Official sanction or scheme guideline URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Read the sanction letter and current scheme-specific contingency rules.",
      "Get written clarification and prior approval before uncertain purchases.",
      "Follow the host institution's procurement, invoice and asset-register process.",
      "Submit claims with original evidence and retain the audit trail."
    ]
  }
};
