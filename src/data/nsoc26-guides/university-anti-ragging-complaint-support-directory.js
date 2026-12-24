export default {
  "id": "4858",
  "title": "Student University Anti-Ragging Complaint Process and Support Directory",
  "summary": "A safety-first guide to official anti-ragging reporting channels, institutional committees and student support resources.",
  "focus": "Helps students find urgent and formal support channels; it does not investigate incidents or replace emergency services.",
  "jurisdictionNote": "Reporting channels, institutional contacts, inquiry procedures and support measures must be verified against current UGC regulations and institution notices.",
  "steps": [
    {
      "title": "Prioritise immediate safety",
      "detail": "If someone is in immediate danger, move to a safer place and contact local emergency services or campus security."
    },
    {
      "title": "Identify institutional anti-ragging contacts",
      "detail": "Locate the current anti-ragging helpline, nodal officer, committee and squad details published by the institution."
    },
    {
      "title": "Use the national reporting channel",
      "detail": "Check the official national anti-ragging portal and helpline instructions for the current reporting process."
    },
    {
      "title": "Record incident information safely",
      "detail": "Note dates, locations and available evidence without circulating names, images or allegations publicly."
    },
    {
      "title": "Submit through an official channel",
      "detail": "Use the designated helpline, portal or institutional officer and request an acknowledgement or complaint reference."
    },
    {
      "title": "Follow up and seek support",
      "detail": "Ask about protective measures, counselling and inquiry status through the competent authority; avoid confronting alleged perpetrators alone."
    }
  ],
  "checklist": [
    {
      "id": "university-anti-ragging-complaint-support-directory-1",
      "label": "Prioritise immediate safety",
      "detail": "If someone is in immediate danger, move to a safer place and contact local emergency services or campus security."
    },
    {
      "id": "university-anti-ragging-complaint-support-directory-2",
      "label": "Identify institutional anti-ragging contacts",
      "detail": "Locate the current anti-ragging helpline, nodal officer, committee and squad details published by the institution."
    },
    {
      "id": "university-anti-ragging-complaint-support-directory-3",
      "label": "Use the national reporting channel",
      "detail": "Check the official national anti-ragging portal and helpline instructions for the current reporting process."
    },
    {
      "id": "university-anti-ragging-complaint-support-directory-4",
      "label": "Record incident information safely",
      "detail": "Note dates, locations and available evidence without circulating names, images or allegations publicly."
    },
    {
      "id": "university-anti-ragging-complaint-support-directory-5",
      "label": "Submit through an official channel",
      "detail": "Use the designated helpline, portal or institutional officer and request an acknowledgement or complaint reference."
    },
    {
      "id": "university-anti-ragging-complaint-support-directory-6",
      "label": "Follow up and seek support",
      "detail": "Ask about protective measures, counselling and inquiry status through the competent authority; avoid confronting alleged perpetrators alone."
    }
  ],
  "scenarios": [
    {
      "title": "The incident is happening now",
      "response": "Prioritise immediate safety and emergency assistance rather than waiting to complete a form."
    },
    {
      "title": "The institution does not respond",
      "response": "Use the national anti-ragging channel and retain prior complaint references for escalation."
    },
    {
      "title": "A student fears disclosure",
      "response": "Ask the authority about confidentiality, safety measures and the process for reporting without public exposure."
    }
  ],
  "sourceHints": [
    "National Anti-Ragging Helpline: https://www.antiragging.in/ — official reporting portal.",
    "University Grants Commission: https://www.ugc.gov.in/ — anti-ragging regulations and higher-education guidance.",
    "Use the institution's current anti-ragging policy, nodal officer and emergency support contacts."
  ],
  "workflow": {
    "heading": "University anti-ragging complaint and support planner",
    "description": "Prepare a safe enquiry about the institution's anti-ragging committee, official reporting route and immediate support options.",
    "fields": [
      {
        "name": "institution",
        "label": "University or institution",
        "type": "text",
        "required": true
      },
      {
        "name": "campus",
        "label": "Campus or location",
        "type": "text",
        "required": true
      },
      {
        "name": "safety",
        "label": "Immediate safety situation",
        "type": "select",
        "required": true,
        "options": [
          "Safe now; need reporting guidance",
          "Need urgent institutional support",
          "Immediate danger or threat",
          "Prefer confidential contact"
        ]
      },
      {
        "name": "reportRoute",
        "label": "Official anti-ragging reporting route",
        "type": "select",
        "required": true,
        "options": [
          "Institution anti-ragging committee",
          "National anti-ragging helpline or portal",
          "UGC or regulator channel",
          "Route not yet verified"
        ]
      },
      {
        "name": "officialUrl",
        "label": "Official institution or regulator URL",
        "type": "url",
        "required": true
      },
      {
        "name": "summary",
        "label": "Brief factual summary without sensitive details",
        "type": "textarea",
        "required": false
      }
    ],
    "nextSteps": [
      "If there is immediate danger, contact local emergency services or a trusted responsible person first.",
      "Locate the institution's anti-ragging committee and the current regulator reporting route.",
      "Ask about confidentiality, interim protection, support and the process for submitting a complaint.",
      "Retain the acknowledgement and use the published escalation route if the matter is not addressed."
    ]
  }
};