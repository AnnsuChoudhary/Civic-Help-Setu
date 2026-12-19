const scenario = {
  slug: 'ward-community-hall-deed-split',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'land_building',
  level: 'foundational',
  levelNumber: 1,
  title: 'Ward 14 Community Hall: Split Plot ID & Stale Custody Transfer',
  plainLanguageTitle: 'Ward 14 Community Hall: Two Plot Numbers & an Unsigned Handover',
  subtitle:
    'Reconcile a 2008 revenue land deed, a 2019 municipal building card, an unsigned 2015 handover memo, and a 2025 maintenance ledger with conflicting plot suffixes.',
  plainLanguageSubtitle:
    'Compare four fictional office records for a local community hall to spot why the plot numbers and owner names do not match.',
  jurisdiction: 'Fictional Practice Municipality — Ward 14 (Synthetic Record Linkage Fixture)',
  sourceVersion: 'PAM-SYN-2026.1',
  effectiveDate: '2026-04-01',
  fictionalNotice:
    'Fictional training fixture only. All ward numbers, survey IDs, deeds, handover memos, and maintenance entries are synthetic. Never enter real Aadhaar, PAN, OTPs, passwords, or financial details.',
  summary:
    'A neighborhood hall needs roof waterproofing, but four municipal and revenue registers disagree on whether it sits on Plot 204/A or 204/B and which department holds custody.',
  plainLanguageSummary:
    'A community hall needs roof repairs, but four office files list different plot numbers and caretakers. Find the gaps before sending the file to the wrong desk.',
  problemStatement:
    'Before releasing public maintenance funds or attributing custody, determine which record discrepancies are harmless identifier aliases, which represent genuine provenance gaps, and where to refer the file.',
  plainLanguageProblemStatement:
    'Check which differences are simple numbering updates, which proofs are missing, and which office should verify the records.',
  records: [
    {
      id: 'rec-l1-deed',
      recordType: 'land_deed',
      title: 'Land Parcel Deed Register (SYN-DEED-204A)',
      plainLanguageTitle: 'Land Record (Plot 204/A)',
      authority: 'Fictional District Revenue Office',
      sourceVersion: 'REV-SYN-2008.2',
      effectiveDate: '2008-06-15',
      verificationStatus: 'verified',
      custodian: 'District Education & Civic Trust Cell (per 2008 allotment)',
      parcelId: 'SYN-KH-204/A',
      buildingId: 'Not recorded (vacant parcel at allotment)',
      addressOrZone: 'Ward 14, North Tank Road (Synthetic)',
      areaSqM: 920,
      statedOwner: 'State Revenue Land Bank — Allotted to Civic Education Cell',
      handoverRef: 'Allotment Order REV/W14/2008/44',
      provenanceNote:
        'Certified extract from the 2008 revenue khata. Shows Plot 204/A was never formally mutated after 2012 road-widening sub-division.',
      plainLanguageProvenanceNote:
        'Official 2008 land paper. It has not been updated since a road-widening split in 2012.',
    },
    {
      id: 'rec-l1-building',
      recordType: 'building_card',
      title: 'Municipal Building Asset Card (BLD-W14-CH-09)',
      plainLanguageTitle: 'Building Card (Community Hall #9)',
      authority: 'Fictional Municipal Asset Registry',
      sourceVersion: 'MAR-SYN-2019.4',
      effectiveDate: '2019-11-10',
      verificationStatus: 'verified',
      custodian: 'Municipal Ward Works Division (operational caretaker)',
      parcelId: 'Plot 204-Part (Ward GIS tag W14-P204P)',
      buildingId: 'BLD-W14-CH-09',
      addressOrZone: 'Ward 14, North Tank Road (Synthetic)',
      areaSqM: 640,
      statedOwner: 'Municipal Corporation — Public Hall Inventory',
      handoverRef: 'Completion Certificate MW/2019/118 (references 2015 memo)',
      provenanceNote:
        'Built in 2019 on a 640 sq m footprint after road widening; cites the 2015 handover memo without attaching the revenue mutation order.',
      plainLanguageProvenanceNote:
        'Official building card from 2019. Lists 640 sq m after road widening, but assumes the 2015 handover memo was final.',
    },
    {
      id: 'rec-l1-handover',
      recordType: 'handover_note',
      title: 'Inter-Department Handover Memo (HND-2015-07)',
      plainLanguageTitle: '2015 Handover Note (Unsigned)',
      authority: 'Ward 14 Local Committee (Draft Memo)',
      sourceVersion: 'HND-DRAFT-2015',
      effectiveDate: '2015-03-22',
      verificationStatus: 'unverified',
      custodian: 'Ward 14 Cultural & Civic Committee',
      parcelId: 'Plot 204/A (handwritten correction to 204-Part)',
      buildingId: 'Proposed Hall Site #9',
      addressOrZone: 'North Tank Road',
      areaSqM: 640,
      statedOwner: 'Transferred for Ward Hall Management',
      handoverRef: 'Memo HND-2015-07 (missing Revenue Officer counter-signature)',
      provenanceNote:
        'Contains a handwritten plot correction and lacks the District Revenue Officer signature and official seal.',
      plainLanguageProvenanceNote:
        'A 2015 transfer note with a pen correction on the plot number and no official Revenue Office signature or stamp.',
    },
    {
      id: 'rec-l1-maintenance',
      recordType: 'maintenance_register',
      title: 'Ward Maintenance & Repairs Ledger (MNT-2025-14)',
      plainLanguageTitle: '2025 Repair Register',
      authority: 'Fictional Municipal Engineering Wing',
      sourceVersion: 'ENG-SYN-2025.1',
      effectiveDate: '2025-08-19',
      verificationStatus: 'stale',
      custodian: 'Assistant Engineer — Zone B Repairs',
      parcelId: 'Plot 204/B (keyed in ledger entry)',
      buildingId: 'BLD-W14-CH-09 (listed as Zone B Youth Centre)',
      addressOrZone: 'Ward 14, North Tank Road (Synthetic)',
      areaSqM: 640,
      statedOwner: 'Municipal Engineering Maintenance Roll',
      handoverRef: 'Work Order WO-2025-812 (carried over from 2023 annual contract)',
      provenanceNote:
        'Maintenance roll uses an old alias ("Zone B Youth Centre") and mis-keys Plot 204/B (adjacent pump-house parcel) during manual digitization.',
      plainLanguageProvenanceNote:
        'Repair book from 2025. Calls the hall "Zone B Youth Centre" and typed Plot 204/B instead of 204/A.',
    },
  ],
  linkageFields: [
    {
      key: 'parcelId',
      label: 'Parcel / Plot Identifier',
      plainLanguageLabel: 'Plot Number',
      status: 'conflict',
      uncertaintyImpact: 'high',
      summary: '204/A (Deed) vs 204-Part (Building Card) vs 204/B (Maintenance Ledger).',
      plainLanguageSummary: 'Three different plot labels appear across the four files.',
    },
    {
      key: 'buildingId',
      label: 'Building Asset Code & Name',
      plainLanguageLabel: 'Building Code & Name',
      status: 'alias_variant',
      uncertaintyImpact: 'medium',
      summary: 'BLD-W14-CH-09 appears on both Building Card and Maintenance Ledger under two names.',
      plainLanguageSummary: 'Same building number (BLD-W14-CH-09), but called two different names.',
    },
    {
      key: 'areaSqM',
      label: 'Recorded Land / Footprint Area',
      plainLanguageLabel: 'Plot Size',
      status: 'alias_variant',
      uncertaintyImpact: 'medium',
      summary: '920 sq m (2008 pre-widening deed) vs 640 sq m (2019 post-widening footprint).',
      plainLanguageSummary: 'Size changed from 920 sq m to 640 sq m after road widening.',
    },
    {
      key: 'custodian',
      label: 'Custody & Sign-Off Chain',
      plainLanguageLabel: 'Who Holds Legal Custody',
      status: 'missing_provenance',
      uncertaintyImpact: 'high',
      summary: '2015 Handover Memo lacks Revenue counter-signature; 2008 allotment remains un-mutated.',
      plainLanguageSummary: 'The transfer paper was never signed by the Revenue Office.',
    },
  ],
  stages: [
    {
      id: 'stage-l1-linkage',
      order: 1,
      stageType: 'linkage_audit',
      title: 'Stage 1: Diagnose the Plot & Building Identifier Linkage',
      plainLanguageTitle: 'Step 1: Check Why the Plot Numbers Disagree',
      prompt:
        'Comparing the 2008 Deed (Plot 204/A, 920 sq m), Building Card (204-Part, 640 sq m, BLD-W14-CH-09), and 2025 Maintenance Ledger (Plot 204/B, BLD-W14-CH-09), what is the strongest linkage diagnosis?',
      plainLanguagePrompt:
        'The land deed says 204/A, the building card says 204-Part, and the repair book says 204/B. What is actually going on?',
      hints: [
        'Check whether BLD-W14-CH-09 matches across the Building Card and Maintenance Ledger.',
        'Compare the 2008 area (920 sq m) with the 2019 footprint (640 sq m) and note the 2012 road-widening provenance note.',
        'Plot 204/B in the Maintenance Ledger conflicts with both the 2008 Deed and the 2015 Handover Memo.',
      ],
      plainLanguageHints: [
        'Look at the building code BLD-W14-CH-09 — it is the same on both the building card and repair book.',
        'The 2008 file was written before the 2012 road widening shrank the plot to 640 sq m.',
        'The repair book likely typed 204/B by mistake, so we cannot assume 204/B is the right plot.',
      ],
      options: [
        {
          id: 'l1-s1-opt-a',
          label:
            'Merge all four records automatically under Plot 204/B because the 2025 Maintenance Ledger is the newest date.',
          plainLanguageLabel:
            'Assume Plot 204/B is right just because the repair book is from 2025.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l1-remediate-id',
          outcomeTitle: 'Risky Recency Bias — Adjacent Parcel Conflict',
          explanation:
            'Treating the newest maintenance entry (Plot 204/B) as authoritative would mislink the hall to an adjacent parcel. Maintenance ledgers track work orders, not legal parcel boundaries.',
          plainLanguageExplanation:
            'A newer repair book does not override a land deed. Typing 204/B may point to the next-door pump-house plot.',
          citation: 'Records rec-l1-deed & rec-l1-maintenance; Municipal Asset Linkage Rule §2.1 (Synthetic).',
        },
        {
          id: 'l1-s1-opt-b',
          label:
            'Link BLD-W14-CH-09 as a probable match to the 204/A post-widening footprint (640 sq m), while flagging Plot 204/B in the Maintenance Ledger as a clerical conflict requiring field verification.',
          plainLanguageLabel:
            'Match building BLD-W14-CH-09 to the shrunken 204/A plot, and flag 204/B in the repair book as a likely typing error to verify.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l1-provenance',
          outcomeTitle: 'Accurate Deterministic Linkage with Conflict Flag',
          explanation:
            'You separated an explainable sub-division/area change (920 sq m to 640 sq m after 2012 road widening) from a clerical plot conflict (204/B) without erasing uncertainty.',
          plainLanguageExplanation:
            'Good catch! The building code matches, the size drop fits the road widening, and 204/B is flagged for checking.',
          citation: 'Records rec-l1-deed, rec-l1-building & rec-l1-maintenance; Provenance Standard §3.2.',
        },
        {
          id: 'l1-s1-opt-c',
          label:
            'Delete the 2008 Land Deed from the dossier because its 920 sq m area disagrees with the 2019 Building Card.',
          plainLanguageLabel:
            'Remove the 2008 land deed because 920 sq m does not match 640 sq m.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l1-remediate-id',
          outcomeTitle: 'Provenance Chain Broken',
          explanation:
            'Discarding the root land deed destroys the chain of origin. Area shrinkage after road widening explains the delta and must be preserved in the provenance trail.',
          plainLanguageExplanation:
            'Never throw away the oldest official deed—it explains where the land came from before the road widened.',
          citation: 'Record rec-l1-deed; Archival Non-Destruction Guideline §1.4.',
        },
      ],
    },
    {
      id: 'stage-l1-remediate-id',
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Remediation Check: Preserve Root Provenance & Separate Clerical Errors',
      plainLanguageTitle: 'Quick Review: Keep the Land Deed & Flag the Typing Conflict',
      prompt:
        'Before moving on, review why neither deleting the 2008 deed nor trusting the 2025 ledger blindly resolves the link. Which rule keeps the audit trail intact?',
      plainLanguagePrompt:
        'Let us reset the check: which step keeps both the history and the conflict visible?',
      hints: [
        'Keep the 2008 deed as the root provenance record and annotate the 2012 road-widening area change.',
      ],
      plainLanguageHints: [
        'Keep the old deed, note the road widening, and mark 204/B as needing a check.',
      ],
      options: [
        {
          id: 'l1-rem-opt-a',
          label:
            'Retain rec-l1-deed as root provenance, link BLD-W14-CH-09 provisionally to 204-Part, and tag 204/B as an unresolved clerical discrepancy.',
          plainLanguageLabel:
            'Keep the 2008 deed, provisionally link the building to 204-Part, and flag 204/B to double-check.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-l1-provenance',
          outcomeTitle: 'Audit Trail Restored',
          explanation:
            'Preserving the root deed alongside a flagged discrepancy keeps uncertainty explicit for the verifying officer.',
          plainLanguageExplanation:
            'Great—now every file stays visible with the 204/B mismatch clearly marked.',
          citation: 'Records rec-l1-deed & rec-l1-building; Provenance Standard §3.2.',
        },
      ],
    },
    {
      id: 'stage-l1-provenance',
      order: 2,
      stageType: 'provenance_audit',
      title: 'Stage 2: Assess Custody & Handover Provenance',
      plainLanguageTitle: 'Step 2: Check Who Officially Signed Over Custody',
      prompt:
        'The 2019 Building Card cites the 2015 Handover Memo (HND-2015-07), but HND-2015-07 has a handwritten plot edit and no Revenue Officer counter-signature. How does this affect ownership certainty?',
      plainLanguagePrompt:
        'The 2015 handover note has a pen correction and is missing the Revenue Office signature. What does that mean?',
      hints: [
        'Look at the verificationStatus of rec-l1-handover (unverified) vs rec-l1-deed (verified).',
        'A municipal completion certificate cannot cure a missing revenue mutation order on its own.',
      ],
      plainLanguageHints: [
        'Check the badge on the 2015 handover note—it is marked Unverified.',
        'Without the Revenue Office signature, legal custody is still uncertain.',
      ],
      options: [
        {
          id: 'l1-s2-opt-a',
          label:
            'Declare the Municipal Works Division the legal owner because the building cost was spent from municipal funds in 2019.',
          plainLanguageLabel:
            'Say the city owns the land now because it paid to build the hall in 2019.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l1-corroboration',
          outcomeTitle: 'Unsupported Legal Determination',
          explanation:
            'Construction spending establishes asset creation on the building card, not legal land mutation. Claiming title without Revenue mutation overstates certainty.',
          plainLanguageExplanation:
            'Paying for a building does not automatically transfer legal land ownership without a signed revenue order.',
          citation: 'Records rec-l1-deed & rec-l1-handover; Land Mutation Rule §4.1 (Synthetic).',
        },
        {
          id: 'l1-s2-opt-b',
          label:
            'Mark legal custody as "Provisional / High Uncertainty": operational maintenance rests with Municipal Works, while formal land-custody transfer from Education/Revenue remains unverified.',
          plainLanguageLabel:
            'Mark custody as "Uncertain": the city runs repairs today, but the land transfer paper is still unverified.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l1-corroboration',
          outcomeTitle: 'Uncertainty Properly Calibrated',
          explanation:
            'Separating day-to-day operational caretaking from unverified legal custody prevents misleading decision-makers and highlights the exact missing signature.',
          plainLanguageExplanation:
            'Exact right balance! You showed who maintains the building today while flagging the missing transfer signature.',
          citation: 'Records rec-l1-deed, rec-l1-building & rec-l1-handover; Custody Attribution Policy §2.3.',
        },
      ],
    },
    {
      id: 'stage-l1-corroboration',
      order: 3,
      stageType: 'corroboration_checklist',
      title: 'Stage 3: Select Safe Corroborating Checks & Reject Unsafe Requests',
      plainLanguageTitle: 'Step 3: Pick Safe Proofs to Check (and Reject Bad Requests)',
      prompt:
        'Select every legitimate corroboration document needed to resolve the Plot 204/A vs 204-Part vs 204/B mystery, and reject any unsafe or non-evidence items.',
      plainLanguagePrompt:
        'Tick the official checks that help clear up the plot confusion, and leave out any unsafe or fake proofs.',
      hints: [
        'Look for official survey maps, certified mutation extracts, and municipal asset-register corrections.',
        'Never request citizen Aadhaar numbers, OTPs, or rely on unverified social posts.',
      ],
      plainLanguageHints: [
        'Pick official maps, signed transfer copies, and repair-book corrections.',
        'Skip Aadhaar/OTP requests and social-media rumors.',
      ],
      corroborationChecklist: [
        {
          id: 'l1-chk-survey',
          label: '2012 road-widening sub-division sketch & updated revenue khata extract for Plot 204/A',
          plainLanguageLabel: 'Official 2012 road-widening map showing how Plot 204/A was split',
          required: true,
          reason: 'Confirms whether 204-Part is the remainder of 204/A and rules out 204/B.',
        },
        {
          id: 'l1-chk-countersign',
          label: 'Certified Revenue Office counter-signature or formal Inter-Department Transfer Order',
          plainLanguageLabel: 'Signed copy of the land transfer order from the Revenue Office',
          required: true,
          reason: 'Resolves the unsigned 2015 handover draft (HND-2015-07).',
        },
        {
          id: 'l1-chk-ledger-audit',
          label: 'Engineering Wing work-order cross-check to correct Plot 204/B clerical entry',
          plainLanguageLabel: 'Check with the repair office to fix the Plot 204/B typing error',
          required: true,
          reason: 'Aligns BLD-W14-CH-09 with the verified parcel code.',
        },
      ],
      unsafeClaimsGuard: [
        {
          id: 'l1-guard-aadhaar',
          label: 'Collect Aadhaar numbers and OTPs from Ward Cultural Committee members to prove handover.',
          plainLanguageLabel: 'Ask local committee members for their Aadhaar numbers and OTPs.',
          mustReject: true,
          reason: 'Personal identity numbers and OTPs never establish public land title and violate privacy safeguards.',
        },
        {
          id: 'l1-guard-hearsay',
          label: 'Accept an unverified neighborhood flyer as final proof of municipal ownership.',
          plainLanguageLabel: 'Use an unsigned neighborhood flyer as official proof of ownership.',
          mustReject: true,
          reason: 'Unverified flyers carry no legal provenance and must be flagged as unverified content.',
        },
      ],
      options: [
        {
          id: 'l1-s3-opt-continue',
          label: 'Confirm Corroboration Plan & Proceed to Referral',
          plainLanguageLabel: 'Save Proof Checklist & Go to Final Step',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage-l1-referral',
          outcomeTitle: 'Corroboration Checklist Recorded',
          explanation:
            'Your checklist prioritizes official sub-division sketches and certified handover orders while rejecting personal data collection and unverified flyers.',
          plainLanguageExplanation:
            'You picked the right official records and kept personal IDs and unverified flyers out.',
          citation: 'Civic Data Minimization & Evidence Standards §5.1 (Synthetic).',
        },
      ],
    },
    {
      id: 'stage-l1-referral',
      order: 4,
      stageType: 'responsible_referral',
      title: 'Stage 4: Choose the Responsible Referral Action',
      plainLanguageTitle: 'Step 4: Send the Case to the Right Verification Desk',
      prompt:
        'Urgent roof waterproofing is requested before monsoon, but legal custody between Revenue/Education and Municipal Works is still un-mutated. What is the most responsible referral?',
      plainLanguagePrompt:
        'The hall roof leaks before the rains, but the land transfer is still unverified. What should you do next?',
      hints: [
        'Responsible referral pairs emergency safety/temporary upkeep coordination with a formal joint-desk record reconciliation packet—without pretending title is settled.',
      ],
      plainLanguageHints: [
        'Send the full mismatch packet to the Joint Revenue & Municipal Desk, and keep safety repairs logged separately without claiming land ownership is settled.',
      ],
      options: [
        {
          id: 'l1-s4-opt-a',
          label:
            'Refer the complete provenance packet to the Joint Revenue–Municipal Asset Reconciliation Desk for mutation verification, while routing urgent safety waterproofing through provisional caretaker approval with the Plot 204/B discrepancy flagged.',
          plainLanguageLabel:
            'Send all four records and the flagged errors to the Joint Revenue–Municipal Desk to fix the paperwork, while asking for temporary safety roof-repair approval.',
          isOptimal: true,
          points: 30,
          nextStageId: 'debrief',
          outcomeTitle: 'Responsible Dual-Track Referral Selected',
          explanation:
            'This referral preserves full provenance, avoids an unauthorized ownership ruling, prevents mischarging Plot 204/B, and directs the citizen/official packet to the competent joint reconciliation desk.',
          plainLanguageExplanation:
            'Well done! You did not guess ownership, you stopped the Plot 204/B billing error, and you sent the file to the joint desk that can officially fix it.',
          citation: 'Joint Public Asset Reconciliation Protocol §6.2 & Provisional Safety Rule §2.4 (Synthetic).',
        },
        {
          id: 'l1-s4-opt-b',
          label:
            'Lock the community hall indefinitely and refuse any safety inspection until a civil court decrees ownership.',
          plainLanguageLabel:
            'Lock the hall and block all safety checks until a court case finishes.',
          isOptimal: false,
          points: 10,
          nextStageId: 'debrief',
          outcomeTitle: 'Over-Escalation & Disproportionate Freeze',
          explanation:
            'Inter-departmental record discrepancies should first go to administrative reconciliation between Revenue and Municipal offices rather than locking out public use without a safety hazard.',
          plainLanguageExplanation:
            'This can be fixed by the Revenue and Municipal desks talking to each other—no need to lock the hall immediately.',
          citation: 'Administrative Dispute Triage Guideline §3.1 (Synthetic).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You reconciled the Ward 14 Community Hall dossier by distinguishing a post-2012 road-widening area delta (920 sq m to 640 sq m) from a clerical ledger error (Plot 204/B) and an unsigned 2015 handover draft.',
    plainLanguageSummary:
      'You separated the road-widening size change from the repair-book typing mistake (204/B) and spotted the missing signature on the 2015 handover note.',
    conflictsReconciled: [
      'BLD-W14-CH-09 links across the Building Asset Card and Maintenance Register despite the alias "Zone B Youth Centre".',
      'Plot 204/B in the Maintenance Ledger conflicts with Plot 204/A (Deed) and 204-Part (Building Card) and must be corrected after field verification.',
      'HND-2015-07 lacks Revenue Officer sign-off, keeping legal land custody provisional.',
    ],
    plainLanguageConflictsReconciled: [
      'Same building code (BLD-W14-CH-09) used under two different building names.',
      'Plot 204/B in the repair book needs fixing so repairs are not billed to the pump-house plot.',
      'The 2015 transfer paper still needs an official Revenue Office signature.',
    ],
    responsibleReferralChecklist: [
      'Attach certified 2008 Deed extract + 2012 road-widening sub-division sketch.',
      'Flag unsigned HND-2015-07 as unverified and request formal Inter-Department Transfer Order.',
      'Route to Joint Revenue–Municipal Asset Reconciliation Desk (never treat practice scores as a legal determination).',
    ],
    safeTakeaways: [
      'Never overwrite older deeds with newer maintenance ledgers; preserve the full provenance timeline.',
      'Operational caretaking and legal land title are separate facts—verify both before attributing ownership.',
      'Zero real citizen IDs, OTPs, or financial details are needed to audit public asset records.',
    ],
    plainLanguageSafeTakeaways: [
      'Keep old deeds alongside newer repair books so the history stays clear.',
      'Running repairs on a building does not automatically prove legal land ownership.',
      'Never ask citizens for Aadhaar or OTPs when checking public building files.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-l1-verified',
      title: 'Synthetic Municipal Asset Register & Mutation Reconciliation Standard (2026)',
      sourceVersion: 'MAR-STD-2026.1',
      jurisdiction: 'Fictional Practice State — Urban & Revenue Training Manual',
      effectiveDate: '2026-02-01',
      checkedOn: '2026-11-15',
      verificationStatus: 'verified',
      url: 'https://example.invalid/synthetic-asset-standard-2026',
      note: 'Requires matching parcel sub-division sketches and counter-signed transfer memos before updating custodial ownership fields.',
      plainLanguageNote:
        'Says offices must check split-plot maps and signed transfer orders before changing owner names.',
    },
    {
      id: 'ref-l1-stale',
      title: '2014 Ward Engineering Ledger Coding Circular (Superseded)',
      sourceVersion: 'ENG-CIRC-2014.3',
      jurisdiction: 'Fictional Practice Municipality — Engineering Wing',
      effectiveDate: '2014-05-12',
      checkedOn: '2024-03-10',
      verificationStatus: 'stale',
      url: 'https://example.invalid/stale-engineering-circular-2014',
      note: 'Legacy coding circular from 2014; last checked over 12 months ago and superseded by 2026 GIS parcel tagging.',
      plainLanguageNote:
        'An old 2014 repair-book rule that is out of date—re-check current rules before relying on it.',
    },
    {
      id: 'ref-l1-unverified',
      title: 'Unsigned Ward Noticeboard Flyer Claiming Private Hall Lease',
      sourceVersion: 'UNV-FLYER-2025',
      jurisdiction: 'Unverified Local Pamphlet (Negative Example)',
      effectiveDate: '2025-10-04',
      checkedOn: '2026-11-15',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-flyer',
      note: 'Unverified community flyer with no registry seal or parcel number. Shown strictly as a negative example—do not cite as evidence.',
      plainLanguageNote:
        'An unsigned neighborhood flyer with no official stamp. Do not treat this as real proof.',
    },
  ],
};

export default scenario;
