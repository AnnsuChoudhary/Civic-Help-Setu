export default {
  "id": "4856",
  "title": "Student Public Transport Pass Lost Card Replacement Guide",
  "summary": "A practical checklist for reporting a lost student transport pass, checking whether blocking is supported and applying for replacement through the issuing operator.",
  "focus": "Explains the steps to verify with the pass issuer; it does not block a card or quote a universal replacement fee.",
  "jurisdictionNote": "Lost-card blocking, replacement charges, concession eligibility and application channels vary by transport operator, State/UT and pass type.",
  "steps": [
    {
      "title": "Identify the pass issuer and card type",
      "detail": "Identify the issuing transport authority and the pass type (bus, metro, rail or local concession card)."
    },
    {
      "title": "Check the official loss-reporting procedure",
      "detail": "Check the issuer's official lost-card instructions to see whether a card can be blocked, suspended or transferred."
    },
    {
      "title": "Protect account access and personal information",
      "detail": "Ask the issuer whether blocking is supported and use its official account recovery route if needed; never share login credentials or OTPs."
    },
    {
      "title": "Verify replacement requirements and charges",
      "detail": "Check the current replacement application, required proof, fee (if any), collection method and expected processing information in the operator's notice."
    },
    {
      "title": "Prepare only the required evidence",
      "detail": "Prepare the minimum evidence required, such as a pass reference or institution confirmation, without entering full identifiers in this guide."
    },
    {
      "title": "Submit the request and retain proof",
      "detail": "Submit the replacement request through the official operator channel and retain the acknowledgement and collection instructions."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the issuer and pass type",
      "detail": "Identify the issuing transport authority and the pass type (bus, metro, rail or local concession card)."
    },
    {
      "id": "item-2",
      "label": "Find the current lost-card instructions",
      "detail": "Check the issuer's official lost-card instructions to see whether a card can be blocked, suspended or transferred."
    },
    {
      "id": "item-3",
      "label": "Confirm whether the issuer can block or suspend the lost pass",
      "detail": "If the pass is linked to a student account, use only the official account recovery route; never share login credentials or OTPs."
    },
    {
      "id": "item-4",
      "label": "Check replacement form, evidence, fee and collection method",
      "detail": "Check the current replacement application, required proof, fee (if any), collection method and expected processing information in the operator's notice."
    },
    {
      "id": "item-5",
      "label": "Prepare minimum required evidence",
      "detail": "Prepare the minimum evidence required, such as a pass reference or institution confirmation, without entering full identifiers in this guide."
    },
    {
      "id": "item-6",
      "label": "Record the replacement request reference and collection instructions",
      "detail": "Submit the replacement request through the official operator channel and retain the acknowledgement and collection instructions."
    }
  ],
  "scenarios": [
    {
      "title": "The pass may have been used after it was lost",
      "response": "Ask the issuing authority whether blocking is available and how to report unauthorised use; do not assume the card is already disabled."
    },
    {
      "title": "The operator requires a student verification letter",
      "response": "Request the current letter from the institution and confirm the required format before submitting."
    },
    {
      "title": "No replacement fee is published",
      "response": "Do not estimate the charge; ask the operator for the current official fee schedule before payment."
    }
  ],
  "sourceHints": [
    "Ministry of Housing and Urban Affairs: https://mohua.gov.in/ — urban transport policy information.",
    "National Government Services Portal: https://services.india.gov.in/ — discover official transport services.",
    "Use the issuing bus corporation, metro rail corporation or transport department's official student-pass replacement notice. Check its publication date, applicable academic year and the date you last verified it."
  ]
,
  workflow:{heading:"Lost student pass replacement tracker",description:"Record the issuing operator, loss report and replacement steps. Confirm all fees and blocking options with the operator.",fields:[{name:"issuer",label:"Issuing operator",required:true},{name:"type",label:"Pass type",type:"select",options:["Bus","Metro","Rail","State transport","Other"],required:true},{name:"lost",label:"Date noticed missing",type:"date",required:true},{name:"block",label:"Blocking status",type:"select",options:["Requested","Available but not requested","Not available","Unconfirmed"],required:true},{name:"notice",label:"Official replacement URL",type:"url"},{name:"ref",label:"Masked request reference"}],nextSteps:["Report the loss using the operator's official channel and ask whether blocking is possible.","Confirm evidence, replacement fee and collection instructions from the current notice.","Retain acknowledgement and follow up with the operator."]}
};
