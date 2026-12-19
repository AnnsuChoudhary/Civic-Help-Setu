import {
  SITE_DIARY_DATA_VERSION,
  SITE_DIARY_SCHEMA_VERSION,
} from './siteDiarySchema.js';

/**
 * Synthetic sources, evidence artifacts, worksite configurations, and
 * 4-level branching investigation pack for the Public Works Site Diary Investigator (#3552).
 *
 * All names, case numbers, wards, and contractors are fictional/synthetic training samples.
 * Never collect or embed Aadhaar, bank details, passwords, OTPs, or personal documents.
 */

export const SITE_DIARY_SOURCES = [
  {
    id: 'src-work-order-ward14',
    title: {
      standard: 'Synthetic Work Order & Sanctioned BOQ Extract (Case #WORK-SYN-2026-01)',
      plain: 'Official Work Order & Planned Work List (Sample Case #WORK-SYN-2026-01)',
      i18nKey: 'siteDiary.sourceWorkOrderTitle',
    },
    sourceType: 'official_record',
    official: true,
    verificationStatus: 'verified',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    effectiveDate: '2026-04-01',
    reviewedAt: '2026-11-15',
    authorityName: 'Municipal Engineering & Public Works Training Standards',
    url: 'https://mohua.gov.in/',
    summary: {
      standard: 'Sanctions 60 metres of storm-drain desilting, culvert slab replacement, and kerb restoration over a 45-day schedule.',
      plain: 'Approves 60 metres of drain cleaning and cover slab repair to finish in 45 days.',
    },
  },
  {
    id: 'src-mb-register-14',
    title: {
      standard: 'Measurement Book (MB) Verification Protocol & Field Sheet #MB-SYN-14',
      plain: 'Official Measurement Sheet Rules & Field Check #MB-SYN-14',
      i18nKey: 'siteDiary.sourceMbTitle',
    },
    sourceType: 'measurement_sheet',
    official: true,
    verificationStatus: 'verified',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    effectiveDate: '2026-05-10',
    reviewedAt: '2026-11-18',
    authorityName: 'CPWD / Municipal Measurement Book Recording Standard (Sample)',
    url: 'https://cpwd.gov.in/',
    summary: {
      standard: 'Requires length, breadth, depth, chainage markers, and Junior Engineer check-measurement before passing running bills.',
      plain: 'Requires exact length and depth numbers on site before any contractor bill can be cleared.',
    },
  },
  {
    id: 'src-contractor-diary-14',
    title: {
      standard: 'Contractor Daily Site Diary — Kaveri Civic Builders (Fictional Sample)',
      plain: 'Contractor Daily Progress Notes (Fictional Sample, Unverified)',
      i18nKey: 'siteDiary.sourceContractorTitle',
    },
    sourceType: 'contractor_update',
    official: false,
    verificationStatus: 'unverified',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    effectiveDate: '2026-05-18',
    reviewedAt: '2026-11-10',
    authorityName: 'Kaveri Civic Builders (Fictional Self-Reported Log)',
    summary: {
      standard: 'Self-reported contractor log claiming 100% desilting completion and slab curing without attached Junior Engineer counter-signature.',
      plain: 'Notes written by the contractor claiming all work is finished, without an official engineer signature.',
    },
  },
  {
    id: 'src-citizen-obs-14',
    title: {
      standard: 'Ward 14-N Resident Walk-Through Observations (Unverified Field Notes)',
      plain: 'Local Resident Sighting Notes (Unverified Field Observations)',
      i18nKey: 'siteDiary.sourceCitizenTitle',
    },
    sourceType: 'citizen_observation',
    official: false,
    verificationStatus: 'unverified',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    effectiveDate: '2026-05-20',
    reviewedAt: '2026-11-12',
    authorityName: 'Ward 14-N Resident Observation Group (Synthetic)',
    summary: {
      standard: 'Unverified resident observations noting stagnant water near Chainage 42m–60m and uncollected silt bags on the roadside.',
      plain: 'Resident notes reporting standing water and uncollected silt bags near the last stretch of the drain.',
    },
  },
  {
    id: 'src-social-audit-rules',
    title: {
      standard: 'Public Works Social Audit & RTI Inspection Request Standard (Sample)',
      plain: 'Official Guide for Asking Questions & Requesting Site Inspection',
      i18nKey: 'siteDiary.sourceAuditTitle',
    },
    sourceType: 'official_record',
    official: true,
    verificationStatus: 'verified',
    jurisdiction: 'National / State Municipal Social Audit & RTI Guidelines (Sample)',
    effectiveDate: '2025-07-01',
    reviewedAt: '2026-10-20',
    authorityName: 'Public Works Transparency & RTI Guidance Portal',
    url: 'https://rti.gov.in/',
    summary: {
      standard: 'Recommends factual gap tables (date, chainage, promised vs. observed metric) and formal joint inspection or RTI inspection requests without defamatory allegations.',
      plain: 'Advises listing exact dates and measurements and asking for an official check instead of making unproven accusations.',
    },
  },
  {
    id: 'src-legacy-drain-circular',
    title: {
      standard: 'Legacy Drainage Material Specification Circular (Historical Reference)',
      plain: 'Older Drainage Material Rulebook (Needs Fresh Review)',
      i18nKey: 'siteDiary.sourceLegacyTitle',
    },
    sourceType: 'official_record',
    official: true,
    verificationStatus: 'verified',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    effectiveDate: '2024-01-15',
    reviewedAt: '2025-01-10',
    authorityName: 'Legacy Municipal Drainage Circular Archive',
    url: 'https://mohua.gov.in/',
    summary: {
      standard: 'Older specification reference retained to demonstrate stale-review flagging when reviewedAt is older than 180 days.',
      plain: 'An older rule document shown to demonstrate how outdated reviews are flagged.',
    },
  },
];

