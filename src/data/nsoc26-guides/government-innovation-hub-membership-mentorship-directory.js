export default {
  "id": "4849",
  "title": "Student Government Innovation Hub Membership and Mentorship Directory",
  "summary": "A directory-oriented guide for locating government innovation hubs, verifying membership processes and checking published mentor support.",
  "focus": "Helps students discover official hub information; it does not guarantee membership, mentor allocation, funding or access to facilities.",
  "jurisdictionNote": "Hub availability, membership eligibility, mentor schedules, access rules and programme benefits depend on the operating institution and current programme notice.",
  "steps": [
    {
      "title": "Identify the hub and support objective",
      "detail": "Identify the innovation hub, host institution, State/UT and type of support being sought."
    },
    {
      "title": "Verify the current official programme or centre listing",
      "detail": "Locate the hub's official website or host-institution page and confirm that the centre is currently active."
    },
    {
      "title": "Review membership and programme requirements",
      "detail": "Read the published membership process, eligibility, required orientation, access conditions and any stated fees."
    },
    {
      "title": "Check mentor access and published schedules",
      "detail": "Check the official mentorship page for mentor areas, office hours, booking method and whether sessions are open to external students."
    },
    {
      "title": "Prepare a safe, relevant enquiry",
      "detail": "Prepare a short project description and questions; avoid sending confidential invention details in an initial public enquiry."
    },
    {
      "title": "Submit through the official channel and retain terms",
      "detail": "Apply or request a session through the official hub channel and retain the acknowledgement and any membership terms."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm hub name, location and programme",
      "detail": "Identify the innovation hub, host institution, State/UT and type of support being sought."
    },
    {
      "id": "item-2",
      "label": "Find the current official hub page",
      "detail": "Locate the hub's official website or host-institution page and confirm that the centre is currently active."
    },
    {
      "id": "item-3",
      "label": "Check membership eligibility and conditions",
      "detail": "Read the published membership process, eligibility, required orientation, access conditions and any stated fees."
    },
    {
      "id": "item-4",
      "label": "Verify mentor access and booking details",
      "detail": "Check the official mentorship page for mentor areas, office hours, booking method and whether sessions are open to external students."
    },
    {
      "id": "item-5",
      "label": "Prepare non-confidential project information",
      "detail": "Prepare a short project description and questions; avoid sending confidential invention details in an initial public enquiry."
    },
    {
      "id": "item-6",
      "label": "Save acknowledgement and written membership terms",
      "detail": "Apply or request a session through the official hub channel and retain the acknowledgement and any membership terms."
    }
  ],
  "scenarios": [
    {
      "title": "The hub is listed but has no current contact",
      "response": "Verify the centre through its host institution or public programme operator before travelling or sharing documents."
    },
    {
      "title": "Mentorship slots are not shown",
      "response": "Ask the hub whether a current booking schedule exists; do not assume that a mentor is assigned automatically."
    },
    {
      "title": "Membership terms include fees or IP conditions",
      "response": "Request the current written policy and review it before accepting or paying."
    }
  ],
  "sourceHints": [
    "Atal Innovation Mission: https://aim.gov.in/ — public innovation hub and programme information.",
    "Startup India: https://www.startupindia.gov.in/ — public startup ecosystem resources.",
    "Use the host institution's official innovation hub membership, mentor directory and access policy."
  ],
  "workflow": {
    "heading": "Innovation hub membership and mentorship enquiry",
    "description": "Prepare a targeted enquiry to a government-supported innovation hub or institutional mentorship office.",
    "fields": [
      {
        "name": "hub",
        "label": "Innovation hub and host institution",
        "type": "text",
        "required": true
      },
      {
        "name": "state",
        "label": "State / UT and district",
        "type": "text",
        "required": true
      },
      {
        "name": "supportType",
        "label": "Support requested",
        "type": "select",
        "required": true,
        "options": [
          "Membership",
          "Mentorship",
          "Workspace",
          "Prototype support",
          "Funding referral"
        ]
      },
      {
        "name": "applicantStage",
        "label": "Applicant or project stage",
        "type": "select",
        "required": true,
        "options": [
          "Student idea",
          "Prototype",
          "Registered startup",
          "Research project"
        ]
      },
      {
        "name": "officialUrl",
        "label": "Official hub or programme URL",
        "type": "url",
        "required": true
      },
      {
        "name": "questions",
        "label": "Questions for the hub",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the hub through the host institution or government department's official directory.",
      "Check membership eligibility, fees, facilities, mentor selection and programme dates.",
      "Ask how mentor matching, confidentiality and intellectual-property ownership are handled.",
      "Keep the official application acknowledgement and written programme terms."
    ]
  }
};