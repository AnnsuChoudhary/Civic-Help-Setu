export default {
  "id": "4840",
  "title": "Student Government Job Application Fee Exemption Evidence Guide",
  "summary": "A notice-by-notice guide to checking recruitment fee exemptions, identifying accepted evidence and resolving payment-gateway errors.",
  "focus": "Helps applicants verify what the recruiting authority has published; it does not determine category eligibility or promise a fee waiver or refund.",
  "jurisdictionNote": "Fee exemptions, categories, proof formats, correction windows and refund rules differ by recruiting authority and individual recruitment notice.",
  "steps": [
    {
      "title": "Identify the responsible authority and record",
      "detail": "Identify the recruiting authority, post, advertisement number and application cycle before checking any fee rule."
    },
    {
      "title": "Locate the current official portal or notice",
      "detail": "Read the fee section of the exact recruitment notice and identify which categories or circumstances are exempt, if any."
    },
    {
      "title": "Check the applicable renewal or exemption rule",
      "detail": "Check the notice for the accepted certificate type, issuing authority, validity date and upload format."
    },
    {
      "title": "Prepare the required evidence safely",
      "detail": "Confirm whether the exemption is applied automatically, selected in the application form or reviewed after submission."
    },
    {
      "title": "Use the official correction, renewal or payment route",
      "detail": "If payment was attempted, distinguish a failed transaction, debit without acknowledgement and successful fee receipt using the official payment status."
    },
    {
      "title": "Retain acknowledgement and verify the updated record",
      "detail": "Use the board's official helpdesk for a mismatch or payment issue and retain the notice, acknowledgement and written response."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the recruiting authority and current cycle",
      "detail": "Identify the recruiting authority, post, advertisement number and application cycle before checking any fee rule."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or portal instructions",
      "detail": "Read the fee section of the exact recruitment notice and identify which categories or circumstances are exempt, if any."
    },
    {
      "id": "item-3",
      "label": "Check the relevant fee exemption rule",
      "detail": "Check the notice for the accepted certificate type, issuing authority, validity date and upload format."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required supporting evidence",
      "detail": "Confirm whether the exemption is applied automatically, selected in the application form or reviewed after submission."
    },
    {
      "id": "item-5",
      "label": "Submit through the authorised channel",
      "detail": "If payment was attempted, distinguish a failed transaction, debit without acknowledgement and successful fee receipt using the official payment status."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written confirmation",
      "detail": "Use the board's official helpdesk for a mismatch or payment issue and retain the notice, acknowledgement and written response."
    }
  ],
  "scenarios": [
    {
      "title": "The applicant believes an exemption applies but the portal shows a fee",
      "response": "Recheck the exact notice and selected category, then ask the recruiting authority for clarification before paying or submitting again."
    },
    {
      "title": "Payment is debited but the application remains incomplete",
      "response": "Do not repeat payment until the official gateway or board confirms the transaction status."
    },
    {
      "title": "A certificate has expired or uses a different format",
      "response": "Check the current notice's validity and prescribed format; do not assume an older document will be accepted."
    }
  ],
  "sourceHints": [
    "Union Public Service Commission: https://upsc.gov.in/ — official recruitment notices and fee instructions.",
    "Staff Selection Commission: https://ssc.gov.in/ — official examination notices and candidate services.",
    "Use the exact recruiting authority's current advertisement, fee notice and candidate helpdesk."
  ],
  "workflow": {
    "heading": "Government recruitment fee exemption evidence planner",
    "description": "Check a specific recruitment advertisement for fee-exemption rules and prepare only the evidence it requires.",
    "fields": [
      {
        "name": "authority",
        "label": "Recruiting authority",
        "type": "text",
        "required": true
      },
      {
        "name": "post",
        "label": "Post and advertisement number",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Candidate category in the notice",
        "type": "text",
        "required": true
      },
      {
        "name": "clause",
        "label": "Exact exemption clause",
        "type": "textarea",
        "required": true
      },
      {
        "name": "noticeUrl",
        "label": "Official recruitment notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "feeStatus",
        "label": "Application fee status",
        "type": "select",
        "required": true,
        "options": [
          "Not paid",
          "Paid",
          "Payment pending",
          "Exemption claimed",
          "Refund query"
        ]
      },
      {
        "name": "evidence",
        "label": "Evidence requested by notice",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Read the fee section of the exact advertisement and any corrigenda.",
      "Verify that the candidate category and circumstances match the published exemption clause.",
      "Submit only the requested evidence through the official application portal.",
      "Retain the application and payment or exemption acknowledgement; do not assume a refund or exemption."
    ]
  }
};