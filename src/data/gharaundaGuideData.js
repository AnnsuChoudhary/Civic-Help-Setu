/**
 * @file gharaundaGuideData.js
 * @description Structured, jurisdiction-aware data for the National Trust Gharaunda
 * (Group Home for Adults) Availability and Admission Guide (#3706).
 *
 * Truthfulness & provenance rules:
 * - Every factual rule stores issuingAuthority, officialSourceUrl, publicationDate
 *   (or explicit null + publicationBasis when omitted on the official portal),
 *   effectiveDate (when available), jurisdictionCode, jurisdictionName, status,
 *   and lastVerifiedDate (YYYY-MM-DD).
 * - Unverified State/UT centre rosters are materialized transparently with
 *   status `awaiting_verification` and registrationTier `unverified_organisation`;
 *   local vacancies, phone numbers, and Above-LIG fees are never invented.
 */

import { INDIA_STATES_AND_UTS } from './caregiverBenefitsDirectoryData.js';

export { INDIA_STATES_AND_UTS };

export const GHARAUNDA_STATUSES = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

export const GHARAUNDA_REGISTRATION_TIERS = Object.freeze({
  OFFICIAL_REGISTERED_CENTRE: 'official_registered_centre',
  UNVERIFIED_ORGANISATION: 'unverified_organisation',
});

export const GHARAUNDA_RULE_CATEGORIES = Object.freeze([
  { id: 'target_beneficiaries', label: 'Target Beneficiaries' },
  { id: 'support_model', label: 'Support Model & Norms' },
  { id: 'eligibility', label: 'Eligibility (PwD & RO)' },
  { id: 'admission_assessment', label: 'Admission Assessment' },
  { id: 'documentation', label: 'Family & Guardian Docs' },
  { id: 'published_costs', label: 'Published Costs & Fees' },
  { id: 'vacancy_confirmation', label: 'Vacancy Confirmation' },
  { id: 'grievance_and_reporting', label: 'Grievance & Escalation' },
]);

