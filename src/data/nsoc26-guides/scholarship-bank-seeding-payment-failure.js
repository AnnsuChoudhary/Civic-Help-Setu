export default {
  "id": "4816",
  "title": "Student Scholarship Bank Account Seeding and Payment Failure Troubleshooter",
  "summary": "A safe troubleshooting route for scholarship credits delayed by bank-account validation, Aadhaar seeding, NPCI mapping or payment processing errors.",
  "focus": "Payment failure can have multiple causes and must be diagnosed from the official payment status and bank response. Never collect or publish full account numbers, Aadhaar numbers, OTPs, PINs, passwords or card details; do not promise a payment date.",
  "jurisdictionNote": "Scholarship sanction and payment release may involve the scheme portal, PFMS, the bank and the NPCI Aadhaar mapper. These are separate stages and each authority can confirm only its own records.",
  "steps": [
    {
      "title": "Confirm whether the scholarship is sanctioned",
      "detail": "Check the scheme portal for sanction or payment initiation before treating a missing credit as a bank-seeding problem."
    },
    {
      "title": "Read the official payment status or rejection code",
      "detail": "Record the non-sensitive status text and date; do not infer the cause from a generic pending label."
    },
    {
      "title": "Check bank account readiness directly",
      "detail": "Ask the bank whether the account is active, eligible to receive DBT and correctly mapped as required by the scheme."
    },
    {
      "title": "Verify Aadhaar seeding or NPCI mapping where applicable",
      "detail": "Use the bank's official channel or the authorised status service; do not share authentication codes."
    },
    {
      "title": "Request payment trace or correction",
      "detail": "Ask the scheme helpdesk or PFMS route for the official failure reason and the correction process."
    },
    {
      "title": "Track reprocessing without duplicate applications",
      "detail": "Keep written references and confirm whether the scheme authority has initiated a fresh payment."
    }
  ],
  "checklist": [
    {
      "id": "sanction",
      "label": "Confirm sanction and payment-initiation stage",
      "detail": "No bank correction can release an unsanctioned benefit."
    },
    {
      "id": "status",
      "label": "Save the official non-sensitive failure message",
      "detail": "Do not share a full bank statement publicly."
    },
    {
      "id": "bank",
      "label": "Ask the bank to check account status and DBT readiness",
      "detail": "Never send PIN, OTP or net-banking credentials."
    },
    {
      "id": "mapping",
      "label": "Verify Aadhaar/NPCI mapping through an official channel if required",
      "detail": "Do not rely on agents claiming they can seed an account."
    },
    {
      "id": "scheme",
      "label": "Ask the scheme helpdesk which payment field failed",
      "detail": "Use the official reference number privately."
    },
    {
      "id": "reprocess",
      "label": "Confirm whether correction and reprocessing are complete",
      "detail": "Do not submit duplicate applications unless instructed."
    }
  ],
  "scenarios": [
    {
      "title": "Portal says payment sent but no credit appears",
      "response": "Ask the bank to trace the transaction using the official reference and contact the scheme payment helpdesk."
    },
    {
      "title": "Aadhaar seeding or mapping is reported inactive",
      "response": "Visit or contact the bank through its official channel and request written confirmation of the update."
    },
    {
      "title": "Payment rejected due to account mismatch",
      "response": "Ask the scheme authority which account field must be corrected and whether reprocessing is required."
    }
  ],
  "sourceHints": [
    "Public Financial Management System: https://pfms.nic.in/",
    "National Scholarship Portal: https://scholarships.gov.in/",
    "National Payments Corporation of India: https://www.npci.org.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Scholarship Bank Account Seeding and Payment Failure Troubleshooter planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "scheme",
        "label": "Scholarship scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "academicYear",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "paymentStage",
        "label": "Payment stage",
        "type": "select",
        "required": true,
        "options": [
          "Not sanctioned",
          "Sanctioned",
          "Payment initiated",
          "Payment pending",
          "Failed / returned",
          "Credited but not visible",
          "Unknown"
        ]
      },
      {
        "name": "error",
        "label": "Non-sensitive status or error text",
        "type": "textarea",
        "required": false
      },
      {
        "name": "bankContactedOn",
        "label": "Date bank was contacted",
        "type": "date",
        "required": false
      },
      {
        "name": "officialUrl",
        "label": "Official scheme / PFMS / bank help URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm sanction status before investigating bank mapping.",
      "Use the official portal and bank channel to identify the exact failure stage.",
      "Share only the minimum reference details requested through an authorised private channel.",
      "Ask whether correction is complete and whether the scheme has reprocessed the payment."
    ]
  }
};
