/**
 * @file legalGuardianshipData.js
 * @description Structured, jurisdiction-aware statutory rules, supporting document checklist,
 * role-boundary & grievance pathways, and LLC jurisdiction records for the National Trust
 * Legal Guardianship: Local Level Committee (LLC) Application Planner (#3708).
 *
 * Every factual rule and directory record stores:
 *  - issuingAuthority
 *  - officialSourceUrl
 *  - publicationDate / effectiveDate (or null with explicit publicationBasis)
 *  - jurisdiction (aligned with src/data/jurisdictions.js & src/services/jurisdictionService.js)
 *  - status ('active' | 'expired' | 'paused' | 'unavailable' | 'awaiting_verification')
 *  - lastVerifiedAt ('YYYY-MM-DD')
 *
 * Never invent local LLC office phone numbers, emails, fees, meeting dates, or guaranteed approvals.
 */

import { INDIAN_STATES_AND_UTS } from './jurisdictions.js';

export { INDIAN_STATES_AND_UTS };

export const STALE_SOURCE_MAX_AGE_DAYS = 90;

export const LEGAL_GUARDIANSHIP_STATUSES = Object.freeze([
  'active',
  'expired',
  'paused',
  'unavailable',
  'awaiting_verification',
]);

export const NON_LEGAL_ADVICE_DISCLAIMER =
  'Procedural Guidance Only — Not Legal Advice: Civic Help Setu explains official National Trust Act, 1999 procedures and Local Level Committee (LLC) documentation in plain language. It does not determine legal capacity, submit Form A, or guarantee an LLC appointment order (Form B). For contested guardianship, property disputes, or RPwD Act court applications, consult your District Legal Services Authority (DLSA) or a qualified advocate.';

export const RULE_CATEGORIES = Object.freeze([
  { id: 'eligibility', label: 'Eligibility & Statutory Scope' },
  { id: 'llc_jurisdiction', label: 'Local Level Committee Jurisdiction' },
  { id: 'application_prep', label: 'Application Preparation (Form A & B)' },
  { id: 'documents', label: 'Supporting Documents' },
  { id: 'role_boundaries', label: 'Role Boundaries & RPwD Act Interface' },
  { id: 'review_renewal', label: 'Returns (Forms C/D), Review & Renewal' },
  { id: 'grievance_routes', label: 'Removal & Grievance Routes' },
]);

export const CONDITION_OPTIONS = Object.freeze([
  {
    id: 'autism',
    coveredByNationalTrust: true,
    label: 'Autism',
    detail: 'Covered under Section 2(a) & Section 14 of the National Trust Act, 1999.',
  },
  {
    id: 'cerebral_palsy',
    coveredByNationalTrust: true,
    label: 'Cerebral Palsy',
    detail: 'Covered under Section 2(c) & Section 14 of the National Trust Act, 1999.',
  },
  {
    id: 'intellectual_disability',
    coveredByNationalTrust: true,
    label: 'Intellectual Disability (listed as Mental Retardation in the 1999 Act)',
    detail: 'Covered under Section 2(g) & Section 14 of the National Trust Act, 1999.',
  },
  {
    id: 'multiple_disabilities',
    coveredByNationalTrust: true,
    label: 'Multiple Disabilities (two or more conditions under the 1999 Act)',
    detail: 'Covered under Section 2(h) & Section 14 of the National Trust Act, 1999.',
  },
  {
    id: 'other_rpwd',
    coveredByNationalTrust: false,
    label: 'Other Disability (e.g., locomotor, visual, hearing, psychosocial without the 4 NT conditions)',
    detail: 'Outside National Trust Act Section 14; check RPwD Act, 2016 Section 14 limited guardianship via District Court / State-designated authority.',
  },
  {
    id: 'unsure',
    coveredByNationalTrust: null,
    label: 'Unsure — need to verify Disability Certificate / UDID classification',
    detail: 'Check the diagnosis category listed on the official Disability Certificate or UDID card first.',
  },
]);

export const AGE_STAGE_OPTIONS = Object.freeze([
  { id: 'adult_18_plus', label: '18 years or older (Adult)' },
  { id: 'approaching_18', label: 'Turning 18 soon (Advance document prep only)' },
  { id: 'minor_under_18', label: 'Under 18 years (Minor)' },
  { id: 'unsure', label: 'Unsure' },
]);