export const GHARAUNDA_SCHEME_RULES = Object.freeze([
  {
    id: 'gharaunda-target-beneficiaries',
    category: 'target_beneficiaries',
    title: 'Target Beneficiaries: Adults 18+ Under the National Trust Act, 1999',
    plainTitle: 'Who Gharaunda Is For (Adults 18+)',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (The National Trust Act, 1999)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Published as an ongoing statutory scheme overview on The National Trust and myScheme portals without a single consolidated Gazette publication date on the web overview.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Gharaunda provides assured lifelong shelter and care for adults aged 18+ with Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities—addressing parents’ "After Us" concern.',
    summary:
      'Gharaunda (Group Home for Adults) serves adults aged 18 years and above covered under the National Trust Act, 1999, offering lifelong residential support rather than temporary child/respite care.',
    details: [
      'Age threshold: Beneficiaries must be 18 years of age or older.',
      'Covered disabilities under the National Trust Act, 1999: Autism, Cerebral Palsy, Intellectual Disability (termed Mental Retardation in the 1999 Act), and Multiple Disabilities.',
      'Distinct from Samarth: Samarth supports respite and residential care across all age groups (30 standard / 39 max), whereas Gharaunda is designed for adult lifelong group-home care (20 standard / 26 max).',
      'Some Registered Organisations operate merged Samarth-cum-Gharaunda centres; confirm the exact centre type with the RO before applying.',
    ],
    verificationNote: 'Verified against National Trust Gharaunda and myScheme guidance on 2026-12-23.',
    translations: {
      hi: {
        title: 'लक्षित लाभार्थी: नेशनल ट्रस्ट अधिनियम 1999 के अंतर्गत 18+ वयस्क',
        plainTitle: 'घरौंदा योजना किसके लिए है (18 वर्ष से अधिक वयस्क)',
        plainLanguageSummary:
          'घरौंदा ऑटिज़्म, सेरेब्रल पाल्सी, बौद्धिक दिव्यांगता या बहु-दिव्यांगता वाले 18+ वयस्कों को आजीवन सुरक्षित आवास और देखभाल प्रदान करता है।',
      },
    },
  },
  {
    id: 'gharaunda-support-model',
    category: 'support_model',
    title: 'Lifelong Support Model, Capacity Caps & Staffing/Premises Standards',
    plainTitle: 'Care Model, Home Size & Staffing Rules',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Gharaunda Centre Norms)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Capacity (20 standard / 26 ceiling), 1:1 seat ratio, and staffing/premises norms appear in the National Trust Gharaunda scheme guidelines without a single printed circular date on the summary page.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Each Gharaunda home houses a standard batch of 20 adults (26 maximum) with basic medical monitoring, vocational/pre-vocational activities, caregivers, therapists, and owned or 10-year leased premises.',
    summary:
      'Centres provide acceptable living standards, regular medical oversight, vocational engagement, minimum specialist/caregiver staffing, and long-term accessible premises.',
    details: [
      'Batch capacity cap: Standard batch size of 20 PwDs, with a 30% flexibility ceiling up to 26 PwDs maximum. Once 26 residents are enrolled, no additional admissions are permitted until a seat opens.',
      'Seat distribution ratio: Registered Organisations must maintain a 1:1 ratio between BPL/LIG beneficiaries and Above-LIG (paid) beneficiaries.',
      'Daily care & medical support: Safe residential accommodation, basic medical care by professional doctors, pre-vocational/vocational training, and recreational activities.',
      'Minimum staffing norms in guidelines: Special Educators/Vocational Trainers (min 2), Physiotherapist/Occupational Therapist (5 days/week), Caregivers (3 across shifts), Ayas (2), and Cook (1).',
      'Infrastructure & tenure: Medical/Assessment room, Activity/Vocational room, Recreation room, functional kitchen; premises must be owned by the RO or leased for at least 10 years with renewal provision.',
    ],
    verificationNote: 'Families should physically inspect accessibility, shift staffing, and medical protocols during centre visits.',
    translations: {
      hi: {
        title: 'आजीवन सहायता मॉडल, क्षमता सीमा और स्टाफिंग/परिसर मानक',
        plainTitle: 'देखभाल मॉडल, केंद्र क्षमता और स्टाफ नियम',
        plainLanguageSummary:
          'प्रत्येक घरौंदा केंद्र में मानक 20 (अधिकतम 26) वयस्कों के लिए चिकित्सा देखरेख, व्यावसायिक प्रशिक्षण, देखभालकर्ता और 10-वर्षीय लीज़ या स्वामित्व वाला परिसर होना आवश्यक है।',
      },
    },
  },
  {
    id: 'gharaunda-eligibility',
    category: 'eligibility',
    title: 'Beneficiary Eligibility & Registered Organisation (RO) Criteria',
    plainTitle: 'Who Can Join & Which Centres Are Valid',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (PwD & Implementing Agency Norms)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Published in the National Trust Gharaunda eligibility criteria and myScheme eligibility module without a separate Gazette issue date.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Adults 18+ with one of the 4 National Trust disabilities and valid UDID/Aadhaar can apply. Only non-blacklisted NGOs registered with The National Trust and NGO-Darpan can run an official Gharaunda Centre.',
    summary:
      'Both resident eligibility (age 18+, covered disability, UDID, Aadhaar) and implementing agency eligibility (National Trust RO, PwD registration, NGO-Darpan, experience, 10-year lease/ownership) must be verified.',
    details: [
      'Applicant criteria: Adult aged 18+ with Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities, holding a valid Disability Certificate / UDID card and Aadhaar card.',
      'Orphan / abandoned / severe family crisis cases: District-certified crisis cases are factored into the BPL/funded bracket with expedited documentation norms and concurrent Niramaya coverage.',
      'Registered Organisation (RO) criteria: Active registration with The National Trust, valid PwD/RPwD Act registration, active listing on NITI Aayog NGO-Darpan, minimum 2 years experience in disability work (at least 1 year with the 4 National Trust disabilities), and not blacklisted.',
      'Unverified private group homes lacking active National Trust RO and NGO-Darpan status are NOT official Gharaunda Centres.',
    ],
    verificationNote: 'Always verify active RO status on thenationaltrust.gov.in before sharing family documents.',
    translations: {
      hi: {
        title: 'लाभार्थी पात्रता और पंजीकृत संगठन (RO) मानदंड',
        plainTitle: 'कौन आवेदन कर सकता है और वैध केंद्र कैसे पहचानें',
        plainLanguageSummary:
          '18+ आयु, 4 नेशनल ट्रस्ट दिव्यांगताओं में से एक, वैध UDID व आधार आवश्यक हैं। केवल नेशनल ट्रस्ट व NGO-Darpan में पंजीकृत संस्थाएँ ही आधिकारिक घरौंदा केंद्र चला सकती हैं।',
      },
    },
  },
  {
    id: 'gharaunda-admission-assessment',
    category: 'admission_assessment',
    title: 'Admission Journey & Individual PwD Assessment Process',
    plainTitle: 'How Admission & Assessment Work',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Registered Organisation Intake Flow)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Admission steps and the Individual PwD Assessment Test are published in the official Gharaunda scheme workflow.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'After confirming an open seat with a Registered Organisation, the adult undergoes an Individual Assessment Test by a Therapist or Counsellor before document verification and formal enrolment.',
    summary:
      'Enrolment happens through an official Registered Organisation following an Individual PwD Assessment Test, financial-tier verification, adult legal guardianship check, and Niramaya linkage.',
    details: [
      'Step 1 — Enquiry & RO verification: Confirm the centre is an active National Trust RO and whether BPL/LIG or Above-LIG seats are vacant.',
      'Step 2 — Individual PwD Assessment Test: Evaluated by a qualified Therapist or Counsellor at the centre to understand Activities of Daily Living (ADL), behavioural profile, medical requirements, and support needs.',
      'Step 3 — Category & crisis verification: Verify income/BPL proofs (or RO/district authority certification for orphan, abandoned, or severe family crisis cases).',
      'Step 4 — Adult Legal Guardianship check: Because residents are 18+ adults, verify whether a Local Level Committee (LLC) Legal Guardianship Certificate under Section 13(1) of the National Trust Act is required.',
      'Step 5 — Enrolment & Niramaya mapping: Submit completed enrolment forms, sign written terms (for Above-LIG), receive resident ID mapping, and ensure active Niramaya Health Insurance enrolment.',
    ],
    verificationNote: 'Passing an assessment or visiting a centre does not create an entitlement unless a seat is vacant under the 20/26 cap.',
    translations: {
      hi: {
        title: 'प्रवेश प्रक्रिया और व्यक्तिगत दिव्यांगजन मूल्यांकन (Assessment)',
        plainTitle: 'प्रवेश और मूल्यांकन कैसे होता है',
        plainLanguageSummary:
          'पंजीकृत केंद्र में सीट की पुष्टि के बाद, थेरेपिस्ट या काउंसलर द्वारा व्यक्तिगत मूल्यांकन परीक्षण, आय/संरक्षकता जांच और निरामया लिंकिंग के बाद प्रवेश होता है।',
      },
    },
  },
  {
    id: 'gharaunda-documentation',
    category: 'documentation',
    title: 'Family & Legal Guardian Documentation Requirements',
    plainTitle: 'Documents Families & Guardians Need',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Standard Intake & LLC Records)',
    issuingAuthority:
      'The National Trust / District Local Level Committee (Section 13(1), National Trust Act, 1999)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://swavlambancard.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Required documents are listed across the Gharaunda enrolment guidance and National Trust Legal Guardianship rules.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Keep the enrolment form, DOB proof (18+), UDID / Disability Certificate, Aadhaar, Income/BPL proof (if applicable), parent/guardian ID, and District LLC Legal Guardianship Certificate ready—never upload them to third-party sites.',
    summary:
      'Adults entering long-term residential care require both personal disability/identity proof and adult legal-authority records when parents are not acting directly or guardianship must be formalized.',
    details: [
      'PwD records: Filled Gharaunda Enrolment Form (from the RO), Proof of Date of Birth confirming age 18+, valid Disability Certificate / UDID Card, and Aadhaar card.',
      'Financial-bracket records: Valid Income Certificate or BPL Ration Card / BPL Certificate for BPL/LIG funded seats (or competent authority crisis/orphan certification).',
      'Parent / Guardian records: Parent or Guardian identity and address proof (Aadhaar, Voter ID, etc.) and emergency contact details shared directly with the RO.',
      'Legal Guardianship (LG) Certificate: Issued by the District Local Level Committee (LLC, chaired by the District Collector) under Section 13(1) of the National Trust Act, 1999 where parents are deceased, unavailable, or formal adult guardianship is required.',
      'Data safety rule: Submit original verification copies only directly to the verified RO or District LLC—never share Aadhaar, UDID numbers, or medical files in public portals or unverified listings.',
    ],
    verificationNote: 'Individual ROs may ask for medical fitness or vaccination summaries for shared residential care; request their written checklist in advance.',
    translations: {
      hi: {
        title: 'परिवार एवं कानूनी अभिभावक दस्तावेज़ आवश्यकताएँ',
        plainTitle: 'परिवार और अभिभावक के आवश्यक दस्तावेज़',
        plainLanguageSummary:
          'नामांकन फॉर्म, जन्म तिथि प्रमाण (18+), UDID/दिव्यांगता प्रमाणपत्र, आधार, आय/BPL प्रमाण और आवश्यक होने पर जिला LLC कानूनी अभिभावकता प्रमाणपत्र सीधे सत्यापित केंद्र को दें।',
      },
    },
  },
  {
    id: 'gharaunda-published-costs',
    category: 'published_costs',
    title: 'Published National Trust Funding Norms vs Above-LIG Parent Fees',
    plainTitle: 'Published Costs, Funding & Paid-Seat Rules',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (1:1 BPL/LIG Funded vs Above-LIG Paid Ratio)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    secondarySourceUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Published scheme grant heads (setup, recurring monthly norms, crisis fund, work centre) and Above-LIG mutual-agreement rule appear in National Trust Gharaunda guidelines.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Eligible BPL/LIG seats receive National Trust funding support (with published RO grant norms), while Above-LIG fees are NOT fixed nationwide and must be agreed in writing with the Registered Organisation.',
    summary:
      'The National Trust publishes grant-in-aid norms payable to Registered Organisations for eligible BPL/LIG placements, whereas Above-LIG residential charges are set directly by mutual agreement.',
    details: [
      'Published National Trust RO setup grant: ₹2,90,000 one-time non-recurring grant for centre setup.',
      'Published monthly recurring grant norm: ₹5,000 to ₹10,000 per eligible BPL/LIG beneficiary per month (subject to scheme category/revision circulars—verify current rates with National Trust before relying on exact figures).',
      'Published Crisis Fund & Work-Centre norms: Up to ₹10,00,000 emergency Crisis Fund and ₹25,000–₹1,00,000 for Work-Centre setup on a case-by-case proposal basis.',
      'BPL / Orphan / Destitute support: 100% funded support framework under National Trust scheme norms for eligible BPL/destitute beneficiaries within the 1:1 ratio.',
      'Above-LIG (paid) seats: No fixed central rupee tariff is prescribed; monthly fees, deposits, and medical expense terms are decided by mutual written agreement between the RO and parents, guardians, or sponsors.',
    ],
    verificationNote: 'Never assume a centre has zero charges for Above-LIG applicants or invent a standard monthly fee; obtain itemized written terms before admission.',
    translations: {
      hi: {
        title: 'प्रकाशित नेशनल ट्रस्ट अनुदान मानदंड बनाम Above-LIG शुल्क',
        plainTitle: 'सरकारी अनुदान और सशुल्क सीट की फीस नियम',
        plainLanguageSummary:
          'पात्र BPL/LIG सीटों को नेशनल ट्रस्ट सहायता मिलती है, जबकि Above-LIG सीटों का मासिक शुल्क पूरे देश में तय नहीं है और केंद्र के साथ लिखित सहमति से तय होता है।',
      },
    },
  },
  {
    id: 'gharaunda-vacancy-confirmation',
    category: 'vacancy_confirmation',
    title: 'Vacancy Confirmation Process (No Live Central Seat Counter)',
    plainTitle: 'How to Check Real Seat Vacancies',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Direct RO & District LLC Verification)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'National Trust publishes Registered Organisations and scheme-wise centre lists centrally without real-time bed counts.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'The central National Trust portal lists approved centres, NOT live vacant beds. Families must confirm current occupancy against the 20/26 cap and 1:1 ratio directly with the Registered Organisation.',
    summary:
      'Because central portals do not show live daily occupancy, families must verify current seats, BPL vs Above-LIG slot balance, and waiting lists directly with the RO and District LLC.',
    details: [
      'Central lookup first: Check the National Trust Registered Organisations and Scheme-wise Centre List on thenationaltrust.gov.in to confirm the centre is currently sanctioned for Gharaunda or Samarth-cum-Gharaunda.',
      'Confirm occupancy vs 20/26 cap: Ask the centre manager for current enrolled count vs the 20-seat standard batch and 26-seat absolute ceiling.',
      'Confirm 1:1 category split: A centre with 10 Above-LIG residents and 9 BPL/LIG residents may only have an open BPL/LIG slot (or vice versa) to preserve the 1:1 ratio.',
      'Confirm waiting-list policy in writing: Ask how waitlists are maintained, expected wait review intervals, and whether respite care via Samarth is available in the interim.',
      'Escalate unresponsive or misleading listings: If an official listed centre refuses transparent vacancy answers or appears closed/inaccessible, report it to the District LLC and use the listing report tool below.',
    ],
    verificationNote: 'Any third-party website claiming instant guaranteed Gharaunda beds without RO assessment is unverified.',
    translations: {
      hi: {
        title: 'रिक्ति पुष्टि प्रक्रिया (केंद्रीय पोर्टल पर लाइव सीट संख्या उपलब्ध नहीं)',
        plainTitle: 'खाली सीट की सही जांच कैसे करें',
        plainLanguageSummary:
          'केंद्रीय पोर्टल पर स्वीकृत केंद्रों की सूची होती है, लाइव खाली बिस्तर नहीं। 20/26 सीमा और 1:1 अनुपात के अनुसार वास्तविक सीट की पुष्टि सीधे पंजीकृत केंद्र से करें।',
      },
    },
  },
  {
    id: 'gharaunda-grievance-reporting',
    category: 'grievance_and_reporting',
    title: 'Grievance Escalation, Accessibility Oversight & Outdated Listing Reports',
    plainTitle: 'Complaints, Accessibility & Reporting Bad Listings',
    status: GHARAUNDA_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (RO -> District LLC -> National Trust -> DEPwD)',
    issuingAuthority:
      'The National Trust & District Local Level Committee (Section 13(1), National Trust Act, 1999)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://depwd.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Citizens Charter, District LLC statutory oversight under Section 13(1), and CPGRAMS escalation routes.',
    lastVerifiedDate: '2026-12-23',
    plainLanguageSummary:
      'Raise admission, fee, or accessibility complaints with the Registered Organisation first, then escalate to the District Collector (LLC Chairperson), The National Trust Head Office, or DEPwD/CPGRAMS.',
    summary:
      'Statutory escalation runs from the Registered Organisation to the District Collector-chaired Local Level Committee, The National Trust Citizens Charter channel, and CPGRAMS/DEPwD.',
    details: [
      'Level 1 — Registered Organisation (RO) Management: Request written reasons for admission refusal, fee discrepancies, or physical/communication accessibility gaps.',
      'Level 2 — District Local Level Committee (LLC): Escalate to the District Collector / Magistrate (LLC Chairperson under Section 13(1) of the National Trust Act, 1999) for local inspection and guardianship support.',
      'Level 3 — The National Trust Head Office: Submit formal complaints via official Citizens Charter / grievance channels listed on thenationaltrust.gov.in.',
      'Level 4 — DEPwD / CPGRAMS (pgportal.gov.in): File central public grievances if statutory care standards or grant rules are violated.',
      'Directory transparency: Report outdated, closed, unverified, or physically inaccessible listings on this page so maintainers can review against official sources before updating records.',
    ],
    verificationNote: 'Maintainers update directory entries only after checking official .gov.in/.nic.in sources or District LLC confirmations.',
    translations: {
      hi: {
        title: 'शिकायत निवारण, सुगम्यता निगरानी और पुरानी सूची की रिपोर्टिंग',
        plainTitle: 'शिकायत और गलत/असुगम केंद्र की रिपोर्ट कैसे करें',
        plainLanguageSummary:
          'प्रवेश, शुल्क या सुगम्यता से जुड़ी समस्या पहले केंद्र प्रमुख से, फिर जिला कलेक्टर (LLC अध्यक्ष), नेशनल ट्रस्ट मुख्यालय और DEPwD/CPGRAMS पर उठाएँ।',
      },
    },
  },
]);

