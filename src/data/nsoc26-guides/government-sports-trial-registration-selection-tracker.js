export default {
  "id": "4853",
  "title": "Student Government Sports Trial Registration and Selection Notice Tracker",
  "summary": "A notice-tracking workspace for public sports trials, registration requirements, eligibility documents and published selection updates.",
  "focus": "Organises official notices and status references; it does not predict selection, verify athletic performance or claim live trial availability.",
  "jurisdictionNote": "Trial schedules, age groups, eligibility, documents, selection criteria and result publication are sport-, federation-, department- and year-specific.",
  "steps": [
    {
      "title": "Identify the sport, organiser and trial/policy cycle",
      "detail": "Identify the sport, age or competition category, organising department or federation and applicable trial cycle."
    },
    {
      "title": "Retrieve the current official notice or policy",
      "detail": "Find the official trial notification and record its publication date, registration window and issuing authority."
    },
    {
      "title": "Check applicable conditions and evidence",
      "detail": "Check the notice for eligibility, age cut-off, residency or institution conditions, medical requirements and permitted events."
    },
    {
      "title": "Prepare the required information safely",
      "detail": "Prepare the certificates and identity documents explicitly requested; do not upload sensitive identifiers to this guide."
    },
    {
      "title": "Submit or notify through the official channel",
      "detail": "Use the official registration channel and save the application acknowledgement and any trial instructions."
    },
    {
      "title": "Track acknowledgement and published follow-up",
      "detail": "Check the organiser's official notice board for schedule changes and published results; record the source and date rather than relying on forwarded messages."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm the responsible authority and event/policy",
      "detail": "Identify the sport, age or competition category, organising department or federation and applicable trial cycle."
    },
    {
      "id": "item-2",
      "label": "Save the current official notice or policy",
      "detail": "Find the official trial notification and record its publication date, registration window and issuing authority."
    },
    {
      "id": "item-3",
      "label": "Verify conditions and any stated time limits",
      "detail": "Check the notice for eligibility, age cut-off, residency or institution conditions, medical requirements and permitted events."
    },
    {
      "id": "item-4",
      "label": "Prepare only the required evidence",
      "detail": "Prepare the certificates and identity documents explicitly requested; do not upload sensitive identifiers to this guide."
    },
    {
      "id": "item-5",
      "label": "Record official submission or notification proof",
      "detail": "Use the official registration channel and save the application acknowledgement and any trial instructions."
    },
    {
      "id": "item-6",
      "label": "Save written updates and escalation details",
      "detail": "Check the organiser's official notice board for schedule changes and published results; record the source and date rather than relying on forwarded messages."
    }
  ],
  "scenarios": [
    {
      "title": "A trial date is shared only through social media",
      "response": "Look for the matching official notice or ask the organiser to confirm the schedule before travelling."
    },
    {
      "title": "The applicant's age or category is unclear",
      "response": "Use the exact cut-off date and definitions in the current notification; do not infer eligibility from a previous year."
    },
    {
      "title": "Selection results are not published",
      "response": "Contact the official organiser for the result-publication process and avoid treating informal lists as confirmed outcomes."
    }
  ],
  "sourceHints": [
    "Sports Authority of India: https://sportsauthorityofindia.nic.in/ — official sports programmes and notices.",
    "Ministry of Youth Affairs and Sports: https://yas.nic.in/ — government sports policy and programme information.",
    "Use the relevant State Sports Department, recognised federation or event organiser's official trial notification."
  ],
  "workflow": {
    "heading": "Sports trial registration tracker",
    "description": "Track the official trial notice, eligibility requirements and published selection updates for a specific sport and cycle.",
    "fields": [
      {
        "name": "sport",
        "label": "Sport and event category",
        "type": "text",
        "required": true
      },
      {
        "name": "organiser",
        "label": "Government department or federation",
        "type": "text",
        "required": true
      },
      {
        "name": "trialCycle",
        "label": "Trial year or cycle",
        "type": "text",
        "required": true
      },
      {
        "name": "noticeUrl",
        "label": "Official trial notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "registrationStatus",
        "label": "Registration stage",
        "type": "select",
        "required": true,
        "options": [
          "Not started",
          "Preparing documents",
          "Submitted",
          "Acknowledged",
          "Closed"
        ]
      },
      {
        "name": "trialDate",
        "label": "Published trial date",
        "type": "date",
        "required": false
      }
    ],
    "nextSteps": [
      "Verify the current trial notification and its issuing authority.",
      "Check age, residency, category, medical and event-specific eligibility in the notice.",
      "Register only through the official channel and save the acknowledgement.",
      "Monitor the organiser's official notice board for schedule and result updates."
    ]
  }
};