export default {
  "id": "4852",
  "title": "Student Public Science Fair and Olympiad Participation Support Directory",
  "summary": "A source-led directory framework for government-supported science fairs and olympiads, including nomination routes, calendars and participation notices.",
  "focus": "Helps students locate official participation information; it does not guarantee entry, funding, travel support or selection.",
  "jurisdictionNote": "Competition eligibility, nomination rules, age bands, deadlines, event dates and support vary by organiser, State/UT and edition.",
  "steps": [
    {
      "title": "Identify the support need and relevant programme",
      "detail": "Identify the science fair or olympiad, subject, age group and competition edition."
    },
    {
      "title": "Locate the official institutional or public support office",
      "detail": "Find the official organiser or government department responsible for the event and its current notice."
    },
    {
      "title": "Confirm applicable rules and scope",
      "detail": "Check eligibility, school or institution nomination requirements, team rules and any selection stages."
    },
    {
      "title": "Prepare a safe initial enquiry",
      "detail": "Review the calendar and confirm the application or nomination window from the current edition's official notice."
    },
    {
      "title": "Verify eligibility and formal filing requirements",
      "detail": "Prepare the required project abstract, consent or school verification only where the organiser explicitly asks for it."
    },
    {
      "title": "Retain official records and follow up",
      "detail": "Save the registration acknowledgement and monitor official channels for schedule changes, shortlisted entries and results."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Identify the event or IP support need",
      "detail": "Identify the science fair or olympiad, subject, age group and competition edition."
    },
    {
      "id": "item-2",
      "label": "Find the current official authority or institutional contact",
      "detail": "Find the official organiser or government department responsible for the event and its current notice."
    },
    {
      "id": "item-3",
      "label": "Check the latest rules and eligibility",
      "detail": "Check eligibility, school or institution nomination requirements, team rules and any selection stages."
    },
    {
      "id": "item-4",
      "label": "Prepare a non-sensitive enquiry and required materials",
      "detail": "Review the calendar and confirm the application or nomination window from the current edition's official notice."
    },
    {
      "id": "item-5",
      "label": "Confirm the official application or filing channel",
      "detail": "Prepare the required project abstract, consent or school verification only where the organiser explicitly asks for it."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written guidance",
      "detail": "Save the registration acknowledgement and monitor official channels for schedule changes, shortlisted entries and results."
    }
  ],
  "scenarios": [
    {
      "title": "A school nomination is required",
      "response": "Ask the school coordinator for its published internal process and confirm the organiser's final nomination deadline."
    },
    {
      "title": "A previous year's schedule is the only one available",
      "response": "Treat the new edition as unannounced until the organiser publishes a current notice."
    },
    {
      "title": "A third-party page offers paid guaranteed entry",
      "response": "Verify the event with the official organiser and do not treat payment as proof of selection or recognition."
    }
  ],
  "sourceHints": [
    "Vigyan Prasar: https://vigyanprasar.gov.in/ — science communication and outreach information.",
    "National Council of Science Museums: https://ncsm.gov.in/ — public science museum and outreach programmes.",
    "Use the official organiser, State/UT education department or recognised olympiad body's current edition notice."
  ],
  "workflow": {
    "heading": "Science fair and Olympiad participation planner",
    "description": "Prepare a verified participation enquiry for a specific event edition, subject and nomination route.",
    "fields": [
      {
        "name": "event",
        "label": "Science fair or Olympiad",
        "type": "text",
        "required": true
      },
      {
        "name": "subject",
        "label": "Subject or discipline",
        "type": "text",
        "required": true
      },
      {
        "name": "edition",
        "label": "Event edition or academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "school",
        "label": "School or institution",
        "type": "text",
        "required": true
      },
      {
        "name": "nomination",
        "label": "Nomination route",
        "type": "select",
        "required": true,
        "options": [
          "School nomination",
          "Institution nomination",
          "Individual registration",
          "Not stated in notice"
        ]
      },
      {
        "name": "noticeUrl",
        "label": "Official organiser notice URL",
        "type": "url",
        "required": true
      },
      {
        "name": "supportNeed",
        "label": "Travel, fee or accessibility support enquiry",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Find the organiser's current edition notice and verify the nomination route.",
      "Check age band, school verification, team rules, deadlines and required project materials.",
      "Ask the institution or organiser about any published travel or participation support.",
      "Save registration acknowledgements and monitor official shortlist and schedule notices."
    ]
  }
};