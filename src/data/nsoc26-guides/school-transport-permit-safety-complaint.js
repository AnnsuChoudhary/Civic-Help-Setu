export default {
  "id": "4825",
  "title": "Student School Transport Permit and Safety Complaint Navigator",
  "summary": "A structured checklist for checking school transport authorisation and reporting unsafe vehicles, routes or operating practices to the responsible authority.",
  "focus": "Permit, fitness, insurance, driver qualification, attendant and school-transport requirements depend on the applicable state transport rules and current notifications. This guide does not certify a vehicle or replace emergency services.",
  "jurisdictionNote": "School transport oversight may involve the school, state transport department, traffic police, education department and local child-safety authorities. Confirm the responsible office in the relevant state or district.",
  "steps": [
    {
      "title": "Record the school transport arrangement",
      "detail": "Identify whether the vehicle is school-owned, contracted, public transport or privately arranged."
    },
    {
      "title": "Check published safety requirements",
      "detail": "Review current state transport rules and school circulars for permits, fitness, insurance, driver credentials and child-safety equipment."
    },
    {
      "title": "Observe without putting a child at risk",
      "detail": "Record the date, route or vehicle identifier only when safe; do not approach a moving vehicle or confront a driver."
    },
    {
      "title": "Raise the concern with the school",
      "detail": "Send a factual description to the principal or transport coordinator and request a reference or written response."
    },
    {
      "title": "Escalate to the competent authority",
      "detail": "Use the state transport department, local RTO, traffic police or education authority as appropriate to the concern."
    },
    {
      "title": "Track the response and protect children",
      "detail": "Record actions and dates without publishing a child's identity, image, route or contact details."
    }
  ],
  "checklist": [
    {
      "id": "vehicle",
      "label": "Record the non-sensitive vehicle identifier and route context",
      "detail": "Avoid sharing a child's name, pickup point or daily schedule publicly."
    },
    {
      "id": "rules",
      "label": "Find the current state transport and school safety notice",
      "detail": "Check jurisdiction and effective date."
    },
    {
      "id": "evidence",
      "label": "Keep a factual date-stamped note or safely obtained evidence",
      "detail": "Do not trespass, film children or create unsafe situations."
    },
    {
      "id": "school",
      "label": "Send the concern to the school's designated transport contact",
      "detail": "Request acknowledgement and interim safety measures."
    },
    {
      "id": "authority",
      "label": "Identify the correct RTO, traffic police or education office",
      "detail": "Use emergency channels for immediate danger."
    },
    {
      "id": "followup",
      "label": "Keep complaint reference and written outcome",
      "detail": "Do not describe an allegation as a verified violation before an authority determines it."
    }
  ],
  "scenarios": [
    {
      "title": "Vehicle appears overcrowded",
      "response": "Report the observation to the school and competent transport authority; avoid confronting the driver."
    },
    {
      "title": "Permit or fitness information is not public",
      "response": "Ask the school or RTO how to verify the current record; do not assume non-public means invalid."
    },
    {
      "title": "Immediate danger during a journey",
      "response": "Contact local emergency services or police promptly, then notify the school when safe."
    }
  ],
  "sourceHints": [
    "Parivahan: https://parivahan.gov.in/",
    "Ministry of Road Transport and Highways: https://morth.nic.in/",
    "Ministry of Education: https://www.education.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record the date a maintainer actually checked the linked source. Do not prefill an assumed verification date.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "School Transport Permit and Safety Complaint Navigator planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit a report or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "school",
        "label": "School or transport provider",
        "type": "text",
        "required": false
      },
      {
        "name": "concern",
        "label": "Safety concern",
        "type": "select",
        "required": true,
        "options": [
          "Permit / authorisation query",
          "Fitness or insurance concern",
          "Overcrowding",
          "Driver or attendant concern",
          "Unsafe route or stop",
          "Other safety issue"
        ]
      },
      {
        "name": "observedOn",
        "label": "Date observed",
        "type": "date",
        "required": true
      },
      {
        "name": "authorityUrl",
        "label": "Official school or authority reporting URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Check the latest state-specific school transport requirements.",
      "Send a factual report through the school's published contact route.",
      "Escalate to the RTO, traffic police or education authority based on the issue.",
      "Use emergency services for immediate danger and keep children's personal details private."
    ]
  }
};
