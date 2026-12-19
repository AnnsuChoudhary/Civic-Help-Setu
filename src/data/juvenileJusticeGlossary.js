/**
 * @file juvenileJusticeGlossary.js
 * @description Contextual glossary for the Juvenile Justice Rehabilitation and
 * Aftercare Entitlement Pathway. Defines key terms in plain language,
 * clarifies legal terminology, and separates official definitions from
 * user‑submitted observations.
 * 
 * All definitions are sourced from the Juvenile Justice (Care and Protection of Children) Act, 2015,
 * associated rules, or official government gazettes. No legal conclusions are inferred.
 */

/**
 * Key statutory terms from the JJ Act, 2015.
 * Each entry includes the official definition, plain‑language explanation,
 * and the relevant section reference.
 */
/** @typedef {Object} JJTerm */
/** @property {string} officialDefinition - The official legal definition */
/** @property {string} plainLanguage - Plain-language explanation */
/** @property {string} section - The JJ Act section reference */
/** @property {string} source - The source act/notification */

/** @type {Record<string, JJTerm>} */
export const JJ_TERMS = {
  CHILD: {
    officialDefinition:
      'A person who has not completed eighteen years of age, and includes a child with disabilities (Section 2(b) of the JJ Act, 2015).',
    plainLanguage:
      'Any person below 18 years of the age. This applies regardless of gender, religion, or social background.',
    section: 'Section 2(b)',
    source: 'Juvenile Justice Act, 2015',
  },

  CHILD_IN_NEED_OF_CARE_AND_PROTECTION: {
    officialDefinition:
      'A child who is without any family, or who is found working in violation of labour law, or who is abused, neglected, or abandoned, or who is missing, or who is affected by armed conflict or natural disaster, or who is at risk of being so (Section 2(d) of the JJ Act, 2015).',
    plainLanguage:
      'A child who needs government protection and care because they are alone, in danger, or cannot be looked after by their family. The State steps in to ensure their safety and well‑being.',
    section: 'Section 2(d)',
    source: 'Juvenile Justice Act, 2015',
  },

  CHILD_IN_CONFLICT_WITH_LAW: {
    officialDefinition:
      'A child who is alleged to have committed an offence (Section 2(l) of the JJ Act, 2015).',
    plainLanguage:
      'A child who is suspected or accused of having done something the law calls an offence. The juvenile justice system treats such children differently from adults.',
    section: 'Section 2(l)',
    source: 'Juvenile Justice Act, 2015',
  },

  JUVENILE_JUSTICE_BOARD: {
    officialDefinition:
      'A Board constituted under Section 4 to deal with children in conflict with law (Section 4 of the JJ Act, 2015).',
    plainLanguage:
      'A special court-like body that handles cases involving children who are accused of committing offences. It has the power to decide whether a case stays within the juvenile justice system or is transferred to a regular court.',
    section: 'Section 4',
    source: 'Juvenile Justice Act, 2015',
  },

  CHILD_WELFARE_COMMITTEE: {
    officialDefinition:
      'A Committee constituted under Section 27 to deal with children in need of care and protection (Section 27 of the JJ Act, 2015).',
    plainLanguage:
      'A committee that looks after children who are abandoned, neglected, or have no one to care for them. They decide on the child\'s placement in a Children\'s Home or foster care.',
    section: 'Section 27',
    source: 'Juvenile Justice Act, 2015',
  },

  REHABILITATION: {
    officialDefinition:
      'The process of social reintegration of a child through education, skill training, counselling, and follow‑up (Section 39 of the JJ Act, 2015).',
    plainLanguage:
      'Helping a child get back on track after they have been in conflict with the law or needed care. This includes schooling, job training, counselling, and support to rejoin society.',
    section: 'Section 39',
    source: 'Juvenile Justice Act, 2015',
  },

  AFTERCARE: {
    officialDefinition:
      'Support provided to a child after leaving institutional care, for a period of up to one year from the date of discharge or release (Section 46 of the JJ Act, 2015).',
    plainLanguage:
      'After a child leaves a Children\'s Home or special home, the government provides support for up to one year. This help covers education, finding a job, getting a place to live, and staying out of trouble.',
    section: 'Section 46',
    source: 'Juvenile Justice Act, 2015',
  },

  SPECIAL_HOME: {
    officialDefinition:
      'A home established under Section 35 for the reception and rehabilitation of children in conflict with law (Section 35 of the JJ Act, 2015).',
    plainLanguage:
      'A secure facility where children who are in conflict with law are kept for their rehabilitation. It is different from a regular children\'s home – it has more structured programmes for skill training and behaviour change.',
    section: 'Section 35',
    source: 'Juvenile Justice Act, 2015',
  },

  CHILDREN_HOME: {
    officialDefinition:
      'A home established under Section 34 for the reception and rehabilitation of children in need of care and protection (Section 34 of the JJ Act, 2015).',
    plainLanguage:
      'A government‑run home where children who have no safe family environment live while their situation is assessed and resolved. They receive education, food, and counselling.',
    section: 'Section 34',
    source: 'Juvenile Justice Act, 2015',
  },

  PRELIMINARY_ASSESSMENT: {
    officialDefinition:
      'An assessment by the Board to determine whether a child aged 16‑18 alleged to have committed a serious offence should be tried as an adult (Section 15 of the JJ Act, 2015).',
    plainLanguage:
      'When a teenager (16‑18 years) is accused of a serious crime, the Juvenile Justice Board evaluates their mental and physical capacity and the circumstances to decide if they should be treated as an adult in court or remain in the juvenile system.',
    section: 'Section 15',
    source: 'Juvenile Justice Act, 2015',
  },

  MEDIATION: {
    officialDefinition:
      'Voluntary dispute resolution process available to children in conflict with law, as an alternative to trial (Section 19 of the JJ Act, 2015).',
    plainLanguage:
      'A process where a neutral person helps the child and victim reach a mutually acceptable solution instead of going to trial. This is encouraged for less serious offences.',
    section: 'Section 19',
    source: 'Juvenile Justice Act, 2015',
  },

  REintegrATION: {
    officialDefinition:
      'The process of restoring a child to their family and community with appropriate support (Section 45 of the JJ Act, 2015).',
    plainLanguage:
      'Helping a child go back home and rejoin their community after rehabilitation. This includes family counselling, community support, and follow‑up by the Committee or Board.',
    section: 'Section 45',
    source: 'Juvenile Justice Act, 2015',
  },
};