export const GHARAUNDA_COST_SCHEDULE = Object.freeze([
  {
    id: 'cost-setup-grant',
    component: 'One-Time Centre Setup Grant (to RO)',
    applicableTier: 'National Trust Grant-in-Aid',
    publishedAmount: '₹2,90,000 (one-time non-recurring)',
    basis: 'National Trust Gharaunda Scheme Norms (paid to eligible RO)',
    caveat: 'Grant paid to the implementing RO for setting up centre infrastructure, not a fee charged to families.',
  },
  {
    id: 'cost-recurring-bpl-lig',
    component: 'Monthly Recurring Care Support (BPL / LIG)',
    applicableTier: 'BPL / LIG / District-Certified Crisis Cases',
    publishedAmount: '₹5,000 to ₹10,000 per eligible PwD / month (norm range)',
    basis: 'Published scheme reimbursement guidelines (100% funded support framework for eligible BPL/destitute seats)',
    caveat: 'Exact reimbursement slab depends on current National Trust circulars and resident category; confirm active circular on thenationaltrust.gov.in.',
  },
  {
    id: 'cost-crisis-fund',
    component: 'Emergency Crisis Fund',
    applicableTier: 'Need-based / Emergency Cases',
    publishedAmount: 'Up to ₹10,00,000 (case-by-case)',
    basis: 'National Trust Gharaunda guidelines',
    caveat: 'Released strictly on proposal/need verification by The National Trust.',
  },
  {
    id: 'cost-work-centre',
    component: 'Work-Centre Setup Assistance (Optional)',
    applicableTier: 'Vocational Activity Unit',
    publishedAmount: '₹25,000 to ₹1,00,000 (case-by-case)',
    basis: 'National Trust Gharaunda guidelines',
    caveat: 'Subject to proposal viability approval; does not imply paid wages for residents.',
  },
  {
    id: 'cost-above-lig',
    component: 'Above-LIG (Paid Seat) Monthly Fee & Deposit',
    applicableTier: 'Above-LIG Families / Sponsors (1:1 Ratio)',
    publishedAmount: 'Not fixed nationally — mutually agreed terms with RO',
    basis: 'National Trust Gharaunda guidelines (RO-Guardian mutual agreement)',
    caveat: 'Must be confirmed in writing with the Registered Organisation (monthly fee, deposit refund, notice period, and medical exclusions) before enrolment.',
  },
]);