export const APPLICANT_ROLE_OPTIONS = Object.freeze([
  { id: 'parent_joint_or_single', label: 'Parent(s) (both jointly, or single parent where eligible)' },
  { id: 'sibling_or_relative', label: 'Sibling or Other Relative (where parents are deceased/unavailable)' },
  { id: 'registered_organisation', label: 'National Trust Registered Organisation (RO)' },
  { id: 'existing_review_or_removal', label: 'Reviewing existing Form B, changing guardian, or filing a Section 17 concern' },
  { id: 'unsure', label: 'Other / Unsure who may apply' },
]);

export const GUARDIANSHIP_SCOPE_OPTIONS = Object.freeze([
  { id: 'person_only', label: 'Care and protection of person only' },
  { id: 'person_and_property', label: 'Care of person and management of movable/immovable property' },
  { id: 'property_only', label: 'Management of property / financial affairs (where ordered by LLC)' },
  { id: 'unsure', label: 'Unsure — need LLC assessment of support purposes' },
]);

export const RESIDENCE_CONFIRMATION_OPTIONS = Object.freeze([
  { id: 'same_district', label: 'Ward and proposed guardian reside in the selected State/UT (same LLC district)' },
  { id: 'different_or_moved', label: 'Recently relocated or ward and proposed guardian live in different districts' },
  { id: 'unsure', label: 'Unsure which district Local Level Committee covers the ward' },
]);

