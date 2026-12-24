/**
 * @file caregiverBenefitsDirectoryData.js
 * @description Structured, jurisdiction-aware directory of State/UT caregiver allowance,
 * attendant support, personal assistance, and high-support-needs financial help across India (#3693, #3713).
 *
 * Truthfulness & provenance rules:
 * - No universal national monthly caregiver cash allowance is assumed.
 * - Every record and every individual factual rule carries issuingAuthority, officialSourceUrl
 *   (.gov.in / .nic.in / myscheme.gov.in), publicationDate (or explicit null with publicationBasis),
 *   effectiveDate (when available), jurisdictionCode, jurisdictionName, and lastVerifiedDate (YYYY-MM-DD).
 * - Unverified states/UTs and unconfirmed orders are explicitly marked `awaiting_verification` —
 *   never inferred or invented.
 */

export const DIRECTORY_STATUSES = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

export const SUPPORT_CATEGORIES = Object.freeze([
  { id: 'caregiver_allowance', label: 'Direct Caregiver / Personal Assistance Allowance' },
  { id: 'high_support_grant', label: 'High-Support Financial Assistance' },
  { id: 'maintenance_allowance', label: 'Severe Disability Maintenance Allowance' },
  { id: 'statutory_respite', label: 'Statutory / Central Respite & Training' },
  { id: 'none_dedicated_verified', label: 'No Dedicated Caregiver Allowance Verified' },
  { id: 'unverified', label: 'Not Found / Awaiting Verification' },
]);

export const RULE_FIELDS = Object.freeze([
  { key: 'targetGroup', label: 'Target Group' },
  { key: 'assessmentRequirement', label: 'Assessment' },
  { key: 'incomeRules', label: 'Income Rules' },
  { key: 'benefitForm', label: 'Benefit Form' },
  { key: 'applicationAuthority', label: 'Application Authority' },
  { key: 'renewalRoute', label: 'Renewal Route' },
  { key: 'appealRoute', label: 'Appeal Route' },
]);

/** Complete ISO 3166-2:IN list of 28 States and 8 Union Territories. */
export const INDIA_STATES_AND_UTS = Object.freeze([
  { code: 'AP', name: 'Andhra Pradesh', type: 'state' },
  { code: 'AR', name: 'Arunachal Pradesh', type: 'state' },
  { code: 'AS', name: 'Assam', type: 'state' },
  { code: 'BR', name: 'Bihar', type: 'state' },
  { code: 'CG', name: 'Chhattisgarh', type: 'state' },
  { code: 'GA', name: 'Goa', type: 'state' },
  { code: 'GJ', name: 'Gujarat', type: 'state' },
  { code: 'HR', name: 'Haryana', type: 'state' },
  { code: 'HP', name: 'Himachal Pradesh', type: 'state' },
  { code: 'JH', name: 'Jharkhand', type: 'state' },
  { code: 'KA', name: 'Karnataka', type: 'state' },
  { code: 'KL', name: 'Kerala', type: 'state' },
  { code: 'MP', name: 'Madhya Pradesh', type: 'state' },
  { code: 'MH', name: 'Maharashtra', type: 'state' },
  { code: 'MN', name: 'Manipur', type: 'state' },
  { code: 'ML', name: 'Meghalaya', type: 'state' },
  { code: 'MZ', name: 'Mizoram', type: 'state' },
  { code: 'NL', name: 'Nagaland', type: 'state' },
  { code: 'OD', name: 'Odisha', type: 'state' },
  { code: 'PB', name: 'Punjab', type: 'state' },
  { code: 'RJ', name: 'Rajasthan', type: 'state' },
  { code: 'SK', name: 'Sikkim', type: 'state' },
  { code: 'TN', name: 'Tamil Nadu', type: 'state' },
  { code: 'TG', name: 'Telangana', type: 'state' },
  { code: 'TR', name: 'Tripura', type: 'state' },
  { code: 'UP', name: 'Uttar Pradesh', type: 'state' },
  { code: 'UT', name: 'Uttarakhand', type: 'state' },
  { code: 'WB', name: 'West Bengal', type: 'state' },
  { code: 'AN', name: 'Andaman and Nicobar Islands', type: 'ut' },
  { code: 'CH', name: 'Chandigarh', type: 'ut' },
  { code: 'DH', name: 'Dadra and Nagar Haveli and Daman and Diu', type: 'ut' },
  { code: 'DL', name: 'Delhi', type: 'ut' },
  { code: 'JK', name: 'Jammu and Kashmir', type: 'ut' },
  { code: 'LA', name: 'Ladakh', type: 'ut' },
  { code: 'LD', name: 'Lakshadweep', type: 'ut' },
  { code: 'PY', name: 'Puducherry', type: 'ut' },
]);