export const SITE_DIARY_EVIDENCE_ITEMS = [
  {
    id: 'ev-photo-prework-04',
    kind: 'dated_photo',
    date: '2026-05-04',
    timeLabel: '09:15 IST',
    sourceId: 'src-contractor-diary-14',
    syntheticLabel: true,
    title: {
      standard: 'Dated Site Photo A — Culvert Inlet (Metadata Date: 2026-05-04)',
      plain: 'Site Photo A — Drain Mouth (Camera Date: 4 May 2026)',
    },
    summary: {
      standard: 'Attached to the 2026-05-18 completion claim, yet camera metadata and dry pre-excavation marker paint show it was captured on 2026-05-04.',
      plain: 'Used in the 18 May completion report, but the photo date stamp and dry paint marks show it was taken on 4 May before digging started.',
    },
    photoMeta: {
      locationTag: 'Ward 14-N • Chainage 0m–15m (Synthetic)',
      caption: 'Dry inlet, pre-excavation yellow chalk line visible; timestamp 2026-05-04.',
      visualScene: 'culvert_prework',
      exifDateStatus: 'earlier_than_claim',
      claimedDate: '2026-05-18',
      observedDate: '2026-05-04',
    },
  },
  {
    id: 'ev-photo-siltbags-19',
    kind: 'dated_photo',
    date: '2026-05-19',
    timeLabel: '16:40 IST',
    sourceId: 'src-citizen-obs-14',
    syntheticLabel: true,
    title: {
      standard: 'Dated Site Photo B — Chainage 45m Roadside (2026-05-19)',
      plain: 'Site Photo B — Drain Section at 45m (19 May 2026)',
    },
    summary: {
      standard: 'Shows stacked silt bags along the kerb and an uncovered 18m trench stretch one day after the contractor claimed full site clearance.',
      plain: 'Shows silt bags still sitting on the curb and an open trench one day after the contractor reported everything clear.',
    },
    photoMeta: {
      locationTag: 'Ward 14-N • Chainage 42m–60m (Synthetic)',
      caption: 'Uncollected silt sacks beside open drain edge; street signboard visible.',
      visualScene: 'silt_bags_open_trench',
      exifDateStatus: 'corroborates_post_claim',
      claimedDate: '2026-05-18',
      observedDate: '2026-05-19',
    },
  },
  {
    id: 'ev-contractor-claim-18',
    kind: 'contractor_update',
    date: '2026-05-18',
    timeLabel: '18:00 IST',
    sourceId: 'src-contractor-diary-14',
    syntheticLabel: true,
    title: {
      standard: 'Contractor Daily Diary Entry #CD-18 (2026-05-18)',
      plain: 'Contractor Update #CD-18 (18 May 2026)',
    },
    summary: {
      standard: 'States "100% of 60m storm drain desilted, all slabs laid, silt carted away." No Junior Engineer check-signature or cartage weighbridge slip attached.',
      plain: 'Claims all 60m of drain cleaning and slab work are 100% done, but has no engineer signature or waste-disposal slip.',
    },
    contractorMeta: {
      entryId: 'CD-SYN-18',
      reportedStatus: 'Claimed 100% Complete',
      claimedCompletionPct: 100,
      signedByEngineer: false,
    },
  },
  {
    id: 'ev-work-order-01',
    kind: 'measurement_sheet',
    date: '2026-04-01',
    timeLabel: 'Sanctioned',
    sourceId: 'src-work-order-ward14',
    syntheticLabel: true,
    title: {
      standard: 'Sanctioned Work Order Schedule — BOQ Baseline (2026-04-01)',
      plain: 'Approved Work Plan & Quantities (1 April 2026)',
    },
    summary: {
      standard: 'Promises 60m drain desilting, 60m precast slab placement (150mm thickness), and 100% silt cartage to designated landfill.',
      plain: 'Promises 60m of drain cleaning, 60m of 150mm thick cover slabs, and full removal of dug-up mud.',
    },
    measurementMeta: {
      itemCode: 'BOQ-DRN-01',
      description: 'Precast RCC Culvert Slab & Desilting (60m stretch)',
      unit: 'metres',
      promisedQty: 60,
      observedQty: 60,
      varianceNote: 'Baseline sanctioned quantity',
    },
  },
  {
    id: 'ev-mb-sheet-21',
    kind: 'measurement_sheet',
    date: '2026-05-21',
    timeLabel: '11:30 IST',
    sourceId: 'src-mb-register-14',
    syntheticLabel: true,
    title: {
      standard: 'Field Check-Measurement Sheet #MB-SYN-14 (2026-05-21)',
      plain: 'Site Measurement Sheet #MB-SYN-14 (21 May 2026)',
    },
    summary: {
      standard: 'Tape verification records 42m of slabs placed at 148mm average thickness; 18m (Chainage 42m–60m) remains unlaid and awaiting curing yard delivery.',
      plain: 'Tape measurement shows 42m of slabs placed properly, while the last 18m still has no slabs.',
    },
    measurementMeta: {
      itemCode: 'MB-CHK-02',
      description: 'Culvert slab laid & desilted stretch verified on site',
      unit: 'metres',
      promisedQty: 60,
      observedQty: 42,
      varianceNote: '18m gap between contractor 100% claim (60m) and measured 42m',
    },
  },
  {
    id: 'ev-citizen-walk-20',
    kind: 'citizen_observation',
    date: '2026-05-20',
    timeLabel: '08:20 IST',
    sourceId: 'src-citizen-obs-14',
    syntheticLabel: true,
    title: {
      standard: 'Citizen Walk-Through Note #CIT-20 (2026-05-20)',
      plain: 'Resident Observation Note #CIT-20 (20 May 2026)',
    },
    summary: {
      standard: 'Three residents note water pooling near Chainage 48m and ask whether payment has already been released. Observation is unverified until cross-checked against payment ledger & MB.',
      plain: 'Residents report standing water near the 48m mark and wonder if the bill was paid. This still needs an official payment and measurement check.',
    },
    citizenMeta: {
      observerAlias: 'Ward 14-N Walk-Through Circle (Fictional)',
      observationNote: 'Standing water near Chainage 48m after light drizzle; temporary wooden plank crossing in use.',
      corroborationNeeded: true,
    },
  },
];

