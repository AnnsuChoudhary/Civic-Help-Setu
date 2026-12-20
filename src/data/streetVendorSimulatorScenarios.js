/**
 * @file streetVendorSimulatorScenarios.js
 * @description Synthetic State/ULB-configurable scenario pack for the
 * Street Vendor Livelihood Simulator (#3543). Covers vendor certificates (CoV),
 * vending zones, periodic renewal & Section 19 seizure safeguards, Section 18
 * relocation notices, evidence gathering, stakeholder dialogues, and dated/flagged sources.
 *
 * All vendor personas, market stalls, survey IDs, and ULB ward examples are fictional.
 */

import {
  SIMULATOR_MODES,
  SOURCE_TYPES,
  VENDOR_SIM_SCHEMA_VERSION,
  VERIFICATION_STATUSES,
} from './streetVendorSimulatorSchema.js';

export const STREET_VENDOR_SIM_DATA_VERSION = '2026.12.1';

export const STREET_VENDOR_SOURCES = Object.freeze({
  'src-sva-2014': {
    id: 'src-sva-2014',
    title:
      'Street Vendors (Protection of Livelihood and Regulation of Street Vending) Act, 2014 — Sec. 3, 4, 18, 19, 20',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA), Union of India',
    jurisdiction: 'All India (Central Framework)',
    effectiveDate: '2014-05-01',
    reviewedAt: '2026-11-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.indiacode.nic.in/handle/123456789/2124',
    summary:
      'Establishes Town Vending Committees (TVCs), Section 3(3) non-eviction safeguard pending survey & CoV, Section 18 30-day relocation notice, Section 19 seizure release rules, and Section 20 grievance redressal.',
  },
  'src-delhi-rules-2018': {
    id: 'src-delhi-rules-2018',
    title:
      'Government of NCT of Delhi Street Vendors (Protection of Livelihood and Regulation of Street Vending) Scheme & Rules',
    authorityName: 'Urban Development Department, GNCTD / MCD & NDMC TVC Framework',
    jurisdiction: 'NCT of Delhi (MCD / NDMC ULBs)',
    effectiveDate: '2018-01-10',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://ud.delhi.gov.in/',
    summary:
      'Defines Delhi TVC survey procedures, Certificate of Vending (CoV) categories, vending zone demarcation norms, and periodic renewal fee schedules.',
  },
  'src-mh-rules-2016': {
    id: 'src-mh-rules-2016',
    title:
      'Maharashtra Street Vendors (Protection of Livelihood and Regulation of Street Vending) Rules, 2016',
    authorityName: 'Urban Development Department, Government of Maharashtra / BMC',
    jurisdiction: 'Maharashtra (BMC & Municipal Corporations)',
    effectiveDate: '2016-09-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://urban.maharashtra.gov.in/',
    summary:
      'Specifies Maharashtra TVC composition, heritage/natural market protections, vending fee receipts, and 30-day relocation notice hearing processes.',
  },
  'src-ka-rules-2020': {
    id: 'src-ka-rules-2020',
    title:
      'Karnataka Street Vendors (Protection of Livelihood and Regulation of Street Vending) Rules, 2020',
    authorityName: 'Urban Development Department, Karnataka / BBMP',
    jurisdiction: 'Karnataka (BBMP & Urban Local Bodies)',
    effectiveDate: '2020-02-14',
    reviewedAt: '2026-11-12',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://bbmp.gov.in/',
    summary:
      'Governs BBMP zonal vending plans, CoV ID issuance, time-shared restricted zones, and municipal vending fee challans.',
  },
  'src-pm-svanidhi-2020': {
    id: 'src-pm-svanidhi-2020',
    title:
      'PM SVANidhi Scheme Guidelines — Working Capital Micro-Credit vs Certificate of Vending',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA)',
    jurisdiction: 'All India (Central Sector Scheme)',
    effectiveDate: '2020-06-01',
    reviewedAt: '2026-11-08',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://pmsvanidhi.mohua.gov.in/',
    summary:
      'Clarifies that PM SVANidhi provides collateral-free working capital loans based on CoV/LoR, whereas the right to vend in public space comes from the TVC Certificate of Vending.',
  },
  'src-stale-fee-circular-2025': {
    id: 'src-stale-fee-circular-2025',
    title:
      'Archived Sample Municipal Holding-Fee & Penalty Schedule Circular (Older Review)',
    authorityName: 'Sample Urban Local Body Revenue Desk (Reference Archive)',
    jurisdiction: 'Illustrative ULB Archive',
    effectiveDate: '2024-04-01',
    reviewedAt: '2025-03-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Older fee-schedule reference whose review timestamp exceeds 180 days; flagged as stale until re-verified against the current ULB budget notification.',
  },
  'src-unverified-chat-rumor': {
    id: 'src-unverified-chat-rumor',
    title:
      'Unverified Market Chat Forward: "Instant Blanket Eviction & Cash Permit Renewal"',
    authorityName: 'Unverified Informal Flyer / Social Forward',
    jurisdiction: 'Unverified Local Rumor',
    effectiveDate: '2026-10-01',
    reviewedAt: '2026-10-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Fictional unverified rumour claiming vendors must pay cash to an unreceipted middleman or lose rights immediately without TVC notice. Flagged unverified.',
  },
});

