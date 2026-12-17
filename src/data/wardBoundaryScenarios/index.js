import { suryanagarWardSplit } from './suryanagar-ward-split';
import { kaveripuramWardMerger } from './kaveripuram-ward-merger';
import { devgarhRiverfrontAnnexation } from './devgarh-riverfront-annexation';

export const LEVEL_CATALOG = [
  {
    id: 'level1',
    label: 'Level 1 · Introductory',
    plainLabel: 'Level 1 · Starter',
    description: 'Single-ward split with clear verified rules across all 4 service pillars.',
  },
  {
    id: 'level2',
    label: 'Level 2 · Intermediate',
    plainLabel: 'Level 2 · Medium',
    description: 'Tri-ward merger featuring draft/unverified notices, stale rules, and border streets.',
  },
  {
    id: 'level3',
    label: 'Level 3 · Advanced',
    plainLabel: 'Level 3 · Advanced',
    description: 'Peri-urban annexation across a physical river barrier and dual grievance portals.',
  },
];

export const WARD_BOUNDARY_SCENARIOS = [
  suryanagarWardSplit,
  kaveripuramWardMerger,
  devgarhRiverfrontAnnexation,
];

export default WARD_BOUNDARY_SCENARIOS;