export const SITE_DIARY_WORKSITES = [
  {
    worksiteCode: 'WORK-SYN-WARD14-DRAIN',
    worksiteLabel: {
      standard: 'Ward 14-N Storm Drain & Culvert Repair (Synthetic Case #WORK-SYN-2026-01)',
      plain: 'Ward 14-N Drain & Cover Slab Case (Sample #WORK-SYN-2026-01)',
    },
    availability: 'available',
    jurisdiction: 'Sample Municipal Ward 14-N (Synthetic Training Case)',
    syntheticCaseRef: 'WORK-SYN-2026-01',
    effectiveDate: '2026-04-01',
    authorityName: 'Municipal Engineering & Public Works Training Standards',
    verifiedSourceIds: ['src-work-order-ward14', 'src-mb-register-14', 'src-social-audit-rules'],
  },
  {
    worksiteCode: 'WORK-SYN-WARD22-ROAD',
    worksiteLabel: {
      standard: 'Ward 22-S Footpath & Kerb Ramp Resurfacing (Synthetic Case #WORK-SYN-2026-02)',
      plain: 'Ward 22-S Footpath & Ramp Case (Sample #WORK-SYN-2026-02)',
    },
    availability: 'available',
    jurisdiction: 'Sample Municipal Ward 22-S (Synthetic Training Case)',
    syntheticCaseRef: 'WORK-SYN-2026-02',
    effectiveDate: '2026-05-01',
    authorityName: 'Municipal Road & Accessible Footpath Training Standards',
    verifiedSourceIds: ['src-work-order-ward14', 'src-mb-register-14', 'src-legacy-drain-circular'],
  },
  {
    worksiteCode: 'WORK-SYN-RURAL-PENDING',
    worksiteLabel: {
      standard: 'Ward 09-E Rural Link Road Audit (Records Pending)',
      plain: 'Ward 09-E Road Case (Records Not Yet Available)',
    },
    availability: 'unavailable',
    jurisdiction: 'Sample Block 09-E (Unavailable Training Stub)',
    syntheticCaseRef: 'WORK-SYN-2026-09',
    unavailableReason: {
      standard: 'Verified work order, measurement book pages, and dated site logs for this synthetic worksite have not been published yet. Civic Help Setu will not guess missing records.',
      plain: 'Official work plans and measurement sheets for this sample site are not available yet. Please pick an active case to practise.',
    },
  },
];

