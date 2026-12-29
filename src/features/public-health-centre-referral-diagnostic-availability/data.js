export const FEATURE = {
  "slug": "public-health-centre-referral-diagnostic-availability",
  "title": "Diagnostic Test Price and Public Facility Availability Comparison Portal",
  "summary": "Compare diagnostic test names and published prices at public facilities, then check current availability and eligibility directly with the facility.",
  "warning": "Published facility listings and prices can be stale. A listing does not confirm availability today, eligibility, appointment access or the exact test panel. Confirm current details with the public facility or authorised health worker. This portal does not recommend tests or interpret results. Do not enter patient identifiers or health information, and do not upload clinical documents.",
  "groups": [
    "Facility and referral jurisdiction",
    "Referral slip and service scope",
    "Diagnostics and collection details",
    "Report retrieval and follow-up",
    "Patient privacy and source review"
  ],
  "tasks": [
    {
      "id": "check-1",
      "group": "Facility and referral jurisdiction",
      "label": "Select a state or district and identify the public facility responsible for the published listing.",
      "required": true
    },
    {
      "id": "check-2",
      "group": "Facility and referral jurisdiction",
      "label": "Check that the issuing authority and facility name match the official page.",
      "required": true
    },
    {
      "id": "check-3",
      "group": "Facility and referral jurisdiction",
      "label": "Record the official source title, jurisdiction and URL for the listed facility.",
      "required": true
    },
    {
      "id": "check-4",
      "group": "Facility and referral jurisdiction",
      "label": "Check the publication or last-updated date shown on the facility source.",
      "required": true
    },
    {
      "id": "check-5",
      "group": "Referral slip and service scope",
      "label": "Confirm with the facility whether a referral is required for the listed service.",
      "required": true
    },
    {
      "id": "check-6",
      "group": "Referral slip and service scope",
      "label": "Ask the receiving facility which department handles the clinician-recommended test.",
      "required": true
    },
    {
      "id": "check-7",
      "group": "Referral slip and service scope",
      "label": "Check any referral or eligibility conditions directly with the facility.",
      "required": true
    },
    {
      "id": "check-8",
      "group": "Referral slip and service scope",
      "label": "Do not infer patient eligibility from a listing or price.",
      "required": true
    },
    {
      "id": "check-9",
      "group": "Diagnostics and collection details",
      "label": "Compare the facility-listed test wording with the test named by the clinician.",
      "required": true
    },
    {
      "id": "check-10",
      "group": "Diagnostics and collection details",
      "label": "Check whether the listed test panel includes the components you were told to ask about.",
      "required": true
    },
    {
      "id": "check-11",
      "group": "Diagnostics and collection details",
      "label": "Record the published price and the date shown beside it.",
      "required": true
    },
    {
      "id": "check-12",
      "group": "Diagnostics and collection details",
      "label": "Confirm the current price and any additional charges with the facility.",
      "required": true
    },
    {
      "id": "check-13",
      "group": "Report retrieval and follow-up",
      "label": "Ask whether the test is currently being collected at the facility.",
      "required": true
    },
    {
      "id": "check-14",
      "group": "Report retrieval and follow-up",
      "label": "Confirm collection hours, appointment needs and sample instructions directly.",
      "required": true
    },
    {
      "id": "check-15",
      "group": "Report retrieval and follow-up",
      "label": "Ask the facility how and when reports can be retrieved.",
      "required": true
    },
    {
      "id": "check-16",
      "group": "Report retrieval and follow-up",
      "label": "Keep any official receipt or reference privately for follow-up.",
      "required": true
    },
    {
      "id": "check-17",
      "group": "Patient privacy and source review",
      "label": "Treat a published listing as historical information when its review date is stale.",
      "required": true
    },
    {
      "id": "check-18",
      "group": "Patient privacy and source review",
      "label": "Report a stale or changed source using its public record ID only.",
      "required": true
    },
    {
      "id": "check-19",
      "group": "Patient privacy and source review",
      "label": "Keep patient identifiers and clinical records out of notes and exports.",
      "required": false
    },
    {
      "id": "check-20",
      "group": "Patient privacy and source review",
      "label": "Recheck the official source before travel or payment.",
      "required": false
    }
  ],
  "sourceTypes": [
    "State health department portal",
    "District health office notice",
    "PHC/CHC service notice",
    "Authorised laboratory publication",
    "Written facility clarification"
  ]
};
export const EMPTY_SOURCE = {authority:'',jurisdiction:'',title:'',url:'',publishedAt:'',verifiedAt:'',section:'',status:'unverified'};
