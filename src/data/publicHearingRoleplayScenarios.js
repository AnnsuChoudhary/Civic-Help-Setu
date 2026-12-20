/**
 * @file publicHearingRoleplayScenarios.js
 * @description Fictional/synthetic community public hearing scenarios, multi-role perspectives,
 * evidence dossiers, dated official-source references, flagged unverified/stale claims, and
 * 4-stage negotiation levels for the Public Hearing Roleplay Studio (#3536).
 */

import {
  PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
  SIMULATOR_MODES,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './publicHearingRoleplaySchema.js';

export const PUBLIC_HEARING_ROLEPLAY_DATA_VERSION = '2026.12.1';

export const PUBLIC_HEARING_SOURCES = Object.freeze({
  'src-street-vendors-act': {
    id: 'src-street-vendors-act',
    title: 'Street Vendors (Protection of Livelihood and Regulation of Street Vending) Act, 2014',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA) / India Code',
    jurisdiction: 'India (Central Statutory Framework)',
    effectiveDate: '2014-05-01',
    reviewedAt: '2026-11-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.indiacode.nic.in/handle/123456789/2122',
    summary:
      'Protects natural markets and requires Town Vending Committee (TVC) consultation and survey-backed relocation plans before altering vending zones.',
  },
  'src-rpwd-harmonised': {
    id: 'src-rpwd-harmonised',
    title: 'Rights of Persons with Disabilities Act, 2016 & Harmonised Guidelines 2021',
    authorityName: 'Department of Empowerment of Persons with Disabilities / CPWD',
    jurisdiction: 'India (National Accessibility Standards)',
    effectiveDate: '2017-04-19',
    reviewedAt: '2026-11-28',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://depwd.gov.in/',
    summary:
      'Mandates barrier-free public infrastructure, continuous tactile paving, 1:12 ramp gradients, accessible public hearings, and captioning/sign-language support.',
  },
  'src-eia-hearing-norms': {
    id: 'src-eia-hearing-norms',
    title: 'EIA Notification 2006 — Public Consultation & Hearing Record Procedure (Appendix IV)',
    authorityName: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
    jurisdiction: 'India (Environmental Public Consultation)',
    effectiveDate: '2006-09-14',
    reviewedAt: '2026-12-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://parivesh.nic.in/',
    summary:
      'Requires 30-day advance public notice, accessible local-language summaries, video/written minutes of objections, and documented authority responses.',
  },
  'src-mohua-public-disclosure': {
    id: 'src-mohua-public-disclosure',
    title: 'Model Municipal Public Disclosure & Ward Committee Participation Guidelines',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA)',
    jurisdiction: 'India (Urban Local Bodies)',
    effectiveDate: '2016-06-25',
    reviewedAt: '2026-11-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Sets out proactive publication of ward works proposals, minutes of citizen consultations, and documented grievance closure timelines.',
  },
  'src-stale-tree-circular': {
    id: 'src-stale-tree-circular',
    title: 'State Municipal Tree Preservation & Compensatory Planting Advisory (Archived Review)',
    authorityName: 'State Urban Forestry & Civic Works Directorate',
    jurisdiction: 'State / Urban Local Body (Illustrative Reference)',
    effectiveDate: '2022-03-10',
    reviewedAt: '2025-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://urban.gov.in/',
    summary:
      'Older advisory on tree-census disclosure and compensatory planting ratios; flagged because its verification review is over 180 days old.',
  },
  'src-unverified-chat-flyer': {
    id: 'src-unverified-chat-flyer',
    title: 'Unverified Neighbourhood Group Forward on Instant Eviction & Fines',
    authorityName: 'Unverified Social Media / Informal Flyer',
    jurisdiction: 'Local Rumour (Unverified)',
    effectiveDate: '2026-11-01',
    reviewedAt: '2026-11-02',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Claims all street stalls must vacate within 48 hours without TVC notice. Flagged as unverified and contradicted by statutory procedure.',
  },
  'src-unverified-cost-claim': {
    id: 'src-unverified-cost-claim',
    title: 'Unverified Pamphlet Claiming Accessibility Ramps Double Project Cost',
    authorityName: 'Unverified Informal Handbill',
    jurisdiction: 'Local Claim (Unverified)',
    effectiveDate: '2026-10-15',
    reviewedAt: '2026-10-16',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Asserts universal accessibility ramps and tactile tiles exceed 50% of total plaza cost without engineering estimates. Flagged as unverified.',
  },
});

export const PUBLIC_HEARING_ASSUMPTIONS = Object.freeze([
  {
    id: 'ASM-FAIR-FLOOR',
    parameter: {
      standard: 'Stakeholder Equity Floor Weighting',
      plain: 'No-Group-Left-Behind Rule',
      i18nKey: 'hearingRoleplay.asmFloorParam',
    },
    assumedValue: '5 equal dimensions (0–100 scale)',
    unit: 'educational index',
    rationale: {
      standard:
        'Treats residents, officials, disability advocates, vendors, and environmental groups as co-equal voices so a high score for one group cannot mask severe harm to another.',
      plain:
        'Counts every community group equally so one loud group cannot win while another group is harmed.',
      i18nKey: 'hearingRoleplay.asmFloorRationale',
    },
    isForecast: false,
  },
  {
    id: 'ASM-EVIDENCE-WEIGHT',
    parameter: {
      standard: 'Verified vs Unverified Evidence Grounding',
      plain: 'Checked Facts vs Unverified Rumours',
      i18nKey: 'hearingRoleplay.asmEvidenceParam',
    },
    assumedValue: '+8 verified / -6 unverified (illustrative)',
    unit: 'evidence grounding score',
    rationale: {
      standard:
        'Submitting dated official records improves documented outcome integrity, whereas unverified claims trigger a review warning rather than automatic validity.',
      plain:
        'Checked official records make your agreement stronger; unverified rumours trigger a warning.',
      i18nKey: 'hearingRoleplay.asmEvidenceRationale',
    },
    isForecast: false,
  },
  {
    id: 'ASM-SYNTHETIC-CASE',
    parameter: {
      standard: 'Fictional Ward Proposal & Synthetic Budgets',
      plain: 'Practice Proposals Only (Not Real Wards)',
      i18nKey: 'hearingRoleplay.asmSyntheticParam',
    },
    assumedValue: '100% synthetic scenarios',
    unit: 'non-binding simulation',
    rationale: {
      standard:
        'All ward IDs, proposals, budgets, and stakeholder positions are fictional educational constructs and do not represent live municipal tenders or legal adjudications.',
      plain:
        'All ward names, plans, and numbers are made up for practice and are not real government orders.',
      i18nKey: 'hearingRoleplay.asmSyntheticRationale',
    },
    isForecast: false,
  },
]);

