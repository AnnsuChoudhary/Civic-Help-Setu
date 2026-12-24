export default {
  "id": "4815",
  "title": "Student Government Hostel Warden Complaint and Facility Repair Tracker",
  "summary": "A structured way for hostel residents to report warden or facility concerns, request repairs and track written responses without exposing residents.",
  "focus": "Hostel management, complaint escalation, repair responsibility and response times depend on the administering department and institution. This planner is not an emergency service and does not verify allegations or guarantee repair timelines.",
  "jurisdictionNote": "The hostel superintendent or warden may be the first contact; escalation can involve the institution head, district welfare office, state hostel directorate or designated grievance committee.",
  "steps": [
    {
      "title": "Classify the concern and urgency",
      "detail": "Separate routine maintenance, sanitation, utilities, accessibility, conduct and immediate safety concerns."
    },
    {
      "title": "Find the hostel's published complaint process",
      "detail": "Check the resident handbook, notice board or official department instructions for the responsible office."
    },
    {
      "title": "Create a factual repair or complaint record",
      "detail": "Describe the location and issue without naming or photographing residents unnecessarily."
    },
    {
      "title": "Submit to the designated warden or maintenance office",
      "detail": "Use the official register, portal or written channel and request a reference."
    },
    {
      "title": "Escalate an unresolved or conflicted complaint",
      "detail": "Use the institution head or department grievance authority if the first contact cannot act or is involved."
    },
    {
      "title": "Track action and confirm resolution",
      "detail": "Record inspection, repair and closure dates; keep sensitive complaints private."
    }
  ],
  "checklist": [
    {
      "id": "category",
      "label": "Choose safety, maintenance, sanitation or conduct category",
      "detail": "Immediate danger needs an urgent local response."
    },
    {
      "id": "process",
      "label": "Save the hostel complaint and maintenance rules",
      "detail": "Check whether separate channels exist for sensitive complaints."
    },
    {
      "id": "record",
      "label": "Write the date, location and factual issue",
      "detail": "Avoid public resident names, room numbers or images."
    },
    {
      "id": "submit",
      "label": "Use the official register or complaint channel",
      "detail": "Keep the acknowledgement or diary number."
    },
    {
      "id": "escalate",
      "label": "Identify the next authority in the published hierarchy",
      "detail": "Use a confidential route for complaints involving hostel staff."
    },
    {
      "id": "closure",
      "label": "Record the action taken and whether the issue recurred",
      "detail": "Do not mark an issue resolved until checked."
    }
  ],
  "scenarios": [
    {
      "title": "Water, electricity or sanitation repair remains pending",
      "response": "Ask the maintenance office for inspection status and a written work reference."
    },
    {
      "title": "Complaint concerns the warden",
      "response": "Use the next independent institution or department grievance authority rather than routing only through the person named."
    },
    {
      "title": "Immediate threat or serious injury",
      "response": "Contact local emergency services or police and a trusted institutional authority immediately."
    }
  ],
  "sourceHints": [
    "Ministry of Education: https://www.education.gov.in/",
    "University Grants Commission: https://www.ugc.gov.in/",
    "National Commission for Scheduled Tribes: https://ncst.nic.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Government Hostel Warden Complaint and Facility Repair Tracker planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "hostel",
        "label": "Hostel / institution",
        "type": "text",
        "required": true
      },
      {
        "name": "category",
        "label": "Concern category",
        "type": "select",
        "required": true,
        "options": [
          "Facility repair",
          "Water / sanitation",
          "Electrical / fire safety",
          "Accessibility",
          "Warden / staff conduct",
          "Other"
        ]
      },
      {
        "name": "urgency",
        "label": "Urgency",
        "type": "select",
        "required": true,
        "options": [
          "Routine",
          "Needs prompt attention",
          "Immediate safety concern"
        ]
      },
      {
        "name": "reportedOn",
        "label": "Date reported",
        "type": "date",
        "required": false
      },
      {
        "name": "channelUrl",
        "label": "Official complaint or escalation URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Check the hostel's own complaint and escalation procedure.",
      "Submit a factual, non-identifying report and keep its reference.",
      "Escalate sensitive or conflicted complaints to an independent authority.",
      "Use emergency channels for immediate threats and confirm repairs before closure."
    ]
  }
};