export const GHARAUNDA_DOCUMENT_CHECKLIST = Object.freeze([
  {
    id: 'doc-enrolment-form',
    group: 'PwD Applicant',
    title: 'Filled Gharaunda Enrolment Form',
    note: 'Obtain the official enrolment form directly from the Registered Organisation operating the centre.',
  },
  {
    id: 'doc-dob-proof',
    group: 'PwD Applicant',
    title: 'Proof of Date of Birth (Confirming Age 18+)',
    note: 'Birth certificate, school leaving certificate, or official age proof showing the applicant is 18 years or older.',
  },
  {
    id: 'doc-udid-disability',
    group: 'PwD Applicant',
    title: 'Valid Disability Certificate / UDID Card',
    note: 'Must establish Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities (apply via swavlambancard.gov.in if pending).',
  },
  {
    id: 'doc-aadhaar',
    group: 'PwD Applicant',
    title: 'Aadhaar Card of the Adult PwD',
    note: 'Required for official identity verification at the centre; never enter Aadhaar numbers into this guide.',
  },
  {
    id: 'doc-income-bpl',
    group: 'Financial / Priority Category',
    title: 'Income / BPL Certificate (or District Crisis Certification)',
    note: 'Required for BPL/LIG funded seats. Orphans, abandoned adults, or acute-crisis families rely on district authority certification.',
  },
  {
    id: 'doc-guardian-id',
    group: 'Parent / Legal Guardian',
    title: 'Parent / Legal Guardian Photo ID & Address Proof',
    note: 'Aadhaar, Voter ID, or other official ID for parent, family representative, or sponsor.',
  },
  {
    id: 'doc-llc-guardianship',
    group: 'Parent / Legal Guardian',
    title: 'District LLC Legal Guardianship Certificate (Section 13(1))',
    note: 'Required when parents are not acting directly or formal adult legal guardianship under the National Trust Act is needed.',
  },
]);