export const STATE_ULB_CONFIGS = Object.freeze({
  'ULB-DEL-01': {
    id: 'ULB-DEL-01',
    stateCode: 'DL',
    stateName: 'NCT of Delhi',
    ulbName: 'Naya Bazaar Heritage Ward (Synthetic MCD/NDMC TVC)',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'NCT of Delhi — Synthetic Ward DL-14',
    effectiveDate: '2018-01-10',
    label: {
      standard: 'Delhi (Synthetic MCD/NDMC Ward) — Naya Bazaar Natural Market',
      plain: 'Delhi Example Market — Naya Bazaar (Invented Case)',
    },
    summary: {
      standard:
        'Navigate a synthetic Delhi natural-market scenario featuring TVC survey slips, heritage-corridor restricted hours, MCD/NDMC fee challans, and Section 18 relocation review.',
      plain:
        'Practise running a stall in an invented Delhi market: survey papers, timed street zones, permit renewal receipts, and a relocation notice.',
    },
    ruleHighlights: {
      standard:
        'Requires valid TVC survey/CoV record, explicit distinction between PM SVANidhi Letter of Recommendation and CoV, and 30-day written Section 18 notice before relocation.',
      plain:
        'You need TVC survey proof or a vending certificate, official fee receipts (never unreceipted cash), and a written 30-day notice before any move.',
    },
    baselineMetrics: {
      permitCompliance: 48,
      livelihoodStability: 60,
      publicSpaceHarmony: 55,
      evictionProtection: 52,
      incomeContinuity: 58,
    },
    verifiedSourceIds: ['src-sva-2014', 'src-delhi-rules-2018', 'src-pm-svanidhi-2020'],
    flaggedSourceIds: ['src-stale-fee-circular-2025', 'src-unverified-chat-rumor'],
  },
  'ULB-MH-02': {
    id: 'ULB-MH-02',
    stateCode: 'MH',
    stateName: 'Maharashtra',
    ulbName: 'Sahyadri Station East Lane (Synthetic BMC TVC)',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Maharashtra — Synthetic ULB Ward MH-22',
    effectiveDate: '2016-09-01',
    label: {
      standard: 'Maharashtra (Synthetic BMC Ward) — Sahyadri Station Lane',
      plain: 'Maharashtra Example Market — Sahyadri Station Lane (Invented Case)',
    },
    summary: {
      standard:
        'Practice high-footfall station-approach vending under synthetic Maharashtra Rules: pedestrian clearance corridors, time-band regulation, perishable goods seizure safeguards, and alternative site distance checks.',
      plain:
        'Practise keeping a busy station-lane stall safe: keeping walkways clear, renewing permits on time, protecting fresh stock, and checking a move notice.',
    },
    ruleHighlights: {
      standard:
        'High commuter density requires clear 1.5m pedestrian passage, official municipal challan receipts, and TVC-approved alternative site allocation before shifting.',
      plain:
        'Busy station lanes need clear walking space, official fee receipts, and a fair new spot approved by the committee before moving.',
    },
    baselineMetrics: {
      permitCompliance: 50,
      livelihoodStability: 56,
      publicSpaceHarmony: 46,
      evictionProtection: 50,
      incomeContinuity: 62,
    },
    verifiedSourceIds: ['src-sva-2014', 'src-mh-rules-2016', 'src-pm-svanidhi-2020'],
    flaggedSourceIds: ['src-stale-fee-circular-2025', 'src-unverified-chat-rumor'],
  },
  'ULB-KA-03': {
    id: 'ULB-KA-03',
    stateCode: 'KA',
    stateName: 'Karnataka',
    ulbName: 'Kaveri Bus Stand Market (Synthetic BBMP TVC)',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Karnataka — Synthetic ULB Ward KA-09',
    effectiveDate: '2020-02-14',
    label: {
      standard: 'Karnataka (Synthetic BBMP Ward) — Kaveri Bus Stand Market',
      plain: 'Karnataka Example Market — Kaveri Bus Stand (Invented Case)',
    },
    summary: {
      standard:
        'Explore synthetic BBMP zonal vending plans, weekly haat/pushcart CoV categorisation, transparent digital fee receipts, and Section 20 grievance petitions.',
      plain:
        'Practise permit rules in an invented Karnataka bus-stand market: cart categories, digital fee receipts, and appealing unfair removal notices.',
    },
    ruleHighlights: {
      standard:
        'Emphasizes exact vendor category matching (stationary vs mobile), zero-cash digital/counter fee challans, and Section 19 perishable inventory release within 2 working days.',
      plain:
        'Match your permit type to your stall or pushcart, pay fees only through official receipts, and claim fresh goods back within 2 working days if seized.',
    },
    baselineMetrics: {
      permitCompliance: 54,
      livelihoodStability: 58,
      publicSpaceHarmony: 58,
      evictionProtection: 54,
      incomeContinuity: 56,
    },
    verifiedSourceIds: ['src-sva-2014', 'src-ka-rules-2020', 'src-pm-svanidhi-2020'],
    flaggedSourceIds: ['src-stale-fee-circular-2025', 'src-unverified-chat-rumor'],
  },
  'ULB-PEND-04': {
    id: 'ULB-PEND-04',
    stateCode: 'XX',
    stateName: 'Pending State/ULB Pack',
    ulbName: 'Narmada Riverfront Ward (Unpublished ULB Scheme)',
    synthetic: true,
    availability: 'unavailable',
    label: {
      standard: 'Narmada Riverfront Ward (Pending Official ULB Notification)',
      plain: 'Narmada Riverfront Market (Rules Not Published Yet)',
    },
    summary: {
      standard:
        'Placeholder ULB configuration demonstrating explicit unavailable-content handling when local TVC zone schedules have not yet been published.',
      plain:
        'This sample town has not published its local vending rules yet, so the simulator pauses instead of guessing.',
    },
    unavailableReason: {
      standard:
        'Local ULB vending-zone bye-laws and TVC fee schedules for this synthetic ward are marked pending official verification. Switch to an available State/ULB configuration to continue.',
      plain:
        'Local rules for this sample town are not verified yet. Please pick another city example above to keep practising.',
    },
  },
});

