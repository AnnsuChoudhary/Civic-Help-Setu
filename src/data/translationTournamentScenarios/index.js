import showCauseHearingTranslation from './show-cause-hearing-translation.js';
import welfareKycExemptionTranslation from './welfare-kyc-exemption-translation.js';
import waterAdvisoryReliefTranslation from './water-advisory-relief-translation.js';

export const TRANSLATION_HAZARD_TYPES = Object.freeze({
  modal_deadline_shift: {
    id: 'modal_deadline_shift',
    label: 'Modal & Deadline Shift',
    plainLabel: 'Changed Rights & Dates',
    description:
      'Machine translation converts permissive hearing rights ("may show cause") into mandatory eviction orders and shifts statutory date anchors.',
  },
  exemption_negation_drop: {
    id: 'exemption_negation_drop',
    label: 'Exemption & Negation Drop',
    plainLabel: 'Missing Exemptions',
    description:
      'Machine translation drops protective exemptions or turns optional verification alternatives into strict mandatory hurdles.',
  },
  safety_condition_inversion: {
    id: 'safety_condition_inversion',
    label: 'Safety & Condition Inversion',
    plainLabel: 'Inverted Safety Warnings',
    description:
      'Machine translation drops a critical negation or conditional qualifier in a public health or relief notice, creating physical or financial risk.',
  },
});

export const LEVEL_METADATA = Object.freeze({
  foundational: {
    id: 'foundational',
    label: 'Level 1 · Foundational',
    description: 'Spot shifted modals ("may" vs. "must") and anchor-date errors in a municipal notice.',
  },
  intermediate: {
    id: 'intermediate',
    label: 'Level 2 · Intermediate',
    description: 'Detect dropped exemptions and false ID/biometric mandates in a welfare circular.',
  },
  advanced: {
    id: 'advanced',
    label: 'Level 3 · Advanced',
    description: 'Catch inverted health negations, dropped conditions, and distorted appeal venues.',
  },
});

export const CLAUSE_RISK_LABELS = Object.freeze({
  high_ambiguity: 'Dangerous Ambiguity',
  critical_inversion: 'Critical Meaning Inversion',
  accurate: 'Aligned Translation',
});

export const HAZARD_CATEGORY_LABELS = Object.freeze({
  modal_shift: 'Modal Shift (May -> Must)',
  deadline_distortion: 'Deadline Anchor Distortion',
  negation_drop: 'Dropped Negation / Exemption',
  false_obligation: 'False Mandatory Requirement',
  scope_narrowing: 'Authority / Scope Distortion',
  none: 'No Meaning Loss',
});

export const TRANSLATION_TOURNAMENT_SCENARIOS = [
  showCauseHearingTranslation,
  welfareKycExemptionTranslation,
  waterAdvisoryReliefTranslation,
];

export default TRANSLATION_TOURNAMENT_SCENARIOS;