export const LEGAL_GUARDIANSHIP_RULES = Object.freeze([
  {
    id: 'nt-lg-eligibility-four-conditions',
    category: 'eligibility',
    title: 'Covered Disabilities & Age 18+ Statutory Purpose (Section 14)',
    status: 'active',
    issuingAuthority: 'Parliament of India / The National Trust (MSJE, DEPwD)',
    officialSourceUrl: 'https://www.indiacode.nic.in/handle/123456789/1951',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: '1999-12-30',
    effectiveDate: '1999-12-30',
    publicationBasis: 'The National Trust Act, 1999 (Act No. 44 of 1999), Chapter VI, Section 14.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'National Trust legal guardianship applies strictly to four conditions—Autism, Cerebral Palsy, Intellectual Disability (termed Mental Retardation in the 1999 Act), and Multiple Disabilities—primarily once the person turns 18 and natural minority guardianship ends.',
    details: [
      'A person with disability under 18 is generally under natural guardianship of parents under applicable family/minority law; National Trust legal guardianship fills the legal gap from age 18 onward.',
      'Legal guardianship is not automatically mandatory for every person with a National Trust disability; the LLC evaluates whether a guardian is actually needed and for which specific purposes (Section 14(3)).',
      'A Disability Certificate or UDID card does not by itself confer guardianship; a formal Form B order from the competent LLC is required.',
    ],
    translations: {
      hi: {
        title: 'पात्र दिव्यांगताएँ एवं 18+ आयु का वैधानिक उद्देश्य (धारा 14)',
        plainLanguageSummary:
          'नेशनल ट्रस्ट कानूनी अभिभावकता केवल चार स्थितियों—ऑटिज़्म, सेरेब्रल पाल्सी, बौद्धिक दिव्यांगता और बहु-दिव्यांगता—पर लागू होती है, मुख्यतः व्यक्ति के 18 वर्ष के होने के बाद।',
      },
    },
  },
  {
    id: 'nt-lg-llc-composition-jurisdiction',
    category: 'llc_jurisdiction',
    title: 'Local Level Committee (LLC) Composition & Territorial Jurisdiction (Section 13)',
    status: 'active',
    issuingAuthority: 'Parliament of India / The National Trust (MSJE, DEPwD)',
    officialSourceUrl: 'https://nationaltrust.nic.in/about-local-level-committee/',
    secondarySourceUrl: 'https://www.indiacode.nic.in/handle/123456789/1951',
    publicationDate: '1999-12-30',
    effectiveDate: '1999-12-30',
    publicationBasis: 'Section 13 of The National Trust Act, 1999 and LLC operational guidance on nationaltrust.nic.in.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'Applications go to the Local Level Committee constituted by the National Trust Board for the district or local area where the person with disability ordinarily resides.',
    details: [
      'Section 13(2) composition: (a) an officer not below the rank of District Magistrate or District Collector as Chairperson, (b) a representative of a Registered Organisation, and (c) a person with disability.',
      'The LLC territorial area is specified by the National Trust Board and may cover a district or grouped districts.',
      'If the person with disability has moved districts, confirm active LLC jurisdiction with the National Trust portal or both District Collector offices before submitting Form A.',
      'LLCs are expected to meet periodically (at least once every three months per Trust guidelines) to consider pending applications.',
    ],
    translations: {
      hi: {
        title: 'स्थानीय स्तर समिति (LLC) की संरचना एवं क्षेत्रीय अधिकार क्षेत्र (धारा 13)',
        plainLanguageSummary:
          'आवेदन उस जिले या स्थानीय क्षेत्र की स्थानीय स्तर समिति (LLC) को दिया जाता है जहाँ दिव्यांग व्यक्ति सामान्यतः निवास करता है।',
      },
    },
  },
  {
    id: 'nt-lg-who-may-apply-reg-11-12',
    category: 'application_prep',
    title: 'Who May Apply & Who May Be Proposed as Guardian (Section 14 & Regulations 11–12)',
    status: 'active',
    issuingAuthority: 'The National Trust (Board of the Trust Regulations, 2001)',
    officialSourceUrl: 'https://nationaltrust.nic.in/guardianship/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis: 'Board of the Trust Regulations, 2001 (Regulations 11 & 12) and National Trust Legal Guardianship guidelines (overview page omits single consolidated date).',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'Parents (jointly, or singly in cases like death, divorce, separation, or desertion), eligible siblings/relatives when parents are absent, or a Registered Organisation (with required consent or in destitute cases) may submit Form A.',
    details: [
      'Regulation 11: Parents may apply jointly or singly where the other parent is deceased, divorced, legally separated, deserted, or convicted. Siblings or relatives may apply when both parents are deceased, deserted, or convicted.',
      'Section 14(2) Proviso: A Registered Organisation cannot file an application without the consent of the existing guardian, except as permitted for destitute/abandoned persons under the Regulations.',
      'Regulation 12: The proposed guardian must be an adult (18+) citizen of India, of sound mind, not insolvent or convicted of an offence involving moral turpitude, and able to reside in proximity/care for the ward.',
      'Female Ward Safeguard (Trust FAQ / Guidelines): A single male individual cannot be appointed sole guardian of a female ward; if a married male relative/applicant applies, the spouse must be appointed as co-guardian—confirm exact LLC requirements before filing.',
    ],
    translations: {
      hi: {
        title: 'आवेदन कौन कर सकता है और अभिभावक कौन बन सकता है (धारा 14 व विनियम 11–12)',
        plainLanguageSummary:
          'माता-पिता (संयुक्त या पात्र एकल), माता-पिता के न होने पर भाई-बहन या रिश्तेदार, या पंजीकृत संस्था निर्धारित सहमति शर्तों के साथ फॉर्म A जमा कर सकते हैं।',
      },
    },
  },
  {
    id: 'nt-lg-form-a-and-form-b-process',
    category: 'application_prep',
    title: 'Step-by-Step Application Flow: Form A Filing to Form B Certificate (Rule 16)',
    status: 'active',
    issuingAuthority: 'The National Trust (National Trust Rules, 2000 & Regulations 13–14)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/guardianship/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis: 'National Trust Rules, 2000 (Rule 16(1) Form A & Rule 16(2) Form B) and portal instructions.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'Applications are prepared in Form A (Part A for particulars/consent and Part B for asset details), submitted via the National Trust portal or district LLC, assessed by the LLC, and confirmed via Form B.',
    details: [
      'Step 1 — Prepare Form A: Complete Part A (ward details, proposed guardian details, consent & declarations) and Part B (movable and immovable property details, certified by local revenue authorities where applicable).',
      'Step 2 — Submit via official channel: Apply online on thenationaltrust.gov.in or check whether the district LLC accepts physical/hybrid submission alongside online upload.',
      'Step 3 — LLC Assessment & Verification (Reg 13): The LLC scrutinises documents, checks proximity and consent, and may conduct home visits, counselling, or invite the ward/applicant for assessment.',
      'Step 4 — Form B Appointment Order (Rule 16(2)): Upon approval, the LLC issues Form B specifying the exact duties (care of person, maintenance, and/or property management). Retain a copy and record the acknowledgement number privately.',
    ],
    translations: {
      hi: {
        title: 'चरण-दर-चरण आवेदन प्रक्रिया: फॉर्म A से फॉर्म B प्रमाणपत्र तक (नियम 16)',
        plainLanguageSummary:
          'फॉर्म A (भाग A और संपत्ति हेतु भाग B) आधिकारिक पोर्टल या जिला LLC में जमा किया जाता है, जिसके बाद LLC जांच करके फॉर्म B आदेश जारी करती है।',
      },
    },
  },
  {
    id: 'nt-lg-supporting-documents',
    category: 'documents',
    title: 'Supporting Documents & Attestation Guidance',
    status: 'active',
    issuingAuthority: 'The National Trust (MSJE, DEPwD)',
    officialSourceUrl: 'https://nationaltrust.nic.in/guardianship/',
    secondarySourceUrl: 'https://swavlambancard.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis: 'Published in National Trust Legal Guardianship application checklist guidelines.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'Core enclosures include Disability Certificate/UDID, proof of date of birth, residence proofs of ward and proposed guardian, written guardian consent, and witness/revenue certification for property records.',
    details: [
      'Disability Certificate issued by a notified medical board / government hospital or valid UDID card showing one of the four covered National Trust conditions.',
      'Proof of Date of Birth / age (Birth Certificate, school record, or accepted government age record) to verify majority (18+) and guardian age.',
      'Proof of current residence for both the person with disability and the proposed guardian (confirm acceptable IDs on Form A instructions).',
      'Written consent of the proposed guardian, declarations of Indian citizenship and sound mind, and parent/existing-guardian consent where required.',
      'If property management is included (Form A Part B): movable/immovable property details and local revenue authority certification (confirm exact local revenue officer requirement with the LLC).',
      'Privacy safeguard: Never upload or store raw Aadhaar numbers, bank passwords, or medical files in Civic Help Setu; attach records only on the official government portal or at the LLC counter.',
    ],
    translations: {
      hi: {
        title: 'सहायक दस्तावेज़ एवं सत्यापन दिशानिर्देश',
        plainLanguageSummary:
          'मुख्य दस्तावेज़ों में दिव्यांगता प्रमाणपत्र/UDID, जन्म तिथि प्रमाण, निवास प्रमाण, प्रस्तावित अभिभावक की लिखित सहमति और संपत्ति होने पर राजस्व सत्यापन शामिल हैं।',
      },
    },
  },
  {
    id: 'nt-lg-role-boundaries-rpwd-interface',
    category: 'role_boundaries',
    title: 'Guardian Role Boundaries (Section 15) & RPwD Act Section 14 Distinction',
    status: 'active',
    issuingAuthority: 'Parliament of India (National Trust Act, 1999 & RPwD Act, 2016)',
    officialSourceUrl: 'https://www.indiacode.nic.in/handle/123456789/1951',
    secondarySourceUrl: 'https://depwd.gov.in/',
    publicationDate: '1999-12-30',
    effectiveDate: '1999-12-30',
    publicationBasis: 'Section 15 of National Trust Act, 1999 read alongside Section 14 of the Rights of Persons with Disabilities Act, 2016 (enacted 2016-12-27).',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'A legal guardian only holds the specific care, maintenance, or property duties granted in Form B—not unlimited control. Disabilities outside the four National Trust categories use RPwD Act Section 14 limited guardianship via a District Court or State-designated authority.',
    details: [
      'Under Section 15 of the National Trust Act, 1999, the guardian acts for the care, maintenance, and/or property management specified by the LLC—always in the best interest and respecting the dignity and preferences of the person with disability.',
      'Guardianship does NOT allow personal enrichment, unapproved sale/alienation of ward property, or bypassing financial reporting.',
      'RPwD Act, 2016 Section 14 establishes "limited guardianship" (joint decision-making with support, or "total support" where required) before a District Court or State-notified Designated Authority for all benchmark/specified disabilities.',
      'Do not treat this guide as legal advice: where banks, registrars, or family disputes question whether National Trust Form B or an RPwD Section 14 order is needed, consult DLSA or an advocate.',
    ],
    translations: {
      hi: {
        title: 'अभिभावक की भूमिका सीमाएं (धारा 15) और RPwD अधिनियम धारा 14 से अंतर',
        plainLanguageSummary:
          'अभिभावक के अधिकार फॉर्म B आदेश में तय देखभाल और संपत्ति दायित्वों तक सीमित रहते हैं। चार NT स्थितियों से बाहर की दिव्यांगता के लिए RPwD अधिनियम धारा 14 लागू होती है।',
      },
    },
  },
  {
    id: 'nt-lg-returns-review-renewal',
    category: 'review_renewal',
    title: 'Post-Appointment Duties (Forms C & D), Review & Renewal Rules (Section 16 & Rule 27)',
    status: 'active',
    issuingAuthority: 'Parliament of India / The National Trust',
    officialSourceUrl: 'https://nationaltrust.nic.in/faqs-on-legal-guardianship/',
    secondarySourceUrl: 'https://www.indiacode.nic.in/handle/123456789/1951',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis: 'Section 16 of National Trust Act, 1999, Rule 27 of National Trust Rules, 2000, and National Trust Legal Guardianship FAQs.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'Appointed guardians must submit an initial property inventory (Form C) within 6 months and annual property accounts (Form D) within 3 months after each financial year ends. The Act sets no fixed universal expiry on Form B, though the LLC can review or modify orders.',
    details: [
      'Form C (Rule 27(1)): Furnish an inventory of all movable and immovable property, assets, claims, and liabilities of the ward within 6 months of appointment.',
      'Form D (Rule 27(2)): Furnish annual accounts of receipts and disbursements of the ward’s property within 3 months of the close of every financial year.',
      'Renewal / Reconsideration: No single nationwide renewal interval is fixed by statute for Form B; however, the LLC term itself (committee tenure) is separate from a guardianship order, and an individual order may specify review terms.',
      'Change of Circumstances: If the guardian dies, resigns, becomes unable to act, or the ward relocates to another district, apply promptly to the issuing/competent LLC for modification, replacement, or transfer confirmation.',
    ],
    translations: {
      hi: {
        title: 'नियुक्ति के बाद के दायित्व (फॉर्म C/D), समीक्षा एवं नवीनीकरण नियम (धारा 16)',
        plainLanguageSummary:
          'नियुक्त अभिभावक को 6 माह में संपत्ति विवरण (फॉर्म C) और प्रत्येक वित्त वर्ष के 3 माह के भीतर वार्षिक लेखा (फॉर्म D) जमा करना होता है।',
      },
    },
  },
  {
    id: 'nt-lg-grievance-and-removal',
    category: 'grievance_routes',
    title: 'Removal of Guardian (Section 17) & Administrative Grievance Escalation',
    status: 'active',
    issuingAuthority: 'Parliament of India / The National Trust / CCPD / CPGRAMS',
    officialSourceUrl: 'https://www.indiacode.nic.in/handle/123456789/1951',
    secondarySourceUrl: 'https://pgportal.gov.in/',
    publicationDate: '1999-12-30',
    effectiveDate: '1999-12-30',
    publicationBasis: 'Section 17 of The National Trust Act, 1999 and central disability grievance channels.',
    jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
    lastVerifiedAt: '2026-12-23',
    plainLanguageSummary:
      'If a guardian abuses/neglects the ward or misuses property, a parent, relative, or Registered Organisation can apply to the LLC under Section 17 for removal. Application delays or LLC inaction can be escalated to the District Collector, National Trust Head Office, Disability Commissioner, or CPGRAMS.',
    details: [
      'Section 17 Removal Petition: File before the Local Level Committee when a guardian abuses or neglects the ward, misappropriates/neglects property, or breaches statutory duties. The LLC conducts an inquiry and arranges replacement.',
      'LLC / District Escalation: Address pending Form A delays or procedural issues to the LLC Chairperson (District Magistrate / District Collector).',
      'National Trust Escalation: Contact The National Trust Head Office via official channels on thenationaltrust.gov.in for portal errors, inactive LLCs, or Registered Organisation concerns.',
      'Disability Commissioner & Legal Aid: Escalate disability rights violations to the State Commissioner / Chief Commissioner for Persons with Disabilities (/disability-grievance-navigator) or CPGRAMS (pgportal.gov.in); request free legal assistance via District Legal Services Authority (/legal-aid-guide).',
    ],
    translations: {
      hi: {
        title: 'अभिभावक को हटाना (धारा 17) एवं शिकायत निवारण मार्ग',
        plainLanguageSummary:
          'यदि अभिभावक दुर्व्यवहार, उपेक्षा या संपत्ति का दुरुपयोग करे, तो माता-पिता, रिश्तेदार या पंजीकृत संस्था धारा 17 के तहत LLC में हटाने का आवेदन कर सकते हैं।',
      },
    },
  },
]);