export const STREET_VENDOR_EVIDENCE_ITEMS = Object.freeze({
  'ev-tvc-survey-slip': {
    id: 'ev-tvc-survey-slip',
    category: 'survey_slip',
    synthetic: true,
    title: {
      standard: 'Synthetic TVC Survey Token #TVC-SYN-408 (Dated 2024-08-19)',
      plain: 'Sample Survey Slip #TVC-SYN-408',
    },
    summary: {
      standard:
        'Issued to fictional fruit & snack vendor Asha Devi (Stationary Pitch B-12) during the municipal baseline enumeration drive.',
      plain:
        'A paper slip showing Asha Devi (invented vendor) was counted in the city vendor survey at Stall B-12.',
    },
    clueHighlight: {
      standard:
        'Triggers Section 3(3) protection: a surveyed vendor awaiting CoV issuance cannot be summarily evicted prior to survey completion & certificate decision.',
      plain:
        'Key clue: Because she has a survey slip, the law protects her from sudden eviction before her certificate is decided.',
    },
    linkedSourceId: 'src-sva-2014',
  },
  'ev-svanidhi-brief': {
    id: 'ev-svanidhi-brief',
    category: 'scheme_brief',
    synthetic: true,
    title: {
      standard: 'PM SVANidhi LoR vs Certificate of Vending Comparison Sheet',
      plain: 'Loan Paper vs Vending Permit Fact Sheet',
    },
    summary: {
      standard:
        'Clarifies that a PM SVANidhi Letter of Recommendation (LoR) supports bank working-capital micro-loans, while a TVC Certificate of Vending (CoV) confers statutory street-vending rights.',
      plain:
        'Explains the difference: a loan recommendation helps get a bank loan, while a Certificate of Vending gives legal permission to vend.',
    },
    clueHighlight: {
      standard:
        'Key clue: Holding only a loan repayment passbook does not replace applying for or renewing a TVC Certificate of Vending.',
      plain:
        'Key clue: A bank loan paper alone is not your vending permit — you still need the TVC Certificate of Vending.',
    },
    linkedSourceId: 'src-pm-svanidhi-2020',
  },
  'ev-cov-checklist': {
    id: 'ev-cov-checklist',
    category: 'certificate',
    synthetic: true,
    title: {
      standard: 'Synthetic CoV Application Dossier (Fictional Pitch & Category)',
      plain: 'Sample Vending Certificate Checklist',
    },
    summary: {
      standard:
        'Lists non-sensitive application essentials: vendor category (Stationary/Mobile/Weekly Haat), pitch location, survey slip ID, and self-declaration undertaking.',
      plain:
        'Shows what goes into the form: whether your stall is fixed or moving, your spot, survey slip, and signed promise.',
    },
    clueHighlight: {
      standard:
        'Key clue: Accurate category declaration (Stationary vs Mobile) prevents technical rejection during inspection.',
      plain:
        'Key clue: Picking the right stall type (fixed spot vs moving cart) stops your permit from getting rejected.',
    },
    linkedSourceId: 'src-delhi-rules-2018',
  },
  'ev-zone-map': {
    id: 'ev-zone-map',
    category: 'zone_map',
    synthetic: true,
    title: {
      standard: 'Synthetic Ward Vending-Zone Demarcation Sketch (Map M-04)',
      plain: 'Sample Market Zone Map (Map M-04)',
    },
    summary: {
      standard:
        'Marks the market lane as a Restricted Vending Zone (07:00–21:00) with a mandatory 1.5m clear pedestrian corridor and emergency-vehicle lane.',
      plain:
        'Shows this street allows stalls from 7 AM to 9 PM as long as 1.5 metres of walkway stays clear for walkers and ambulances.',
    },
    clueHighlight: {
      standard:
        'Key clue: Stalls inside a designated natural market retain legal standing when aligned within the demarcated 1.5m pedestrian clearance line.',
      plain:
        'Key clue: Keeping your cart inside the marked line keeps the walkway open and protects your legal zone spot.',
    },
    linkedSourceId: 'src-mh-rules-2016',
  },
  'ev-footpath-width': {
    id: 'ev-footpath-width',
    category: 'zone_map',
    synthetic: true,
    title: {
      standard: 'Synthetic Pedestrian Flow & Natural Market Footfall Log',
      plain: 'Walkway Space & Customer Footfall Note',
    },
    summary: {
      standard:
        'Documents 65% of daily household grocery shoppers using this natural market between 17:00–20:00, alongside wheelchair/stroller clearance complaints at Corner B.',
      plain:
        'Shows most evening shoppers rely on this market, but Corner B gets blocked for wheelchairs and prams.',
    },
    clueHighlight: {
      standard:
        'Key clue: Re-aligning stalls slightly back and organising waste bins resolves RWA obstruction complaints without sacrificing peak evening earnings.',
      plain:
        'Key clue: Moving carts back behind the line and keeping bins tidy solves walker complaints without losing evening customers.',
    },
    linkedSourceId: 'src-ka-rules-2020',
  },
  'ev-fee-challan': {
    id: 'ev-fee-challan',
    category: 'fee_receipt',
    synthetic: true,
    title: {
      standard: 'Official ULB Periodic Vending-Fee Challan Sample (#CH-SYN-91)',
      plain: 'Sample Official Fee Receipt (#CH-SYN-91)',
    },
    summary: {
      standard:
        'Demonstrates a numbered municipal receipt issued at the ULB/TVC counter or official portal with transparent renewal date and fee breakup.',
      plain:
        'A numbered government receipt from the municipal counter or official website showing your renewal fee and expiry date.',
    },
    clueHighlight: {
      standard:
        'Key clue: Only numbered ULB/TVC receipts count as proof of renewal; unreceipted cash payments offer zero legal protection.',
      plain:
        'Key clue: Always get a numbered official receipt — handing cash without a receipt leaves you unprotected.',
    },
    linkedSourceId: 'src-sva-2014',
  },
  'ev-stale-fee-circular': {
    id: 'ev-stale-fee-circular',
    category: 'notice',
    synthetic: true,
    title: {
      standard: 'Flagged Older Fee Circular (2025 Review) vs Unverified Chat Flyer',
      plain: 'Old Fee Notice & Unverified Flyer Warning',
    },
    summary: {
      standard:
        'Compares a stale 2025 fee schedule (flagged >180 days since review) and an unverified chat message demanding immediate cash "spot-renewal".',
      plain:
        'Shows an outdated fee notice and a fake WhatsApp message asking for instant cash.',
    },
    clueHighlight: {
      standard:
        'Key clue: Verify current fee amounts directly with the ULB/TVC counter before paying; never act on unverified chat forwards.',
      plain:
        'Key clue: Check the latest official fee at the municipal desk — ignore rumour messages demanding quick cash.',
    },
    linkedSourceId: 'src-stale-fee-circular-2025',
  },
  'ev-seizure-memo': {
    id: 'ev-seizure-memo',
    category: 'seizure_memo',
    synthetic: true,
    title: {
      standard: 'Section 19 Inventory & Seizure Memo Reference Sheet',
      plain: 'Rules When Goods Are Picked Up (Section 19)',
    },
    summary: {
      standard:
        'Details mandatory itemized seizure list (Panchnama/inventory memo) signed at spot, fee caps, and release of perishable goods within 2 working days.',
      plain:
        'Officers must give a written list of any goods taken, and fresh food items must be returned within 2 working days after paying the prescribed fee.',
    },
    clueHighlight: {
      standard:
        'Key clue: Requesting a written inventory memo and producing CoV/survey proof protects perishable stock from permanent loss.',
      plain:
        'Key clue: Ask for a written list of items taken and show your permit slip so fresh produce can be released within 2 working days.',
    },
    linkedSourceId: 'src-sva-2014',
  },
  'ev-relocation-notice': {
    id: 'ev-relocation-notice',
    category: 'notice',
    synthetic: true,
    title: {
      standard: 'Synthetic Relocation Order Draft #REL-SYN-17 (Dated 2026-12-01)',
      plain: 'Sample Market Move Notice #REL-SYN-17',
    },
    summary: {
      standard:
        'Cites upcoming drain-widening work and proposes shifting 14 stalls from Naya Chowk to an unlit back-alley plot with a 7-day oral warning.',
      plain:
        'Says drain work is starting and asks 14 stalls to move in 7 days to a dark back lane without a written 30-day order.',
    },
    clueHighlight: {
      standard:
        'Key clue: Under Section 18, relocation requires a 30-day written notice, TVC consultation, and an alternative site with comparable livelihood viability.',
      plain:
        'Key clue: By law (Section 18), you must get a written 30-day notice and a fair new spot with customer footfall — not a 7-day verbal order.',
    },
    linkedSourceId: 'src-sva-2014',
  },
  'ev-alt-site-survey': {
    id: 'ev-alt-site-survey',
    category: 'zone_map',
    synthetic: true,
    title: {
      standard: 'Synthetic Alternative Site Comparison: Back-Alley Plot vs Transit Plaza',
      plain: 'Comparing Two Possible New Market Spots',
    },
    summary: {
      standard:
        'Site A (Back-Alley) has ~12% footfall and no water/shade; Site B (Community Transit Plaza, 180m away) retains ~82% pedestrian traffic and basic lighting.',
      plain:
        'Spot A (back lane) has almost no shoppers and no shade. Spot B (near bus plaza, 180m away) has most shoppers and proper lighting.',
    },
    clueHighlight: {
      standard:
        'Key clue: Evidence-backed representation to the TVC comparing Site A vs Site B preserves vendor income while allowing municipal drain repairs.',
      plain:
        'Key clue: Showing the committee how Spot B keeps shoppers nearby lets city drain work proceed without wiping out your daily income.',
    },
    linkedSourceId: 'src-mh-rules-2016',
  },
  'ev-livelihood-ledger': {
    id: 'ev-livelihood-ledger',
    category: 'livelihood_ledger',
    synthetic: true,
    title: {
      standard: 'Synthetic Daily Earnings & Perishable Stock Ledger (Sample)',
      plain: 'Sample Daily Sales & Spoilage Notebook',
    },
    summary: {
      standard:
        'Fictional vendor ledger showing INR 900–1,200 daily turnover, 40% perishable greens, and INR 10,000 PM SVANidhi working-capital repayment cycle.',
      plain:
        'Sample notebook showing how even 5 days of forced closure ruins fresh stock and makes weekly loan repayments hard.',
    },
    clueHighlight: {
      standard:
        'Key clue: Phased relocation with a 30-day transition window and TVC-verified alternative pitches prevents sudden working-capital default.',
      plain:
        'Key clue: A planned 30-day move to a busy nearby spot keeps fresh goods selling and protects loan repayments.',
    },
    linkedSourceId: 'src-pm-svanidhi-2020',
  },
});

