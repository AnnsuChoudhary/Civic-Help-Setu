export default {
  "id": "4783",
  "title": "[NSOC26][level2][feature] Heatwave and Cold-Wave Public Shelter and Cooling Centre Directory",
  "summary": "Find and verify public heatwave or cold-wave shelter information using official weather alerts and local authority facility notices.",
  "focus": "A directory-preparation workflow, not a live shelter locator; availability, opening hours and capacity must be confirmed directly.",
  "jurisdictionNote": "Shelter locations, cooling centres, night shelters, operating hours and eligibility are managed locally and can change during an emergency. Weather alerts are issued by the relevant official meteorological authority.",
  "steps": [
    {
      "title": "Check the current official weather alert",
      "detail": "Use the India Meteorological Department or relevant official State/UT alert for the affected district."
    },
    {
      "title": "Identify the local shelter authority",
      "detail": "Check the municipal body, district administration, disaster management authority or notified shelter operator."
    },
    {
      "title": "Record only published facility information",
      "detail": "Capture official name, public address, accessibility details, opening notice and publication date."
    },
    {
      "title": "Confirm current operation before travel",
      "detail": "Call or check the official operator notice; this catalogue does not show live occupancy or capacity."
    },
    {
      "title": "Consider accessibility and immediate safety needs",
      "detail": "Check safe transport, step-free access and whether the facility supports the person's needs."
    },
    {
      "title": "Report outdated or inaccessible information",
      "detail": "Send a correction to the facility owner or local authority and label it citizen-reported until verified."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Confirm district and current heat/cold alert",
      "detail": "Weather conditions can change rapidly."
    },
    {
      "id": "item-2",
      "label": "Find a shelter listed by an official authority",
      "detail": "Do not rely only on crowdsourced pins or old social posts."
    },
    {
      "id": "item-3",
      "label": "Record the notice date and last confirmation",
      "detail": "Mark unverified or stale listings clearly."
    },
    {
      "id": "item-4",
      "label": "Check opening hours and access requirements directly",
      "detail": "Do not assume a listed shelter is open or has capacity."
    },
    {
      "id": "item-5",
      "label": "Check accessibility and essential services",
      "detail": "Verify water, sanitation, bedding or other services only from current official information."
    },
    {
      "id": "item-6",
      "label": "Keep emergency contact and local disaster route available",
      "detail": "Use emergency services if a person faces immediate danger."
    }
  ],
  "scenarios": [
    {
      "title": "A shelter is listed but appears closed",
      "response": "Treat the listing as unconfirmed and contact the local operator or district control room."
    },
    {
      "title": "A person needs accessible shelter",
      "response": "Ask the authority to confirm step-free access and assistance before travel where possible."
    },
    {
      "title": "A weather alert escalates",
      "response": "Follow the latest official advisory; a directory entry must not override emergency instructions."
    }
  ],
  "sourceHints": [
    "India Meteorological Department: https://mausam.imd.gov.in/",
    "National Disaster Management Authority: https://ndma.gov.in/",
    "Use district administration and municipal notices for shelter locations and operating status."
  ]
};
