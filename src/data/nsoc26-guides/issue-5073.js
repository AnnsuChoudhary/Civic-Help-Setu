const guide = {
  id: 5073,
  title: "International Student Document Attestation Route Finder",
  summary: "Map the likely attestation sequence for an Indian student's educational or personal document based on its issuing State, document type and destination country.",
  focus: "Distinguish State authentication, MEA apostille or attestation and destination-country embassy requirements before paying an agent.",
  jurisdictionNote: "The correct route depends on document category, issuing authority, destination country and whether the destination participates in the Apostille Convention. Requirements can change; confirm the current sequence with official authorities.",
  checklist: [
  {
    "id": "document",
    "label": "Classify the document",
    "detail": "Identify whether it is a degree, marksheet, birth certificate, affidavit or other document."
  },
  {
    "id": "issuer",
    "label": "Confirm issuing authority",
    "detail": "Record the university, board, registrar or State department that issued it."
  },
  {
    "id": "destination",
    "label": "Identify destination country",
    "detail": "Use the receiving university or authority's current written requirements."
  },
  {
    "id": "apostille",
    "label": "Check treaty applicability",
    "detail": "Confirm whether apostille is accepted for the destination and document purpose."
  },
  {
    "id": "state",
    "label": "Check State authentication",
    "detail": "Ask the relevant State/UT authentication department whether pre-authentication is required."
  },
  {
    "id": "mea",
    "label": "Check MEA process",
    "detail": "Review the current Ministry of External Affairs attestation/apostille instructions."
  },
  {
    "id": "embassy",
    "label": "Check embassy requirements",
    "detail": "Confirm any additional translation, legalisation or consular step with the destination mission."
  },
  {
    "id": "receipt",
    "label": "Keep custody and receipt records",
    "detail": "Record courier tracking and official acknowledgement without storing document scans here."
  }
],
  steps: [
  {
    "title": "Get receiving-body instructions",
    "detail": "Ask the university, employer or authority for its exact document and authentication requirements."
  },
  {
    "title": "Verify document category",
    "detail": "Check the issuing authority's procedure for genuine-document verification or State authentication."
  },
  {
    "title": "Confirm MEA route",
    "detail": "Use the MEA's official attestation/apostille information and authorised submission channel."
  },
  {
    "title": "Check destination mission",
    "detail": "Confirm whether additional embassy legalisation or certified translation is required."
  },
  {
    "title": "Submit securely",
    "detail": "Use official counters or authorised channels and retain inventory, receipts and tracking."
  },
  {
    "title": "Verify final acceptance",
    "detail": "Confirm the receiving institution's format, validity and delivery requirements."
  }
],
  scenarios: [
  {
    "title": "Destination accepts apostille",
    "response": "Confirm the document is eligible and whether State-level authentication is still required before MEA apostille."
  },
  {
    "title": "Destination requires embassy legalisation",
    "response": "Obtain written instructions from the destination mission before arranging additional steps."
  },
  {
    "title": "University asks for sealed transcripts",
    "response": "Follow the university's direct-sealing and dispatch instructions; do not open sealed packets."
  },
  {
    "title": "Agent offers guaranteed fast-track",
    "response": "Verify every step with the relevant government authority; do not hand over originals without a traceable receipt."
  }
],
  sourceHints: [
  "Ministry of External Affairs: https://www.mea.gov.in/apostille.htm — confirm current instructions and authorised channels.",
  "Use the issuing State/UT Home, General Administration or education department website for pre-authentication rules.",
  "Check the destination country's embassy or consulate in India and the receiving institution's own admissions office."
]
};

export default guide;
