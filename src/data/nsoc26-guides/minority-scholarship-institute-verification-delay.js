export default {
  "id": "4818",
  "title": "Student Minority Scholarship Institute Verification Delay Guide",
  "summary": "Help applicants understand institute verification stages, prepare a safe follow-up and escalate a delayed minority scholarship verification through the official scheme route.",
  "focus": "Institute verification, eligibility, scheme availability and application windows depend on the current government notification. A submitted application is not approval, and this guide does not promise sanction or payment.",
  "jurisdictionNote": "The National Scholarship Portal and the responsible ministry or state implementing authority publish scheme-specific instructions. Institute nodal officers handle institution-side verification; later stages may involve district, state or ministry review.",
  "steps": [
    {
      "title": "Confirm the scheme and application year",
      "detail": "Identify the exact minority scholarship, state, course, institution and current academic year."
    },
    {
      "title": "Check the official application status",
      "detail": "Use the authorised portal and distinguish submitted, institute pending, defected, verified and later authority stages."
    },
    {
      "title": "Review the institute's verification requirements",
      "detail": "Check whether the institution is mapped and whether its nodal officer has current instructions."
    },
    {
      "title": "Ask the institute to inspect the application",
      "detail": "Provide the application reference through an official channel and request the specific pending action or defect."
    },
    {
      "title": "Escalate through the published helpdesk",
      "detail": "If the institute cannot resolve it, use the portal helpdesk or state/ministry route stated in the current notice."
    },
    {
      "title": "Track the next stage separately",
      "detail": "Institute verification is not final sanction; check later authority and payment stages independently."
    }
  ],
  "checklist": [
    {
      "id": "scheme",
      "label": "Record the exact scheme name and year",
      "detail": "Do not rely on an old scholarship notice."
    },
    {
      "id": "institution",
      "label": "Confirm institution name, code and mapping status",
      "detail": "Ask the institution to verify its portal profile."
    },
    {
      "id": "status",
      "label": "Save the current portal status and date checked",
      "detail": "Do not infer approval from a submitted form."
    },
    {
      "id": "defect",
      "label": "Read any official defect or query carefully",
      "detail": "Submit only the correction requested."
    },
    {
      "id": "followup",
      "label": "Contact the institute nodal officer with the application reference",
      "detail": "Do not send passwords or OTPs."
    },
    {
      "id": "escalation",
      "label": "Save helpdesk ticket and written response",
      "detail": "Escalate using the current scheme notice."
    }
  ],
  "scenarios": [
    {
      "title": "Institute name is missing from the portal",
      "response": "Ask the institution to confirm its mapping or registration status with the scheme authority."
    },
    {
      "title": "Application remains pending at institute level",
      "response": "Request the nodal officer to identify the pending verification action and record the response."
    },
    {
      "title": "Application is verified but payment is pending",
      "response": "Check the separate sanction and payment status; institute verification alone does not establish disbursement."
    }
  ],
  "sourceHints": [
    "National Scholarship Portal: https://scholarships.gov.in/",
    "Ministry of Minority Affairs: https://minorityaffairs.gov.in/",
    "Public Financial Management System: https://pfms.nic.in/"
  ],
  "sourcePolicy": {
    "publicationDate": "Display the date printed on the cited official notice when available; otherwise mark it unavailable.",
    "lastVerified": "Record only the date a maintainer actually checked the linked source.",
    "jurisdiction": "Confirm that each source applies to the selected state, district, institution, scheme and academic year.",
    "staleHandling": "Flag expired, undated or inaccessible sources for re-verification; do not silently present them as current."
  },
  "workflow": {
    "heading": "Minority Scholarship Institute Verification Delay Guide planner",
    "description": "Prepare a non-sensitive enquiry. This planner does not submit an application or verify an authority's decision.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true
      },
      {
        "name": "scheme",
        "label": "Minority scholarship scheme",
        "type": "text",
        "required": true
      },
      {
        "name": "institution",
        "label": "Institution name / code",
        "type": "text",
        "required": true
      },
      {
        "name": "academicYear",
        "label": "Academic year",
        "type": "text",
        "required": true
      },
      {
        "name": "status",
        "label": "Portal status",
        "type": "select",
        "required": true,
        "options": [
          "Submitted",
          "Institute verification pending",
          "Defect raised",
          "Institute verified",
          "State / ministry pending",
          "Sanctioned",
          "Payment pending",
          "Unavailable"
        ]
      },
      {
        "name": "portalUrl",
        "label": "Official portal or notice URL",
        "type": "url",
        "required": false
      }
    ],
    "nextSteps": [
      "Confirm the current scheme and application year.",
      "Check institution mapping and the exact portal stage.",
      "Ask the institute nodal officer for the pending verification action or defect.",
      "Use the scheme helpdesk for unresolved cases and track sanction/payment separately."
    ]
  }
};
