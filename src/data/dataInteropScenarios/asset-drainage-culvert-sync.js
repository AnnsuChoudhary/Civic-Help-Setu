export const SCENARIO_SCHEMA_VERSION = '1.0.0';
export const DATA_VERSION = '2026.12.1';

export const assetDrainageCulvertSync = {
  slug: 'asset-drainage-culvert-sync',
  schemaVersion: SCENARIO_SCHEMA_VERSION,
  dataVersion: DATA_VERSION,
  domain: 'asset',
  level: 'foundational',
  levelNumber: 1,
  title: 'Level 1 (Assets): Syncing Ward Drainage & Culvert Registers Across Engineering & GIS',
  plainLanguageTitle: 'Level 1 (Assets): Match Drain & Culvert IDs Between Public Works and Map Teams',
  subtitle:
    'Match synthetic non-personal asset codes across two municipal registers, resolve a ward-split duplicate, and align unit schemas without merging distinct assets.',
  plainLanguageSubtitle:
    'Compare two fictional city asset lists to match the same culvert, fix mismatched units, and avoid combining two different drains.',
  jurisdiction: 'Kalyanpur Nagar Nigam (Fictional Municipal Sandbox)',
  sourceVersion: 'KNN-ASSET-SCHEMA-2026.2',
  effectiveDate: '2026-04-01',
  fictionalNotice:
    'Synthetic training fixture only. All asset codes, culvert IDs, wards, and corridors belong to a fictional municipality and contain zero personal or citizen identity data.',
  summary:
    'After Ward 04 split into Ward 04-North and Ward 04-South, Public Works and the Urban GIS Cell maintained separate asset tables with different column names, length units, and legacy IDs.',
  plainLanguageSummary:
    'When a ward was divided into two parts, two city teams kept separate drain lists with different column names and measurements. Match the real pairs and keep separate drains apart.',
  problemStatement:
    'Before scheduling pre-monsoon desilting, reconcile 3 synthetic culvert records between the Public Works Asset Register (PWD-AR) and the Urban GIS Inventory (UGIS) while preserving authoritative asset provenance.',
  plainLanguageProblemStatement:
    'Before monsoon cleaning starts, check 3 fictional culvert records from two city lists so the same drain is not counted twice and two different drains are not merged by mistake.',
  departments: [
    {
      id: 'pwd_ar',
      name: 'Public Works Asset Register (PWD-AR)',
      role: 'Authoritative engineering geometry & structural custodian',
      systemVersion: 'PWD-REG-v3.4',
    },
    {
      id: 'ugis_inv',
      name: 'Urban GIS Asset Inventory (UGIS)',
      role: 'Geospatial ward-layer & maintenance-tag index',
      systemVersion: 'UGIS-LAYER-v2.1',
    },
  ],
  datasetView: {
    leftDepartmentName: 'Public Works Asset Register (PWD-AR)',
    rightDepartmentName: 'Urban GIS Inventory (UGIS)',
    leftRecords: [
      {
        recordId: 'AST-W04-CLV-019',
        attributes: {
          asset_tag: 'AST-W04-CLV-019',
          ward_code: 'W04-N',
          corridor_ref: 'Nala-Sector-B-North',
          span_m: '4.5 m',
          installed_fy: '2019-20',
          status: 'Active',
        },
      },
      {
        recordId: 'AST-W04-CLV-027',
        attributes: {
          asset_tag: 'AST-W04-CLV-027',
          ward_code: 'W04-S',
          corridor_ref: 'Market-Link-Culvert-East',
          span_m: '6.0 m',
          installed_fy: '2021-22',
          status: 'Needs Desilting',
        },
      },
      {
        recordId: 'AST-W04-CLV-031',
        attributes: {
          asset_tag: 'AST-W04-CLV-031',
          ward_code: 'W04-S',
          corridor_ref: 'Station-Feeder-Cross-02',
          span_m: '3.2 m',
          installed_fy: '2023-24',
          status: 'Active',
        },
      },
    ],
    rightRecords: [
      {
        recordId: 'GIS-CLV-4019-N',
        attributes: {
          gis_feature_id: 'GIS-CLV-4019-N',
          legacy_ref: 'W04/CLV/019',
          zone_id: '04-North',
          width_cm: '450 cm',
          survey_year: '2020',
          layer_state: 'verified_active',
        },
      },
      {
        recordId: 'GIS-CLV-4027-OLD',
        attributes: {
          gis_feature_id: 'GIS-CLV-4027-OLD',
          legacy_ref: 'W04/CLV/027-DUP',
          zone_id: '04-South',
          width_cm: '600 cm',
          survey_year: '2022',
          layer_state: 'duplicate_flag',
        },
      },
      {
        recordId: 'GIS-CLV-4099-W',
        attributes: {
          gis_feature_id: 'GIS-CLV-4099-W',
          legacy_ref: 'W04/CLV/099',
          zone_id: '04-South',
          width_cm: '320 cm',
          survey_year: '2021',
          layer_state: 'unmapped_west_spur',
        },
      },
    ],
    matchTargets: [
      {
        leftId: 'AST-W04-CLV-019',
        expectedRightId: 'GIS-CLV-4019-N',
        points: 20,
        plainLanguageHint: 'Look for matching legacy reference W04/CLV/019, 04-North, and 450 cm = 4.5 m.',
        explanation:
          'AST-W04-CLV-019 (4.5 m in W04-N) matches GIS-CLV-4019-N (legacy_ref W04/CLV/019, 04-North, 450 cm).',
        citation: 'KNN Asset Interoperability Standard §2.1: Deterministic crosswalk on legacy asset code + unit-normalized span.',
      },
      {
        leftId: 'AST-W04-CLV-027',
        expectedRightId: 'GIS-CLV-4027-OLD',
        points: 20,
        plainLanguageHint: 'Check legacy_ref W04/CLV/027-DUP in 04-South with 600 cm (= 6.0 m).',
        explanation:
          'AST-W04-CLV-027 (6.0 m in W04-S) corresponds to GIS-CLV-4027-OLD (600 cm, 04-South, flagged duplicate after ward split).',
        citation: 'KNN Asset Interoperability Standard §3.2: Ward-split duplicate consolidation rule.',
      },
      {
        leftId: 'AST-W04-CLV-031',
        expectedRightId: 'distinct_no_match',
        points: 20,
        plainLanguageHint: 'Even though both are 3.2 m / 320 cm in W04-S, check the install year (2023-24 vs 2021) and legacy ref (031 vs 099).',
        explanation:
          'AST-W04-CLV-031 (installed FY 2023-24) is NOT GIS-CLV-4099-W (surveyed 2021, legacy W04/CLV/099 on the west spur). Matching on span + ward alone causes a false-positive merge!',
        citation: 'KNN Asset Interoperability Standard §2.4: Reject attribute-only merges when temporal and corridor identifiers conflict.',
      },
    ],
    schemaMappings: [
      {
        id: 'map_ward',
        sourceField: 'UGIS.zone_id ("04-North")',
        options: [
          { id: 'canonical_ward_code', label: 'canonical.ward_code (normalized "W04-N")' },
          { id: 'canonical_corridor_ref', label: 'canonical.corridor_name' },
          { id: 'canonical_span_meters', label: 'canonical.span_meters' },
        ],
        expectedOptionId: 'canonical_ward_code',
        points: 10,
        explanation:
          'UGIS.zone_id represents the municipal administrative ward after the split and normalizes to canonical.ward_code.',
        citation: 'Local Govt Data Dictionary v2026.2 — Administrative Boundary Key.',
      },
      {
        id: 'map_width',
        sourceField: 'UGIS.width_cm ("450 cm")',
        options: [
          { id: 'canonical_span_meters', label: 'canonical.span_meters (divide cm by 100)' },
          { id: 'canonical_ward_code', label: 'canonical.ward_code' },
          { id: 'canonical_install_fy', label: 'canonical.installed_fiscal_year' },
        ],
        expectedOptionId: 'canonical_span_meters',
        points: 10,
        explanation:
          'UGIS stores width in centimetres while PWD-AR uses metres; mapping requires unit conversion (cm / 100 -> m).',
        citation: 'SI Metric Unit Harmonization Policy §4.1.',
      },
    ],
  },
  stages: [
    {
      id: 'stage_match_assets',
      order: 1,
      title: 'Step 1: Match Cross-Department Asset Records & Map Schemas',
      plainLanguageTitle: 'Step 1: Match the Drains & Align Column Names',
      prompt:
        'Use the interactive matcher to link each PWD-AR culvert record to its true UGIS counterpart (or mark Distinct / No Match), and map the two mismatched UGIS columns to canonical schema fields. Then choose the safest crosswalk policy.',
      plainLanguagePrompt:
        'Match each Public Works culvert with its GIS map entry (or mark No Match if they are different drains), connect the column names, and pick the safest matching rule.',
      hasMatcherTask: true,
      hasSchemaMappingTask: true,
      hints: [
        'Compare BOTH measurements (450 cm = 4.5 m) AND installation/survey dates before linking two records.',
        'Two culverts in the same ward can share a 3.2 m width and still be separate physical structures built in different years.',
      ],
      options: [
        {
          id: 'opt_composite_crosswalk',
          label: 'Use legacy asset code + unit-normalized span + temporal corridor check, keeping 031 and 099 separate.',
          plainLanguageLabel: 'Check ID, converted width, and install year together—do not merge 031 and 099.',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage_provenance_resolution',
          outcomeTitle: 'Deterministic Composite Crosswalk Selected',
          explanation:
            'Combining normalized IDs, unit conversion (cm -> m), and temporal checks prevents silent merging of distinct culverts.',
          citation: 'KNN Asset Interoperability Standard §2.1 & §2.4.',
        },
        {
          id: 'opt_width_ward_only',
          label: 'Auto-merge any records that share the same ward and normalized culvert span (e.g., 3.2 m = 320 cm).',
          plainLanguageLabel: 'Auto-match any drains in the same ward that have the same width.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage_branch_false_merge',
          outcomeTitle: 'False-Positive Merge Detected',
          explanation:
            'Matching solely on ward + width falsely merges AST-W04-CLV-031 (2023-24) with GIS-CLV-4099-W (2021), hiding an unmapped west-spur culvert from desilting crews.',
          citation: 'KNN Asset Interoperability Standard §2.4: Attribute collisions require disambiguation.',
        },
      ],
    },
    {
      id: 'stage_branch_false_merge',
      order: 2,
      isBranchOnly: true,
      title: 'Branch Recovery: Undo False-Positive Culvert Merge',
      plainLanguageTitle: 'Follow-Up Check: Fix the Wrongly Merged Culvert',
      prompt:
        'Your attribute-only rule merged AST-W04-CLV-031 with GIS-CLV-4099-W. Inspection notes show 031 is near Station Feeder while 4099-W is on the West Spur. How do you repair the crosswalk?',
      plainLanguagePrompt:
        'Two different culverts got combined into one row. How should the team separate and log them cleanly?',
      hints: [
        'Never delete an unmapped physical asset just because the other register lacks it.',
        'Record a split-and-quarantine audit entry so GIS retains 4099-W and PWD adds a verification ticket.',
      ],
      options: [
        {
          id: 'opt_split_audit_log',
          label: 'Split the false match, mark GIS-CLV-4099-W as "Unmatched — Field Verify", and preserve both IDs.',
          plainLanguageLabel: 'Separate the two drains, keep both IDs, and flag the unmapped one for a quick check.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage_provenance_resolution',
          outcomeTitle: 'Crosswalk Repaired Without Data Loss',
          explanation:
            'Splitting the false merge and flagging GIS-CLV-4099-W preserves asset visibility and creates an auditable provenance trail.',
          citation: 'Municipal Master Data Stewardship SOP §5.3.',
        },
        {
          id: 'opt_delete_gis_only',
          label: 'Delete GIS-CLV-4099-W from the GIS layer so both tables have the exact same row count.',
          plainLanguageLabel: 'Delete the extra GIS drain so both lists look equal.',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage_provenance_resolution',
          outcomeTitle: 'Physical Asset Dropped From Inventory',
          explanation:
            'Deleting valid field observations to force equal row counts causes silent infrastructure blind spots.',
          citation: 'Municipal Master Data Stewardship SOP §5.1.',
        },
      ],
    },
    {
      id: 'stage_provenance_resolution',
      order: 2,
      title: 'Step 2: Authoritative Provenance & Duplicate Resolution',
      plainLanguageTitle: 'Step 2: Pick the Trusted Master Record & Merge the Duplicate',
      prompt:
        'For AST-W04-CLV-027 / GIS-CLV-4027-OLD, UGIS carries a "duplicate_flag" from the ward split and has a 2022 survey year, while PWD-AR holds the active engineering span and desilting status. Which record anchors the canonical master?',
      plainLanguagePrompt:
        'Both teams listed culvert 027, and the GIS copy has an old duplicate tag. Which record should be the main source of truth while keeping the old ID traceable?',
      hints: [
        'Each field group has an authoritative custodian: PWD-AR owns structural/maintenance status; UGIS owns map coordinates.',
        'Keep the superseded GIS legacy ID in an alias/lineage array rather than erasing it.',
      ],
      options: [
        {
          id: 'opt_custodian_provenance_merge',
          label: 'Anchor structural fields on PWD-AR (authoritative custodian), retire the duplicate GIS tag, and store GIS-CLV-4027-OLD in lineageAliases[].',
          plainLanguageLabel: 'Use PWD-AR for repair details, retire the duplicate tag, and save the old GIS ID in history.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Provenance-Preserving Duplicate Resolution Complete',
          explanation:
            'Field-level custodian provenance avoids overwriting active engineering status while lineageAliases[] keeps old links resolvable.',
          citation: 'Open Civic Data Provenance Guidelines §6.2.',
        },
        {
          id: 'opt_overwrite_newest_timestamp',
          label: 'Pick whichever system had the most recent batch import timestamp and discard all legacy IDs.',
          plainLanguageLabel: 'Keep whichever file was saved last and erase the older IDs.',
          isOptimal: false,
          points: 5,
          nextStageId: 'debrief',
          outcomeTitle: 'Provenance Lost & Stale Overwrite Risk',
          explanation:
            'Batch import timestamps reflect file-sync timing, not engineering verification, and discarding legacy IDs breaks downstream grievance links.',
          citation: 'Open Civic Data Provenance Guidelines §6.1.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You practiced reconciling synthetic municipal asset records across Public Works and Urban GIS using unit normalization, non-personal asset codes, and custodian-based provenance.',
    plainLanguageSummary:
      'You matched fictional drain records across two city lists, fixed unit mismatches, avoided a wrong merge, and kept old IDs traceable.',
    keyPrinciples: [
      'Never auto-merge municipal assets on ward + dimension alone without checking corridor and temporal metadata.',
      'Normalize units explicitly (e.g., cm -> m) inside schema mappings and document conversion formulas.',
      'Preserve superseded IDs in lineageAliases[] so historical work orders and inspections remain traceable.',
    ],
    plainLanguageTakeaways: [
      'Always check both measurements and dates before combining two records.',
      'Convert units clearly (450 cm = 4.5 m) so teams compare apples to apples.',
      'Save old IDs in a history list instead of deleting them.',
    ],
  },
  officialReferences: [
    {
      id: 'ref_egov_data_standards',
      title: 'MeitY / NeGD National Data Sharing & Interoperability Framework (Reference Model)',
      sourceVersion: 'NDSAP-Metadata-v2.0',
      jurisdiction: 'Union of India (Reference Metadata Guidance)',
      effectiveDate: '2024-05-15',
      checkedOn: '2026-04-01',
      verificationStatus: 'verified',
      url: 'https://data.gov.in/',
      note: 'Reference guidance for standardized municipal metadata fields, provenance attribution, and non-personal open asset catalogues.',
      plainLanguageNote: 'National guidance explaining how public datasets share clear column names and source details.',
    },
    {
      id: 'ref_legacy_ward_gazette',
      title: 'Kalyanpur Municipal Ward Re-numbering Gazette Draft (Archived)',
      sourceVersion: 'KNN-WARD-2023-DRAFT',
      jurisdiction: 'Kalyanpur Nagar Nigam (Fictional)',
      effectiveDate: '2023-03-10',
      checkedOn: '2024-01-15',
      verificationStatus: 'stale',
      url: 'https://example.invalid/stale-ward-gazette',
      note: 'Stale pre-split ward boundary draft from 2023; re-verify against the 2026 active ward boundary table before applying crosswalks.',
      plainLanguageNote: 'Older 2023 ward map draft—check the newer 2026 map before relying on old ward numbers.',
    },
  ],
};
