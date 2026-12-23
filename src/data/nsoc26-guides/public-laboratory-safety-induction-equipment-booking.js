export default {
  "id": "4848",
  "title": "Student Public Laboratory Safety Induction and Equipment Booking Guide",
  "summary": "A practical readiness checklist for public educational laboratories covering induction, supervision, equipment access and published safety requirements.",
  "focus": "Supports safe preparation and official booking enquiries; it does not authorise laboratory access or replace local safety training.",
  "jurisdictionNote": "Induction, permitted activities, supervision, PPE, equipment booking and emergency procedures are determined by the laboratory operator and institution.",
  "steps": [
    {
      "title": "Define the facility or research activity",
      "detail": "Identify the laboratory, host institution, department and activity for which access is requested."
    },
    {
      "title": "Locate the responsible institutional authority",
      "detail": "Locate the laboratory's official safety manual, induction schedule and access rules before attending."
    },
    {
      "title": "Review current safety or ethics requirements",
      "detail": "Check whether the activity requires prior training, supervisor approval, risk assessment, PPE or specific certification."
    },
    {
      "title": "Prepare the required documents and safeguards",
      "detail": "Review the equipment booking process, permitted user groups, availability rules and cancellation instructions."
    },
    {
      "title": "Confirm additional permissions and conditions",
      "detail": "Ask the laboratory supervisor about equipment-specific training, emergency arrangements and reporting of incidents or near misses."
    },
    {
      "title": "Submit and wait for official authorisation",
      "detail": "Complete the required induction and booking through the official institution process; retain confirmation and do not use equipment without authorisation."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Identify the institution, facility and activity",
      "detail": "Identify the laboratory, host institution, department and activity for which access is requested."
    },
    {
      "id": "item-2",
      "label": "Find the current official policy or SOP",
      "detail": "Locate the laboratory's official safety manual, induction schedule and access rules before attending."
    },
    {
      "id": "item-3",
      "label": "Confirm training or review requirements",
      "detail": "Check whether the activity requires prior training, supervisor approval, risk assessment, PPE or specific certification."
    },
    {
      "id": "item-4",
      "label": "Prepare the required safety or ethics documents",
      "detail": "Review the equipment booking process, permitted user groups, availability rules and cancellation instructions."
    },
    {
      "id": "item-5",
      "label": "Check additional permissions and supervisory approval",
      "detail": "Ask the laboratory supervisor about equipment-specific training, emergency arrangements and reporting of incidents or near misses."
    },
    {
      "id": "item-6",
      "label": "Save written confirmation before proceeding",
      "detail": "Complete the required induction and booking through the official institution process; retain confirmation and do not use equipment without authorisation."
    }
  ],
  "scenarios": [
    {
      "title": "A student has not completed induction",
      "response": "Do not enter restricted work areas or operate equipment; contact the laboratory supervisor to arrange the required training."
    },
    {
      "title": "Equipment appears available in an informal calendar",
      "response": "Confirm the booking with the authorised lab manager because an informal listing may not reserve the equipment."
    },
    {
      "title": "A safety incident or near miss occurs",
      "response": "Stop the activity if safe, follow the laboratory emergency procedure and notify the designated supervisor immediately."
    }
  ],
  "sourceHints": [
    "Department of Science and Technology: https://dst.gov.in/ — public science and research programme information.",
    "University Grants Commission: https://www.ugc.gov.in/ — higher-education institutional guidance.",
    "Use the laboratory operator's official safety manual, induction notice, equipment SOP and booking system."
  ],
  "workflow": {
    "heading": "Laboratory induction and equipment access planner",
    "description": "Prepare an authorised access request and safety induction checklist before using shared laboratory facilities.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution and laboratory",
        "type": "text",
        "required": true
      },
      {
        "name": "facility",
        "label": "Facility or equipment requested",
        "type": "text",
        "required": true
      },
      {
        "name": "userRole",
        "label": "User category",
        "type": "select",
        "required": true,
        "options": [
          "Student",
          "Research scholar",
          "Faculty",
          "External collaborator"
        ]
      },
      {
        "name": "induction",
        "label": "Safety induction status",
        "type": "select",
        "required": true,
        "options": [
          "Not completed",
          "Booked",
          "Completed",
          "Renewal required"
        ]
      },
      {
        "name": "supervisor",
        "label": "Authorised supervisor or lab manager",
        "type": "text",
        "required": true
      },
      {
        "name": "request",
        "label": "Access or booking purpose",
        "type": "textarea",
        "required": true
      }
    ],
    "nextSteps": [
      "Contact the laboratory manager and confirm the facility's authorised user process.",
      "Complete the required safety induction and equipment-specific competency checks.",
      "Review local PPE, supervision, booking, emergency and incident-reporting rules.",
      "Use equipment only after the responsible authority confirms access and retain the booking record."
    ]
  }
};