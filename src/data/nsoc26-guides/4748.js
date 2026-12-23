export default {
  "id": "4748",
  "title": "[NSOC26][level2][feature] Municipal Building Plan Approval Status and Document Checklist",
  "summary": "Track a building-plan approval enquiry by identifying the correct local authority, application stage and document deficiency.",
  "focus": "Separates submission, scrutiny, query response, technical review and decision; no approval or construction permission is implied.",
  "jurisdictionNote": "Building-plan rules, document lists, professional certifications, scrutiny fees and approval timelines depend on the municipality, development authority, land use and building category.",
  "steps": [
    {
      "title": "Identify the competent planning authority",
      "detail": "Check whether the site falls under a municipal corporation, development authority, panchayat or another notified body."
    },
    {
      "title": "Confirm the application category",
      "detail": "New plan, revision, regularisation, addition/alteration and occupancy approval may use different workflows."
    },
    {
      "title": "Review the submitted drawing and document checklist",
      "detail": "Use the authority's current checklist and applicable building by-laws."
    },
    {
      "title": "Check the scrutiny and query stage",
      "detail": "Read the official portal status or written query and respond only to the listed deficiency."
    },
    {
      "title": "Verify fees and inspection requirements",
      "detail": "Use the authority's official demand and payment channel; do not rely on estimates from agents."
    },
    {
      "title": "Retain the decision and approved plan version",
      "detail": "Do not begin work based on an acknowledgement or an unverified status message."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm site jurisdiction and land-use category",
      "detail": "A development authority may be responsible instead of the municipal body."
    },
    {
      "id": "item-2",
      "label": "Identify new, revised or other application type",
      "detail": "Use the correct current form and scrutiny route."
    },
    {
      "id": "item-3",
      "label": "Download the current official document checklist",
      "detail": "Check drawing format, ownership/authority records and professional certificates as applicable."
    },
    {
      "id": "item-4",
      "label": "Review portal status and written objections",
      "detail": "Record each query and its due date from the official notice."
    },
    {
      "id": "item-5",
      "label": "Verify fee demand and inspection appointment officially",
      "detail": "Pay only through the authority's published mechanism."
    },
    {
      "id": "item-6",
      "label": "Save the final approval order and stamped plan",
      "detail": "Confirm the approved version before relying on it."
    }
  ],
  "scenarios": [
    {
      "title": "Application is returned for deficiency",
      "response": "Address the specific written query and keep the resubmission receipt."
    },
    {
      "title": "Portal shows pending for a long time",
      "response": "Ask the competent authority for a status and escalation route; do not interpret silence as approval."
    },
    {
      "title": "The site is outside municipal limits",
      "response": "Check the development authority, panchayat or other planning body with jurisdiction."
    }
  ],
  "sourceHints": [
    "Ministry of Housing and Urban Affairs: https://mohua.gov.in/",
    "Use the relevant municipal or development authority's official building-plan portal and by-laws."
  ]
};
