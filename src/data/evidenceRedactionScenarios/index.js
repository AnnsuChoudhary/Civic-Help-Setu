import wardDrainTenderInspection from './ward-drain-tender-inspection';
import pdsGrievanceHearingMinutes from './pds-grievance-hearing-minutes';
import hospitalOxygenProcurementAudit from './hospital-oxygen-procurement-audit';
import schoolMiddayMealSafetyReport from './school-midday-meal-safety-report';

export const EVIDENCE_REDACTION_DOMAIN_LABELS = {
  municipal_works: {
    label: 'Municipal Works & RTI',
    plainLabel: 'City Drains & Repairs',
  },
  welfare_records: {
    label: 'Welfare & Ration Hearings',
    plainLabel: 'Ration Shop Hearings',
  },
  health_procurement: {
    label: 'Health Procurement & Whistleblowers',
    plainLabel: 'Hospital Supply Audits',
  },
  education_safety: {
    label: 'School Food Safety',
    plainLabel: 'School Meal Safety',
  },
};

export const EVIDENCE_REDACTION_SCENARIOS = [
  wardDrainTenderInspection,
  pdsGrievanceHearingMinutes,
  hospitalOxygenProcurementAudit,
  schoolMiddayMealSafetyReport,
];

export default EVIDENCE_REDACTION_SCENARIOS;