export const SITE_DIARY_SCENARIO_PACK = {
  schemaVersion: SITE_DIARY_SCHEMA_VERSION,
  dataVersion: SITE_DIARY_DATA_VERSION,
  packId: 'public-works-site-diary-v1',
  title: {
    standard: 'Public Works Site Diary Investigator',
    plain: 'Public Works Evidence & Timeline Checker',
    i18nKey: 'siteDiary.pageTitle',
  },
  subtitle: {
    standard: 'Compare dated site photos, measurement sheets, contractor updates, and citizen observations to build an accurate chronology and flag gaps responsibly.',
    plain: 'Check photos, measurement sheets, contractor notes, and resident reports in date order to spot missing work without making unproven claims.',
    i18nKey: 'siteDiary.pageSubtitle',
  },
  isSynthetic: true,
  scoringRubric: {
    rubricId: 'evidence-literacy-rubric-v1',
    version: '1.0.0',
    maxPointsPerDecision: 25,
    hintPenalty: 0,
    timed: false,
    competitiveRanking: false,
    nonInferencePolicy: true,
  },
  sources: SITE_DIARY_SOURCES,
  evidenceItems: SITE_DIARY_EVIDENCE_ITEMS,
  worksites: SITE_DIARY_WORKSITES,
  levels: [
    {
      id: 'level-1-photos-vs-diary',
      order: 1,
      domain: 'photo_diary_crosscheck',
      title: {
        standard: 'Level 1: Dated Site Photos vs. Contractor Daily Diary',
        plain: 'Level 1: Check Photo Dates Against Contractor Notes',
        i18nKey: 'siteDiary.level1Title',
      },
      summary: {
        standard: 'Inspect photo metadata and site markers against the contractor’s 18 May completion diary entry before deciding what gap exists.',
        plain: 'Compare camera dates and street clues in the photos with the contractor’s 18 May note.',
      },
      entryNodeId: 'l1-photo-date-mismatch',
      nodes: [
        {
          id: 'l1-photo-date-mismatch',
          prompt: {
            standard: 'Contractor Update #CD-18 (dated 2026-05-18) attaches Photo A as proof that the culvert is 100% desilted and cleared. However, Photo A’s metadata shows 2026-05-04 and dry pre-excavation chalk lines, while Photo B (2026-05-19) shows silt bags near Chainage 45m. What is the strongest, evidence-based action?',
            plain: 'The contractor used Photo A in an 18 May "100% done" report, but Photo A was taken on 4 May before digging started, and Photo B on 19 May shows silt bags still on the road. What should you record?',
          },
          evidenceItemIds: ['ev-photo-prework-04', 'ev-contractor-claim-18', 'ev-photo-siltbags-19'],
          hints: [
            {
              id: 'l1-h1',
              text: {
                standard: 'Check whether the contractor entry has a Junior Engineer counter-signature and compare the claimed date (2026-05-18) against Photo A’s observed date (2026-05-04).',
                plain: 'Look for an engineer signature on the contractor note and compare 18 May with the 4 May camera date.',
              },
            },
            {
              id: 'l1-h2',
              text: {
                standard: 'Good investigation practice flags the verifiable date/location discrepancy neutrally without accusing anyone of criminal intent before checking official records.',
                plain: 'Record the exact date mismatch neutrally instead of jumping straight to accusations of crime.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-flag-mismatch',
              label: {
                standard: 'Flag a date-and-location discrepancy: record that Photo A predates the 2026-05-18 claim (2026-05-04) and request raw timestamped photos plus an engineer-signed site diary.',
                plain: 'Note the date mismatch neutrally (Photo A is from 4 May, not 18 May) and ask for fresh dated photos and an engineer-signed log.',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l1-weather-branch',
              reasoning: {
                standard: 'Correct. You documented an objective mismatch using observed metadata (2026-05-04 vs. 2026-05-18) and Photo B (2026-05-19), noted the missing Junior Engineer counter-signature, and avoided unsupported allegations.',
                plain: 'Well done. You recorded the exact date mismatch using the evidence and asked for official verification without guessing intent.',
              },
              evidenceSourceIds: ['src-contractor-diary-14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-photo-prework-04', 'ev-contractor-claim-18'],
            },
            {
              id: 'l1-opt-cautious-ask',
              label: {
                standard: 'Mark the contractor update as "unverified" and wait to compare it with the Measurement Book before logging any photo mismatch.',
                plain: 'Mark the contractor note as unverified and check the measurement sheet next.',
              },
              points: 15,
              outcomeKind: 'cautious_verification',
              nextNodeId: 'l1-weather-branch',
              reasoning: {
                standard: 'Safe and non-defamatory, though recording the specific 2026-05-04 photo date mismatch right away helps preserve an accurate chronology.',
                plain: 'Safe choice, though writing down the 4 May vs 18 May photo gap right away makes your timeline clearer.',
              },
              evidenceSourceIds: ['src-contractor-diary-14', 'src-mb-register-14'],
              evidenceItemIds: ['ev-contractor-claim-18'],
            },
            {
              id: 'l1-opt-accuse-fraud',
              label: {
                standard: 'Publish an allegation that the contractor forged records and stole public funds based solely on Photo A and Photo B.',
                plain: 'Accuse the contractor of fraud and stealing funds using only these two photos.',
              },
              points: 0,
              outcomeKind: 'unsupported_allegation_risk',
              nextNodeId: 'l1-weather-branch',
              reasoning: {
                standard: 'Unsupported allegation. A reused or misdated photo is a discrepancy that warrants verification, not proof of theft or forgery. Check official Measurement Books and payment vouchers first.',
                plain: 'Too fast—an old photo shows a gap to check, not proof of theft. Always inspect official measurement and payment records first.',
              },
              evidenceSourceIds: ['src-social-audit-rules'],
              evidenceItemIds: ['ev-photo-prework-04', 'ev-photo-siltbags-19'],
            },
          ],
        },
        {
          id: 'l1-weather-branch',
          prompt: {
            standard: 'Next, you notice the contractor diary skips 6 calendar days (2026-05-11 to 2026-05-16) with no rain/halt log or site engineer remark. How should you record that 6-day gap?',
            plain: 'The contractor diary has 6 missing days (11–16 May) with no reason listed. How should you log this?',
          },
          evidenceItemIds: ['ev-contractor-claim-18'],
          hints: [
            {
              id: 'l1-wb-h1',
              text: {
                standard: 'Missing diary entries can happen from rain delays, material hold-ups, or incomplete record-keeping—log what is missing without inventing a cause.',
                plain: 'Log the missing dates clearly without guessing why they were skipped.',
              },
            },
          ],
          options: [
            {
              id: 'l1-wb-neutral',
              label: {
                standard: 'Log "Diary gap: 2026-05-11 to 2026-05-16 missing daily entries and supervisor sign-off" and request weather/hindrance register verification.',
                plain: 'Record "Missing daily notes from 11 to 16 May" and ask to see the official hindrance log.',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l1-complete',
              reasoning: {
                standard: 'Precise and verifiable. Recording exact missing dates and requesting the official hindrance register keeps the audit factual.',
                plain: 'Clear and fair. Stating the exact missing dates and checking the hindrance log keeps your report factual.',
              },
              evidenceSourceIds: ['src-work-order-ward14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-contractor-claim-18'],
            },
            {
              id: 'l1-wb-ignore',
              label: {
                standard: 'Ignore missing diary dates because the contractor later wrote "100% complete" on 2026-05-18.',
                plain: 'Skip the missing dates since the 18 May note says 100% done.',
              },
              points: 5,
              outcomeKind: 'missed_gap',
              nextNodeId: 'l1-complete',
              reasoning: {
                standard: 'Missed gap. Unexplained diary gaps often hide unrecorded extensions, curing omissions, or safety interruptions.',
                plain: 'Missed an important clue—blank days in a site diary often hide skipped curing or delay reasons.',
              },
              evidenceSourceIds: ['src-contractor-diary-14'],
              evidenceItemIds: ['ev-contractor-claim-18'],
            },
          ],
        },
        {
          id: 'l1-complete',
          isTerminal: true,
          summary: {
            standard: 'Level 1 complete: You separated unverified contractor claims from dated photo metadata and logged missing diary dates neutrally.',
            plain: 'Level 1 done: You checked photo dates against contractor notes without guessing motives.',
          },
        },
      ],
    },
    {
      id: 'level-2-measurement-sheets',
      order: 2,
      domain: 'measurement_book_audit',
      title: {
        standard: 'Level 2: Measurement Sheets (MB) vs. Promised Work Order',
        plain: 'Level 2: Compare Measurement Sheets with the Work Plan',
        i18nKey: 'siteDiary.level2Title',
      },
      summary: {
        standard: 'Compare the sanctioned 60m Work Order BOQ against Field Check-Measurement Sheet #MB-SYN-14 and note what is verified vs. still pending.',
        plain: 'Compare the planned 60m work against the 21 May measurement check.',
      },
      entryNodeId: 'l2-mb-gap-check',
      nodes: [
        {
          id: 'l2-mb-gap-check',
          prompt: {
            standard: 'Work Order #WORK-SYN-2026-01 specifies 60m of culvert slab placement (150mm thickness). Check-Measurement Sheet #MB-SYN-14 (2026-05-21) records 42m laid (148mm avg thickness) and 18m unlaid at Chainage 42m–60m. Contractor Update #CD-18 claimed 100% completion. What finding is supported by the measurement sheet?',
            plain: 'The work plan promises 60m of cover slabs. The 21 May measurement sheet shows 42m placed and 18m still missing, while the contractor claimed 100% done. What does the evidence prove?',
          },
          evidenceItemIds: ['ev-work-order-01', 'ev-mb-sheet-21', 'ev-contractor-claim-18'],
          hints: [
            {
              id: 'l2-h1',
              text: {
                standard: 'Notice both details: 42m is recorded as verified on site (close to 150mm spec at 148mm avg), while 18m (30% of length) is unlaid.',
                plain: 'Look closely: 42m is actually done and measured, while 18m is still unfinished.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-exact-mb-gap',
              label: {
                standard: 'Document an 18m shortfall (42m verified laid vs. 60m sanctioned) between Chainage 42m–60m, and note that 100% completion in #CD-18 is not supported by #MB-SYN-14.',
                plain: 'Record the exact 18m gap (42m measured vs 60m planned) and note that the 100% claim is not backed by the measurement sheet.',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l2-complete',
              reasoning: {
                standard: 'Exact and balanced. You cited the verified Measurement Book figures (42m vs. 60m, Chainage 42m–60m) and distinguished completed work from the unfinished stretch.',
                plain: 'Great work. Stating the exact 42m vs 60m numbers gives engineers and auditors clear facts to act on.',
              },
              evidenceSourceIds: ['src-work-order-ward14', 'src-mb-register-14'],
              evidenceItemIds: ['ev-work-order-01', 'ev-mb-sheet-21'],
            },
            {
              id: 'l2-opt-reject-all',
              label: {
                standard: 'Declare that zero work was done anywhere on the drain because 18m is still incomplete.',
                plain: 'Report that zero work was completed because 18m is missing.',
              },
              points: 5,
              outcomeKind: 'unsupported_allegation_risk',
              nextNodeId: 'l2-complete',
              reasoning: {
                standard: 'Inaccurate. Measurement Sheet #MB-SYN-14 verifies 42m laid at 148mm average thickness. Overstating a gap undermines credibility just like ignoring one.',
                plain: 'Not accurate—42m was measured as built. Overstating the problem makes your report less reliable.',
              },
              evidenceSourceIds: ['src-mb-register-14'],
              evidenceItemIds: ['ev-mb-sheet-21'],
            },
            {
              id: 'l2-opt-check-payment-too',
              label: {
                standard: 'Log the 18m measurement discrepancy and separately request the passed bill register before concluding whether excess payment occurred.',
                plain: 'Record the 18m gap and ask to inspect the payment register before assuming overbilling.',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l2-complete',
              reasoning: {
                standard: 'Exemplary audit discipline! Physical measurement gaps do not automatically mean a bill was paid—checking the bill register separates work delay from payment irregularity.',
                plain: 'Smart check. Unfinished work does not always mean the money was paid—checking the bill register keeps facts separate.',
              },
              evidenceSourceIds: ['src-mb-register-14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-mb-sheet-21', 'ev-work-order-01'],
            },
          ],
        },
        {
          id: 'l2-complete',
          isTerminal: true,
          summary: {
            standard: 'Level 2 complete: You used verified Measurement Book quantities to isolate the exact 18m shortfall without overstating or guessing payment status.',
            plain: 'Level 2 done: You compared planned and measured quantities fairly using exact numbers.',
          },
        },
      ],
    },
    {
      id: 'level-3-citizen-observations',
      order: 3,
      domain: 'citizen_observation_corroboration',
      title: {
        standard: 'Level 3: Citizen Observations & Corroboration Standards',
        plain: 'Level 3: Check Resident Observations Without Jumping to Conclusions',
        i18nKey: 'siteDiary.level3Title',
      },
      summary: {
        standard: 'Handle unverified resident observations responsibly—corroborate them against physical evidence and keep unverified claims clearly labelled.',
        plain: 'Learn how to use resident notes fairly while keeping unverified claims clearly marked.',
      },
      entryNodeId: 'l3-corroborate-citizen',
      nodes: [
        {
          id: 'l3-corroborate-citizen',
          prompt: {
            standard: 'Citizen Note #CIT-20 (2026-05-20, unverified) reports stagnant water near Chainage 48m and asks if the bill was already cleared. Photo B (2026-05-19) and MB #MB-SYN-14 (2026-05-21) confirm Chainage 42m–60m is still open. How should #CIT-20 appear in your investigation dossier?',
            plain: 'Residents report standing water near 48m and ask if money was already paid. Photos and measurement sheets confirm 42m–60m is still open. How should you include the resident note?',
          },
          evidenceItemIds: ['ev-citizen-walk-20', 'ev-photo-siltbags-19', 'ev-mb-sheet-21'],
          hints: [
            {
              id: 'l3-h1',
              text: {
                standard: 'The physical observation (stagnant water/open trench at 48m) aligns with MB #MB-SYN-14, but the question about payment clearance remains unverified.',
                plain: 'The standing-water part matches the measurement sheet, while the payment question is still unproven.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-corroborate-split',
              label: {
                standard: 'Label #CIT-20 as "Citizen Observation (Unverified)", note that its location (48m) aligns with Photo B and MB #MB-SYN-14, and mark payment status as "Pending Official Voucher Check".',
                plain: 'Keep #CIT-20 marked "Unverified", link the 48m water issue to Photo B and the measurement sheet, and leave payment status as "Needs Check".',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l3-complete',
              reasoning: {
                standard: 'Excellent source hygiene. You preserved provenance labels, corroborated the physical location with official MB data, and avoided turning a resident’s question into an unverified payment claim.',
                plain: 'Great job. You matched the physical spot with official measurements while keeping unproven payment questions clearly marked.',
              },
              evidenceSourceIds: ['src-citizen-obs-14', 'src-mb-register-14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-citizen-walk-20', 'ev-mb-sheet-21'],
            },
            {
              id: 'l3-opt-discard-citizen',
              label: {
                standard: 'Discard #CIT-20 completely because citizen observations are not official engineering sheets.',
                plain: 'Throw out #CIT-20 completely because it is not an official sheet.',
              },
              points: 10,
              outcomeKind: 'missed_gap',
              nextNodeId: 'l3-complete',
              reasoning: {
                standard: 'Too narrow. Unverified citizen observations should not be treated as proof on their own, but they provide valuable leads that can be corroborated against dated photos and MB sheets.',
                plain: 'Resident notes are not proof by themselves, but when marked unverified they help point inspections to real trouble spots.',
              },
              evidenceSourceIds: ['src-citizen-obs-14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-citizen-walk-20'],
            },
            {
              id: 'l3-opt-treat-rumour-fact',
              label: {
                standard: 'Relabel #CIT-20 as "Official Proof of Bribery & Payment Diversion" so escalation moves faster.',
                plain: 'Mark #CIT-20 as "Official Proof of Bribery" to speed up action.',
              },
              points: 0,
              outcomeKind: 'unsupported_allegation_risk',
              nextNodeId: 'l3-complete',
              reasoning: {
                standard: 'Never relabel unverified citizen observations as official proof or invent bribery allegations. Misrepresenting provenance harms citizens and invalidates formal audit filings.',
                plain: 'Never call an unverified note official proof or add claims of bribery without records. That undermines real accountability.',
              },
              evidenceSourceIds: ['src-social-audit-rules'],
              evidenceItemIds: ['ev-citizen-walk-20'],
            },
          ],
        },
        {
          id: 'l3-complete',
          isTerminal: true,
          summary: {
            standard: 'Level 3 complete: You integrated citizen observations as labelled leads corroborated by field measurements without inflating claims.',
            plain: 'Level 3 done: You kept resident notes clearly labelled and checked them against official records.',
          },
        },
      ],
    },
    {
      id: 'level-4-chronology-and-escalation',
      order: 4,
      domain: 'chronology_synthesis',
      title: {
        standard: 'Level 4: Build the Chronology & Choose Responsible Escalation',
        plain: 'Level 4: Put Events in Order & Pick a Fair Next Step',
        i18nKey: 'siteDiary.level4Title',
      },
      summary: {
        standard: 'Sequence the four dated milestones in chronological order, review the promise-vs-evidence gaps, and choose a constructive official escalation path.',
        plain: 'Arrange the four key dates in order and pick a clear, fact-based next step.',
      },
      chronologyEvents: [
        {
          id: 'chr-1-work-order',
          expectedOrder: 1,
          date: '2026-04-01',
          title: {
            standard: 'Sanctioned Work Order #WORK-SYN-2026-01 Issued',
            plain: 'Work Plan #WORK-SYN-2026-01 Approved',
          },
          promiseClaim: {
            standard: '60m storm drain desilting & 150mm RCC slab placement within 45 days.',
            plain: '60m drain cleaning and cover slabs promised in 45 days.',
          },
          fieldReality: {
            standard: 'Verified official baseline.',
            plain: 'Verified starting plan.',
          },
          gapFlag: 'baseline',
          evidenceItemId: 'ev-work-order-01',
        },
        {
          id: 'chr-2-photo-a',
          expectedOrder: 2,
          date: '2026-05-04',
          title: {
            standard: 'Photo A Captured (Pre-Excavation Inlet)',
            plain: 'Photo A Taken Before Digging Started',
          },
          promiseClaim: {
            standard: 'Later attached to 18 May completion diary as "post-work" evidence.',
            plain: 'Later attached to the 18 May report as finished work.',
          },
          fieldReality: {
            standard: 'Dry inlet & yellow chalk line confirm 2026-05-04 capture.',
            plain: 'Dry inlet and chalk marks confirm it was taken on 4 May.',
          },
          gapFlag: 'date_mismatch',
          evidenceItemId: 'ev-photo-prework-04',
        },
        {
          id: 'chr-3-contractor-claim',
          expectedOrder: 3,
          date: '2026-05-18',
          title: {
            standard: 'Contractor Diary #CD-18 Claims 100% Completion',
            plain: 'Contractor Note #CD-18 Claims 100% Done',
          },
          promiseClaim: {
            standard: 'Reports all 60m desilted, slabs placed, and silt removed.',
            plain: 'Claims all 60m cleaned, covered, and cleared.',
          },
          fieldReality: {
            standard: 'Missing Junior Engineer sign-off and 6 preceding diary days.',
            plain: 'No engineer signature and 6 missing daily notes.',
          },
          gapFlag: 'unverified_claim',
          evidenceItemId: 'ev-contractor-claim-18',
        },
        {
          id: 'chr-4-mb-verification',
          expectedOrder: 4,
          date: '2026-05-21',
          title: {
            standard: 'Field Measurement Sheet #MB-SYN-14 Records 42m Done',
            plain: 'Measurement Check #MB-SYN-14 Records 42m Done',
          },
          promiseClaim: {
            standard: '60m sanctioned vs. contractor 100% claim.',
            plain: '60m planned vs 100% contractor claim.',
          },
          fieldReality: {
            standard: '42m verified laid; 18m (42m–60m) unlaid; Photo B & #CIT-20 align.',
            plain: '42m verified done; last 18m open with silt bags nearby.',
          },
          gapFlag: 'measurement_shortfall',
          evidenceItemId: 'ev-mb-sheet-21',
        },
      ],
      entryNodeId: 'l4-final-escalation',
      nodes: [
        {
          id: 'l4-final-escalation',
          prompt: {
            standard: 'With your chronology assembled (2026-04-01 Work Order -> 2026-05-04 Photo A -> 2026-05-18 #CD-18 Claim -> 2026-05-21 #MB-SYN-14 Check), what final dossier action best follows public-works audit guidelines?',
            plain: 'Now that your dates are in order, which final report option follows official audit rules best?',
          },
          evidenceItemIds: ['ev-work-order-01', 'ev-photo-prework-04', 'ev-contractor-claim-18', 'ev-mb-sheet-21', 'ev-citizen-walk-20'],
          hints: [
            {
              id: 'l4-h1',
              text: {
                standard: 'Choose a submission that lists verified gaps (18m unlaid stretch, Photo A date mismatch, missing diary days) and asks for a joint site inspection + bill register check.',
                plain: 'Pick the option that shares exact dates and measurements and asks for a joint inspection and payment check.',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-structured-brief',
              label: {
                standard: 'Submit a neutral Chronology & Gap Brief citing Work Order #WORK-SYN-2026-01, #MB-SYN-14 (42m/60m), Photo A/B dates, and unverified #CIT-20—requesting a joint engineering inspection and bill-register inspection under RTI/Social Audit rules.',
                plain: 'Send a neutral Timeline & Gap Summary with exact dates, the 42m/60m measurement check, and a request for a joint inspection and bill check.',
              },
              points: 25,
              outcomeKind: 'verified_finding',
              nextNodeId: 'l4-complete',
              reasoning: {
                standard: 'Gold-standard civic investigation. Every claim is linked to a dated record or clearly marked unverified, and the remedy seeks factual inspection rather than unsupported blame.',
                plain: 'Excellent finish. Every point is tied to a dated record, unproven notes stay marked, and you asked for a fair official check.',
              },
              evidenceSourceIds: ['src-work-order-ward14', 'src-mb-register-14', 'src-social-audit-rules'],
              evidenceItemIds: ['ev-work-order-01', 'ev-mb-sheet-21', 'ev-photo-prework-04', 'ev-citizen-walk-20'],
            },
            {
              id: 'l4-opt-defamatory-post',
              label: {
                standard: 'Post personal names and declare criminal guilt online without attaching the Measurement Book figures or requesting inspection.',
                plain: 'Post personal accusations online without sharing the measurement numbers or asking for a check.',
              },
              points: 0,
              outcomeKind: 'unsupported_allegation_risk',
              nextNodeId: 'l4-complete',
              reasoning: {
                standard: 'Unsafe and ineffective. Public works accountability relies on verifiable chronologies, chainage measurements, and formal inspection requests—never personal accusations without proof.',
                plain: 'Not helpful or fair. Real accountability needs dated measurements and official inspection requests, not personal attacks.',
              },
              evidenceSourceIds: ['src-social-audit-rules'],
              evidenceItemIds: ['ev-mb-sheet-21'],
            },
          ],
        },
        {
          id: 'l4-complete',
          isTerminal: true,
          summary: {
            standard: 'Investigation complete: You built a traceable chronology comparing promises against field evidence and flagged verifiable gaps without unsupported allegations.',
            plain: 'Investigation complete: You ordered the timeline, spotted real gaps, and kept your report fair and fact-based.',
          },
        },
      ],
    },
  ],
};
