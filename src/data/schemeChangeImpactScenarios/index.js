import { nirmalJalSubsidyAmendment } from './nirmal-jal-subsidy-amendment';
import { kiranSkillStipendAmendment } from './kiran-skill-stipend-amendment';
import { suhanaSeniorPassAmendment } from './suhana-senior-pass-amendment';

export const LEVEL_CATALOG = [
  {
    id: 'level1',
    label: 'Level 1 · Core Update',
    plainLabel: 'Level 1 · Basic',
    description: 'Verified municipal amendment with clear grandfathering and document simplification.',
  },
  {
    id: 'level2',
    label: 'Level 2 · Draft & Stale',
    plainLabel: 'Level 2 · Drafts',
    description: 'Spot unverified draft addenda and >180-day stale circulars before applying changes.',
  },
  {
    id: 'level3',
    label: 'Level 3 · Complex Transition',
    plainLabel: 'Level 3 · Complex',
    description: 'Multi-rule eligibility, caregiver proxy, split deadlines, and 90-day validity bridge.',
  },
];

export const SCHEME_CHANGE_IMPACT_SCENARIOS = [
  nirmalJalSubsidyAmendment,
  kiranSkillStipendAmendment,
  suhanaSeniorPassAmendment,
];

export default SCHEME_CHANGE_IMPACT_SCENARIOS;