export const RELATED_CAREGIVER_GUIDES = Object.freeze([
  {
    to: '/caregiver-checklist',
    title: 'Caregiver Household Document Checklist',
    description: 'Consent-gated local document checklist workspace for caregiver and dependent applications.',
  },
  {
    to: '/samarth-navigator',
    title: 'National Trust Samarth Respite & Residential Care Navigator',
    description: 'Respite care rules, 30/39-resident centre capacity disclosures, and state Registered Organisation lookup.',
  },
  {
    to: '/niramaya-guide',
    title: 'Niramaya Health Insurance Guide',
    description: 'Annual health cover up to ₹1,00,000 for Autism, Cerebral Palsy, Intellectual Disability, and Multiple Disabilities.',
  },
  {
    to: '/women-disability-support',
    title: 'Financial Support Directory for Girls & Women with Disabilities',
    description: 'Scholarships, residential support, and non-duplication safeguards across central and state schemes.',
  },
  {
    to: '/disability-grievance-navigator',
    title: 'Disability Grievance & Commissioner Navigator',
    description: 'File appeals or accessibility/benefit grievances with District Committees, State Commissioners, or CCPD.',
  },
  {
    to: '/disability-tax-deduction',
    title: 'Disability & Caregiver Tax Deduction Assistant (Section 80U / 80DD)',
    description: 'Check official Section 80DD dependent maintenance and Section 80U deduction evidence rules.',
  },
]);

function makeRule(base, value, overrides = {}) {
  const effectiveStatus = overrides.status || base.status;
  return Object.freeze({
    summary: value ?? null,
    plainLanguage: overrides.plainLanguage ?? value ?? null,
    issuingAuthority: overrides.issuingAuthority || base.issuingAuthority,
    officialSourceUrl: overrides.officialSourceUrl || base.officialSourceUrl,
    publicationDate: overrides.publicationDate !== undefined ? overrides.publicationDate : base.publicationDate,
    publicationBasis: overrides.publicationBasis || base.publicationBasis,
    effectiveDate: overrides.effectiveDate !== undefined ? overrides.effectiveDate : base.effectiveDate,
    jurisdictionCode: overrides.jurisdictionCode || base.jurisdictionCode,
    jurisdictionName: overrides.jurisdictionName || base.jurisdictionName,
    lastVerifiedDate: overrides.lastVerifiedDate !== undefined ? overrides.lastVerifiedDate : base.lastVerifiedDate,
    status: effectiveStatus,
  });
}

function buildSchemeRecord({
  ruleOverrides = {},
  ...base
}) {
  const rules = Object.freeze({
    targetGroup: makeRule(base, base.targetGroup, ruleOverrides.targetGroup),
    assessmentRequirement: makeRule(base, base.assessmentRequirement, ruleOverrides.assessmentRequirement),
    incomeRules: makeRule(base, base.incomeRules, ruleOverrides.incomeRules),
    benefitForm: makeRule(base, base.benefitForm, ruleOverrides.benefitForm),
    applicationAuthority: makeRule(base, base.applicationAuthority, ruleOverrides.applicationAuthority),
    renewalRoute: makeRule(base, base.renewalRoute, ruleOverrides.renewalRoute),
    appealRoute: makeRule(base, base.appealRoute, ruleOverrides.appealRoute),
  });

  return Object.freeze({
    ...base,
    rules,
  });
}

/**
 * Central / Statutory context records.
 * Clarifies what exists nationally without assuming a universal national caregiver cash allowance.
 */
