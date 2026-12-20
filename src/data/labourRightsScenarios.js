/**
 * @file labourRightsScenarios.js
 * @description Fictional, synthetic workplace scenario pack for the Labour Rights Workplace
 * Scenario Engine (#3542). Covers wage delays, unsafe conditions, contract ambiguity, and
 * grievance documentation with jurisdiction-aware official references, plain-language
 * explanations, and explicit stale/unverified source flagging.
 */

import {
  LABOUR_RIGHTS_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './labourRightsSchema.js';

export const LABOUR_RIGHTS_DATA_VERSION = '2026.12.1';

export const LABOUR_RIGHTS_SOURCES = Object.freeze({
  'src-central-code-wages': {
    id: 'src-central-code-wages',
    title: 'Ministry of Labour & Employment — Code on Wages & Timely Payment Protections',
    authorityName: 'Ministry of Labour & Employment, Government of India',
    jurisdiction: 'Central (India)',
    jurisdictionCode: 'IN-CENTRAL',
    effectiveDate: '2020-12-18',
    reviewedAt: '2026-11-15',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://labour.gov.in/',
    summary:
      'Establishes baseline principles for timely wage payment, permissible deductions, minimum wage floors, and written wage slips.',
  },
  'src-central-samadhan': {
    id: 'src-central-samadhan',
    title: 'SAMADHAN Portal — Online Industrial Dispute & Conciliation Filing',
    authorityName: 'Office of the Chief Labour Commissioner (Central)',
    jurisdiction: 'Central (India)',
    jurisdictionCode: 'IN-CENTRAL',
    effectiveDate: '2021-07-01',
    reviewedAt: '2026-11-20',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://samadhan.labour.gov.in/',
    summary:
      'Official portal enabling workers to log wage, termination, and industrial dispute claims with reference tracking.',
  },
  'src-central-osh-dgfasli': {
    id: 'src-central-osh-dgfasli',
    title: 'DGFASLI — Occupational Safety, Machine Guarding & Emergency Exit Standards',
    authorityName: 'Directorate General Factory Advice Service & Labour Institutes',
    jurisdiction: 'Central (India)',
    jurisdictionCode: 'IN-CENTRAL',
    effectiveDate: '2021-04-01',
    reviewedAt: '2026-11-10',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://dgfasli.gov.in/',
    summary:
      'Publishes workplace safety advisories covering machine guards, unobstructed exits, incident reporting, and PPE standards.',
  },
  'src-central-nalsa-aid': {
    id: 'src-central-nalsa-aid',
    title: 'NALSA — Free Legal Aid & Labour Helpdesk Eligibility Framework',
    authorityName: 'National Legal Services Authority (NALSA)',
    jurisdiction: 'Central (India)',
    jurisdictionCode: 'IN-CENTRAL',
    effectiveDate: '2023-01-01',
    reviewedAt: '2026-11-05',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://nalsa.gov.in/',
    summary:
      'Provides free legal services and conciliation support to eligible industrial workmen, women, and economically weaker claimants.',
  },
  'src-mh-mahakamgar': {
    id: 'src-mh-mahakamgar',
    title: 'Maharashtra Labour Department (Mahakamgar) — Shops, Establishments & Wage Redressal',
    authorityName: 'Office of the Commissioner of Labour, Government of Maharashtra',
    jurisdiction: 'Maharashtra (State)',
    jurisdictionCode: 'IN-MH',
    effectiveDate: '2022-05-01',
    reviewedAt: '2026-11-12',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mahakamgar.maharashtra.gov.in/',
    summary:
      'State-level Labour Commissioner resources for Shops & Establishments working hours, overtime rules, and wage delay complaints.',
  },
  'src-dl-labour': {
    id: 'src-dl-labour',
    title: 'Delhi Labour Department — Minimum Wages, Working Hours & Complaint Cell',
    authorityName: 'Office of the Labour Commissioner, Government of NCT of Delhi',
    jurisdiction: 'Delhi NCT (State)',
    jurisdictionCode: 'IN-DL',
    effectiveDate: '2024-04-01',
    reviewedAt: '2026-11-08',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://labour.delhi.gov.in/',
    summary:
      'Publishes Delhi minimum wage notifications, overtime norms, and district labour officer complaint procedures.',
  },
  'src-stale-state-circular': {
    id: 'src-stale-state-circular',
    title: 'Archived State Wage Inspection Circular (Needs Freshness Re-Review)',
    authorityName: 'State Labour Directorate (Historical Archive)',
    jurisdiction: 'Karnataka (State)',
    jurisdictionCode: 'IN-KA',
    effectiveDate: '2022-01-10',
    reviewedAt: '2025-02-01',
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://labour.karnataka.gov.in/',
    summary:
      'Historical inspection circular whose review date exceeds 180 days and is automatically flagged for re-verification before reliance.',
  },
  'src-unverified-forum-tip': {
    id: 'src-unverified-forum-tip',
    title: 'Unverified Social Media Post — "Verbal Ultimatums & Paying Touts"',
    authorityName: 'Community Forum (Unverified)',
    jurisdiction: 'Unverified / Generic',
    jurisdictionCode: 'UNVERIFIED',
    effectiveDate: '2026-06-01',
    reviewedAt: '2026-06-01',
    official: false,
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Example of unverified online advice suggesting undocumented walkouts or paying middlemen. Flagged as unverified and unsafe.',
  },
});

export const LABOUR_RIGHTS_SCENARIOS = Object.freeze({
  'WORKPLACE-MH-GARMENT-01': {
    id: 'WORKPLACE-MH-GARMENT-01',
    synthetic: true,
    availability: 'available',
    jurisdictionCode: 'IN-MH',
    jurisdiction: 'Maharashtra & Central (India)',
    effectiveDate: '2026-11-15',
    title: {
      standard: 'Sahyadri Apparel Unit B — Pune Industrial Estate (Fictional Sample)',
      plain: 'Sahyadri Garment Unit — Maharashtra Sample Workplace',
      i18nKey: 'labourRights.scenarioMhTitle',
    },
    sector: {
      standard: 'Garment Assembly & Warehousing (Synthetic Scenario)',
      plain: 'Clothing Factory & Storage Unit (Fictional Example)',
    },
    summary: {
      standard:
        'A fictional 65-worker apparel packing unit in Maharashtra facing 18-day wage delays, blocked emergency aisles, vague trainee letters, and informal grievance pushback.',
      plain:
        'Practice helping a fictional factory worker handle late pay, blocked fire exits, unclear job papers, and safe complaint notes.',
    },
    baselineMetrics: {
      wageProtection: 42,
      workplaceSafety: 48,
      contractClarity: 40,
      documentationReadiness: 35,
      safeEscalation: 45,
    },
    verifiedSourceIds: [
      'src-mh-mahakamgar',
      'src-central-code-wages',
      'src-central-osh-dgfasli',
      'src-central-samadhan',
      'src-central-nalsa-aid',
    ],
  },
  'WORKPLACE-DL-LOGISTICS-02': {
    id: 'WORKPLACE-DL-LOGISTICS-02',
    synthetic: true,
    availability: 'available',
    jurisdictionCode: 'IN-DL',
    jurisdiction: 'Delhi NCT & Central (India)',
    effectiveDate: '2026-11-08',
    title: {
      standard: 'Yamuna Dispatch & Sorting Hub — Delhi NCT (Fictional Sample)',
      plain: 'Yamuna Delivery Hub — Delhi Sample Workplace',
      i18nKey: 'labourRights.scenarioDlTitle',
    },
    sector: {
      standard: 'Last-Mile Sorting & Night-Shift Logistics (Synthetic Scenario)',
      plain: 'Parcel Delivery & Night Warehouse (Fictional Example)',
    },
    summary: {
      standard:
        'A fictional urban parcel hub in Delhi where riders and sorters encounter unexplained deductions, unguarded conveyor rollers, verbal-only shift terms, and missing acknowledgement slips.',
      plain:
        'Practice handling surprise pay cuts, unsafe warehouse machines, unwritten overtime promises, and writing safe complaints in Delhi.',
    },
    baselineMetrics: {
      wageProtection: 38,
      workplaceSafety: 45,
      contractClarity: 36,
      documentationReadiness: 38,
      safeEscalation: 42,
    },
    verifiedSourceIds: [
      'src-dl-labour',
      'src-central-code-wages',
      'src-central-osh-dgfasli',
      'src-central-samadhan',
      'src-central-nalsa-aid',
    ],
  },
  'WORKPLACE-KA-SITE-03': {
    id: 'WORKPLACE-KA-SITE-03',
    synthetic: true,
    availability: 'unavailable',
    jurisdictionCode: 'IN-KA',
    jurisdiction: 'Karnataka (Pending Verification)',
    effectiveDate: '2025-02-01',
    title: {
      standard: 'Kaveri Civil Works Camp — Karnataka (Unavailable Sample)',
      plain: 'Kaveri Construction Site — Rules Under Review (Unavailable)',
      i18nKey: 'labourRights.scenarioKaTitle',
    },
    sector: {
      standard: 'Construction & Subcontracted Site Work',
      plain: 'Building & Site Labour',
    },
    summary: {
      standard:
        'Demonstrates graceful unavailable-content handling when a jurisdiction reference is stale (>180 days) and awaiting source verification.',
      plain:
        'This sample is paused because its local rule links are older than 180 days and are being checked.',
    },
    unavailableReason: {
      standard:
        'Karnataka-specific wage inspection circulars in this pack were last reviewed over 180 days ago. Rather than guessing current rules, switch to Maharashtra or Delhi NCT verified synthetic scenarios.',
      plain:
        'Local Karnataka rule links need a fresh check. Switch to the Maharashtra or Delhi sample workplace to practise safely.',
    },
    verifiedSourceIds: ['src-stale-state-circular'],
  },
});

export const LABOUR_RIGHTS_LEVELS = [
  {
    id: 'level-wage-delays',
    order: 1,
    domain: 'wage_delays',
    title: {
      standard: 'Stage 1: Delayed Wages & Unexplained Deductions',
      plain: 'Step 1: Late Pay & Surprise Cuts',
      i18nKey: 'labourRights.stage1Title',
    },
    objective: {
      standard:
        'Protect pay records without handing over sensitive IDs, OTPs, or banking credentials.',
      plain:
        'Ask for a clear pay slip in writing and keep your personal IDs and bank PINs safe.',
      i18nKey: 'labourRights.stage1Objective',
    },
    entryNodeId: 'w1-initial',
    nodes: [
      {
        id: 'w1-initial',
        prompt: {
          standard:
            'Payday is 15 days overdue. The contractor claims there is a "payroll audit hold" and refuses to share a written wage slip. Another worker suggests giving the contractor your ATM card or OTP to "speed up verification." What is your safest next step?',
          plain:
            'Your salary is 15 days late. The supervisor gives no pay slip and someone suggests handing over your bank card or OTP. What should you do next?',
        },
        hints: [
          {
            id: 'hint-w1-1',
            text: {
              standard:
                'Legitimate employers never need your ATM PIN, OTP, or original Aadhaar to calculate wages. Written requests and personal shift logs create a clear record.',
              plain:
                'No employer needs your OTP, bank PIN, or original ID to pay wages. Always ask in writing and keep notes of the days you worked.',
            },
          },
        ],
        preferredOptionId: 'w1-opt-written-audit',
        preferredEvidenceSummary: {
          standard:
            'Under the Code on Wages framework and State Labour portals, workers are entitled to transparent wage calculations and wage slips without surrendering personal banking credentials or original IDs.',
          plain:
            'Official labour rules support getting a written pay breakdown while keeping your bank PIN, OTP, and original documents with you.',
        },
        options: [
          {
            id: 'w1-opt-written-audit',
            label: {
              standard:
                'Submit a polite written request for an itemized wage slip, keep a dated photo/copy, and note your shift hours in a personal log',
              plain:
                'Ask in writing for a clear pay slip, keep a copy, and write down all hours you worked',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 14,
              workplaceSafety: 0,
              contractClarity: 6,
              documentationReadiness: 16,
              safeEscalation: 10,
            },
            reasoning: {
              standard:
                'A dated written request establishes a verifiable paper trail while keeping your banking and identity credentials completely protected.',
              plain:
                'Asking politely in writing builds proof of what you are owed and keeps your personal IDs and bank details safe.',
            },
            nextNodeId: 'w1-followup-safe',
            evidenceSourceIds: ['src-central-code-wages', 'src-mh-mahakamgar'],
          },
          {
            id: 'w1-opt-informal-loan',
            label: {
              standard:
                'Accept an undocumented cash "loan" from the supervisor against future pay without any receipt',
              plain:
                'Take unrecorded cash from the supervisor with no paper receipt',
            },
            points: 10,
            outcomeKind: 'partial_caution',
            metricDeltas: {
              wageProtection: -4,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: -2,
            },
            reasoning: {
              standard:
                'Undocumented cash advances can later be exaggerated as arbitrary deductions because neither party has a signed ledger.',
              plain:
                'Taking cash without a receipt makes it hard to prove later how much salary is still unpaid.',
            },
            nextNodeId: 'w1-followup-pressure',
            evidenceSourceIds: ['src-central-code-wages'],
          },
          {
            id: 'w1-opt-share-pin',
            label: {
              standard:
                'Hand over original ID documents and share an OTP so the contractor can "verify" your bank account',
              plain:
                'Give your original ID card or bank OTP to the contractor',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -12,
              workplaceSafety: 0,
              contractClarity: -6,
              documentationReadiness: -12,
              safeEscalation: -10,
            },
            reasoning: {
              standard:
                'Sharing OTPs, PINs, or original IDs exposes you to financial fraud and coercion without solving the wage delay.',
              plain:
                'Never share OTPs or original IDs—this puts your money and identity at serious risk.',
            },
            nextNodeId: 'w1-followup-pressure',
            evidenceSourceIds: ['src-central-code-wages', 'src-central-samadhan'],
          },
        ],
      },
      {
        id: 'w1-followup-safe',
        prompt: {
          standard:
            'Your written request is acknowledged, yet management tells you verbally to "wait another three weeks." How do you preserve your claim safely?',
          plain:
            'They received your note but verbally tell you to wait three more weeks. What is your next safe step?',
        },
        hints: [
          {
            id: 'hint-w1-2',
            text: {
              standard:
                'Follow up in writing confirming the date of the verbal reply and review your state Labour Commissioner or SAMADHAN filing options.',
              plain:
                'Write down the date they told you to wait and check the official Labour Office or SAMADHAN helpline steps.',
            },
          },
        ],
        preferredOptionId: 'w1-safe-notice-labour',
        preferredEvidenceSummary: {
          standard:
            'Recording the delayed-payment timeline and preparing a factual summary for the Labour Commissioner / SAMADHAN keeps statutory timelines intact without escalating conflict on the floor.',
          plain:
            'Noting dates and preparing an official complaint summary protects your right to claim unpaid wages.',
        },
        options: [
          {
            id: 'w1-safe-notice-labour',
            label: {
              standard:
                'Log the verbal refusal date in writing, send a calm follow-up message, and check official State Labour / SAMADHAN timelines',
              plain:
                'Note the date in writing, send a polite reminder, and check the official Labour Department complaint steps',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 14,
              workplaceSafety: 0,
              contractClarity: 4,
              documentationReadiness: 14,
              safeEscalation: 14,
            },
            reasoning: {
              standard:
                'Combining calm written follow-ups with official jurisdiction portals prepares an actionable, non-confrontational claim.',
              plain:
                'Written reminders plus official complaint channels keep your wage record strong and calm.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-samadhan', 'src-dl-labour'],
          },
          {
            id: 'w1-safe-wait-silent',
            label: {
              standard:
                'Wait silently for another month without recording the promise or keeping copies',
              plain:
                'Wait silently without writing down what they promised',
            },
            points: 10,
            outcomeKind: 'partial_caution',
            metricDeltas: {
              wageProtection: -2,
              workplaceSafety: 0,
              contractClarity: -2,
              documentationReadiness: -4,
              safeEscalation: 0,
            },
            reasoning: {
              standard:
                'Waiting without written confirmation blurs timelines and weakens evidence if arrears continue to accumulate.',
              plain:
                'If you do not write down dates and promises, it becomes much harder to prove later.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-code-wages'],
          },
        ],
      },
      {
        id: 'w1-followup-pressure',
        prompt: {
          standard:
            'Without a written slip, payroll now disputes the number of days you worked last month. How do you recover your documentation safely?',
          plain:
            'Because there is no pay slip, payroll says you worked fewer days. How do you fix your records safely?',
        },
        hints: [
          {
            id: 'hint-w1-3',
            text: {
              standard:
                'Reconstruct attendance from gate logs, shift rosters, or co-worker corroboration and immediately revoke any unsafe credential sharing.',
              plain:
                'Use gate entry logs, shift messages, or co-worker notes to rebuild your attendance list.',
            },
          },
        ],
        preferredOptionId: 'w1-recover-log',
        preferredEvidenceSummary: {
          standard:
            'Reconstructing attendance records in writing and using official wage-dispute channels restores documentation readiness without sacrificing statutory remedies.',
          plain:
            'Rebuilding your work-day proof and asking in writing helps recover missing records safely.',
        },
        options: [
          {
            id: 'w1-recover-log',
            label: {
              standard:
                'Compile shift dates from rosters/messages, secure any personal PINs/IDs, and submit a dated attendance reconciliation query',
              plain:
                'List your worked days from rosters or messages, keep your IDs/PINs safe, and ask payroll in writing to review',
            },
            points: 20,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 10,
              workplaceSafety: 0,
              contractClarity: 4,
              documentationReadiness: 14,
              safeEscalation: 10,
            },
            reasoning: {
              standard:
                'Objective shift evidence and dated reconciliation notes help counter disputed attendance records.',
              plain:
                'Writing down dates from rosters and asking politely puts facts back on the record.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-code-wages', 'src-mh-mahakamgar'],
          },
          {
            id: 'w1-recover-quit-verbal',
            label: {
              standard:
                'Walk out immediately in anger without leaving a written wage claim or attendance summary',
              plain:
                'Leave work immediately without writing down your unpaid days',
            },
            points: 5,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -8,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: -6,
            },
            reasoning: {
              standard:
                'Leaving without a written claim or attendance log makes it easier for an employer to allege abandonment and withhold dues.',
              plain:
                'Walking away with no written proof makes recovering unpaid wages much harder.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-samadhan'],
          },
        ],
      },
    ],
  },
  {
    id: 'level-unsafe-conditions',
    order: 2,
    domain: 'unsafe_conditions',
    title: {
      standard: 'Stage 2: Unsafe Equipment & Blocked Emergency Exits',
      plain: 'Step 2: Broken Machine Guards & Blocked Exits',
      i18nKey: 'labourRights.stage2Title',
    },
    objective: {
      standard:
        'Report physical hazards safely, avoid signing injury waivers, and document safety requests.',
      plain:
        'Report dangerous machines or blocked doors safely and never sign blame waivers.',
      i18nKey: 'labourRights.stage2Objective',
    },
    entryNodeId: 'u1-initial',
    nodes: [
      {
        id: 'u1-initial',
        prompt: {
          standard:
            'Pallets stack across the fire exit door and a cutting/conveyor machine guard is broken. The shift lead orders everyone to hit target output anyway. What is the safest next step?',
          plain:
            'Boxes block the fire exit and a machine safety cover is missing. Your shift lead tells you to keep working fast. What should you do?',
        },
        hints: [
          {
            id: 'hint-u1-1',
            text: {
              standard:
                'Operating unguarded machinery or working behind locked/blocked exits creates immediate injury risk. Notify safety supervisors in writing and cite hazard location.',
              plain:
                'Never run a broken machine without its guard. Report the exact hazard to the safety officer in writing.',
            },
          },
        ],
        preferredOptionId: 'u1-opt-report-stop',
        preferredEvidenceSummary: {
          standard:
            'DGFASLI occupational safety standards emphasize unobstructed emergency exits, intact machine guards, and formal hazard reporting prior to operation.',
          plain:
            'Official safety rules require clear exits, working machine guards, and reporting hazards before running equipment.',
        },
        options: [
          {
            id: 'u1-opt-report-stop',
            label: {
              standard:
                'Note the blocked exit and missing guard in the safety log/message to the supervisor and request safe clearance or alternate duty before operating',
              plain:
                'Report the blocked exit and broken cover in writing and ask for safe duty until fixed',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 0,
              workplaceSafety: 18,
              contractClarity: 2,
              documentationReadiness: 12,
              safeEscalation: 10,
            },
            reasoning: {
              standard:
                'Reporting the exact location in writing creates accountability and protects workers from preventable severe injury.',
              plain:
                'Putting the hazard report in writing protects your physical safety and shows you acted responsibly.',
            },
            nextNodeId: 'u1-followup-safety',
            evidenceSourceIds: ['src-central-osh-dgfasli'],
          },
          {
            id: 'u1-opt-verbal-whisper',
            label: {
              standard:
                'Mention it casually in passing while continuing to run the unguarded machine slowly',
              plain:
                'Mention it once out loud and keep running the unsafe machine slowly',
            },
            points: 10,
            outcomeKind: 'partial_caution',
            metricDeltas: {
              wageProtection: 0,
              workplaceSafety: -6,
              contractClarity: 0,
              documentationReadiness: -4,
              safeEscalation: 0,
            },
            reasoning: {
              standard:
                'Casual remarks without a safety log leave workers exposed to injury and leave no record that management was alerted.',
              plain:
                'Running an unguarded machine—even slowly—is still dangerous and leaves no proof you warned anyone.',
            },
            nextNodeId: 'u1-followup-hazard',
            evidenceSourceIds: ['src-central-osh-dgfasli'],
          },
          {
            id: 'u1-opt-work-fast',
            label: {
              standard:
                'Ignore both hazards and rush production to protect your daily quota',
              plain:
                'Ignore the blocked exit and broken guard to finish work faster',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -2,
              workplaceSafety: -16,
              contractClarity: 0,
              documentationReadiness: -6,
              safeEscalation: -6,
            },
            reasoning: {
              standard:
                'Rushing on unguarded machinery behind a blocked exit poses acute life-safety danger.',
              plain:
                'Working fast on broken machines with blocked exits puts everyone in serious physical danger.',
            },
            nextNodeId: 'u1-followup-hazard',
            evidenceSourceIds: ['src-central-osh-dgfasli'],
          },
        ],
      },
      {
        id: 'u1-followup-safety',
        prompt: {
          standard:
            'The supervisor clears the exit pallets but asks you to sign a handwritten note stating you will "accept personal risk" to run the unguarded line for tonight only. How do you respond?',
          plain:
            'They clear the exit boxes, but ask you to sign a paper saying any injury is your own fault tonight. What do you do?',
        },
        hints: [
          {
            id: 'hint-u1-2',
            text: {
              standard:
                'Workers should not sign liability waivers for unsafe equipment; raising the concern collectively with the safety committee or co-workers reduces individual retaliation risk.',
              plain:
                'Do not sign a paper blaming yourself for a broken machine. Raise it together with co-workers or the safety committee.',
            },
          },
        ],
        preferredOptionId: 'u1-safe-collective',
        preferredEvidenceSummary: {
          standard:
            'Employer duty-of-care obligations cannot be signed away via informal worker waivers; collective safety committee escalation and official factory/labour inspection paths protect all shift workers.',
          plain:
            'Employers are responsible for safe machines. Never sign away your safety; involve the safety committee or co-workers.',
        },
        options: [
          {
            id: 'u1-safe-collective',
            label: {
              standard:
                'Politely decline signing any injury waiver, involve co-workers/safety representative, and request safe task reassignment until the guard is fitted',
              plain:
                'Refuse to sign the blame paper, involve co-workers or the safety rep, and ask for safe work until fixed',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 2,
              workplaceSafety: 16,
              contractClarity: 4,
              documentationReadiness: 10,
              safeEscalation: 14,
            },
            reasoning: {
              standard:
                'Collective safety communication lowers individual targeting and blocks coerced liability waivers.',
              plain:
                'Refusing unfair waivers together with co-workers keeps everyone safer from injury and retaliation.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-osh-dgfasli', 'src-mh-mahakamgar'],
          },
          {
            id: 'u1-safe-solo-sign',
            label: {
              standard:
                'Sign the personal-risk waiver quietly to avoid arguing with the shift lead',
              plain:
                'Sign the paper accepting blame so there is no argument',
            },
            points: 10,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: 0,
              workplaceSafety: -10,
              contractClarity: -6,
              documentationReadiness: -4,
              safeEscalation: -6,
            },
            reasoning: {
              standard:
                'Signing an injury waiver places workers under both physical danger and unfair dispute pressure if harm occurs.',
              plain:
                'Signing a blame paper leaves you unsafe and gives management an excuse if someone gets hurt.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-osh-dgfasli'],
          },
        ],
      },
      {
        id: 'u1-followup-hazard',
        prompt: {
          standard:
            'A co-worker experiences a minor scrape near the unguarded roller during the shift. Management asks everyone to "keep quiet." What is the safest action now?',
          plain:
            'A co-worker gets a scrape near the broken machine and the lead tells everyone to stay quiet. What should happen next?',
        },
        hints: [
          {
            id: 'hint-u1-3',
            text: {
              standard:
                'First-aid treatment and accurate near-miss/injury register entries protect both medical care and hazard correction.',
              plain:
                'Make sure the injured worker gets first aid and write down the time, machine, and witnesses.',
            },
          },
        ],
        preferredOptionId: 'u1-recover-incident',
        preferredEvidenceSummary: {
          standard:
            'Timely first aid and formal accident/near-miss logging are foundational under DGFASLI and state factory safety rules.',
          plain:
            'Immediate medical care and writing the incident in the safety log protect workers and force repairs.',
        },
        options: [
          {
            id: 'u1-recover-incident',
            label: {
              standard:
                'Ensure prompt first aid, log the exact machine, time, and witness names in the incident register, and request immediate guard repair',
              plain:
                'Get first aid for your co-worker, write the time and witnesses in the safety log, and request repair',
            },
            points: 20,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 0,
              workplaceSafety: 14,
              contractClarity: 2,
              documentationReadiness: 14,
              safeEscalation: 10,
            },
            reasoning: {
              standard:
                'Recording near-misses and injuries ensures medical care and creates a factual safety record for inspection.',
              plain:
                'Medical care and an honest safety entry help prevent a worse accident tomorrow.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-osh-dgfasli', 'src-dl-labour'],
          },
          {
            id: 'u1-recover-hide',
            label: {
              standard:
                'Agree to omit the incident from the safety register to keep shift metrics clean',
              plain:
                'Hide the injury from the safety register so numbers look good',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: 0,
              workplaceSafety: -14,
              contractClarity: 0,
              documentationReadiness: -12,
              safeEscalation: -8,
            },
            reasoning: {
              standard:
                'Suppressing incident reports leaves the hazard unfixed and deprives injured workers of medical/compensation records.',
              plain:
                'Hiding injuries leaves broken machines unfixed and removes proof if medical care is needed.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-osh-dgfasli'],
          },
        ],
      },
    ],
  },
  {
    id: 'level-contract-ambiguity',
    order: 3,
    domain: 'contract_ambiguity',
    title: {
      standard: 'Stage 3: Ambiguous Contracts & Verbal Overtime Terms',
      plain: 'Step 3: Unclear Job Letters & Overtime Promises',
      i18nKey: 'labourRights.stage3Title',
    },
    objective: {
      standard:
        'Verify written wages, working hours, and overtime terms before signing blank or one-sided sheets.',
      plain:
        'Read your job letter carefully, fill in blank pay lines, and keep your own signed copy.',
      i18nKey: 'labourRights.stage3Objective',
    },
    entryNodeId: 'c1-initial',
    nodes: [
      {
        id: 'c1-initial',
        prompt: {
          standard:
            'HR hands you a two-page "trainee agreement" with blank wage rows, mandatory 12-hour shifts, and a clause stating "overtime is at supervisor discretion." They ask you to sign right now without taking a copy. What is the safest next step?',
          plain:
            'HR gives you a job paper with blank pay spaces and says overtime is "up to the boss." They want a signature now with no copy for you. What do you do?',
        },
        hints: [
          {
            id: 'hint-c1-1',
            text: {
              standard:
                'Never sign blank wage fields or surrender your copy of an appointment letter. Compare stated rates with published state minimum wage notifications.',
              plain:
                'Ask for time to read, get the wage amount written in, and check it against your state minimum wage list.',
            },
          },
        ],
        preferredOptionId: 'c1-opt-review-copy',
        preferredEvidenceSummary: {
          standard:
            'State Shops & Establishments rules and minimum-wage notifications require clear working hours, defined wage rates, and written employment terms rather than blank rows.',
          plain:
            'Labour rules require written wage rates and clear shift hours—not blank lines or vague verbal promises.',
        },
        options: [
          {
            id: 'c1-opt-review-copy',
            label: {
              standard:
                'Request time to read, ask HR to fill in exact wage rate, standard hours, and statutory deductions, and verify against state minimum wages',
              plain:
                'Ask to read it first, fill in the exact pay and hours, and check state minimum wage rates',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 10,
              workplaceSafety: 2,
              contractClarity: 18,
              documentationReadiness: 12,
              safeEscalation: 8,
            },
            reasoning: {
              standard:
                'Filling blank wage fields and checking official minimum wage rates prevents hidden underpayment.',
              plain:
                'Getting pay and hours written clearly before signing protects you from surprise cuts.',
            },
            nextNodeId: 'c1-followup-terms',
            evidenceSourceIds: ['src-mh-mahakamgar', 'src-dl-labour', 'src-central-code-wages'],
          },
          {
            id: 'c1-opt-verbal-ok',
            label: {
              standard:
                'Sign with blank rows based on a verbal promise that "extra pay will be adjusted in cash"',
              plain:
                'Sign the blank paper because they promise extra cash later',
            },
            points: 10,
            outcomeKind: 'partial_caution',
            metricDeltas: {
              wageProtection: -6,
              workplaceSafety: 0,
              contractClarity: -10,
              documentationReadiness: -6,
              safeEscalation: -2,
            },
            reasoning: {
              standard:
                'Verbal promises are difficult to prove when payroll later relies solely on the signed sheet.',
              plain:
                'Spoken promises are easy to deny later if the signed paper has blank spaces.',
            },
            nextNodeId: 'c1-followup-dispute',
            evidenceSourceIds: ['src-central-code-wages'],
          },
          {
            id: 'c1-opt-sign-blank',
            label: {
              standard:
                'Sign immediately without reading because "everyone signs this form"',
              plain:
                'Sign right away without reading because everyone else did',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -10,
              workplaceSafety: -2,
              contractClarity: -14,
              documentationReadiness: -10,
              safeEscalation: -6,
            },
            reasoning: {
              standard:
                'Signing blank or ambiguous clauses exposes workers to arbitrary shift lengths and uncompensated overtime.',
              plain:
                'Signing blank papers can lock you into long shifts with lower pay than legal minimums.',
            },
            nextNodeId: 'c1-followup-dispute',
            evidenceSourceIds: ['src-central-code-wages'],
          },
        ],
      },
      {
        id: 'c1-followup-terms',
        prompt: {
          standard:
            'HR fills in the monthly base wage, yet overtime wording still reads "discretionary." How do you close this ambiguity before onboarding?',
          plain:
            'HR writes your base pay, but overtime still says "discretionary." What is your safest step next?',
        },
        hints: [
          {
            id: 'hint-c1-2',
            text: {
              standard:
                'Ask for written confirmation of standard shift hours, weekly off, and overtime calculation, and retain a signed copy or photo.',
              plain:
                'Ask for clear shift hours, weekly rest day, and overtime rate in writing, and keep a copy.',
            },
          },
        ],
        preferredOptionId: 'c1-safe-clarify-ot',
        preferredEvidenceSummary: {
          standard:
            'Written specification of normal working hours, weekly rest, and statutory overtime protects workers against unpaid extra shifts.',
          plain:
            'Having standard hours and overtime rates written down—and keeping your copy—prevents unpaid extra work.',
        },
        options: [
          {
            id: 'c1-safe-clarify-ot',
            label: {
              standard:
                'Request written clarification of standard hours, weekly rest day, and statutory overtime rate, and retain your own signed copy',
              plain:
                'Ask in writing for clear daily hours, weekly off, and overtime rate, and keep your own copy',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 10,
              workplaceSafety: 2,
              contractClarity: 16,
              documentationReadiness: 12,
              safeEscalation: 8,
            },
            reasoning: {
              standard:
                'A personal copy with unambiguous hours and overtime rules eliminates guesswork during future pay reviews.',
              plain:
                'Your own clear copy makes sure overtime and rest days are respected.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-mh-mahakamgar', 'src-dl-labour'],
          },
          {
            id: 'c1-safe-accept-vague',
            label: {
              standard:
                'Accept the vague wording and leave the only signed copy in the HR folder',
              plain:
                'Accept the unclear wording and do not keep a copy for yourself',
            },
            points: 10,
            outcomeKind: 'partial_caution',
            metricDeltas: {
              wageProtection: -2,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: 0,
            },
            reasoning: {
              standard:
                'Leaving the sole copy with HR makes verifying agreed hours difficult if a dispute arises later.',
              plain:
                'Without your own copy, you cannot easily check what you agreed to.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-code-wages'],
          },
        ],
      },
      {
        id: 'c1-followup-dispute',
        prompt: {
          standard:
            'Two months in, overtime hours go unpaid and you do not have a copy of your onboarding sheet. What is the safest way to rebuild clarity?',
          plain:
            'Two months later, overtime pay is missing and you have no copy of your job paper. How do you fix this safely?',
        },
        hints: [
          {
            id: 'hint-c1-3',
            text: {
              standard:
                'Request a copy of your employment letter in writing and maintain a dated personal shift diary alongside gate/roster logs.',
              plain:
                'Ask HR in writing for a copy of your letter and write down your daily entry and exit times.',
            },
          },
        ],
        preferredOptionId: 'c1-recover-written-copy',
        preferredEvidenceSummary: {
          standard:
            'Requesting employment records in writing and keeping contemporaneous daily time logs builds factual evidence for labour conciliation.',
          plain:
            'Asking for your paper in writing and tracking daily hours helps prove overtime fairly.',
        },
        options: [
          {
            id: 'c1-recover-written-copy',
            label: {
              standard:
                'Request a duplicate copy of your appointment record in writing and maintain a daily clock-in/clock-out work diary',
              plain:
                'Ask HR in writing for a copy of your job paper and keep a daily diary of your start and end times',
            },
            points: 20,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 8,
              workplaceSafety: 0,
              contractClarity: 12,
              documentationReadiness: 14,
              safeEscalation: 8,
            },
            reasoning: {
              standard:
                'Combining a written record request with a contemporaneous shift diary establishes reliable facts.',
              plain:
                'A written request plus your daily time notes creates solid proof.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-code-wages', 'src-central-samadhan'],
          },
          {
            id: 'c1-recover-social-rant',
            label: {
              standard:
                'Post unverified allegations naming individual co-workers on social media instead of gathering factual records',
              plain:
                'Post angry messages naming co-workers online instead of keeping work records',
            },
            points: 5,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -4,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: -10,
            },
            reasoning: {
              standard:
                'Public personal attacks do not prove overtime hours and can increase retaliation or defamation risk.',
              plain:
                'Posting angry accusations online does not prove your hours and can cause extra trouble.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-unverified-forum-tip'],
          },
        ],
      },
    ],
  },
  {
    id: 'level-grievance-documentation',
    order: 4,
    domain: 'grievance_documentation',
    title: {
      standard: 'Stage 4: Grievance Documentation & Safe Escalation',
      plain: 'Step 4: Organizing Proof & Filing Safely',
      i18nKey: 'labourRights.stage4Title',
    },
    objective: {
      standard:
        'Assemble a privacy-safe factual chronology and use verified official redressal or free legal aid channels.',
      plain:
        'Put your facts and dates in order without oversharing private IDs, and use official help desks.',
      i18nKey: 'labourRights.stage4Objective',
    },
    entryNodeId: 'g1-initial',
    nodes: [
      {
        id: 'g1-initial',
        prompt: {
          standard:
            'You are preparing a grievance summary covering delayed wages, safety logs, and contract requests. Someone in a chat group urges you to post raw photos of your Aadhaar, bank passbook, and follow an unverified online post telling workers to ignore official conciliation dates. What is the safest step?',
          plain:
            'You are getting your complaint notes ready. A chat group says to upload your full Aadhaar/bank photos and follow an unverified tip to ignore official meeting dates. What should you do?',
        },
        hints: [
          {
            id: 'hint-g1-1',
            text: {
              standard:
                'Keep a clean dated timeline (dates, amounts, safety notes, written requests). Mask unnecessary digits on shared copies and never share OTPs or raw ID photos in public chats.',
              plain:
                'Write a simple timeline of dates and events. Never post Aadhaar/bank photos in public groups, and ignore unverified tips.',
            },
          },
        ],
        preferredOptionId: 'g1-opt-factual-chronology',
        preferredEvidenceSummary: {
          standard:
            'SAMADHAN and NALSA guidance favor concise, dated factual chronologies and official conciliation attendance while protecting workers from identity exposure.',
          plain:
            'Official portals and free legal aid clinics work best with clear dates and facts—never public sharing of private IDs.',
        },
        options: [
          {
            id: 'g1-opt-factual-chronology',
            label: {
              standard:
                'Build a dated factual timeline with copies of written requests and redacted reference sheets, keeping original IDs and bank PINs private',
              plain:
                'Make a clear list of dates, owed pay, and copies of written notes while keeping original IDs and bank details private',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 8,
              workplaceSafety: 4,
              contractClarity: 6,
              documentationReadiness: 18,
              safeEscalation: 14,
            },
            reasoning: {
              standard:
                'A structured, privacy-respecting timeline helps labour officers and legal aid clinics review facts rapidly without exposing sensitive PII.',
              plain:
                'A neat date-by-date summary gives officials exact facts while keeping your private documents safe.',
            },
            nextNodeId: 'g1-followup-escalate',
            evidenceSourceIds: ['src-central-samadhan', 'src-central-nalsa-aid'],
          },
          {
            id: 'g1-opt-unverified-tip',
            label: {
              standard:
                'Follow the unverified forum post advising workers to ignore written conciliation notices and rely on verbal ultimatums',
              plain:
                'Follow the unverified online tip to skip official notices and use only spoken threats',
            },
            points: 5,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -6,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: -12,
            },
            reasoning: {
              standard:
                'Ignoring official conciliation dates or relying on unverified forum rumours can forfeit procedural protections.',
              plain:
                'Unverified online tips can make you miss official deadlines and hurt your case.',
            },
            nextNodeId: 'g1-followup-escalate',
            evidenceSourceIds: ['src-unverified-forum-tip', 'src-central-samadhan'],
          },
          {
            id: 'g1-opt-upload-originals',
            label: {
              standard:
                'Upload unredacted Aadhaar, bank passbook photos, and personal contact lists into an open chat group',
              plain:
                'Post full Aadhaar and bank passbook photos in a public chat group',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -8,
              workplaceSafety: 0,
              contractClarity: 0,
              documentationReadiness: -12,
              safeEscalation: -10,
            },
            reasoning: {
              standard:
                'Broadcasting unredacted identity and banking images creates severe privacy and fraud exposure.',
              plain:
                'Sharing private ID and bank photos in group chats puts you at high risk of fraud.',
            },
            nextNodeId: 'g1-followup-escalate',
            evidenceSourceIds: ['src-central-nalsa-aid'],
          },
        ],
      },
      {
        id: 'g1-followup-escalate',
        prompt: {
          standard:
            'Your factual timeline is ready. An unauthorized middleman offers to "fix" the dispute for a cash fee, while the official Labour Department portal and District Legal Services Authority (NALSA) desk are also listed. How do you submit safely?',
          plain:
            'Your complaint notes are ready. A middleman asks for cash to "fix it," while official Labour Office portals and NALSA free legal aid are available. Which path is safe?',
        },
        hints: [
          {
            id: 'hint-g1-2',
            text: {
              standard:
                'Always use official government portals (State Labour Commissioner / SAMADHAN) or NALSA legal aid clinics and save your official complaint acknowledgement number.',
              plain:
                'Use official Labour portals or free NALSA legal aid desks—never pay cash touts—and save your receipt number.',
            },
          },
        ],
        preferredOptionId: 'g1-safe-official-channel',
        preferredEvidenceSummary: {
          standard:
            'Official Labour Commissioner portals, SAMADHAN, and NALSA free legal aid desks provide traceable acknowledgement numbers with zero unauthorized middleman fees.',
          plain:
            'Official portals and NALSA free legal aid give you a real tracking number without paying middlemen.',
        },
        options: [
          {
            id: 'g1-safe-official-channel',
            label: {
              standard:
                'Submit through the official State Labour / SAMADHAN portal or seek guidance at a NALSA free legal aid desk, and save the acknowledgement number',
              plain:
                'Use the official Labour portal or free NALSA legal aid desk and keep your complaint reference number',
            },
            points: 25,
            outcomeKind: 'safe_preferred',
            metricDeltas: {
              wageProtection: 10,
              workplaceSafety: 4,
              contractClarity: 6,
              documentationReadiness: 10,
              safeEscalation: 16,
            },
            reasoning: {
              standard:
                'Official filing produces a verifiable docket number and connects workers with statutory conciliation and free legal aid.',
              plain:
                'Official portals give you a real case number and safe legal support without middleman fees.',
            },
            nextNodeId: null,
            evidenceSourceIds: [
              'src-central-samadhan',
              'src-central-nalsa-aid',
              'src-mh-mahakamgar',
              'src-dl-labour',
            ],
          },
          {
            id: 'g1-safe-pay-middleman',
            label: {
              standard:
                'Pay cash to an unauthorized tout who promises a guaranteed settlement without an official receipt',
              plain:
                'Pay cash to a middleman who gives no official receipt',
            },
            points: 0,
            outcomeKind: 'retaliation_or_evidence_risk',
            metricDeltas: {
              wageProtection: -12,
              workplaceSafety: 0,
              contractClarity: -4,
              documentationReadiness: -8,
              safeEscalation: -14,
            },
            reasoning: {
              standard:
                'Unauthorized middlemen offer no legal authority, provide no verifiable filing number, and drain worker wages.',
              plain:
                'Paying middlemen without receipts wastes your money and gives you no official complaint record.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['src-central-nalsa-aid'],
          },
        ],
      },
    ],
  },
];

export const LABOUR_RIGHTS_SCENARIO_PACK = {
  id: 'labour-rights-workplace-v1',
  schemaVersion: LABOUR_RIGHTS_SCHEMA_VERSION,
  dataVersion: LABOUR_RIGHTS_DATA_VERSION,
  syntheticOnly: true,
  educationalDisclaimer: {
    standard:
      'Fictional workplace scenarios for educational practice only—not legal advice. Official links are jurisdiction-tagged and dated; stale or unverified references are explicitly flagged.',
    plain:
      'These are pretend workplace stories for learning only—not legal advice. Never enter real Aadhaar, bank, or password details.',
    i18nKey: 'labourRights.educationalDisclaimer',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    hintPenaltyPoints: 0,
    totalStages: 4,
  },
  sources: LABOUR_RIGHTS_SOURCES,
  scenarios: LABOUR_RIGHTS_SCENARIOS,
  levels: LABOUR_RIGHTS_LEVELS,
};
