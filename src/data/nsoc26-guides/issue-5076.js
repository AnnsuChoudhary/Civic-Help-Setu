const guide = {
  id: 5076,
  title: "Rural Public Internet Centre Service Availability Guide",
  summary: "Help residents distinguish Common Service Centres, public Wi-Fi facilities, libraries and government service counters, then verify a real local access point.",
  focus: "Use official locators as starting points, check the exact service and opening hours, and flag stale directory information without inventing locations.",
  jurisdictionNote: "A CSC, public Wi-Fi hotspot, library and government counter are different services. Listing in a national directory does not guarantee that a centre is open, connected or able to provide a particular service today.",
  checklist: [
  {
    "id": "need",
    "label": "Identify the required service",
    "detail": "Choose assisted digital services, public internet, library access or an in-person government counter."
  },
  {
    "id": "area",
    "label": "Choose a broad locality",
    "detail": "Record village, block and district; avoid publishing a home address."
  },
  {
    "id": "type",
    "label": "Select centre type",
    "detail": "Do not treat CSCs, Wi-Fi hotspots, libraries and government counters as interchangeable."
  },
  {
    "id": "locator",
    "label": "Check official locator",
    "detail": "Use the relevant government or programme directory and note when it was checked."
  },
  {
    "id": "availability",
    "label": "Confirm operating status",
    "detail": "Call or visit using only contact details shown by the official provider."
  },
  {
    "id": "service",
    "label": "Ask about the exact task",
    "detail": "Check connectivity, printing, authentication needs, fees and service limitations."
  },
  {
    "id": "access",
    "label": "Check accessibility and hours",
    "detail": "Confirm opening times, physical access and any appointment requirement."
  },
  {
    "id": "stale",
    "label": "Report inaccurate listing",
    "detail": "Use the directory owner's feedback channel; do not post unverified phone numbers."
  }
],
  steps: [
  {
    "title": "Define the access need",
    "detail": "Decide whether internet connectivity, assisted form submission or a public service counter is needed."
  },
  {
    "title": "Choose the correct directory",
    "detail": "Use the CSC locator for CSCs and the responsible programme or local body for other facilities."
  },
  {
    "title": "Verify the listing",
    "detail": "Check location, operator, current hours and whether the required service is offered."
  },
  {
    "title": "Confirm cost and access",
    "detail": "Ask about user charges, printing, connectivity and accessibility before travelling."
  },
  {
    "title": "Report stale information",
    "detail": "Send the listing details to the directory owner and mark the information as unverified until confirmed."
  }
],
  scenarios: [
  {
    "title": "CSC listed but closed",
    "response": "Recheck the official locator and report the listing through its published feedback route."
  },
  {
    "title": "Wi-Fi shown but no connectivity",
    "response": "Confirm whether the hotspot is active and whether registration or a usage limit applies."
  },
  {
    "title": "Library offers computers",
    "response": "Check membership, opening hours, device availability and internet-use rules with the library authority."
  },
  {
    "title": "Need a government application",
    "response": "Use the official department portal or authorised service channel; never share OTPs with an intermediary."
  }
],
  sourceHints: [
  "Common Service Centres: https://www.csc.gov.in/ — use official CSC information and locator features where available.",
  "Digital India: https://www.digitalindia.gov.in/ — programme information and official links.",
  "For libraries and local counters, use the district administration, Panchayati Raj department or local body's official website."
]
};

export default guide;