export const CENTRAL_REFERENCE_RECORDS = Object.freeze([
  buildSchemeRecord({
    id: 'central-rpwd-section-38',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Statutory Framework — Not a Cash Allowance)',
    jurisdictionType: 'central_reference',
    schemeName: 'RPwD Act, 2016 Section 38 — High Support Needs Assessment Framework',
    supportCategory: 'statutory_respite',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Ministry of Social Justice & Empowerment',
    officialSourceUrl: 'https://depwd.gov.in/',
    portalUrl: 'https://www.swavlambancard.gov.in/',
    publicationDate: '2016-12-28',
    publicationBasis: 'Enactment date of the Rights of Persons with Disabilities Act, 2016; state-level cash amounts are NOT universal.',
    effectiveDate: '2017-04-19',
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Persons with benchmark disabilities (40% or more) certified as needing intensive physical, psychological, or daily-living support. Note: Central Constant Attendant Allowance applies only to 100%-disabled service/defence pensioners, and Samagra Shiksha escort allowance applies only to school-going CWSN — neither is a universal citizen caregiver salary.',
    assessmentRequirement:
      'Assessment by a State/UT-notified Assessment Board using prescribed functional competency scoring (score 60 or above out of 100 under Central/State RPwD Rules).',
    incomeRules:
      'Statutory assessment under Section 38 has no universal central income cap; specific financial grants depend on notified National Fund guidelines or State/UT scheme orders.',
    benefitForm:
      'Statutory certification for high support; financial assistance is NOT a universal monthly national allowance and depends on State/UT orders or National Fund grants.',
    applicationAuthority: 'Notified District Social Welfare Officer / State Empowerment Authority and Medical Assessment Board.',
    renewalRoute: 'Depends on temporary vs. permanent UDID / disability certificate validity and state assessment board instructions.',
    appealRoute: 'State Commissioner for Persons with Disabilities / Chief Commissioner (CCPD) / Appellate Medical Authority.',
    plainLanguageSummary:
      'There is NO single all-India monthly caregiver salary. National law (Section 38) creates a process to assess high support needs, while monthly cash caregiver allowances depend on each State or Union Territory.',
    evidenceNote: 'Verified against DEPwD and Swavlamban UDID statutory guidance on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'central-national-trust-sahyogi-samarth',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (The National Trust — Four Covered Disabilities)',
    jurisdictionType: 'central_reference',
    schemeName: 'The National Trust — Sahyogi (Caregiver Training), Samarth (Respite Care) & Niramaya (Health Insurance)',
    supportCategory: 'statutory_respite',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    portalUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    publicationBasis: 'Ongoing statutory schemes published on the National Trust portal without a single consolidated order date printed on the overview page.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Persons with Autism, Cerebral Palsy, Mental Retardation (Intellectual Disability), and Multiple Disabilities covered under the National Trust Act, 1999.',
    assessmentRequirement:
      'Valid Disability Certificate / UDID for one of the four covered conditions; Registered Organisation (RO) enrollment and Individual Assessment Test for Samarth/Sahyogi.',
    incomeRules:
      'Samarth reserves funded seats in a 1:1 ratio for BPL/LIG families (paid seats for above-LIG); Niramaya covers eligible beneficiaries regardless of disability severity.',
    benefitForm:
      'Service & insurance support (NOT a monthly family caregiver cash allowance): caregiver training via Caregiver Cells (Sahyogi), temporary/respite group-home care (Samarth), and ₹1.0 lakh health cover (Niramaya).',
    applicationAuthority: 'Local Level Committee (LLC) / National Trust Registered Organisations (ROs) in the district.',
    renewalRoute: 'Annual Niramaya policy renewal; Samarth respite placement reviewed per Registered Organisation terms.',
    appealRoute: 'District Collector (Chairperson, Local Level Committee) or The National Trust Head Office.',
    plainLanguageSummary:
      'National Trust offers trained caregiver cells (Sahyogi), temporary respite homes (Samarth), and ₹1 lakh health cover (Niramaya) for Autism, Cerebral Palsy, Intellectual Disability, and Multiple Disabilities—not direct monthly caregiver cash.',
    evidenceNote: 'Verified from National Trust official scheme summaries on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'central-national-fund-high-support',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (DEPwD National Fund — Component 3 Need-Based Grant)',
    jurisdictionType: 'central_reference',
    schemeName: 'Financial Assistance Under the National Fund for Persons with Disabilities — Component 3 (High Support Needs)',
    supportCategory: 'high_support_grant',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Ministry of Social Justice & Empowerment',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    portalUrl: 'https://depwd.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on myScheme and DEPwD National Fund guidelines without a single circular release date printed on the scheme overview.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Indian citizens with benchmark disabilities (40% or above) assessed as having high support needs for exclusive empowerment needs not covered under regular budgetary schemes.',
    assessmentRequirement:
      'Valid Disability Certificate / UDID (40%+) plus formal High Support Needs assessment by the notified State Assessment Board.',
    incomeRules:
      'Not printed as a single universal ceiling on the checked Component 3 overview; proposals are evaluated case-by-case under National Fund norms.',
    benefitForm:
      'Need-based grant under Component 3 for exclusive high-support assistive/empowerment needs (NOT a recurring monthly family caregiver salary).',
    applicationAuthority:
      'Submit proposal in prescribed proforma (Annexure-III) with supporting documents to the Joint Secretary & CEO of the Fund, DEPwD, New Delhi.',
    renewalRoute: 'Not stated as a recurring monthly renewal; governed by grant sanction terms.',
    appealRoute: 'Department of Empowerment of Persons with Disabilities (DEPwD) / Chief Commissioner for Persons with Disabilities (CCPD).',
    plainLanguageSummary:
      'DEPwD’s National Fund (Component 3) accepts individual high-support proposals in Annexure-III for special empowerment needs assessed by a State Board—it is not an automatic monthly caregiver allowance.',
    evidenceNote: 'Verified from myScheme National Fund Component 3 summary on 2026-12-23.',
  }),
]);

