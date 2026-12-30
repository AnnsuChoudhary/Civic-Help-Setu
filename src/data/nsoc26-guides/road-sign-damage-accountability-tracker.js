export default {
  "id": "road-sign-damage-accountability-tracker",
  "title": "Public Road Sign Damage and Replacement Accountability Tracker",
  "summary": "A structured civic reporting workspace for damaged, missing, obscured or confusing public road signs, with ownership checks and acknowledgement tracking.",
  "focus": "Sign classification, road-owner routing, safe evidence capture, duplicate grouping and privacy-aware location descriptions.",
  "jurisdictionNote": "Road ownership, inspection disclosures, maintenance responsibilities and complaint channels vary by asset and jurisdiction. Confirm the responsible authority using current official sources. Never enter traffic lanes, restricted sites or infrastructure areas to collect evidence.",
  "pageComponent": "RoadSignDamageTracker",
  "steps": [
    {
      "title": "Classify the sign and the observed defect",
      "detail": "Classify the sign and the observed defect. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    },
    {
      "title": "Record a safe location description without exposing private addresses",
      "detail": "Record a safe location description without exposing private addresses. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    },
    {
      "title": "Determine whether the road is national, state or municipal",
      "detail": "Determine whether the road is national, state or municipal. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    },
    {
      "title": "Check the road-owning authority's official reporting channel",
      "detail": "Check the road-owning authority's official reporting channel. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    },
    {
      "title": "Submit factual evidence and retain the complaint reference",
      "detail": "Submit factual evidence and retain the complaint reference. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    },
    {
      "title": "Update the local tracker only when an official response is received",
      "detail": "Update the local tracker only when an official response is received. Use published authority information and safe public observations only. Do not infer ownership, structural safety or official action from incomplete records."
    }
  ],
  "checklist": [
    {
      "id": "task-1",
      "label": "Select the sign type and observed defect"
    },
    {
      "id": "task-2",
      "label": "Record date and approximate public location"
    },
    {
      "id": "task-3",
      "label": "Check road ownership before routing the report"
    },
    {
      "id": "task-4",
      "label": "Avoid entering private residence or personal details"
    },
    {
      "id": "task-5",
      "label": "Attach only safe and relevant evidence through official channels"
    },
    {
      "id": "task-6",
      "label": "Retain the official complaint acknowledgement"
    },
    {
      "id": "task-7",
      "label": "Group duplicate reports for the same asset"
    },
    {
      "id": "task-8",
      "label": "Record any official response and date"
    }
  ],
  "scenarios": [
    {
      "title": "Highway sign is damaged",
      "detail": "Use the road-owning highway authority's official complaint route; do not assume municipal jurisdiction."
    },
    {
      "title": "Municipal street sign is missing",
      "detail": "Confirm the municipal ward or roads department responsible for the street asset."
    },
    {
      "title": "Sign is obscured by vegetation",
      "detail": "Describe the obstruction and location factually; do not enter the carriageway to take a photograph."
    },
    {
      "title": "Road ownership is unclear",
      "detail": "Ask the district or local road authority to confirm the asset owner before submitting duplicate complaints."
    }
  ],
  "sourceHints": [
    "Do not stand in traffic or enter restricted road areas to collect evidence.",
    "Use approximate public location details; avoid private address information.",
    "National, State and municipal road ownership must be confirmed before routing."
  ],
  "workspaceConfig": {
    "topics": [
      "Missing sign",
      "Damaged sign",
      "Obscured sign",
      "Confusing or incorrect sign",
      "Reflectivity or visibility concern"
    ],
    "evidence": [
      "Approximate public location",
      "Date and time observed",
      "Safe photograph from a public place",
      "Official complaint acknowledgement"
    ]
  }
};
