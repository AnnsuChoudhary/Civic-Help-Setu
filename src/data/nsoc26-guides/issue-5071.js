const guide = {
  id: 5071,
  title: "Disability Pension Life-Certificate and Payment Hold Guide",
  summary: "Prepare for a disability-pension life-certificate, verification failure or payment hold using the rules of the responsible State/UT or scheme authority.",
  focus: "Identify the pension scheme, check accessible submission options and keep a private record of follow-up without exposing disability or identity records.",
  jurisdictionNote: "Disability pension arrangements are administered under different State/UT and central schemes. Submission methods, periodicity, accepted evidence and grievance authorities are not uniform across India.",
  checklist: [
  {
    "id": "scheme",
    "label": "Identify the exact pension scheme",
    "detail": "Check the sanction letter or official scheme portal; do not infer the scheme from the bank narration."
  },
  {
    "id": "authority",
    "label": "Confirm the paying authority",
    "detail": "Identify the State/UT department, local office or central scheme administrator."
  },
  {
    "id": "due",
    "label": "Verify the life-certificate cycle",
    "detail": "Check the current official notice for due dates and whether a certificate is required in this case."
  },
  {
    "id": "mode",
    "label": "Ask about accessible modes",
    "detail": "Confirm online, assisted, doorstep or authorised offline options where officially available."
  },
  {
    "id": "evidence",
    "label": "Check accepted identity evidence",
    "detail": "Use only the current scheme's published list; do not enter identity numbers in this guide."
  },
  {
    "id": "hold",
    "label": "Record the payment issue",
    "detail": "Note the month affected and any non-sensitive error wording."
  },
  {
    "id": "receipt",
    "label": "Keep submission acknowledgement",
    "detail": "Record the receipt number and date privately."
  },
  {
    "id": "grievance",
    "label": "Find the official escalation route",
    "detail": "Check the scheme's grievance officer and applicable State/UT channel."
  }
],
  steps: [
  {
    "title": "Confirm scheme and jurisdiction",
    "detail": "Use the sanction communication or official pension portal to identify the scheme and responsible office."
  },
  {
    "title": "Check the latest requirement",
    "detail": "Ask whether a life certificate is due, already recorded or rejected, and request the reason in writing."
  },
  {
    "title": "Choose an accessible submission route",
    "detail": "Use only a mode confirmed by the authority; ask about assistance or reasonable accommodation."
  },
  {
    "title": "Prepare required documents",
    "detail": "Carry only documents on the official checklist and keep originals secure."
  },
  {
    "title": "Submit and verify receipt",
    "detail": "Save the acknowledgement and ask when the status should be checked again."
  },
  {
    "title": "Escalate a continued hold",
    "detail": "Submit a concise grievance with dates and reference numbers, omitting full identity and bank details."
  }
],
  scenarios: [
  {
    "title": "Certificate submitted but payment remains held",
    "response": "Ask the paying office to confirm receipt synchronisation and provide a written reason for the hold."
  },
  {
    "title": "Digital verification unavailable",
    "response": "Ask the scheme authority about its documented offline or assisted alternative."
  },
  {
    "title": "Caregiver is assisting",
    "response": "Confirm whether authorisation or a prescribed representative process is required."
  },
  {
    "title": "Payment stopped without explanation",
    "response": "Request the status and appeal/grievance process from the scheme's official authority."
  }
],
  sourceHints: [
  "Start with the official State/UT Social Welfare or Social Justice department and its pension portal.",
  "For central pension-scheme discovery, use the National Government Services Portal and the relevant ministry's official site.",
  "Use CPGRAMS only where the responsible authority and scheme fall within its jurisdiction."
]
};

export default guide;
