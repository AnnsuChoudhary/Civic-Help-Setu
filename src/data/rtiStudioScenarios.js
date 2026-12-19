/**
 * @file rtiStudioScenarios.js
 * @description Synthetic, reviewed scenario pack for RTI Request Design Studio (#3550).
 *
 * Every department, ward, register ID, work order, and officer designation is fictional
 * for practice. Legal guidance references official Right to Information Act, 2005
 * provisions and DoPT circulars, while explicitly flagging stale or unverified items.
 */

import { RTI_STUDIO_SCHEMA_VERSION } from './rtiStudioSchema.js';

export const RTI_STUDIO_SCENARIO_PACK = {
  schemaVersion: RTI_STUDIO_SCHEMA_VERSION,
  id: 'rti-request-design-studio-pack',
  dataVersion: '2026.12.19-r1',
  reviewedAt: '2026-12-19',
  isSynthetic: true,
  syntheticNotice: {
    standard:
      'SYNTHETIC PRACTICE DATA: All departments (e.g., Suryapur Municipal Board, Narmadapur School Works Cell), registers, and case IDs are fictional learning scenarios. Never enter real Aadhaar numbers, bank details, passwords, OTPs, or personal case files.',
    plain:
      'PRACTICE DATA ONLY: All offices and files shown here are made up for learning. Never type real Aadhaar numbers, bank details, OTPs, or passwords.',
  },
  practiceMode: 'untimed',
  nonInferenceNotice: {
    standard:
      'No Legal, Eligibility, or Outcome Inference: Practice scores reflect record-framing choices inside fictional puzzles only. They never predict real-world RTI approval, citizen eligibility, credibility, or legal outcomes.',
    plain:
      'Practice Only: Your score only shows how you did in this learning game. It does not predict real RTI results, eligibility, or legal outcomes.',
  },
  sources: {
    rti_act_sec_2f_2j: {
      id: 'rti_act_sec_2f_2j',
      title: 'Right to Information Act, 2005 — Sections 2(f) & 2(j) (Existing Material Records & Inspection)',
      jurisdiction: 'Republic of India (Central)',
      effectiveDate: '2005-10-12',
      reviewedAt: '2026-12-15',
      url: 'https://rti.gov.in/rti-act.pdf',
      isUnverified: false,
      notes:
        'Defines "information" as material in any form already held by or under the control of a public authority, including inspection of work, documents, records, and certified samples.',
    },
    rti_act_sec_6_1_6_3: {
      id: 'rti_act_sec_6_1_6_3',
      title: 'Right to Information Act, 2005 — Sections 6(1) & 6(3) (Filing & Custodian Transfer)',
      jurisdiction: 'Republic of India (Central)',
      effectiveDate: '2005-10-12',
      reviewedAt: '2026-12-15',
      url: 'https://rti.gov.in/rti-act.pdf',
      isUnverified: false,
      notes:
        'Requires addressing the Public Information Officer (PIO) holding the record; Section 6(3) directs transfer within 5 days when another public authority holds the subject matter.',
    },
    rti_act_sec_7_9_10: {
      id: 'rti_act_sec_7_9_10',
      title: 'Right to Information Act, 2005 — Sections 7(9), 8(1)(j) & 10 (Proportionality, Privacy & Severability)',
      jurisdiction: 'Republic of India (Central)',
      effectiveDate: '2005-10-12',
      reviewedAt: '2026-12-15',
      url: 'https://rti.gov.in/rti-act.pdf',
      isUnverified: false,
      notes:
        'Protects against disproportionate diversion of resources (Sec 7(9)), guards personal privacy unless larger public interest justifies disclosure (Sec 8(1)(j)), and allows severed non-exempt extracts (Sec 10).',
    },
    dopt_om_concise_rti: {
      id: 'dopt_om_concise_rti',
      title: 'DoPT Guide on Right to Information Act, 2005 (No Explanation Creation / Point-Wise Records)',
      jurisdiction: 'Republic of India (DoPT Guidance)',
      effectiveDate: '2013-11-28',
      reviewedAt: '2026-12-10',
      url: 'https://dopt.gov.in/sites/default/files/RTI_Guide_2013.pdf',
      isUnverified: false,
      notes:
        'Clarifies that the PIO is not required to create information, interpret records, solve problems, or answer open-ended "why" questions not recorded on file.',
    },
    state_portal_legacy_circular: {
      id: 'state_portal_legacy_circular',
      title: 'Archived State Municipal RTI Fee & Register Indexing Circular (2024 Snapshot)',
      jurisdiction: 'Synthetic State Reference (Needs Fresh Review)',
      effectiveDate: '2024-03-01',
      reviewedAt: '2025-11-15',
      url: 'https://rti.gov.in/circulars/legacy-snapshot',
      isUnverified: false,
      notes:
        'Flagged as stale (>180 days since last review). Fee structures and ward register indexing codes may have been updated.',
    },
    community_blog_rti_draft_tip: {
      id: 'community_blog_rti_draft_tip',
      title: 'Unverified Forum Post: "Always ask 25 why-questions in one RTI to force action"',
      jurisdiction: 'Unverified Community Commentary',
      effectiveDate: '2026-06-01',
      reviewedAt: '2026-12-18',
      url: 'https://example.org/community-rti-post',
      isUnverified: true,
      notes:
        'Flagged as unverified material. Asking speculative "why" questions or bundling unrelated demands often triggers rejection under Section 2(f) or 7(9).',
    },
  },
  scoringRubric: {
    maxScorePerDecision: 25,
    bands: [
      {
        id: 'record_architect',
        minRatio: 0.85,
        title: 'Sharp Record Framer',
        description:
          'You consistently framed narrow, verifiable record requests, routed to the right custodian, and avoided asking authorities to invent explanations.',
      },
      {
        id: 'steady_practitioner',
        minRatio: 0.55,
        title: 'Steady RTI Practice',
        description:
          'You spotted several key record anchors and custodian clues, with room to tighten time ranges or sever personal identifiers.',
      },
      {
        id: 'learning_explorer',
        minRatio: 0,
        title: 'Building Core Habits',
        description:
          'Use the reasoning notes and file-room clues to practise converting broad "why" complaints into specific existing registers and inspection requests.',
      },
    ],
  },
  levels: [
    {
      id: 'level-1-records-vs-explanations',
      skillTag: 'record_framing',
      title: {
        standard: 'Level 1: Ask for Existing Records, Not Explanations',
        plain: 'Level 1: Ask for Real Files, Not "Why" Answers',
        i18nKey: 'rtiStudio.level1Title',
      },
      summary: {
        standard:
          'A newly paved lane in Fictional Ward 14 developed potholes after two weeks. Transform an angry "Why did you let this happen?" draft into material records held under Section 2(f).',
        plain:
          'A new road in Ward 14 broke in two weeks. Change a "Why did this happen?" question into a request for real files that already exist.',
      },
      syntheticDepartment: 'Suryapur Municipal Water & Drain Board — Works Division II (Fictional)',
      maxScore: 50,
      startNodeId: 'l1_n1_frame_material_record',
      initialDraft: {
        custodian: 'PIO, Works Division II — Suryapur Municipal Board (Fictional)',
        recordTypes: ['Pending: select existing record types'],
        timeWindow: 'FY 2025-26 (Ward 14 Lane B)',
        scopeNote: 'Work Order #SMP-WO-2025-118',
        severabilityNote: 'Standard public works records only',
        readinessChecks: {
          recordSeeking: false,
          noExplanationDemand: false,
          boundedScope: true,
          custodianMatched: true,
          piiSafe: true,
        },
      },
      nodes: {
        l1_n1_frame_material_record: {
          id: 'l1_n1_frame_material_record',
          stepLabel: 'Step 1 of 2 • Convert Complaint to Existing Records',
          prompt: {
            standard:
              'Which request asks for existing material records under Section 2(f) instead of asking the PIO to write an explanation?',
            plain:
              'Which choice asks for real files that already exist instead of asking the officer to write an explanation?',
          },
          rawCitizenQuery: {
            standard:
              '"Why did Ward 14 Lane B break within 14 days? Explain which officer was negligent and justify the contractor payment."',
            plain:
              '"Why did the Ward 14 road break in 14 days? Tell me who is to blame."',
          },
          departmentContext:
            'Works Division II keeps a physical Measurement Book (MB-42), signed work order, bitumen core-test lab sheets, and engineer site inspection memos for Work Order #SMP-WO-2025-118.',
          clues: [
            {
              id: 'l1_clue_mb42',
              title: 'File-Room Clue: Measurement Book MB-42',
              detail:
                'Junior Engineers record exact layer thickness and work completion dates in MB-42 before any contractor bill is cleared.',
            },
            {
              id: 'l1_clue_lab',
              title: 'File-Room Clue: Material Quality Lab Register',
              detail:
                'Core-sample test reports from the municipal materials lab are filed alongside each road work bill.',
            },
          ],
          hints: [
            {
              id: 'l1_n1_h1',
              text: {
                standard:
                  'Under Section 2(f) and DoPT guidance, a PIO only supplies records already on file—not new justifications or blame assessments.',
                plain:
                  'An officer only has to share files that already exist, not write a new story explaining why something went wrong.',
              },
            },
            {
              id: 'l1_n1_h2',
              text: {
                standard:
                  'Check the File-Room Clues: Measurement Book MB-42 and quality lab test sheets actually exist in the division file.',
                plain:
                  'Look at the clues: Measurement Book MB-42 and lab test sheets are real files you can ask for.',
              },
            },
          ],
          options: [
            {
              id: 'l1_n1_opt_records',
              label: {
                standard:
                  'Request certified copies of Work Order #SMP-WO-2025-118, Measurement Book MB-42 pages for Ward 14 Lane B, and material core-test reports on file.',
                plain:
                  'Ask for copies of Work Order #SMP-WO-2025-118, Measurement Book MB-42 pages for Ward 14, and road material lab test reports.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Strong framing. Work orders, measurement book entries, and lab test sheets are pre-existing material records held by Works Division II under Section 2(f).',
                plain:
                  'Great choice! Work orders, measurement books, and lab reports are real files already kept by the office.',
              },
              evidence: {
                standard:
                  'RTI Act Sec. 2(f) covers records, memos, and reports held in material form; DoPT guide confirms factual documents cannot be refused as "opinions".',
                plain:
                  'RTI rules say you can ask for any existing paper or digital file kept by the office.',
              },
              sourceIds: ['rti_act_sec_2f_2j', 'dopt_om_concise_rti'],
              draftPatch: {
                recordTypes: [
                  'Certified copy of Work Order #SMP-WO-2025-118',
                  'Relevant pages of Measurement Book MB-42',
                  'Material core-test lab reports on file',
                ],
                readinessChecks: {
                  recordSeeking: true,
                  noExplanationDemand: true,
                },
              },
              nextNodeId: 'l1_n2_followup_inspection',
            },
            {
              id: 'l1_n1_opt_why_essay',
              label: {
                standard:
                  'Ask the PIO to explain why the contractor used poor material and confirm whether the engineer acted negligently.',
                plain:
                  'Ask the officer to explain why bad material was used and admit if the engineer was careless.',
              },
              outcomeType: 'asks_explanation',
              scoreDelta: 5,
              reasoning: {
                standard:
                  'This asks the PIO to generate an explanation and legal opinion of negligence rather than supplying an existing document.',
                plain:
                  'This asks the officer to write a new explanation and decide blame, which is not an existing file.',
              },
              evidence: {
                standard:
                  'DoPT guidance clarifies that "why" questions requiring fresh reasoning or opinion fall outside Section 2(f) unless already recorded in an inspection memo.',
                plain:
                  'Officers do not have to answer open "why" questions unless those reasons are already written in a saved report.',
              },
              sourceIds: ['dopt_om_concise_rti', 'rti_act_sec_2f_2j'],
              draftPatch: {
                recordTypes: ['Blocked draft: open-ended "why" explanation request'],
                readinessChecks: {
                  recordSeeking: false,
                  noExplanationDemand: false,
                },
              },
              nextNodeId: 'l1_n2_reframe_memo',
            },
            {
              id: 'l1_n1_opt_blog_25_questions',
              label: {
                standard:
                  'Submit 25 broad "why" and "justify your decision" questions copied from an unverified forum template.',
                plain:
                  'Send 25 broad "why" questions copied from an unverified online post.',
              },
              outcomeType: 'bundle_overload',
              scoreDelta: 0,
              reasoning: {
                standard:
                  'Relying on unverified forum advice to flood an office with 25 argumentative "why" questions invites rejection under Sections 2(f) and 7(9).',
                plain:
                  'Sending 25 broad "why" questions from an unverified post is likely to be rejected.',
              },
              evidence: {
                standard:
                  'Unverified forum posts are flagged in provenance; DoPT guidance recommends crisp, record-specific points.',
                plain:
                  'Unverified online tips can cause rejection; short, file-specific points work best.',
              },
              sourceIds: ['community_blog_rti_draft_tip', 'dopt_om_concise_rti'],
              draftPatch: {
                recordTypes: ['Blocked draft: 25 unverified "why" questions'],
                readinessChecks: {
                  recordSeeking: false,
                  noExplanationDemand: false,
                },
              },
              nextNodeId: 'l1_n2_reframe_memo',
            },
          ],
        },
        l1_n2_followup_inspection: {
          id: 'l1_n2_followup_inspection',
          stepLabel: 'Step 2 of 2 • Capture Recorded Findings on File',
          prompt: {
            standard:
              'You also want to know if any officer flagged defects after the road broke. How do you ask for that without demanding a new opinion?',
            plain:
              'You also want to know if an officer wrote down any road defects. How do you ask for that without asking for a new opinion?',
          },
          rawCitizenQuery: {
            standard: '"Do you think the road failed inspection, and what will you do next?"',
            plain: '"Do you think the road failed, and what is your plan?"',
          },
          departmentContext:
            'Any post-completion site visit generates a dated Site Inspection Note or Defect Liability Notice in the Work Order file.',
          clues: [
            {
              id: 'l1_clue_defect_notice',
              title: 'File-Room Clue: Defect Liability Correspondence',
              detail:
                'If a defect notice was sent to the contractor, a dated office copy and dispatch number sit in the Work Order folder.',
            },
          ],
          hints: [
            {
              id: 'l1_n2_h1',
              text: {
                standard:
                  'Instead of asking "Do you think it failed?", ask for dated inspection memos and any defect notice actually issued.',
                plain:
                  'Ask for copies of any signed inspection notes or defect notices already sent.',
              },
            },
          ],
          options: [
            {
              id: 'l1_n2_opt_inspection_memos',
              label: {
                standard:
                  'Request copies of any site inspection notes, defect-liability notices issued to the contractor, and file notings recorded between completion and today.',
                plain:
                  'Ask for copies of any site inspection notes or defect notices already sent to the contractor since the road finished.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Excellent. File notings, site inspection memos, and issued defect notices are verifiable records in existence.',
                plain:
                  'Great! Inspection notes and defect notices are real dated files.',
              },
              evidence: {
                standard:
                  'Section 2(f) explicitly includes "file notings", "memos", and "orders" held by a public authority.',
                plain:
                  'RTI law explicitly covers file notes, memos, and notices held by the office.',
              },
              sourceIds: ['rti_act_sec_2f_2j'],
              draftPatch: {
                recordTypes: [
                  'Certified copy of Work Order #SMP-WO-2025-118',
                  'Measurement Book MB-42 pages (Ward 14 Lane B)',
                  'Material core-test lab reports',
                  'Post-completion inspection notes & defect notices on file',
                ],
                readinessChecks: {
                  recordSeeking: true,
                  noExplanationDemand: true,
                },
              },
              completesLevel: true,
            },
            {
              id: 'l1_n2_opt_hypothetical',
              label: {
                standard:
                  'Ask the engineer to write a fresh technical assessment predicting how long the remaining road will last.',
                plain:
                  'Ask the engineer to write a new guess about how long the road will last.',
              },
              outcomeType: 'asks_explanation',
              scoreDelta: 5,
              reasoning: {
                standard:
                  'Future predictions or freshly authored technical essays do not exist in the file until recorded.',
                plain:
                  'Offices do not have to write new guesses or future predictions under RTI.',
              },
              evidence: {
                standard:
                  'Under Section 2(f) & DoPT guidance, RTI grants access to existing records, not newly commissioned forecasts.',
                plain:
                  'RTI only covers records already written down, not new predictions.',
              },
              sourceIds: ['dopt_om_concise_rti'],
              draftPatch: {
                readinessChecks: {
                  noExplanationDemand: false,
                },
              },
              completesLevel: true,
            },
          ],
        },
        l1_n2_reframe_memo: {
          id: 'l1_n2_reframe_memo',
          stepLabel: 'Step 2 of 2 • Repair the Rejected Draft',
          prompt: {
            standard:
              'Your initial draft risked refusal because it asked for explanations. How do you repair it to seek existing records?',
            plain:
              'Your first draft asked for explanations instead of files. How do you fix it?',
          },
          rawCitizenQuery: {
            standard: '"Fix the Ward 14 road query so the PIO cannot reject it as an explanation request."',
            plain: '"Fix the draft so it only asks for existing files."',
          },
          departmentContext:
            'Works Division II holds the signed Measurement Book, lab test sheets, and any defect-liability correspondence.',
          clues: [
            {
              id: 'l1_clue_repair',
              title: 'Repair Clue: Anchor to Named Registers',
              detail:
                'Naming the Work Order ID (#SMP-WO-2025-118) and specific registers (MB-42, inspection memos) makes the record identifiable.',
            },
          ],
          hints: [
            {
              id: 'l1_n2_rep_h1',
              text: {
                standard:
                  'Replace "why" and "justify" with "provide certified copy of [named report / inspection memo / register]".',
                plain:
                  'Replace "why" with "give me a copy of [named report or register]".',
              },
            },
          ],
          options: [
            {
              id: 'l1_n2_rep_opt_fix',
              label: {
                standard:
                  'Rewrite the request to ask for Measurement Book MB-42 extracts, core-test lab reports, and any recorded inspection memos for #SMP-WO-2025-118.',
                plain:
                  'Rewrite it to ask for Measurement Book MB-42 pages, lab test reports, and signed inspection notes for #SMP-WO-2025-118.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 20,
              reasoning: {
                standard:
                  'Clean recovery. Grounding the request in named records lets the PIO locate and supply copies without inventing opinions.',
                plain:
                  'Good fix! Asking for named files lets the office find and share them.',
              },
              evidence: {
                standard:
                  'Section 2(f) + Section 6(1) require specifying the particulars of information sought in material form.',
                plain:
                  'Naming the exact file helps the officer process the RTI under Section 6(1).',
              },
              sourceIds: ['rti_act_sec_2f_2j', 'rti_act_sec_6_1_6_3'],
              draftPatch: {
                recordTypes: [
                  'Measurement Book MB-42 extracts (#SMP-WO-2025-118)',
                  'Core-test lab reports & recorded inspection memos',
                ],
                readinessChecks: {
                  recordSeeking: true,
                  noExplanationDemand: true,
                },
              },
              completesLevel: true,
            },
            {
              id: 'l1_n2_rep_opt_punish',
              label: {
                standard:
                  'Keep the "why" phrasing and demand the PIO suspend the engineer within 7 days.',
                plain:
                  'Keep asking "why" and demand the officer punish the engineer in 7 days.',
              },
              outcomeType: 'asks_explanation',
              scoreDelta: 0,
              reasoning: {
                standard:
                  'RTI is an information-access tool, not a disciplinary petition. Demands for disciplinary action or explanations do not describe an existing record.',
                plain:
                  'RTI gives access to files, not punishment orders or explanations.',
              },
              evidence: {
                standard:
                  'DoPT guidance separates grievance redressal / disciplinary action from RTI requests for existing records.',
                plain:
                  'Complaints asking for punishment belong in grievance portals, not RTI.',
              },
              sourceIds: ['dopt_om_concise_rti'],
              draftPatch: {
                readinessChecks: {
                  recordSeeking: false,
                  noExplanationDemand: false,
                },
              },
              completesLevel: true,
            },
          ],
        },
      },
    },
    {
      id: 'level-2-narrow-scope-time-window',
      skillTag: 'scope_narrowing',
      title: {
        standard: 'Level 2: Narrow Scope, Date Window & Single Subject',
        plain: 'Level 2: Keep Your Request Focused & Narrow',
        i18nKey: 'rtiStudio.level2Title',
      },
      summary: {
        standard:
          'Avoid Section 7(9) disproportionate-resource rejections by bounding your request to a clear timeframe, location, and register instead of demanding "all files in the state for 15 years".',
        plain:
          'Ask for files from one clear time period and place so your request is not turned down for being too huge.',
      },
      syntheticDepartment: 'Vindhya Urban Transit & Streetlight Authority (Fictional)',
      maxScore: 50,
      startNodeId: 'l2_n1_bound_timeframe',
      initialDraft: {
        custodian: 'PIO, Maintenance Circle North — Vindhya Streetlight Authority (Fictional)',
        recordTypes: ['Streetlight Outage & Maintenance Log'],
        timeWindow: 'Unbounded (All zones, 15 years)',
        scopeNote: 'Pending narrowing',
        severabilityNote: 'Standard maintenance registers',
        readinessChecks: {
          recordSeeking: true,
          noExplanationDemand: true,
          boundedScope: false,
          custodianMatched: true,
          piiSafe: true,
        },
      },
      nodes: {
        l2_n1_bound_timeframe: {
          id: 'l2_n1_bound_timeframe',
          stepLabel: 'Step 1 of 2 • Bound Ward, Feeder & Date Range',
          prompt: {
            standard:
              'A citizen wants streetlight repair timelines in Sector 9. Which scope avoids disproportionate diversion of resources under Section 7(9)?',
            plain:
              'A resident wants streetlight repair logs for Sector 9. Which request is focused enough to be answered easily?',
          },
          rawCitizenQuery: {
            standard:
              '"Give me every streetlight complaint, bill, email, and ledger across the entire city for the past 15 years."',
            plain:
              '"Give me every streetlight file in the whole city for 15 years."',
          },
          departmentContext:
            'Maintenance Circle North indexes Outage Complaint Registers and Contractor Penalty Ledgers by Sector code (S-09) and Financial Year.',
          clues: [
            {
              id: 'l2_clue_index',
              title: 'File-Room Clue: Register Indexing',
              detail:
                'Outage registers are bound quarterly per Sector (e.g., Q1–Q2 FY 2026-27, Sector 9 Feeder B).',
            },
          ],
          hints: [
            {
              id: 'l2_n1_h1',
              text: {
                standard:
                  'Under Section 7(9), overly broad multi-year citywide dumps can be refused or offered only for inspection. Narrow to one sector and 6 months.',
                plain:
                  'Asking for 15 years across the whole city is too big. Narrow it to one sector and 6 months.',
              },
            },
          ],
          options: [
            {
              id: 'l2_n1_opt_narrow',
              label: {
                standard:
                  'Request the Sector 9 Outage Complaint Register summary and Contractor SLA Penalty Statement for April–September 2026.',
                plain:
                  'Ask for the Sector 9 streetlight complaint log summary and contractor delay penalty table for April to September 2026.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Well-bounded. Naming Sector 9 and a 6-month window matches how the authority indexes its registers and prevents Section 7(9) bottlenecks.',
                plain:
                  'Great! Naming Sector 9 and a 6-month window makes the files quick to find.',
              },
              evidence: {
                standard:
                  'Section 7(9) permits providing information in the form held unless it disproportionately diverts resources; quarterly sector summaries are readily retrievable.',
                plain:
                  'Focused date and area limits prevent delays under Section 7(9).',
              },
              sourceIds: ['rti_act_sec_7_9_10', 'dopt_om_concise_rti'],
              draftPatch: {
                timeWindow: 'April 2026 – September 2026',
                scopeNote: 'Sector 9 (Feeder B) Outage Register & SLA Penalty Statement',
                readinessChecks: {
                  boundedScope: true,
                },
              },
              nextNodeId: 'l2_n2_single_subject',
            },
            {
              id: 'l2_n1_opt_15_years',
              label: {
                standard:
                  'Demand photocopies of every voucher, pole invoice, and logbook across all 45 wards for 15 years.',
                plain:
                  'Demand copies of every bill and logbook across all 45 wards for 15 years.',
              },
              outcomeType: 'too_broad',
              scoreDelta: 0,
              reasoning: {
                standard:
                  'Requesting 15 years of raw vouchers across 45 wards triggers Section 7(9) disproportionate-diversion objections and huge copying fees.',
                plain:
                  'Asking for 15 years across 45 wards is too huge and risks refusal or heavy photocopy fees.',
              },
              evidence: {
                standard:
                  'Section 7(9) allows authorities to refuse collation/copying that disproportionately diverts public resources.',
                plain:
                  'Section 7(9) stops requests that would overwhelm staff.',
              },
              sourceIds: ['rti_act_sec_7_9_10'],
              draftPatch: {
                timeWindow: '15 years across 45 wards (Too Broad)',
                readinessChecks: {
                  boundedScope: false,
                },
              },
              nextNodeId: 'l2_n2_single_subject',
            },
          ],
        },
        l2_n2_single_subject: {
          id: 'l2_n2_single_subject',
          stepLabel: 'Step 2 of 2 • Keep One Clear Subject Per Application',
          prompt: {
            standard:
              'You also want records about water-tanker routes and school roof repairs. Should you combine them into this streetlight RTI?',
            plain:
              'You also want files about water tankers and school roofs. Should you put them all in this same streetlight RTI?',
          },
          rawCitizenQuery: {
            standard:
              '"Combine streetlights, water tankers, and school roofs into one RTI to save a ₹10 fee."',
            plain:
              '"Put streetlights, water tankers, and school roofs in one RTI."',
          },
          departmentContext:
            'Water tankers belong to Suryapur Water Board, school roofs to Narmadapur Education Cell, and streetlights to Vindhya Authority.',
          clues: [
            {
              id: 'l2_clue_transfer',
              title: 'File-Room Clue: Multi-Department Splitting',
              detail:
                'Separate subjects held by three different departments require multiple Section 6(3) transfers and slow down replies.',
            },
          ],
          hints: [
            {
              id: 'l2_n2_h1',
              text: {
                standard:
                  'DoPT guidance recommends one distinct subject matter per RTI application so it goes directly to the single holding PIO.',
                plain:
                  'Keep one clear topic per RTI so it goes straight to the right office.',
              },
            },
          ],
          options: [
            {
              id: 'l2_n2_opt_split',
              label: {
                standard:
                  'Keep this RTI strictly on Sector 9 streetlights and file separate focused RTIs with the Water Board and School Works Cell.',
                plain:
                  'Keep this RTI only on Sector 9 streetlights, and send separate RTIs for water tankers and school roofs.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Correct. One subject per application keeps routing clean, avoids partial rejections, and respects Section 6(1) custodian boundaries.',
                plain:
                  'Right choice! One topic per RTI keeps the request clear and fast.',
              },
              evidence: {
                standard:
                  'DoPT guidelines advise limiting each RTI application to one subject matter held by the addressed public authority.',
                plain:
                  'Official RTI guidance advises one subject per application.',
              },
              sourceIds: ['dopt_om_concise_rti', 'rti_act_sec_6_1_6_3'],
              draftPatch: {
                scopeNote: 'Single-subject: Sector 9 (Feeder B) Outage Register & SLA Penalties',
                readinessChecks: {
                  boundedScope: true,
                },
              },
              completesLevel: true,
            },
            {
              id: 'l2_n2_opt_bundle',
              label: {
                standard:
                  'Bundle streetlights, water tankers, and school roofs together and ask the streetlight PIO to collect everything.',
                plain:
                  'Put all three topics in one RTI and tell the streetlight officer to collect all the files.',
              },
              outcomeType: 'bundle_overload',
              scoreDelta: 5,
              reasoning: {
                standard:
                  'A PIO is not expected to act as a central compiler across unrelated public authorities; bundling causes delays and partial refusals.',
                plain:
                  'One officer will not collect unrelated files from other departments for you.',
              },
              evidence: {
                standard:
                  'Section 6(1) & DoPT guidance state applicants should address distinct subject matters to the respective holding PIOs.',
                plain:
                  'Separate departments require separate RTI requests.',
              },
              sourceIds: ['rti_act_sec_6_1_6_3', 'dopt_om_concise_rti'],
              draftPatch: {
                readinessChecks: {
                  boundedScope: false,
                },
              },
              completesLevel: true,
            },
          ],
        },
      },
    },
    {
      id: 'level-3-identify-likely-custodian',
      skillTag: 'custodian_routing',
      title: {
        standard: 'Level 3: Identify the Likely Record Custodian',
        plain: 'Level 3: Send Your Request to the Office Holding the File',
        i18nKey: 'rtiStudio.level3Title',
      },
      summary: {
        standard:
          'Determine which fictional Public Information Officer (PIO) actually holds school toilet repair measurement records—and how public-authority control works when a private contractor runs operations.',
        plain:
          'Pick the right office that keeps the file, and learn what happens when a private contractor does the work.',
      },
      syntheticDepartment: 'Narmadapur District School Infrastructure Office (Fictional)',
      maxScore: 50,
      startNodeId: 'l3_n1_pick_custodian',
      initialDraft: {
        custodian: 'Pending: select likely PIO custodian',
        recordTypes: ['Sanitation Block Completion Certificate & Inspection Log'],
        timeWindow: 'FY 2025-26',
        scopeNote: 'Narmadapur Govt. Primary School #12',
        severabilityNote: 'Public infrastructure records',
        readinessChecks: {
          recordSeeking: true,
          noExplanationDemand: true,
          boundedScope: true,
          custodianMatched: false,
          piiSafe: true,
        },
      },
      nodes: {
        l3_n1_pick_custodian: {
          id: 'l3_n1_pick_custodian',
          stepLabel: 'Step 1 of 2 • Route to the Holding Public Authority',
          prompt: {
            standard:
              'You want the completion certificate and plumbing bill ledger for repairs at Fictional Narmadapur Primary School #12. Who is the primary custodian PIO?',
            plain:
              'You want the repair completion certificate and bill ledger for Primary School #12. Which office keeps these files?',
          },
          rawCitizenQuery: {
            standard: '"Send directly to the State Governor Secretariat or Municipal Property Tax Desk?"',
            plain: '"Should I send this to the State Head Office or the Property Tax Counter?"',
          },
          departmentContext:
            'Inspect the three fictional offices below before addressing your Section 6(1) application.',
          clues: [
            {
              id: 'l3_clue_eng_cell',
              title: 'Office Directory: District School Infrastructure Engineering Cell',
              detail:
                'Approves school civil repair estimates, records completion certificates, and clears contractor bills for Primary Schools #1–#30.',
            },
            {
              id: 'l3_clue_tax_desk',
              title: 'Office Directory: Municipal Property Tax Counter',
              detail:
                'Collects residential and commercial property tax; holds zero school construction ledgers.',
            },
            {
              id: 'l3_clue_secretariat',
              title: 'Office Directory: State Education Policy Desk',
              detail:
                'Drafts state-wide curriculum circulars; relies on District cells for individual school work bills.',
            },
          ],
          hints: [
            {
              id: 'l3_n1_h1',
              text: {
                standard:
                  'Look at which office actually clears bills and keeps the completion certificate—sending to a higher secretariat adds weeks of Section 6(3) transfer.',
                plain:
                  'Send the RTI to the local office that actually signs the bills, not a faraway head office.',
              },
            },
          ],
          options: [
            {
              id: 'l3_n1_opt_eng_cell',
              label: {
                standard:
                  'PIO, Narmadapur District School Infrastructure Engineering Cell (holds estimates, completion certificates, and bill ledgers).',
                plain:
                  'District School Infrastructure Engineering Cell (the office that keeps repair certificates and bills).',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Direct hit. Under Section 6(1), filing with the PIO who holds the original ledger avoids transfer delays.',
                plain:
                  'Spot on! Sending straight to the holding office avoids extra transfer delays.',
              },
              evidence: {
                standard:
                  'Section 6(1) directs filing with the PIO of the concerned public authority; Section 6(3) is a fallback (5-day transfer) when misdirected.',
                plain:
                  'Section 6(1) says to apply directly to the office holding the record.',
              },
              sourceIds: ['rti_act_sec_6_1_6_3'],
              draftPatch: {
                custodian: 'PIO, Narmadapur District School Infrastructure Engineering Cell (Fictional)',
                readinessChecks: {
                  custodianMatched: true,
                },
              },
              nextNodeId: 'l3_n2_contractor_records',
            },
            {
              id: 'l3_n1_opt_tax_desk',
              label: {
                standard:
                  'PIO, Municipal Property Tax Counter (because it is near the school).',
                plain:
                  'Municipal Property Tax Counter (because the counter is nearby).',
              },
              outcomeType: 'wrong_custodian',
              scoreDelta: 5,
              reasoning: {
                standard:
                  'Proximity does not mean custody. The Property Tax Counter holds no school repair files and would have to transfer under Section 6(3) within 5 days.',
                plain:
                  'A nearby counter does not hold school repair files; it will have to forward your RTI.',
              },
              evidence: {
                standard:
                  'Section 6(3) allows 5 days to transfer a misdirected RTI, but picking the actual custodian saves time.',
                plain:
                  'Wrong office means waiting for a 5-day Section 6(3) transfer.',
              },
              sourceIds: ['rti_act_sec_6_1_6_3'],
              draftPatch: {
                custodian: 'Misrouted: Municipal Property Tax Counter (requires Sec. 6(3) transfer)',
                readinessChecks: {
                  custodianMatched: false,
                },
              },
              nextNodeId: 'l3_n2_contractor_records',
            },
          ],
        },
        l3_n2_contractor_records: {
          id: 'l3_n2_contractor_records',
          stepLabel: 'Step 2 of 2 • Contractor-Operated Services & Control',
          prompt: {
            standard:
              'A private vendor maintains the school water purifier under a municipal contract. How do you request the quarterly water-testing logs?',
            plain:
              'A private company runs the school water filter under a city contract. How do you ask for its quarterly water-test logs?',
          },
          rawCitizenQuery: {
            standard: '"Mail an RTI directly to the private contractor company or ask the controlling Public Authority?"',
            plain: '"Send the RTI to the private company or to the city office that hired them?"',
          },
          departmentContext:
            'Under the synthetic maintenance contract, the private vendor submits monthly water-safety logs to the School Infrastructure Cell.',
          clues: [
            {
              id: 'l3_clue_sec2f_control',
              title: 'File-Room Clue: Contract Reporting Clause',
              detail:
                'Private vendors are not public authorities themselves, unless records are held by or legally accessible under the controlling public authority.',
            },
          ],
          hints: [
            {
              id: 'l3_n2_h1',
              text: {
                standard:
                  'Section 2(f) includes information relating to a private body which can be accessed by a public authority under any law or contract.',
                plain:
                  'Send the RTI to the government office that hired the contractor and receives their test logs.',
              },
            },
          ],
          options: [
            {
              id: 'l3_n2_opt_via_authority',
              label: {
                standard:
                  'Address the School Infrastructure Cell PIO for the vendor water-testing logs submitted or accessible under the maintenance contract.',
                plain:
                  'Ask the School Infrastructure Cell officer for the water-test logs submitted by the vendor under the contract.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Accurate routing. Private contractors are generally not public authorities, so you request records held or legally accessible by the contracting public authority under Section 2(f).',
                plain:
                  'Correct! Ask the government office that holds or can access the contractor logs.',
              },
              evidence: {
                standard:
                  'Section 2(f) covers information relating to any private body accessible by a public authority under law/contract.',
                plain:
                  'Section 2(f) covers private vendor files that the government office can access.',
              },
              sourceIds: ['rti_act_sec_2f_2j', 'rti_act_sec_6_1_6_3'],
              draftPatch: {
                custodian: 'PIO, Narmadapur District School Infrastructure Engineering Cell (Fictional)',
                recordTypes: [
                  'School #12 repair completion certificate & bill ledger',
                  'Vendor quarterly water-testing logs submitted under contract',
                ],
                readinessChecks: {
                  custodianMatched: true,
                },
              },
              completesLevel: true,
            },
            {
              id: 'l3_n2_opt_private_company',
              label: {
                standard:
                  'Address the RTI Act application directly to the private vendor’s sales office.',
                plain:
                  'Send the RTI directly to the private company’s office.',
              },
              outcomeType: 'wrong_custodian',
              scoreDelta: 5,
              reasoning: {
                standard:
                  'A regular private contractor is not a "Public Authority" under Section 2(h), so it has no statutory PIO to reply directly.',
                plain:
                  'A private company usually does not have an RTI officer; you must go through the public office.',
              },
              evidence: {
                standard:
                  'Section 6(1) applies to public authorities; private body records must be sought through the controlling public authority under Section 2(f).',
                plain:
                  'RTIs must be addressed to a public authority, not a private vendor.',
              },
              sourceIds: ['rti_act_sec_6_1_6_3', 'rti_act_sec_2f_2j'],
              draftPatch: {
                readinessChecks: {
                  custodianMatched: false,
                },
              },
              completesLevel: true,
            },
          ],
        },
      },
    },
    {
      id: 'level-4-severability-and-inspection',
      skillTag: 'severability_and_inspection',
      title: {
        standard: 'Level 4: Privacy Severability & Record Inspection',
        plain: 'Level 4: Protect Personal Data & Inspect Records First',
        i18nKey: 'rtiStudio.level4Title',
      },
      summary: {
        standard:
          'Avoid Section 8(1)(j) privacy refusals by using Section 10 severability for anonymised totals, and use Section 2(j) inspection before ordering bulky photocopies.',
        plain:
          'Ask for summary counts without personal details, and inspect large files in person before paying for copies.',
      },
      syntheticDepartment: 'Kaveripur Ration & Fair Price Supply Directorate (Fictional)',
      maxScore: 50,
      startNodeId: 'l4_n1_avoid_pii',
      initialDraft: {
        custodian: 'PIO, District Supply Office — Kaveripur Directorate (Fictional)',
        recordTypes: ['Fair Price Shop Allocation & Stock Register'],
        timeWindow: 'Q3 FY 2026 (Shop #KVP-FPS-08)',
        scopeNote: 'Stock vs. distribution audit without beneficiary PII',
        severabilityNote: 'Pending Section 10 severability note',
        readinessChecks: {
          recordSeeking: true,
          noExplanationDemand: true,
          boundedScope: true,
          custodianMatched: true,
          piiSafe: false,
        },
      },
      nodes: {
        l4_n1_avoid_pii: {
          id: 'l4_n1_avoid_pii',
          stepLabel: 'Step 1 of 2 • Strip Sensitive Personal Identifiers',
          prompt: {
            standard:
              'You want to check if Fair Price Shop #KVP-FPS-08 received and distributed its grain quota in Q3 2026. Which framing avoids Section 8(1)(j) personal privacy rejection?',
            plain:
              'You want to check grain stock and distribution at Shop #KVP-FPS-08. Which request avoids asking for citizens’ private details?',
          },
          rawCitizenQuery: {
            standard:
              '"Give me the Aadhaar numbers, bank details, and phone numbers of every ration card holder in Ward 4."',
            plain:
              '"Give me every customer’s Aadhaar, phone, and bank details."',
          },
          departmentContext:
            'The Supply Office holds monthly Stock Receipt Registers, Daily Opening/Closing Balance Logs, and Masked Card-Category Summary Sheets.',
          clues: [
            {
              id: 'l4_clue_sec10',
              title: 'File-Room Clue: Section 10 Severability',
              detail:
                'Masked card-category totals (quantity allotted vs. lifted) can be released after severing personal citizen identifiers.',
            },
          ],
          hints: [
            {
              id: 'l4_n1_h1',
              text: {
                standard:
                  'Never ask for Aadhaar, bank accounts, or personal phone numbers. Ask for aggregate stock registers or Section 10 severed records.',
                plain:
                  'Never ask for Aadhaar, bank, or phone numbers. Ask for total stock logs with personal names removed.',
              },
            },
          ],
          options: [
            {
              id: 'l4_n1_opt_severed_totals',
              label: {
                standard:
                  'Request the Monthly Stock Receipt Register and Masked Category-Wise Distribution Totals for Shop #KVP-FPS-08 (Q3 2026), with any personal identifiers severed under Section 10.',
                plain:
                  'Ask for the monthly grain stock log and category totals for Shop #KVP-FPS-08 (Q3 2026), with personal names and IDs removed.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Exemplary privacy-safe framing. Asking for stock receipts and Section 10 severed totals preserves public accountability without exposing personal PII.',
                plain:
                  'Excellent! You get the stock and distribution facts while protecting citizens’ private information.',
              },
              evidence: {
                standard:
                  'Section 8(1)(j) shields personal information; Section 10 requires severing exempt portions so non-exempt public stock data can be disclosed.',
                plain:
                  'Section 10 lets offices hide private details and still share public stock numbers.',
              },
              sourceIds: ['rti_act_sec_7_9_10'],
              draftPatch: {
                recordTypes: [
                  'Monthly Stock Receipt Register (Shop #KVP-FPS-08)',
                  'Masked Category-Wise Distribution Totals (Sec. 10 severed)',
                ],
                severabilityNote: 'Exclude personal PII / Aadhaar / phone numbers under Sec. 8(1)(j) & Sec. 10',
                readinessChecks: {
                  piiSafe: true,
                },
              },
              nextNodeId: 'l4_n2_inspection_first',
            },
            {
              id: 'l4_n1_opt_personal_pii',
              label: {
                standard:
                  'Request every beneficiary’s Aadhaar number, residential address, and bank/mobile details on file.',
                plain:
                  'Ask for every customer’s Aadhaar number, home address, and mobile number.',
              },
              outcomeType: 'pii_risk',
              scoreDelta: 0,
              reasoning: {
                standard:
                  'Requesting personal Aadhaar, bank, or mobile details invites refusal under Section 8(1)(j) and violates data-minimisation principles.',
                plain:
                  'Asking for Aadhaar, bank, or phone numbers violates privacy rules and will be refused.',
              },
              evidence: {
                standard:
                  'Section 8(1)(j) exempts personal information unrelated to public activity or causing unwarranted privacy invasion.',
                plain:
                  'Section 8(1)(j) protects private citizen data from being shared.',
              },
              sourceIds: ['rti_act_sec_7_9_10'],
              draftPatch: {
                severabilityNote: 'Warning: triggers Section 8(1)(j) privacy exemption',
                readinessChecks: {
                  piiSafe: false,
                },
              },
              nextNodeId: 'l4_n2_inspection_first',
            },
          ],
        },
        l4_n2_inspection_first: {
          id: 'l4_n2_inspection_first',
          stepLabel: 'Step 2 of 2 • Inspect Large Registers Before Copying',
          prompt: {
            standard:
              'The PIO informs you that the yearly inspection file for Shop #KVP-FPS-08 has 420 pages of truck challans. What is the smartest Section 2(j) step?',
            plain:
              'The office says the yearly file has 420 pages of delivery slips. What is the smartest next step under Section 2(j)?',
          },
          rawCitizenQuery: {
            standard: '"Pay for 420 blind pages or inspect the file and take certified copies of flagged pages?"',
            plain: '"Pay for all 420 pages blindly, or look at the file first and copy only what you need?"',
          },
          departmentContext:
            'Under RTI rules, applicants may inspect records on a mutually scheduled date and pay copying fees only for the specific pages they mark.',
          clues: [
            {
              id: 'l4_clue_sec2j',
              title: 'File-Room Clue: Section 2(j) Inspection Right',
              detail:
                'Section 2(j)(i) covers inspection of work, documents, and records before selecting certified extracts.',
            },
          ],
          hints: [
            {
              id: 'l4_n2_h1',
              text: {
                standard:
                  'Inspecting the file under Section 2(j) avoids wasting money on irrelevant pages and helps you pinpoint the exact challans you need.',
                plain:
                  'Inspecting the file first lets you pick only the useful pages to copy.',
              },
            },
          ],
          options: [
            {
              id: 'l4_n2_opt_inspect',
              label: {
                standard:
                  'Request an inspection of the Q3 2026 Shop #KVP-FPS-08 file under Section 2(j) and obtain certified copies of only the specific flagged pages.',
                plain:
                  'Ask to inspect the file under Section 2(j) first, then take certified copies of only the key pages.',
              },
              outcomeType: 'record_seeking',
              scoreDelta: 25,
              reasoning: {
                standard:
                  'Smart practice. Section 2(j) inspection lets you verify what actually exists in the file and request certified copies of only relevant extracts.',
                plain:
                  'Smart move! Inspecting first saves time and money and gets you the exact pages you need.',
              },
              evidence: {
                standard:
                  'Section 2(j) grants the right to inspect documents/records and take notes, extracts, or certified copies.',
                plain:
                  'Section 2(j) gives you the right to inspect files and take certified copies of selected pages.',
              },
              sourceIds: ['rti_act_sec_2f_2j'],
              draftPatch: {
                recordTypes: [
                  'Monthly Stock Receipt Register (Shop #KVP-FPS-08)',
                  'Masked Category-Wise Distribution Totals (Sec. 10 severed)',
                  'Sec. 2(j) File Inspection + Certified Extracts of Flagged Challans',
                ],
                readinessChecks: {
                  recordSeeking: true,
                },
              },
              completesLevel: true,
            },
            {
              id: 'l4_n2_opt_demand_rewrite',
              label: {
                standard:
                  'Refuse inspection and order the PIO to type a 20-page narrative summary of all 420 challans for free.',
                plain:
                  'Tell the officer to read all 420 pages and write a free 20-page summary for you.',
              },
              outcomeType: 'asks_explanation',
              scoreDelta: 0,
              reasoning: {
                standard:
                  'PIOs are not required to compile bespoke narrative summaries from raw files; Section 2(j) inspection is the intended path.',
                plain:
                  'Officers do not have to write new summaries of 420 pages; inspecting the file is the right step.',
              },
              evidence: {
                standard:
                  'Section 7(9) and DoPT guidance confirm information is provided in the form it exists rather than newly authored summaries.',
                plain:
                  'RTI shares existing files as kept, not newly written essays.',
              },
              sourceIds: ['rti_act_sec_7_9_10', 'dopt_om_concise_rti'],
              draftPatch: {
                readinessChecks: {
                  noExplanationDemand: false,
                },
              },
              completesLevel: true,
            },
          ],
        },
      },
    },
  ],
};

export default RTI_STUDIO_SCENARIO_PACK;
