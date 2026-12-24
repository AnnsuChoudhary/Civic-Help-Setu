export default {
  "id": "4828",
  "title": "Student Open Schooling Admission and Subject Change Guide",
  "summary": "Navigate recognised open-school admission, subject selection, subject changes and correction windows using the current board or State/UT notice.",
  "focus": "Admission cycles, subject combinations and change windows vary by open-school board and session. This guide does not guarantee admission, examination eligibility or subject approval.",
  "jurisdictionNote": "NIOS and State Open Schools publish separate admission calendars, subject rules, practical requirements and correction procedures.",
  "steps": [
    {
      "title": "Choose the recognised open-school board",
      "detail": "Confirm whether the learner is applying through NIOS or a State/UT open-school board and verify recognition."
    },
    {
      "title": "Check the current admission cycle",
      "detail": "Read the official prospectus for eligibility, stream and applicable admission block."
    },
    {
      "title": "Review subject combinations and practicals",
      "detail": "Check permitted combinations, language requirements, practical components and credit restrictions."
    },
    {
      "title": "Submit admission details through the official portal",
      "detail": "Use the board portal and verify spelling, date and subject choices before submission."
    },
    {
      "title": "Check subject-change and correction windows",
      "detail": "Read the current session notice for permitted changes, limits, fees and examination impact."
    },
    {
      "title": "Retain confirmation and track learner status",
      "detail": "Save the admission reference and verify the final subject list on the learner record."
    }
  ],
  "checklist": [
    {
      "id": "board",
      "label": "Confirm NIOS or State Open School",
      "detail": "Verify recognition and receiving-institution requirements."
    },
    {
      "id": "cycle",
      "label": "Record admission block and session",
      "detail": "Do not use an old calendar."
    },
    {
      "id": "eligibility",
      "label": "Read the current prospectus",
      "detail": "Check prior qualification and document requirements."
    },
    {
      "id": "subjects",
      "label": "Check subject combinations and practicals",
      "detail": "Confirm the combination supports the intended next step."
    },
    {
      "id": "change",
      "label": "Verify the subject-change window and fee",
      "detail": "A request is not approved until the learner record updates."
    },
    {
      "id": "confirmation",
      "label": "Save admission and subject confirmation",
      "detail": "Check the final subject list before exam registration."
    }
  ],
  "scenarios": [
    {
      "title": "Admission cycle appears closed",
      "response": "Check the latest official notice for the next cycle; do not rely on old social posts."
    },
    {
      "title": "Desired subject is unavailable",
      "response": "Ask whether the subject is offered in that session and whether an alternative is permitted."
    },
    {
      "title": "Subject change is requested late",
      "response": "Ask for the current rule and written decision; do not assume late changes are accepted."
    }
  ],
  "sourceHints": [
    "National Institute of Open Schooling: https://www.nios.ac.in/",
    "NIOS learner portal: https://sdmis.nios.ac.in/",
    "Ministry of Education: https://www.education.gov.in/"
  ],
  "workflow": {
    "heading": "Open-school admission and subject-change planner",
    "description": "Prepare an admission or subject-change enquiry without passwords or identity-document numbers.",
    "fields": [
      {
        "name": "board",
        "label": "Open-school board",
        "type": "select",
        "required": true,
        "options": [
          "NIOS",
          "State / UT Open School",
          "Other recognised open-school board"
        ]
      },
      {
        "name": "session",
        "label": "Admission block / session",
        "type": "text",
        "required": true
      },
      {
        "name": "stream",
        "label": "Stream or level",
        "type": "text",
        "required": false
      },
      {
        "name": "subjects",
        "label": "Current or requested subjects",
        "type": "textarea",
        "required": true
      },
      {
        "name": "request",
        "label": "Request type",
        "type": "select",
        "required": true,
        "options": [
          "New admission",
          "Subject selection clarification",
          "Subject change",
          "Admission correction",
          "Study-centre support"
        ]
      },
      {
        "name": "url",
        "label": "Official prospectus or notice URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Verify the board's recognition and current admission prospectus.",
      "Check subject combinations, practical requirements and receiving-institution rules.",
      "Use the official learner portal for admission or permitted subject changes.",
      "Retain acknowledgement and confirm the updated learner record."
    ]
  }
};
