import wardCommunityHall from './ward-community-hall-deed-split.js';
import dispensaryAnnex from './dispensary-annex-handover-gap.js';
import heritageMarket from './heritage-market-easement-conflict.js';

export const ASSET_MYSTERY_DOMAINS = Object.freeze({
  land_building: {
    id: 'land_building',
    label: 'Land & Building Linkage',
    plainLabel: 'Land & Building Match',
  },
  handover_maintenance: {
    id: 'handover_maintenance',
    label: 'Handover & Maintenance Drift',
    plainLabel: 'Handover & Repair Gaps',
  },
  multi_agency_easement: {
    id: 'multi_agency_easement',
    label: 'Multi-Agency Easement Conflict',
    plainLabel: 'Multi-Office Land Conflict',
  },
});

export const RECORD_TYPE_LABELS = Object.freeze({
  land_deed: {
    label: 'Land Deed / Khata',
    plainLabel: 'Land Record',
  },
  building_card: {
    label: 'Building Asset Card',
    plainLabel: 'Building Card',
  },
  handover_note: {
    label: 'Handover Note',
    plainLabel: 'Handover Paper',
  },
  maintenance_register: {
    label: 'Maintenance Register',
    plainLabel: 'Repair Register',
  },
});

export const PUBLIC_ASSET_SCENARIOS = [
  wardCommunityHall,
  dispensaryAnnex,
  heritageMarket,
];

export default PUBLIC_ASSET_SCENARIOS;