export const SUPPORTING_DOCUMENT_CHECKLIST = Object.freeze([
  {
    id: 'doc-disability-cert',
    step: 1,
    required: true,
    title: 'Disability Certificate / UDID Card',
    detail:
      'Issued by a competent Government Medical Board / Hospital showing Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities.',
  },
  {
    id: 'doc-age-proof',
    step: 2,
    required: true,
    title: 'Proof of Date of Birth (Ward & Proposed Guardian)',
    detail:
      'Birth Certificate, school certificate, or official ID establishing ward age (18+ for adult guardianship) and guardian majority.',
  },
  {
    id: 'doc-residence-proof',
    step: 3,
    required: true,
    title: 'Current Residence Proof (for LLC Territorial Jurisdiction)',
    detail:
      'Official residence proof showing the ward resides within the district Local Level Committee area (do not upload raw ID numbers here).',
  },
  {
    id: 'doc-form-a-part-a',
    step: 4,
    required: true,
    title: 'Completed Form A (Part A) & Proposed Guardian Consent',
    detail:
      'Applicant particulars, relationship, nature of guardianship requested, Indian citizenship & sound-mind declarations, and signed consent of proposed guardian.',
  },
  {
    id: 'doc-co-guardian-or-absence',
    step: 5,
    required: false,
    title: 'Conditional Family / Co-Guardian Proofs',
    detail:
      'If applicable: death/separation/single-parent proof; spouse co-guardian consent where required for a female ward; or parent/guardian consent when an RO applies under Section 14(2).',
  },
  {
    id: 'doc-form-a-part-b-assets',
    step: 6,
    required: false,
    title: 'Form A (Part B) Property Inventory & Revenue Certification',
    detail:
      'Required when property management is requested—detailing movable/immovable assets and certified by the local revenue authority as instructed by the LLC.',
  },
  {
    id: 'doc-post-appointment-returns',
    step: 7,
    required: false,
    title: 'Post-Appointment Compliance Plan (Forms C & D)',
    detail:
      'After receiving Form B: track the 6-month Form C asset return deadline and the annual Form D accounts deadline (within 3 months of financial year end).',
  },
]);