export const STREET_VENDOR_DIALOGUES = Object.freeze({
  'dlg-tvc-survey': {
    id: 'dlg-tvc-survey',
    speakerRole: 'tvc_member',
    speakerName: 'Meera Nair (Fictional TVC Vendor Representative)',
    stance: {
      standard: 'Procedural Protection & Collective Verification',
      plain: 'Wants all surveyed vendors protected with proper papers',
    },
    line: {
      standard:
        '"Keep your TVC survey token safe and verify your name on the ward draft roll before paying anyone. Section 3(3) protects surveyed vendors while certificates are processed."',
      plain:
        '"Hold on to your survey slip and check your name on the ward list. Nobody should force you out before your certificate is decided."',
    },
    takeaway: {
      standard: 'Check official TVC roll & avoid informal middlemen.',
      plain: 'Verify your name on the official list first.',
    },
  },
  'dlg-vendor-peer-s1': {
    id: 'dlg-vendor-peer-s1',
    speakerRole: 'vendor_union',
    speakerName: 'Ramesh Verma (Fictional Pushcart Vendor)',
    stance: {
      standard: 'Cautioned Against Confusing Loan Papers With Permits',
      plain: 'Warns not to mix up bank loan papers with vending permits',
    },
    line: {
      standard:
        '"Last year a few of us thought our PM SVANidhi loan passbook was enough during a ward inspection. The inspector asked for our Certificate of Vending or TVC survey slip!"',
      plain:
        '"Some of us thought our bank loan passbook was our stall permit, but inspectors check for the Certificate of Vending or survey slip."',
    },
    takeaway: {
      standard: 'PM SVANidhi LoR supports credit; CoV secures vending space.',
      plain: 'Get both: CoV for vending rights, SVANidhi only if you need a loan.',
    },
  },
  'dlg-ulb-officer-s1': {
    id: 'dlg-ulb-officer-s1',
    speakerRole: 'ulb_officer',
    speakerName: 'S. Kulkarni (Fictional ULB Nodal Officer)',
    stance: {
      standard: 'Record Accuracy & Zero Cash Shortcuts',
      plain: 'Needs matching stall details on official forms',
    },
    line: {
      standard:
        '"Applications get held up when stationary vendors tick mobile category or omit pitch coordinates. Submit via the TVC desk with your survey slip—there is no agent fee."',
      plain:
        '"Forms get delayed when fixed stalls mark moving cart by mistake. Apply at the TVC desk with your survey slip—never pay an agent."',
    },
    takeaway: {
      standard: 'Accurate category & official counter filing prevent delays.',
      plain: 'Pick the exact stall type and file directly at the official desk.',
    },
  },
  'dlg-rwa-commuter-s2': {
    id: 'dlg-rwa-commuter-s2',
    speakerRole: 'rwa_commuter',
    speakerName: 'Ananya Deshmukh (Fictional Commuter & Accessibility Volunteer)',
    stance: {
      standard: 'Walkway Safety & Accessible Passage',
      plain: 'Needs clear footpath space for elders and wheelchairs',
    },
    line: {
      standard:
        '"We value buying fresh vegetables on our walk home, but overflowing crates near Corner B block wheelchair ramps and push strollers into traffic."',
      plain:
        '"We like buying fresh produce near the stop, we just need crates kept inside the line so wheelchairs and elders can pass safely."',
    },
    takeaway: {
      standard: 'Keeping 1.5m footpath clear builds neighbourhood support.',
      plain: 'Leaving walking space clear keeps commuters on your side.',
    },
  },
  'dlg-vendor-union-s2': {
    id: 'dlg-vendor-union-s2',
    speakerRole: 'vendor_union',
    speakerName: 'Farida Begum (Fictional Natural Market Association Secretary)',
    stance: {
      standard: 'Natural Market Continuity & Shared Standards',
      plain: 'Defends historic market while keeping lanes tidy',
    },
    line: {
      standard:
        '"This market has served commuters for 25 years. If all 18 stalls paint a shared 1.5m yellow clearance line and use covered bins, the TVC has strong grounds to keep it open."',
      plain:
        '"Shoppers have come here for 25 years. If all stalls stay behind a 1.5m painted line and keep bins covered, the committee will back us."',
    },
    takeaway: {
      standard: 'Self-regulation strengthens formal TVC zone recognition.',
      plain: 'Neat stalls and clear walkways help protect the market.',
    },
  },
  'dlg-ulb-cashier-s3': {
    id: 'dlg-ulb-cashier-s3',
    speakerRole: 'ulb_officer',
    speakerName: 'K. Venkatesh (Fictional Municipal Revenue Clerk)',
    stance: {
      standard: 'Receipted Renewal & Verification Against Stale Rates',
      plain: 'Issues numbered receipts and checks current rates',
    },
    line: {
      standard:
        '"Ignore that circulating 2025 penalty chart and any WhatsApp cash collector. Renew at the official portal or ward counter so you receive a numbered challan receipt."',
      plain:
        '"Do not pay anyone in cash from a chat message. Use the official counter or website so you get a numbered receipt."',
    },
    takeaway: {
      standard: 'Verify current ULB fee rate and keep numbered challans.',
      plain: 'Always verify the latest rate and keep your numbered receipt.',
    },
  },
  'dlg-inspector-seizure-s3': {
    id: 'dlg-inspector-seizure-s3',
    speakerRole: 'tvc_member',
    speakerName: 'Harpreet Singh (Fictional TVC Inspection Observer)',
    stance: {
      standard: 'Section 19 Seizure Safeguards & Perishable Priority',
      plain: 'Ensures written item lists and fast release for fresh goods',
    },
    line: {
      standard:
        '"Even if a cart is temporarily impounded for zone breach, Section 19 requires an itemized seizure memo on the spot and release of perishables within two working days."',
      plain:
        '"If officers pick up goods, they must give a written item list right away, and fresh fruits or vegetables must be released within two working days."',
    },
    takeaway: {
      standard: 'Demand written inventory memo; prioritize perishable release.',
      plain: 'Always ask for the written item list and apply fast for fresh goods.',
    },
  },
  'dlg-union-relocation-s4': {
    id: 'dlg-union-relocation-s4',
    speakerRole: 'vendor_union',
    speakerName: 'Farida Begum (Fictional Natural Market Association Secretary)',
    stance: {
      standard: 'Section 18 Notice & Viable Alternative Site',
      plain: 'Insists on 30-day notice and a busy replacement spot',
    },
    line: {
      standard:
        '"A 7-day oral order to a deserted back lane would wipe out 80% of our daily sales. Let us request the 30-day written Section 18 process and propose the Transit Plaza."',
      plain:
        '"Moving in 7 days to an empty back lane will kill our sales. Let us ask for the legal 30-day written notice and the bus plaza spot."',
    },
    takeaway: {
      standard: 'Challenge inadequate notice with constructive site data.',
      plain: 'Ask for the 30-day written notice and show why the bus plaza works.',
    },
  },
  'dlg-tvc-chair-s4': {
    id: 'dlg-tvc-chair-s4',
    speakerRole: 'tvc_member',
    speakerName: 'Meera Nair (Fictional TVC Vendor Representative)',
    stance: {
      standard: 'Balanced Civic Space & Section 20 Redressal',
      plain: 'Supports fair relocation and written grievance records',
    },
    line: {
      standard:
        '"When we submit footfall evidence, drain-work timelines, and our CoV receipts together to the TVC and Section 20 Grievance Committee, relocation becomes orderly and fair."',
      plain:
        '"Bringing shopper counts, permit receipts, and a clear transition plan to the committee helps everyone—workers keep earnings and drains get fixed."',
    },
    takeaway: {
      standard: 'Structured evidence + Section 20 channel protects livelihoods.',
      plain: 'Combine receipts, shopper proof, and the appeal committee for fair results.',
    },
  },
});