/**
 * Glossary of service‑related terms used in the journey templates.
 */
/** @typedef {Object} JJServiceTerm */
/** @property {string} plainLanguage - Plain-language explanation of the service term */

/** @type {Record<string, JJServiceTerm>} */
export const JJ_SERVICE_TERMS = {
  COUNSELLING: {
    plainLanguage:
      'Professional talking therapy to help a child deal with trauma, anger, substance use, or other emotional challenges. Provided by trained counsellors in Children\'s Homes, Special Homes, or external clinics.',
  },

  VOCATIONAL_TRAINING: {
    plainLanguage:
      'Job‑related skill courses (e.g., plumbing, computer basics, carpentry, agriculture) that prepare a child for employment after rehabilitation. May be offered by the government, NGOs, or private providers empanelled by the State.',
  },

  BRIDGE_COURSE: {
    plainLanguage:
      'A short‑term academic programme that helps a child catch up on missed schooling so they can rejoin the regular school system at the appropriate class level.',
  },

  INCOME_CERTIFICATE: {
    plainLanguage:
      'A document issued by the Tehsildar or revenue department certifying a family\'s annual income. Required for scholarships, fee waivers, and many state welfare schemes.',
  },

  AADHAAR: {
    plainLanguage:
      'The 12‑digit unique identity number issued by UIDAI. Needed for almost all government services, including school admission, scholarships, and bank accounts.',
  },

  BIRTH_CERTIFICATE: {
    plainLanguage:
      'An official document recording a child\'s date and place of birth. Essential for proving age in juvenile justice proceedings and for school enrolment.',
  },
};

/**
 * Uncertainty labels that may be applied to glossary entries or journey steps.
 * These are used to clearly separate official data from user‑submitted observations.
 */
/** @enum {string} */
export const UNCERTAINTY_LABELS = {
  VERIFIED: 'verified',       // Officially verified from gazette/circular
  UNVERIFIED: 'unverified',  // Not yet verified by Civic Help Setu
  STATE_VARIANT: 'stateVariant', // Known to vary by state/UT
  PENDING: 'pending',        // Gazette/rule pending update
  USER_OBSERVATION: 'userObservation', // User‑submitted, not official
};