/**
 * Researched State/UT records backed by official portals checked on 2026-12-23.
 * States/UTs without a researched record here are automatically represented with
 * explicit `awaiting_verification` entries so no support is ever assumed or invented.
 */
export const RESEARCHED_STATE_BENEFIT_RECORDS = Object.freeze([
  buildSchemeRecord({
    id: 'dl-high-support-financial-assistance',
    jurisdictionCode: 'DL',
    jurisdictionName: 'Delhi',
    jurisdictionType: 'ut',
    schemeName: 'Financial Assistance Scheme for Persons with Benchmark Disabilities having High Support Needs',
    supportCategory: 'high_support_grant',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Department of Social Welfare, Government of NCT of Delhi',
    officialSourceUrl: 'https://socialwelfare.delhi.gov.in/',
    portalUrl: 'https://edistrict.delhigovt.nic.in/',
    publicationDate: null,
    publicationBasis: 'Published on the Department of Social Welfare, Govt. of NCT of Delhi portal; exact circular date not printed directly on the checked overview summary.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Bona fide residents of NCT of Delhi for at least 5 years with a permanent benchmark disability (40% or more) assessed as requiring high support; applicant must not be a regular government employee.',
    assessmentRequirement:
      'Permanent Disability Certificate / UDID (40%+) plus High Support Needs assessment report (score 60–100) from the designated district Assessment Board.',
    incomeRules: 'Annual family income from all sources must not exceed ₹1,00,000.',
    benefitForm:
      '₹6,000 per month direct cash transfer (DBT to Aadhaar-linked single-operated bank account) for caregiver support, therapy, counselling, medical care, or assistive aids, in addition to standard Delhi disability pension.',
    applicationAuthority: 'Delhi e-District portal (edistrict.delhigovt.nic.in) / District Social Welfare Officer (Department of Social Welfare, GNCTD).',
    renewalRoute: 'Periodic verification / life and residency compliance as notified by Department of Social Welfare, GNCTD (exact interval not stated on checked overview page).',
    appealRoute: 'Appellate Authority / State Commissioner for Persons with Disabilities, Delhi (or District Social Welfare grievance channel).',
    plainLanguageSummary:
      'Delhi gives ₹6,000 per month to residents with 40%+ permanent disability who score 60–100 on a high-support assessment and have family income up to ₹1 lakh/year, to help pay for caregivers and therapies.',
    evidenceNote: 'Re-verified against socialwelfare.delhi.gov.in and Delhi e-District guidance on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'kl-aswasakiranam',
    jurisdictionCode: 'KL',
    jurisdictionName: 'Kerala',
    jurisdictionType: 'state',
    schemeName: 'Aswasakiranam Caregiver Pension Scheme',
    supportCategory: 'caregiver_allowance',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Kerala Social Security Mission (KSSM), Department of Social Justice, Government of Kerala',
    officialSourceUrl: 'https://www.socialsecuritymission.gov.in/',
    portalUrl: 'https://sjd.kerala.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on KSSM and myScheme official pages; original Government Order date not printed on checked summary page.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Permanent Kerala residents who are informal family members or relatives providing full-time home care to bedridden patients, persons with Autism/CP/Mental Retardation/Severe Mental Illness, 100% blind patients, bedridden cancer patients, old-aged bedridden patients, or brittle bone disease patients.',
    assessmentRequirement:
      'Medical Certificate attested by a competent Government Medical Officer (Govt. hospital / NRHM / Vayomithram) certifying the patient is completely bedridden or requires full-time care, with attested photograph.',
    incomeRules:
      'Applicant/patient household must belong to the Below Poverty Line (BPL) category (verified via BPL ration card or state-defined income proof).',
    benefitForm:
      '₹1,000 per month caregiver allowance (revised upward from ₹600/month), paid via DBT to the family caregiver in addition to pensions the patient receives.',
    applicationAuthority: 'Anganwadi Centre / ICDS Office / Local Governing Body / Kerala Social Security Mission (KSSM).',
    renewalRoute: 'Periodic Life Certificate attested by designated authority and submitted per KSSM schedule.',
    appealRoute: 'Executive Director, Kerala Social Security Mission / Department of Social Justice grievance portal.',
    plainLanguageSummary:
      'Kerala pays ₹1,000 per month directly to a family caregiver looking after a BPL bedridden, severely disabled, or mentally challenged person at home, even if the patient already gets a pension.',
    evidenceNote: 'Re-verified from Kerala Social Security Mission (socialsecuritymission.gov.in) and myScheme summaries on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'ga-high-support-scheme',
    jurisdictionCode: 'GA',
    jurisdictionName: 'Goa',
    jurisdictionType: 'state',
    schemeName: 'Scheme for Persons with Benchmark Disability Requiring High Support',
    supportCategory: 'high_support_grant',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Department for Empowerment of Persons with Disabilities, Government of Goa',
    officialSourceUrl: 'https://www.myscheme.gov.in/',
    portalUrl: 'https://socialwelfare.goa.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on official myScheme / DEPwD / Goa Department for Empowerment of Persons with Disabilities summaries; exact notification date not printed on checked summary.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Bona fide residents of Goa (by birth, marriage, or continuous domicile of at least 15 years) with certified benchmark disability requiring high support under Section 38, and not receiving identical aid elsewhere.',
    assessmentRequirement:
      'High Support Need Certificate issued by the notified Medical Board under Section 38 (designated Goa government medical institutions such as GMC, IPHB, or District Hospitals).',
    incomeRules: 'Economically Weaker Section (EWS) category per Central/State norms (annual family income under ₹8,00,000); self-declaration of no duplicate financial assistance for the same purpose.',
    benefitForm:
      '₹40,000 one-time financial grant (re-application once every 5 years per myScheme summary) usable for personal care assistance services, independent living, assistive technology, or therapies.',
    applicationAuthority:
      'Offline application in prescribed format (Annexure-A) submitted to Director, Department for Empowerment of Persons with Disabilities, Government of Goa.',
    renewalRoute: 'Re-application permitted once every 5 years subject to fresh verification of eligibility and high-support status.',
    appealRoute: 'State Commissioner for Persons with Disabilities, Goa / Director, Empowerment of Persons with Disabilities.',
    plainLanguageSummary:
      'Goa provides a ₹40,000 grant (usable once every 5 years) to EWS Goa residents (15+ years domicile) with high-support disabilities to pay for personal care assistance, therapies, or assistive equipment.',
    evidenceNote: 'Re-verified from dosje.gov.in and myScheme Goa high-support summaries on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'mn-cmst-caregiver-allowance',
    jurisdictionCode: 'MN',
    jurisdictionName: 'Manipur',
    jurisdictionType: 'state',
    schemeName: 'Chief Ministergi Shotharabasingi Tengbang (CMST) — Care-Giver Allowance / Maintenance Grant',
    supportCategory: 'caregiver_allowance',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Social Welfare Department, Government of Manipur',
    officialSourceUrl: 'https://manipur.gov.in/',
    portalUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on Manipur government (mn.gov.in / churachandpur.nic.in) and myScheme pages; specific order release date not printed on checked summary.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Manipur domicile persons with Intellectual Disabilities (all degrees; parents or legal guardians may apply) OR permanent disability of 80% or more for Mental Illness, Locomotor Disability, Multiple Sclerosis, Parkinson’s disease, Haemophilia, Thalassemia, or Sickle Cell Disease requiring constant caregiver supervision.',
    assessmentRequirement: 'Valid Disability Certificate / UDID establishing qualifying severe disability or intellectual disability.',
    incomeRules:
      'Income ceiling is not uniformly stated on checked state summary; however, persons already receiving similar pensions or benefits from State or Central Government sources are generally excluded.',
    benefitForm: '₹1,500 per month Care-Giver Allowance / Maintenance Grant via DBT.',
    applicationAuthority: 'District Social Welfare Officer (DSWO) / Child Development Project Officer (CDPO), Social Welfare Department, Manipur.',
    renewalRoute: 'Not stated on checked official summary; confirm periodic verification with DSWO.',
    appealRoute: 'Directorate of Social Welfare, Government of Manipur / State Commissioner for Persons with Disabilities.',
    plainLanguageSummary:
      'Manipur’s CMST programme gives ₹1,500 per month as a Care-Giver / Maintenance Grant for Manipur residents with intellectual disabilities or 80%+ listed severe disabilities, provided they do not already receive another similar pension.',
    evidenceNote: 'Re-verified from manipur.gov.in / mn.gov.in / churachandpur.nic.in and myScheme CMST notices on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'tn-personal-assistance-high-support',
    jurisdictionCode: 'TN',
    jurisdictionName: 'Tamil Nadu',
    jurisdictionType: 'state',
    schemeName: 'Personal Assistance Allowance to Differently Abled Persons with High Support Need',
    supportCategory: 'caregiver_allowance',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Commissionerate for Welfare of the Differently Abled, Government of Tamil Nadu',
    officialSourceUrl: 'https://scd.tn.gov.in/',
    portalUrl: 'https://www.tn.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on scd.tn.gov.in / tn.gov.in scheme portal; exact Government Order date not printed on checked overview summary.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Differently abled residents of Tamil Nadu requiring intensive personal assistance for activities of daily living (limited to a fixed statewide cap of 800 persons).',
    assessmentRequirement:
      'Recommendation Certificate issued by the notified High Support Need Assessment Board verifying high support needs.',
    incomeRules: 'No separate income ceiling printed on checked tn.gov.in / scd.tn.gov.in summary; confirm current local guidelines with DDAWO.',
    benefitForm: '₹1,000 per month Personal Assistance Allowance credited directly to the beneficiary bank account via ECS.',
    applicationAuthority:
      'District Differently Abled Welfare Officer (DDAWO) at the District Collectorate — offline application with submission receipt.',
    renewalRoute: 'Periodic verification as required by the District Differently Abled Welfare Office.',
    appealRoute:
      'Commissionerate for Welfare of the Differently Abled, No. 5, Kamarajar Salai, Chennai – 600005 (Toll-Free Helpline: 1800-425-0111, Tel: 044-28444940, Email: scd.tn@nic.in).',
    plainLanguageSummary:
      'Tamil Nadu provides ₹1,000 per month (for up to 800 beneficiaries statewide) to differently abled persons certified by a High Support Need Assessment Board to help cover daily personal assistance.',
    evidenceNote: 'Verified from tn.gov.in / scd.tn.gov.in Personal Assistance Allowance scheme summary on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'tn-maintenance-allowance-severe',
    jurisdictionCode: 'TN',
    jurisdictionName: 'Tamil Nadu',
    jurisdictionType: 'state',
    schemeName: 'Maintenance Allowance to Severely Affected Persons',
    supportCategory: 'maintenance_allowance',
    status: DIRECTORY_STATUSES.ACTIVE,
    issuingAuthority: 'Commissionerate for Welfare of the Differently Abled, Government of Tamil Nadu',
    officialSourceUrl: 'https://scd.tn.gov.in/',
    portalUrl: 'https://www.tn.gov.in/',
    publicationDate: null,
    publicationBasis: 'Published on scd.tn.gov.in and UMANG scheme directory; exact GO revision date not printed on checked overview.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'Residents of Tamil Nadu with severe disability (>75% disability, muscular dystrophy, leprosy-cured, spinal cord injury, or intellectual disability) requiring intensive maintenance support.',
    assessmentRequirement: 'National Identity Card for Differently Abled / UDID showing >75% severe disability or qualifying condition.',
    incomeRules: 'Checked official summary lists no separate strict income or age cap for the severe maintenance allowance; verify local DDAWO guidelines.',
    benefitForm:
      '₹2,000 per month maintenance allowance transferred via ECS directly to the beneficiary bank account (distinct from the ₹1,000/month Personal Assistance Allowance for High Support Need).',
    applicationAuthority: 'District Differently Abled Welfare Officer (DDAWO) — offline application.',
    renewalRoute: 'Periodic verification as required by the District Differently Abled Welfare Office.',
    appealRoute: 'State Commissioner for Welfare of the Differently Abled, Chennai (scd.tn.gov.in; Helpline: 1800-425-0111).',
    plainLanguageSummary:
      'Tamil Nadu also pays ₹2,000 per month maintenance allowance to persons with severe disabilities above 75% (in addition to its separate ₹1,000/month High Support Personal Assistance scheme). Apply through the DDAWO.',
    evidenceNote: 'Re-verified from scd.tn.gov.in and tn.gov.in scheme summaries on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'ka-carers-allowance-awaiting-order',
    jurisdictionCode: 'KA',
    jurisdictionName: 'Karnataka',
    jurisdictionType: 'state',
    schemeName: 'Karnataka Carer’s / Caregiver Allowance Programme (Official GO Rules Awaiting Direct Verification)',
    supportCategory: 'caregiver_allowance',
    status: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
    issuingAuthority: 'Department for the Empowerment of Differently Abled and Senior Citizens (DWDSC), Government of Karnataka',
    officialSourceUrl: 'https://dwdsc.karnataka.gov.in/',
    portalUrl: 'https://sevasindhu.karnataka.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Karnataka announced and launched a ₹1,000/month Carer’s Allowance (2024–25 budget, expanded in March 2025 to 7 severe disability categories), but the current official Government Order text detailing income caps, assessment rules, renewal, and appeal procedures was not directly readable on dwdsc.karnataka.gov.in during this check.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup: null,
    assessmentRequirement: null,
    incomeRules: null,
    benefitForm: null,
    applicationAuthority: null,
    renewalRoute: null,
    appealRoute: null,
    plainLanguageSummary:
      'Karnataka launched a Carer’s Allowance (reported at ₹1,000/month for unpaid caregivers of severe/high-dependency disabilities), but exact income ceilings, assessment rules, and GO dates are marked Awaiting Verification until verified directly on dwdsc.karnataka.gov.in. Ask your District Disabled Welfare Officer (DDWO).',
    evidenceNote: 'State budget/programme rollout documented, but exact official GO rules not yet directly extracted from dwdsc.karnataka.gov.in as of 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'hr-section38-no-dedicated-cash',
    jurisdictionCode: 'HR',
    jurisdictionName: 'Haryana',
    jurisdictionType: 'state',
    schemeName: 'Dedicated Caregiver / Attendant Cash Allowance (RPwD Section 38 Authority Notified)',
    supportCategory: 'none_dedicated_verified',
    status: DIRECTORY_STATUSES.UNAVAILABLE,
    issuingAuthority: 'Department of Social Justice & Empowerment, Government of Haryana',
    officialSourceUrl: 'https://socialjusticehry.gov.in/',
    portalUrl: 'https://socialjusticehry.gov.in/',
    publicationDate: null,
    publicationBasis: 'Checked state Social Justice portal and RPwD Section 38 authority notification summary on 2026-12-23.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'District Social Welfare Officers are notified to receive RPwD Section 38 high-support applications; general disability pension exists, while no separate state-wide caregiver cash allowance order was verified.',
    assessmentRequirement:
      'Assessment Board evaluation under RPwD Act Section 38 for high support needs; UDID/disability certificate for state disability pension.',
    incomeRules: null,
    benefitForm:
      'No dedicated caregiver-only monthly cash allowance verified on checked official portal. Check general Divyang pension and Section 38 support with DSWO.',
    applicationAuthority: 'District Social Welfare Officer (DSWO), Haryana.',
    renewalRoute: null,
    appealRoute: 'State Commissioner for Persons with Disabilities, Haryana.',
    plainLanguageSummary:
      'Haryana has notified District Social Welfare Officers for Section 38 high-support applications and runs a general disability pension, but no separate caregiver cash allowance order was verified in our check.',
    evidenceNote: 'Re-checked socialjusticehry.gov.in and RPwD Section 38 state notification references on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'mh-no-dedicated-caregiver-verified',
    jurisdictionCode: 'MH',
    jurisdictionName: 'Maharashtra',
    jurisdictionType: 'state',
    schemeName: 'Dedicated Caregiver / Personal Assistance Cash Allowance',
    supportCategory: 'none_dedicated_verified',
    status: DIRECTORY_STATUSES.UNAVAILABLE,
    issuingAuthority: 'Department of Social Justice and Special Assistance / Divyang Welfare Department, Government of Maharashtra',
    officialSourceUrl: 'https://sjsa.maharashtra.gov.in/',
    portalUrl: 'https://aaplesarkar.mahaonline.gov.in/',
    publicationDate: null,
    publicationBasis: 'Checked Maharashtra Social Justice portal summary on 2026-12-23; general disability pension exists, dedicated caregiver allowance not verified.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-23',
    targetGroup:
      'General monthly disability pension / Sanjay Gandhi Niradhar Anudan Yojana exist for eligible PwDs, while a separate state-wide caregiver allowance order was not found in checked sources.',
    assessmentRequirement:
      'UDID / Disability Certificate for state disability schemes; contact District Social Welfare Officer for RPwD Section 38 Assessment Board.',
    incomeRules: null,
    benefitForm:
      'Unavailable for dedicated caregiver-only allowance in checked sources (check state disability pension & National Trust Samarth/Niramaya centres).',
    applicationAuthority: 'District Social Welfare Officer / Aaple Sarkar portal.',
    renewalRoute: null,
    appealRoute: 'Commissioner for Persons with Disabilities, Maharashtra.',
    plainLanguageSummary:
      'We did not verify a separate Maharashtra caregiver cash allowance. General disability pensions exist; ask your District Social Welfare Officer about high-support assessment under Section 38.',
    evidenceNote: 'Re-checked sjsa.maharashtra.gov.in references on 2026-12-23.',
  }),
  buildSchemeRecord({
    id: 'od-high-support-awaiting-verification',
    jurisdictionCode: 'OD',
    jurisdictionName: 'Odisha',
    jurisdictionType: 'state',
    schemeName: 'Caregiver / High-Support Financial Assistance Status (Odisha)',
    supportCategory: 'unverified',
    status: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
    issuingAuthority: 'Social Security & Empowerment of Persons with Disabilities Department (SSEPD), Government of Odisha',
    officialSourceUrl: 'https://odisha.gov.in/',
    portalUrl: 'https://ssepd.odisha.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Odisha SSEPD published guidelines for Rehabilitation Centres for Persons with Benchmark Disabilities Requiring High Support Needs; a separate monthly family caregiver cash allowance order has not been verified yet.',
    effectiveDate: null,
    lastVerifiedDate: null,
    targetGroup: null,
    assessmentRequirement: null,
    incomeRules: null,
    benefitForm: null,
    applicationAuthority: null,
    renewalRoute: null,
    appealRoute: null,
    plainLanguageSummary:
      'Odisha SSEPD operates high-support rehabilitation centre guidelines and general disability pensions, but a standalone caregiver cash allowance order is not verified here yet. Confirm directly with SSEPD or your District Social Security Officer.',
    evidenceNote: 'odisha.gov.in references high-support rehabilitation centre guidelines; dedicated cash allowance order awaiting direct verification.',
  }),
  buildSchemeRecord({
    id: 'py-high-support-awaiting-verification',
    jurisdictionCode: 'PY',
    jurisdictionName: 'Puducherry',
    jurisdictionType: 'ut',
    schemeName: 'Caregiver / High-Support Financial Assistance Status (Puducherry)',
    supportCategory: 'unverified',
    status: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
    issuingAuthority: 'Directorate of Social Welfare, Government of Puducherry',
    officialSourceUrl: 'https://py.gov.in/',
    portalUrl: 'https://py.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Puducherry RPwD Rules reference attendant/day-care support and Directorate of Social Welfare administers tiered disability financial assistance; a separate caregiver-only allowance order is not yet verified.',
    effectiveDate: null,
    lastVerifiedDate: null,
    targetGroup: null,
    assessmentRequirement: null,
    incomeRules: null,
    benefitForm: null,
    applicationAuthority: null,
    renewalRoute: null,
    appealRoute: null,
    plainLanguageSummary:
      'Puducherry administers tiered disability financial assistance and RPwD Rules referencing attendant/day-care frameworks, while a standalone caregiver allowance order remains unverified. Confirm with the Directorate of Social Welfare, Puducherry.',
    evidenceNote: 'py.gov.in Puducherry RPwD Rules and tiered disability financial assistance referenced; caregiver-specific cash order awaiting verification.',
  }),
]);

