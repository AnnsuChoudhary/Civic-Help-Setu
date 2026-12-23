export default {
  "id": "4738",
  "title": "[NSOC26][level2][feature] One Nation One Ration Card Portability Issue Troubleshooter",
  "summary": "Triage ration portability problems at an out-of-State fair price shop and prepare a factual follow-up without exposing authentication details.",
  "focus": "Distinguishes portability, entitlement, shop availability, authentication and card-record issues; it does not verify a live transaction.",
  "jurisdictionNote": "ONORC portability is a national framework implemented through State/UT systems. Local shop operations, entitlement data and grievance channels can vary.",
  "steps": [
    {
      "title": "Identify the failure category",
      "detail": "Separate shop refusal, authentication failure, entitlement mismatch, unavailable stock and network or device outage."
    },
    {
      "title": "Check the current ration entitlement",
      "detail": "Use the official State/UT or national PDS channel; do not rely on an old screenshot as proof of current balance."
    },
    {
      "title": "Ask the shop for a reason code or written explanation",
      "detail": "Do not share an OTP with anyone or allow another person to retain authentication credentials."
    },
    {
      "title": "Check whether the issue is local or account-wide",
      "detail": "If possible, distinguish a single shop/device failure from a card or portability record issue."
    },
    {
      "title": "Use the official grievance channel",
      "detail": "Record the shop location, date and public service details without publishing card numbers or Aadhaar."
    },
    {
      "title": "Escalate unresolved issues to the competent food authority",
      "detail": "Use the State/UT grievance route and keep the acknowledgement."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Record the State of issue and current State",
      "detail": "Portability is different from changing the issuing ration card."
    },
    {
      "id": "item-2",
      "label": "Note the fair price shop location and date",
      "detail": "Do not publish the dealer's private phone number or household identifiers."
    },
    {
      "id": "item-3",
      "label": "Classify the error or refusal reason",
      "detail": "Authentication, entitlement, stock and connectivity need different follow-up."
    },
    {
      "id": "item-4",
      "label": "Check the official portability guidance",
      "detail": "Use current government notices rather than social-media instructions."
    },
    {
      "id": "item-5",
      "label": "Keep transaction or complaint acknowledgement",
      "detail": "Redact personal identifiers before sharing evidence."
    },
    {
      "id": "item-6",
      "label": "Find the State/UT food-supply grievance route",
      "detail": "Confirm the authority responsible for the current location and issuing record."
    }
  ],
  "scenarios": [
    {
      "title": "Biometric or authentication failure",
      "response": "Ask about the officially supported alternate authentication or exception process; never disclose OTPs or biometrics."
    },
    {
      "title": "Shop says the card is not portable",
      "response": "Check the current ONORC guidance and ask the food authority to confirm the record and shop eligibility."
    },
    {
      "title": "Entitlement appears incorrect",
      "response": "Raise a data correction with the issuing State/UT; a portability complaint alone may not fix the underlying record."
    }
  ],
  "sourceHints": [
    "National Food Security Portal: https://nfsa.gov.in/",
    "Integrated Management of Public Distribution System (IM-PDS): https://impds.nic.in/"
  ]
};
