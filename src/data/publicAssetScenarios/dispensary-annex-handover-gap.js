const scenario = {
  slug: 'dispensary-annex-handover-gap',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'handover_maintenance',
  level: 'intermediate',
  levelNumber: 2,
  title: 'North Ward Dispensary Annex: Un-mutated Wing & Maintenance Drift',
  plainLanguageTitle: 'North Ward Clinic Annex: Missing Handover Sign-Off & Wrong Ward Billing',
  subtitle:
    'Trace why a 2022 clinic annex appears on a neighboring ward maintenance roll while its 2023 handover note remains an undated draft.',
  plainLanguageSubtitle:
    'Investigate why a clinic room is billed under the next ward and why its handover paper has no date or signature.',
  jurisdiction: 'Fictional Practice Municipality — Ward 07 & Ward 08 Boundary (Synthetic Fixture)',
  sourceVersion: 'PAM-SYN-2026.2',
  effectiveDate: '2026-05-15',
  fictionalNotice:
    'Fictional training fixture only. All clinic IDs, survey numbers, trust names, and repair bills are synthetic. Never enter real Aadhaar, PAN, OTPs, passwords, or financial details.',
  summary:
    'Backup generator and plumbing repairs for Dispensary Annex Wing B were halted after audit software flagged a ward-code mismatch and an unsigned handover draft.',
  plainLanguageSummary:
    'Repairs for a local clinic wing were paused because the repair book lists the wrong ward number and the handover note is unsigned.',
  problemStatement:
    'Reconcile a 1998 trust-allotted land deed, a 2022 building annex card, an undated 2023 handover draft, and a 2026 maintenance ledger showing cross-ward billing.',
  plainLanguageProblemStatement:
    'Check all four clinic records to separate repair-billing mistakes from missing legal handover proof.',
  records: [
    {
      id: 'rec-l2-deed',
      recordType: 'land_deed',
      title: 'Survey 88 Health Reserve Deed (SYN-DEED-088)',
      plainLanguageTitle: '1998 Land Deed (Survey 88)',
      authority: 'Fictional Land Records & Trust Cell',
      sourceVersion: 'LND-SYN-1998.1',
      effectiveDate: '1998-09-01',
      verificationStatus: 'verified',
      custodian: 'Civic Health & Sanitation Trust (Public Reserve)',
      parcelId: 'SYN-SURV-88',
      buildingId: 'Main Dispensary Block A (1998)',
      addressOrZone: 'Ward 07, Station Bazaar Lane (Synthetic)',
      areaSqM: 1400,
      statedOwner: 'Public Health Reserve Land (Managed via Civic Health Trust)',
      handoverRef: 'Grant Order HLT/1998/09',
      provenanceNote:
        'Original 1998 reserve grant for 1,400 sq m in Ward 07. No private sale or partition has ever been recorded.',
      plainLanguageProvenanceNote:
        'Verified 1998 land record setting aside 1,400 sq m in Ward 07 for public health use.',
    },
    {
      id: 'rec-l2-building',
      recordType: 'building_card',
      title: 'Building Annex Asset Card (BLD-W07-DX-02)',
      plainLanguageTitle: '2022 Clinic Annex Building Card',
      authority: 'Fictional Municipal Health Infrastructure Unit',
      sourceVersion: 'MHI-SYN-2022.3',
      effectiveDate: '2022-07-20',
      verificationStatus: 'verified',
      custodian: 'Municipal Health Infrastructure Unit',
      parcelId: 'SYN-SURV-88 (eastern setback)',
      buildingId: 'BLD-W07-DX-02',
      addressOrZone: 'Ward 07, Station Bazaar Lane (Synthetic)',
      areaSqM: 310,
      statedOwner: 'Municipal Health Infrastructure — Annex Wing B',
      handoverRef: 'Temporary Occupancy Memo MHI/2022/409',
      provenanceNote:
        'Constructed inside Survey 88 eastern setback under an emergency clinic expansion grant; awaits permanent asset-to-land linkage certificate.',
      plainLanguageProvenanceNote:
        'Official 2022 building card for the new clinic wing built inside Survey 88, waiting for final land linkage.',
    },
    {
      id: 'rec-l2-handover',
      recordType: 'handover_note',
      title: 'Draft Handover Note to Urban Primary Health Cell (HND-2023-DRAFT)',
      plainLanguageTitle: 'Undated 2023 Handover Draft',
      authority: 'Urban Primary Health Cell (Unconfirmed)',
      sourceVersion: 'HND-UNCONF-2023',
      effectiveDate: '2023-02-01',
      verificationStatus: 'unverified',
      custodian: 'Unassigned (Pending Witness Sign-off)',
      parcelId: 'Survey 88 (parcel boundary sketch missing)',
      buildingId: 'Annex Wing B (asset code omitted)',
      addressOrZone: 'Station Bazaar Lane',
      areaSqM: 310,
      statedOwner: 'Proposed Transfer to Urban Primary Health Cell',
      handoverRef: 'Draft File HND-2023-DRAFT (no date stamp, no asset code, no witness)',
      provenanceNote:
        'Unsigned draft found in annex folder: omits BLD-W07-DX-02 code, lacks witness signatures, and carries no transfer date.',
      plainLanguageProvenanceNote:
        'An unsigned draft note with no date, no building code, and no witness signatures.',
    },
    {
      id: 'rec-l2-maintenance',
      recordType: 'maintenance_register',
      title: 'Shared Ward Utilities & Generator Ledger (MNT-2026-W08)',
      plainLanguageTitle: '2026 Generator & Plumbing Repair Book',
      authority: 'Fictional Zonal Maintenance Contractor Desk',
      sourceVersion: 'ZMC-SYN-2026.1',
      effectiveDate: '2026-01-18',
      verificationStatus: 'stale',
      custodian: 'Zone North Electrical & Plumbing Pool (Ward 08 Budget Head)',
      parcelId: 'SYN-SURV-88 (correct survey, wrong ward prefix)',
      buildingId: 'BLD-W07-DX-02 (charged under Ward 08 School Cluster)',
      addressOrZone: 'Tagged Ward 08 (adjacent ward boundary)',
      areaSqM: 310,
      statedOwner: 'Bundled under Ward 08 Maintenance Contract',
      handoverRef: 'AMC Contract ZMC/W08/2024/19',
      provenanceNote:
        'Annual maintenance contractor bundled the annex generator with neighboring Ward 08 school feeders without updating the asset ward tag.',
      plainLanguageProvenanceNote:
        'Repair contractor grouped this Ward 07 clinic wing under a Ward 08 school contract by mistake.',
    },
  ],
  linkageFields: [
    {
      key: 'parcelId',
      label: 'Survey Parcel & Setback Reference',
      plainLanguageLabel: 'Survey Number',
      status: 'aligned',
      uncertaintyImpact: 'low',
      summary: 'SYN-SURV-88 aligns across Deed, Building Card, and Maintenance Ledger.',
      plainLanguageSummary: 'All main files point to Survey 88.',
    },
    {
      key: 'addressOrZone',
      label: 'Ward / Jurisdiction Code',
      plainLanguageLabel: 'Ward Number',
      status: 'conflict',
      uncertaintyImpact: 'high',
      summary: 'Ward 07 (Deed & Building Card) vs Ward 08 (Maintenance Contract tag).',
      plainLanguageSummary: 'The deed says Ward 07, but the repair bill says Ward 08.',
    },
    {
      key: 'buildingId',
      label: 'Asset Tag Presence',
      plainLanguageLabel: 'Building Code Listed?',
      status: 'missing_provenance',
      uncertaintyImpact: 'medium',
      summary: 'BLD-W07-DX-02 present on Building Card and Ledger, omitted on Draft Handover Note.',
      plainLanguageSummary: 'The handover draft left out the building code BLD-W07-DX-02.',
    },
    {
      key: 'custodian',
      label: 'Custodial Transfer Sign-Off',
      plainLanguageLabel: 'Signed Custody Transfer',
      status: 'missing_provenance',
      uncertaintyImpact: 'high',
      summary: '2023 handover draft is undated and unsigned; custody remains split across three units.',
      plainLanguageSummary: 'No signed handover exists yet between the builders and the health cell.',
    },
  ],
  stages: [
    {
      id: 'stage-l2-linkage',
      order: 1,
      stageType: 'linkage_audit',
      title: 'Stage 1: Explain the Ward 07 vs Ward 08 Maintenance Drift',
      plainLanguageTitle: 'Step 1: Find Why the Repair Book Says Ward 08',
      prompt:
        'Survey 88 sits in Ward 07 on both the 1998 Deed and 2022 Building Card, yet the 2026 Maintenance Ledger charges BLD-W07-DX-02 to a Ward 08 contract. What does this prove?',
      plainLanguagePrompt:
        'The land deed and building card both say Ward 07, but the repair bill says Ward 08. What happened?',
      hints: [
        'Check whether the parcel changed wards or whether the maintenance contractor bundled contracts across a ward boundary.',
        'Look at rec-l2-maintenance provenanceNote: the generator was grouped with a neighboring Ward 08 school feeder.',
      ],
      plainLanguageHints: [
        'The building did not move—Survey 88 is still in Ward 07.',
        'The repair contractor grouped it under a Ward 08 contract for convenience.',
      ],
      options: [
        {
          id: 'l2-s1-opt-a',
          label:
            'Recognize Survey 88 as a valid Ward 07 parcel link, and flag the Ward 08 maintenance tag as a cross-ward contract bundling error rather than a land boundary change.',
          plainLanguageLabel:
            'Confirm the clinic is in Ward 07 on Survey 88, and flag the Ward 08 repair tag as a billing grouping mistake.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l2-provenance',
          outcomeTitle: 'Contract Drift Separated from Land Boundary',
          explanation:
            'You correctly identified that contractor billing bundles do not alter ward boundaries or land title.',
          plainLanguageExplanation:
            'Spot on! Repair contracts often cross ward lines, but that does not change where the land belongs.',
          citation: 'Records rec-l2-deed, rec-l2-building & rec-l2-maintenance; Asset Tagging Standard §2.6.',
        },
        {
          id: 'l2-s1-opt-b',
          label:
            'Re-assign Survey 88 into Ward 08 inside the Land Deed register so it matches the 2026 contractor bill.',
          plainLanguageLabel:
            'Change the 1998 land deed to say Ward 08 so it matches the repair bill.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l2-remediate-ward',
          outcomeTitle: 'Improper Land Record Mutation',
          explanation:
            'Altering a verified land deed to match a contractor billing error corrupts spatial provenance and violates ward boundary governance.',
          plainLanguageExplanation:
            'Never change a verified land deed just to match a contractor repair bill.',
          citation: 'Record rec-l2-deed; Ward Boundary Integrity Rule §1.2.',
        },
      ],
    },
    {
      id: 'stage-l2-remediate-ward',
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Remediation Check: Contractor Ledgers Never Override Boundary Deeds',
      plainLanguageTitle: 'Quick Review: Fix the Repair Tag, Not the Land Deed',
      prompt:
        'Why must the Ward 08 tag be corrected in the maintenance ledger rather than editing the 1998 Land Deed?',
      plainLanguagePrompt:
        'Why should we fix the repair book instead of changing the 1998 land deed?',
      hints: [
        'Deeds are authoritative for ward/survey location; maintenance logs track service contracts.',
      ],
      plainLanguageHints: [
        'Land deeds define where the plot sits; repair books only track bills.',
      ],
      options: [
        {
          id: 'l2-rem-opt-a',
          label:
            'Preserve Ward 07 on the Deed and Building Card, and log a Ward-Code Correction Notice for the Zonal Maintenance Ledger.',
          plainLanguageLabel:
            'Keep Ward 07 on the deed and building card, and request a billing fix in the repair book.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-l2-provenance',
          outcomeTitle: 'Boundary Integrity Restored',
          explanation:
            'Keeping authoritative parcel coordinates intact while issuing a billing correction preserves clean provenance.',
          plainLanguageExplanation:
            'Great—the land record stays accurate and the repair tag is queued for correction.',
          citation: 'Records rec-l2-deed & rec-l2-maintenance; Ward Boundary Integrity Rule §1.2.',
        },
      ],
    },
    {
      id: 'stage-l2-provenance',
      order: 2,
      stageType: 'provenance_audit',
      title: 'Stage 2: Evaluate the Undated Handover Draft & Unverified Trust Rumor',
      plainLanguageTitle: 'Step 2: Judge the Unsigned Handover Draft & Local Rumor',
      prompt:
        'HND-2023-DRAFT has no date, no witness, and no asset ID, while an unverified flyer claims Survey 88 belongs to a private trust. How should both be classified?',
      plainLanguagePrompt:
        'The 2023 handover paper has no date or signature, and an unverified post says the land is private. How should you treat them?',
      hints: [
        'Check rec-l2-deed (Public Health Reserve since 1998) vs the unverified community post.',
        'An unsigned draft cannot establish custodial transfer to the Urban Primary Health Cell.',
      ],
      plainLanguageHints: [
        'The 1998 deed proves public health reserve status; the flyer has no verification.',
        'The undated draft still needs formal completion before custody transfers.',
      ],
      options: [
        {
          id: 'l2-s2-opt-a',
          label:
            'Flag HND-2023-DRAFT as incomplete provenance requiring formal ratification, and isolate the private-trust flyer as unverified content contradicted by the 1998 Public Reserve Deed.',
          plainLanguageLabel:
            'Mark the handover draft as incomplete, and badge the private-land flyer as Unverified because the 1998 deed shows public reserve land.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l2-corroboration',
          outcomeTitle: 'Accurate Provenance & Rumor Triage',
          explanation:
            'You distinguished an incomplete internal draft (remediable via sign-off) from an unverified external claim while citing the 1998 grant order.',
          plainLanguageExplanation:
            'Well reasoned! You kept the unverified flyer separate from official proof and flagged the missing handover signatures.',
          citation: 'Records rec-l2-deed & rec-l2-handover; Provenance Verification Standard §4.0.',
        },
        {
          id: 'l2-s2-opt-b',
          label:
            'Accept HND-2023-DRAFT as legally complete and halt clinic services due to the private-trust flyer.',
          plainLanguageLabel:
            'Treat the unsigned draft as final and close the clinic because of the flyer.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l2-corroboration',
          outcomeTitle: 'Double Provenance Error',
          explanation:
            'Accepting an undated draft creates false certainty, while closing a public clinic on an unverified flyer ignores the verified 1998 reserve deed.',
          plainLanguageExplanation:
            'An unsigned draft is not final, and an unverified flyer cannot override a 1998 public land deed.',
          citation: 'Records rec-l2-deed & rec-l2-handover; Anti-Disinformation Triage §2.2.',
        },
      ],
    },
    {
      id: 'stage-l2-corroboration',
      order: 3,
      stageType: 'corroboration_checklist',
      title: 'Stage 3: Build the Clinic Annex Verification Checklist',
      plainLanguageTitle: 'Step 3: Pick Proofs Needed to Unblock Clinic Repairs',
      prompt:
        'Choose the valid corroboration checks required to link BLD-W07-DX-02 cleanly and reject unsafe or irrelevant actions.',
      plainLanguagePrompt:
        'Pick the real office checks needed to clear the clinic repairs, and reject unsafe asks.',
      hints: [
        'You need setback linkage to Survey 88, a signed handover certificate, and a ward-tag amendment in the AMC ledger.',
      ],
      plainLanguageHints: [
        'Pick the site-plan check, signed handover certificate, and repair-contract ward fix.',
      ],
      corroborationChecklist: [
        {
          id: 'l2-chk-setback',
          label: 'Certified Survey 88 site sketch confirming BLD-W07-DX-02 footprint inside eastern setback',
          plainLanguageLabel: 'Site sketch showing the new wing sits inside Survey 88',
          required: true,
          reason: 'Binds the 2022 building card to the 1998 reserve land deed.',
        },
        {
          id: 'l2-chk-handover-sign',
          label: 'Dated & witness-signed Handover Certificate naming BLD-W07-DX-02 to Urban Primary Health Cell',
          plainLanguageLabel: 'Dated, signed handover paper listing building code BLD-W07-DX-02',
          required: true,
          reason: 'Replaces the defective undated draft HND-2023-DRAFT.',
        },
        {
          id: 'l2-chk-amc-split',
          label: 'AMC billing addendum re-tagging BLD-W07-DX-02 under Ward 07 health asset head',
          plainLanguageLabel: 'Contract note moving the clinic generator back under Ward 07 billing',
          required: true,
          reason: 'Resolves cross-ward audit block without interrupting clinic power.',
        },
      ],
      unsafeClaimsGuard: [
        {
          id: 'l2-guard-patient-ids',
          label: 'Attach clinic patient Aadhaar or phone OTP logs to prove the annex is active.',
          plainLanguageLabel: 'Attach patient Aadhaar numbers or OTPs to prove the clinic is open.',
          mustReject: true,
          reason: 'Patient identity and health records are strictly off-limits for public asset linkage.',
        },
        {
          id: 'l2-guard-trust-bank',
          label: 'Request private bank account statements from neighboring shopkeepers.',
          plainLanguageLabel: 'Ask nearby shopkeepers for their bank statements.',
          mustReject: true,
          reason: 'Financial records of private citizens are irrelevant and unsafe.',
        },
      ],
      options: [
        {
          id: 'l2-s3-opt-continue',
          label: 'Lock Verification Checklist & Choose Referral Route',
          plainLanguageLabel: 'Save Checklist & Go to Final Step',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage-l2-referral',
          outcomeTitle: 'Clinic Annex Checklist Verified',
          explanation:
            'Your checklist focuses strictly on survey sketches, signed custodial orders, and AMC ledger corrections while protecting patient privacy.',
          plainLanguageExplanation:
            'Great—every selected item is safe, relevant, and protects patient privacy.',
          citation: 'Health Asset Audit Privacy & Linkage Standard §3.4 (Synthetic).',
        },
      ],
    },
    {
      id: 'stage-l2-referral',
      order: 4,
      stageType: 'responsible_referral',
      title: 'Stage 4: Responsible Referral for Essential Clinic Maintenance',
      plainLanguageTitle: 'Step 4: Route the File Without Shutting Down Patient Care',
      prompt:
        'The clinic annex needs backup power restoration this week, while formal handover ratification takes 2–3 weeks. Which referral action is most responsible?',
      plainLanguagePrompt:
        'The clinic needs power repairs now, while signed paperwork takes two weeks. What is the right referral?',
      hints: [
        'Use an essential-services interim maintenance ticket paired with a formal Health–Municipal Estates handover ratification referral.',
      ],
      plainLanguageHints: [
        'Send the file to Health & Estates to finish the handover paper, and keep emergency generator repairs going under Ward 07 health tracking.',
      ],
      options: [
        {
          id: 'l2-s4-opt-a',
          label:
            'Refer HND-2023-DRAFT and Survey 88 linkage packet to the Municipal Estates & Health Cell Reconciliation Desk for formal handover sign-off, while issuing an interim Ward 07 essential-clinic maintenance authorization.',
          plainLanguageLabel:
            'Send the records to the Estates & Health Desk to finish the signed handover, and allow emergency Ward 07 power repairs in the meantime.',
          isOptimal: true,
          points: 30,
          nextStageId: 'debrief',
          outcomeTitle: 'Responsible Essential-Service Referral',
          explanation:
            'Balances strict record governance with continuity of an essential neighborhood health facility, without treating provisional authorization as final title.',
          plainLanguageExplanation:
            'Smart referral! The clinic keeps power while the Estates and Health offices fix the missing handover signatures.',
          citation: 'Essential Civic Facility Continuity & Estates Reconciliation Protocol §5.2.',
        },
        {
          id: 'l2-s4-opt-b',
          label:
            'Approve permanent ownership transfer in the software automatically so the contractor invoice clears faster.',
          plainLanguageLabel:
            'Click "Approved" on ownership transfer yourself just so the repair bill pays out faster.',
          isOptimal: false,
          points: 5,
          nextStageId: 'debrief',
          outcomeTitle: 'Unauthorized Custodial Override',
          explanation:
            'Falsifying or bypassing missing handover signatures to speed up billing creates audit liability and hides real custody gaps.',
          plainLanguageExplanation:
            'Never mark an unsigned transfer as approved just to pay a bill quickly.',
          citation: 'Audit Non-Bypass Rule §1.1 (Synthetic).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You untangled the North Ward Dispensary Annex mystery by isolating a Ward 08 contractor billing drift from the verified Ward 07 Survey 88 land grant, flagging the incomplete 2023 handover draft, and rejecting an unverified private-trust flyer.',
    plainLanguageSummary:
      'You proved Survey 88 is in Ward 07, caught the Ward 08 contractor billing mix-up, flagged the unsigned handover draft, and rejected the unverified flyer.',
    conflictsReconciled: [
      'Survey 88 aligns across the 1998 Deed, 2022 Annex Building Card, and 2026 Ledger.',
      'Ward 08 tag in the Maintenance Ledger reflects contractor bundling, not a parcel shift.',
      'HND-2023-DRAFT lacks date, asset code, and witness sign-off.',
    ],
    plainLanguageConflictsReconciled: [
      'Survey 88 matches across the main files.',
      'The Ward 08 label came from a contractor bundle and needs a billing fix.',
      'The 2023 handover paper must be re-issued with dates and signatures.',
    ],
    responsibleReferralChecklist: [
      'Attach Survey 88 eastern setback sketch linking BLD-W07-DX-02.',
      'Route to Municipal Estates & Health Cell Reconciliation Desk for formal handover certificate.',
      'Separate interim essential-clinic power maintenance from final custodial transfer.',
    ],
    safeTakeaways: [
      'Maintenance billing codes often drift across wards; always verify against the underlying survey parcel.',
      'Never include patient identifiers or citizen financial documents in asset-linkage packets.',
      'Uncorroborated flyers cannot override certified reserve deeds.',
    ],
    plainLanguageSafeTakeaways: [
      'Always check the land survey number before trusting a ward tag on a repair bill.',
      'Keep patient IDs and citizen bank details out of building paperwork.',
      'Unverified flyers are not legal proof.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-l2-verified',
      title: 'Urban Health Facility Handover & Asset Tagging Guidelines (2026)',
      sourceVersion: 'UHF-TAG-2026.2',
      jurisdiction: 'Fictional Practice State — Health & Municipal Directorate',
      effectiveDate: '2026-03-10',
      checkedOn: '2026-11-20',
      verificationStatus: 'verified',
      url: 'https://example.invalid/synthetic-health-handover-2026',
      note: 'Mandates dated, witness-signed handover certificates carrying unique building asset codes before custodial transfer.',
      plainLanguageNote:
        'Requires a dated, signed paper with the building code before health offices take over custody.',
    },
    {
      id: 'ref-l2-stale',
      title: '2021 Zonal AMC Contractor Ward-Bundling Memo (Stale)',
      sourceVersion: 'ZMC-OLD-2021',
      jurisdiction: 'Fictional Practice Municipality — Zonal Contracts',
      effectiveDate: '2021-04-01',
      checkedOn: '2024-02-15',
      verificationStatus: 'stale',
      url: 'https://example.invalid/stale-amc-bundling-2021',
      note: 'Legacy 2021 memo allowing cross-ward contractor pooling; flagged stale (>12 months since review) and superseded by ward-tagged accounting.',
      plainLanguageNote:
        'Old 2021 contractor memo that allowed mixing wards on one bill—now out of date.',
    },
    {
      id: 'ref-l2-unverified',
      title: 'Unverified Neighborhood Flyer Claiming Private Trust Ownership of Survey 88',
      sourceVersion: 'UNV-POST-2026',
      jurisdiction: 'Unverified Social Post (Negative Example)',
      effectiveDate: '2026-01-05',
      checkedOn: '2026-11-20',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-trust-post',
      note: 'Contains no deed registration number or survey citation. Flagged as unverified content.',
      plainLanguageNote:
        'An unverified flyer with no deed number. Shown only as a bad example.',
    },
  ],
};

export default scenario;
