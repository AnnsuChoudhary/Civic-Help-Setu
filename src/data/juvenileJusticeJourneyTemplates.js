/**
 * @file juvenileJusticeJourneyTemplates.js
 * @description Plain-language, step-by-step user journeys for the Juvenile Justice
 * Rehabilitation and Aftercare Entitlement Pathway.
 * Maps life-event milestones to curated service links, timeframes, rationales,
 * official verified sources, and regional portability rules.
 * 
 * @see https://en.wikipedia.org/wiki/Juvenile_Justice_(Care_and_Protection_of_Children)_Act,_2015
 * @see https://www.wcd.nic.in/jj-act
 */

import { AUTHORITY_LEVEL } from './juvenileJusticeAuthorityData.js';

/**
 * Supported regions for the juvenile justice pathway.
 * States where the journey tasks are applicable have `isVerified: true`.
 * States with pending gazette alignment are `isVerified: false`.
 */
/** @type {{code: string, name: string, isVerified: boolean, unverifiedReason?: string}[]} */
export const SUPPORTED_REGIONS = [
  { code: 'all', name: 'All India (National Baseline)', isVerified: true },
  { code: 'delhi', name: 'Delhi (NCT)', isVerified: true },
  { code: 'maharashtra', name: 'Maharashtra', isVerified: true },
  { code: 'karnataka', name: 'Karnataka', isVerified: true },
  { code: 'tamil-nadu', name: 'Tamil Nadu', isVerified: true },
  { code: 'uttar-pradesh', name: 'Uttar Pradesh', isVerified: true },
  { code: 'west-bengal', name: 'West Bengal', isVerified: false, unverifiedReason: 'State gazette rules pending alignment.' },
  { code: 'telangana', name: 'Telangana', isVerified: false, unverifiedReason: 'Local municipal circulars not yet ingested.' },
];

/**
 * Category constants for journey tasks.
 */
/** @enum {string} */
export const JJ_CATEGORY = {
  REHABILITATION: 'rehabilitation',
  AFTERCARE: 'aftercare',
  EDUCATION: 'education',
  LIVELIHOOD: 'livelihood',
  HOUSING: 'housing',
};

/**
 * Main journey: 'rehabilitation-and-aftercare'
 * A juvenile (child in conflict with law or child in need of care and protection)
 * transitions through rehabilitation, aftercare, education, livelihood, and housing support.
 */
/** @typedef {Object} JourneyTask */
/** @typedef {Object} JourneySource */

