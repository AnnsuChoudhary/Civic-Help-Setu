export const projectSchoolSolarConvergence = {
  slug: 'project-school-solar-convergence',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'project',
  level: 'intermediate',
  levelNumber: 2,
  title: 'Level 2 (Projects): Cross-Department Public Works & Education Sanction Reconciliation',
  plainLanguageTitle: 'Level 2 (Projects): Match School Solar Work Orders Across Education & Treasury Lists',
  subtitle:
    'Link synthetic public works project IDs across Education Infrastructure and Treasury sanction ledgers, map Lakh-to-INR budget schemas, and reject unverified social claims.',
  plainLanguageSubtitle:
    'Match fictional school solar project codes between two department lists, line up budget units, and flag an unverified rumor post.',
  jurisdiction: 'Pratapgarh District Sandbox (Fictional Rural/Urban Block)',
  sourceVersion: 'PTG-PROJ-INTEROP-2026.3',
  effectiveDate: '2026-05-01',
  fictionalNotice:
    'Synthetic training fixture only. All project codes, UDISE-style synthetic school codes, sanction numbers, and budget figures are fictional and contain no personal, bank, or Aadhaar data.',
  summary:
    'A district school solar-rooftop convergence programme is tracked in both the District Works Portal (DWP) and the Education & Treasury Sanction Ledger (ETSL) under different sanction codes, cost units, and milestone phases.',
  plainLanguageSummary:
    'Two offices track the same school solar projects using different work numbers and money units (Lakhs vs Rupees). Match the projects accurately without double-counting.',
  problemStatement:
    'Reconcile 3 synthetic school infrastructure projects across DWP and ETSL so multi-phase funding is neither double-counted nor orphaned, while flagging an unverified social media spreadsheet.',
  plainLanguageProblemStatement:
    'Match 3 fictional school solar projects between two department tables, fix the budget column mapping, and keep unverified rumor sheets out of the official record.',
  departments: [
    {
      id: 'dwp',
      name: 'District Works Portal (DWP)',
      role: 'Physical execution milestones & engineering work-order tracking',
      systemVersion: 'DWP-v4.0',
    },
    {
      id: 'etsl',
      name: 'Education & Treasury Sanction Ledger (ETSL)',
      role: 'Authoritative administrative sanction & budget-head ledger',
      systemVersion: 'ETSL-v2.8',
    },
  ],
  datasetView: {
    leftDepartmentName: 'District Works Portal (DWP)',
    rightDepartmentName: 'Education & Treasury Sanction Ledger (ETSL)',
    leftRecords: [
      {
        recordId: 'PRJ-DWP-2025-114',
        attributes: {
          work_order_id: 'PRJ-DWP-2025-114',
          sanction_crossref: 'SAN-EDU-2025-09A',
          school_code: 'SCH-PTG-041',
          est_cost_inr: '450000',
          phase_label: 'Phase-1 Solar Array',
        },
      },
      {
        recordId: 'PRJ-DWP-2025-118',
        attributes: {
          work_order_id: 'PRJ-DWP-2025-118',
          sanction_crossref: 'SAN-EDU-2025-12B',
          school_code: 'SCH-PTG-077',
          est_cost_inr: '620000',
          phase_label: 'Battery & Inverter',
        },
      },
      {
        recordId: 'PRJ-DWP-2026-205',
        attributes: {
          work_order_id: 'PRJ-DWP-2026-205',
          sanction_crossref: 'PENDING-UNASSIGNED',
          school_code: 'SCH-PTG-077',
          est_cost_inr: '310000',
          phase_label: 'Phase-2 Smart Meter',
        },
      },
    ],
    rightRecords: [
      {
        recordId: 'ETSL-SAN-09A',
        attributes: {
          treasury_ref: 'ETSL-SAN-09A',
          admin_sanction_no: 'SAN-EDU-2025-09A',
          facility_id: 'SCH-PTG-041',
          approved_lakhs: '4.50 Lakhs',
          grant_head: 'Green-School-FY25',
        },
      },
      {
        recordId: 'ETSL-SAN-12B',
        attributes: {
          treasury_ref: 'ETSL-SAN-12B',
          admin_sanction_no: 'SAN-EDU-2025-12B',
          facility_id: 'SCH-PTG-077',
          approved_lakhs: '6.20 Lakhs',
          grant_head: 'Green-School-FY25',
        },
      },
      {
        recordId: 'ETSL-SAN-99Z',
        attributes: {
          treasury_ref: 'ETSL-SAN-99Z',
          admin_sanction_no: 'SAN-EDU-2024-99Z',
          facility_id: 'SCH-PTG-088',
          approved_lakhs: '3.10 Lakhs',
          grant_head: 'Roof-Repair-FY24',
        },
      },
    ],
    matchTargets: [
      {
        leftId: 'PRJ-DWP-2025-114',
        expectedRightId: 'ETSL-SAN-09A',
        points: 20,
        plainLanguageHint: 'Check sanction_crossref SAN-EDU-2025-09A and 450,000 INR = 4.50 Lakhs at SCH-PTG-041.',
        explanation:
          'PRJ-DWP-2025-114 maps to ETSL-SAN-09A via identical sanction number SAN-EDU-2025-09A, facility SCH-PTG-041, and 450,000 INR = 4.50 Lakhs.',
        citation: 'District Convergence Accounting Rule §1.3: Crosswalk via administrative sanction code + unit-normalized outlay.',
      },
      {
        leftId: 'PRJ-DWP-2025-118',
        expectedRightId: 'ETSL-SAN-12B',
        points: 20,
        plainLanguageHint: 'Match SAN-EDU-2025-12B and SCH-PTG-077 with 6.20 Lakhs.',
        explanation:
          'PRJ-DWP-2025-118 matches ETSL-SAN-12B on sanction code SAN-EDU-2025-12B, school SCH-PTG-077, and 6.20 Lakhs.',
        citation: 'District Convergence Accounting Rule §1.3.',
      },
      {
        leftId: 'PRJ-DWP-2026-205',
        expectedRightId: 'distinct_no_match',
        points: 20,
        plainLanguageHint: 'Both mention 3.10 Lakhs / 310,000 INR, but check the school code (077 vs 088) and sanction status!',
        explanation:
          'PRJ-DWP-2026-205 (SCH-PTG-077 Phase-2, sanction pending) is NOT ETSL-SAN-99Z (SCH-PTG-088 FY24 roof repair). Matching on amount alone links two unrelated schools.',
        citation: 'District Convergence Accounting Rule §2.2: Never join project ledgers on budget amount without facility & sanction agreement.',
      },
    ],
    schemaMappings: [
      {
        id: 'map_budget_lakhs',
        sourceField: 'ETSL.approved_lakhs ("4.50 Lakhs")',
        options: [
          { id: 'canonical_amount_inr', label: 'canonical.sanctioned_amount_inr (multiply Lakhs by 100,000)' },
          { id: 'canonical_grant_head', label: 'canonical.budget_head_code' },
          { id: 'canonical_facility_id', label: 'canonical.facility_code' },
        ],
        expectedOptionId: 'canonical_amount_inr',
        points: 10,
        explanation:
          '1 Lakh = 100,000 INR; storing both normalized INR integer values and original unit provenance prevents 100,000x scaling errors.',
        citation: 'Fiscal Schema Harmonization Standard §3.1.',
      },
      {
        id: 'map_facility',
        sourceField: 'ETSL.facility_id ("SCH-PTG-041")',
        options: [
          { id: 'canonical_facility_id', label: 'canonical.facility_code (matches DWP.school_code)' },
          { id: 'canonical_amount_inr', label: 'canonical.sanctioned_amount_inr' },
          { id: 'canonical_phase', label: 'canonical.execution_phase' },
        ],
        expectedOptionId: 'canonical_facility_id',
        points: 10,
        explanation:
          'ETSL.facility_id and DWP.school_code share the same synthetic school registry namespace and map to canonical.facility_code.',
        citation: 'Facility Registry Crosswalk Spec §2.0.',
      },
    ],
  },
  stages: [
    {
      id: 'stage_project_matching',
      order: 1,
      title: 'Step 1: Reconcile Project Sanction Codes & Budget Schemas',
      plainLanguageTitle: 'Step 1: Match School Work Orders & Budget Columns',
      prompt:
        'Match each DWP project work order to its corresponding ETSL sanction entry (or mark Distinct / No Match) and map the ETSL schema columns. Then choose how multi-phase works at the same school should be modeled.',
      plainLanguagePrompt:
        'Match each school solar work order to its treasury sanction (or mark No Match), map the columns, and decide how to keep Phase 1 and Phase 2 clear.',
      hasMatcherTask: true,
      hasSchemaMappingTask: true,
      hints: [
        '1 Lakh = 100,000 INR, so 4.50 Lakhs equals 450,000 INR.',
        'Phase-1 and Phase-2 at SCH-PTG-077 share a school_code, so they are child phases under one campus—not duplicates of a roof repair at SCH-PTG-088.',
      ],
      options: [
        {
          id: 'opt_parent_phase_model',
          label: 'Link 114 & 118 via sanction_no, keep 205 as an unlinked Phase-2 work under SCH-PTG-077, and convert Lakhs -> INR.',
          plainLanguageLabel: 'Match 114 and 118 by sanction ID, keep 205 separate as Phase-2 at school 077, and convert Lakhs to INR.',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage_unverified_sheet_check',
          outcomeTitle: 'Clean Multi-Phase Project Crosswalk Applied',
          explanation:
            'Preserving phase granularity under canonical.facility_code avoids double-counting Phase-1 and Phase-2 outlays while keeping 205 unlinked until its sanction arrives.',
          citation: 'District Convergence Accounting Rule §2.2 & Fiscal Schema Standard §3.1.',
        },
        {
          id: 'opt_collapse_by_school',
          label: 'Collapse every work order at SCH-PTG-077 into one row and drop Phase-2 cost details.',
          plainLanguageLabel: 'Merge all projects at school 077 into a single row and hide the Phase-2 cost.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage_branch_phase_collapse',
          outcomeTitle: 'Multi-Phase Audit Trail Collapsed',
          explanation:
            'Collapsing distinct work orders at the same school hides Phase-2 funding status and confuses FY25 battery outlays with FY26 smart-meter estimates.',
          citation: 'District Convergence Accounting Rule §2.5.',
        },
      ],
    },
    {
      id: 'stage_branch_phase_collapse',
      order: 2,
      isBranchOnly: true,
      title: 'Branch Recovery: Restore Distinct Work-Order Phases',
      plainLanguageTitle: 'Follow-Up Check: Keep Phase 1 and Phase 2 Separate',
      prompt:
        'Collapsing PRJ-DWP-2025-118 and PRJ-DWP-2026-205 erased the distinction between sanctioned Phase-1 battery work and pending Phase-2 smart-meter work. How do you restore clarity?',
      plainLanguagePrompt:
        'Putting Phase 1 and Phase 2 in one row hid which part is approved and which is still waiting. How should you fix the table?',
      hints: [
        'Use a parent campus/program identifier while keeping each work_order_id as its own line item.',
      ],
      options: [
        {
          id: 'opt_restore_child_rows',
          label: 'Group both rows under facility_code SCH-PTG-077 while keeping separate work_order_id and sanction_status columns.',
          plainLanguageLabel: 'Keep both work orders as separate rows linked to school SCH-PTG-077.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage_unverified_sheet_check',
          outcomeTitle: 'Phase Granularity Restored',
          explanation:
            'Separating campus grouping from work-order identity allows rollup reporting per school without losing sanction traceability.',
          citation: 'District Convergence Accounting Rule §2.5.',
        },
        {
          id: 'opt_keep_collapsed',
          label: 'Leave them merged because two rows for one school looks untidy.',
          plainLanguageLabel: 'Leave them combined so the table looks shorter.',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage_unverified_sheet_check',
          outcomeTitle: 'Sanction Tracking Remains Obscured',
          explanation:
            'Visual brevity must never erase distinct fiscal sanctions or pending approvals.',
          citation: 'District Convergence Accounting Rule §2.5.',
        },
      ],
    },
    {
      id: 'stage_unverified_sheet_check',
      order: 2,
      title: 'Step 2: Provenance Gate — Handling an Unverified Community Spreadsheet',
      plainLanguageTitle: 'Step 2: Check an Unverified Social Media Sheet',
      prompt:
        'A community chat forwards an unverified spreadsheet claiming PRJ-DWP-2026-205 was "already paid under SAN-EDU-2024-99Z". ETSL shows SAN-EDU-2024-99Z belongs to SCH-PTG-088. What should the interoperability pipeline do?',
      plainLanguagePrompt:
        'An unverified online sheet claims Phase 2 was already paid under another sanction. Your official ledger shows that sanction belongs to a different school. What should you do?',
      hints: [
        'Never ingest unverified third-party spreadsheets into an authoritative treasury crosswalk.',
        'Flag the external claim as UNVERIFIED CONTENT and retain the official ETSL + DWP provenance records.',
      ],
      options: [
        {
          id: 'opt_quarantine_unverified',
          label: 'Flag the forwarded sheet as UNVERIFIED CONTENT, exclude it from the canonical crosswalk, and rely strictly on verified DWP/ETSL records.',
          plainLanguageLabel: 'Mark the rumor sheet as Unverified, keep it out of the official match, and use only department records.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Authoritative Provenance Protected',
          explanation:
            'Quarantining unverified material prevents false duplicate-payment claims from corrupting official project-to-sanction joins.',
          citation: 'Provenance Gate Policy §4.2: Unverified external claims must be flagged and isolated.',
        },
        {
          id: 'opt_accept_rumor_override',
          label: 'Mark PRJ-DWP-2026-205 as paid based on the forwarded spreadsheet to avoid extra review.',
          plainLanguageLabel: 'Accept the forwarded sheet as true and mark Phase 2 as paid.',
          isOptimal: false,
          points: 0,
          nextStageId: 'debrief',
          outcomeTitle: 'Unverified Data Polluted Official Crosswalk',
          explanation:
            'Overriding verified treasury provenance with an unverified spreadsheet causes wrongful project closure and audit discrepancies.',
          citation: 'Provenance Gate Policy §4.1.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You reconciled synthetic public-works projects and treasury sanctions across departments, converted Lakhs to INR safely, preserved multi-phase work granularity, and blocked unverified external claims.',
    plainLanguageSummary:
      'You matched fictional school solar projects, lined up Lakhs and Rupees correctly, kept Phase 1 and Phase 2 separate, and blocked an unverified rumor sheet.',
    keyPrinciples: [
      'Normalize fiscal units (Lakhs <-> INR) explicitly with formula metadata.',
      'Distinguish parent facility/campus grouping from individual work-order and sanction IDs.',
      'Flag and quarantine unverified third-party claims instead of overwriting verified ledger provenance.',
    ],
    plainLanguageTakeaways: [
      'Convert Lakhs to Rupees clearly before comparing project budgets.',
      'One school can have multiple project phases—keep each work order separate.',
      'Never let an unverified sheet overwrite an official department ledger.',
    ],
  },
  officialReferences: [
    {
      id: 'ref_treasury_crosswalk_guide',
      title: 'Pratapgarh Convergence Sanction & Work-Order Crosswalk Spec (Synthetic)',
      sourceVersion: 'PTG-FIN-SPEC-2026.1',
      jurisdiction: 'Pratapgarh District Sandbox (Fictional)',
      effectiveDate: '2026-03-01',
      checkedOn: '2026-05-01',
      verificationStatus: 'verified',
      url: 'https://data.gov.in/',
      note: 'Defines deterministic matching rules across District Works Portal and Treasury Sanction Ledgers using non-personal sanction codes.',
      plainLanguageNote: 'Official sandbox guide showing how project work numbers connect to treasury sanction numbers.',
    },
    {
      id: 'ref_unverified_chat_sheet',
      title: 'Forwarded Chat Spreadsheet: "Solar Payments Summary 2024-26"',
      sourceVersion: 'UNVERIFIED-UPLOAD-00',
      jurisdiction: 'Unknown / Community Forward',
      effectiveDate: '2026-02-14',
      checkedOn: '2026-05-01',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-chat-sheet',
      note: 'UNVERIFIED negative example: mixes up SCH-PTG-077 and SCH-PTG-088 based solely on matching 3.10 Lakh amounts.',
      plainLanguageNote: 'Unverified forward shown as a warning example—it mixed up two different schools because their amounts looked similar.',
    },
  ],
};
