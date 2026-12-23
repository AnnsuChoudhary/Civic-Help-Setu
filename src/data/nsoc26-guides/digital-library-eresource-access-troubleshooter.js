export default {
  "id": "4827",
  "title": "Student Digital Library and E-Resource Access Troubleshooter",
  "summary": "Find the right public or institution-supported digital library, understand account activation and diagnose common e-resource access problems.",
  "focus": "Access depends on resource licence, institution membership, authentication and current service availability. This guide does not bypass paywalls or institutional access controls.",
  "jurisdictionNote": "Digital library access differs between open resources, institution-subscribed databases, national platforms and campus networks.",
  "steps": [
    {
      "title": "Identify the resource and access route",
      "detail": "Determine whether it is openly available, provided through NDLI or licensed by the learner's institution."
    },
    {
      "title": "Check institutional eligibility",
      "detail": "Confirm current enrolment, library membership, alumni status or other access conditions."
    },
    {
      "title": "Activate the account through the official portal",
      "detail": "Follow published registration and institutional sign-in instructions; never share passwords or OTPs."
    },
    {
      "title": "Diagnose the access error",
      "detail": "Check account activation, expired membership, off-campus authentication, browser compatibility or outage."
    },
    {
      "title": "Contact the correct library or platform support",
      "detail": "Use the institution library for subscription issues and the platform helpdesk for platform-level errors."
    },
    {
      "title": "Use lawful alternatives and report broken links",
      "detail": "Try open-access versions or institutional repositories and provide broken URLs to the library."
    }
  ],
  "checklist": [
    {
      "id": "resource",
      "label": "Record resource name, publisher and URL",
      "detail": "Do not share copyrighted downloads publicly."
    },
    {
      "id": "access",
      "label": "Identify open, institutional or subscription access",
      "detail": "Check licence and eligibility."
    },
    {
      "id": "account",
      "label": "Confirm membership and activation",
      "detail": "Do not send login credentials or OTPs."
    },
    {
      "id": "error",
      "label": "Capture exact error and date",
      "detail": "Hide account information in screenshots."
    },
    {
      "id": "support",
      "label": "Contact library or platform helpdesk",
      "detail": "Include technical details only when requested."
    },
    {
      "id": "alternative",
      "label": "Check open-access or repository alternatives",
      "detail": "Respect licence and copyright conditions."
    }
  ],
  "scenarios": [
    {
      "title": "Works on campus but not remotely",
      "response": "Ask whether remote authentication is supported and follow the library's official setup."
    },
    {
      "title": "Subscribed journal asks for payment",
      "response": "Check institutional subscription and correct sign-in route."
    },
    {
      "title": "Public resource link is broken",
      "response": "Report it and search the official repository for an accessible copy."
    }
  ],
  "sourceHints": [
    "National Digital Library of India: https://ndl.iitkgp.ac.in/",
    "INFLIBNET: https://www.inflibnet.ac.in/",
    "e-PG Pathshala: https://epgp.inflibnet.ac.in/"
  ],
  "workflow": {
    "heading": "Digital library access support planner",
    "description": "Describe an access issue without passwords, OTPs, subscription tokens or private account details.",
    "fields": [
      {
        "name": "institution",
        "label": "Institution / library",
        "type": "text",
        "required": false
      },
      {
        "name": "resource",
        "label": "Resource, journal or platform",
        "type": "text",
        "required": true
      },
      {
        "name": "accessType",
        "label": "Access route",
        "type": "select",
        "required": true,
        "options": [
          "Open public resource",
          "NDLI",
          "Institution library subscription",
          "Remote / off-campus access",
          "Other platform"
        ]
      },
      {
        "name": "problem",
        "label": "Access issue",
        "type": "select",
        "required": true,
        "options": [
          "Account activation",
          "Membership / eligibility",
          "Authentication failure",
          "Broken link",
          "Resource unavailable",
          "Subscription access denied"
        ]
      },
      {
        "name": "error",
        "label": "Non-sensitive error message",
        "type": "textarea",
        "required": false
      },
      {
        "name": "url",
        "label": "Official resource or helpdesk URL",
        "type": "url",
        "required": true
      }
    ],
    "nextSteps": [
      "Confirm whether the resource is open access or covered by an institutional licence.",
      "Verify current membership and official account activation instructions.",
      "Send non-sensitive error details to the appropriate library or platform helpdesk.",
      "Use lawful open-access alternatives while the issue is investigated."
    ]
  }
};