export const STREET_VENDOR_LEVELS = Object.freeze([
  {
    id: 'stage-1-certificates',
    order: 1,
    domain: 'vendor_certificates_survey',
    title: {
      standard: 'Stage 1: TVC Survey, Certificate of Vending (CoV) & Scheme Separation',
      plain: 'Stage 1: Vendor Survey, Vending Certificate & Loan Difference',
      i18nKey: 'vendorSim.stage1Title',
    },
    objective: {
      standard:
        'Gather survey evidence, separate vending permits from micro-credit loan schemes, and file a valid Certificate of Vending (CoV) record without informal shortcuts.',
      plain:
        'Check your survey slip, tell a vending permit apart from a bank loan paper, and file an accurate certificate form without middlemen.',
    },
    entryNodeId: 's1-n1',
    nodes: [
      {
        id: 's1-n1',
        title: {
          standard: 'Inspection at Pitch B-12: Survey Slip vs Informal Agent Offer',
          plain: 'Inspection Check: Survey Slip vs Paid Middleman',
        },
        prompt: {
          standard:
            'A synthetic ward inspection reaches Pitch B-12. You hold a TVC Survey Token (#TVC-SYN-408), while an informal broker offers a "same-day plastic card" for cash and asks for personal bank/Aadhaar copies. What is your first move?',
          plain:
            'Inspectors visit your fictional stall. You have a survey slip, while an outsider offers a quick card for cash and asks for Aadhaar/bank details. What do you do?',
        },
        evidenceIds: ['ev-tvc-survey-slip', 'ev-svanidhi-brief'],
        dialogueIds: ['dlg-tvc-survey', 'dlg-vendor-peer-s1'],
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'Inspect the TVC Survey Token evidence first: Section 3(3) of the 2014 Act bars eviction before the survey is completed and CoV is decided.',
              plain:
                'Hint: Check your survey slip note first — the law protects surveyed vendors while their certificate is being processed.',
            },
          },
        ],
        preferredOptionId: 's1-n1-opt-official',
        preferredEvidenceSummary: {
          standard:
            'Presenting your TVC Survey Token and verifying your listing on the official ULB/TVC draft roll invokes Section 3(3) statutory protection without paying unreceipted cash or sharing sensitive IDs.',
          plain:
            'Showing your survey slip and checking the official TVC list protects your stall by law without paying middlemen or sharing private ID numbers.',
        },
        options: [
          {
            id: 's1-n1-opt-official',
            label: {
              standard:
                'Present the TVC Survey Token (#TVC-SYN-408), verify your listing on the official ward draft roll, and refuse the cash broker.',
              plain:
                'Show your official survey slip, check your name on the municipal list, and say no to the cash agent.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 14,
              livelihoodStability: 10,
              publicSpaceHarmony: 4,
              evictionProtection: 16,
              incomeContinuity: 6,
            },
            reasoning: {
              standard:
                'Section 3(3) of the Street Vendors Act, 2014 shields surveyed vendors from eviction until survey completion and CoV issuance. Refusing cash middlemen also protects your working capital and sensitive identity data.',
              plain:
                'Your survey slip gives legal protection against sudden eviction, and saying no to cash agents keeps your money and private documents safe.',
            },
            nextNodeId: 's1-n2',
            evidenceSourceIds: ['src-sva-2014', 'src-delhi-rules-2018'],
          },
          {
            id: 's1-n1-opt-svanidhi',
            label: {
              standard:
                'Show only your PM SVANidhi loan repayment passbook and skip checking the TVC survey roll.',
              plain:
                'Show only a bank loan passbook and ignore checking the TVC vendor list.',
            },
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              permitCompliance: 2,
              livelihoodStability: 2,
              publicSpaceHarmony: 0,
              evictionProtection: -4,
              incomeContinuity: 0,
            },
            reasoning: {
              standard:
                'A PM SVANidhi loan record proves micro-credit participation, not a TVC Certificate of Vending or pitch allotment. You still need your TVC survey/CoV record to secure your stall space.',
              plain:
                'A bank loan book helps with credit, not stall permission. Inspectors still need your TVC survey slip or vending certificate.',
            },
            nextNodeId: 's1-n2',
            evidenceSourceIds: ['src-pm-svanidhi-2020', 'src-sva-2014'],
          },
          {
            id: 's1-n1-opt-broker',
            label: {
              standard:
                'Pay the informal broker in cash and hand over sensitive ID copies for a "fast-track" card.',
              plain:
                'Pay the middleman in cash and hand over private ID copies for a quick card.',
            },
            points: 0,
            outcomeKind: 'livelihood_strain',
            metricDeltas: {
              permitCompliance: -12,
              livelihoodStability: -8,
              publicSpaceHarmony: -4,
              evictionProtection: -12,
              incomeContinuity: -14,
            },
            reasoning: {
              standard:
                'Informal laminated cards carry zero legal validity under State Street Vending Rules, drain daily cash reserves, and expose personal data unnecessarily.',
              plain:
                'Fake cards from middlemen have no legal power, waste your daily earnings, and put your private information at risk.',
            },
            nextNodeId: 's1-n2',
            evidenceSourceIds: ['src-unverified-chat-rumor', 'src-sva-2014'],
          },
        ],
      },
      {
        id: 's1-n2',
        title: {
          standard: 'Filing Your Certificate of Vending (CoV) Category & Pitch Record',
          plain: 'Choosing the Right Stall Type on Your Certificate Form',
        },
        prompt: {
          standard:
            'At the ULB TVC helpdesk, you prepare your CoV application for a fixed daily vegetable table (6 ft x 4 ft). How should you classify and document the application?',
          plain:
            'At the municipal helpdesk, you fill out your Certificate of Vending form for a fixed daily vegetable table. How should you submit it?',
        },
        evidenceIds: ['ev-cov-checklist'],
        dialogueIds: ['dlg-ulb-officer-s1'],
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Check the CoV Checklist & ULB Officer dialogue: matching your true operational category (Stationary vs Mobile) avoids inspection mismatch.',
              plain:
                'Hint: Match your form to how you actually work — a fixed table is "Stationary", not a moving pushcart.',
            },
          },
        ],
        preferredOptionId: 's1-n2-opt-stationary',
        preferredEvidenceSummary: {
          standard:
            'Declaring Stationary Vendor with exact pitch coordinates, survey slip reference, and self-declaration undertaking aligns with Section 4 CoV rules and prevents compliance disputes.',
          plain:
            'Marking "Stationary Vendor" with your spot details and survey slip makes your certificate match your real stall and prevents future trouble.',
        },
        options: [
          {
            id: 's1-n2-opt-stationary',
            label: {
              standard:
                'Declare Stationary Vendor category with pitch sketch, TVC survey ID, and signed self-declaration at the official counter.',
              plain:
                'Mark Fixed (Stationary) Stall, attach your survey ID and spot details, and submit at the official desk.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 16,
              livelihoodStability: 12,
              publicSpaceHarmony: 6,
              evictionProtection: 10,
              incomeContinuity: 6,
            },
            reasoning: {
              standard:
                'Accurate categorisation under Section 2(m) & Section 4 ensures your issued CoV protects your fixed stall footprint and prevents cancellation for misdeclaration.',
              plain:
                'Filing the right category means your certificate legally covers your fixed stall spot.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014', 'src-ka-rules-2020'],
          },
          {
            id: 's1-n2-opt-mobile',
            label: {
              standard:
                'Tick "Mobile Vendor" because someone told you mobile permits are approved faster, even though your table stays fixed.',
              plain:
                'Tick "Moving Cart" hoping for faster approval, even though your table stays in one spot.',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              permitCompliance: -4,
              livelihoodStability: -4,
              publicSpaceHarmony: 0,
              evictionProtection: -6,
              incomeContinuity: 0,
            },
            reasoning: {
              standard:
                'A Mobile CoV does not authorize occupying a stationary pitch, creating vulnerability during zone inspections.',
              plain:
                'A moving-cart permit does not let you keep a fixed table in one place, which can cause trouble during checks.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-delhi-rules-2018', 'src-sva-2014'],
          },
        ],
      },
    ],
  },
  {
    id: 'stage-2-vending-zones',
    order: 2,
    domain: 'vending_zones_public_space',
    title: {
      standard: 'Stage 2: Vending Zones, Natural Markets & Public Space Balance',
      plain: 'Stage 2: Market Zones & Sharing Walkway Space',
      i18nKey: 'vendorSim.stage2Title',
    },
    objective: {
      standard:
        'Balance daily footfall in a designated natural market against pedestrian accessibility, restricted time bands, and TVC carrying-capacity limits.',
      plain:
        'Keep customers coming to your natural market while leaving clear walking space and following market hours.',
    },
    entryNodeId: 's2-n1',
    nodes: [
      {
        id: 's2-n1',
        title: {
          standard: 'Walkway Bottleneck & Restricted Zone Markings (Corner B)',
          plain: 'Crowded Footpath Complaint at Corner B',
        },
        prompt: {
          standard:
            'Commuters and wheelchair users report that crates extending past the yellow line at Corner B block the pedestrian ramp during evening peak hours (17:00–20:00). How do you respond with the market association?',
          plain:
            'Walkers and wheelchair users say crates sticking out past the yellow line block the ramp during busy evening hours. What should your market group do?',
        },
        evidenceIds: ['ev-zone-map', 'ev-footpath-width'],
        dialogueIds: ['dlg-rwa-commuter-s2', 'dlg-vendor-union-s2'],
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'Review Map M-04 and the commuter dialogue: preserving a 1.5m unobstructed walkway lets the market stay in its high-footfall spot.',
              plain:
                'Hint: Check Map M-04 — keeping a 1.5m clear path keeps shoppers happy and protects your market zone.',
            },
          },
        ],
        preferredOptionId: 's2-n1-opt-clearance',
        preferredEvidenceSummary: {
          standard:
            'Co-organizing a strict 1.5m clearance line, vertical crate stacking, and covered waste bins preserves evening shopper access while satisfying accessibility and fire-lane norms.',
          plain:
            'Keeping crates behind the 1.5m line and using covered bins keeps the ramp open for wheelchairs without losing evening customers.',
        },
        options: [
          {
            id: 's2-n1-opt-clearance',
            label: {
              standard:
                'Align stalls strictly behind the 1.5m yellow clearance line, stack crates vertically within the pitch, and add shared covered bins.',
              plain:
                'Keep all stalls and crates behind the 1.5m yellow line and use shared covered bins.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 10,
              livelihoodStability: 8,
              publicSpaceHarmony: 18,
              evictionProtection: 10,
              incomeContinuity: 6,
            },
            reasoning: {
              standard:
                'Respecting carrying-capacity and pedestrian accessibility norms removes the primary trigger for No-Vending re-classification while keeping prime evening footfall intact.',
              plain:
                'Clear walkways stop complaints, protect wheelchair access, and keep your stalls in the busy evening market.',
            },
            nextNodeId: 's2-n2',
            evidenceSourceIds: ['src-mh-rules-2016', 'src-sva-2014'],
          },
          {
            id: 's2-n1-opt-ignore',
            label: {
              standard:
                'Leave crates across the ramp during rush hour because evening sales are highest.',
              plain:
                'Leave crates on the walkway during rush hour to get more quick sales.',
            },
            points: 0,
            outcomeKind: 'livelihood_strain',
            metricDeltas: {
              permitCompliance: -10,
              livelihoodStability: -8,
              publicSpaceHarmony: -18,
              evictionProtection: -12,
              incomeContinuity: -4,
            },
            reasoning: {
              standard:
                'Persistent footpath and ramp obstruction invites formal safety complaints and strengthens demands to declare the stretch a No-Vending Zone.',
              plain:
                'Blocking wheelchair ramps triggers safety complaints that can get the whole street declared a No-Vending Zone.',
            },
            nextNodeId: 's2-n2',
            evidenceSourceIds: ['src-ka-rules-2020', 'src-sva-2014'],
          },
        ],
      },
      {
        id: 's2-n2',
        title: {
          standard: 'Restricted-Zone Time Windows & Carrying-Capacity Allocation',
          plain: 'Sharing Busy Market Hours Fairly',
        },
        prompt: {
          standard:
            'The ULB proposes converting a congested lane into a Restricted Vending Zone (07:00–21:00) with time-shared evening slots. How should vendors engage with the TVC consultation?',
          plain:
            'The city proposes fixed market hours (7 AM to 9 PM) to ease crowding. How should vendors respond in the committee meeting?',
        },
        evidenceIds: ['ev-zone-map'],
        dialogueIds: ['dlg-vendor-union-s2', 'dlg-rwa-commuter-s2'],
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Under the 2014 Act, TVCs must demarcate natural markets and allocate time/space transparently rather than imposing arbitrary unnotified bans.',
              plain:
                'Hint: Join the committee meeting with footfall facts so fair hours and spots are written down officially.',
            },
          },
        ],
        preferredOptionId: 's2-n2-opt-tvc-protocol',
        preferredEvidenceSummary: {
          standard:
            'Participating in the TVC demarcation hearing with documented peak-hour shopper counts secures formal Restricted Vending Zone status and transparent roster rules.',
          plain:
            'Showing peak-hour shopper counts at the committee meeting secures written permission for fair daytime and evening hours.',
        },
        options: [
          {
            id: 's2-n2-opt-tvc-protocol',
            label: {
              standard:
                'Submit natural-market footfall logs to the TVC and co-design written morning/evening slot boundaries with clear signage.',
              plain:
                'Bring shopper count notes to the committee and agree on clear written morning and evening slot rules.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 12,
              livelihoodStability: 12,
              publicSpaceHarmony: 12,
              evictionProtection: 10,
              incomeContinuity: 8,
            },
            reasoning: {
              standard:
                'Written TVC zone notification converts informal tolerance into enforceable legal standing under Section 3 and Schedule II principles.',
              plain:
                'Written committee rules turn informal permission into real legal protection for your stall hours.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014', 'src-delhi-rules-2018'],
          },
          {
            id: 's2-n2-opt-boycott',
            label: {
              standard:
                'Skip the TVC consultation completely and operate unnotified late-night extensions.',
              plain:
                'Skip the committee meeting and stay open past closing time anyway.',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              permitCompliance: -8,
              livelihoodStability: -4,
              publicSpaceHarmony: -10,
              evictionProtection: -8,
              incomeContinuity: 2,
            },
            reasoning: {
              standard:
                'Operating outside notified Restricted Zone timings without TVC dialogue risks repeat penalties and weakens collective bargaining.',
              plain:
                'Skipping the meeting and breaking closing times leads to fines and weakens support from the committee.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-mh-rules-2016'],
          },
        ],
      },
    ],
  },
  {
    id: 'stage-3-renewal-seizure',
    order: 3,
    domain: 'permit_renewal_seizure_safeguards',
    title: {
      standard: 'Stage 3: CoV Renewal, Official Fee Challans & Section 19 Safeguards',
      plain: 'Stage 3: Renewing Permits & Protecting Fresh Stock',
      i18nKey: 'vendorSim.stage3Title',
    },
    objective: {
      standard:
        'Navigate permit renewal using verified fee schedules and numbered receipts, reject stale/unverified payment demands, and apply Section 19 seizure protections.',
      plain:
        'Renew your permit using official receipts, spot outdated or fake fee notices, and protect fresh goods if seized.',
    },
    entryNodeId: 's3-n1',
    nodes: [
      {
        id: 's3-n1',
        title: {
          standard: 'Annual Renewal: Flagged Rumour vs Official Fee Challan',
          plain: 'Permit Renewal: Official Receipt vs Rumour Notice',
        },
        prompt: {
          standard:
            'Your CoV renewal window opens. A market chat forward claims fees tripled overnight and urges immediate cash payment; meanwhile a 2025 circular on the wall looks outdated. How do you renew?',
          plain:
            'It is time to renew your permit. A chat message says fees tripled and asks for cash now, and an old 2025 notice hangs on a wall. How do you pay?',
        },
        evidenceIds: ['ev-fee-challan', 'ev-stale-fee-circular'],
        dialogueIds: ['dlg-ulb-cashier-s3'],
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'Check the provenance flags: the chat forward is UNVERIFIED_SOURCE and the 2025 circular is STALE_SOURCE (>180 days). Always confirm at the official ULB/TVC counter.',
              plain:
                'Hint: Both the chat message and old 2025 poster are flagged unreliable. Confirm the current fee at the municipal desk and get a numbered receipt.',
            },
          },
        ],
        preferredOptionId: 's3-n1-opt-challan',
        preferredEvidenceSummary: {
          standard:
            'Confirming the active ULB fee schedule and obtaining a numbered municipal challan (#CH-SYN-91 pattern) ensures valid CoV renewal and blocks extortion.',
          plain:
            'Checking the real current fee at the municipal desk and keeping a numbered receipt keeps your permit valid and saves you from scams.',
        },
        options: [
          {
            id: 's3-n1-opt-challan',
            label: {
              standard:
                'Verify the current fee rate at the ULB/TVC counter or official portal and obtain a numbered fee challan receipt.',
              plain:
                'Check the official rate at the municipal counter or portal and keep your numbered payment receipt.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 16,
              livelihoodStability: 10,
              publicSpaceHarmony: 4,
              evictionProtection: 12,
              incomeContinuity: 10,
            },
            reasoning: {
              standard:
                'Verified numbered receipts prove timely renewal under State rules and prevent wrongful cancellation or double-charging.',
              plain:
                'An official numbered receipt proves you renewed on time and prevents anyone from charging you twice.',
            },
            nextNodeId: 's3-n2',
            evidenceSourceIds: ['src-sva-2014', 'src-ka-rules-2020'],
          },
          {
            id: 's3-n1-opt-stale-cash',
            label: {
              standard:
                'Pay the higher cash amount shown in the unverified chat forward to a private collector without a receipt.',
              plain:
                'Pay the higher cash amount from the chat message without a receipt.',
            },
            points: 0,
            outcomeKind: 'livelihood_strain',
            metricDeltas: {
              permitCompliance: -12,
              livelihoodStability: -8,
              publicSpaceHarmony: 0,
              evictionProtection: -10,
              incomeContinuity: -16,
            },
            reasoning: {
              standard:
                'Acting on unverified or stale circulars without an official ULB receipt leaves your renewal unrecorded and reduces working capital.',
              plain:
                'Paying cash without an official receipt loses your money and leaves your permit unrenewed in city records.',
            },
            nextNodeId: 's3-n2',
            evidenceSourceIds: ['src-unverified-chat-rumor', 'src-stale-fee-circular-2025'],
          },
        ],
      },
      {
        id: 's3-n2',
        title: {
          standard: 'Temporary Goods Seizure Check (Section 19 Perishable Goods)',
          plain: 'Protecting Fresh Produce During an Inspection Check',
        },
        prompt: {
          standard:
            'During an unscheduled clearance drive affecting an adjacent cart carrying fresh tomatoes and greens, enforcement staff begin loading crates onto a truck. What statutory safeguard should be invoked immediately?',
          plain:
            'During a sudden inspection, staff start loading a cart’s fresh tomatoes and greens onto a truck. What rule protects the vendor right away?',
        },
        evidenceIds: ['ev-seizure-memo'],
        dialogueIds: ['dlg-inspector-seizure-s3'],
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Section 19 requires an itemized seizure memo signed on the spot and release of perishable goods within 2 working days.',
              plain:
                'Hint: Ask for a written list of every item taken right away — fresh foods must be released within 2 working days.',
            },
          },
        ],
        preferredOptionId: 's3-n2-opt-sec19',
        preferredEvidenceSummary: {
          standard:
            'Invoking Section 19 for a signed itemized seizure memo, producing CoV/challan proof, and filing an immediate perishable-release claim minimizes spoilage loss.',
          plain:
            'Asking for a written item list under Section 19, showing permit receipts, and claiming fresh goods within 2 working days saves stock from spoiling.',
        },
        options: [
          {
            id: 's3-n2-opt-sec19',
            label: {
              standard:
                'Request a signed itemized Section 19 seizure memo on the spot, show CoV/fee receipt, and apply for perishable release within 2 working days.',
              plain:
                'Ask for a written item list on the spot, show permit receipts, and apply to get fresh goods back within 2 working days.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 10,
              livelihoodStability: 12,
              publicSpaceHarmony: 4,
              evictionProtection: 16,
              incomeContinuity: 14,
            },
            reasoning: {
              standard:
                'Without an itemized Panchnama/seizure memo, vendors cannot prove stock quantity or recover perishables within the statutory 2-day Section 19 window.',
              plain:
                'A written list proves what was taken so fresh food can be released fast before it spoils.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014'],
          },
          {
            id: 's3-n2-opt-walk-away',
            label: {
              standard:
                'Leave without asking for an inventory list and wait two weeks before visiting the municipal yard.',
              plain:
                'Leave without any written list and wait two weeks before checking the storage yard.',
            },
            points: 4,
            outcomeKind: 'livelihood_strain',
            metricDeltas: {
              permitCompliance: -4,
              livelihoodStability: -10,
              publicSpaceHarmony: 0,
              evictionProtection: -12,
              incomeContinuity: -18,
            },
            reasoning: {
              standard:
                'Delaying past the Section 19 perishable window causes total spoilage loss and leaves no evidentiary record of seized inventory.',
              plain:
                'Waiting two weeks means fresh vegetables spoil completely and there is no proof of what was taken.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014'],
          },
        ],
      },
    ],
  },
  {
    id: 'stage-4-relocation-livelihood',
    order: 4,
    domain: 'relocation_notice_livelihood',
    title: {
      standard: 'Stage 4: Section 18 Relocation Notice, Livelihood Impact & Redressal',
      plain: 'Stage 4: Checking a Move Notice & Protecting Your Income',
      i18nKey: 'vendorSim.stage4Title',
    },
    objective: {
      standard:
        'Audit a relocation order against Section 18 safeguards, compare alternative sites using livelihood evidence, and use TVC / Section 20 channels constructively.',
      plain:
        'Check if a move notice gives 30 days and a fair new spot, use sales facts to protect your income, and appeal fairly.',
    },
    entryNodeId: 's4-n1',
    nodes: [
      {
        id: 's4-n1',
        title: {
          standard: 'Auditing a 7-Day Oral Relocation Order vs Section 18 Rules',
          plain: '7-Day Verbal Move Warning vs 30-Day Written Notice',
        },
        prompt: {
          standard:
            'Because of stormwater drain repairs, a site supervisor tells 14 vendors verbally to vacate within 7 days to an unlit back-alley plot. You inspect Notice #REL-SYN-17 and the Alternative Site Survey. What is the right statutory step?',
          plain:
            'For drain repair work, a supervisor tells 14 stalls verbally to move in 7 days to a dark back lane. You check the notice and new-spot survey. What should you do?',
        },
        evidenceIds: ['ev-relocation-notice', 'ev-alt-site-survey'],
        dialogueIds: ['dlg-union-relocation-s4'],
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'Compare Notice #REL-SYN-17 against Section 18: relocation requires a written 30-day notice, TVC consultation, and an alternative site with comparable footfall and amenities.',
              plain:
                'Hint: Section 18 requires a written 30-day notice and a fair new spot with shoppers, like the Transit Plaza (Site B).',
            },
          },
        ],
        preferredOptionId: 's4-n1-opt-sec18',
        preferredEvidenceSummary: {
          standard:
            'Requesting a formal 30-day written Section 18 notice and submitting the Site B (Transit Plaza) footfall comparison to the TVC protects livelihood viability while accommodating drain repairs.',
          plain:
            'Asking for the legal 30-day written notice and proposing the busy Transit Plaza spot protects earnings while drain work proceeds.',
        },
        options: [
          {
            id: 's4-n1-opt-sec18',
            label: {
              standard:
                'Invoke Section 18 in writing with the TVC: request the mandatory 30-day written notice and propose Site B (Transit Plaza, 82% footfall) over the unlit alley.',
              plain:
                'Ask the committee in writing for the 30-day legal notice and propose the busier Transit Plaza spot instead of the dark alley.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 12,
              livelihoodStability: 16,
              publicSpaceHarmony: 10,
              evictionProtection: 16,
              incomeContinuity: 14,
            },
            reasoning: {
              standard:
                'Section 18 of the 2014 Act prohibits forced relocation without 30 days written notice and requires allocating a viable alternative site in consultation with the TVC.',
              plain:
                'The law requires a 30-day written notice and a fair replacement spot with real customer footfall.',
            },
            nextNodeId: 's4-n2',
            evidenceSourceIds: ['src-sva-2014', 'src-mh-rules-2016'],
          },
          {
            id: 's4-n1-opt-accept-alley',
            label: {
              standard:
                'Accept the 7-day verbal move to the unlit back alley immediately without notifying the TVC.',
              plain:
                'Move in 7 days to the empty back lane right away without telling the committee.',
            },
            points: 6,
            outcomeKind: 'livelihood_strain',
            metricDeltas: {
              permitCompliance: 0,
              livelihoodStability: -14,
              publicSpaceHarmony: 4,
              evictionProtection: -10,
              incomeContinuity: -20,
            },
            reasoning: {
              standard:
                'Moving to a 12%-footfall unlit alley without TVC pitch allotment triggers severe income loss, spoilage of perishable stock, and loan repayment stress.',
              plain:
                'Moving to an empty lane without shoppers cuts daily income sharply and risks spoiling fresh produce.',
            },
            nextNodeId: 's4-n2',
            evidenceSourceIds: ['src-sva-2014', 'src-pm-svanidhi-2020'],
          },
        ],
      },
      {
        id: 's4-n2',
        title: {
          standard: 'Joint TVC Hearing & Section 20 Grievance Documentation',
          plain: 'Presenting Your Case Package at the Committee Hearing',
        },
        prompt: {
          standard:
            'The TVC schedules a joint hearing on the drain-work transition. Which evidence package best protects long-term livelihood continuity and public-works coordination?',
          plain:
            'The Town Vending Committee holds a meeting on the temporary market move. Which bundle of papers best protects your stall and earnings?',
        },
        evidenceIds: ['ev-livelihood-ledger', 'ev-alt-site-survey'],
        dialogueIds: ['dlg-tvc-chair-s4', 'dlg-union-relocation-s4'],
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Combine your CoV/fee challan proof, synthetic daily spoilage ledger, and return-date guarantee to the renovated market.',
              plain:
                'Hint: Bring your permit receipt, daily sales note, and ask for a written date to return once drain work ends.',
            },
          },
        ],
        preferredOptionId: 's4-n2-opt-package',
        preferredEvidenceSummary: {
          standard:
            'Submitting CoV & challan records, perishable-turnover evidence, temporary Transit Plaza pitch allotment, and a written return-post-repair clause under TVC / Section 20 minutes preserves livelihoods.',
          plain:
            'Bringing permit receipts, sales proof, and getting a written promise to return after repairs keeps livelihoods safe and fair.',
        },
        options: [
          {
            id: 's4-n2-opt-package',
            label: {
              standard:
                'Submit CoV/challan proof, daily turnover summary, temporary Site B pitch roster, and a written post-repair return date in TVC / Section 20 minutes.',
              plain:
                'Show permit receipts, daily sales notes, a temporary Transit Plaza pitch list, and get a written return date after drain repairs.',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              permitCompliance: 12,
              livelihoodStability: 14,
              publicSpaceHarmony: 12,
              evictionProtection: 14,
              incomeContinuity: 14,
            },
            reasoning: {
              standard:
                'Recording temporary transit pitches and an explicit post-construction return guarantee in TVC minutes prevents permanent displacement while enabling civic upgrades.',
              plain:
                'Writing down your temporary spot and return date ensures stalls are not permanently pushed out after city repairs finish.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014', 'src-delhi-rules-2018', 'src-pm-svanidhi-2020'],
          },
          {
            id: 's4-n2-opt-verbal-promise',
            label: {
              standard:
                'Rely on an unrecorded verbal assurance that vendors can come back someday after repairs.',
              plain:
                'Trust an unwritten verbal promise that you can return sometime later.',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              permitCompliance: -2,
              livelihoodStability: -8,
              publicSpaceHarmony: 2,
              evictionProtection: -10,
              incomeContinuity: -8,
            },
            reasoning: {
              standard:
                'Unrecorded verbal assurances are unenforceable when municipal staff rotate; written TVC minutes or Section 20 orders are essential.',
              plain:
                'Verbal promises are hard to prove later when officers transfer—get the return plan in writing.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-sva-2014'],
          },
        ],
      },
    ],
  },
]);

