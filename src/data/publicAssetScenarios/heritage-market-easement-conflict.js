const scenario = {
  slug: 'heritage-market-easement-conflict',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'multi_agency_easement',
  level: 'advanced',
  levelNumber: 3,
  title: 'Old Canal Market Shed & Drain Easement: Multi-Agency Provenance Conflict',
  plainLanguageTitle: 'Old Canal Market Shed: Expired License, Drain Buffer & Competing Claims',
  subtitle:
    'Reconcile a 1985 Irrigation drain-buffer khata, a 2011 Municipal shed card, an expired 2017 maintenance license, and a 2026 electrical ledger while rejecting an unverified private-auction rumor.',
  plainLanguageSubtitle:
    'Sort out a tricky conflict between Irrigation, Revenue, and City Market records—and spot why an expired upkeep license is not ownership.',
  jurisdiction: 'Fictional Practice District — Canal Ward 03 (Synthetic Multi-Agency Fixture)',
  sourceVersion: 'PAM-SYN-2026.3',
  effectiveDate: '2026-06-01',
  fictionalNotice:
    'Fictional training fixture only. All canal parcel IDs, shed numbers, stall ledgers, and agency names are synthetic. Never enter real Aadhaar, PAN, OTPs, passwords, or financial details.',
  summary:
    'Municipal Market Shed #4 serves 28 synthetic produce vendors above a stormwater culvert, but Irrigation, Municipal Estates, and Market Maintenance files disagree on jurisdiction and an unverified petition claims the shed was auctioned privately.',
  plainLanguageSummary:
    'A market shed sits next to an old storm drain. Three government offices have conflicting files, and an unverified rumor says the shed was sold privately.',
  problemStatement:
    'Evaluate multi-agency provenance where a conditional maintenance license expired in 2022, boundary sketches disagree, and any hasty decision risks either drain safety or unfair vendor displacement.',
  plainLanguageProblemStatement:
    'Check who actually holds the land, why the 2017 upkeep license expired, and which joint office must review the case safely.',
  records: [
    {
      id: 'rec-l3-deed',
      recordType: 'land_deed',
      title: 'Canal Poramboke & Storm Drain Buffer Khata (SYN-IRR-412)',
      plainLanguageTitle: '1985 Irrigation Drain-Buffer Land Record',
      authority: 'Fictional Irrigation & Revenue Joint Register',
      sourceVersion: 'IRR-SYN-1985.4',
      effectiveDate: '1985-11-04',
      verificationStatus: 'verified',
      custodian: 'State Irrigation & Flood Drainage Department',
      parcelId: 'SYN-MKT-412 (Drain Buffer Strip)',
      buildingId: 'Open Culvert & Inspection Walkway (1985)',
      addressOrZone: 'Canal Ward 03, East Culvert Road (Synthetic)',
      areaSqM: 1180,
      statedOwner: 'State Irrigation Public Drain Reserve (Non-alienable easement)',
      handoverRef: 'Gazette Notification IRR/1985/412',
      provenanceNote:
        'Certified 1985 drain-buffer reserve entry. Prohibits permanent private alienation without state de-notification.',
      plainLanguageProvenanceNote:
        'Official 1985 record reserving this strip for storm-drain safety; cannot be privately sold without high-level de-notification.',
    },
    {
      id: 'rec-l3-building',
      recordType: 'building_card',
      title: 'Municipal Vegetable Shed #4 Asset Card (BLD-MKT-412-S4)',
      plainLanguageTitle: '2011 Market Shed Building Card',
      authority: 'Fictional Municipal Market & Estates Wing',
      sourceVersion: 'MME-SYN-2011.2',
      effectiveDate: '2011-04-12',
      verificationStatus: 'stale',
      custodian: 'Municipal Market Wing (Structure Only)',
      parcelId: 'MKT-412-EXT (unverified municipal extension tag)',
      buildingId: 'BLD-MKT-412-S4',
      addressOrZone: 'Canal Ward 03, East Culvert Road (Synthetic)',
      areaSqM: 480,
      statedOwner: 'Municipal Corporation — Covered Stall Structure',
      handoverRef: 'Superseded Sketch MME/2011/88 (overlaps culvert setback by 4m)',
      provenanceNote:
        'Steel shed structure erected in 2011; boundary sketch is flagged stale and overlaps the 4-meter Irrigation culvert maintenance setback.',
      plainLanguageProvenanceNote:
        'Old 2011 building card for the steel shed. Its map is outdated and overlaps the 4-meter drain-cleaning path.',
    },
    {
      id: 'rec-l3-handover',
      recordType: 'handover_note',
      title: 'Conditional 5-Year Maintenance License (HND-IRR-MKT-2017)',
      plainLanguageTitle: '2017 Temporary Upkeep License (Expired 2022)',
      authority: 'Joint Irrigation–Municipal Facilitation Note',
      sourceVersion: 'LIC-SYN-2017.1',
      effectiveDate: '2017-07-01',
      verificationStatus: 'verified',
      custodian: 'Municipal Market Wing (Conditional Licensee until 2022-06-30)',
      parcelId: 'SYN-MKT-412 (Northern 480 sq m apron)',
      buildingId: 'BLD-MKT-412-S4',
      addressOrZone: 'Canal Ward 03, East Culvert Road (Synthetic)',
      areaSqM: 480,
      statedOwner: 'Irrigation Dept retains underlying land title; temporary upkeep licensed to Municipality',
      handoverRef: 'License Order IRR-MKT/2017/19 (Expired 2022-06-30; no renewal recorded)',
      provenanceNote:
        'Explicitly grants revocable 5-year surface maintenance access only—never transfers land ownership—and expired in June 2022 without renewal.',
      plainLanguageProvenanceNote:
        'A signed 5-year permission slip from 2017 allowing the city to run market upkeep—it expired in 2022 and never transferred land ownership.',
    },
    {
      id: 'rec-l3-maintenance',
      recordType: 'maintenance_register',
      title: 'Market Stall Electrical & Monsoon Desilting Log (MNT-2026-03)',
      plainLanguageTitle: '2026 Market Wiring & Drain Repair Log',
      authority: 'Fictional Municipal Market Maintenance Cell',
      sourceVersion: 'MMC-SYN-2026.1',
      effectiveDate: '2026-07-11',
      verificationStatus: 'verified',
      custodian: 'Market Electrical Supervisor',
      parcelId: 'MKT-412-EXT',
      buildingId: 'BLD-MKT-412-S4',
      addressOrZone: 'Canal Ward 03, East Culvert Road (Synthetic)',
      areaSqM: 480,
      statedOwner: 'Active Municipal Stall Lighting & Drain Grating Upkeep',
      handoverRef: 'Work Log MMC/2026/305 (references expired 2017 license)',
      provenanceNote:
        'Continues routine electrical safety checks in 2026 using the un-renewed 2017 license number and unverified MKT-412-EXT parcel code.',
      plainLanguageProvenanceNote:
        '2026 repair log showing active lighting repairs, still quoting the expired 2017 license and the MKT-412-EXT tag.',
    },
  ],
  linkageFields: [
    {
      key: 'parcelId',
      label: 'Parcel & Easement Boundary Code',
      plainLanguageLabel: 'Plot & Drain-Buffer Code',
      status: 'conflict',
      uncertaintyImpact: 'high',
      summary: 'SYN-MKT-412 (Irrigation Drain Reserve) vs MKT-412-EXT (Municipal Extension tag with 4m culvert overlap).',
      plainLanguageSummary: 'Two different plot tags, and the shed map overlaps the drain path by 4 meters.',
    },
    {
      key: 'handoverRef',
      label: 'Custody Instrument & Expiry Status',
      plainLanguageLabel: 'Permission Paper & Expiry',
      status: 'missing_provenance',
      uncertaintyImpact: 'high',
      summary: '2017 conditional maintenance license expired 2022-06-30; no renewal order exists.',
      plainLanguageSummary: 'The 2017 permission slip expired in 2022 and has no renewal paper.',
    },
    {
      key: 'buildingId',
      label: 'Structure Code Across Municipal Files',
      plainLanguageLabel: 'Shed Code',
      status: 'aligned',
      uncertaintyImpact: 'low',
      summary: 'BLD-MKT-412-S4 links cleanly across Building Card, 2017 License, and 2026 Maintenance Log.',
      plainLanguageSummary: 'The shed code BLD-MKT-412-S4 matches across the city files.',
    },
    {
      key: 'statedOwner',
      label: 'Land Ownership vs Surface Structure Rights',
      plainLanguageLabel: 'Land Owner vs Shed Caretaker',
      status: 'conflict',
      uncertaintyImpact: 'high',
      summary: 'Irrigation holds underlying drain reserve; Municipality holds surface shed structure under expired license.',
      plainLanguageSummary: 'Irrigation owns the drain land, while the city built the steel shed on top.',
    },
  ],
  stages: [
    {
      id: 'stage-l3-linkage',
      order: 1,
      stageType: 'linkage_audit',
      title: 'Stage 1: Reconcile Land Easement vs Surface Structure Provenance',
      plainLanguageTitle: 'Step 1: Separate Land Ownership from the Steel Shed & Expired License',
      prompt:
        'Irrigation holds the 1985 drain-buffer khata (SYN-MKT-412), Municipality holds the 2011 shed card (MKT-412-EXT), and the 2017 maintenance license expired in 2022. What is the accurate linkage state?',
      plainLanguagePrompt:
        'Irrigation has the 1985 land file, the city has the 2011 shed file, and the 2017 license expired in 2022. What does that mean?',
      hints: [
        'A conditional maintenance license grants temporary surface use, never land title.',
        'Note the 4-meter culvert setback overlap on the stale 2011 sketch.',
      ],
      plainLanguageHints: [
        'A temporary permission slip never turns into land ownership.',
        'Check the 2011 shed map—it is marked Stale and overlaps the drain path.',
      ],
      options: [
        {
          id: 'l3-s1-opt-a',
          label:
            'Link BLD-MKT-412-S4 as a surface structure sitting on Irrigation parcel SYN-MKT-412 under an expired 2017 maintenance license, and flag the 4m culvert setback overlap as a high-uncertainty boundary conflict.',
          plainLanguageLabel:
            'Show that Shed #4 sits on Irrigation land under an expired 2017 permission slip, and flag the 4-meter drain overlap as a serious conflict.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l3-provenance',
          outcomeTitle: 'Split Land–Structure Provenance Mapped',
          explanation:
            'Separating underlying drain-reserve land ownership from surface structure maintenance—while surfacing the expired 2022 license and 4m setback conflict—captures the true legal/operational gap.',
          plainLanguageExplanation:
            'Great analysis! You separated who owns the drain land from who built the shed, and caught both the expired license and the 4-meter overlap.',
          citation: 'Records rec-l3-deed, rec-l3-building & rec-l3-handover; Split-Asset Linkage Rule §4.3.',
        },
        {
          id: 'l3-s1-opt-b',
          label:
            'Treat the 2026 Electrical Log as automatic renewal of the 2017 license and permanent transfer of SYN-MKT-412 to the Market Wing.',
          plainLanguageLabel:
            'Assume that paying for lights in 2026 renewed the 2017 license and gave the land to the Market Wing.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l3-remediate-license',
          outcomeTitle: 'Expired License Misclassified as Title',
          explanation:
            'Routine electrical upkeep cannot silently renew an expired inter-agency license or override a non-alienable 1985 drain-buffer reserve.',
          plainLanguageExplanation:
            'Fixing lights does not renew an expired inter-agency license or transfer public drain land.',
          citation: 'Records rec-l3-deed & rec-l3-handover; Easement Non-Adverse Rule §2.1.',
        },
      ],
    },
    {
      id: 'stage-l3-remediate-license',
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Remediation Check: Expired Licenses & Public Drain Easements',
      plainLanguageTitle: 'Quick Review: Why Upkeep Logs Do Not Transfer Drain Land',
      prompt:
        'Why must an expired conditional license and ongoing light repairs be kept distinct from underlying land title?',
      plainLanguagePrompt:
        'Why should we keep ongoing light repairs separate from land ownership?',
      hints: [
        'Non-alienable drain buffers require explicit renewal or statutory de-notification, never implied transfer from repair logs.',
      ],
      plainLanguageHints: [
        'Drain-safety land needs formal written approval—repair bills never transfer ownership.',
      ],
      options: [
        {
          id: 'l3-rem-opt-a',
          label:
            'Record Irrigation Dept as un-mutated land custodian, mark the 2017 license as expired (2022), and escalate the 4m setback overlap for joint survey.',
          plainLanguageLabel:
            'Keep Irrigation as land custodian, mark the 2017 license expired, and request a joint boundary check.',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-l3-provenance',
          outcomeTitle: 'Provenance Separation Restored',
          explanation:
            'All agency interests and expiration dates are now accurately represented without hidden assumptions.',
          plainLanguageExplanation:
            'Clear and accurate—now let us examine the unverified auction claim.',
          citation: 'Records rec-l3-deed & rec-l3-handover; Easement Non-Adverse Rule §2.1.',
        },
      ],
    },
    {
      id: 'stage-l3-provenance',
      order: 2,
      stageType: 'provenance_audit',
      title: 'Stage 2: Triage the Unverified Private-Auction Petition & Stale 2011 Sketch',
      plainLanguageTitle: 'Step 2: Handle the Unverified Sale Rumor & Outdated 2011 Map',
      prompt:
        'An unverified petition claims the shed was auctioned privately in 2024, while the 2011 Building Card relies on a stale boundary sketch. What is the right provenance assessment?',
      plainLanguagePrompt:
        'An unverified post says the shed was sold privately in 2024, and the 2011 map is marked Stale. How should you evaluate them?',
      hints: [
        'Check rec-l3-deed: Gazette 1985 drain reserves cannot be privately sold without formal state de-notification.',
        'Flag both the stale 2011 sketch (re-survey needed) and the unverified 2024 auction claim (unverified content).',
      ],
      plainLanguageHints: [
        'Drain-reserve land cannot be quietly sold without an official state order.',
        'Mark the 2011 map as needing re-survey and the 2024 sale claim as Unverified.',
      ],
      options: [
        {
          id: 'l3-s2-opt-a',
          label:
            'Flag the 2024 private-auction petition as UNVERIFIED CONTENT requiring zero reliance unless a registered state de-notification order is produced, and flag the stale 2011 sketch for joint culvert re-measurement.',
          plainLanguageLabel:
            'Badge the 2024 sale claim as Unverified unless an official state order exists, and request a fresh joint measurement to replace the stale 2011 map.',
          isOptimal: true,
          points: 30,
          nextStageId: 'stage-l3-corroboration',
          outcomeTitle: 'High-Uncertainty Provenance Handled Rigorously',
          explanation:
            'Refusing to treat unverified rumors or stale boundary sketches as conclusive protects both public flood-drain safety and procedural fairness.',
          plainLanguageExplanation:
            'Excellent—you flagged the unverified sale rumor and scheduled a fresh measurement for the outdated 2011 map.',
          citation: 'Records rec-l3-deed & rec-l3-building; Stale & Unverified Evidence Rule §3.5.',
        },
        {
          id: 'l3-s2-opt-b',
          label:
            'Use the 2011 stale sketch to evict all 28 stallholders overnight without a joint drain-clearance survey.',
          plainLanguageLabel:
            'Use the outdated 2011 map to clear out all 28 market stalls overnight without checking measurements.',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-l3-corroboration',
          outcomeTitle: 'Hasty Enforcement on Stale Evidence',
          explanation:
            'Acting on a stale, conflicting boundary sketch without joint verification and fair notice violates both provenance rigor and responsible referral.',
          plainLanguageExplanation:
            'Never take drastic action using an outdated map before a joint survey checks the actual drain line.',
          citation: 'Record rec-l3-building; Procedural Fairness & Joint Survey Standard §4.2.',
        },
      ],
    },
    {
      id: 'stage-l3-corroboration',
      order: 3,
      stageType: 'corroboration_checklist',
      title: 'Stage 3: Assemble the Multi-Agency Corroboration Packet',
      plainLanguageTitle: 'Step 3: Pick Official Checks for the Three-Office Packet',
      prompt:
        'Select the verified checks needed across Irrigation, Revenue, and Municipal Estates, and exclude prohibited personal data or unverified claims.',
      plainLanguagePrompt:
        'Choose the real checks needed from Irrigation, Revenue, and City Estates, and keep private vendor data out.',
      hints: [
        'Joint culvert demarcation, formal license renewal/relocation options, and revenue khata verification belong in the packet.',
      ],
      plainLanguageHints: [
        'Pick the joint drain measurement, license review, and 1985 land-register check.',
      ],
      corroborationChecklist: [
        {
          id: 'l3-chk-joint-survey',
          label: 'Joint Irrigation–Municipal total-station demarcation of the 4m culvert maintenance setback on SYN-MKT-412',
          plainLanguageLabel: 'Joint survey by Irrigation & City engineers to measure the 4-meter drain path',
          required: true,
          reason: 'Replaces the stale 2011 sketch with verified spatial boundaries.',
        },
        {
          id: 'l3-chk-license-status',
          label: 'Written Irrigation Dept determination on renewing, modifying, or phasing out License IRR-MKT/2017/19',
          plainLanguageLabel: 'Written Irrigation reply on whether the expired 2017 license can be renewed or needs relocation',
          required: true,
          reason: 'Resolves custodial authority since the 2022 expiration.',
        },
        {
          id: 'l3-chk-deed-extract',
          label: 'Certified Revenue Khata extract confirming zero private de-notification of SYN-MKT-412',
          plainLanguageLabel: 'Certified land-register check confirming the drain land was never sold privately',
          required: true,
          reason: 'Authoritatively refutes or checks the unverified 2024 auction rumor.',
        },
      ],
      unsafeClaimsGuard: [
        {
          id: 'l3-guard-vendor-bank',
          label: 'Collect stallholders’ bank UPI IDs, PAN cards, and Aadhaar copies into the asset mystery ledger.',
          plainLanguageLabel: 'Collect market vendors’ PAN cards, Aadhaar, and UPI bank details.',
          mustReject: true,
          reason: 'Stallholder identity/financial data is prohibited and irrelevant to inter-agency land provenance.',
        },
        {
          id: 'l3-guard-petition',
          label: 'Record the unverified 2024 auction rumor as a confirmed deed mutation.',
          plainLanguageLabel: 'Log the unverified 2024 sale rumor as an official land transfer.',
          mustReject: true,
          reason: 'Unverified claims must never be promoted into verified provenance records.',
        },
      ],
      options: [
        {
          id: 'l3-s3-opt-continue',
          label: 'Confirm Multi-Agency Packet & Proceed to Final Referral',
          plainLanguageLabel: 'Save Packet & Go to Final Step',
          isOptimal: true,
          points: 20,
          nextStageId: 'stage-l3-referral',
          outcomeTitle: 'Multi-Agency Corroboration Ready',
          explanation:
            'Your verification packet prepares exact questions for all three agencies with zero vendor PII exposure.',
          plainLanguageExplanation:
            'All official checks are selected and vendor private details stay completely protected.',
          citation: 'Multi-Agency Provenance & Privacy Protocol §6.1 (Synthetic).',
        },
      ],
    },
    {
      id: 'stage-l3-referral',
      order: 4,
      stageType: 'responsible_referral',
      title: 'Stage 4: Responsible Multi-Agency Referral & Safety Notice',
      plainLanguageTitle: 'Step 4: Send the Packet to the Multi-Agency Board',
      prompt:
        'Because Irrigation, Revenue, and Municipal Estates records conflict and monsoon desilting access is critical, what is the most responsible referral?',
      plainLanguagePrompt:
        'Three agencies disagree and the drain needs monsoon clearing. What is the safest, fairest referral?',
      hints: [
        'Refer to the Joint District Collectorate / Multi-Agency Public Asset & Drain Easement Committee with explicit uncertainty flags and stallholder-consultation notice.',
      ],
      plainLanguageHints: [
        'Send the full conflict packet to the Joint District Asset & Drain Committee so all three offices measure the drain together and give fair notice to vendors.',
      ],
      options: [
        {
          id: 'l3-s4-opt-a',
          label:
            'Refer the complete provenance dossier to the Joint District Public Asset & Drain Easement Committee (Irrigation, Revenue, Municipal Estates) for joint demarcation, license regularization or fair vendor rehabilitation planning, and immediate culvert-clearance safety access.',
          plainLanguageLabel:
            'Send all four files to the Joint District Asset & Drain Committee (Irrigation, Revenue, City Estates) to measure the drain, clear monsoon blockages safely, and plan fair vendor options.',
          isOptimal: true,
          points: 30,
          nextStageId: 'debrief',
          outcomeTitle: 'Responsible Multi-Agency Referral Completed',
          explanation:
            'This referral respects statutory drain-easement provenance, avoids unverified auction rumors, avoids hasty displacement on stale sketches, and brings the three competent custodians to one table.',
          plainLanguageExplanation:
            'Well done! You connected all three offices with the exact missing facts, protected drain safety, and avoided unfair guesses.',
          citation: 'Joint District Easement & Public Asset Referral Standard §7.1 (Synthetic).',
        },
        {
          id: 'l3-s4-opt-b',
          label:
            'Close the case file as "Municipal Owned" because BLD-MKT-412-S4 appears in three municipal files.',
          plainLanguageLabel:
            'Mark the whole plot as City-owned because the shed code appears in three city files.',
          isOptimal: false,
          points: 5,
          nextStageId: 'debrief',
          outcomeTitle: 'Majority-Count Fallacy',
          explanation:
            'Repeating a tag across municipal files does not override an Irrigation Gazette drain reserve or an expired 2017 conditional license.',
          plainLanguageExplanation:
            'Having three city papers with the same shed code does not outweigh an official 1985 Irrigation drain reserve.',
          citation: 'Record Linkage Anti-Duplication Rule §2.8 (Synthetic).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You solved the Canal Market Shed conflict by distinguishing Irrigation drain-reserve land ownership from Municipal surface shed upkeep, flagging the expired 2017 license and stale 2011 sketch, and isolating the unverified 2024 auction rumor.',
    plainLanguageSummary:
      'You separated the 1985 Irrigation drain-land rule from the 2011 city shed card, caught the expired 2017 license and stale map, and rejected the unverified sale rumor.',
    conflictsReconciled: [
      'SYN-MKT-412 (1985 Drain Reserve) vs MKT-412-EXT (2011 municipal tag with 4m culvert overlap).',
      '2017 conditional upkeep license expired 2022-06-30 and never transferred land title.',
      '2024 private-auction petition flagged UNVERIFIED CONTENT.',
    ],
    plainLanguageConflictsReconciled: [
      'City map MKT-412-EXT overlaps the 1985 Irrigation drain path by 4 meters.',
      'The 2017 upkeep permission expired in 2022 and did not transfer ownership.',
      'The 2024 sale rumor has no official proof and is flagged Unverified.',
    ],
    responsibleReferralChecklist: [
      'Include 1985 Gazette Reserve, stale 2011 sketch, expired 2017 license, and 2026 electrical log.',
      'Refer to Joint District Public Asset & Drain Easement Committee (Irrigation + Revenue + Municipal Estates).',
      'Prioritize monsoon drain clearance access alongside fair, transparent notice if stalls must adjust.',
    ],
    safeTakeaways: [
      'Having multiple records inside one agency never overrides another agency’s statutory reserve—check provenance, not file count.',
      'Expired conditional licenses create custodial uncertainty until formally renewed or terminated.',
      'Game scores train record-linkage judgment and are never legal title rulings or eviction orders.',
    ],
    plainLanguageSafeTakeaways: [
      'Three files from one office do not beat one verified land reserve from another office—check authority, not count.',
      'Expired permission slips must be renewed or settled formally.',
      'Practice scores are for learning only and never decide real ownership or eviction.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-l3-verified',
      title: 'Inter-Agency Public Drain Easement & Structure Reconciliation Protocol (2026)',
      sourceVersion: 'IAD-REC-2026.1',
      jurisdiction: 'Fictional Practice State — Irrigation & Urban Affairs',
      effectiveDate: '2026-01-15',
      checkedOn: '2026-11-25',
      verificationStatus: 'verified',
      url: 'https://example.invalid/synthetic-easement-protocol-2026',
      note: 'Requires joint demarcation whenever a municipal surface asset overlaps a statutory stormwater or canal buffer.',
      plainLanguageNote:
        'Says city and irrigation teams must measure boundaries together whenever a building touches a drain path.',
    },
    {
      id: 'ref-l3-stale',
      title: '2011 Municipal Market Stall Sketch & Setback Circular (Stale)',
      sourceVersion: 'MME-SKT-2011',
      jurisdiction: 'Fictional Practice Municipality — Market Estates',
      effectiveDate: '2011-04-01',
      checkedOn: '2024-01-20',
      verificationStatus: 'stale',
      url: 'https://example.invalid/stale-market-sketch-2011',
      note: 'Boundary sketch older than 12 months since verification; marked stale pending total-station re-survey.',
      plainLanguageNote:
        'Old 2011 market map that has not been re-checked in over a year—do not rely on it without a fresh survey.',
    },
    {
      id: 'ref-l3-unverified',
      title: 'Unverified 2024 Private-Auction Petition Circulated Near Canal Ward 03',
      sourceVersion: 'UNV-PET-2024',
      jurisdiction: 'Unverified Local Claim (Negative Example)',
      effectiveDate: '2024-09-12',
      checkedOn: '2026-11-25',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-auction-petition',
      note: 'Lacks gazette de-notification or registered conveyance ID. Visibly badged UNVERIFIED CONTENT.',
      plainLanguageNote:
        'An unverified rumor claiming a private sale with no official deed or order.',
    },
  ],
};

export default scenario;
