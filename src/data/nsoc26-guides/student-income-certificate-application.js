export default {
  "id": "student-income-certificate-application",
  "title": "Student Income Certificate Application Guide",
  "summary": "Help students and families prepare an income-certificate application for scholarships, fee concessions or other education-related purposes, and identify the issuing authority for their jurisdiction.",
  "focus": "Eligibility definitions, accepted income evidence, validity periods, fees, processing times and issuing authorities vary by State/UT and by the scheme requesting the certificate. This guide does not issue a certificate or decide scholarship eligibility.",
  "jurisdictionNote": "Confirm the authority responsible for the applicant's residence and the purpose for which the certificate is required. Depending on local rules, applications may be handled through a State e-District portal, revenue office, Tehsil, Taluk, SDM or other designated authority.",
  "steps": [
    {
      "title": "Confirm why the certificate is needed",
      "detail": "Read the scholarship, admission, fee-concession or other education scheme notice. Check the required certificate format, income period, validity date, issuing authority and whether the scheme accepts an alternative document."
    },
    {
      "title": "Identify the correct issuing authority",
      "detail": "Select the State/UT and district of the relevant residence and check the official State service directory or revenue department website. Do not assume the student's school or college is the issuing authority."
    },
    {
      "title": "Review the current document requirements",
      "detail": "Check the local authority's current list. Depending on jurisdiction, it may request residence evidence, family-income evidence, a self-declaration, a ration or family record, or other supporting material. Requirements and accepted alternatives differ."
    },
    {
      "title": "Prepare income information carefully",
      "detail": "Use the income period and household definition stated by the receiving scheme and issuing authority. Confirm how salary, self-employment, agriculture, pension and other income sources are treated. Do not estimate figures or upload private documents to this guide."
    },
    {
      "title": "Apply through the official channel",
      "detail": "Use the verified State portal or designated office. Review the declaration before submitting, pay only an officially published fee through an authorized channel and keep the acknowledgement privately."
    },
    {
      "title": "Track the application and check the certificate",
      "detail": "Use the official reference system to follow the request. If the authority asks for clarification, respond through the same official channel. When issued, check the name, income period, purpose, issuing authority, digital signature or seal and validity against the receiving scheme's requirements."
    }
  ],
  "checklist": [
    {
      "id": "purpose",
      "label": "Receiving scholarship or education scheme requirements reviewed",
      "detail": "Check the prescribed format, income period and validity date."
    },
    {
      "id": "jurisdiction",
      "label": "State/UT, district and issuing authority confirmed",
      "detail": "Use the official State service directory or revenue department information."
    },
    {
      "id": "income-period",
      "label": "Correct income period and household definition confirmed",
      "detail": "Do not assume the previous financial year or current year applies in every scheme."
    },
    {
      "id": "evidence",
      "label": "Current local document checklist reviewed",
      "detail": "Check accepted residence and income evidence and permitted alternatives."
    },
    {
      "id": "declaration",
      "label": "Declaration and application details checked before submission",
      "detail": "Provide truthful information only through the official application channel."
    },
    {
      "id": "acknowledgement",
      "label": "Official acknowledgement retained privately",
      "detail": "Keep the reference number and receipt out of public posts."
    },
    {
      "id": "certificate",
      "label": "Issued certificate checked against receiving scheme requirements",
      "detail": "Confirm name, income period, issuing authority, signature/seal and validity."
    }
  ],
  "scenarios": [
    {
      "title": "Application is returned for missing income evidence",
      "response": "Read the exact deficiency notice and compare it with the current local authority checklist. Ask the issuing office which accepted alternative applies to the household's income type."
    },
    {
      "title": "The certificate is rejected because its format or date is not accepted",
      "response": "Check the receiving scholarship or institution notice for its required format, income period and validity window. Ask whether a corrected or newly issued certificate is required."
    },
    {
      "title": "The student and family reside in different jurisdictions",
      "response": "Do not choose an authority based only on the college location. Confirm the residence rule and competent issuing office with the receiving scheme and the State revenue authority."
    },
    {
      "title": "The portal does not list the service or is unavailable",
      "response": "Use the official State service directory to find the designated office or published alternative channel. Avoid unofficial agents and do not pay through unsolicited links."
    }
  ],
  "sourceHints": [
    "National Government Services Portal: https://services.india.gov.in/ — starting point to discover State/UT income-certificate services.",
    "Digital India: https://www.digitalindia.gov.in/ — official programme information and links to public digital services.",
    "Relevant State/UT e-District portal and Revenue Department — primary source for application steps, accepted evidence, fees, service timelines and certificate validity.",
    "Receiving scholarship, university or education department's official notification — primary source for the required certificate format, income period and submission deadline."
  ],
  "workflow": {
    "heading": "Prepare an education-related income certificate application",
    "description": "This is a private preparation checklist in the current browser view; it does not submit an application or determine eligibility. Do not enter Aadhaar numbers, bank details, exact household income, phone numbers, full addresses, OTPs or identity-document contents.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter State / UT"
      },
      {
        "name": "district",
        "label": "District",
        "type": "text",
        "required": true,
        "placeholder": "Enter district"
      },
      {
        "name": "issuingAuthority",
        "label": "Issuing authority / e-District service",
        "type": "text",
        "required": true,
        "placeholder": "Enter the authority verified from an official source"
      },
      {
        "name": "purpose",
        "label": "Certificate purpose",
        "type": "select",
        "required": true,
        "options": [
          "Scholarship application",
          "Admission or fee concession",
          "Hostel or student welfare scheme",
          "Other education-related purpose"
        ]
      },
      {
        "name": "incomePeriod",
        "label": "Income period required by receiving scheme",
        "type": "select",
        "required": true,
        "options": [
          "Current financial year",
          "Previous financial year",
          "Specified assessment period",
          "Not stated — confirm first"
        ]
      },
      {
        "name": "applicationChannel",
        "label": "Official application channel",
        "type": "select",
        "required": true,
        "options": [
          "State e-District portal",
          "Revenue office / Tehsil / Taluk",
          "Designated service centre",
          "Not yet confirmed"
        ]
      },
      {
        "name": "schemeDeadline",
        "label": "Receiving scheme deadline (if published)",
        "type": "date",
        "required": false
      },
      {
        "name": "status",
        "label": "Preparation status",
        "type": "select",
        "required": true,
        "options": [
          "Requirements not checked",
          "Authority confirmed",
          "Documents being prepared",
          "Ready to apply",
          "Application submitted through official channel",
          "Certificate issued",
          "Clarification required"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the receiving scheme's certificate format, income period and validity rules.",
      "Verify the competent issuing authority and current document list for the State/UT.",
      "Submit only through the official portal or designated office and retain the acknowledgement privately.",
      "Check the issued certificate against the receiving institution's requirements before uploading it there."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use primary State/UT revenue department, e-District and receiving scholarship/institution notices. Record the jurisdiction, exact URL, publication/effective date and last-verified date. Do not publish universal fees, timelines, income thresholds or validity periods where they vary by jurisdiction.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect exact household income, Aadhaar or other identity numbers, bank details, full addresses, phone numbers, OTPs or identity-document images. Do not expose preparation entries publicly."
  }
};