export const STREET_VENDOR_SIMULATOR_PACK = Object.freeze({
  id: 'street-vendor-livelihood-v1',
  schemaVersion: VENDOR_SIM_SCHEMA_VERSION,
  dataVersion: STREET_VENDOR_SIM_DATA_VERSION,
  syntheticOnly: true,
  defaultMode: SIMULATOR_MODES.PRACTICE_UNTIMED,
  disclaimerNotice: {
    standard:
      'SYNTHETIC EDUCATIONAL SIMULATION: All vendor personas, survey tokens, challan numbers, and ULB ward examples are fictional. Scores reflect educational decision trade-offs and never infer legal eligibility, credibility, risk, or statutory entitlement.',
    plain:
      'PRACTICE GAME ONLY: All people, stall numbers, and city market cases are invented. Your score is only for learning—it does not decide real legal rights or permit approval.',
  },
  sources: STREET_VENDOR_SOURCES,
  ulbConfigs: STATE_ULB_CONFIGS,
  evidenceItems: STREET_VENDOR_EVIDENCE_ITEMS,
  dialogues: STREET_VENDOR_DIALOGUES,
  levels: STREET_VENDOR_LEVELS,
  scoringRubric: {
    maxPointsPerDecision: 25,
    untimed: true,
    competitiveRanking: false,
  },
});
