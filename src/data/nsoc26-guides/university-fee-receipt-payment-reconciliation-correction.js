export default {
  "id": "4863",
  "title": "Student Public University Fee Receipt Correction and Duplicate Receipt Guide",
  "summary": "A reconciliation workflow for missing, duplicated or incorrect public-university fee receipts, with safe finance-office escalation.",
  "focus": "Helps students compare portal acknowledgements and payment references; it does not confirm settlement or initiate a refund.",
  "jurisdictionNote": "Receipt formats, refund rules, correction windows and finance contacts vary by university, payment gateway and academic year.",
  "steps": [
    {
      "title": "Identify the applicable authority and reporting period",
      "detail": "Identify the university, programme, fee head and academic year shown on the demand or receipt."
    },
    {
      "title": "Retrieve the primary record",
      "detail": "Compare the portal receipt with the payment gateway or bank's own transaction reference without entering account credentials here."
    },
    {
      "title": "Classify the discrepancy or information need",
      "detail": "Classify the problem as missing receipt, duplicate receipt, wrong student or fee-head mapping, amount mismatch, or failed/unknown payment."
    },
    {
      "title": "Check the current published procedure",
      "detail": "Check the university's published fee circular and finance-office instructions for the relevant payment channel."
    },
    {
      "title": "Prepare a minimal, evidence-based request",
      "detail": "Prepare a correction request with the receipt number or masked transaction reference and the specific field to reconcile."
    },
    {
      "title": "Submit or follow up through the official channel",
      "detail": "Submit through the official student portal or finance office and retain the acknowledgement and written reconciliation result."
    }
  ],
  "checklist": [
    {
      "id": "step-1",
      "label": "Identify the university, fee head and academic year",
      "detail": "Identify the university, programme, fee head and academic year shown on the demand or receipt."
    },
    {
      "id": "step-2",
      "label": "Retrieve the portal receipt and payment-provider transaction reference",
      "detail": "Compare the portal receipt with the payment gateway or bank's own transaction reference without entering account credentials here."
    },
    {
      "id": "step-3",
      "label": "Classify the missing, duplicate, incorrect or unmatched receipt",
      "detail": "Classify the problem as missing receipt, duplicate receipt, wrong student or fee-head mapping, amount mismatch, or failed/unknown payment."
    },
    {
      "id": "step-4",
      "label": "Check the university finance office's correction and reconciliation procedure",
      "detail": "Check the university's published fee circular and finance-office instructions for the relevant payment channel."
    },
    {
      "id": "step-5",
      "label": "Prepare a masked transaction reference and the specific receipt correction requested",
      "detail": "Prepare a correction request with the receipt number or masked transaction reference and the specific field to reconcile."
    },
    {
      "id": "step-6",
      "label": "Save the finance-office acknowledgement and written reconciliation outcome",
      "detail": "Submit through the official student portal or finance office and retain the acknowledgement and written reconciliation result."
    }
  ],
  "scenarios": [
    {
      "title": "Payment is debited but receipt is missing",
      "response": "Do not pay again until the university or payment provider confirms the transaction outcome through its official channel."
    },
    {
      "title": "Two receipts appear for one payment",
      "response": "Compare transaction references and amounts; ask the finance office to confirm whether one record is a duplicate or a separate charge."
    },
    {
      "title": "Receipt shows the wrong fee head or student record",
      "response": "Request a documented mapping correction and retain both the original receipt and correction acknowledgement."
    }
  ],
  "sourceHints": [
    "University Grants Commission: https://www.ugc.gov.in/ — institutional and student-facing university information.",
    "National Government Services Portal: https://services.india.gov.in/ — discover official public-service channels.",
    "Use the concerned university's official fee portal, payment gateway help page and finance-office notice. Record the notice publication date, academic year and last-verified date."
  ]
,
  workflow:{heading:"University fee receipt reconciliation workspace",description:"Classify a receipt discrepancy and prepare a finance-office query using masked references only.",fields:[{name:"institution",label:"University / institution",required:true},{name:"year",label:"Academic year",required:true},{name:"feeHead",label:"Fee head / payment purpose",required:true},{name:"problem",label:"Receipt discrepancy",type:"select",options:["Payment debited but receipt missing","Duplicate receipt","Incorrect amount / fee head","Payment pending / unmatched","Receipt correction"],required:true},{name:"date",label:"Payment date",type:"date"},{name:"reference",label:"Masked transaction / portal reference"},{name:"portal",label:"Official finance portal URL",type:"url"}],nextSteps:["Compare portal receipt, provider confirmation and fee ledger without sharing full financial identifiers.","Follow the institution's finance-office reconciliation process.","Retain acknowledgement and verify the corrected ledger or receipt in the official portal."]}
};
