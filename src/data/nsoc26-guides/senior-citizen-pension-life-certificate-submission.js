export default {
  "id": "senior-citizen-pension-life-certificate-submission",
  "title": "Senior Citizen Pension Life Certificate Submission Guide",
  "summary": "Help pensioners and caregivers understand life-certificate requirements, identify the pension disbursing authority and prepare for an accepted digital or physical submission route.",
  "focus": "Life-certificate deadlines, accepted verification methods, authentication options, doorstep services and consequences of delay vary by pension scheme and disbursing authority. A Digital Life Certificate is not automatically accepted for every pension.",
  "jurisdictionNote": "First identify whether the pension is central, State/UT, local-body, defence, railway, EPFO or another scheme. Confirm the disbursing bank, post office, treasury or pension authority and check its current instructions before choosing a submission method.",
  "steps": [
    {
      "title": "Identify the pension scheme and disbursing authority",
      "detail": "Check the pension sanction communication or official pension portal to identify the scheme, pension authority and disbursing institution. Do not rely only on the bank branch if the scheme has a separate treasury or department process."
    },
    {
      "title": "Confirm the current life-certificate deadline",
      "detail": "Read the latest scheme or disbursing-authority notice for the applicable submission window and any age-based or special provisions. Do not assume every pension follows the same annual date."
    },
    {
      "title": "Choose an accepted submission method",
      "detail": "Ask the authority whether it accepts a Digital Life Certificate through an authorized Jeevan Pramaan channel, bank or post-office verification, doorstep service, or a physical certificate at a designated office. Confirm availability and accessibility before travelling."
    },
    {
      "title": "Prepare the required authentication",
      "detail": "Check which identification and pension details the official process requires and whether biometric, face authentication, physical verification or an authorized officer's attestation is accepted. Do not share OTPs, PINs or credentials with helpers."
    },
    {
      "title": "Submit through the verified channel",
      "detail": "Complete verification only through an authorized service point or official application. Check the acknowledgement or certificate identifier and retain it privately; do not post it publicly."
    },
    {
      "title": "Confirm receipt and pension status",
      "detail": "Use the official pension portal, bank, treasury or department to confirm that the certificate was received and accepted. If it is pending or rejected, follow the authority's published correction or escalation route."
    }
  ],
  "checklist": [
    {
      "id": "scheme",
      "label": "Pension scheme and competent authority identified",
      "detail": "Confirm central, State/UT or other scheme ownership."
    },
    {
      "id": "disbursing",
      "label": "Disbursing bank, post office, treasury or institution confirmed",
      "detail": "Use the official sanction or pension communication."
    },
    {
      "id": "deadline",
      "label": "Current life-certificate deadline checked",
      "detail": "Check the specific scheme's current notice."
    },
    {
      "id": "method",
      "label": "Accepted digital or physical submission methods confirmed",
      "detail": "Do not assume a digital certificate is accepted by every scheme."
    },
    {
      "id": "accessibility",
      "label": "Accessible or doorstep verification option checked if needed",
      "detail": "Confirm availability with the authority before arranging a visit."
    },
    {
      "id": "acknowledgement",
      "label": "Submission acknowledgement retained privately",
      "detail": "Keep certificate identifiers and pension details confidential."
    },
    {
      "id": "receipt",
      "label": "Authority confirms the certificate was received and accepted",
      "detail": "Check the official pension status or contact channel."
    }
  ],
  "scenarios": [
    {
      "title": "Digital Life Certificate is not accepted by the scheme",
      "response": "Ask the pension disbursing authority which certificate format and submission channel applies. Some schemes require a separate physical or department-specific process."
    },
    {
      "title": "Biometric authentication is unavailable",
      "response": "Check whether the authorized service point supports face authentication, another approved method, doorstep verification or physical submission. Do not use an unofficial agent."
    },
    {
      "title": "The certificate is submitted but pension status remains pending",
      "response": "Use the official acknowledgement to contact the disbursing institution or pension authority and request a receipt/status check."
    },
    {
      "title": "The submission window has passed",
      "response": "Contact the competent authority promptly to ask about late submission, restoration or arrears procedures. Do not assume payment will resume automatically."
    }
  ],
  "sourceHints": [
    "Jeevan Pramaan: https://jeevanpramaan.gov.in/ — official Digital Life Certificate service information and authorized service guidance.",
    "Department of Pension & Pensioners' Welfare: https://pensionersportal.gov.in/ — central pensioner guidance and official notices.",
    "Relevant State/UT pension, treasury or social-welfare department — primary source for State pension life-certificate rules and deadlines.",
    "Pension disbursing bank, post office or department's official portal — confirm accepted verification methods and receipt status."
  ],
  "workflow": {
    "heading": "Prepare a pension life-certificate submission",
    "description": "This guide does not authenticate identity, submit a life certificate or access pension accounts. Do not enter pension IDs, Aadhaar numbers, bank account details, phone numbers, OTPs, PINs or uploaded identity documents.",
    "fields": [
      {
        "name": "state",
        "label": "State / UT",
        "type": "text",
        "required": true,
        "placeholder": "Enter State / UT"
      },
      {
        "name": "schemeType",
        "label": "Pension scheme type",
        "type": "select",
        "required": true,
        "options": [
          "Central Government pension",
          "State / UT social pension",
          "Defence pension",
          "Railway pension",
          "EPFO pension",
          "Local-body or other scheme",
          "Not sure — confirm first"
        ]
      },
      {
        "name": "authority",
        "label": "Pension authority / department",
        "type": "text",
        "required": true,
        "placeholder": "Enter verified authority"
      },
      {
        "name": "disbursingInstitution",
        "label": "Disbursing institution",
        "type": "select",
        "required": true,
        "options": [
          "Bank",
          "Post office",
          "Treasury / government office",
          "Other / confirm with authority"
        ]
      },
      {
        "name": "submissionMethod",
        "label": "Accepted submission method",
        "type": "select",
        "required": true,
        "options": [
          "Digital Life Certificate / Jeevan Pramaan",
          "Authorized bank or post-office verification",
          "Doorstep verification",
          "Physical certificate at designated office",
          "Not yet confirmed"
        ]
      },
      {
        "name": "deadline",
        "label": "Deadline stated by the authority",
        "type": "date",
        "required": false
      },
      {
        "name": "status",
        "label": "Preparation status",
        "type": "select",
        "required": true,
        "options": [
          "Authority not yet confirmed",
          "Deadline checked",
          "Submission method confirmed",
          "Ready to submit",
          "Submitted through official channel",
          "Receipt confirmed",
          "Clarification required"
        ]
      }
    ],
    "nextSteps": [
      "Confirm the exact pension scheme and disbursing authority.",
      "Check the current deadline and accepted digital or physical methods.",
      "Complete authentication only through an authorized service channel.",
      "Retain the acknowledgement privately and confirm acceptance with the authority."
    ]
  },
  "maintainerVerification": {
    "sourcePolicy": "Use Jeevan Pramaan, the Department of Pension & Pensioners' Welfare and the relevant State/UT pension or disbursing authority as primary sources. Record the exact scheme, jurisdiction, URL, notice date and last-verified date. Do not state universal deadlines or imply all schemes accept one submission method.",
    "lastVerified": null,
    "liveStatusConnected": false,
    "privacy": "Do not collect pension IDs, Aadhaar, bank account details, phone numbers, OTPs, PINs or identity-document images. Do not publish certificate identifiers or pension status."
  }
};
