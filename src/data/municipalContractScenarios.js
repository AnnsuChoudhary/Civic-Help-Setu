/**
 * @file municipalContractScenarios.js
 * @description Synthetic, localisation-ready scenario pack for the
 * Municipal Contract Monitor: Detect Delays and Scope Changes (#3547).
 * All contracts, wards, vendors, estimates, milestones, change orders, site reports,
 * and payment releases are 100% fictional and never collect or reference real PII.
 */

import {
  ANOMALY_CATEGORIES,
  CONTRACT_MONITOR_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './municipalContractSchema.js';

export const MUNICIPAL_CONTRACT_DATA_VERSION = '2026.12.1';

export const MUNICIPAL_CONTRACT_SCENARIO_PACK = Object.freeze({
  id: 'municipal-contract-monitor-v1',
  schemaVersion: CONTRACT_MONITOR_SCHEMA_VERSION,
  dataVersion: MUNICIPAL_CONTRACT_DATA_VERSION,
  syntheticOnly: true,
  nonForecastNotice: {
    i18nKey: 'contractMonitor.nonForecastNotice',
    standard:
      'All municipal contract records, estimates, milestones, change orders, site logs, and payment releases in this simulation are fictional synthetic scenarios created for civic audit literacy. Scores are purely educational and never evaluate real contractors, officials, or legal liability.',
    plain:
      'All contract numbers, costs, delays, and inspection reports shown here are made-up practice examples. Your score is only for learning and never judges real people or companies.',
  },
  sources: [
    {
      id: 'SRC-GFR-2017',
      title: 'General Financial Rules (GFR), 2017 — Rules 144, 170 & 173 (Public Works & Variations)',
      authority: 'Ministry of Finance, Department of Expenditure, Government of India',
      jurisdiction: 'National (Union & Centrally Funded Municipal Guidelines)',
      effectiveDate: '2017-03-08',
      lastVerifiedAt: '2026-11-15',
      staleAfterDays: 180,
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      url: 'https://doe.gov.in/general-financial-rules',
      summary:
        'Establishes transparency, prior financial concurrence for scope variations, and proportionality in public procurement.',
    },
    {
      id: 'SRC-CVC-PROCUREMENT',
      title: 'CVC Manual for Procurement of Works — Measurement Books & Change-Order Controls',
      authority: 'Central Vigilance Commission (CVC)',
      jurisdiction: 'National Public Works Vigilance Framework',
      effectiveDate: '2022-07-01',
      lastVerifiedAt: '2026-11-15',
      staleAfterDays: 180,
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      url: 'https://cvc.gov.in/guidelines',
      summary:
        'Requires contemporaneous Measurement Book (MB) entries, independent quality test clearance, and written sanction before extra-item payments.',
    },
    {
      id: 'SRC-CPWD-WORKS',
      title: 'CPWD Works Manual 2024 — Milestone Slippage, Time Extensions & Running Account Bills',
      authority: 'Central Public Works Department (CPWD)',
      jurisdiction: 'National Standard Municipal Engineering Reference',
      effectiveDate: '2024-04-01',
      lastVerifiedAt: '2026-11-10',
      staleAfterDays: 180,
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      url: 'https://cpwd.gov.in/Publications/WorksManual',
      summary:
        'Defines hindrance register verification for time extensions, milestone recovery plans, and running-account (RA) bill retention checks.',
    },
    {
      id: 'SRC-STATE-AUDIT-CIRCULAR',
      title: 'State Municipal Works Social Audit & Geo-Tagged Site Log Circular (Archive Reference)',
      authority: 'Directorate of Urban Local Bodies (Illustrative Dated Circular)',
      jurisdiction: 'State Municipal Level (Archived Guidance)',
      effectiveDate: '2025-05-15',
      lastVerifiedAt: '2025-09-01',
      staleAfterDays: 180,
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      url: 'https://mohua.gov.in/cms/social-audit-guidance.php',
      summary:
        'Previously verified guidance on geo-tagged photo logs and ward social audits; retained as a dated reference pending annual re-verification.',
    },
    {
      id: 'SRC-COMMUNITY-POST',
      title: 'Unverified Local Forum Post Claiming Unspecified Cost Overruns',
      authority: 'Anonymous Neighbourhood Bulletin (Unverified)',
      jurisdiction: 'Ward-Level Informal Discussion',
      effectiveDate: '2026-10-02',
      lastVerifiedAt: null,
      staleAfterDays: 180,
      sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
      verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
      url: '',
      unverifiedReason:
        'Unverified community claim lacking tender ID, Measurement Book citation, or dated engineering inspection.',
      summary:
        'Demonstrates why civic monitors separate unverified claims from dated official records before drafting follow-ups.',
    },
  ],
  assumptions: [
    {
      id: 'ASM-BOQ-VARIANCE',
      parameter: {
        standard: 'Sanctioned BOQ & Unit-Rate Variance Threshold',
        plain: 'When a Cost Jump Needs Closer Checking',
      },
      assumedValue: '> 10% above sanctioned BOQ',
      unit: 'synthetic review trigger',
      rationale: {
        standard:
          'Used in this simulation to highlight estimate line items whose billed or revised amount exceeds the sanctioned Bill of Quantities without recorded justification.',
        plain:
          'Flags any work item whose cost jumps more than 10% above the approved plan without a written reason.',
      },
      isForecast: false,
    },
    {
      id: 'ASM-DELAY-BASELINE',
      parameter: {
        standard: 'Milestone Delay & Hindrance Register Threshold',
        plain: 'When a Delay Needs Official Proof',
      },
      assumedValue: '>= 15 calendar days slippage',
      unit: 'synthetic review trigger',
      rationale: {
        standard:
          'Milestones slipping by 15+ days require corroboration in a signed hindrance register or weather log rather than informal verbal claims.',
        plain:
          'Delays of 15 days or more should match a signed site delay log, not just a verbal excuse.',
      },
      isForecast: false,
    },
    {
      id: 'ASM-PAYMENT-PARITY',
      parameter: {
        standard: 'RA Bill vs. Verified Site Measurement Parity',
        plain: 'Matching Bills to Inspected Work',
      },
      assumedValue: '100% MB & test-report tie-out',
      unit: 'control rule',
      rationale: {
        standard:
          'Running Account (RA) bill releases in the scenario should align with signed Measurement Book quantities, quality test passes, and approved change orders.',
        plain:
          'Money should only be released for work that was measured, quality-checked, and approved on paper.',
      },
      isForecast: false,
    },
    {
      id: 'ASM-NEUTRAL-FOLLOWUP',
      parameter: {
        standard: 'Neutral Evidence-Backed Follow-Up Standard',
        plain: 'Writing Fair, Fact-Based Questions',
      },
      assumedValue: 'Document citations + non-accusatory tone',
      unit: 'civic oversight rule',
      rationale: {
        standard:
          'Effective civic oversight cites contract IDs, dates, and missing records neutrally instead of alleging misconduct without proof.',
        plain:
          'Good follow-up letters ask clear questions with exact dates and file numbers instead of blaming people without proof.',
      },
      isForecast: false,
    },
  ],
  scenarios: {
    'WARD-ROAD-DRAIN-01': {
      id: 'WARD-ROAD-DRAIN-01',
      label: 'Ward 14 Stormwater Drain & CC Road Rehabilitation (Synthetic)',
      synthetic: true,
      availability: 'available',
      jurisdiction: 'Sample Municipal Corporation — Ward 14 (Fictional)',
      effectiveDate: '2026-11-01',
      contractCode: 'SYN-ULB-2026-14A',
      contractorAlias: 'CivicBuild Infrastructure Pvt. Ltd. (Fictional)',
      sanctionedBudgetLabel: '₹1.48 Cr (Synthetic Estimate)',
      summary: {
        standard:
          'A 1.2 km ward stormwater drain and cement-concrete (CC) road rehabilitation contract showing a 24-day milestone delay, an unsigned footpath upgrade change order, pending concrete cube tests, and an early RA-02 payment release.',
        plain:
          'A fictional ward road and drain repair project where work is 24 days late, extra footpath work was added without written approval, quality test results are missing, and a bill was paid early.',
      },
      baselineMetrics: {
        estimateAlignment: 62,
        milestoneAccuracy: 48,
        scopeDiscipline: 45,
        paymentIntegrity: 42,
        evidenceNeutrality: 65,
      },
      verifiedSourceIds: ['SRC-GFR-2017', 'SRC-CVC-PROCUREMENT', 'SRC-CPWD-WORKS'],
      contractLedger: {
        estimates: [
          {
            id: 'EST-01',
            item: 'Trench Excavation & Sub-Base Preparation (1,200 m)',
            sanctionedInr: 3400000,
            billedOrQuotedInr: 3480000,
            variancePct: 2.4,
            status: 'Within Tolerance',
          },
          {
            id: 'EST-02',
            item: 'M25 Reinforced Concrete Box Culvert & Drain Walls',
            sanctionedInr: 6800000,
            billedOrQuotedInr: 7956000,
            variancePct: 17.0,
            status: 'Anomaly: +17% over BOQ without revised estimate sanction',
          },
          {
            id: 'EST-03',
            item: 'CC Road Wearing Course & Expansion Joints',
            sanctionedInr: 4600000,
            billedOrQuotedInr: 4600000,
            variancePct: 0.0,
            status: 'Matches Sanctioned BOQ',
          },
        ],
        milestones: [
          {
            id: 'MS-01',
            title: 'M1: Excavation & Utility Clearance',
            plannedDate: '2026-08-15',
            actualOrProjected: '2026-08-18 (+3 days)',
            delayDays: 3,
            status: 'Minor Variance (Logged)',
          },
          {
            id: 'MS-02',
            title: 'M2: Box Culvert Concreting & Curing',
            plannedDate: '2026-09-25',
            actualOrProjected: '2026-10-19 (+24 days)',
            delayDays: 24,
            status: 'Delayed: Informal rain claim; no signed hindrance register entry',
          },
          {
            id: 'MS-03',
            title: 'M3: Final CC Wearing Course & Handover',
            plannedDate: '2026-11-10',
            actualOrProjected: '2026-12-08 (Projected +28 days)',
            delayDays: 28,
            status: 'At Risk: Dependent on M2 curing & lab clearance',
          },
        ],
        changeOrders: [
          {
            id: 'CO-01',
            description: 'Underground water-line sleeve protection near Junction B',
            costDeltaInr: 420000,
            timeDeltaDays: 4,
            approvalStatus: 'Approved (Written Technical Sanction TS-14/09)',
          },
          {
            id: 'CO-02',
            description: 'Ornamental tactile kerb & paver upgrade outside original drain scope',
            costDeltaInr: 1840000,
            timeDeltaDays: 14,
            approvalStatus: 'Unapproved (Verbal site note only; no Competent Authority sanction)',
          },
        ],
        siteReports: [
          {
            id: 'SR-101',
            reportDate: '2026-08-19',
            inspectorRole: 'Junior Engineer (Synthetic)',
            finding: 'Sub-base compaction verified with geo-tagged photos and plate-load check.',
            verificationState: 'Verified',
          },
          {
            id: 'SR-102',
            reportDate: '2026-10-14',
            inspectorRole: 'Third-Party QA Lab (Synthetic)',
            finding: '28-day M25 concrete cube compressive strength report marked PENDING; pour photo metadata missing.',
            verificationState: 'Gap Flagged',
          },
          {
            id: 'SR-103',
            reportDate: '2026-10-22',
            inspectorRole: 'Ward Inspection Log (Synthetic)',
            finding: 'Kerb pavers laid for CO-02 prior to written variation order; Measurement Book entry MB-44 incomplete.',
            verificationState: 'Gap Flagged',
          },
        ],
        paymentReleases: [
          {
            id: 'PAY-RA01',
            billLabel: 'RA Bill 01 — Mobilisation & Sub-Base',
            milestoneRef: 'MS-01',
            amountInr: 3250000,
            releaseDate: '2026-08-28',
            auditNote: 'Matched MB-19 and SR-101; 5% retention held.',
          },
          {
            id: 'PAY-RA02',
            billLabel: 'RA Bill 02 — Culvert + Unapproved Kerb Claim (CO-02)',
            milestoneRef: 'MS-02',
            amountInr: 6120000,
            releaseDate: '2026-10-25',
            auditNote: 'Anomaly: Paid 100% including ₹18.4L unapproved CO-02 while SR-102 lab test remained pending and LD was waived without extension order.',
          },
        ],
        anomalySignals: [
          {
            id: 'SIG-14-EST',
            category: ANOMALY_CATEGORIES.ESTIMATE_VARIANCE,
            artifactRef: 'EST-02',
            title: 'M25 Culvert cost +17% above sanctioned BOQ without revised sanction',
            summary: {
              standard: 'EST-02 rose from ₹68.0L to ₹79.56L (+17.0%) without an approved revised estimate on record.',
              plain: 'Drain concrete cost jumped 17% above the approved plan with no written approval.',
            },
          },
          {
            id: 'SIG-14-DELAY',
            category: ANOMALY_CATEGORIES.SCHEDULE_SLIPPAGE,
            artifactRef: 'MS-02',
            title: '24-day M2 slippage lacks signed hindrance register justification',
            summary: {
              standard: 'MS-02 slipped 24 days citing weather, but no dated hindrance register or formal EOT order is attached.',
              plain: 'Work was 24 days late, and the delay was not properly logged in the official delay register.',
            },
          },
          {
            id: 'SIG-14-CO',
            category: ANOMALY_CATEGORIES.UNAPPROVED_CHANGE_ORDER,
            artifactRef: 'CO-02',
            title: '₹18.4L kerb upgrade executed & billed via verbal instruction only',
            summary: {
              standard: 'CO-02 adds ₹18.4L (12.4% of contract value) outside original drain scope without Competent Authority sanction.',
              plain: 'Extra ₹18.4 lakh footpath kerb work was added and billed using only a verbal note.',
            },
          },
          {
            id: 'SIG-14-PAY',
            category: ANOMALY_CATEGORIES.PAYMENT_MISMATCH,
            artifactRef: 'PAY-RA02',
            title: 'RA Bill 02 released before SR-102 concrete strength test & with incomplete MB-44',
            summary: {
              standard: 'PAY-RA02 disbursed ₹61.2L before 28-day cube test clearance (SR-102) and without formal LD decision.',
              plain: 'A ₹61.2 lakh payment went out before quality tests passed and without complete measurement records.',
            },
          },
        ],
      },
    },
    'WARD-WATER-PIPE-02': {
      id: 'WARD-WATER-PIPE-02',
      label: 'Ward 22 Water Distribution Pipeline & Valve Chambers (Synthetic)',
      synthetic: true,
      availability: 'available',
      jurisdiction: 'Sample Jal Sansthan Division — Ward 22 (Fictional)',
      effectiveDate: '2026-10-15',
      contractCode: 'SYN-ULB-2026-22B',
      contractorAlias: 'JalSetu Engineering Co. (Fictional)',
      sanctionedBudgetLabel: '₹96.00 Lakh (Synthetic Estimate)',
      summary: {
        standard:
          'A 3.4 km ductile-iron (DI) feeder pipeline upgrade featuring material grade substitution via an informal change order, missing hydrostatic pressure test logs, and accelerated milestone billing.',
        plain:
          'A fictional ward water-pipe project where pipe materials were changed without proper testing records, pressure tests are missing, and payments moved faster than verified work.',
      },
      baselineMetrics: {
        estimateAlignment: 58,
        milestoneAccuracy: 55,
        scopeDiscipline: 44,
        paymentIntegrity: 46,
        evidenceNeutrality: 66,
      },
      verifiedSourceIds: ['SRC-GFR-2017', 'SRC-CVC-PROCUREMENT', 'SRC-CPWD-WORKS'],
      contractLedger: {
        estimates: [
          {
            id: 'EST-W01',
            item: 'DI K-9 Class 150 mm Distribution Pipe Supply & Laying',
            sanctionedInr: 5800000,
            billedOrQuotedInr: 6670000,
            variancePct: 15.0,
            status: 'Anomaly: +15% unit-rate escalation claimed despite fixed-rate clause',
          },
          {
            id: 'EST-W02',
            item: 'Sluice Valve Chambers & Flow Meters (12 units)',
            sanctionedInr: 2200000,
            billedOrQuotedInr: 2200000,
            variancePct: 0.0,
            status: 'Matches Sanctioned BOQ',
          },
          {
            id: 'EST-W03',
            item: 'Road Restoration & Trench Backfill',
            sanctionedInr: 1600000,
            billedOrQuotedInr: 1540000,
            variancePct: -3.8,
            status: 'Within Tolerance',
          },
        ],
        milestones: [
          {
            id: 'MS-W01',
            title: 'M1: Pipe Material Delivery & Inspection',
            plannedDate: '2026-08-05',
            actualOrProjected: '2026-08-06 (+1 day)',
            delayDays: 1,
            status: 'On Track',
          },
          {
            id: 'MS-W02',
            title: 'M2: Trenching, Jointing & Hydro-Testing',
            plannedDate: '2026-09-18',
            actualOrProjected: '2026-10-09 (+21 days)',
            delayDays: 21,
            status: 'Delayed: Traffic NOC delay cited without municipal NOC log',
          },
          {
            id: 'MS-W03',
            title: 'M3: Commissioning & Road Patch Restoration',
            plannedDate: '2026-10-30',
            actualOrProjected: '2026-11-22 (Projected +23 days)',
            delayDays: 23,
            status: 'At Risk: Restoration incomplete across 2 lanes',
          },
        ],
        changeOrders: [
          {
            id: 'CO-W01',
            description: 'Additional isolation valve at School Crossing',
            costDeltaInr: 240000,
            timeDeltaDays: 3,
            approvalStatus: 'Approved (Technical Sanction TS-22/04)',
          },
          {
            id: 'CO-W02',
            description: 'Pipe class substitution (K-7 substituted in place of K-9 on branch stretch) without rate reduction',
            costDeltaInr: 870000,
            timeDeltaDays: 10,
            approvalStatus: 'Unapproved (Specification downgrade not signed by Chief Engineer)',
          },
        ],
        siteReports: [
          {
            id: 'SR-W201',
            reportDate: '2026-08-08',
            inspectorRole: 'Store Verification Officer (Synthetic)',
            finding: 'Third-party factory test certificates verified for initial 2.0 km K-9 lot.',
            verificationState: 'Verified',
          },
          {
            id: 'SR-W202',
            reportDate: '2026-10-05',
            inspectorRole: 'Field Quality Engineer (Synthetic)',
            finding: 'Hydrostatic pressure test chart missing for 1.4 km branch stretch; trench backfilled prior to witness sign-off.',
            verificationState: 'Gap Flagged',
          },
        ],
        paymentReleases: [
          {
            id: 'PAY-WRA01',
            billLabel: 'RA Bill 01 — Material Supply',
            milestoneRef: 'MS-W01',
            amountInr: 3100000,
            releaseDate: '2026-08-18',
            auditNote: 'Matched factory test certificate and store ledger.',
          },
          {
            id: 'PAY-WRA02',
            billLabel: 'RA Bill 02 — Laying & Escalation Claim',
            milestoneRef: 'MS-W02',
            amountInr: 4450000,
            releaseDate: '2026-10-12',
            auditNote: 'Anomaly: Released full laying payment despite missing hydro-test log (SR-W202) and unapproved K-7 substitution (CO-W02).',
          },
        ],
        anomalySignals: [
          {
            id: 'SIG-22-EST',
            category: ANOMALY_CATEGORIES.ESTIMATE_VARIANCE,
            artifactRef: 'EST-W01',
            title: '15% pipe rate escalation billed under fixed-price BOQ clause',
            summary: {
              standard: 'EST-W01 billed ₹66.7L (+15%) despite absence of a price-variation formula in the synthetic tender.',
              plain: 'Pipe costs rose 15% even though the contract had fixed prices.',
            },
          },
          {
            id: 'SIG-22-DELAY',
            category: ANOMALY_CATEGORIES.SCHEDULE_SLIPPAGE,
            artifactRef: 'MS-W02',
            title: '21-day delay on M2 lacks dated traffic NOC hindrance record',
            summary: {
              standard: 'MS-W02 slipped 21 days without attaching the municipal traffic police NOC application/approval dates.',
              plain: 'A 21-day delay was blamed on road permits, but no permit dates are attached.',
            },
          },
          {
            id: 'SIG-22-CO',
            category: ANOMALY_CATEGORIES.UNAPPROVED_CHANGE_ORDER,
            artifactRef: 'CO-W02',
            title: 'Pipe wall-class downgrade (K-9 to K-7) lacks engineering sanction & cost rebate',
            summary: {
              standard: 'CO-W02 substituted lower-thickness K-7 pipe without Chief Engineer approval or downward rate adjustment.',
              plain: 'Thinner pipes were swapped in without senior approval or lowering the price.',
            },
          },
          {
            id: 'SIG-22-SITE',
            category: ANOMALY_CATEGORIES.SITE_REPORT_GAP,
            artifactRef: 'SR-W202',
            title: 'Trenches backfilled before hydrostatic pressure test witness log',
            summary: {
              standard: 'SR-W202 notes pipe trenches were closed before pressure test readings were witnessed and logged.',
              plain: 'Trenches were filled back up before leak-pressure tests were recorded.',
            },
          },
        ],
      },
    },
    'WARD-BRIDGE-UNAVAILABLE-03': {
      id: 'WARD-BRIDGE-UNAVAILABLE-03',
      label: 'Ward 9 Foot-Overbridge Retrofit (Records Unavailable)',
      synthetic: true,
      availability: 'unavailable',
      jurisdiction: 'Sample Municipal Engineering Division — Ward 9 (Fictional)',
      effectiveDate: '2026-12-01',
      unavailableReason: {
        i18nKey: 'contractMonitor.unavailableBridgeReason',
        standard:
          'Synthetic measurement books, change orders, and RA payment schedules for Ward 9 Foot-Overbridge Retrofit are not yet digitised in this scenario pack. Rather than fabricating missing contract figures, the monitor displays this unavailable-content notice.',
        plain:
          'The practice files for Ward 9 Foot-Overbridge are not uploaded yet, so the monitor pauses safely instead of guessing numbers.',
      },
    },
  },
  levels: [
    {
      id: 'stage-1-estimates',
      order: 1,
      domain: 'estimates_baseline',
      title: {
        i18nKey: 'contractMonitor.stage1Title',
        standard: 'Stage 1: Estimates & Baseline Schedule Review',
        plain: 'Stage 1: Checking Approved Costs & Planned Dates',
      },
      objective: {
        standard:
          'Compare the sanctioned Bill of Quantities (BOQ) and baseline schedule against revised cost claims before looking at field excuses.',
        plain:
          'Check whether the billed costs and dates match the original approved project plan.',
      },
      entryNodeId: 's1-boq-variance',
      nodes: [
        {
          id: 's1-boq-variance',
          prompt: {
            standard:
              'In the Contract Comparison Matrix, a core BOQ line item jumped 15–17% above the sanctioned estimate without a signed revised estimate on record. What is the most accurate audit action?',
            plain:
              'One main work item costs 15–17% more than the approved budget, and there is no signed approval for the jump. What should you do first?',
          },
          hints: [
            {
              id: 'h-s1-1',
              text: {
                standard:
                  'Under GFR Rule 173 and CVC Works guidelines, material cost increases above sanctioned BOQ limits require prior technical and financial concurrence—not informal acceptance.',
                plain:
                  'Official rules say big cost increases need written approval from finance and engineering officers before being accepted.',
              },
            },
          ],
          options: [
            {
              id: 's1-flag-variance',
              label: {
                standard:
                  'Flag the BOQ variance as an unverified cost overrun and cross-check whether a written Revised Technical Sanction exists.',
                plain:
                  'Flag the extra cost and check if a written budget revision was ever approved.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 16,
                milestoneAccuracy: 2,
                scopeDiscipline: 8,
                paymentIntegrity: 6,
                evidenceNeutrality: 8,
              },
              reasoning: {
                standard:
                  'Comparing sanctioned unit rates/quantities against billed amounts isolates whether cost growth came from approved variations or undocumented billing.',
                plain:
                  'Checking the original budget against the bill shows clearly if the extra cost was properly approved or not.',
              },
              preferredEvidence: {
                standard:
                  'Supported by Contract Ledger Estimate rows (EST-02 / EST-W01) and GFR 2017 prior-concurrence principles (SRC-GFR-2017).',
                plain:
                  'Shown in the Estimate Comparison table and official GFR budget approval rules.',
              },
              nextNodeId: 's1-baseline-schedule',
            },
            {
              id: 's1-accept-inflation',
              label: {
                standard:
                  'Assume routine material inflation explains the 15–17% rise and mark the estimate aligned.',
                plain:
                  'Assume prices naturally went up and skip checking for written approval.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: -12,
                milestoneAccuracy: 0,
                scopeDiscipline: -6,
                paymentIntegrity: -6,
                evidenceNeutrality: -4,
              },
              reasoning: {
                standard:
                  'Even when material prices shift, fixed-rate or BOQ contracts cannot absorb 15–17% increases without a formal price-variation clause or revised sanction.',
                plain:
                  'Even if prices change, a contract cannot add 15–17% extra cost without a written rule or approval.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: verify contract escalation clauses and Revised Technical Sanction records first (SRC-GFR-2017).',
                plain:
                  'Better step: look for a written price-change rule or signed approval first.',
              },
              nextNodeId: 's1-baseline-schedule',
            },
            {
              id: 's1-cite-rumor',
              label: {
                standard:
                  'Attach an unverified neighbourhood forum post (SRC-COMMUNITY-POST) accusing the contractor of price-rigging.',
                plain:
                  'Use an unverified social media post blaming the contractor for overcharging.',
              },
              isPreferred: false,
              outcomeKind: 'unverified_premise',
              scoreDelta: 0,
              dimensionDeltas: {
                estimateAlignment: -4,
                milestoneAccuracy: 0,
                scopeDiscipline: -4,
                paymentIntegrity: -2,
                evidenceNeutrality: -16,
              },
              reasoning: {
                standard:
                  'Unverified social media assertions lack tender IDs and Measurement Book citations, weakening a civic follow-up and risking unfair accusations.',
                plain:
                  'Unchecked online posts have no official proof and make your follow-up less trustworthy.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: cite the specific BOQ item variance in the contract dossier rather than unverified commentary (SRC-COMMUNITY-POST flagged UNVERIFIED).',
                plain:
                  'Better step: point to the exact cost table in the contract file instead of unverified posts.',
              },
              nextNodeId: 's1-baseline-schedule',
            },
          ],
        },
        {
          id: 's1-baseline-schedule',
          prompt: {
            standard:
              'Milestone M2 is 21–24 days behind the baseline schedule, and a contractor note blames external delays informally. What baseline record must be compared next?',
            plain:
              'A key work stage is 21–24 days late, and the note gives an informal excuse. Which official record should you check next?',
          },
          hints: [
            {
              id: 'h-s1-2',
              text: {
                standard:
                  'CPWD Works Manual procedures require delays to be recorded contemporaneously in a signed Hindrance Register with dates and Extension of Time (EOT) orders.',
                plain:
                  'Official engineering rules require delays to be written down with dates in a signed Hindrance Register.',
              },
            },
          ],
          options: [
            {
              id: 's1-check-hindrance',
              label: {
                standard:
                  'Inspect the Hindrance Register and official Extension of Time (EOT) approvals to verify whether delay dates match the baseline milestone.',
                plain:
                  'Check the official Hindrance Register and signed time-extension orders for matching dates.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 4,
                milestoneAccuracy: 18,
                scopeDiscipline: 4,
                paymentIntegrity: 4,
                evidenceNeutrality: 8,
              },
              reasoning: {
                standard:
                  'Cross-checking milestone dates against a contemporaneous Hindrance Register separates legitimate third-party hold-ups from undocumented schedule drift.',
                plain:
                  'Checking dated delay logs shows whether the hold-up was real and officially recorded or left undocumented.',
              },
              preferredEvidence: {
                standard:
                  'Supported by Milestone MS-02 / MS-W02 discrepancy and CPWD Works Manual hindrance rules (SRC-CPWD-WORKS).',
                plain:
                  'Supported by the Milestone schedule table and CPWD delay-logging rules.',
              },
              nextNodeId: 's1-complete',
            },
            {
              id: 's1-skip-eot',
              label: {
                standard:
                  'Ignore the 21–24 day delay until the final handover date arrives.',
                plain:
                  'Wait until the whole project ends before asking about the 21–24 day delay.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: 0,
                milestoneAccuracy: -14,
                scopeDiscipline: -4,
                paymentIntegrity: -4,
                evidenceNeutrality: -2,
              },
              reasoning: {
                standard:
                  'Waiting until final completion allows intermediate slippage to cascade into rushed concrete curing or skipped tests.',
                plain:
                  'Waiting until the end lets delays pile up and can lead to rushed work later.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: verify milestone-level hindrance logs as soon as slippage crosses the 15-day review threshold (ASM-DELAY-BASELINE).',
                plain:
                  'Better step: check delay records right away once work is 15 or more days late.',
              },
              nextNodeId: 's1-complete',
            },
          ],
        },
        {
          id: 's1-complete',
          isTerminal: true,
          prompt: {
            standard:
              'Stage 1 Complete: You audited sanctioned BOQ estimates and baseline milestone schedules against documented variance thresholds.',
            plain:
              'Stage 1 Done: You compared the approved budget and planned dates against the actual claims.',
          },
          options: [],
        },
      ],
    },
    {
      id: 'stage-2-milestones-site',
      order: 2,
      domain: 'milestones_site_reports',
      title: {
        i18nKey: 'contractMonitor.stage2Title',
        standard: 'Stage 2: Milestones & Site Inspection Reports',
        plain: 'Stage 2: Checking Site Reports & Quality Tests',
      },
      objective: {
        standard:
          'Verify whether reported milestone progress matches independent site inspection logs, quality tests, and geo-tagged evidence.',
        plain:
          'Make sure claimed progress on paper matches real site inspections and quality test reports.',
      },
      entryNodeId: 's2-quality-gap',
      nodes: [
        {
          id: 's2-quality-gap',
          prompt: {
            standard:
              'Site report SR-102 / SR-W202 marks a mandatory quality test (28-day cube strength or hydrostatic pressure test) as PENDING/missing even though Milestone M2 is claimed complete. How should you evaluate this?',
            plain:
              'The milestone is marked finished, but a required safety/quality test report is still missing. What does this mean?',
          },
          hints: [
            {
              id: 'h-s2-1',
              text: {
                standard:
                  'CVC procurement standards prohibit certifying milestone completion or releasing full work payments before mandatory lab or pressure tests are logged.',
                plain:
                  'Rules say a work stage should not be marked fully passed until its safety and strength tests are complete.',
              },
            },
          ],
          options: [
            {
              id: 's2-flag-test-gap',
              label: {
                standard:
                  'Flag a Site Report Quality Gap: a milestone cannot be treated as verified without signed lab/pressure test clearance and Measurement Book tie-out.',
                plain:
                  'Flag a missing quality test: the stage is not verified until test results and measurements are signed.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 2,
                milestoneAccuracy: 16,
                scopeDiscipline: 4,
                paymentIntegrity: 12,
                evidenceNeutrality: 8,
              },
              reasoning: {
                standard:
                  'Missing quality test clearance before backfilling or curing sign-off creates structural risk and contradicts milestone-completion claims.',
                plain:
                  'Without passed quality tests, there is no proof the concrete or pipes meet safety standards.',
              },
              preferredEvidence: {
                standard:
                  'Supported by Site Report SR-102 / SR-W202 and CVC Measurement Book & QA controls (SRC-CVC-PROCUREMENT).',
                plain:
                  'Shown in the Site Reports table and CVC quality-check rules.',
              },
              nextNodeId: 's2-photo-metadata',
            },
            {
              id: 's2-trust-verbal',
              label: {
                standard:
                  'Accept verbal assurance that the test passed and treat Milestone M2 as fully verified.',
                plain:
                  'Accept a spoken promise that the test passed and move on.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: 0,
                milestoneAccuracy: -14,
                scopeDiscipline: -2,
                paymentIntegrity: -12,
                evidenceNeutrality: -4,
              },
              reasoning: {
                standard:
                  'Verbal assurances leave no auditable trail; once concrete is cured or trenches are backfilled, undocumented defects become costly to verify.',
                plain:
                  'Spoken promises leave no record, and once work is covered up it is hard to check later.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: require signed lab/pressure test sheet references before milestone sign-off (SRC-CVC-PROCUREMENT).',
                plain:
                  'Better step: ask for the signed test report before marking the stage complete.',
              },
              nextNodeId: 's2-photo-metadata',
            },
          ],
        },
        {
          id: 's2-photo-metadata',
          prompt: {
            standard:
              'You also notice incomplete Measurement Book references and missing photo/witness timestamps in the site log, while an older state social-audit circular (SRC-STATE-AUDIT-CIRCULAR) is marked STALE. How do you handle both?',
            plain:
              'The site log is missing witness timestamps, and an older state audit guide shows a STALE warning. How should you handle this?',
          },
          hints: [
            {
              id: 'h-s2-2',
              text: {
                standard:
                  'Treat stale references transparently by pairing them with active current national standards (CVC/CPWD) and request the missing MB page numbers neutrally.',
                plain:
                  'Note that the older guide is stale, rely on current national rules, and ask politely for the missing log pages.',
              },
            },
          ],
          options: [
            {
              id: 's2-pair-current-sources',
              label: {
                standard:
                  'Note the missing MB/witness timestamps as a documentation gap, anchor the check in current CVC/CPWD standards, and disclose the older circular’s STALE status.',
                plain:
                  'Record the missing log details, use current national rules, and clearly mark the older guide as stale.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 2,
                milestoneAccuracy: 10,
                scopeDiscipline: 4,
                paymentIntegrity: 8,
                evidenceNeutrality: 14,
              },
              reasoning: {
                standard:
                  'Transparently disclosing stale guidance while grounding observations in active CVC/CPWD documentation rules keeps the audit record credible.',
                plain:
                  'Being open about which rules are current and which logs are missing makes your review fair and reliable.',
              },
              preferredEvidence: {
                standard:
                  'Supported by source provenance metadata (SRC-CVC-PROCUREMENT, SRC-STATE-AUDIT-CIRCULAR) and incomplete MB log cues.',
                plain:
                  'Supported by the Source Provenance panel and Site Report table.',
              },
              nextNodeId: 's2-complete',
            },
            {
              id: 's2-allege-fraud',
              label: {
                standard:
                  'Declare the missing metadata proof of forged site reports without checking the physical Measurement Book.',
                plain:
                  'Claim the site reports are fake right away without checking the physical logbook.',
              },
              isPreferred: false,
              outcomeKind: 'unverified_premise',
              scoreDelta: 0,
              dimensionDeltas: {
                estimateAlignment: 0,
                milestoneAccuracy: -4,
                scopeDiscipline: 0,
                paymentIntegrity: -2,
                evidenceNeutrality: -18,
              },
              reasoning: {
                standard:
                  'Missing digital metadata can stem from clerical upload gaps or poor field connectivity; a monitor flags the missing record neutrally rather than alleging forgery.',
                plain:
                  'Missing photo details might be a filing mistake, so ask for the missing pages instead of accusing anyone of faking records.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: request specific MB entry numbers and witness test logs neutrally (ASM-NEUTRAL-FOLLOWUP).',
                plain:
                  'Better step: ask for the missing Measurement Book numbers in calm, neutral words.',
              },
              nextNodeId: 's2-complete',
            },
          ],
        },
        {
          id: 's2-complete',
          isTerminal: true,
          prompt: {
            standard:
              'Stage 2 Complete: You reconciled milestone status against site test logs, Measurement Book entries, and source freshness.',
            plain:
              'Stage 2 Done: You checked site inspections, missing test results, and which official guides are up to date.',
          },
          options: [],
        },
      ],
    },
    {
      id: 'stage-3-change-orders-payments',
      order: 3,
      domain: 'change_orders_payments',
      title: {
        i18nKey: 'contractMonitor.stage3Title',
        standard: 'Stage 3: Change Orders & Payment Releases',
        plain: 'Stage 3: Checking Scope Changes & Payments',
      },
      objective: {
        standard:
          'Distinguish approved change orders from unapproved scope shifts, and verify whether RA payment releases match measured, quality-cleared work.',
        plain:
          'Separate approved extra work from unapproved changes, and check if money was paid only for verified work.',
      },
      entryNodeId: 's3-change-order',
      nodes: [
        {
          id: 's3-change-order',
          prompt: {
            standard:
              'Change order CO-01 / CO-W01 has written technical sanction, whereas CO-02 / CO-W02 alters project scope/specifications based only on a verbal note. How should CO-02 / CO-W02 be classified?',
            plain:
              'One change order has written approval, while the second change (CO-02 / CO-W02) only has a verbal note. How should you classify the second change?',
          },
          hints: [
            {
              id: 'h-s3-1',
              text: {
                standard:
                  'Scope additions or specification substitutions without Competent Authority written sanction violate GFR variation controls and cannot be regularized passively through RA bills.',
                plain:
                  'Extra work or swapped materials need signed approval from the proper authority before they can be billed.',
              },
            },
          ],
          options: [
            {
              id: 's3-flag-unapproved-co',
              label: {
                standard:
                  'Classify CO-02 / CO-W02 as an Unapproved Scope Deviation requiring Competent Authority sanction or rate recovery review.',
                plain:
                  'Flag CO-02 / CO-W02 as an unapproved scope change that lacks written authority sign-off.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 8,
                milestoneAccuracy: 2,
                scopeDiscipline: 18,
                paymentIntegrity: 10,
                evidenceNeutrality: 6,
              },
              reasoning: {
                standard:
                  'Distinguishing properly sanctioned variations (CO-01) from undocumented scope shifts or spec downgrades (CO-02) protects public funds and engineering standards.',
                plain:
                  'Separating properly approved changes from verbal-only changes keeps project scope and quality under control.',
              },
              preferredEvidence: {
                standard:
                  'Supported by Change Orders table (CO-01 vs CO-02 / CO-W02) and GFR variation sanction rules (SRC-GFR-2017).',
                plain:
                  'Shown in the Change Orders table and GFR written-approval rules.',
              },
              nextNodeId: 's3-payment-parity',
            },
            {
              id: 's3-treat-verbal-valid',
              label: {
                standard:
                  'Treat verbal field instructions as equivalent to a signed Competent Authority change order.',
                plain:
                  'Count a verbal instruction the same as a signed approval order.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: -6,
                milestoneAccuracy: 0,
                scopeDiscipline: -18,
                paymentIntegrity: -10,
                evidenceNeutrality: -2,
              },
              reasoning: {
                standard:
                  'Verbal instructions bypass financial concurrence, obscure accountability for cost overruns, and risk unapproved specification downgrades.',
                plain:
                  'Verbal changes skip budget review and make it unclear who approved extra spending or lower-grade materials.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: verify written Technical & Financial Sanction numbers for every variation (SRC-GFR-2017, SRC-CVC-PROCUREMENT).',
                plain:
                  'Better step: require a written sanction number for every project change.',
              },
              nextNodeId: 's3-payment-parity',
            },
          ],
        },
        {
          id: 's3-payment-parity',
          prompt: {
            standard:
              'RA Bill 02 (PAY-RA02 / PAY-WRA02) was released in full, bundling the unapproved change order while site lab tests remained pending and liquidated damages (LD) were waived without an EOT order. What anomaly should be flagged?',
            plain:
              'The second payment bill (RA Bill 02) was paid in full, even though quality tests were pending, an unapproved change was included, and late fees were skipped without a delay approval. What should you flag?',
          },
          hints: [
            {
              id: 'h-s3-2',
              text: {
                standard:
                  'Check ASM-PAYMENT-PARITY: RA releases must match verified Measurement Book quantities, completed QA tests, and formal EOT/LD determinations.',
                plain:
                  'Payments should match measured work, passed safety tests, and signed delay decisions.',
              },
            },
          ],
          options: [
            {
              id: 's3-flag-payment-mismatch',
              label: {
                standard:
                  'Flag a Payment-to-Measurement Mismatch citing the RA-02 bill date, unapproved variation inclusion, pending QA test, and undocumented LD waiver.',
                plain:
                  'Flag a payment mismatch listing the bill date, unapproved extra work, missing test, and skipped delay review.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 6,
                milestoneAccuracy: 6,
                scopeDiscipline: 8,
                paymentIntegrity: 20,
                evidenceNeutrality: 8,
              },
              reasoning: {
                standard:
                  'Linking the exact RA bill ID, payment date, missing QA report, and unapproved CO creates an actionable, verifiable audit trail.',
                plain:
                  'Listing the exact bill number, date, and missing checks gives auditors clear facts they can verify.',
              },
              preferredEvidence: {
                standard:
                  'Supported by Payment Releases (PAY-RA02 / PAY-WRA02), Site Report gaps, and CPWD RA-bill rules (SRC-CPWD-WORKS).',
                plain:
                  'Shown in the Payment Releases table and CPWD billing rules.',
              },
              nextNodeId: 's3-complete',
            },
            {
              id: 's3-approve-disbursement',
              label: {
                standard:
                  'Consider RA Bill 02 routine because fast disbursement helps finish the project sooner.',
                plain:
                  'Say the payment is fine because paying faster always helps finish work sooner.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: -4,
                milestoneAccuracy: -4,
                scopeDiscipline: -6,
                paymentIntegrity: -18,
                evidenceNeutrality: -4,
              },
              reasoning: {
                standard:
                  'Releasing funds before quality tests pass and before variations are sanctioned removes key contractual safeguards.',
                plain:
                  'Paying before tests pass and changes are approved takes away protections for public money.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: tie every RA release to signed MB entries, QA clearances, and formal EOT/LD orders (SRC-CPWD-WORKS).',
                plain:
                  'Better step: confirm measurements, quality tests, and delay orders before full payment.',
              },
              nextNodeId: 's3-complete',
            },
          ],
        },
        {
          id: 's3-complete',
          isTerminal: true,
          prompt: {
            standard:
              'Stage 3 Complete: You separated approved change orders from informal deviations and audited RA payment releases.',
            plain:
              'Stage 3 Done: You checked which project changes were approved and whether payments matched verified work.',
          },
          options: [],
        },
      ],
    },
    {
      id: 'stage-4-evidence-followup',
      order: 4,
      domain: 'evidence_followup',
      title: {
        i18nKey: 'contractMonitor.stage4Title',
        standard: 'Stage 4: Evidence Synthesis & Neutral Follow-Up',
        plain: 'Stage 4: Preparing a Fair, Evidence-Backed Follow-Up',
      },
      objective: {
        standard:
          'Synthesize flagged discrepancies across estimates, milestones, change orders, site reports, and payments into a neutral, verifiable civic follow-up.',
        plain:
          'Put all your verified findings into a calm, fact-based follow-up request without guessing or blaming.',
      },
      entryNodeId: 's4-followup-framing',
      nodes: [
        {
          id: 's4-followup-framing',
          prompt: {
            standard:
              'You are preparing a civic follow-up request to the Municipal Engineering & Audit Cell. Which framing best upholds neutral, evidence-backed oversight?',
            plain:
              'You are writing a follow-up request to the city engineering office. Which message is fair, neutral, and backed by proof?',
          },
          hints: [
            {
              id: 'h-s4-1',
              text: {
                standard:
                  'State observable document discrepancies (contract code, BOQ item, milestone delay, RA bill date, missing lab test) and request copies of sanctions/logs neutrally.',
                plain:
                  'List the exact contract code, dates, and missing papers, and politely ask for the official records.',
              },
            },
          ],
          options: [
            {
              id: 's4-neutral-citation-brief',
              label: {
                standard:
                  'Cite specific contract IDs, BOQ/CO items, milestone delays, and missing QA logs neutrally, requesting copies of Technical Sanctions, Hindrance Register, and MB extracts.',
                plain:
                  'List the exact contract ID, cost jumps, delays, and missing tests neutrally, and ask for the official approval and test records.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 4,
                milestoneAccuracy: 4,
                scopeDiscipline: 4,
                paymentIntegrity: 4,
                evidenceNeutrality: 18,
              },
              reasoning: {
                standard:
                  'Neutral, record-specific requests allow engineers and auditors to verify facts or supply missing documentation without adversarial bias.',
                plain:
                  'Clear, polite questions with exact file numbers make it easy for officials to check and share the missing records.',
              },
              preferredEvidence: {
                standard:
                  'Supported by ASM-NEUTRAL-FOLLOWUP and verified dossier links across estimates, milestones, COs, site reports, and RA payments.',
                plain:
                  'Matches our Fair Follow-Up standard using exact facts from the contract tables.',
              },
              nextNodeId: 's4-disclosure-channel',
            },
            {
              id: 's4-accusatory-draft',
              label: {
                standard:
                  'Publish an accusatory notice naming individuals as corrupt based solely on the synthetic anomaly flags.',
                plain:
                  'Publish a harsh message accusing named staff of wrongdoing based only on initial flags.',
              },
              isPreferred: false,
              outcomeKind: 'unverified_premise',
              scoreDelta: 0,
              dimensionDeltas: {
                estimateAlignment: 0,
                milestoneAccuracy: 0,
                scopeDiscipline: 0,
                paymentIntegrity: 0,
                evidenceNeutrality: -22,
              },
              reasoning: {
                standard:
                  'Anomaly flags highlight records requiring verification, not proof of guilt. Accusatory claims without verified records undermine credibility and procedural fairness.',
                plain:
                  'Flags only show where records need checking—they are not proof of guilt. Fair oversight sticks to verified facts.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: replace personal accusations with neutral record-verification questions citing contract artifact IDs (ASM-NEUTRAL-FOLLOWUP).',
                plain:
                  'Better step: remove personal blame and ask directly for the missing records.',
              },
              nextNodeId: 's4-disclosure-channel',
            },
          ],
        },
        {
          id: 's4-disclosure-channel',
          prompt: {
            standard:
              'Which verification & follow-up package should accompany your neutral summary so citizens and municipal auditors can trace every point?',
            plain:
              'What should you attach to your follow-up so both citizens and city auditors can check every detail?',
          },
          hints: [
            {
              id: 'h-s4-2',
              text: {
                standard:
                  'Exclude personal data, separate verified official citations from unverified/stale references, and attach only contract artifact IDs and RTI/social-audit verification questions.',
                plain:
                  'Leave out personal info, clearly mark verified vs. unverified sources, and list specific contract numbers and questions.',
              },
            },
          ],
          options: [
            {
              id: 's4-structured-rti-audit',
              label: {
                standard:
                  'Compile an evidence-backed verification checklist linking flagged anomalies to dated official rules (GFR/CVC/CPWD), excluding unverified posts and all personal data.',
                plain:
                  'Build a clear checklist linking each flagged item to official rules and exact dates, with zero personal details or unchecked rumors.',
              },
              isPreferred: true,
              outcomeKind: 'strong_evidence',
              scoreDelta: 25,
              dimensionDeltas: {
                estimateAlignment: 4,
                milestoneAccuracy: 4,
                scopeDiscipline: 4,
                paymentIntegrity: 4,
                evidenceNeutrality: 16,
              },
              reasoning: {
                standard:
                  'Traceable artifact-to-rule citations let municipal internal audit, social audit teams, or RTI applicants verify every discrepancy cleanly.',
                plain:
                  'Matching each flag to a clear rule and contract number helps auditors and citizens check everything easily.',
              },
              preferredEvidence: {
                standard:
                  'Supported by verified source citations (SRC-GFR-2017, SRC-CVC-PROCUREMENT, SRC-CPWD-WORKS) and privacy minimization guards.',
                plain:
                  'Supported by verified official rule citations and privacy-safe data checks.',
              },
              nextNodeId: 's4-complete',
            },
            {
              id: 's4-bundle-unverified',
              label: {
                standard:
                  'Include unverified ward rumors and omit contract/bill reference IDs to keep the letter brief.',
                plain:
                  'Leave out contract IDs to keep it short, and include unverified ward rumors instead.',
              },
              isPreferred: false,
              outcomeKind: 'needs_verification',
              scoreDelta: 5,
              dimensionDeltas: {
                estimateAlignment: -2,
                milestoneAccuracy: -2,
                scopeDiscipline: -2,
                paymentIntegrity: -2,
                evidenceNeutrality: -14,
              },
              reasoning: {
                standard:
                  'Omitting contract/bill IDs makes records impossible to locate, and including unverified rumors weakens the factual weight of the follow-up.',
                plain:
                  'Without exact file numbers, officials cannot look up the records, and unverified rumors weaken your case.',
              },
              preferredEvidence: {
                standard:
                  'Preferred check: retain contract/RA bill IDs and exclude unverified claims (SRC-COMMUNITY-POST flagged UNVERIFIED).',
                plain:
                  'Better step: keep the exact contract and bill IDs, and drop unverified claims.',
              },
              nextNodeId: 's4-complete',
            },
          ],
        },
        {
          id: 's4-complete',
          isTerminal: true,
          prompt: {
            standard:
              'Stage 4 Complete: Your neutral, evidence-backed municipal contract follow-up brief is ready for review in the Debrief.',
            plain:
              'Stage 4 Done: Your fair, fact-based follow-up summary is ready to review.',
          },
          options: [],
        },
      ],
    },
  ],
});
