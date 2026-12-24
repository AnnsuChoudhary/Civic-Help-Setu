export default {
  "id": "4840",
  "title": "Student Government Job Application Fee Exemption Evidence Guide",
  "summary": "A checklist for applicants checking whether a public recruitment notice provides an application-fee exemption and what evidence the authority requires.",
  "focus": "Helps applicants interpret the current notice and prepare evidence; it does not determine eligibility or guarantee a fee waiver or refund.",
  "jurisdictionNote": "Fee exemptions, applicant categories, certificate formats, cut-off dates and refund rules vary by recruiting authority, post and notification.",
  "steps": [
    {
      "title": "Identify the recruitment notification",
      "detail": "Record the recruiting authority, post, advertisement number and application cycle."
    },
    {
      "title": "Read the fee and exemption section",
      "detail": "Check the exact categories, conditions and wording in the current official notification."
    },
    {
      "title": "Verify the relevant certificate rule",
      "detail": "Confirm issuing authority, validity, cut-off date and prescribed format where a certificate is required."
    },
    {
      "title": "Check the application portal behaviour",
      "detail": "Verify whether the portal applies the exemption automatically or requires a category selection or document upload."
    },
    {
      "title": "Review payment before submitting",
      "detail": "Do not assume a fee is refundable after payment; check the notice and official helpdesk for correction or refund rules."
    },
    {
      "title": "Retain evidence and acknowledgement",
      "detail": "Save the submitted application, fee receipt or exemption confirmation and any written clarification from the board."
    }
  ],
  "checklist": [
    {
      "id": "government-recruitment-application-fee-exemption-evidence-1",
      "label": "Identify the recruitment notification",
      "detail": "Record the recruiting authority, post, advertisement number and application cycle."
    },
    {
      "id": "government-recruitment-application-fee-exemption-evidence-2",
      "label": "Read the fee and exemption section",
      "detail": "Check the exact categories, conditions and wording in the current official notification."
    },
    {
      "id": "government-recruitment-application-fee-exemption-evidence-3",
      "label": "Verify the relevant certificate rule",
      "detail": "Confirm issuing authority, validity, cut-off date and prescribed format where a certificate is required."
    },
    {
      "id": "government-recruitment-application-fee-exemption-evidence-4",
      "label": "Check the application portal behaviour",
      "detail": "Verify whether the portal applies the exemption automatically or requires a category selection or document upload."
    },
    {
      "id": "government-recruitment-application-fee-exemption-evidence-5",
      "label": "Review payment before submitting",
      "detail": "Do not assume a fee is refundable after payment; check the notice and official helpdesk for correction or refund rules."
    },
    {
      "id": "government-recruitment-application-fee-exemption-evidence-6",
      "label": "Retain evidence and acknowledgement",
      "detail": "Save the submitted application, fee receipt or exemption confirmation and any written clarification from the board."
    }
  ],
  "scenarios": [
    {
      "title": "The category is listed but the portal still shows a fee",
      "response": "Contact the recruiting authority before final submission and retain the helpdesk response."
    },
    {
      "title": "A certificate is issued after the notice cut-off date",
      "response": "Check the exact eligibility date and certificate rule in the notification; do not assume later issuance is accepted."
    },
    {
      "title": "The fee was paid despite a possible exemption",
      "response": "Check the official refund or representation rule; payment does not itself establish refund entitlement."
    }
  ],
  "sourceHints": [
    "Union Public Service Commission: https://upsc.gov.in/ — official recruitment notifications and fee instructions.",
    "Staff Selection Commission: https://ssc.gov.in/ — official recruitment application notices.",
    "Use the exact recruitment advertisement and official candidate helpdesk for the current cycle."
  ],
  "workflow": {
    "heading": "Recruitment application fee exemption evidence planner",
    "description": "Check a specific recruitment notice for fee exemption rules and prepare only the evidence it requires.",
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