export const GHARAUNDA_ADMISSION_STEPS = Object.freeze([
  {
    id: 'step-verify-ro',
    step: 1,
    title: 'Confirm Active National Trust RO & NGO-Darpan Registration',
    description:
      'Look up the organisation on thenationaltrust.gov.in and verify active NGO-Darpan listing plus non-blacklisted status before contacting or visiting.',
  },
  {
    id: 'step-confirm-vacancy',
    step: 2,
    title: 'Check Live Occupancy Against 20 / 26 Cap & 1:1 Seat Ratio',
    description:
      'Ask the centre whether seats are open right now, whether the opening is BPL/LIG or Above-LIG, and whether the centre runs standalone Gharaunda or Samarth-cum-Gharaunda.',
  },
  {
    id: 'step-individual-assessment',
    step: 3,
    title: 'Schedule the Individual PwD Assessment Test',
    description:
      'A qualified Therapist or Counsellor at the centre evaluates Activities of Daily Living (ADL), behavioural profile, medical support needs, and vocational readiness.',
  },
  {
    id: 'step-docs-guardianship',
    step: 4,
    title: 'Submit Verified Age (18+), UDID, Income & LLC Guardianship Proofs',
    description:
      'Prepare DOB proof, UDID/Disability Certificate, Aadhaar, BPL/Income or crisis certification, and District LLC Form C/D guardianship order directly for the RO.',
  },
  {
    id: 'step-inspect-premises',
    step: 5,
    title: 'Inspect Accessibility, Staffing & 10-Year Premises Compliance',
    description:
      'Verify step-free rooms/toilets, medical/assessment room, 3-shift caregiver coverage, doctor visits, and confirm owned or 10-year leased premises norms.',
  },
  {
    id: 'step-written-terms-niramaya',
    step: 6,
    title: 'Obtain Written Fee/Exit Terms & Confirm Niramaya Coverage',
    description:
      'For Above-LIG seats, take written monthly fee, deposit, and medical protocols; confirm concurrent Niramaya Health Insurance enrolment and record District LLC contacts.',
  },
]);

