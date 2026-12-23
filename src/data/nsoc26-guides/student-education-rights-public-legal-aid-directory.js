export default {
  "id": "4860",
  "title": "Student Public Legal Aid Clinic and Education Rights Support Directory",
  "summary": "A safe directory and referral checklist for public legal-services authorities, law-clinic programmes and education-rights support.",
  "focus": "Provides referral and preparation information only; it is not legal advice and does not determine eligibility for free legal services.",
  "jurisdictionNote": "Legal-aid eligibility, clinic hours, appointment methods and service scope depend on the legal-services authority, institution and jurisdiction.",
  "steps": [
    {
      "title": "Define the service need and jurisdiction",
      "detail": "Identify the education issue and the location where the relevant institution or authority operates."
    },
    {
      "title": "Locate the responsible public authority",
      "detail": "Locate the District Legal Services Authority, State Legal Services Authority or eligible institutional legal-aid clinic."
    },
    {
      "title": "Verify the current programme or service notice",
      "detail": "Check the official source for eligibility, service scope, appointment process and any published documents to bring."
    },
    {
      "title": "Prepare relevant information and evidence",
      "detail": "Prepare a short factual chronology and keep copies of relevant notices, replies and acknowledgements."
    },
    {
      "title": "Use the official channel and protect personal data",
      "detail": "Share only the minimum information requested by the official legal-aid provider; never disclose passwords, OTPs or bank credentials."
    },
    {
      "title": "Record the response and follow-up route",
      "detail": "If the matter is urgent or a deadline is approaching, contact the official legal-services authority directly and ask about the appropriate referral."
    }
  ],
  "checklist": [
    {
      "id": "item-1",
      "label": "Define the education-rights issue and relevant jurisdiction",
      "detail": "Identify the education issue and the location where the relevant institution or authority operates."
    },
    {
      "id": "item-2",
      "label": "Locate the State or District Legal Services Authority or campus clinic",
      "detail": "Locate the District Legal Services Authority, State Legal Services Authority or eligible institutional legal-aid clinic."
    },
    {
      "id": "item-3",
      "label": "Verify legal-aid eligibility, clinic scope and appointment rules",
      "detail": "Check the official source for eligibility, service scope, appointment process and any published documents to bring."
    },
    {
      "id": "item-4",
      "label": "Prepare a concise case chronology and relevant education records",
      "detail": "Prepare a short factual chronology and keep copies of relevant notices, replies and acknowledgements."
    },
    {
      "id": "item-5",
      "label": "Confirm the clinic appointment or legal-aid application channel",
      "detail": "Share only the minimum information requested by the official legal-aid provider; never disclose passwords, OTPs or bank credentials."
    },
    {
      "id": "item-6",
      "label": "Record the referral acknowledgement and urgent follow-up contact",
      "detail": "If the matter is urgent or a deadline is approaching, contact the official legal-services authority directly and ask about the appropriate referral."
    }
  ],
  "scenarios": [
    {
      "title": "Unsure whether free legal aid is available",
      "response": "Use the authority's published eligibility criteria and ask its official office to confirm; this guide does not make an eligibility decision."
    },
    {
      "title": "The institution has no visible legal clinic",
      "response": "Check the District or State Legal Services Authority directory for the appropriate public referral."
    },
    {
      "title": "A deadline or hearing is imminent",
      "response": "Contact the relevant authority or qualified legal-aid provider promptly; do not rely on this directory as a filing or deadline calculator."
    }
  ],
  "sourceHints": [
    "National Legal Services Authority: https://nalsa.gov.in/ — official legal-services information and authority links.",
    "Department of Higher Education: https://www.education.gov.in/ — public higher-education policy information.",
    "Use the relevant State Legal Services Authority, District Legal Services Authority or institution's official legal-aid clinic notice. Check publication date, applicable year and last-verified date."
  ]
,
  workflow:{heading:"Education legal-aid appointment preparation",description:"Prepare a referral enquiry and identify the competent legal-services authority. This is not legal advice or an eligibility decision.",fields:[{name:"state",label:"State / UT",required:true},{name:"district",label:"District",required:true},{name:"issue",label:"Education issue",type:"select",options:["Admission","Scholarship / fee","Discrimination / access","Disciplinary action","Records / certificates","Other"],required:true},{name:"provider",label:"Provider identified",type:"select",options:["District Legal Services Authority","State Legal Services Authority","University legal-aid clinic","Not identified"],required:true},{name:"source",label:"Official authority / clinic URL",type:"url"},{name:"questions",label:"Questions for appointment (no confidential case details)",type:"textarea"}],nextSteps:["Verify current authority contacts and eligibility information from official sources.","Ask the authority which documents are necessary; do not send originals through unverified channels.","Record appointment or referral acknowledgement and follow-up route."]}
};
