export default {
  "id": "4824",
  "title": "Student Mid-Day Meal Menu and School Meal Quality Feedback Guide",
  "summary": "Help families find officially published school meal menus and report missing meals, hygiene concerns or quality issues through accountable channels.",
  "focus": "Menu cycles, nutrition standards, implementation and complaint channels vary by state and school. User feedback is not verified inspection data; never publish allegations, medical details or identifying information about a child.",
  "jurisdictionNote": "The national PM POSHAN framework is implemented through state and local authorities. Verify the current state menu, school notice and district reporting route.",
  "steps": [
    {
      "title": "Find the applicable meal programme notice",
      "detail": "Confirm that the school and class are covered by the current PM POSHAN or state school-meal arrangement."
    },
    {
      "title": "Read the published menu and nutrition guidance",
      "detail": "Use the latest state or district menu; distinguish prescribed menu guidance from what a school reports serving."
    },
    {
      "title": "Record a concern factually",
      "detail": "Note the date, meal session and general issue such as non-service, hygiene or menu variation without naming children."
    },
    {
      "title": "Raise the concern with the school",
      "detail": "Contact the head teacher or designated meal monitoring committee and request acknowledgement."
    },
    {
      "title": "Use district or state grievance channels",
      "detail": "Escalate unresolved concerns to the block or district education / meal programme authority listed by the state."
    },
    {
      "title": "Follow up without exposing children",
      "detail": "Keep reference numbers and authority responses; label community submissions as unverified until checked."
    }
  ],
  "checklist": [
    {
      "id": "programme",
      "label": "Confirm the school and programme coverage",
      "detail": "Do not assume every school uses the same menu."
    },
    {
      "id": "menu",
      "label": "Save the current official menu and publication date",
      "detail": "Check for district or seasonal revisions."
    },
    {
      "id": "observation",
      "label": "Record the date and type of concern",
      "detail": "Do not photograph or identify children without lawful consent."
    },
    {
      "id": "school",
      "label": "Contact the head teacher or school meal committee",
      "detail": "Ask for a written acknowledgement."
    },
    {
      "id": "escalation",
      "label": "Find the published block or district complaint route",
      "detail": "Use the official state education portal where available."
    },
    {
      "id": "privacy",
      "label": "Remove names, faces and health details from any public report",
      "detail": "Do not present a report as an inspection finding."
    }
  ],
  "scenarios": [
    {
      "title": "Published menu differs from the meal served",
      "response": "Ask the school whether a current local menu revision or documented substitution applies."
    },
    {
      "title": "Meal was not served on a school day",
      "response": "Record the date and seek clarification from the school and local programme authority."
    },
    {
      "title": "Food safety concern appears urgent",
      "response": "Notify school leadership and competent local food-safety or health authorities promptly; seek medical care for an affected child."
    }
  ],
  "sourceHints": [
    "PM POSHAN: https://pmposhan.education.gov.in/",
    "Ministry of Education: https://www.education.gov.in/",
    "Food Safety and Standards Authority of India: https://www.fssai.gov.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record the date a maintainer actually checked the linked source. Do not prefill an assumed verification date.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Mid-Day Meal Menu and School Meal Quality Feedback Guide planner",
    "description": "Prepare a non-sensitive enquiry or feedback record. This planner does not submit a report or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "district",
        "label": "District / block",
        "type": "text",
        "required": false
      },
      {
        "name": "school",
        "label": "School name (optional)",
        "type": "text",
        "required": false
      },
      {
        "name": "concern",
        "label": "Feedback category",
        "type": "select",
        "required": true,
        "options": [
          "Menu information",
          "Meal not served",
          "Hygiene / food safety",
          "Quality or quantity concern",
          "Complaint follow-up"
        ]
      },
      {
        "name": "observedOn",
        "label": "Date of observation",
        "type": "date",
        "required": true
      },
      {
        "name": "sourceUrl",
        "label": "Official menu or reporting URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Check the latest state or district menu and PM POSHAN notice.",
      "Record only factual, non-identifying details about the concern.",
      "Raise the issue with the school and use the official district route if unresolved.",
      "Treat submissions as reports, not verified findings, until the responsible authority reviews them."
    ]
  }
};