export const GHARAUNDA_REPORT_REASONS = Object.freeze([
  { id: 'outdated_ro_status', label: 'Outdated RO status or centre permanently closed' },
  { id: 'inaccessible_premises_or_barrier', label: 'Inaccessible premises / wheelchair or sensory barrier' },
  { id: 'stale_contact_or_address', label: 'Outdated address, timing, or official portal link' },
  { id: 'unverified_or_unregistered_org', label: 'Unverified organisation claiming Gharaunda affiliation' },
  { id: 'vacancy_or_fee_mismatch', label: 'Misleading vacancy claim or undisclosed mandatory fee' },
  { id: 'broken_official_link', label: 'Broken or redirected official government link' },
]);

/**
 * Verified official central/statutory references vs explicitly separated unverified
 * organisation notices and unverified state/UT rosters.
 */
export const RESEARCHED_GHARAUNDA_DIRECTORY_RECORDS = Object.freeze([
  {
    id: 'gharaunda-central-ro-directory',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India — Official National Trust RO & Scheme Centre Portal',
    jurisdictionType: 'central_reference',
    registrationTier: GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE,
    status: GHARAUNDA_STATUSES.ACTIVE,
    issuingAuthority:
      'The National Trust (DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Central Registered Organisations (RO) and Scheme-Wise Centre List published on the official National Trust portal.',
    lastVerifiedDate: '2026-12-23',
    accessibilitySummary:
      'Digital portal directory; physical accessibility of individual RO group homes must be inspected per centre (step-free access, accessible toilets, medical/assessment room).',
    capacityDisclosure:
      'Standard 20 PwDs per Gharaunda Centre (26 maximum with 30% buffer). Mandatory 1:1 BPL/LIG to Above-LIG ratio. Live bed vacancies are NOT published centrally.',
    feesDisclosure:
      'Eligible BPL/LIG seats follow National Trust grant norms; Above-LIG fees are mutually agreed in writing with the Registered Organisation.',
    grievanceChannel:
      'Registered Organisation -> District Local Level Committee (District Collector) -> The National Trust Head Office -> DEPwD / CPGRAMS.',
    plainLanguageSummary:
      'Use this official National Trust portal first to check whether an NGO is actively registered for Gharaunda in your State/District, then call or visit the centre to check live seats.',
    facilities: [
      {
        id: 'nt-ro-lookup',
        name: 'The National Trust — Registered Organisations & Gharaunda Centre List',
        centreType: 'Official Statutory Central Registry',
        capacityText: '20 standard / 26 max per centre (live vacancies confirmed directly by RO)',
      },
    ],
  },
  {
    id: 'gharaunda-central-samarth-merged',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India — Merged Samarth-cum-Gharaunda Adult Group Homes',
    jurisdictionType: 'central_reference',
    registrationTier: GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE,
    status: GHARAUNDA_STATUSES.ACTIVE,
    issuingAuthority:
      'The National Trust (DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'National Trust Samarth-cum-Gharaunda merged residential guidelines published across official central portals.',
    lastVerifiedDate: '2026-12-23',
    accessibilitySummary:
      'Must provide accessible residential accommodation, medical room, activity space, and professional doctor access; verify ramp and washroom access on site.',
    capacityDisclosure:
      'Merged centres follow sanctioned seat approvals (20/26 for Gharaunda units or 30/39 for Samarth units); confirm exact wing capacity with the RO.',
    feesDisclosure:
      '1:1 BPL/LIG vs Above-LIG ratio applies; obtain written confirmation of whether admission is under Gharaunda lifelong norms or Samarth respite norms.',
    grievanceChannel:
      'Registered Organisation -> District Collector (LLC Chairperson) -> The National Trust Head Office.',
    plainLanguageSummary:
      'Some National Trust centres operate as combined Samarth-cum-Gharaunda homes. Confirm in writing whether the placement provides lifelong adult Gharaunda support or temporary Samarth respite.',
    facilities: [
      {
        id: 'nt-merged-lookup',
        name: 'National Trust Merged Samarth-cum-Gharaunda Directory Reference',
        centreType: 'Official Merged Residential Reference',
        capacityText: 'Verify wing-specific capacity and lifelong vs respite tenure with RO',
      },
    ],
  },
  {
    id: 'gharaunda-central-llc-guardianship',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India — District Local Level Committee (LLC) Guardianship & Oversight',
    jurisdictionType: 'central_reference',
    registrationTier: GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE,
    status: GHARAUNDA_STATUSES.ACTIVE,
    issuingAuthority:
      'District Local Level Committee under Section 13(1), The National Trust Act, 1999',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://depwd.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Statutory Local Level Committee authority established under Section 13(1) of The National Trust Act, 1999.',
    lastVerifiedDate: '2026-12-23',
    accessibilitySummary:
      'District Collectorate / Social Welfare office; request accessible meeting support or legal-aid assistance when applying for Form C/D guardianship.',
    capacityDisclosure:
      'Issues Legal Guardianship Certificates for adults 18+ and oversees local Gharaunda / crisis-category certifications rather than holding residential beds.',
    feesDisclosure:
      'Statutory District LLC guardianship application process; confirm local State/UT administrative instructions directly at the District Collector office.',
    grievanceChannel:
      'District Collector (Chairperson, LLC) -> State Nodal Agency Centre (SNAC) -> The National Trust.',
    plainLanguageSummary:
      'If an adult 18+ needs a formal Legal Guardian Certificate (Form C/D) or district crisis certification for BPL admission, apply through your District Local Level Committee.',
    facilities: [
      {
        id: 'nt-llc-channel',
        name: 'District Local Level Committee (LLC) Statutory Guardianship Channel',
        centreType: 'Statutory District Authority (Section 13(1))',
        capacityText: 'Legal Guardianship & local RO oversight office',
      },
    ],
  },
  {
    id: 'gharaunda-unverified-private-homes-warning',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India — Unverified Private Adult Homes & Unconfirmed Claims',
    jurisdictionType: 'central_reference',
    registrationTier: GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION,
    status: GHARAUNDA_STATUSES.UNAVAILABLE,
    issuingAuthority:
      'Unverified Private / Community Listings (NOT Confirmed on National Trust RO Registry)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: null,
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Placeholder safety separation record highlighting that private hostels, trusts, or online ads not listed as active National Trust ROs are unverified.',
    lastVerifiedDate: '2026-12-23',
    accessibilitySummary:
      'Accessibility, 10-year premises security, and trained therapist staffing are unverified for non-RO organisations.',
    capacityDisclosure:
      'Not subject to verified National Trust 20/26 capacity or 1:1 BPL/LIG ratio unless confirmed on thenationaltrust.gov.in.',
    feesDisclosure:
      'Private fees and deposits are unverified. Do NOT transfer advance fees or hand over original UDID/Aadhaar cards before checking active National Trust RO and NGO-Darpan registration.',
    grievanceChannel:
      'Verify on thenationaltrust.gov.in first; report misleading "Gharaunda" claims to the District LLC / State Commissioner for Persons with Disabilities.',
    plainLanguageSummary:
      'Private group homes or flyers claiming Gharaunda affiliation without an active National Trust RO ID and NGO-Darpan entry are separated here as Unverified Organisations.',
    facilities: [],
  },
]);

