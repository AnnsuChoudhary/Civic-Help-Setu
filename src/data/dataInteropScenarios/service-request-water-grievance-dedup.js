export const serviceRequestWaterGrievanceDedup = {
  slug: 'service-request-water-grievance-dedup',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'service_request',
  level: 'advanced',
  levelNumber: 3,
  title: 'Level 3 (Service Requests): Cross-Portal Water Grievance Deduplication & Provenance',
  plainLanguageTitle: 'Level 3 (Service Requests): Match & Deduplicate Water Repair Tickets Safely',
  subtitle:
    'Link synthetic non-personal service request tickets across Helpline 311 and Jal Nigam Maintenance Queues, normalize status enums, and avoid leaking personal identifiers.',
  plainLanguageSubtitle:
    'Combine duplicate water-leak tickets from two city desks using non-personal valve and lane codes—without merging two separate leaks or asking for personal details.',
  jurisdiction: 'Surya Nagar Municipal Zone (Fictional Urban Utility Sandbox)',
  sourceVersion: 'SNM-SRQ-DEDUP-2026.4',
  effectiveDate: '2026-06-01',
  fictionalNotice:
    'Synthetic training fixture only. All service request IDs, valve IDs, and lane codes are non-personal synthetic identifiers. Never enter Aadhaar, phone numbers, bank details, passwords, or OTPs.',
  summary:
    'Citizens can report a burst pipe via Municipal Helpline 311 or directly to the Jal Nigam Control Room. Both portals sync nightly, creating duplicate work orders—or risky near-duplicates on neighbouring lanes.',
  plainLanguageSummary:
    'People report water leaks to two different desks, creating duplicate tickets. Match true duplicates using non-personal asset and lane codes while keeping nearby separate leaks apart.',
  problemStatement:
    'Reconcile 3 synthetic service request tickets between Helpline 311 (H311) and Jal Nigam Operations (JNO), map differing status/timestamp schemas, and enforce privacy-safe non-personal keys.',
  plainLanguageProblemStatement:
    'Check 3 fictional water-leak tickets from two city desks, line up their status labels, and decide which tickets are duplicates without using any personal information.',
  departments: [
    {
      id: 'h311',
      name: 'Municipal Helpline 311 (H311)',
      role: 'Intake ticketing & citizen status broadcast (non-personal public projection)',
      systemVersion: 'H311-v5.2',
    },
    {
      id: 'jno',
      name: 'Jal Nigam Operations Queue (JNO)',
      role: 'Authoritative valve isolation & field repair dispatch',
      systemVersion: 'JNO-OPS-v3.9',
    },
  ],
  datasetView: {
    leftDepartmentName: 'Municipal Helpline 311 (H311)',
    rightDepartmentName: 'Jal Nigam Operations Queue (JNO)',
    leftRecords: [
      {
        recordId: 'SRQ-311-7701',
        attributes: {
          ticket_id: 'SRQ-311-7701',
          valve_asset_ref: 'VLV-SN-14',
          lane_sector: 'Sector-09-Lane-C',
          reported_utc: '2026-06-10T04:30:00Z',
          ticket_state: 'Forwarded_To_Utility',
        },
      },
      {
        recordId: 'SRQ-311-7709',
        attributes: {
          ticket_id: 'SRQ-311-7709',
          valve_asset_ref: 'VLV-SN-22',
          lane_sector: 'Sector-09-Lane-F',
          reported_utc: '2026-06-11T09:15:00Z',
          ticket_state: 'Open_Intake',
        },
      },
      {
        recordId: 'SRQ-311-7715',
        attributes: {
          ticket_id: 'SRQ-311-7715',
          valve_asset_ref: 'VLV-SN-22',
          lane_sector: 'Sector-09-Lane-G',
          reported_utc: '2026-06-11T09:40:00Z',
          ticket_state: 'Open_Intake',
        },
      },
    ],
    rightRecords: [
      {
        recordId: 'JNO-WO-4410',
        attributes: {
          work_id: 'JNO-WO-4410',
          external_ref: 'SRQ-311-7701',
          pipe_node: 'VLV-SN-14',
          logged_ist: '10-06-2026 10:00 IST',
          ops_status: 'CREW_DISPATCHED',
        },
      },
      {
        recordId: 'JNO-WO-4418',
        attributes: {
          work_id: 'JNO-WO-4418',
          external_ref: 'NONE',
          pipe_node: 'VLV-SN-22',
          logged_ist: '11-06-2026 14:45 IST',
          ops_status: 'ISOLATION_ACTIVE',
        },
      },
      {
        recordId: 'JNO-WO-4421',
        attributes: {
          work_id: 'JNO-WO-4421',
          external_ref: 'NONE',
          pipe_node: 'VLV-SN-29',
          logged_ist: '11-06-2026 15:10 IST',
          ops_status: 'CREW_DISPATCHED',
        },
      },
    ],
    matchTargets: [
      {
        leftId: 'SRQ-311-7701',
        expectedRightId: 'JNO-WO-4410',
        points: 20,
        plainLanguageHint: 'Notice external_ref = SRQ-311-7701, pipe_node VLV-SN-14, and 04:30 UTC = 10:00 IST!',
        explanation:
          'SRQ-311-7701 matches JNO-WO-4410 via explicit external_ref, shared valve VLV-SN-14, and equivalent timestamp (04:30 UTC = 10:00 IST).',
        citation: 'Civic Service Interop Standard §4.1: Direct external reference + UTC/IST time equivalence.',
      },
      {
        leftId: 'SRQ-311-7709',
        expectedRightId: 'JNO-WO-4418',
        points: 20,
        plainLanguageHint: 'Compare VLV-SN-22 and check timezone conversion: 09:15 UTC + 05:30 = 14:45 IST!',
        explanation:
          'SRQ-311-7709 (VLV-SN-22, 09:15 UTC) matches JNO-WO-4418 (VLV-SN-22, 14:45 IST = 09:15 UTC) on the same valve outage.',
        citation: 'Civic Service Interop Standard §4.3: Non-personal asset node + normalized timestamp window.',
      },
      {
        leftId: 'SRQ-311-7715',
        expectedRightId: 'distinct_no_match',
        points: 20,
        plainLanguageHint: 'JNO-WO-4421 is on VLV-SN-29 (not VLV-SN-22), and SRQ-311-7715 is on Lane-G — check before matching!',
        explanation:
          'SRQ-311-7715 (VLV-SN-22, Lane-G, 09:40 UTC) does NOT match JNO-WO-4421 (VLV-SN-29, 15:10 IST = 09:40 UTC) because they reference different physical valve nodes.',
        citation: 'Civic Service Interop Standard §4.4: Distinct pipe/valve nodes must never be merged by timestamp proximity alone.',
      },
    ],
    schemaMappings: [
      {
        id: 'map_status_enum',
        sourceField: 'JNO.ops_status ("CREW_DISPATCHED")',
        options: [
          { id: 'canonical_status', label: 'canonical.lifecycle_status ("in_progress")' },
          { id: 'canonical_timestamp', label: 'canonical.reported_at_utc' },
          { id: 'canonical_asset_ref', label: 'canonical.linked_asset_id' },
        ],
        expectedOptionId: 'canonical_status',
        points: 10,
        explanation:
          'Department-specific operational enums (CREW_DISPATCHED, ISOLATION_ACTIVE) map to canonical.lifecycle_status values ("in_progress") so Helpline 311 displays consistent status.',
        citation: 'Open311 / Civic Status Enum Mapping v2.1.',
      },
      {
        id: 'map_logged_ist',
        sourceField: 'JNO.logged_ist ("11-06-2026 14:45 IST")',
        options: [
          { id: 'canonical_timestamp', label: 'canonical.reported_at_utc (ISO-8601 UTC, subtract 05:30)' },
          { id: 'canonical_status', label: 'canonical.lifecycle_status' },
          { id: 'canonical_ticket_id', label: 'canonical.source_ticket_id' },
        ],
        expectedOptionId: 'canonical_timestamp',
        points: 10,
        explanation:
          'Converting local IST strings (DD-MM-YYYY HH:mm IST) to canonical ISO-8601 UTC prevents 5.5-hour phantom delays during cross-portal deduplication.',
        citation: 'Temporal Interoperability Rule §2.0: Normalize all cross-system timestamps to UTC.',
      },
    ],
  },
  stages: [
    {
      id: 'stage_ticket_dedup',
      order: 1,
      title: 'Step 1: Match Cross-Portal Tickets & Normalize Time/Status Schemas',
      plainLanguageTitle: 'Step 1: Match Water Tickets & Line Up Time/Status Fields',
      prompt:
        'Match each Helpline 311 ticket to its Jal Nigam work order (or mark Distinct / No Match) using non-personal valve IDs and UTC/IST conversion. Then choose the safest deduplication rule.',
      plainLanguagePrompt:
        'Match each Helpline 311 water ticket to the Jal Nigam repair order (or mark No Match), map the status and time fields, and choose the safest matching rule.',
      hasMatcherTask: true,
      hasSchemaMappingTask: true,
      hints: [
        'IST is UTC + 05:30. Check 09:15 UTC + 05:30 = 14:45 IST.',
        'SRQ-311-7715 is on VLV-SN-22 (Lane-G), whereas JNO-WO-4421 is on VLV-SN-29 — different valves!',
      ],
      options: [
        {
          id: 'opt_non_pii_composite_dedup',
          label: 'Match on normalized UTC window + valve_asset_ref + explicit external_ref, keeping SRQ-311-7715 unmerged for Lane-G inspection.',
          plainLanguageLabel: 'Match using UTC time, valve ID, and reference ID—keep Lane-G ticket 7715 separate.',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage_privacy_provenance_rule',
          outcomeTitle: 'Privacy-Safe Deduplication Rule Selected',
          explanation:
            'Using non-personal valve IDs and UTC-normalized timestamps resolves duplicates accurately without touching personal identifiers.',
          citation: 'Civic Service Interop Standard §4.1–§4.4.',
        },
        {
          id: 'opt_request_phone_aadhaar',
          label: 'Ask both departments to export caller phone numbers or Aadhaar IDs to match tickets faster.',
          plainLanguageLabel: 'Ask both desks to share caller phone numbers or Aadhaar IDs to match tickets.',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage_branch_pii_escalation',
          outcomeTitle: 'Prohibited Personal Identifier Escalation Triggered',
          explanation:
            'Infrastructure repair tickets must NEVER be joined using Aadhaar or raw personal phone numbers when non-personal asset/location keys exist.',
          citation: 'Data Minimization & Non-Personal Interoperability Charter §1.1.',
        },
      ],
    },
    {
      id: 'stage_branch_pii_escalation',
      order: 2,
      isBranchOnly: true,
      title: 'Branch Recovery: Enforce Data Minimization in Cross-Portal Joins',
      plainLanguageTitle: 'Follow-Up Check: Keep Personal Data Out of Ticket Matching',
      prompt:
        'Your previous selection requested Aadhaar/phone exports for infrastructure deduplication. Privacy audit blocked the transfer. What non-personal join strategy should replace it?',
      plainLanguagePrompt:
        'The privacy check blocked sharing phone numbers or Aadhaar IDs. How should the two desks match water repair tickets instead?',
      hints: [
        'Valve IDs, lane sector codes, and normalized timestamps provide clean infrastructure joins with zero PII.',
      ],
      options: [
        {
          id: 'opt_use_non_pii_keys',
          label: 'Replace personal fields with synthetic non-personal join keys (valve_asset_ref + lane_sector + UTC window).',
          plainLanguageLabel: 'Match tickets using non-personal valve IDs, lane codes, and UTC timestamps.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage_privacy_provenance_rule',
          outcomeTitle: 'Data Minimization Restored',
          explanation:
            'Non-personal infrastructure keys achieve deterministic deduplication while protecting citizen privacy.',
          citation: 'Data Minimization & Non-Personal Interoperability Charter §1.2.',
        },
        {
          id: 'opt_skip_dedup',
          label: 'Abandon deduplication completely so crews visit the same valve twice.',
          plainLanguageLabel: 'Stop matching tickets altogether.',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage_privacy_provenance_rule',
          outcomeTitle: 'Duplicate Dispatch Left Unresolved',
          explanation:
            'Skipping deduplication wastes field dispatch capacity when safe non-personal join keys are already available.',
          citation: 'Data Minimization & Non-Personal Interoperability Charter §1.3.',
        },
      ],
    },
    {
      id: 'stage_privacy_provenance_rule',
      order: 2,
      title: 'Step 2: Authoritative Status & Non-Competitive Learning Policy',
      plainLanguageTitle: 'Step 2: Keep Live Repair Status Accurate Across Both Portals',
      prompt:
        'For matched pair SRQ-311-7709 / JNO-WO-4418, H311 says "Open_Intake" while JNO (field custodian) says "ISOLATION_ACTIVE". How should the merged public view resolve status provenance?',
      plainLanguagePrompt:
        'Helpline 311 still says "Open" while the Jal Nigam crew already isolated the valve. Which status should show, and what should happen to the 311 ticket ID?',
      hints: [
        'JNO is the operational field custodian; H311 remains the citizen-facing ticket reference.',
        'Link both IDs via linkedWorkOrderId while displaying JNO field status mapped to canonical enum.',
      ],
      options: [
        {
          id: 'opt_sync_jno_status_preserve_311',
          label: 'Display JNO field status mapped to canonical "in_progress" as authoritative, while keeping SRQ-311-7709 linked via crossReferenceIds[].',
          plainLanguageLabel: 'Show the Jal Nigam crew status as the main update while keeping the 311 ticket ID linked.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Authoritative Status Synced Without Breaking Ticket Tracking',
          explanation:
            'Mapping authoritative field status into canonical enums gives accurate updates without breaking citizen lookup on SRQ-311-7709.',
          citation: 'Open311 / Civic Status Enum Mapping v2.1 & Provenance Policy §3.4.',
        },
        {
          id: 'opt_keep_h311_open_forever',
          label: 'Keep H311 status as "Open_Intake" and close JNO-WO-4418 as a duplicate.',
          plainLanguageLabel: 'Keep the old 311 "Open" label and close the Jal Nigam work order.',
          isOptimal: false,
          points: 5,
          nextStageId: 'debrief',
          outcomeTitle: 'Active Field Work Order Closed By Mistake',
          explanation:
            'Closing the operational work order to favour an intake ticket halts active valve isolation.',
          citation: 'Provenance Policy §3.1.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You resolved cross-portal water grievance duplicates using non-personal valve/lane identifiers, UTC-to-IST schema normalization, status enum mapping, and strict data-minimization rules.',
    plainLanguageSummary:
      'You matched duplicate water-leak tickets using valve IDs and converted times, mapped status labels, and kept personal information out of the process.',
    keyPrinciples: [
      'Normalize timezones (IST <-> UTC) and status enums before cross-portal matching.',
      'Use non-personal infrastructure IDs (valve/lane/sanction codes) instead of Aadhaar or phone numbers.',
      'Anchor live status on the operational custodian while retaining intake ticket IDs in crossReferenceIds[].',
    ],
    plainLanguageTakeaways: [
      'Always convert local times to one standard time before comparing tickets.',
      'Never ask for Aadhaar or phone numbers to match infrastructure repair tickets.',
      'Keep the citizen ticket number linked while showing the crew\'s latest repair status.',
    ],
  },
  officialReferences: [
    {
      id: 'ref_open311_interop',
      title: 'Municipal 311 & Utility Operations Interoperability Profile (Synthetic Standard)',
      sourceVersion: 'SNM-311-INTEROP-2026.2',
      jurisdiction: 'Surya Nagar Municipal Zone (Fictional)',
      effectiveDate: '2026-04-15',
      checkedOn: '2026-06-01',
      verificationStatus: 'verified',
      url: 'https://data.gov.in/',
      note: 'Specifies non-personal service request schemas, UTC timestamp normalization, and authoritative field-status precedence.',
      plainLanguageNote: 'Official sandbox rulebook for linking 311 helpline tickets with utility repair teams.',
    },
    {
      id: 'ref_dpdp_minimization',
      title: 'Data Minimization & Non-Personal Operational Telemetry Reference Note',
      sourceVersion: 'DPDP-MIN-REF-2025.1',
      jurisdiction: 'Union of India (Reference Privacy Guidance)',
      effectiveDate: '2025-01-10',
      checkedOn: '2026-05-15',
      verificationStatus: 'verified',
      url: 'https://www.meity.gov.in/',
      note: 'Reinforces avoiding personal identifiers in cross-department asset and maintenance telemetry workflows.',
      plainLanguageNote: 'Privacy rule explaining why maintenance lists should avoid personal IDs.',
    },
  ],
};
