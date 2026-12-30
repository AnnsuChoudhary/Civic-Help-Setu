export default {
  id: '8118-emergency-public-building-structural-hazard-complaint-inspection-followup-tracker',
  title: '[NSOC26][level3][feature] Emergency public building structural hazard complaint and inspection follow-up tracker',
  summary: 'Prepare reports about visible hazards in public buildings after storms, earthquakes or other incidents and route concerns to municipal engineering, public works or building authorities. Clearly separate resident observations from professional inspection findings.',
  focus: 'Includes public service continuity enquiry, official notice register, freshness labels, authority routing, safety checklist and session-only preparation exports.',
  jurisdictionNote: 'Confirm the competent building owner, district engineering authority or health department from a current official source. This workspace does not assess structural safety or vaccine stock usability.',
  pageComponent: 'EmergencyCivicResponseWorkspace',
  workspaceConfig: {
  "issueId": 8118,
  "displayTitle": "Emergency public building structural hazard complaint and inspection follow-up tracker",
  "description": "Prepare reports about visible hazards in public buildings after storms, earthquakes or other incidents and route concerns to municipal engineering, public works or building authorities. Clearly separate resident observations from professional inspection findings.",
  "safetyNotice": "Do not enter a building, room or restricted area that may be unsafe or has been closed by authorities. Do not climb, touch damaged elements or attempt repairs. This platform cannot determine structural safety, assess photographs or replace a qualified professional inspection.",
  "reportHeading": "Public building hazard / inspection request",
  "reportFields": [
    {
      "name": "area",
      "label": "Approximate public building location",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "buildingType",
      "label": "Public building type",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "School / education building",
        "Hospital / health facility",
        "Government office",
        "Community hall / public facility",
        "Transport building",
        "Other / not known"
      ]
    },
    {
      "name": "hazardType",
      "label": "Visible concern (observation only)",
      "type": "select",
      "required": true,
      "maxLength": 120,
      "options": [
        "Visible cracking or falling material",
        "Water ingress / storm damage",
        "Door, stair or exit access obstructed",
        "Part of building closed by authority",
        "Public notice requests inspection",
        "Other / uncertain"
      ]
    },
    {
      "name": "observedDate",
      "label": "Date observed",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "description",
      "label": "Non-technical description from a safe public place",
      "type": "textarea",
      "required": true,
      "maxLength": 240
    },
    {
      "name": "publicNoticeRef",
      "label": "Published closure / inspection reference (optional)",
      "type": "text",
      "required": false,
      "maxLength": 100
    }
  ],
  "noticeFields": [
    {
      "name": "title",
      "label": "Official building inspection / closure notice",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "area",
      "label": "Building / district covered",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "authority",
      "label": "Issuing municipal / engineering / district authority",
      "type": "text",
      "required": true,
      "maxLength": 160
    },
    {
      "name": "sourceUrl",
      "label": "Official source URL",
      "type": "url",
      "required": true,
      "maxLength": 500
    },
    {
      "name": "verifiedAt",
      "label": "Last checked date",
      "type": "date",
      "required": true,
      "maxLength": 10
    },
    {
      "name": "status",
      "label": "Published inspection state",
      "type": "select",
      "required": true,
      "maxLength": 40,
      "options": [
        "inspection-requested",
        "inspection-scheduled",
        "restricted",
        "reopened-by-authority",
        "withdrawn",
        "unknown"
      ]
    }
  ],
  "safetySteps": [
    "Do not enter or re-enter a building restricted by an authority or showing an apparent immediate hazard.",
    "Do not attempt a structural assessment from photographs or visual observations.",
    "Do not touch damaged walls, ceilings, wiring or building components.",
    "For immediate danger, contact the appropriate emergency response or building authority directly."
  ],
  "authorityRoutes": [
    {
      "role": "Municipal engineering / building authority",
      "when": "The public building is owned or regulated by an urban local body.",
      "confirm": "The municipal building inspection process and any public restriction / closure order."
    },
    {
      "role": "Public Works Department / asset owner",
      "when": "The building belongs to a State department or public works division.",
      "confirm": "The owning department and the division responsible for professional inspection."
    },
    {
      "role": "District Disaster Management Authority",
      "when": "The hazard follows an earthquake, storm, flood or other emergency.",
      "confirm": "The district incident order, restricted-area guidance and official inspection coordination."
    },
    {
      "role": "Facility-owning department",
      "when": "The building is a school, hospital, transport facility or other departmental asset.",
      "confirm": "The facility owner and the official reporting channel; do not rely on informal assurances."
    }
  ],
  "checklistGroups": [
    {
      "id": "safety",
      "title": "Stay clear of the hazard",
      "items": [
        "Follow official closure and evacuation instructions.",
        "Do not enter a restricted building or approach damaged elements.",
        "Use emergency services directly if there is immediate danger."
      ]
    },
    {
      "id": "observation",
      "title": "Record a safe public observation",
      "items": [
        "Use the general public building name or locality.",
        "Record the date and visible concern without technical conclusions.",
        "Do not upload images that require entering an unsafe area."
      ]
    },
    {
      "id": "ownership",
      "title": "Identify the building authority",
      "items": [
        "Confirm whether the asset is municipal, State or department-owned.",
        "Check the official inspection / closure notice and its date.",
        "Do not treat a community assessment as an engineering finding."
      ]
    },
    {
      "id": "followup",
      "title": "Request professional inspection",
      "items": [
        "Use the competent authority's published inspection request route.",
        "Keep official acknowledgement privately.",
        "Treat any reopening as confirmed only by the responsible authority."
      ]
    }
  ],
  "scenarios": [
    {
      "title": "A photograph appears to show cracking",
      "guidance": "Do not infer structural safety from an image. Keep away from the building and request inspection by the competent engineering authority."
    },
    {
      "title": "A building has been reopened but a later warning appears",
      "guidance": "Compare the issuing authority and timestamps. Treat status as uncertain until the responsible authority confirms the latest order."
    },
    {
      "title": "Two departments claim the building belongs to the other",
      "guidance": "Ask the district administration or asset register owner to identify the competent department. Do not enter the building while ownership is disputed."
    }
  ],
  "officialStartingPoints": [
    {
      "label": "National Disaster Management Authority",
      "url": "https://ndma.gov.in/",
      "note": "National disaster safety guidance; local building restrictions are issued by competent authorities."
    },
    {
      "label": "National Government Services Portal",
      "url": "https://services.india.gov.in/",
      "note": "Discover State and municipal engineering services."
    }
  ],
  "exportName": "public-building-hazard-inspection-request",
  "liveFeedConnected": false,
  "initialNotices": []
},
  checklist: [], steps: [], scenarios: [], sourceHints: [],
};