export function buildFullGharaundaJurisdictionDataset() {
  const stateRecords = INDIA_STATES_AND_UTS.map((place) => ({
    id: `gharaunda-${place.code.toLowerCase()}-awaiting`,
    jurisdictionCode: place.code,
    jurisdictionName: place.name,
    jurisdictionType: place.type,
    registrationTier: GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION,
    status: GHARAUNDA_STATUSES.AWAITING_VERIFICATION,
    issuingAuthority:
      'The National Trust & State/UT Local Level Committee — awaiting verified State/UT Gharaunda centre roster',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    effectiveDate: null,
    publicationBasis:
      'Live State/UT-level Gharaunda centre roster, occupancy counts, accessibility audits, and local Above-LIG fees are awaiting official State/RO verification.',
    lastVerifiedDate: '2026-12-23',
    accessibilitySummary:
      'Centre-level physical and sensory accessibility details are awaiting verification from official State/RO records.',
    capacityDisclosure: null,
    feesDisclosure: null,
    grievanceChannel:
      'District Collector (Chairperson, Local Level Committee) -> State Commissioner for PwDs -> The National Trust (thenationaltrust.gov.in).',
    plainLanguageSummary: `State-specific Gharaunda Registered Organisation rosters, live vacancies, and centre fee terms for ${place.name} are awaiting verification. Check the official National Trust portal and District LLC rather than relying on unverified listings.`,
    facilities: [],
  }));

  return [...RESEARCHED_GHARAUNDA_DIRECTORY_RECORDS, ...stateRecords];
}

export const GHARAUNDA_DIRECTORY_RECORDS = Object.freeze(buildFullGharaundaJurisdictionDataset());