/**
 * Generates the complete, deterministic directory of all 36 States/UTs plus Central reference records.
 * Supports multiple verified schemes per State/UT (e.g., Tamil Nadu Personal Assistance + Maintenance Allowance),
 * while any State/UT without a researched entry receives an explicit `awaiting_verification` record
 * so missing data is always transparent and never inferred.
 */
export function buildFullJurisdictionDataset() {
  const byCode = new Map();
  for (const record of RESEARCHED_STATE_BENEFIT_RECORDS) {
    if (!byCode.has(record.jurisdictionCode)) {
      byCode.set(record.jurisdictionCode, []);
    }
    byCode.get(record.jurisdictionCode).push(record);
  }

  const stateRecords = INDIA_STATES_AND_UTS.flatMap((place) => {
    const existing = byCode.get(place.code);
    if (existing && existing.length > 0) return existing;

    return [
      buildSchemeRecord({
        id: `${place.code.toLowerCase()}-unverified`,
        jurisdictionCode: place.code,
        jurisdictionName: place.name,
        jurisdictionType: place.type,
        schemeName: `Caregiver / High-Support Benefit Status (${place.name})`,
        supportCategory: 'unverified',
        status: DIRECTORY_STATUSES.AWAITING_VERIFICATION,
        issuingAuthority: `State/UT Social Welfare / Empowerment of Persons with Disabilities Department (${place.name})`,
        officialSourceUrl: 'https://www.swavlambancard.gov.in/',
        portalUrl: 'https://depwd.gov.in/',
        publicationDate: null,
        publicationBasis: 'Not found / unverified: no state-specific caregiver or high-support order has been verified in this directory yet.',
        effectiveDate: null,
        lastVerifiedDate: null,
        targetGroup: null,
        assessmentRequirement: null,
        incomeRules: null,
        benefitForm: null,
        applicationAuthority: null,
        renewalRoute: null,
        appealRoute: null,
        plainLanguageSummary:
          `No official state-level caregiver allowance or personal assistance order was found or verified for ${place.name} yet. Do not assume a scheme exists or does not exist—check with your District Social Welfare Officer and the Swavlamban UDID portal.`,
        evidenceNote: 'Not found / awaiting official state gazette or department order verification.',
      }),
    ];
  });

  return Object.freeze([...CENTRAL_REFERENCE_RECORDS, ...stateRecords]);
}

export const CAREGIVER_BENEFITS_RECORDS = buildFullJurisdictionDataset();