export const ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES = Object.freeze([
  {
    id: 'route-llc-district',
    level: 'District Statutory Body',
    title: 'Local Level Committee (LLC) — District Magistrate / Collector Chairperson',
    scope: 'Form A intake, home/counseling inquiry, Form B issuance, Section 16 Forms C & D returns, and Section 17 guardian removal/replacement petitions.',
    status: 'active',
    issuingAuthority: 'The National Trust Act, 1999 (Sections 13–17)',
    officialSourceUrl: 'https://nationaltrust.nic.in/about-local-level-committee/',
    lastVerifiedAt: '2026-12-23',
    internalRoute: null,
  },
  {
    id: 'route-national-trust-hq',
    level: 'Central Statutory Body',
    title: 'The National Trust Head Office & Online Guardianship Portal',
    scope: 'Official Form A portal submission, Registered Organisation verification, LLC reconstitution escalations, and statutory FAQs.',
    status: 'active',
    issuingAuthority: 'The National Trust (MSJE, DEPwD, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    lastVerifiedAt: '2026-12-23',
    internalRoute: null,
  },
  {
    id: 'route-disability-commissioner',
    level: 'RPwD Statutory Redressal',
    title: 'State Commissioner / Chief Commissioner for Persons with Disabilities & CPGRAMS',
    scope: 'Escalation of administrative inaction, accessibility barriers in LLC hearings, or RPwD Act rights violations.',
    status: 'active',
    issuingAuthority: 'DEPwD / CCPD / DARPG CPGRAMS',
    officialSourceUrl: 'https://pgportal.gov.in/',
    lastVerifiedAt: '2026-12-23',
    internalRoute: '/disability-grievance-navigator',
  },
  {
    id: 'route-dlsa-legal-aid',
    level: 'Free Legal Assistance',
    title: 'District / State Legal Services Authority (DLSA / NALSA)',
    scope: 'Free legal aid for contested family/property disputes, District Court RPwD Act Section 14 limited guardianship petitions, or appeals.',
    status: 'active',
    issuingAuthority: 'National Legal Services Authority (NALSA)',
    officialSourceUrl: 'https://depwd.gov.in/',
    lastVerifiedAt: '2026-12-23',
    internalRoute: '/legal-aid-guide',
  },
]);