/** @type {Object.<string, JourneyTask>} */
export const JUVENILE_JUSTICE_REHABILITATION_AFTERCARE = {
  id: 'juvenile-justice-rehabilitation-aftercare',
  title: 'Juvenile Justice Rehabilitation and Aftercare Entitlement Pathway',
  shortDescription:
    'Step-by-step roadmap for youth transitioning from juvenile justice custody or care to rehabilitation, aftercare support, education, livelihood, and housing.',
  category: 'Youth & Social Welfare',
  icon: '👶',
  totalEstimatedDays: 180,
  scopeNotice:
    'Civic Help Setu does not submit applications or change government records on your behalf. All updates must be completed through official department portals. This journey supports understanding of entitlements and navigation of statutory services.',
  tasks: [
    {
      id: 'task-jj-intake-assessment',
      title: 'Initial Assessment and CWC/JJB Interaction',
      serviceId: 'juvenile-justice-intake',
      stage: 'immediate',
      timeframe: 'Within 24 hours of apprehension or production before Board',
      rationale:
        'Upon being produced before the Juvenile Justice Board (JJB) or Child Welfare Committee (CWC), the first step is to ensure a proper preliminary assessment is conducted under Section 15 of the JJ Act, 2015. This determines whether the child is in conflict with law or in need of care and protection.',
      officialSource: {
        name: 'Juvenile Justice (Care and Protection of Children) Act, 2015',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-children-need-care',
      title: 'Determine Status: Child in Need of Care and Protection (CNCP)',
      serviceId: 'child-welfare-committee',
      stage: 'immediate',
      timeframe: 'Within 3 days of assessment',
      rationale:
        'If the child is found to be in need of care and protection (Section 2(d) of the JJ Act), the CWC assumes responsibility. If the child is in conflict with law, the JJB takes over. This distinction determines the entire subsequent pathway.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 2 and Section 15',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-children-conflict',
      title: 'Preliminary Assessment and Transfer (if applicable)',
      serviceId: 'juvenile-justice-board',
      stage: 'immediate',
      timeframe: 'Within 3 months for serious offences',
      rationale:
        'For children aged 16-18 alleged to have committed serious offences, the JJB conducts a preliminary assessment to determine whether the case should be transferred to a Children\'s Court for trial as an adult, or retained within the juvenile justice system. This is a critical juncture that defines the pathway.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 15',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-rehabilitation-plan',
      title: 'Rehabilitation Plan Preparation',
      serviceId: 'rehabilitation-plan',
      stage: 'short-term',
      timeframe: 'Within 2 weeks of assessment',
      rationale:
        'A personalized rehabilitation plan is prepared by the JJB/CWC in consultation with the child, family, and relevant experts. The plan addresses education, skill training, counselling, and reintegration. This is the core of the rehabilitation process under the JJ Act.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 39',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-shelter-home',
      title: 'Admission to Shelter Home or Specialised Adoption Agency',
      serviceId: 'shelter-home',
      stage: 'short-term',
      timeframe: 'Immediate if no safe family environment',
      rationale:
        'If the child has no safe family environment, they are placed in a Children\'s Home or Shelter Home run by the State Government or a registered voluntary organisation. For children in conflict with law, the placement is in a Special Home.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 29',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-counselling',
      title: 'Psychological and Social Counselling',
      serviceId: 'counselling-service',
      stage: 'short-term',
      timeframe: 'Ongoing throughout rehabilitation',
      rationale:
        'Every child in the juvenile justice system is entitled to regular psychological and social counselling to address trauma, substance abuse, or behavioural issues. Counselling is also extended to the family for reintegration support.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 39',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-skill-training',
      title: 'Vocational Skill Training and Livelihood Support',
      serviceId: 'skill-training',
      stage: 'medium-term',
      timeframe: '3 months to 1 year',
      rationale:
        'The rehabilitation plan may include vocational skill training aligned with the child\'s interests and aptitudes. This enhances livelihood prospects post-rehabilitation. schemes such as the National Skill Development Mission may provide funding support.',
      officialSource: {
        name: 'Ministry of Skill Development and Entrepreneurship',
        url: 'https://www.skillindia.gov.in',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.LIVELIHOOD,
    },
    {
      id: 'task-jj-education-enrolment',
      title: 'Education Enrolment and Continuity',
      serviceId: 'education-enrolment',
      stage: 'medium-term',
      timeframe: 'Immediate - before or during rehabilitation',
      rationale:
        'Every child has a right to education under Article 21A of the Constitution and the Right of Children to Free and Compulsory Education Act, 2009. The rehabilitation plan must ensure school enrolment or bridge course admission is maintained during and after rehabilitation.',
      officialSource: {
        name: 'Right of Children to Free and Compulsory Education Act, 2009',
        url: 'https://www.education.gov.in',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.EDUCATION,
    },
    {
      id: 'task-jj-scholarship-application',
      title: 'Scholarship and Financial Aid Application',
      serviceId: 'scholarship-application',
      stage: 'medium-term',
      timeframe: 'Before academic session each year',
      rationale:
        'Children in the juvenile justice system are eligible for central and state scholarships for marginalised groups. The National Scholarship Portal (NSP) and state-specific schemes provide fee waivers, stipends, and financial aid for school and college education.',
      officialSource: {
        name: 'National Scholarship Portal (NSP)',
        url: 'https://scholarships.gov.in',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.EDUCATION,
    },
    {
      id: 'task-jj-aftercare-plan',
      title: 'Aftercare Plan and Support',
      serviceId: 'aftercare-plan',
      stage: 'long-term',
      timeframe: '3 months before release, ongoing for 1 year after',
      rationale:
        'Under Section 46 of the JJ Act, 2015, children approaching age 18 (or leaving institutional care) are entitled to an aftercare assessment and plan. The aftercare programme provides support for education, livelihood, housing, and social reintegration for up to 1 year after leaving care.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 46',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.AFTERCARE,
    },
    {
      id: 'task-jj-housing-support',
      title: 'Housing and Independent Living Support',
      serviceId: 'housing-support',
      stage: 'long-term',
      timeframe: 'As needed after aftercare',
      rationale:
        'Youth leaving the juvenile justice system may be eligible for state-specific housing support schemes, hostel admissions for students, or the Pradhan Mantri Awas Yojana (PMAY) if they qualify as economically weaker sections. Eligibility depends on income criteria and state rules.',
      officialSource: {
        name: 'Pradhan Mantri Awas Yojana (PMAY)',
        url: 'https://pmayg.nic.in',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.HOUSING,
    },
    {
      id: 'task-jj-id-documentation',
      title: 'Identity and Documentation Support',
      serviceId: 'id-documentation',
      stage: 'immediate',
      timeframe: 'Within 7 days of entry into system',
      rationale:
        'Every child in the juvenile justice system must have valid identity documents (Aadhaar, birth certificate) for accessing services. Loss or lack of documentation is a common barrier. The CWC/JJB facilitates replacement or correction of documents.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 3',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
    {
      id: 'task-jj-grievance-redressal',
      title: 'Grievance Redressal and Recourse',
      serviceId: 'grievance-redressal',
      stage: 'as-needed',
      timeframe: 'As issues arise',
      rationale:
        'If at any point the child or family feels their rights are being violated, or the rehabilitation/aftercare plan is not being implemented, they can approach the JJB, CWC, or approach the State Commission for Protection of Child Rights. There is also a provision for filing petitions in the Children\'s Court.',
      officialSource: {
        name: 'Juvenile Justice Act, 2015, Section 51',
        url: 'https://wcd.nic.in/jj-act',
        verified: true,
      },
      applicableRegions: ['all'],
      category: JJ_CATEGORY.REHABILITATION,
    },
  ],
};

/**
 * Additional regional journeys for specific states.
 * These can be composed with the main journey above.
 */
/** @type {Object.<string, Object>} */
export const REGIONAL_JOURNEYS = {
  DELHI: {
    id: 'delhi-jj-rehabilitation',
    title: 'Delhi-Specific Juvenile Justice Rehabilitation Pathway',
    description:
      'Delhi-specific tasks and authority contacts for the rehabilitation and aftercare pathway.',
    category: 'Youth & Social Welfare',
    icon: '👶',
    totalEstimatedDays: 180,
    tasks: [
      {
        id: 'task-delhi-cwcc',
        title: 'Delhi Child Welfare Committee Contact',
        serviceId: 'cwc-delhi',
        stage: 'immediate',
        timeframe: 'Within 24 hours',
        rationale:
          'Delhi CWC contact details and procedures for immediate production and assessment.',
        officialSource: {
          name: 'Delhi Women and Child Development Department',
          url: 'https://delhi.gov.in/wcd',
          verified: true,
        },
        applicableRegions: ['delhi'],
      },
      {
        id: 'task-delhi-sjpu',
        title: 'Delhi Special Juvenile Police Unit',
        serviceId: 'sjpu-delhi',
        stage: 'immediate',
        timeframe: 'Within 24 hours',
        rationale:
          'Delhi SJPU procedures for reporting and initial processing.',
        officialSource: {
          name: 'Delhi Police',
          url: 'https://delhipolice.gov.in',
          verified: true,
        },
        applicableRegions: ['delhi'],
      },
    ],
    applicableRegions: ['delhi'],
  },

  MAHARASHTRA: {
    id: 'maharashtra-jj-rehabilitation',
    title: 'Maharashtra-Specific Juvenile Justice Rehabilitation Pathway',
    description:
      'Maharashtra-specific tasks and authority contacts for the rehabilitation and aftercare pathway.',
    category: 'Youth & Social Welfare',
    icon: '👶',
    totalEstimatedDays: 180,
    tasks: [
      {
        id: 'task-maha-cwcc',
        title: 'Maharashtra Child Welfare Committee Contact',
        serviceId: 'cwc-maha',
        stage: 'immediate',
        timeframe: 'Within 24 hours',
        rationale:
          'Maharashtra CWC contact details and procedures for immediate production and assessment.',
        officialSource: {
          name: 'Maharashtra Women and Child Development Department',
          url: 'https://www.maharashtra.gov.in/wcd',
          verified: true,
        },
        applicableRegions: ['maharashtra'],
      },
    ],
    applicableRegions: ['maharashtra'],
  },
};