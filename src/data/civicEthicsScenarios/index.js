/**
 * Reusable scenario schema metadata and registry for Civic Ethics Dilemma Simulator (#3559).
 *
 * All scenarios in this directory are strictly fictional/synthetic training records.
 * They never ask for or store real Aadhaar numbers, bank details, passwords, OTPs,
 * or sensitive identity documents.
 */

import { wardReliefRosterRelease } from './ward-relief-roster-release';
import { clinicAuditLeak } from './clinic-audit-leak';
import { scholarshipVerificationAppeal } from './scholarship-verification-appeal';

export const ETHICS_SCHEMA_VERSION = 1;

export const ETHICS_PRINCIPLES = {
  transparency: {
    key: 'transparency',
    label: 'Transparency',
    plainLabel: 'Being open',
    description: 'Sharing enough official information for the public to inspect decisions and spending.',
  },
  privacy: {
    key: 'privacy',
    label: 'Privacy & Dignity',
    plainLabel: 'Protecting privacy',
    description: 'Shielding personal details so people—especially vulnerable groups—are not exposed or harmed.',
  },
  publicInterest: {
    key: 'publicInterest',
    label: 'Public Interest',
    plainLabel: 'Helping the public',
    description: 'Prioritising facts that serve safety, fairness, and accountability over curiosity or embarrassment.',
  },
  harmPrevention: {
    key: 'harmPrevention',
    label: 'Harm Prevention',
    plainLabel: 'Preventing harm',
    description: 'Avoiding disclosures that could trigger retaliation, stigma, stalking, or loss of vital services.',
  },
};

export const ETHICS_PRINCIPLE_KEYS = Object.keys(ETHICS_PRINCIPLES);

export const REDACTION_ACTIONS = {
  publish: {
    key: 'publish',
    label: 'Publish as-is',
    plainLabel: 'Show',
    description: 'Release the field unchanged because it carries clear public-interest value and low personal risk.',
  },
  redact: {
    key: 'redact',
    label: 'Redact completely',
    plainLabel: 'Hide',
    description: 'Remove the value entirely and replace it with a neutral marker explaining why it was withheld.',
  },
  aggregate: {
    key: 'aggregate',
    label: 'Aggregate into totals',
    plainLabel: 'Combine into totals',
    description: 'Replace individual rows with ward- or group-level counts so trends stay visible without identifying people.',
  },
  pseudonymize: {
    key: 'pseudonymize',
    label: 'Replace with reference code',
    plainLabel: 'Use a case code',
    description: 'Swap a personal name for a non-identifying synthetic code so reviewers can track consistency safely.',
  },
};

export const REDACTION_ACTION_KEYS = Object.keys(REDACTION_ACTIONS);

export const ETHICS_DOMAIN_LABELS = {
  'public-records': 'Public Records & Relief',
  'health-audit': 'Health & Accountability',
  'education-grievance': 'Education & Appeals',
};

export const ETHICS_SCENARIOS = [
  wardReliefRosterRelease,
  clinicAuditLeak,
  scholarshipVerificationAppeal,
];

export default ETHICS_SCENARIOS;
