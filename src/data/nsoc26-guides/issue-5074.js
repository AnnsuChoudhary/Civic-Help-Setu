const guide = {
  id: 5074,
  title: "Senior Citizen Home-Visit Public Service Directory",
  summary: "Discover and verify doorstep public services that may be available to older residents, with clear distinctions between national programmes and local provider coverage.",
  focus: "Filter by State/UT and service category; verify eligibility, booking route, limits and fees before relying on a listing.",
  jurisdictionNote: "Doorstep banking, postal, municipal and health-related services have different eligibility and geographic coverage. A service advertised nationally may not be available in every locality or for every transaction.",
  checklist: [
  {
    "id": "location",
    "label": "Select State/UT and locality",
    "detail": "Use a broad locality only; avoid entering a full home address."
  },
  {
    "id": "category",
    "label": "Choose service category",
    "detail": "Separate banking, postal, municipal and health-related services."
  },
  {
    "id": "provider",
    "label": "Identify the actual provider",
    "detail": "Confirm the bank, post office, municipality or health authority responsible."
  },
  {
    "id": "eligibility",
    "label": "Read eligibility conditions",
    "detail": "Check age, account, transaction, mobility and service-specific criteria."
  },
  {
    "id": "coverage",
    "label": "Confirm doorstep coverage",
    "detail": "Ask whether the exact locality and requested task are supported."
  },
  {
    "id": "booking",
    "label": "Use official booking route",
    "detail": "Use the provider's official app, helpline or office as published."
  },
  {
    "id": "fees",
    "label": "Check charges and limits",
    "detail": "Confirm transaction caps, service fees and exclusions before booking."
  },
  {
    "id": "safety",
    "label": "Protect personal information",
    "detail": "Never disclose OTPs, PINs or passwords to a caller or unverified visitor."
  }
],
  steps: [
  {
    "title": "Choose a service category",
    "detail": "Decide whether the need concerns banking, postal delivery, municipal work or a health authority."
  },
  {
    "title": "Find the official provider",
    "detail": "Use the provider's own directory or the relevant government department website."
  },
  {
    "title": "Confirm local availability",
    "detail": "Ask the provider to confirm coverage, appointment process and any physical-service limitations."
  },
  {
    "title": "Verify visitor identity",
    "detail": "Use the provider's official appointment confirmation and staff-verification process."
  },
  {
    "title": "Record service outcome",
    "detail": "Keep the receipt or complaint reference and contact the provider through its official channel if needed."
  }
],
  scenarios: [
  {
    "title": "Doorstep banking request",
    "response": "Confirm the bank's published doorstep-banking scope, charges, eligibility and authorised agent verification."
  },
  {
    "title": "Postal service request",
    "response": "Check India Post's official service options and local post-office coverage."
  },
  {
    "title": "Municipal service request",
    "response": "Ask the municipal body whether the specific certificate, collection or inspection can be completed at home."
  },
  {
    "title": "Health-related visit",
    "response": "Use the State health department or public facility's official booking route; do not assume a home visit is offered."
  }
],
  sourceHints: [
  "India Post: https://www.indiapost.gov.in/ — check official services and local post-office information.",
  "For banking, use the account-holding bank's official website and published doorstep-banking terms.",
  "For municipal or health services, start with the State/UT department and local body; verify coverage directly."
]
};

export default guide;
