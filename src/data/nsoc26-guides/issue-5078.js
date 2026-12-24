const guide = {
  id: 5078,
  title: "Crop Insurance Claim Status and Document Gap Checklist",
  summary: "Identify the crop-insurance scheme, season, notified crop and implementing insurer before checking a claim or reporting a missing document.",
  focus: "Identify the crop-insurance scheme, season, notified crop and implementing insurer before checking a claim or reporting a missing document.",
  jurisdictionNote: "Coverage, notified crops, cut-off dates, insurer allocation and claim processes vary by State, district, season and scheme. Do not infer claim approval or compensation.",
  checklist: [
  {
    "id": "item-1",
    "label": "Confirm the scheme and crop season from the enrolment receipt or official notice.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-2",
    "label": "Verify district, block, village and crop against the official season notification.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-3",
    "label": "Identify whether enrolment was through a bank, CSC, insurer or portal.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-4",
    "label": "Locate the claim or policy reference privately; do not enter it here.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-5",
    "label": "Use the scheme or insurer status route named in the current notification.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-6",
    "label": "Review possible land, crop, bank-validation or loss-intimation gaps as applicable.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-7",
    "label": "Record the complaint date and official acknowledgement.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  },
  {
    "id": "item-8",
    "label": "Check current scheme and State timelines; avoid generic deadlines.",
    "detail": "Use the relevant official provider or authority; retain only the minimum information needed for follow-up."
  }
],
  steps: [
  {
    "title": [
      "Confirm scheme, season and location",
      "Read the enrolment receipt and State season notification."
    ],
    "detail": [
      "Identify implementing agency",
      "Use the official notification to find the insurer or agency for the area."
    ]
  },
  {
    "title": [
      "Check claim status",
      "Follow the official portal, bank or insurer route and record the status wording."
    ],
    "detail": [
      "Resolve a stated gap",
      "Ask the responsible authority which document or verification is missing."
    ]
  },
  {
    "title": [
      "Escalate with evidence",
      "Use the official grievance channel and include only necessary reference details."
    ],
    "detail": [
      "Claim not visible",
      "Confirm enrolment and data transfer with the bank, CSC or insurer named in the receipt."
    ]
  },
  {
    "title": [
      "Land or crop detail mismatch",
      "Ask how to correct the record and which source document is accepted."
    ],
    "detail": [
      "Bank validation issue",
      "Contact the bank through its official channel; never share PIN, OTP or full account details."
    ]
  }
],
  scenarios: [
  {
    "title": [
      "Confirm scheme, season and location",
      "Read the enrolment receipt and State season notification."
    ],
    "response": [
      "Identify implementing agency",
      "Use the official notification to find the insurer or agency for the area."
    ]
  },
  {
    "title": [
      "Check claim status",
      "Follow the official portal, bank or insurer route and record the status wording."
    ],
    "response": [
      "Resolve a stated gap",
      "Ask the responsible authority which document or verification is missing."
    ]
  },
  {
    "title": [
      "Escalate with evidence",
      "Use the official grievance channel and include only necessary reference details."
    ],
    "response": [
      "Claim not visible",
      "Confirm enrolment and data transfer with the bank, CSC or insurer named in the receipt."
    ]
  },
  {
    "title": [
      "Land or crop detail mismatch",
      "Ask how to correct the record and which source document is accepted."
    ],
    "response": [
      "Bank validation issue",
      "Contact the bank through its official channel; never share PIN, OTP or full account details."
    ]
  }
],
  sourceHints: [
  "No status update",
  "Record the last check and submit a grievance to the notified insurer or scheme authority."
]
};

export default guide;
