export default {
  "id": "4863",
  "title": "Student Public University Fee Receipt Correction and Duplicate Receipt Guide",
  "summary": "A self-service preparation guide for correcting errors on university fee receipts and resolving duplicate, missing or mismatched payment acknowledgements.",
  "focus": "Helps students reconcile receipt details with the payment gateway and university accounts office; it does not initiate refunds or confirm that a payment has settled.",
  "jurisdictionNote": "Receipt reissue, duplicate handling, correction authority, payment reconciliation and refund rules vary by university and payment provider.",
  "steps": [
    {
      "title": "Identify the payment and academic term",
      "detail": "Note the fee head, term, transaction date and university payment reference without exposing full account or card details."
    },
    {
      "title": "Compare the receipt with the payment acknowledgement",
      "detail": "Check whether the discrepancy is in student name, course, fee head, amount, date or transaction reference."
    },
    {
      "title": "Check the university's receipt policy",
      "detail": "Find the official finance/accounts notice for duplicate receipts, correction requests and payment reconciliation."
    },
    {
      "title": "Verify the payment status with the gateway",
      "detail": "Use the official gateway reference and university portal status; avoid paying again while a transaction is unresolved."
    },
    {
      "title": "Submit a correction or duplicate request",
      "detail": "Send the relevant receipt and masked transaction evidence to the university accounts office through its published channel."
    },
    {
      "title": "Retain the corrected record",
      "detail": "Save the acknowledgement and revised receipt; verify the corrected fields before using it for scholarship or examination purposes."
    }
  ],
  "checklist": [
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-1",
      "label": "Identify the payment and academic term",
      "detail": "Note the fee head, term, transaction date and university payment reference without exposing full account or card details."
    },
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-2",
      "label": "Compare the receipt with the payment acknowledgement",
      "detail": "Check whether the discrepancy is in student name, course, fee head, amount, date or transaction reference."
    },
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-3",
      "label": "Check the university's receipt policy",
      "detail": "Find the official finance/accounts notice for duplicate receipts, correction requests and payment reconciliation."
    },
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-4",
      "label": "Verify the payment status with the gateway",
      "detail": "Use the official gateway reference and university portal status; avoid paying again while a transaction is unresolved."
    },
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-5",
      "label": "Submit a correction or duplicate request",
      "detail": "Send the relevant receipt and masked transaction evidence to the university accounts office through its published channel."
    },
    {
      "id": "university-fee-receipt-correction-duplicate-resolution-6",
      "label": "Retain the corrected record",
      "detail": "Save the acknowledgement and revised receipt; verify the corrected fields before using it for scholarship or examination purposes."
    }
  ],
  "scenarios": [
    {
      "title": "Payment debited but receipt not generated",
      "response": "Check the gateway and university status, then request reconciliation with the transaction reference rather than paying again immediately."
    },
    {
      "title": "The receipt has a wrong fee head",
      "response": "Ask the accounts office whether a correction note or reissued receipt is permitted and what evidence is required."
    },
    {
      "title": "Two receipts exist for one payment",
      "response": "Ask the university to identify the valid receipt and mark any duplicate according to its accounting process."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/ — higher-education institutional information.",
    "National Government Services Portal: https://services.india.gov.in/ — locate public university services.",
    "Use the university's official fee portal, finance office and payment gateway help page."
  ],
  "workflow": {
    "heading": "University fee receipt correction and reconciliation",
    "description": "Prepare a reconciliation request for a missing, duplicate or inaccurate university fee receipt.",
    "fields": [
      {
        "name": "institution",
        "label": "University or college",
        "type": "text",
        "required": true
      },
      {
        "name": "term",
        "label": "Academic year and term",
        "type": "text",
        "required": true
      },
      {
        "name": "feeHead",
        "label": "Fee head",
        "type": "text",
        "required": true
      },
      {
        "name": "issue",
        "label": "Receipt or payment issue",
        "type": "select",
        "required": true,
        "options": [
          "Name or course error",
          "Wrong amount",
          "Duplicate receipt",
          "Payment deducted, receipt missing",
          "Transaction pending",
          "Refund or reversal query"
        ]
      },
      {
        "name": "paymentDate",
        "label": "Payment date",
        "type": "date",
        "required": true
      },
      {
        "name": "reference",
        "label": "Payment reference (masked)",
        "type": "text",
        "required": true
      },
      {
        "name": "financeUrl",
        "label": "Official finance portal or accounts office URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Compare the receipt with the payment gateway acknowledgement and university portal record.",
      "Check the institution's current correction, duplicate receipt and reconciliation process.",
      "Avoid paying again while a transaction remains unresolved; contact the official accounts office.",
      "Retain the ticket and verify all corrected fields on the reissued receipt."
    ]
  }
};