const CENTRAL_JURISDICTION_RECORD = Object.freeze({
  id: 'llc-in-central',
  jurisdictionCode: 'IN-CENTRAL',
  jurisdictionType: 'central_reference',
  jurisdictionName: 'All India (National Trust Statutory Framework)',
  jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
  status: 'active',
  issuingAuthority: 'The National Trust (DEPwD, Ministry of Social Justice & Empowerment, GoI)',
  officialSourceUrl: 'https://thenationaltrust.gov.in/',
  secondarySourceUrl: 'https://nationaltrust.nic.in/guardianship/',
  publicationDate: '1999-12-30',
  effectiveDate: '1999-12-30',
  publicationBasis: 'The National Trust Act, 1999 (Sections 13–17), Rules 2000, and Board Regulations 2001.',
  lastVerifiedAt: '2026-12-23',
  llcContactSummary:
    'Check the active district LLC directory and online Form A portal on thenationaltrust.gov.in; District Magistrate / District Collector chairs each district LLC.',
  localFilingNotes:
    'Statutory forms (Form A, B, C, D) apply nationwide for the four National Trust disabilities. Local office submission hours and hearing schedules vary by district.',
  meetingSchedule: null,
  localFilingFee: null,
  grievanceRoute:
    'District LLC Chairperson (DM/DC) -> The National Trust Head Office (thenationaltrust.gov.in) -> State Commissioner / CCPD / CPGRAMS.',
  plainLanguageSummary:
    'National statutory rules and online Form A portal apply across India. Confirm your specific district LLC office address and meeting dates directly on the official portal.',
});