export const PUBLIC_HEARING_SCENARIOS = Object.freeze({
  'WARD-MARKET-PLAZA-01': {
    id: 'WARD-MARKET-PLAZA-01',
    availability: 'available',
    synthetic: true,
    jurisdiction: 'Fictional Urban Ward 14 (India Statutory Context)',
    effectiveDate: '2026-12-01',
    label: {
      standard: 'Ward 14 Inclusive Market Plaza & Mobility Corridor (Fictional)',
      plain: 'Ward 14 Market Street & Accessible Walkways Plan (Practice)',
      i18nKey: 'hearingRoleplay.scenario1Label',
    },
    summary: {
      standard:
        'A municipal redevelopment draft proposes widening a busy market lane into a pedestrian-friendly plaza—raising tensions over vendor stall space, mature shade trees, tactile accessibility, ambulance access, and statutory hearing notice.',
      plain:
        'The city wants to rebuild a crowded market street. Neighbours, officers, disabled citizens, street vendors, and tree protectors must agree on a fair plan together.',
      i18nKey: 'hearingRoleplay.scenario1Summary',
    },
    proposalBrief: {
      proposalCode: 'SYNTH-PROP-W14-2026',
      affectedZone: 'Sector B Market Spine & Junction (420m stretch, fictional)',
      estimatedTimeline: '9 months (illustrative phased works)',
      contestedClauses: [
        'Clause 2.1: Relocate 38 existing street stalls to a side alley during paving works.',
        'Clause 3.4: Fell 14 mature neem trees for utility trenching with off-site planting.',
        'Clause 4.2: Defer tactile paving and hearing-loop upgrades to Phase 2 due to budget cap.',
        'Clause 5.1: Shorten public objection window from 30 days to 7 days to meet tender deadline.',
      ],
      rolePriorities: {
        resident: 'Keep emergency vehicle clearance, night lighting, and safe pedestrian crossings.',
        official: 'Ensure 30-day statutory transparency, valid Town Vending Committee records, and realistic phasing.',
        disability_advocate: 'Mandate continuous 1:12 ramps, tactile paths, and accessible hearing formats in Phase 1.',
        vendor: 'Protect in-situ or adjacent shaded vending bays with zero loss of registered livelihoods.',
        environmental_group: 'Save mature shade trees via trench realignment and install permeable storm drains.',
      },
    },
    baselineMetrics: {
      residentVoice: 54,
      officialCompliance: 52,
      disabilityAccess: 42,
      vendorLivelihood: 44,
      environmentalStewardship: 46,
    },
    evidenceCatalog: [
      {
        id: 'ev-tvc-survey',
        title: {
          standard: 'Town Vending Committee (TVC) Registered Stall Census & Natural Market Map',
          plain: 'Official List of Registered Street Stalls in the Market',
        },
        summary: {
          standard:
            'Dated survey confirming 38 registered vendors operating in the Sector B natural market and identifying 22 adjacent shaded bays.',
          plain:
            'Shows which 38 vendors are registered and where nearby shaded stall spaces already exist.',
        },
        submittedByRole: 'vendor',
        sourceId: 'src-street-vendors-act',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Grounded in Street Vendors Act 2014 survey and TVC consultation rules.',
          plain: 'Matches official street vendor protection rules.',
        },
      },
      {
        id: 'ev-cpwd-audit',
        title: {
          standard: 'Barrier-Free Access Audit (1:12 Ramp & Continuous Tactile Path Specs)',
          plain: 'Accessibility Check Showing Ramps & Tactile Tiles Fit Within Budget',
        },
        summary: {
          standard:
            'Technical note showing Phase 1 tactile paving, kerb ramps, and live hearing captions add ~3.2% to civil works when built upfront.',
          plain:
            'Proves building ramps, tactile paths, and captions from day one costs far less than fixing them later.',
        },
        submittedByRole: 'disability_advocate',
        sourceId: 'src-rpwd-harmonised',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Aligned with RPwD Act 2016 and Harmonised Guidelines 2021.',
          plain: 'Backed by national accessibility standards.',
        },
      },
      {
        id: 'ev-tree-realignment',
        title: {
          standard: 'Utility Trench Offset Map Preserving 12 of 14 Mature Neem Trees',
          plain: 'Drain & Pipe Map Showing How 12 Mature Trees Can Be Saved',
        },
        summary: {
          standard:
            'Shifting the stormwater line 1.4m inward preserves root zones while keeping a 3.5m emergency corridor clear for residents.',
          plain:
            'Moving the drain slightly keeps 12 large shade trees alive while leaving plenty of room for ambulances.',
        },
        submittedByRole: 'environmental_group',
        sourceId: 'src-eia-hearing-norms',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Supports documented environmental mitigation during public consultation.',
          plain: 'Gives clear engineering proof for saving trees and keeping water drains open.',
        },
      },
      {
        id: 'ev-stale-tree-note',
        title: {
          standard: 'Archived 2022 State Urban Forestry Tree-Replacement Ratio Note',
          plain: 'Older 2022 Tree Replacement Rule (Needs Fresh Check)',
        },
        summary: {
          standard:
            'Suggests 1:5 compensatory sapling ratio, but its official review timestamp is over 180 days old and must be re-verified.',
          plain:
            'Helpful background on replacing cut trees, but flagged as older than 180 days so officers must re-check it.',
        },
        submittedByRole: 'official',
        sourceId: 'src-stale-tree-circular',
        fairnessBonus: 2,
        isVerified: false,
        reviewNote: {
          standard: 'Flagged as stale (>180 days since review); verify current municipal forestry circular before binding clauses.',
          plain: 'Marked stale because it has not been checked in over 180 days.',
        },
      },
      {
        id: 'ev-rumour-eviction',
        title: {
          standard: 'Unverified Chat Forward: "48-Hour Blanket Stall Clearance Ordered"',
          plain: 'Unverified WhatsApp Rumour About Clearing Stalls in 48 Hours',
        },
        summary: {
          standard:
            'An unattributed message circulating locally claiming vendors can be removed without notice or TVC review.',
          plain:
            'An unverified message claiming stalls will be removed in 2 days without a meeting.',
        },
        submittedByRole: 'resident',
        sourceId: 'src-unverified-chat-flyer',
        fairnessBonus: -6,
        isVerified: false,
        reviewNote: {
          standard: 'Unverified rumour; contradicts Street Vendors Act 2014 protections and should be flagged, not entered as fact.',
          plain: 'Unverified rumour that conflicts with official vendor protection law.',
        },
      },
    ],
    verifiedSourceIds: [
      'src-street-vendors-act',
      'src-rpwd-harmonised',
      'src-eia-hearing-norms',
      'src-mohua-public-disclosure',
    ],
  },

  'WARD-RIVERFRONT-02': {
    id: 'WARD-RIVERFRONT-02',
    availability: 'available',
    synthetic: true,
    jurisdiction: 'Fictional Peri-Urban Ward 22 (India Statutory Context)',
    effectiveDate: '2026-12-05',
    label: {
      standard: 'Ward 22 Riverfront Buffer, Weekly Haat & Accessible Park Plan (Fictional)',
      plain: 'Ward 22 Riverside Park, Weekly Market & Flood Buffer Plan (Practice)',
      i18nKey: 'hearingRoleplay.scenario2Label',
    },
    summary: {
      standard:
        'A riverside flood-buffer and park plan sparks debate over relocating a weekly farmers/street haat, maintaining wheelchair-accessible paths on sloped embankments, and safeguarding floodplain wetlands.',
      plain:
        'A new riverside park plan affects a weekly market, wheelchair paths along the slope, and flood-safe wetlands.',
      i18nKey: 'hearingRoleplay.scenario2Summary',
    },
    proposalBrief: {
      proposalCode: 'SYNTH-PROP-W22-2026',
      affectedZone: 'East Nallah & Riverfront Promenade (650m corridor, fictional)',
      estimatedTimeline: '12 months (illustrative phased works)',
      contestedClauses: [
        'Clause 1.8: Concrete embankment paving inside the seasonal high-flood line.',
        'Clause 2.5: Fence off the entire northern bank, displacing the Saturday haat.',
        'Clause 3.2: Provide stepped-only ghats on steep slopes without gentle ramps.',
        'Clause 4.0: Hold weekday 11 AM hearing only in English without captioning.',
      ],
      rolePriorities: {
        resident: 'Prevent monsoon waterlogging in adjacent homes and keep safe evening park lighting.',
        official: 'Meet public disclosure norms, accessible hearing scheduling, and flood-line compliance.',
        disability_advocate: 'Ensure sloped boardwalk ramps, tactile edge warnings, and accessible weekend hearings.',
        vendor: 'Retain designated Saturday haat space on elevated non-flood ground with basic water/sanitation.',
        environmental_group: 'Keep permeable bioswales in the flood buffer instead of concrete paving.',
      },
    },
    baselineMetrics: {
      residentVoice: 50,
      officialCompliance: 48,
      disabilityAccess: 38,
      vendorLivelihood: 46,
      environmentalStewardship: 42,
    },
    evidenceCatalog: [
      {
        id: 'ev-bioswale-hydrology',
        title: {
          standard: 'Permeable Bioswale & Flood-Buffer Stormwater Study',
          plain: 'Flood Buffer Map Showing Permeable Paths Prevent Waterlogging',
        },
        summary: {
          standard:
            'Replaces concrete embankment aprons with permeable gravel-grass swales to absorb monsoon surge and protect adjacent homes.',
          plain:
            'Shows grass-and-gravel water channels soak up monsoon rain and protect nearby houses from flooding.',
        },
        submittedByRole: 'environmental_group',
        sourceId: 'src-eia-hearing-norms',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Verified environmental consultation exhibit addressing both flood safety and ecology.',
          plain: 'Verified flood and environment report supporting natural drainage.',
        },
      },
      {
        id: 'ev-haat-zoning',
        title: {
          standard: 'Elevated Hardstand Map for Protected Saturday Haat Continuity',
          plain: 'Dry Ground Map Keeping the Weekly Market Open Safely',
        },
        summary: {
          standard:
            'Identifies municipal land 60m above the high-flood line to host all 45 Saturday haat stalls with drinking water.',
          plain:
            'Finds dry city land right beside the park so all 45 market stalls can continue safely.',
        },
        submittedByRole: 'vendor',
        sourceId: 'src-street-vendors-act',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Grounded in Street Vendors Act 2014 natural market protection.',
          plain: 'Backed by official street vendor protection rules.',
        },
      },
      {
        id: 'ev-boardwalk-ramps',
        title: {
          standard: 'Universal Access Boardwalk & Multi-Format Hearing Plan',
          plain: 'Wheelchair Ramp & Accessible Meeting Plan',
        },
        summary: {
          standard:
            'Adds 1:15 boardwalk switchbacks, tactile edges, weekend hearing slot, and live captions/ISL support.',
          plain:
            'Includes gentle ramps, textured path edges, weekend meeting timing, and live captions.',
        },
        submittedByRole: 'disability_advocate',
        sourceId: 'src-rpwd-harmonised',
        fairnessBonus: 8,
        isVerified: true,
        reviewNote: {
          standard: 'Meets RPwD Act 2016 and Harmonised Guidelines 2021.',
          plain: 'Meets national accessibility rules.',
        },
      },
      {
        id: 'ev-unverified-cost-flyer',
        title: {
          standard: 'Unverified Pamphlet Claiming Ramps Double Construction Cost',
          plain: 'Unverified Flyer Claiming Accessibility Ramps Cost Twice as Much',
        },
        summary: {
          standard:
            'Circulated without engineering sign-off claiming accessibility ramps consume over 50% of project funds.',
          plain:
            'An unsigned flyer claiming wheelchair ramps cost half the budget.',
        },
        submittedByRole: 'resident',
        sourceId: 'src-unverified-cost-claim',
        fairnessBonus: -6,
        isVerified: false,
        reviewNote: {
          standard: 'Unverified claim lacking CPWD/engineering basis; must be flagged rather than treated as official.',
          plain: 'Unverified flyer with no engineering proof.',
        },
      },
    ],
    verifiedSourceIds: [
      'src-street-vendors-act',
      'src-rpwd-harmonised',
      'src-eia-hearing-norms',
      'src-mohua-public-disclosure',
    ],
  },

  'WARD-TRANSIT-HUB-03': {
    id: 'WARD-TRANSIT-HUB-03',
    availability: 'unavailable',
    synthetic: true,
    label: {
      standard: 'Ward 9 Multimodal Transit Hub Proposal (Pending Data Verification)',
      plain: 'Ward 9 Bus & Auto Stand Proposal (Not Ready Yet)',
      i18nKey: 'hearingRoleplay.scenario3Label',
    },
    summary: {
      standard:
        'A draft multimodal transit hub proposal awaiting verified municipal traffic counts and disability audit baselines.',
      plain:
        'A practice transit stand plan whose draft rules are still being verified.',
      i18nKey: 'hearingRoleplay.scenario3Summary',
    },
    unavailableReason: {
      standard:
        'This synthetic proposal is temporarily marked unavailable while draft traffic, vending survey, and accessibility audit baselines undergo source review. Select Ward 14 or Ward 22 to continue.',
      plain:
        'This practice scenario is not ready yet because its reference rules are still being checked. Please choose Ward 14 or Ward 22 instead.',
      i18nKey: 'hearingRoleplay.scenario3Unavailable',
    },
  },
});

