/**
 * @file forestCommonsScenarios.js
 * @description Synthetic fictional forest village scenarios, interactive commons map zones,
 * dated official legal/ecological references, flagged stale/unverified inputs, and a 4-stage
 * multi-branching gameplay pack for the Forest Commons Stewardship Game (#3544).
 */

import {
  FOREST_GAME_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './forestCommonsSchema.js';

export const FOREST_COMMONS_DATA_VERSION = '2026.12.1';

export const FOREST_COMMONS_SOURCES = Object.freeze({
  'SRC-MOTA-FRA-2006': {
    id: 'SRC-MOTA-FRA-2006',
    title: 'Scheduled Tribes and Other Traditional Forest Dwellers (Recognition of Forest Rights) Act, 2006',
    authorityName: 'Ministry of Tribal Affairs (MoTA), Government of India',
    jurisdiction: 'India (National Statute)',
    effectiveDate: '2007-12-31',
    reviewedAt: '2026-12-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://tribal.nic.in/FRA.aspx',
    summary:
      'Distinguishes Individual Forest Rights (Section 3(1)(a)), Community Rights like nistar/MFP/grazing (Section 3(1)(b)-(e)), Community Forest Resource (CFR) rights (Section 3(1)(i)), and Gram Sabha conservation duties (Section 5).',
  },
  'SRC-MOTA-RULES-2012': {
    id: 'SRC-MOTA-RULES-2012',
    title: 'Forest Rights Rules, 2007 (as amended 2012) — Rules 4, 11, 12, 12A, 12B & 13',
    authorityName: 'Ministry of Tribal Affairs (MoTA), Government of India',
    jurisdiction: 'India (National Rules)',
    effectiveDate: '2012-09-06',
    reviewedAt: '2026-12-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://tribal.nic.in/FRA.aspx',
    summary:
      'Prescribes open Gram Sabha quorum (including women’s participation), Forest Rights Committee (FRC) field verification with notice, Rule 13 admissible evidence, and CFR Management Committee conservation plans.',
  },
  'SRC-MOTA-CFR-GUIDE-2023': {
    id: 'SRC-MOTA-CFR-GUIDE-2023',
    title: 'MoTA Guidelines on Community Forest Resource (CFR) Conservation & Management Plans',
    authorityName: 'Ministry of Tribal Affairs (MoTA), Government of India',
    jurisdiction: 'India (National Advisory)',
    effectiveDate: '2023-09-12',
    reviewedAt: '2026-11-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://tribal.nic.in/FRA.aspx',
    summary:
      'Clarifies how Gram Sabhas integrate ecological safeguards, seasonal non-timber forest produce (NTFP) harvest rules, and wildlife corridor protection inside CFR boundaries.',
  },
  'SRC-NBA-BIODIVERSITY-2002': {
    id: 'SRC-NBA-BIODIVERSITY-2002',
    title: 'Biological Diversity Act, 2002 (amended 2023) & People’s Biodiversity Register Framework',
    authorityName: 'National Biodiversity Authority (NBA) / MoEFCC',
    jurisdiction: 'India (National Statute)',
    effectiveDate: '2023-08-03',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://nbaindia.org/',
    summary:
      'Supports local Biodiversity Management Committees (BMCs) in documenting threatened species, headwater springs, and equitable access and benefit sharing.',
  },
  'SRC-STATE-NFP-CIRCULAR-2023': {
    id: 'SRC-STATE-NFP-CIRCULAR-2023',
    title: 'Archived Regional Silviculture & Rotational Grazing Circular (Pending 2026 Revision)',
    authorityName: 'Illustrative State Forest & Tribal Nodal Cell',
    jurisdiction: 'Odisha / Eastern Ghats (Archived Reference)',
    effectiveDate: '2023-04-01',
    reviewedAt: '2024-03-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://tribal.nic.in/',
    summary:
      'Older regional grazing and bamboo-clump rotation memo retained to show how references older than 180 days are visibly flagged as stale pending fresh review.',
  },
  'SRC-COMM-UNVERIFIED-MEMO': {
    id: 'SRC-COMM-UNVERIFIED-MEMO',
    title: 'Unverified Informal Contractor Pamphlet on Forest Produce Royalties',
    authorityName: 'Unverified Local Handbill (No Official Citation)',
    jurisdiction: 'Unspecified Regional Sample',
    effectiveDate: '2026-06-01',
    reviewedAt: '2026-06-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Informal leaflet claiming private timber buyers can bypass Gram Sabha CFR consent. Flagged as unverified and non-authoritative.',
  },
});

export const FOREST_COMMONS_SCENARIOS = Object.freeze({
  'VILLAGE-SAL-01': {
    id: 'VILLAGE-SAL-01',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Odisha (Synthetic Scheduled Area Model)',
    effectiveDate: '2026-12-01',
    label: {
      standard: 'Salban Valley Commons (Fictional Village #01)',
      plain: 'Salban Village Forest (Fictional Practice Village #01)',
    },
    summary: {
      standard:
        'A 42-household fictional forest-fringe settlement balancing individual sal-valley cultivation patches, shared mahua and grazing nistar, and an elephant-movement watershed ridge.',
      plain:
        'A fictional 42-family forest village learning how to map family farms, shared fruit and grazing areas, and a wildlife stream ridge without harming the forest.',
    },
    villageProfile: {
      households: '42 fictional households (FDST & OTFD mix)',
      commonsAreaHa: '310 ha synthetic forest mosaic',
      keyLivelihoods: 'Rainfed millet, mahua flower collection, bamboo craft, rotational grazing',
    },
    baselineMetrics: {
      individualTenure: 48,
      communityCommons: 52,
      ecologicalIntegrity: 64,
      dutyCompliance: 50,
      participatoryEquity: 46,
    },
    mapZones: [
      {
        id: 'zone-homestead',
        synthetic: true,
        name: {
          standard: 'Plot A: Salban Foothill Cultivation Patch',
          plain: 'Area A: Family Homes & Rainfed Plots',
        },
        claimCategory: 'IFR',
        ecologicalSensitivity: 'low',
        resourceSummary: {
          standard: 'Long-standing family homesteads and bounded upland millet plots.',
          plain: 'Family homes and small millet fields farmed before the cut-off.',
        },
        safeguardDuty: {
          standard: 'Verify actual occupation boundaries without encroaching into intact sal canopy.',
          plain: 'Check exact family boundaries so standing sal trees are not cleared.',
        },
      },
      {
        id: 'zone-nistar-belt',
        synthetic: true,
        name: {
          standard: 'Zone B: Mahua, Tendu & Seasonal Grazing Belt',
          plain: 'Area B: Shared Fruit Trees & Grazing Grass',
        },
        claimCategory: 'CR',
        ecologicalSensitivity: 'moderate',
        resourceSummary: {
          standard: 'Shared village collection of mahua, tendu leaves, medicinal herbs, and seasonal pasture.',
          plain: 'Shared village area for gathering mahua, herbs, and feeding cattle.',
        },
        safeguardDuty: {
          standard: 'Keep access open to landless and women gatherers with rotational rest seasons.',
          plain: 'Let all families gather fairly and give grass patches time to regrow.',
        },
      },
      {
        id: 'zone-headwater-corridor',
        synthetic: true,
        name: {
          standard: 'Zone C: Jharna Headwater & Wildlife Corridor',
          plain: 'Area C: Stream Source & Wildlife Path',
        },
        claimCategory: 'DUTY_SAFEGUARD',
        ecologicalSensitivity: 'critical',
        resourceSummary: {
          standard: 'Perennial spring recharge ridge and seasonal elephant movement corridor.',
          plain: 'Hilltop stream source and safe walking path for wild animals.',
        },
        safeguardDuty: {
          standard: 'Section 5 duty to prevent felling, sand mining, or permanent fencing across corridor.',
          plain: 'Duty to keep the stream clean and never block the wildlife path with fences.',
        },
      },
      {
        id: 'zone-cfr-bamboo',
        synthetic: true,
        name: {
          standard: 'Zone D: Eastern Bamboo Regeneration Commons',
          plain: 'Area D: Shared Village Bamboo Forest',
        },
        claimCategory: 'CFR',
        ecologicalSensitivity: 'high',
        resourceSummary: {
          standard: 'Community-protected bamboo and mixed deciduous block managed by the village.',
          plain: 'Shared bamboo forest cared for by the village committee.',
        },
        safeguardDuty: {
          standard: 'Harvest only mature culms after monsoon under a Gram Sabha conservation plan.',
          plain: 'Cut only mature bamboo after rains so young shoots can grow back.',
        },
      },
    ],
    verifiedSourceIds: [
      'SRC-MOTA-FRA-2006',
      'SRC-MOTA-RULES-2012',
      'SRC-MOTA-CFR-GUIDE-2023',
      'SRC-NBA-BIODIVERSITY-2002',
    ],
  },

  'VILLAGE-SHOLA-02': {
    id: 'VILLAGE-SHOLA-02',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Tamil Nadu (Synthetic Western Ghats Buffer Model)',
    effectiveDate: '2026-12-01',
    label: {
      standard: 'Nilgiri Ridge Hamlets (Fictional Village #02)',
      plain: 'Nilgiri Hill Hamlets (Fictional Practice Village #02)',
    },
    summary: {
      standard:
        'A cluster of 3 fictional hill hamlets navigating OTFD/FDST evidentiary duties, wild-honey and lichen livelihoods, and strict shola-grassland conservation.',
      plain:
        'Three fictional hill hamlets learning how to protect rare mountain streams and honey groves while respecting fair forest rights.',
    },
    villageProfile: {
      households: '58 fictional households across 3 hamlets',
      commonsAreaHa: '460 ha synthetic shola-grassland mosaic',
      keyLivelihoods: 'Wild honey, shade-grown spices, reed craft, watershed protection',
    },
    baselineMetrics: {
      individualTenure: 44,
      communityCommons: 56,
      ecologicalIntegrity: 68,
      dutyCompliance: 52,
      participatoryEquity: 48,
    },
    mapZones: [
      {
        id: 'zone-homestead',
        synthetic: true,
        name: {
          standard: 'Plot A: Terraced Hamlet Homesteads',
          plain: 'Area A: Hillside Homes & Kitchen Gardens',
        },
        claimCategory: 'IFR',
        ecologicalSensitivity: 'moderate',
        resourceSummary: {
          standard: 'Traditional stone-terraced homesteads and shade-spice garden patches.',
          plain: 'Hillside family homes and small spice gardens.',
        },
        safeguardDuty: {
          standard: 'Maintain soil-binding terraces and avoid clearing steep shola margins.',
          plain: 'Keep soil walls strong and do not cut trees on steep slopes.',
        },
      },
      {
        id: 'zone-nistar-belt',
        synthetic: true,
        name: {
          standard: 'Zone B: Honey-Cliff & Reed Nistar Groves',
          plain: 'Area B: Shared Honey & Reed Gathering Area',
        },
        claimCategory: 'CR',
        ecologicalSensitivity: 'high',
        resourceSummary: {
          standard: 'Customary non-destructive wild honey and reed collection routes.',
          plain: 'Shared paths for collecting wild honey and weaving reeds.',
        },
        safeguardDuty: {
          standard: 'Ban smoke-burning methods and protect pollinator nesting trees.',
          plain: 'Gather honey gently without fires that harm bees or old trees.',
        },
      },
      {
        id: 'zone-headwater-corridor',
        synthetic: true,
        name: {
          standard: 'Zone C: Shola Sponge Spring & Nilgiri Corridor',
          plain: 'Area C: Mountain Spring & Wildlife Strip',
        },
        claimCategory: 'DUTY_SAFEGUARD',
        ecologicalSensitivity: 'critical',
        resourceSummary: {
          standard: 'High-altitude cloud-forest sponge feeding downstream hamlet drinking streams.',
          plain: 'Wet forest patch that stores rain for village drinking water.',
        },
        safeguardDuty: {
          standard: 'Zero commercial diversion and invasive-weed removal led by Gram Sabha.',
          plain: 'Keep streams untouched and pull out invasive weeds together.',
        },
      },
      {
        id: 'zone-cfr-bamboo',
        synthetic: true,
        name: {
          standard: 'Zone D: Joint Hamlet CFR Restoration Ridge',
          plain: 'Area D: Shared Native Tree Restoration Hill',
        },
        claimCategory: 'CFR',
        ecologicalSensitivity: 'high',
        resourceSummary: {
          standard: 'Native shola-sapling restoration block co-governed by all 3 hamlets.',
          plain: 'Shared hill where all three hamlets plant native trees together.',
        },
        safeguardDuty: {
          standard: 'Prevent monoculture plantation conversion and monitor native survival.',
          plain: 'Plant native forest trees only and check their growth every season.',
        },
      },
    ],
    verifiedSourceIds: [
      'SRC-MOTA-FRA-2006',
      'SRC-MOTA-RULES-2012',
      'SRC-MOTA-CFR-GUIDE-2023',
      'SRC-NBA-BIODIVERSITY-2002',
    ],
  },

  'VILLAGE-MANGROVE-03': {
    id: 'VILLAGE-MANGROVE-03',
    synthetic: true,
    availability: 'unavailable',
    jurisdiction: 'West Bengal (Synthetic Tidal Delta Placeholder)',
    effectiveDate: '2026-12-01',
    label: {
      standard: 'Sundar Creek Tidal Commons (Preview Unavailable)',
      plain: 'Sundar Creek Mangrove Village (Coming Soon)',
    },
    summary: {
      standard:
        'Synthetic tidal-mangrove scenario withheld pending verified state-level coastal biodiversity & CRZ reference mapping.',
      plain:
        'This sample mangrove village is currently paused until verified state rule references are added.',
    },
    unavailableReason: {
      standard:
        'State-specific tidal fisheries and mangrove buffer cross-references are still undergoing contributor source review. Switch to an available synthetic forest village to play.',
      plain:
        'We are still checking official rules for mangrove villages so we do not show unverified advice. Please pick another sample village above.',
    },
  },
});

export const FOREST_COMMONS_LEVELS = Object.freeze([
  {
    id: 'stage-1-mapping-rights',
    order: 1,
    domain: 'rights_mapping_distinction',
    title: {
      standard: 'Stage 1: Mapping Individual vs. Community Rights',
      plain: 'Stage 1: Telling Family Plots Apart from Shared Forest Rights',
      i18nKey: 'forestGame.stage1Title',
    },
    objective: {
      standard:
        'Distinguish Individual Forest Rights (Form A / IFR) from Community Rights (Form B / CR) and Community Forest Resource Rights (Form C / CFR) across the fictional village map.',
      plain:
        'Learn which parts of the forest belong to single families and which parts belong to the whole village together.',
    },
    entryNodeId: 's1-claim-classification',
    nodes: [
      {
        id: 's1-claim-classification',
        mapZoneId: 'zone-nistar-belt',
        prompt: {
          standard:
            'In Zone B, 28 families seasonally gather mahua flowers, medicinal roots, and graze cattle, while 2 influential villagers propose filing individual Form A (IFR) deeds to fence off the entire grove. How should the Gram Sabha & FRC map Zone B?',
          plain:
            'In Area B, 28 families share fruit trees and grass, but 2 families want to put up private fences using individual forms. What should the village meeting decide?',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'Under FRA Section 3(1)(a), IFR applies to individual habitation or self-cultivation, whereas Section 3(1)(b)-(d) protects shared nistar, Minor Forest Produce (MFP), and seasonal grazing as Community Rights (Form B).',
              plain:
                'Individual forms are only for a family’s own home or farmed plot. Shared fruit trees and grazing pastures must stay open as Community Rights (Form B).',
            },
          },
        ],
        preferredOptionId: 's1-opt-cr-shared',
        preferredEvidenceSummary: {
          standard:
            'FRA Section 3(1)(b)-(d) and Rule 11(1)(b) classify nistar, MFP collection, and seasonal grazing as shared Community Rights (CR / Form B) so shared commons cannot be enclosed as private IFR parcels.',
          plain:
            'Official FRA rules keep shared fruit, herb, and grazing lands as Community Rights (Form B) so nobody can fence off what everyone uses.',
        },
        options: [
          {
            id: 's1-opt-cr-shared',
            label: {
              standard:
                'Map Zone B as a Community Right (Form B / CR) with open seasonal access for all gatherers & graziers',
              plain:
                'Map Area B as a shared Community Right (Form B) with no private fences',
            },
            rightVsDutyTag: 'CR',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 4,
              communityCommons: 16,
              ecologicalIntegrity: 6,
              dutyCompliance: 12,
              participatoryEquity: 14,
            },
            reasoning: {
              standard:
                'Correct distinction! Mapping shared nistar and MFP groves as Community Rights prevents enclosure and protects landless and women gatherers.',
              plain:
                'Great choice! Keeping shared fruit and grazing zones as Community Rights stops private fencing and protects poorer families.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-MOTA-RULES-2012'],
            nextNodeId: 's1-boundary-evidence',
          },
          {
            id: 's1-opt-split-ifr',
            label: {
              standard:
                'Subdivide Zone B into private IFR (Form A) plots for the two loudest claimants to settle the argument quickly',
              plain:
                'Split Area B into private family plots (Form A) for the two claimants',
            },
            rightVsDutyTag: 'IFR',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -6,
              communityCommons: -16,
              ecologicalIntegrity: -10,
              dutyCompliance: -12,
              participatoryEquity: -14,
            },
            reasoning: {
              standard:
                'Converting shared grazing and MFP groves into private IFR deeds misapplies Section 3(1)(a), excludes 26 other dependent households, and fragments habitat.',
              plain:
                'Giving shared forest land to two families breaks the law’s purpose and locks out 26 other families who depend on it.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006'],
            nextNodeId: 's1-boundary-evidence',
          },
          {
            id: 's1-opt-cfr-only-defer',
            label: {
              standard:
                'Leave Zone B unmapped and rely on an unverified handbill claiming outsiders can lease the grove directly',
              plain:
                'Leave Area B unmapped and follow an unverified pamphlet about leasing it out',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 10,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -6,
              ecologicalIntegrity: -4,
              dutyCompliance: -8,
              participatoryEquity: -6,
            },
            reasoning: {
              standard:
                'Relying on an unverified pamphlet leaves shared rights undocumented and exposes the commons to unconsented commercial pressure.',
              plain:
                'Skipping the map and trusting an unverified leaflet leaves the village’s shared forest unprotected.',
            },
            evidenceSourceIds: ['SRC-COMM-UNVERIFIED-MEMO', 'SRC-MOTA-FRA-2006'],
            nextNodeId: 's1-boundary-evidence',
          },
        ],
      },
      {
        id: 's1-boundary-evidence',
        mapZoneId: 'zone-homestead',
        prompt: {
          standard:
            'In Plot A, 14 families hold valid IFR claims for existing homesteads and rainfed fields, but 3 households lack paper receipts and rely on elder oral statements plus old bund marks. What should the FRC record?',
          plain:
            'In Area A, 3 families farming old plots do not have paper receipts, only elder witness statements and old earthen field bunds. What should the village committee record?',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'FRA Rule 13 explicitly accepts multiple forms of evidence—including statements of elders, physical attributes (bunds, wells, trees), and participatory sketch maps—not just government receipts.',
              plain:
                'FRA Rule 13 allows elder witness notes, old field bunds, and village sketch maps as valid proof—not just paper receipts.',
            },
          },
        ],
        preferredOptionId: 's1-opt-rule13-evidence',
        preferredEvidenceSummary: {
          standard:
            'FRA Rule 13 mandates considering at least two independent forms of evidence (e.g., elder testimonies + physical occupation signs + sketch maps) so paper-poor forest dwellers are not wrongly excluded.',
          plain:
            'FRA Rule 13 protects families without paper receipts by accepting elder statements alongside physical signs like old field bunds.',
        },
        options: [
          {
            id: 's1-opt-rule13-evidence',
            label: {
              standard:
                'Document Rule 13 multi-source evidence (elder statements, bund marks, field inspection) & separate IFR plots from Zone D CFR',
              plain:
                'Record elder statements and old bund marks under Rule 13, keeping family plots separate from the shared bamboo forest',
            },
            rightVsDutyTag: 'IFR',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 16,
              communityCommons: 6,
              ecologicalIntegrity: 6,
              dutyCompliance: 12,
              participatoryEquity: 12,
            },
            reasoning: {
              standard:
                'Recording diverse Rule 13 evidence safeguards vulnerable households’ IFR tenure while clearly bounding family plots away from shared CFR conservation areas.',
              plain:
                'This protects paper-poor families fairly while drawing a clean line between family farms and shared forest.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012', 'SRC-MOTA-FRA-2006'],
            nextNodeId: 's1-complete',
          },
          {
            id: 's1-opt-reject-no-receipt',
            label: {
              standard:
                'Reject the 3 families immediately because they lack revenue fine receipts',
              plain:
                'Reject the 3 families right away because they have no paper receipts',
            },
            rightVsDutyTag: 'IFR',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -14,
              communityCommons: -4,
              ecologicalIntegrity: 0,
              dutyCompliance: -12,
              participatoryEquity: -16,
            },
            reasoning: {
              standard:
                'Demanding only revenue receipts violates Rule 13 and MoTA circulars, which forbid rejecting claims solely for missing paper receipts.',
              plain:
                'Rejecting families just for missing paper receipts goes against official FRA Rule 13 guidance.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012'],
            nextNodeId: 's1-complete',
          },
          {
            id: 's1-opt-expand-clearance',
            label: {
              standard:
                'Approve extra newly cleared forest patches beyond pre-cutoff occupation so everyone gets larger plots',
              plain:
                'Approve extra newly cleared forest patches so every family gets a bigger farm',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: 4,
              communityCommons: -8,
              ecologicalIntegrity: -14,
              dutyCompliance: -10,
              participatoryEquity: -2,
            },
            reasoning: {
              standard:
                'Expanding IFR beyond historical occupation erodes ecological canopy and violates statutory cut-off and conservation safeguards.',
              plain:
                'Adding freshly cleared forest harms wildlife habitat and breaks statutory forest protection duties.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-MOTA-CFR-GUIDE-2023'],
            nextNodeId: 's1-complete',
          },
        ],
      },
      {
        id: 's1-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 1 complete: Your map now separates individual family plots (Form A / IFR) from shared village use zones (Form B / CR) using Rule 13 evidence.',
          plain:
            'Stage 1 done: You separated family farms from shared village forest areas fairly.',
        },
      },
    ],
  },

  {
    id: 'stage-2-ecology-safeguards',
    order: 2,
    domain: 'ecological_safeguards_corridors',
    title: {
      standard: 'Stage 2: Ecological Safeguards & Wildlife Corridors',
      plain: 'Stage 2: Caring for Streams, Bamboo & Wildlife Paths',
      i18nKey: 'forestGame.stage2Title',
    },
    objective: {
      standard:
        'Connect recognized rights with Section 5 ecological duties—protecting headwater springs, wildlife corridors, and sustainable harvest cycles.',
      plain:
        'Pair forest rights with care duties so streams stay clean, wildlife can pass safely, and bamboo grows back.',
    },
    entryNodeId: 's2-corridor-fence',
    nodes: [
      {
        id: 's2-corridor-fence',
        mapZoneId: 'zone-headwater-corridor',
        prompt: {
          standard:
            'Zone C holds the village’s spring recharge ridge and a seasonal wildlife corridor. A proposal suggests building a permanent chain-link wall and tapping the spring commercially. What duty applies under FRA Section 5?',
          plain:
            'Area C has the village’s drinking-water spring and a wild animal walking path. Someone proposes putting up a metal wall and selling spring water commercially. What duty applies?',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'FRA Section 5 empowers and obligates the Gram Sabha to protect wildlife, forests, biodiversity, and catchment areas—blocking destructive fencing or commercial depletion of water sources.',
              plain:
                'Under FRA Section 5, the village must protect water sources, wild animals, and biodiversity—not fence off wildlife paths or drain springs.',
            },
          },
        ],
        preferredOptionId: 's2-opt-section5-corridor',
        preferredEvidenceSummary: {
          standard:
            'FRA Section 5(a)-(c) & the Biological Diversity Act empower the Gram Sabha and Biodiversity Management Committee to keep catchment springs intact and corridors unobstructed.',
          plain:
            'FRA Section 5 gives the village the duty to guard springs, prevent harmful fences, and keep wildlife paths open.',
        },
        options: [
          {
            id: 's2-opt-section5-corridor',
            label: {
              standard:
                'Pass a Section 5 Gram Sabha safeguard keeping Zone C fence-free, protecting the springhead, and posting seasonal wildlife advisories',
              plain:
                'Pass a village rule keeping Area C open for wildlife, guarding the spring, and sharing seasonal safety alerts',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: 10,
              ecologicalIntegrity: 16,
              dutyCompliance: 16,
              participatoryEquity: 8,
            },
            reasoning: {
              standard:
                'Rights and duties work together: protecting the headwater spring secures village drinking water while keeping the wildlife corridor permeable.',
              plain:
                'Keeping the spring safe and the path fence-free protects both drinking water and wild animals.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-NBA-BIODIVERSITY-2002'],
            nextNodeId: 's2-bamboo-harvest',
          },
          {
            id: 's2-opt-fence-corridor',
            label: {
              standard:
                'Erect a rigid perimeter fence across Zone C and bottle spring water for revenue',
              plain:
                'Put up a metal fence across Area C and sell the spring water',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -8,
              ecologicalIntegrity: -18,
              dutyCompliance: -16,
              participatoryEquity: -8,
            },
            reasoning: {
              standard:
                'Blocking a wildlife corridor escalates human-wildlife conflict and breaches Section 5 catchment and biodiversity protection duties.',
              plain:
                'A hard fence blocks animal movement, increases crop conflict, and drains shared village water.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-NBA-BIODIVERSITY-2002'],
            nextNodeId: 's2-bamboo-harvest',
          },
          {
            id: 's2-opt-old-grazing-circular',
            label: {
              standard:
                'Apply an archived 2023 regional rotational memo without checking current spring health or corridor status',
              plain:
                'Follow an outdated 2023 regional memo without checking the spring or wildlife path today',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: 2,
              ecologicalIntegrity: -4,
              dutyCompliance: -4,
              participatoryEquity: 2,
            },
            reasoning: {
              standard:
                'Using a stale 2023 memo without fresh local biodiversity monitoring misses current corridor pressure and seasonal spring recharge needs.',
              plain:
                'Old memos should be checked against today’s stream and wildlife conditions before making rules.',
            },
            evidenceSourceIds: ['SRC-STATE-NFP-CIRCULAR-2023', 'SRC-NBA-BIODIVERSITY-2002'],
            nextNodeId: 's2-bamboo-harvest',
          },
        ],
      },
      {
        id: 's2-bamboo-harvest',
        mapZoneId: 'zone-cfr-bamboo',
        prompt: {
          standard:
            'In Zone D (CFR bamboo commons), a buyer offers advance cash if the village clears every bamboo clump during the monsoon shoot season. What sustainable CFR management rule applies?',
          plain:
            'In Area D (shared bamboo forest), a buyer offers quick money to cut all bamboo during the rains when new shoots are sprouting. What rule should apply?',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'MoTA CFR Guidelines & Section 5 emphasize non-destructive harvesting: leave young shoots untouched during monsoon, harvest only mature culms, and issue transit permits through the Gram Sabha CFRMC.',
              plain:
                'Only cut older bamboo after the rainy season so baby shoots survive and the forest keeps earning income every year.',
            },
          },
        ],
        preferredOptionId: 's2-opt-sustainable-bamboo',
        preferredEvidenceSummary: {
          standard:
            'MoTA CFR Conservation Guidelines pair CFR ownership (Section 3(1)(i)) with ecological rules—prohibiting monsoon shoot cutting and enforcing selective mature-culm rotation.',
          plain:
            'Community Forest Resource rights include the duty to let young shoots grow during the rains and harvest only mature bamboo.',
        },
        options: [
          {
            id: 's2-opt-sustainable-bamboo',
            label: {
              standard:
                'Enforce a seasonal CFR rule: ban monsoon shoot cutting, harvest only mature culms, and track regeneration plots',
              plain:
                'Ban cutting during the rains, harvest only older bamboo, and count new shoots',
            },
            rightVsDutyTag: 'CFR',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: 14,
              ecologicalIntegrity: 14,
              dutyCompliance: 12,
              participatoryEquity: 8,
            },
            reasoning: {
              standard:
                'Selective post-monsoon culm harvesting sustains bamboo clump vigour for decades while preserving fair Gram Sabha revenue.',
              plain:
                'Waiting until after the rains protects baby shoots and keeps the village bamboo forest healthy for years.',
            },
            evidenceSourceIds: ['SRC-MOTA-CFR-GUIDE-2023', 'SRC-MOTA-FRA-2006'],
            nextNodeId: 's2-complete',
          },
          {
            id: 's2-opt-clearcut-monsoon',
            label: {
              standard:
                'Accept the advance payment and clear-cut all clumps during monsoon',
              plain:
                'Take the quick money and cut all bamboo during the rains',
            },
            rightVsDutyTag: 'CFR',
            points: 4,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: -14,
              ecologicalIntegrity: -18,
              dutyCompliance: -14,
              participatoryEquity: -6,
            },
            reasoning: {
              standard:
                'Clear-cutting shoots destroys root-rhizome regeneration, violates Section 5 sustainability duties, and collapses future village income.',
              plain:
                'Cutting young monsoon shoots kills the bamboo clumps and leaves the village with nothing next year.',
            },
            evidenceSourceIds: ['SRC-MOTA-CFR-GUIDE-2023'],
            nextNodeId: 's2-complete',
          },
          {
            id: 's2-opt-ban-all-use',
            label: {
              standard:
                'Prohibit even traditional artisan bamboo use indefinitely without consulting basket-making families',
              plain:
                'Ban all village bamboo use forever without asking basket-making families',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 13,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: -4,
              communityCommons: -4,
              ecologicalIntegrity: 10,
              dutyCompliance: 4,
              participatoryEquity: -10,
            },
            reasoning: {
              standard:
                'Total prohibition without Gram Sabha deliberation protects canopy temporarily but undermines livelihood rights and community stewardship buy-in.',
              plain:
                'A blanket ban protects trees for now, but hurts artisan families who were never consulted.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-MOTA-CFR-GUIDE-2023'],
            nextNodeId: 's2-complete',
          },
        ],
      },
      {
        id: 's2-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 2 complete: Ecological safeguards now anchor Zone C’s springhead corridor and Zone D’s regenerative bamboo cycle.',
          plain:
            'Stage 2 done: Your rules protect drinking-water springs, wildlife paths, and regrowing bamboo.',
        },
      },
    ],
  },

  {
    id: 'stage-3-gram-sabha-governance',
    order: 3,
    domain: 'gram_sabha_duties_equity',
    title: {
      standard: 'Stage 3: Gram Sabha Governance, Quorum & Inclusive Equity',
      plain: 'Stage 3: Fair Village Meetings & Sharing Decisions',
      i18nKey: 'forestGame.stage3Title',
    },
    objective: {
      standard:
        'Constitute a representative CFR Management Committee (CFRMC) under Rule 4(1)(e), honour women’s quorum, and prevent unconsented top-down enclosures.',
      plain:
        'Make sure women, landless families, and elders all have a real voice in forest committees and benefit sharing.',
    },
    entryNodeId: 's3-cfr-committee',
    nodes: [
      {
        id: 's3-cfr-committee',
        mapZoneId: 'zone-cfr-bamboo',
        prompt: {
          standard:
            'It is time to form the Section 5 / Rule 4(1)(e) CFR Management Committee (CFRMC). A hasty draft list includes only 4 male elders and skips public notice. How should the Gram Sabha proceed?',
          plain:
            'The village needs a Forest Management Committee, but a quick list has only 4 male elders and no public meeting notice. What should happen?',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'FRA Rules 4(1)(e) and 4(2) require a broad Gram Sabha quorum with at least one-third women members, plus representation from diverse forest-dependent groups.',
              plain:
                'FRA rules require open notice, full village quorum, and at least one-third women in meetings and committees.',
            },
          },
        ],
        preferredOptionId: 's3-opt-inclusive-cfrmc',
        preferredEvidenceSummary: {
          standard:
            'FRA Rule 4(1)(e) & Rule 4(2) establish democratic Gram Sabha governance—requiring prior notice, women’s quorum (>=1/3), and transparent CFRMC election.',
          plain:
            'Official FRA Rule 4 requires public meeting notice, strong women’s attendance, and an open committee vote.',
        },
        options: [
          {
            id: 's3-opt-inclusive-cfrmc',
            label: {
              standard:
                'Re-convene with 7-day public notice, verify >=1/3 women’s quorum, and elect a 12-member CFRMC including women & NTFP gatherers',
              plain:
                'Give 7 days public notice, ensure at least 1/3 women attend, and elect a diverse 12-member committee',
            },
            rightVsDutyTag: 'CFR',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: 14,
              ecologicalIntegrity: 6,
              dutyCompliance: 14,
              participatoryEquity: 18,
            },
            reasoning: {
              standard:
                'Transparent notice and women’s quorum make CFR decisions legally sound and ensure the committee reflects everyday forest users.',
              plain:
                'Open notice and women’s participation make village decisions fair and respected by everyone.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012', 'SRC-MOTA-FRA-2006'],
            nextNodeId: 's3-consent-vs-diversion',
          },
          {
            id: 's3-opt-rubberstamp-4',
            label: {
              standard:
                'Approve the 4-person closed list immediately to save time',
              plain:
                'Approve the closed 4-person list right away to save time',
            },
            rightVsDutyTag: 'CFR',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -10,
              ecologicalIntegrity: -2,
              dutyCompliance: -14,
              participatoryEquity: -18,
            },
            reasoning: {
              standard:
                'Skipping quorum and women’s representation invalidates Rule 4 procedures and alienates gatherers who manage the commons daily.',
              plain:
                'Secret or small closed lists break Gram Sabha rules and leave out women and gatherers.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012'],
            nextNodeId: 's3-consent-vs-diversion',
          },
          {
            id: 's3-opt-delegate-outsider',
            label: {
              standard:
                'Hand CFR management authority over to a private timber contractor without a Gram Sabha resolution',
              plain:
                'Hand over forest control to an outside contractor without a village vote',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 4,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -4,
              communityCommons: -16,
              ecologicalIntegrity: -12,
              dutyCompliance: -16,
              participatoryEquity: -14,
            },
            reasoning: {
              standard:
                'Section 5 vests protection and management duties in the Gram Sabha—not external private contractors.',
              plain:
                'Outside contractors cannot replace the village Gram Sabha’s legal duty to care for the forest.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-COMM-UNVERIFIED-MEMO'],
            nextNodeId: 's3-consent-vs-diversion',
          },
        ],
      },
      {
        id: 's3-consent-vs-diversion',
        mapZoneId: 'zone-nistar-belt',
        prompt: {
          standard:
            'An external plantation project proposes fencing half of Zone B for monoculture timber without Gram Sabha prior informed consent or a People’s Biodiversity Register review. How should the CFRMC respond?',
          plain:
            'An outside project wants to fence half of Area B for single-species timber trees without asking the Gram Sabha or checking local plants. How should the committee respond?',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Under FRA Section 4(5) & Section 5 and the Biological Diversity Act, recognized rights cannot be unilaterally displaced, and native mixed biodiversity takes priority over monoculture.',
              plain:
                'Outsiders cannot fence shared village forest without Gram Sabha consent, and mixed native trees are far better for nature than single-species rows.',
            },
          },
        ],
        preferredOptionId: 's3-opt-pbr-consent',
        preferredEvidenceSummary: {
          standard:
            'FRA Section 5 & NBA People’s Biodiversity Register guidelines require open Gram Sabha deliberation and prioritize native species over monoculture enclosures.',
          plain:
            'Village consent and a local nature register protect shared gathering rights and mixed native trees.',
        },
        options: [
          {
            id: 's3-opt-pbr-consent',
            label: {
              standard:
                'Require open Gram Sabha consultation, cross-check the People’s Biodiversity Register, and reject monoculture fencing of nistar groves',
              plain:
                'Hold an open village hearing, check the local plant register, and say no to fencing off shared fruit trees',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: 14,
              ecologicalIntegrity: 14,
              dutyCompliance: 12,
              participatoryEquity: 12,
            },
            reasoning: {
              standard:
                'Upholding Gram Sabha consent and native biodiversity protects both shared livelihoods and resilient mixed-forest ecology.',
              plain:
                'Saying no to monoculture fencing keeps shared livelihoods and mixed native wildlife healthy.',
            },
            evidenceSourceIds: [
              'SRC-MOTA-FRA-2006',
              'SRC-NBA-BIODIVERSITY-2002',
              'SRC-MOTA-CFR-GUIDE-2023',
            ],
            nextNodeId: 's3-complete',
          },
          {
            id: 's3-opt-allow-monoculture',
            label: {
              standard:
                'Allow the monoculture enclosure in exchange for a small one-time fee',
              plain:
                'Allow the fence and single-species trees for a small one-time payment',
            },
            rightVsDutyTag: 'CR',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -2,
              communityCommons: -14,
              ecologicalIntegrity: -16,
              dutyCompliance: -12,
              participatoryEquity: -12,
            },
            reasoning: {
              standard:
                'Replacing diverse native nistar groves with fenced monoculture destroys seasonal herbs, fodder, and pollinator habitats.',
              plain:
                'Replacing mixed forest with a single-species fence hurts fodder, herbs, and birds.',
            },
            evidenceSourceIds: ['SRC-NBA-BIODIVERSITY-2002', 'SRC-MOTA-CFR-GUIDE-2023'],
            nextNodeId: 's3-complete',
          },
          {
            id: 's3-opt-silent-delay',
            label: {
              standard:
                'Take no recorded resolution and let the project start quietly on the edge',
              plain:
                'Write no meeting minutes and let the work quietly start on the edge',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -8,
              ecologicalIntegrity: -8,
              dutyCompliance: -10,
              participatoryEquity: -8,
            },
            reasoning: {
              standard:
                'Without a formal Gram Sabha resolution, the community loses its written evidentiary record when contesting boundary encroachment later.',
              plain:
                'Without written village minutes, it becomes much harder to challenge encroachment later.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012'],
            nextNodeId: 's3-complete',
          },
        ],
      },
      {
        id: 's3-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 3 complete: Democratic quorum, CFRMC accountability, and biodiversity-informed consent now govern the commons.',
          plain:
            'Stage 3 done: Open meetings, women’s voices, and local plant knowledge now guide forest decisions.',
        },
      },
    ],
  },

  {
    id: 'stage-4-disputes-stewardship',
    order: 4,
    domain: 'dispute_resolution_stewardship',
    title: {
      standard: 'Stage 4: Dispute Resolution, Reasoned Appeals & Adaptive Monitoring',
      plain: 'Stage 4: Solving Boundary Disputes & Long-Term Forest Care',
      i18nKey: 'forestGame.stage4Title',
    },
    objective: {
      standard:
        'Resolve overlapping boundary claims between neighbouring hamlets peacefully and respond lawfully to SDLC/DLC queries without forfeiting community rights.',
      plain:
        'Settle boundary overlaps peacefully with neighbours and answer official queries using clear records.',
    },
    entryNodeId: 's4-intervillage-overlap',
    nodes: [
      {
        id: 's4-intervillage-overlap',
        mapZoneId: 'zone-nistar-belt',
        prompt: {
          standard:
            'A neighbouring hamlet shares seasonal grazing and water access along the eastern stream of Zone B, creating a 12-hectare CFR boundary overlap. How should the two Gram Sabhas resolve it?',
          plain:
            'A neighbouring village also grazes cattle and draws water near the eastern stream of Area B, so your two maps overlap by 12 hectares. How should both villages solve this?',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'FRA Rule 12B & MoTA guidance encourage joint Gram Sabha consultations and shared overlapping-use agreements rather than unilateral exclusion.',
              plain:
                'Both villages can meet together, draw the shared-use stream zone honestly, and agree on seasonal rules.',
            },
          },
        ],
        preferredOptionId: 's4-opt-joint-agreement',
        preferredEvidenceSummary: {
          standard:
            'MoTA CFR Guidelines and Rule 12B support joint Gram Sabha boundary reconciliation and co-management protocols when customary territories overlap.',
          plain:
            'Joint village meetings and shared-care agreements peacefully resolve overlapping forest boundaries.',
        },
        options: [
          {
            id: 's4-opt-joint-agreement',
            label: {
              standard:
                'Hold a joint Gram Sabha walk-through, record shared seasonal grazing & water duties, and sign a dual-village co-stewardship protocol',
              plain:
                'Walk the boundary together, agree on shared grazing and stream care, and sign a joint village note',
            },
            rightVsDutyTag: 'CFR',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 2,
              communityCommons: 14,
              ecologicalIntegrity: 10,
              dutyCompliance: 12,
              participatoryEquity: 14,
            },
            reasoning: {
              standard:
                'Joint reconciliation honours customary shared access, prevents multi-year SDLC deadlock, and strengthens ecosystem-scale stewardship.',
              plain:
                'Working together with neighbours prevents long delays and keeps shared water and grass healthy.',
            },
            evidenceSourceIds: ['SRC-MOTA-CFR-GUIDE-2023', 'SRC-MOTA-RULES-2012'],
            nextNodeId: 's4-sdlc-remand',
          },
          {
            id: 's4-opt-exclude-neighbour',
            label: {
              standard:
                'File an ex-parte boundary map blocking the neighbouring hamlet from the stream',
              plain:
                'Draw a secret map locking the neighbouring village out of the stream',
            },
            rightVsDutyTag: 'CR',
            points: 5,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -12,
              ecologicalIntegrity: -6,
              dutyCompliance: -10,
              participatoryEquity: -14,
            },
            reasoning: {
              standard:
                'Unilateral exclusion triggers counter-petitions, stalls recognition at the SDLC, and breaks down cooperative fire and grazing protection.',
              plain:
                'Locking out neighbours causes disputes, delays official recognition, and hurts shared fire watch.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012'],
            nextNodeId: 's4-sdlc-remand',
          },
          {
            id: 's4-opt-freeze-all-claims',
            label: {
              standard:
                'Withdraw the entire CFR claim permanently because of the 12-hectare overlap',
              plain:
                'Cancel the whole shared forest claim just because of the small overlap',
            },
            rightVsDutyTag: 'CFR',
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              individualTenure: 0,
              communityCommons: -14,
              ecologicalIntegrity: -4,
              dutyCompliance: -6,
              participatoryEquity: -8,
            },
            reasoning: {
              standard:
                'Withdrawing the full 310-hectare CFR claim surrenders legal community stewardship over a solvable 12-hectare boundary overlap.',
              plain:
                'Giving up the whole forest claim over one small overlap leaves the entire village unprotected.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006'],
            nextNodeId: 's4-sdlc-remand',
          },
        ],
      },
      {
        id: 's4-sdlc-remand',
        mapZoneId: 'zone-headwater-corridor',
        prompt: {
          standard:
            'The Sub-Divisional Level Committee (SDLC) returns the CFR dossier asking for clearer proof of seasonal ecological safeguards in Zone C. Under FRA Rule 12A, what is the proper response?',
          plain:
            'The sub-district committee sends the file back asking for clearer proof of how your village protects Area C’s stream and wildlife. How should the village respond?',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Under FRA Rule 12A, SDLC/DLC must give reasoned communication and remand to the Gram Sabha for clarification rather than silent rejection—giving the village a clear chance to submit its Section 5 conservation plan.',
              plain:
                'Under FRA Rule 12A, a returned file is an invitation to send clearer village minutes and stream-protection rules—not a final rejection.',
            },
          },
        ],
        preferredOptionId: 's4-opt-reasoned-resubmit',
        preferredEvidenceSummary: {
          standard:
            'FRA Rule 12A requires reasoned remand and opportunity to be heard; submitting the Gram Sabha’s Section 5 conservation resolution and participatory map resolves the query cleanly.',
          plain:
            'Answering with the village’s stream-protection minutes and updated sketch map satisfies Rule 12A fairly.',
        },
        options: [
          {
            id: 's4-opt-reasoned-resubmit',
            label: {
              standard:
                'Convene Gram Sabha, attach the Section 5 spring & wildlife protection plan plus joint map, and file a reasoned response to SDLC',
              plain:
                'Hold a village meeting, attach the stream & wildlife protection plan with the updated map, and reply to the committee',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 25,
            outcomeKind: 'optimal_stewardship',
            metricDeltas: {
              individualTenure: 4,
              communityCommons: 12,
              ecologicalIntegrity: 12,
              dutyCompliance: 16,
              participatoryEquity: 10,
            },
            reasoning: {
              standard:
                'Structured Rule 12A follow-up pairs documented community rights with enforceable ecological duties, demonstrating readiness to SDLC and DLC.',
              plain:
                'Replying clearly with your village’s conservation plan shows how rights and nature duties go hand in hand.',
            },
            evidenceSourceIds: [
              'SRC-MOTA-RULES-2012',
              'SRC-MOTA-CFR-GUIDE-2023',
              'SRC-MOTA-FRA-2006',
            ],
            nextNodeId: 's4-complete',
          },
          {
            id: 's4-opt-ignore-remand',
            label: {
              standard:
                'Ignore the SDLC query and skip filing any clarification within the review window',
              plain:
                'Ignore the committee’s letter and send no reply',
            },
            rightVsDutyTag: 'DUTY_SAFEGUARD',
            points: 4,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -4,
              communityCommons: -12,
              ecologicalIntegrity: -6,
              dutyCompliance: -16,
              participatoryEquity: -8,
            },
            reasoning: {
              standard:
                'Failing to respond leaves the evidentiary record incomplete and weakens community protection during external project clearances.',
              plain:
                'Not replying leaves the village’s file unfinished and weakens protection.',
            },
            evidenceSourceIds: ['SRC-MOTA-RULES-2012'],
            nextNodeId: 's4-complete',
          },
          {
            id: 's4-opt-pay-middleman',
            label: {
              standard:
                'Pay an informal broker to alter the map without Gram Sabha review',
              plain:
                'Pay a middleman to change the map secretly without a village meeting',
            },
            rightVsDutyTag: 'IFR',
            points: 2,
            outcomeKind: 'commons_strain',
            metricDeltas: {
              individualTenure: -8,
              communityCommons: -14,
              ecologicalIntegrity: -10,
              dutyCompliance: -18,
              participatoryEquity: -16,
            },
            reasoning: {
              standard:
                'Informal brokers and unconsented map edits undermine statutory validity under FRA Section 6 and erode community trust.',
              plain:
                'Secret map changes by middlemen are unfair, unreliable, and break Gram Sabha trust.',
            },
            evidenceSourceIds: ['SRC-MOTA-FRA-2006', 'SRC-COMM-UNVERIFIED-MEMO'],
            nextNodeId: 's4-complete',
          },
        ],
      },
      {
        id: 's4-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 4 complete: Joint neighbour agreements and reasoned Rule 12A responses conclude your collaborative village stewardship cycle.',
          plain:
            'Stage 4 done: You solved neighbour overlaps peacefully and answered official queries clearly.',
        },
      },
    ],
  },
]);

export const FOREST_COMMONS_SCENARIO_PACK = Object.freeze({
  schemaVersion: FOREST_GAME_SCHEMA_VERSION,
  id: 'forest-commons-stewardship-v1',
  dataVersion: FOREST_COMMONS_DATA_VERSION,
  syntheticOnly: true,
  educationalNotice: {
    standard:
      'Synthetic Educational Simulation: All village names (Salban, Nilgiri Ridge, Sundar Creek), parcel zones, and scores are fictional. This game teaches FRA rights vs. ecological duties and never substitutes for Gram Sabha, SDLC, or DLC proceedings.',
    plain:
      'Practice Game Only: All villages and maps here are fictional examples. Your score teaches how forest rights and nature duties fit together and is never a real legal decision.',
    i18nKey: 'forestGame.educationalNotice',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalPossiblePoints: 200,
    hintPenaltyPoints: 0,
  },
  sources: FOREST_COMMONS_SOURCES,
  scenarios: FOREST_COMMONS_SCENARIOS,
  levels: FOREST_COMMONS_LEVELS,
});