// Maintainers: add researched State/UT overrides keyed by exact name in INDIAN_STATES_AND_UTS
// only after verifying against an official .gov.in / .nic.in LLC directory or State order.
export const RESEARCHED_STATE_LLC_RECORDS = Object.freeze({});

export function buildLlcJurisdictionDirectory() {
  const stateRecords = INDIAN_STATES_AND_UTS.map((stateName) => {
    const slug = stateName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const researched = RESEARCHED_STATE_LLC_RECORDS[stateName];
    if (researched) {
      return {
        ...researched,
        id: researched.id || `llc-${slug}`,
        jurisdictionCode: researched.jurisdictionCode || slug.toUpperCase(),
        jurisdictionType: researched.jurisdictionType || 'state',
        jurisdictionName: stateName,
        jurisdiction: { level: 'state', states: [stateName], districts: [], localBody: '' },
      };
    }

    return {
      id: `llc-${slug}`,
      jurisdictionCode: slug.toUpperCase(),
      jurisdictionType: 'state_or_ut',
      jurisdictionName: stateName,
      jurisdiction: { level: 'state', states: [stateName], districts: [], localBody: '' },
      status: 'awaiting_verification',
      issuingAuthority: `The National Trust / District Local Level Committees (${stateName})`,
      officialSourceUrl: 'https://thenationaltrust.gov.in/',
      secondarySourceUrl: 'https://nationaltrust.nic.in/about-local-level-committee/',
      publicationDate: null,
      effectiveDate: null,
      publicationBasis:
        'District-wise LLC rosters, meeting schedules, and State nodal contacts are not statically bundled; confirm live district details on thenationaltrust.gov.in.',
      lastVerifiedAt: '2026-12-23',
      llcContactSummary: null,
      localFilingNotes: null,
      meetingSchedule: null,
      localFilingFee: null,
      grievanceRoute:
        'Confirm active District Magistrate / Collector LLC contact on thenationaltrust.gov.in; escalate unresolved delays via State Disability Commissioner or CPGRAMS.',
      plainLanguageSummary: `Awaiting verification for ${stateName} district LLC rosters and nodal contacts. National Trust Act Sections 13–17 and online Form A apply, but local office details are never guessed.`,
    };
  });

  return Object.freeze([CENTRAL_JURISDICTION_RECORD, ...stateRecords]);
}

export const LLC_JURISDICTION_RECORDS = buildLlcJurisdictionDirectory();
