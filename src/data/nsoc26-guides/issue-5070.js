const guide = {
  id: 5070,
  title: "Public Utility Bill Name and Consumer Number Correction Navigator",
  summary: "Prepare a provider-aware request to correct a spelling error, address mismatch or consumer-account detail on an electricity, water or piped-gas bill.",
  focus: "Choose the utility and jurisdiction, distinguish a profile correction from an ownership transfer, and prepare a traceable request without entering account credentials.",
  jurisdictionNote: "Electricity distribution companies, municipal water boards and piped-gas providers use different forms, fees, evidence and escalation routes. A name correction is not necessarily the same process as changing the registered consumer or transferring ownership.",
  checklist: [
  {
    "id": "utility",
    "label": "Identify the utility type and provider",
    "detail": "Record electricity, water or piped gas and the exact provider shown on the bill."
  },
  {
    "id": "jurisdiction",
    "label": "Confirm service jurisdiction",
    "detail": "Note State/UT, district and service area; the responsible provider may be local."
  },
  {
    "id": "bill",
    "label": "Keep a recent bill available",
    "detail": "Use it to identify the printed spelling and consumer reference; do not paste the number here."
  },
  {
    "id": "change",
    "label": "Describe the exact correction",
    "detail": "Write the current entry and the requested correction without sharing identity numbers."
  },
  {
    "id": "evidence",
    "label": "Check provider evidence rules",
    "detail": "Confirm which proof of name, address or occupancy the provider accepts."
  },
  {
    "id": "ownership",
    "label": "Check whether ownership is changing",
    "detail": "A transfer, tenancy change or deceased-consumer case may need a different workflow."
  },
  {
    "id": "fees",
    "label": "Verify fee and payment channel",
    "detail": "Use only the provider's published schedule and official payment portal."
  },
  {
    "id": "receipt",
    "label": "Save acknowledgement details",
    "detail": "Keep the application reference and submission date offline."
  }
],
  steps: [
  {
    "title": "Select provider",
    "detail": "Read the bill header and identify the licensed distribution utility, water board or authorised piped-gas provider."
  },
  {
    "title": "Open official help channel",
    "detail": "Use the provider's official website, office directory or customer-care page; avoid sponsored lookalike portals."
  },
  {
    "title": "Choose the correct request",
    "detail": "Ask whether the issue is a typographical correction, address update, consumer transfer or ownership change."
  },
  {
    "title": "Prepare evidence",
    "detail": "Follow the provider's current document list and redact unrelated details from copies where permitted."
  },
  {
    "title": "Submit and retain proof",
    "detail": "Use the official channel and save the acknowledgement, fee receipt and stated service timeline."
  },
  {
    "title": "Escalate proportionately",
    "detail": "If unresolved, use the provider's published grievance officer and applicable regulator or ombudsman route."
  }
],
  scenarios: [
  {
    "title": "Spelling-only correction",
    "response": "Ask for the provider's name-correction procedure and accepted supporting proof; do not assume a transfer form is required."
  },
  {
    "title": "Address mismatch",
    "response": "Check whether the address is a billing-contact update or a change to the service premises."
  },
  {
    "title": "Ownership transfer",
    "response": "Request the separate transfer procedure and confirm dues, consent and succession requirements."
  },
  {
    "title": "Consumer number unclear",
    "response": "Use the bill or provider's official account-recovery process; never share OTPs or passwords with intermediaries."
  }
],
  sourceHints: [
  "Electricity: locate the State Electricity Regulatory Commission and the distribution licensee through official government directories.",
  "Water: use the relevant municipal corporation, water board or State urban-development department website.",
  "Piped gas: use the official city gas distribution company's customer-service and grievance pages."
]
};

export default guide;