export const PUBLIC_HEARING_LEVELS = Object.freeze([
  {
    id: 'stage-1-intake',
    order: 1,
    domain: 'proposal_intake',
    title: {
      standard: 'Stage 1: Proposal Intake & Hearing Accessibility Setup',
      plain: 'Stage 1: Opening the Hearing Fairly for Everyone',
      i18nKey: 'hearingRoleplay.stage1Title',
    },
    objective: {
      standard:
        'Review the fictional municipal proposal and establish notice timelines, local-language materials, and accessible participation before testimony begins.',
      plain:
        'Make sure every neighbour, vendor, disabled citizen, and group receives clear notice and can join the meeting.',
      i18nKey: 'hearingRoleplay.stage1Objective',
    },
    entryNodeId: 's1-notice-setup',
    nodes: [
      {
        id: 's1-notice-setup',
        prompt: {
          standard:
            'The draft proposal proposes cutting the public objection window to 7 days and holding a weekday morning hearing in English only. How do you structure the hearing intake?',
          plain:
            'The draft plan gives only 7 days to respond and holds a weekday morning meeting in English only. How should the hearing start?',
          i18nKey: 'hearingRoleplay.s1n1Prompt',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'Public consultation norms require sufficient advance notice (typically 30 days), local-language plain summaries, weekend/evening access, and step-free/captioned hearing rooms.',
              plain:
                'Fair rules usually give 30 days notice, plain local-language papers, ramps, captions, and times when working people can attend.',
            },
          },
        ],
        preferredOptionId: 's1-accessible-30day',
        preferredEvidenceSummary: {
          standard:
            'Restoring a 30-day notice window with multilingual plain-language summaries, live captions, ISL interpretation, and a step-free weekend slot satisfies MoEFCC Appendix IV, MoHUA public disclosure norms, and RPwD Act 2016 participation standards.',
          plain:
            'Giving 30 days notice, simple local-language notes, ramps, captions, and a weekend slot lets everyone take part fairly.',
        },
        options: [
          {
            id: 's1-accessible-30day',
            label: {
              standard:
                'Enforce 30-day advance notice, multilingual plain summaries, weekend accessible venue, and live captions/ISL',
              plain:
                'Give 30 days notice, plain local-language summaries, a wheelchair-friendly weekend hall, and live captions',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's1-agenda-framing',
            metricDeltas: {
              residentVoice: 10,
              officialCompliance: 12,
              disabilityAccess: 14,
              vendorLivelihood: 8,
              environmentalStewardship: 8,
            },
            outcomeClause: {
              standard:
                'Clause A1: Public hearing convened with 30-day notice, multilingual plain-language briefs, step-free access, and live captioning.',
              plain:
                'Agreed: 30 days notice, simple local-language papers, ramps, and live captions for the meeting.',
            },
            reasoning: {
              standard:
                'High procedural legitimacy: working vendors, residents, and persons with disabilities can review the same facts before testifying.',
              plain:
                'Everyone gets enough time and clear information to speak up before any decision is made.',
            },
            evidenceSourceIds: ['src-eia-hearing-norms', 'src-rpwd-harmonised', 'src-mohua-public-disclosure'],
          },
          {
            id: 's1-keep-7day',
            label: {
              standard:
                'Keep the 7-day fast-track window and English-only PDF to avoid delaying the contractor tender',
              plain:
                'Keep the 7-day deadline and English-only PDF so construction starts faster',
            },
            points: 5,
            outcomeKind: 'equity_imbalance',
            nextNodeId: 's1-agenda-framing',
            metricDeltas: {
              residentVoice: -10,
              officialCompliance: -12,
              disabilityAccess: -12,
              vendorLivelihood: -10,
              environmentalStewardship: -8,
            },
            outcomeClause: {
              standard:
                'Clause A1 (Contested): Shortened 7-day English-only consultation logged with formal procedural objections.',
              plain:
                'Warning: Short 7-day English-only notice left many groups unable to participate.',
            },
            reasoning: {
              standard:
                'Rushing notice excludes non-English speakers, daily-wage vendors, and disabled citizens, creating procedural vulnerability.',
              plain:
                'People who work during the day or need accessible formats are shut out of the meeting.',
            },
            evidenceSourceIds: ['src-eia-hearing-norms'],
          },
          {
            id: 's1-online-only',
            label: {
              standard:
                'Extend notice to 21 days but accept objections only via an online web portal without in-person hearings',
              plain:
                'Give 21 days, but allow comments only on a website with no in-person meeting',
            },
            points: 14,
            outcomeKind: 'tradeoff_caution',
            nextNodeId: 's1-agenda-framing',
            metricDeltas: {
              residentVoice: 2,
              officialCompliance: 4,
              disabilityAccess: -4,
              vendorLivelihood: -6,
              environmentalStewardship: 4,
            },
            outcomeClause: {
              standard:
                'Clause A1 (Partial): 21-day digital portal window opened; offline and accessible-format gaps remain flagged.',
              plain:
                'Partial step: Online comments opened for 21 days, but people without smartphones or screen-reader access struggled.',
            },
            reasoning: {
              standard:
                'Digital-only intake creates barriers for low-connectivity residents, street vendors, and screen-reader users if offline counters are omitted.',
              plain:
                'People without good internet or accessible devices still cannot easily submit feedback.',
            },
            evidenceSourceIds: ['src-mohua-public-disclosure'],
          },
        ],
      },
      {
        id: 's1-agenda-framing',
        prompt: {
          standard:
            'How should speaking time and agenda order be structured across the five stakeholder groups during the public hearing?',
          plain:
            'How should speaking time be shared among residents, officers, disability advocates, vendors, and environmental groups?',
          i18nKey: 'hearingRoleplay.s1n2Prompt',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Moderated equal blocks with written/audio submission parity prevent one group from monopolising the microphone.',
              plain:
                'Giving each group equal time plus written/audio options ensures quieter voices are heard.',
            },
          },
        ],
        preferredOptionId: 's1-equal-blocks',
        preferredEvidenceSummary: {
          standard:
            'Allocating equal moderated speaking blocks to all five stakeholder groups—plus written, audio, and sign-language submission parity—ensures procedural fairness and prevents exclusion.',
          plain:
            'Equal time for all 5 groups, plus written and sign-language options, keeps the hearing fair.',
        },
        options: [
          {
            id: 's1-equal-blocks',
            label: {
              standard:
                'Guarantee equal moderated speaking slots for all 5 groups with written/audio/ISL submission parity',
              plain:
                'Give equal speaking time to all 5 groups and accept written, audio, and sign-language input',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's1-terminal',
            metricDeltas: {
              residentVoice: 8,
              officialCompliance: 8,
              disabilityAccess: 10,
              vendorLivelihood: 8,
              environmentalStewardship: 8,
            },
            outcomeClause: {
              standard:
                'Clause A2: All five stakeholder groups granted equal moderated floor time and accessible written/audio record entry.',
              plain:
                'Agreed: Equal speaking time and accessible ways to record feedback for all 5 groups.',
            },
            reasoning: {
              standard:
                'Balanced agenda design ensures residents, vendors, disability advocates, officials, and environmental groups engage on equal footing.',
              plain:
                'Every group gets a fair turn to share concerns and evidence.',
            },
            evidenceSourceIds: ['src-mohua-public-disclosure', 'src-rpwd-harmonised'],
          },
          {
            id: 's1-first-come',
            label: {
              standard:
                'Run an open-mic queue on a first-come basis without reserved slots for affected groups',
              plain:
                'Use an open microphone queue where whoever arrives first speaks as long as they want',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            nextNodeId: 's1-terminal',
            metricDeltas: {
              residentVoice: 4,
              officialCompliance: -4,
              disabilityAccess: -8,
              vendorLivelihood: -6,
              environmentalStewardship: 0,
            },
            outcomeClause: {
              standard:
                'Clause A2 (Unbalanced): Unstructured open-mic queue recorded uneven participation across stakeholder groups.',
              plain:
                'Caution: First-come speaking meant several affected groups ran out of time.',
            },
            reasoning: {
              standard:
                'Unmoderated queues frequently favour organised factions while sidelining vendors and persons with disabilities.',
              plain:
                'The loudest or earliest speakers took up most of the time.',
            },
            evidenceSourceIds: ['src-eia-hearing-norms'],
          },
        ],
      },
      {
        id: 's1-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 1 complete. Hearing notice, accessibility accommodations, and stakeholder speaking rules are logged.',
          plain:
            'Stage 1 finished! The meeting rules and accessible entry setup are recorded.',
        },
      },
    ],
  },

  {
    id: 'stage-2-evidence',
    order: 2,
    domain: 'evidence_audit',
    title: {
      standard: 'Stage 2: Evidence Verification & Public Record Audit',
      plain: 'Stage 2: Checking Facts vs Unverified Rumours',
      i18nKey: 'hearingRoleplay.stage2Title',
    },
    objective: {
      standard:
        'Audit submitted documents, separate dated official records from unverified rumours or stale circulars, and ground the hearing record.',
      plain:
        'Check which documents have real official dates and flag unverified rumours before negotiating.',
      i18nKey: 'hearingRoleplay.stage2Objective',
    },
    entryNodeId: 's2-unverified-rumour',
    nodes: [
      {
        id: 's2-unverified-rumour',
        prompt: {
          standard:
            'During testimony, a participant presents an unverified social-media flyer claiming immediate eviction/fines or inflated ramp costs without citations. How should the hearing record handle it?',
          plain:
            'Someone brings an unverified flyer or rumour with no official date or source. How should the hearing handle it?',
          i18nKey: 'hearingRoleplay.s2n1Prompt',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'Never delete citizen concerns silently, and never treat unverified claims as statutory fact—log them under a visible "Unverified / Needs Verification" flag and cross-check dated law.',
              plain:
                'Keep a note of what was said, clearly mark it "Unverified", and check the real dated rules instead.',
            },
          },
        ],
        preferredOptionId: 's2-flag-and-cross-check',
        preferredEvidenceSummary: {
          standard:
            'Tagging unverified claims transparently while cross-checking dated official acts (Street Vendors Act 2014 / RPwD Act 2016) protects public trust and prevents misinformation from skewing the outcome.',
          plain:
            'Marking rumours as unverified and checking official dated laws keeps the record honest and fair.',
        },
        options: [
          {
            id: 's2-flag-and-cross-check',
            label: {
              standard:
                'Log the claim with an explicit "Unverified Input" flag and cross-check against dated official records',
              plain:
                'Mark the flyer as "Unverified" in the notes and check the real dated official rules',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's2-stale-circular',
            metricDeltas: {
              residentVoice: 6,
              officialCompliance: 12,
              disabilityAccess: 8,
              vendorLivelihood: 10,
              environmentalStewardship: 6,
            },
            outcomeClause: {
              standard:
                'Clause B1: Unverified claims logged as unverified assertions; binding findings restricted to dated, verified records.',
              plain:
                'Agreed: Rumours are marked unverified and only checked facts guide the final plan.',
            },
            reasoning: {
              standard:
                'Transparent provenance preserves citizen speech in the minutes while preventing false rules from harming vendors or disability provisions.',
              plain:
                'People feel heard, while false rumours cannot override real legal protections.',
            },
            evidenceSourceIds: ['src-street-vendors-act', 'src-rpwd-harmonised', 'src-unverified-chat-flyer'],
          },
          {
            id: 's2-accept-as-fact',
            label: {
              standard:
                'Treat the unverified flyer as binding policy evidence to speed up consensus',
              plain:
                'Accept the unverified flyer as true fact so the meeting finishes sooner',
            },
            points: 5,
            outcomeKind: 'equity_imbalance',
            nextNodeId: 's2-stale-circular',
            metricDeltas: {
              residentVoice: -4,
              officialCompliance: -14,
              disabilityAccess: -10,
              vendorLivelihood: -12,
              environmentalStewardship: -4,
            },
            outcomeClause: {
              standard:
                'Clause B1 (Invalidated Risk): Unverified assertions accepted without source review, undermining record reliability.',
              plain:
                'Warning: Relying on unverified rumours damaged trust and broke fair record rules.',
            },
            reasoning: {
              standard:
                'Acting on unverified flyers exposes the municipal record to legal challenge and unfair displacement.',
              plain:
                'Making decisions from rumours leads to unfair rules that violate the law.',
            },
            evidenceSourceIds: ['src-unverified-chat-flyer', 'src-unverified-cost-claim'],
          },
        ],
      },
      {
        id: 's2-stale-circular',
        prompt: {
          standard:
            'An official cites a 2022 environmental/forestry circular last reviewed over 180 days ago. How do you verify provenance before drafting clauses?',
          plain:
            'An officer brings a 2022 rule circular that has not been checked for over 180 days. What should you do?',
          i18nKey: 'hearingRoleplay.s2n2Prompt',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Stale official documents (>180 days since review) should be visibly flagged as "Needs Freshness Verification" alongside current statutory citations.',
              plain:
                'Mark older rules as needing a fresh check, and verify against current official portals.',
            },
          },
        ],
        preferredOptionId: 's2-flag-stale-verify',
        preferredEvidenceSummary: {
          standard:
            'Flagging stale (>180 days) references and requiring fresh portal verification before finalising binding environmental mitigation prevents reliance on superseded circulars.',
          plain:
            'Flagging old rules for a quick check ensures the final plan uses up-to-date environmental rules.',
        },
        options: [
          {
            id: 's2-flag-stale-verify',
            label: {
              standard:
                'Flag the circular as "Stale Review (>180d)" and mandate fresh official portal verification before sign-off',
              plain:
                'Mark the old rule as needing a fresh check and verify it against the official portal first',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's2-terminal',
            metricDeltas: {
              residentVoice: 6,
              officialCompliance: 10,
              disabilityAccess: 4,
              vendorLivelihood: 4,
              environmentalStewardship: 12,
            },
            outcomeClause: {
              standard:
                'Clause B2: Older circulars flagged for freshness verification against current state environmental notifications.',
              plain:
                'Agreed: Older rules are flagged and checked for updates before final approval.',
            },
            reasoning: {
              standard:
                'Distinguishing fresh official citations from stale circulars ensures environmental and civic safeguards stay accurate.',
              plain:
                'Checking dates stops outdated rules from causing errors later.',
            },
            evidenceSourceIds: ['src-stale-tree-circular', 'src-eia-hearing-norms'],
          },
          {
            id: 's2-ignore-date',
            label: {
              standard:
                'Skip freshness checks and assume any older government PDF remains current',
              plain:
                'Skip checking the date and assume old documents are always valid',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            nextNodeId: 's2-terminal',
            metricDeltas: {
              residentVoice: 0,
              officialCompliance: -6,
              disabilityAccess: 0,
              vendorLivelihood: 0,
              environmentalStewardship: -8,
            },
            outcomeClause: {
              standard:
                'Clause B2 (Unchecked): Older circular cited without current review confirmation.',
              plain:
                'Caution: Older rule used without checking whether it was updated.',
            },
            reasoning: {
              standard:
                'Uncritical reliance on stale circulars can miss updated tree-protection or drainage standards.',
              plain:
                'Using unchecked old rules risks missing newer protections.',
            },
            evidenceSourceIds: ['src-stale-tree-circular'],
          },
        ],
      },
      {
        id: 's2-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 2 complete. Evidence dossier audited with clear separation between verified dated sources, stale circulars, and unverified claims.',
          plain:
            'Stage 2 finished! Checked facts are separated from stale rules and unverified rumours.',
        },
      },
    ],
  },

  {
    id: 'stage-3-negotiation',
    order: 3,
    domain: 'stakeholder_negotiation',
    title: {
      standard: 'Stage 3: Multi-Role Hearing Negotiation & Compromise',
      plain: 'Stage 3: Negotiating a Fair Compromise for All Groups',
      i18nKey: 'hearingRoleplay.stage3Title',
    },
    objective: {
      standard:
        'Negotiate concrete spatial, accessibility, livelihood, and environmental trade-offs so no community stakeholder group is left behind.',
      plain:
        'Work out practical compromises on stalls, ramps, trees, and emergency access so every group is protected.',
      i18nKey: 'hearingRoleplay.stage3Objective',
    },
    entryNodeId: 's3-vendor-access-space',
    nodes: [
      {
        id: 's3-vendor-access-space',
        prompt: {
          standard:
            'Street vendors fear livelihood loss if pushed into a hidden alley, while disability advocates and residents require an unobstructed 2m accessible pedestrian path and emergency lane. What compromise do you negotiate?',
          plain:
            'Vendors worry a side alley will kill their income, while residents and disabled citizens need wide, clear walkways and ambulance access. How do you balance both?',
          i18nKey: 'hearingRoleplay.s3n1Prompt',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'Check the TVC survey & RPwD guidelines: adjacent shaded vending bays paired with a protected 2m barrier-free tactile path + 3.5m emergency lane serves all three groups.',
              plain:
                'Use nearby shaded stall spots plus a guaranteed wide ramp/tactile path and ambulance lane so everyone fits safely.',
            },
          },
        ],
        preferredOptionId: 's3-zoned-coexistence',
        preferredEvidenceSummary: {
          standard:
            'Co-designing demarcated shaded vending bays with TVC verification alongside a continuous 2m tactile/step-free walkway and 3.5m emergency lane honours the Street Vendors Act 2014 and RPwD Act 2016 simultaneously.',
          plain:
            'Marking clear shaded stall bays next to a wide step-free walkway and ambulance lane protects livelihoods and safety together.',
        },
        options: [
          {
            id: 's3-zoned-coexistence',
            label: {
              standard:
                'Demarcate TVC-verified shaded vending bays alongside a protected 2m tactile walkway and 3.5m emergency lane',
              plain:
                'Create clear shaded stall zones beside a wide step-free walkway and emergency vehicle lane',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's3-green-phase1',
            metricDeltas: {
              residentVoice: 12,
              officialCompliance: 10,
              disabilityAccess: 14,
              vendorLivelihood: 14,
              environmentalStewardship: 4,
            },
            outcomeClause: {
              standard:
                'Clause C1: TVC-verified in-situ/adjacent vending bays paired with unobstructed 2m tactile path and 3.5m emergency lane.',
              plain:
                'Agreed: Registered vendors keep nearby shaded stalls while keeping walkways, tactile paths, and emergency lanes clear.',
            },
            reasoning: {
              standard:
                'Spatial zoning resolves the false conflict between vendor livelihoods and barrier-free pedestrian safety.',
              plain:
                'Good layout design protects both daily livelihoods and safe wheelchair/pedestrian movement.',
            },
            evidenceSourceIds: ['src-street-vendors-act', 'src-rpwd-harmonised'],
          },
          {
            id: 's3-evict-vendors',
            label: {
              standard:
                'Ban all vending in the zone permanently to maximise plaza width',
              plain:
                'Ban all street stalls permanently to keep the street empty',
            },
            points: 5,
            outcomeKind: 'equity_imbalance',
            nextNodeId: 's3-green-phase1',
            metricDeltas: {
              residentVoice: 4,
              officialCompliance: -12,
              disabilityAccess: 4,
              vendorLivelihood: -22,
              environmentalStewardship: 0,
            },
            outcomeClause: {
              standard:
                'Clause C1 (Severe Harm): Blanket vending ban proposed without TVC survey or livelihood rehabilitation.',
              plain:
                'Unfair outcome: Banning all stalls caused severe income loss and broke vendor protection rules.',
            },
            reasoning: {
              standard:
                'Arbitrary eviction violates Street Vendors Act 2014 safeguards and destroys the equity floor for vendor livelihoods.',
              plain:
                'Removing registered vendors without consultation or fair space hurts families and breaks the law.',
            },
            evidenceSourceIds: ['src-street-vendors-act'],
          },
          {
            id: 's3-defer-access',
            label: {
              standard:
                'Keep all stalls in place now and defer ramps/tactile paving to an unfunded Phase 2',
              plain:
                'Keep stalls as they are and delay ramps and tactile tiles to a later phase',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            nextNodeId: 's3-green-phase1',
            metricDeltas: {
              residentVoice: -2,
              officialCompliance: -6,
              disabilityAccess: -16,
              vendorLivelihood: 8,
              environmentalStewardship: 0,
            },
            outcomeClause: {
              standard:
                'Clause C1 (Access Gap): Core accessibility features deferred out of Phase 1 works.',
              plain:
                'Caution: Delaying ramps and tactile paths leaves disabled residents unable to use the area safely.',
            },
            reasoning: {
              standard:
                'Deferring accessibility to unfunded future phases leaves persons with disabilities excluded despite RPwD Act mandates.',
              plain:
                'Postponing accessibility often means ramps and tactile paths never get built.',
            },
            evidenceSourceIds: ['src-rpwd-harmonised'],
          },
        ],
      },
      {
        id: 's3-green-phase1',
        prompt: {
          standard:
            'Environmental groups oppose tree felling and concrete paving over storm buffers, while officials warn against delays. Which engineering compromise resolves the deadlock?',
          plain:
            'Environment groups want to save mature trees and prevent flooding, while officers want steady progress. What compromise works?',
          i18nKey: 'hearingRoleplay.s3n2Prompt',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Minor trench offsets + permeable paving/bioswales protect mature trees and cut monsoon waterlogging at modest cost.',
              plain:
                'Moving utility pipes slightly and using rain-absorbing paving saves trees and stops street flooding.',
            },
          },
        ],
        preferredOptionId: 's3-offset-permeable',
        preferredEvidenceSummary: {
          standard:
            'Offsetting utility trenches to preserve mature shade trees and adopting permeable drainage bioswales protects residents from monsoon flooding while keeping the project timeline viable.',
          plain:
            'Shifting pipes slightly and using permeable drains saves trees, stops flooding, and keeps the project on track.',
        },
        options: [
          {
            id: 's3-offset-permeable',
            label: {
              standard:
                'Offset utility trenches to save mature trees and adopt permeable stormwater bioswales in Phase 1',
              plain:
                'Shift pipes slightly to save mature trees and use rain-absorbing drains right from Phase 1',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's3-terminal',
            metricDeltas: {
              residentVoice: 8,
              officialCompliance: 8,
              disabilityAccess: 4,
              vendorLivelihood: 6,
              environmentalStewardship: 16,
            },
            outcomeClause: {
              standard:
                'Clause C2: Utility lines offset to preserve mature canopy; permeable bioswales mandated for monsoon flood mitigation.',
              plain:
                'Agreed: Pipes moved slightly to save trees and rain-absorbing drains included to prevent flooding.',
            },
            reasoning: {
              standard:
                'Nature-positive drainage reduces flood complaints for residents, preserves shade for vendors, and meets environmental stewardship goals.',
              plain:
                'Saving shade trees and preventing waterlogging helps residents, vendors, and the environment together.',
            },
            evidenceSourceIds: ['src-eia-hearing-norms', 'src-mohua-public-disclosure'],
          },
          {
            id: 's3-clear-trees',
            label: {
              standard:
                'Fell all trees along the alignment and pave with solid concrete to finish two weeks early',
              plain:
                'Cut all trees along the street and cover everything in concrete to finish faster',
            },
            points: 6,
            outcomeKind: 'equity_imbalance',
            nextNodeId: 's3-terminal',
            metricDeltas: {
              residentVoice: -6,
              officialCompliance: -4,
              disabilityAccess: 0,
              vendorLivelihood: -6,
              environmentalStewardship: -20,
            },
            outcomeClause: {
              standard:
                'Clause C2 (Ecological Loss): Mature canopy cleared and permeable buffer concreted.',
              plain:
                'Unfair outcome: Cutting shade trees increased heat and monsoon flooding risk.',
            },
            reasoning: {
              standard:
                'Removing mature canopy worsens heat stress for vendors and increases stormwater runoff for nearby homes.',
              plain:
                'Losing trees makes the area hotter and causes worse waterlogging during rain.',
            },
            evidenceSourceIds: ['src-eia-hearing-norms'],
          },
        ],
      },
      {
        id: 's3-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 3 complete. Spatial, accessibility, livelihood, and environmental compromises are negotiated.',
          plain:
            'Stage 3 finished! The groups agreed on practical compromises for stalls, ramps, trees, and drains.',
        },
      },
    ],
  },

  {
    id: 'stage-4-signoff',
    order: 4,
    domain: 'outcome_signoff',
    title: {
      standard: 'Stage 4: Documented Outcome & Accountability Safeguards',
      plain: 'Stage 4: Finalizing the Written Agreement & Follow-Up Rules',
      i18nKey: 'hearingRoleplay.stage4Title',
    },
    objective: {
      standard:
        'Lock in a transparent, plain-language community decision record with phased livelihood continuity, accessibility sign-off, and citizen grievance redressal.',
      plain:
        'Write down the final agreement clearly with protections during construction and an easy way to report problems.',
      i18nKey: 'hearingRoleplay.stage4Objective',
    },
    entryNodeId: 's4-transition-safeguards',
    nodes: [
      {
        id: 's4-transition-safeguards',
        prompt: {
          standard:
            'How should construction-phase disruptions (temporary vendor bays, accessible detours, and tree-guard monitoring) be safeguarded before signing the documented outcome?',
          plain:
            'How do you protect vendors, disabled walkers, and trees while construction is happening?',
          i18nKey: 'hearingRoleplay.s4n1Prompt',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'Phased rolling works with temporary accessible boardwalks, adjacent interim vendor bays, and published ward inspection logs prevent harm during construction.',
              plain:
                'Build in small sections with temporary ramps, nearby interim stalls, and public weekly checks.',
            },
          },
        ],
        preferredOptionId: 's4-rolling-safeguards',
        preferredEvidenceSummary: {
          standard:
            'Rolling phased construction with temporary step-free detours, adjacent interim vending bays, and protective tree barriers ensures negotiated rights hold during implementation, not just on paper.',
          plain:
            'Working in small phases with temporary ramps, nearby stalls, and tree guards protects people during building work.',
        },
        options: [
          {
            id: 's4-rolling-safeguards',
            label: {
              standard:
                'Mandate rolling construction blocks, temporary tactile/step-free detours, interim shaded vendor bays, and tree-root barriers',
              plain:
                'Work in small sections with temporary ramps, nearby interim stalls, and tree protection fences',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's4-record-redressal',
            metricDeltas: {
              residentVoice: 8,
              officialCompliance: 8,
              disabilityAccess: 10,
              vendorLivelihood: 10,
              environmentalStewardship: 8,
            },
            outcomeClause: {
              standard:
                'Clause D1: Rolling phased works with temporary accessible detours, interim vending bays, and mandatory tree-root protection.',
              plain:
                'Agreed: Small work phases with temporary ramps, nearby stalls, and tree guards during construction.',
            },
            reasoning: {
              standard:
                'Transition safeguards turn paper promises into livable daily reality throughout construction.',
              plain:
                'People can still walk safely, earn a living, and protect trees while work happens.',
            },
            evidenceSourceIds: ['src-street-vendors-act', 'src-rpwd-harmonised'],
          },
          {
            id: 's4-full-closure',
            label: {
              standard:
                'Close the entire corridor at once for 9 months without interim detours or vendor bays',
              plain:
                'Shut the whole street for 9 months with no temporary paths or stall spots',
            },
            points: 6,
            outcomeKind: 'equity_imbalance',
            nextNodeId: 's4-record-redressal',
            metricDeltas: {
              residentVoice: -10,
              officialCompliance: -6,
              disabilityAccess: -12,
              vendorLivelihood: -14,
              environmentalStewardship: -4,
            },
            outcomeClause: {
              standard:
                'Clause D1 (Disruption Risk): Full 9-month corridor closure without accessible detours or interim vending.',
              plain:
                'Unfair outcome: Full closure cut off emergency access, disabled walkers, and vendor income.',
            },
            reasoning: {
              standard:
                'Unmitigated full closures harm every community group during construction.',
              plain:
                'Closing everything at once creates severe hardship for residents, disabled persons, and vendors.',
            },
            evidenceSourceIds: ['src-mohua-public-disclosure'],
          },
        ],
      },
      {
        id: 's4-record-redressal',
        prompt: {
          standard:
            'Finally, how should the documented community outcome record and post-hearing grievance tracker be published?',
          plain:
            'How should the final signed agreement and problem-reporting steps be shared with the public?',
          i18nKey: 'hearingRoleplay.s4n2Prompt',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Publish the plain-language documented outcome with dated citations, stakeholder sign-offs, and a 15-day public grievance/audit log.',
              plain:
                'Post the final decision in simple words with dated sources and an easy 15-day problem-reporting log.',
            },
          },
        ],
        preferredOptionId: 's4-publish-accessible-record',
        preferredEvidenceSummary: {
          standard:
            'Publishing a multilingual, accessible-format Documented Community Outcome Record with dated source citations and a 15-day SLA grievance channel fulfills MoHUA Public Disclosure and EIA transparency duties.',
          plain:
            'Sharing the final agreement in clear accessible formats with dated sources and a 15-day help desk keeps everyone accountable.',
        },
        options: [
          {
            id: 's4-publish-accessible-record',
            label: {
              standard:
                'Publish multilingual accessible outcome minutes with dated source citations and a 15-day grievance redressal log',
              plain:
                'Publish the final agreement in simple accessible formats with dated sources and a 15-day problem-reporting log',
            },
            points: 25,
            outcomeKind: 'fair_consensus',
            nextNodeId: 's4-terminal',
            metricDeltas: {
              residentVoice: 8,
              officialCompliance: 12,
              disabilityAccess: 8,
              vendorLivelihood: 6,
              environmentalStewardship: 6,
            },
            outcomeClause: {
              standard:
                'Clause D2: Documented outcome published in accessible multilingual formats with 15-day grievance SLA and joint citizen audit.',
              plain:
                'Agreed: Final plan shared clearly with everyone plus a 15-day way to report issues.',
            },
            reasoning: {
              standard:
                'Open, verifiable records let every stakeholder audit whether agreed compromises are actually delivered.',
              plain:
                'Everyone can check the written promises and report if anything goes off track.',
            },
            evidenceSourceIds: ['src-mohua-public-disclosure', 'src-eia-hearing-norms'],
          },
          {
            id: 's4-internal-memo',
            label: {
              standard:
                'Keep the final agreement as an internal municipal memo available only via formal RTI request',
              plain:
                'Keep the final agreement in an internal office file unless someone files an RTI',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            nextNodeId: 's4-terminal',
            metricDeltas: {
              residentVoice: -8,
              officialCompliance: -10,
              disabilityAccess: -4,
              vendorLivelihood: -4,
              environmentalStewardship: -4,
            },
            outcomeClause: {
              standard:
                'Clause D2 (Opaque): Outcome retained as internal memo without proactive public disclosure.',
              plain:
                'Caution: Keeping the agreement hidden in office files weakens community trust.',
            },
            reasoning: {
              standard:
                'Withholding hearing outcomes undermines proactive disclosure norms and forces citizens into avoidable RTI disputes.',
              plain:
                'If people cannot read what was agreed, trust breaks down quickly.',
            },
            evidenceSourceIds: ['src-mohua-public-disclosure'],
          },
        ],
      },
      {
        id: 's4-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 4 complete. Your negotiated Documented Community Outcome Record is ready for educational debrief.',
          plain:
            'Stage 4 finished! Your written community agreement is ready to review.',
        },
      },
    ],
  },
]);

export const PUBLIC_HEARING_ROLEPLAY_PACK = Object.freeze({
  schemaVersion: PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION,
  id: 'public-hearing-roleplay-studio-v1',
  dataVersion: PUBLIC_HEARING_ROLEPLAY_DATA_VERSION,
  syntheticOnly: true,
  defaultMode: SIMULATOR_MODES.PRACTICE_UNTIMED,
  nonForecastNotice: {
    standard:
      'Synthetic Civic Roleplay Only: All ward proposals, budgets, stall counts, and stakeholder dialogues are fictional educational scenarios designed to teach inclusive public hearing negotiation.',
    plain:
      'Practice Simulation Only: All ward names, proposals, and numbers are made up so you can practice fair community meetings safely.',
    i18nKey: 'hearingRoleplay.nonForecastNotice',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalDecisions: 8,
    maxTotalPoints: 200,
    educationalOnly: true,
    competitiveRanking: false,
  },
  sources: PUBLIC_HEARING_SOURCES,
  assumptions: PUBLIC_HEARING_ASSUMPTIONS,
  scenarios: PUBLIC_HEARING_SCENARIOS,
  levels: PUBLIC_HEARING_LEVELS,
});
