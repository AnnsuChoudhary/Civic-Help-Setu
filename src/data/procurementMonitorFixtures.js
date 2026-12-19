/**
 * Grounded realistic fixtures, contextual procurement glossary, initial human review queue,
 * and multilingual UI strings (en, hi, bn, ta) for issue #3826.
 *
 * Every official record retains a dated https:// portal URL, publication date, verification date,
 * and explicit supersession history. Missing, stale, conflicting, and duplicate conditions
 * are represented explicitly without inventing missing fees, deadlines, or legal conclusions.
 */

export const PROCUREMENT_GLOSSARY = Object.freeze([
  {
    id: 'emd',
    term: 'EMD (Earnest Money Deposit)',
    plainTerm: 'Refundable Security Deposit to Bid',
    plainDefinition:
      'A temporary deposit requested to show a bidder is serious. Under GFR 2017 Rule 170, registered Micro and Small Enterprises (MSEs) are generally exempt when explicitly stated in the notice.',
    statutoryAnchor: 'GFR 2017 Rule 170 / Public Procurement Policy for MSEs Order 2012',
    relatedClauseTypes: ['emd'],
  },
  {
    id: 'turnover',
    term: 'Average Annual Turnover',
    plainTerm: 'Yearly Sales Requirement',
    plainDefinition:
      'Minimum average annual business revenue required over the past 3 financial years. DPIIT-recognized Startups and MSEs may receive prior turnover relaxation when permitted in the tender notice.',
    statutoryAnchor: 'DPIIT Startup Relaxation Office Memorandum / GFR 2017 Rule 173(i)',
    relatedClauseTypes: ['turnover'],
  },
  {
    id: 'experience',
    term: 'Prior Work / Supply Experience',
    plainTerm: 'Past Completed Similar Work',
    plainDefinition:
      'Proof of having supplied similar goods or completed similar works previously. If a notice omits or waives experience for MSEs/Startups, check the exact clause rather than assuming a waiver.',
    statutoryAnchor: 'CVC Guidelines on Pre-Qualification Criteria',
    relatedClauseTypes: ['experience'],
  },
  {
    id: 'accessibility',
    term: 'Procurement & Bid Accessibility Terms',
    plainTerm: 'Portal & Submission Accessibility Support',
    plainDefinition:
      'Terms governing whether the tender portal supports screen readers (WCAG/GIGW), whether alternative/offline or assisted submission is allowed, and whether delivered goods/services must meet disability accessibility standards (RPwD Act 2016).',
    statutoryAnchor: 'RPwD Act 2016 Sec 40 & Guidelines for Indian Government Websites (GIGW 3.0)',
    relatedClauseTypes: ['accessibility', 'submission_mode'],
  },
  {
    id: 'corrigendum',
    term: 'Corrigendum & Supersession',
    plainTerm: 'Official Notice Update / Replacement',
    plainDefinition:
      'A dated official update issued by the procuring authority that modifies deadlines, EMD, or technical clauses, or replaces an earlier notice.',
    statutoryAnchor: 'Manual for Procurement of Goods / Works (Dept. of Expenditure)',
    relatedClauseTypes: ['emd', 'turnover', 'experience', 'accessibility'],
  },
  {
    id: 'udyam',
    term: 'UDYAM / MSE Registration',
    plainTerm: 'Official Small-Business Certificate',
    plainDefinition:
      'Government registration number for Micro, Small, and Medium Enterprises. Ensure the NIC activity code in UDYAM matches the tender category if claiming exemption.',
    statutoryAnchor: 'MSMED Act 2006 & Ministry of MSME Notification S.O. 2119(E)',
    relatedClauseTypes: ['emd', 'msme_preference'],
  },
  {
    id: 'dsc',
    term: 'Class-3 DSC & e-BG',
    plainTerm: 'Digital Signature & Electronic Bank Guarantee',
    plainDefinition:
      'A cryptographic USB/token signature required on many e-procurement portals, and electronic Bank Guarantee / Insurance Surety Bond options that reduce paper visits.',
    statutoryAnchor: 'IT Act 2000 & Ministry of Finance e-BG / Surety Bond Circulars',
    relatedClauseTypes: ['accessibility', 'submission_mode', 'emd'],
  },
]);

export const MONITOR_NOTICES_FIXTURES = [
  {
    id: 'gem-2026-coldchain-9104',
    tenderRefNumber: 'GEM/2026/B/910412',
    title: 'Supply of Solar Vaccine Cold-Chain Refrigerators with Accessibility Audio Alerts',
    plainTitle: 'Supply of solar vaccine fridges for rural clinics (with audio alerts)',
    category: 'goods',
    status: 'amended',
    authority: {
      id: 'mohfw-nhm-central',
      name: 'National Health Mission — Central Procurement Division',
      departmentType: 'central_ministry',
      portalName: 'Government e-Marketplace (GeM)',
      portalUrl: 'https://gem.gov.in',
    },
    geography: {
      level: 'national',
      states: [],
      districts: [],
      localBody: '',
    },
    jurisdictionRulesSummary:
      'Central Government GFR 2017 & Public Procurement Policy for MSEs Order 2012 apply nationwide.',
    effectiveDates: {
      publicationDate: '2026-11-10',
      effectiveFrom: '2026-11-10',
      effectiveUntil: '2026-12-30',
      closingDate: '2026-12-30',
      verificationDate: '2026-12-12',
      staleAfterDays: 45,
    },
    source: {
      sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
      publicationDate: '2026-11-10',
      verificationDate: '2026-12-12',
      verifiedBy: 'Civic Procurement Source Desk',
      supersessionHistory: [
        {
          noticeId: 'gem-2026-coldchain-9104-v1',
          label: 'Original Bid Document (v1)',
          date: '2026-11-10',
          sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
        },
        {
          noticeId: 'gem-2026-coldchain-9104-c1',
          label: 'Corrigendum 1 (Closing extension & Insurance Surety Bond added)',
          date: '2026-12-04',
          sourceUrl: 'https://gem.gov.in/tenders/corrigendum/GEM-2026-B-910412-C1',
        },
      ],
    },
    extractedClauses: [
      {
        clauseId: 'cl-gem-emd',
        sectionRef: 'Clause 4.2 — Bid Security (EMD)',
        clauseType: 'emd',
        verbatimText:
          'Earnest Money Deposit of ₹60,000 is waived for valid Micro and Small Enterprises (UDYAM) and DPIIT-recognized Startups upon uploading Bid Securing Declaration. Electronic Bank Guarantee and Insurance Surety Bonds are accepted.',
        plainSummary:
          'EMD is ₹60,000, explicitly waived in the notice for UDYAM-registered MSEs and DPIIT Startups using a Bid Securing Declaration.',
        terms: {
          amountInr: 60000,
          msmeExemptionStated: true,
          startupExemptionStated: true,
          acceptedInstruments: ['Bid Securing Declaration', 'e-BG', 'Insurance Surety Bond', 'Demand Draft'],
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://gem.gov.in/tenders/corrigendum/GEM-2026-B-910412-C1',
          publicationDate: '2026-12-04',
          verificationDate: '2026-12-12',
        },
      },
      {
        clauseId: 'cl-gem-turnover',
        sectionRef: 'Clause 5.1 — Financial Turnover',
        clauseType: 'turnover',
        verbatimText:
          'Minimum average annual turnover of ₹25,00,000 over the preceding 3 financial years; relaxed by 50% (to ₹12,50,000) for MSEs and Startups meeting technical quality standards.',
        plainSummary:
          'Standard turnover requirement is ₹25 lakh/year; notice explicitly states a 50% relaxation (₹12.5 lakh) for MSEs and Startups.',
        terms: {
          standardThresholdInr: 2500000,
          relaxedThresholdInr: 1250000,
          yearsCount: 3,
          relaxationStated: true,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
          publicationDate: '2026-11-10',
          verificationDate: '2026-12-12',
        },
      },
      {
        clauseId: 'cl-gem-exp',
        sectionRef: 'Clause 5.3 — Past Performance',
        clauseType: 'experience',
        verbatimText:
          'Bidder or OEM must have supplied at least 20 solar or medical refrigeration units to any government or hospital buyer in the last 3 years; waived for DPIIT Startups with NABL lab type-test report.',
        plainSummary:
          'Requires 20 units supplied in 3 years, or a NABL type-test report if applying under the explicit Startup relaxation.',
        terms: {
          minUnitsOrProjects: 20,
          lookbackYears: 3,
          startupWaiverStated: true,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
          publicationDate: '2026-11-10',
          verificationDate: '2026-12-12',
        },
      },
      {
        clauseId: 'cl-gem-a11y',
        sectionRef: 'Clause 8.4 — Accessibility & Portal Support',
        clauseType: 'accessibility',
        verbatimText:
          'Digital tender annexures are published in tagged WCAG 2.1 AA PDF/A format; pre-bid queries accepted via screen-reader accessible web form and toll-free helpdesk. Supplied units must include tactile Braille keypad labels and audible temperature alarms.',
        plainSummary:
          'Portal annexures support screen readers, pre-bid helpdesk is available, and supplied units require Braille labels and audio alerts.',
        terms: {
          wcagTaggedDocs: true,
          assistedSubmissionAvailable: true,
          productAccessibilityRequired: true,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
          publicationDate: '2026-11-10',
          verificationDate: '2026-12-12',
        },
      },
    ],
    amendmentHistory: [
      {
        versionNumber: 1,
        corrigendumRef: 'Original Notice',
        publicationDate: '2026-11-10',
        verificationDate: '2026-11-12',
        sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
        supersedesVersion: null,
        changes: [
          {
            field: 'effectiveDates.closingDate',
            changeType: 'added',
            before: null,
            after: '2026-12-18',
            summary: 'Initial closing date set to 2026-12-18.',
            isConflicting: false,
          },
        ],
      },
      {
        versionNumber: 2,
        corrigendumRef: 'Corrigendum 1 (GEM/2026/B/910412-C1)',
        publicationDate: '2026-12-04',
        verificationDate: '2026-12-12',
        sourceUrl: 'https://gem.gov.in/tenders/corrigendum/GEM-2026-B-910412-C1',
        supersedesVersion: 1,
        changes: [
          {
            field: 'effectiveDates.closingDate',
            changeType: 'modified',
            before: '2026-12-18',
            after: '2026-12-30',
            summary: 'Closing date extended by 12 days to 2026-12-30.',
            isConflicting: false,
          },
          {
            field: 'extractedClauses.cl-gem-emd',
            changeType: 'modified',
            before: 'Accepted instruments: Bid Securing Declaration, e-BG, Demand Draft',
            after: 'Accepted instruments: Bid Securing Declaration, e-BG, Insurance Surety Bond, Demand Draft',
            summary: 'Added Insurance Surety Bond as an accepted EMD instrument.',
            isConflicting: false,
          },
        ],
      },
    ],
    officialChecklistPrompts: [
      { id: 'chk-gem-udyam', label: 'UDYAM MSE certificate or DPIIT Startup recognition (if claiming waiver)', clauseId: 'cl-gem-emd' },
      { id: 'chk-gem-bsd', label: 'Signed Bid Securing Declaration or Insurance Surety Bond / e-BG', clauseId: 'cl-gem-emd' },
      { id: 'chk-gem-ca', label: 'CA-certified 3-year turnover statement (₹12.5L MSE / ₹25L standard)', clauseId: 'cl-gem-turnover' },
      { id: 'chk-gem-exp', label: 'Supply orders for 20 units OR NABL type-test certificate', clauseId: 'cl-gem-exp' },
      { id: 'chk-gem-a11y', label: 'Technical compliance sheet confirming Braille keypad & audible alarm', clauseId: 'cl-gem-a11y' },
    ],
  },

  {
    id: 'kppp-pwd-ramp-2026-310',
    tenderRefNumber: 'KPPP/PWD/2026/310',
    title: 'District Hospital Accessibility Ramps, Tactile Paving and Accessible Toilets Retrofit',
    plainTitle: 'Building wheelchair ramps, tactile paths, and accessible toilets in Karnataka hospitals',
    category: 'works',
    status: 'amended',
    authority: {
      id: 'karnataka-pwd',
      name: 'Public Works Department, Government of Karnataka',
      departmentType: 'state_department',
      portalName: 'Karnataka Public Procurement Portal (KPPP)',
      portalUrl: 'https://kppp.karnataka.gov.in',
    },
    geography: {
      level: 'state',
      states: ['Karnataka'],
      districts: [],
      localBody: '',
    },
    jurisdictionRulesSummary:
      'Karnataka Transparency in Public Procurements (KTPP) Act & Rules govern state EMD/turnover thresholds; GeM GFR waivers do not apply automatically unless stated.',
    effectiveDates: {
      publicationDate: '2026-11-18',
      effectiveFrom: '2026-11-18',
      effectiveUntil: '2026-12-28',
      closingDate: '2026-12-28',
      verificationDate: '2026-12-10',
      staleAfterDays: 45,
    },
    source: {
      sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
      publicationDate: '2026-11-18',
      verificationDate: '2026-12-10',
      verifiedBy: 'Karnataka State Procurement Verification Desk',
      supersessionHistory: [
        {
          noticeId: 'kppp-pwd-ramp-2026-310-v1',
          label: 'Original KPPP NIT',
          date: '2026-11-18',
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
        },
        {
          noticeId: 'kppp-pwd-ramp-2026-310-c1',
          label: 'Addendum 1 (Conflicting EMD exemption wording)',
          date: '2026-12-06',
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/addendum/KPPP-PWD-2026-310-A1',
        },
      ],
    },
    extractedClauses: [
      {
        clauseId: 'cl-kppp-emd',
        sectionRef: 'NIT Section 3 & Addendum 1',
        clauseType: 'emd',
        verbatimText:
          'Original NIT requires ₹75,000 EMD via e-Procurement gateway; Addendum 1 references KTPP SC/ST & MSE exemption circular without specifying whether works contracts below ₹50 lakh qualify.',
        plainSummary:
          'Conflict flagged: Original notice asks for ₹75,000 EMD, while Addendum 1 mentions a possible SC/ST & MSE exemption without clear scope. Verify directly with PWD Bengaluru division before relying on exemption.',
        terms: {
          amountInr: 75000,
          msmeExemptionStated: null,
          acceptedInstruments: ['e-Procurement Online Payment', 'Bank Guarantee'],
        },
        extractionStatus: 'conflicting',
        uncertaintyNote:
          'Original NIT and Addendum 1 contain conflicting EMD exemption applicability under KTPP Works Rules; human review required.',
        sourceCitation: {
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/addendum/KPPP-PWD-2026-310-A1',
          publicationDate: '2026-12-06',
          verificationDate: '2026-12-10',
        },
      },
      {
        clauseId: 'cl-kppp-turnover',
        sectionRef: 'Clause 4.1(a) — Turnover',
        clauseType: 'turnover',
        verbatimText:
          'Average annual civil construction turnover of ₹40,00,000 in any 2 of the last 5 financial years under KTPP Standard Tender Document KW-2.',
        plainSummary:
          'Requires ₹40 lakh average annual civil turnover in at least 2 of the past 5 years (no automatic MSE waiver stated).',
        terms: {
          standardThresholdInr: 4000000,
          relaxedThresholdInr: null,
          yearsCount: 5,
          relaxationStated: false,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
          publicationDate: '2026-11-18',
          verificationDate: '2026-12-10',
        },
      },
      {
        clauseId: 'cl-kppp-exp',
        sectionRef: 'Clause 4.1(b) — Experience',
        clauseType: 'experience',
        verbatimText:
          'Satisfactory completion as prime contractor of at least one building accessibility or barrier-free civil work valued at ₹15,00,000 or more within the last 5 years.',
        plainSummary:
          'Needs at least one completed civil/accessibility retrofit project worth ₹15 lakh or more in the last 5 years.',
        terms: {
          minSingleProjectInr: 1500000,
          lookbackYears: 5,
          startupWaiverStated: false,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
          publicationDate: '2026-11-18',
          verificationDate: '2026-12-10',
        },
      },
      {
        clauseId: 'cl-kppp-a11y',
        sectionRef: 'Clause 9.2 — Barrier-Free Design & Bid Helpdesk',
        clauseType: 'accessibility',
        verbatimText:
          'All ramps and tactile blocks must conform to Harmonised Guidelines & Standards for Universal Accessibility in India (2021). Kannada and English BOQ spreadsheets provided; PWD divisional helpdesk offers DSC upload assistance by prior appointment.',
        plainSummary:
          'Construction must meet 2021 Universal Accessibility standards; bilingual (Kannada/English) BOQ and divisional DSC upload helpdesk are available.',
        terms: {
          wcagTaggedDocs: false,
          assistedSubmissionAvailable: true,
          productAccessibilityRequired: true,
        },
        extractionStatus: 'needs_human_review',
        uncertaintyNote:
          'BOQ spreadsheet is bilingual, but scanned drawings PDF has not been verified for screen-reader OCR tagging.',
        sourceCitation: {
          sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
          publicationDate: '2026-11-18',
          verificationDate: '2026-12-10',
        },
      },
    ],
    amendmentHistory: [
      {
        versionNumber: 1,
        corrigendumRef: 'Original NIT (KW-2)',
        publicationDate: '2026-11-18',
        verificationDate: '2026-11-20',
        sourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
        supersedesVersion: null,
        changes: [
          {
            field: 'extractedClauses.cl-kppp-emd',
            changeType: 'added',
            before: null,
            after: 'EMD ₹75,000 mandatory via KPPP gateway',
            summary: 'Initial EMD requirement published.',
            isConflicting: false,
          },
        ],
      },
      {
        versionNumber: 2,
        corrigendumRef: 'Addendum 1 (KPPP/PWD/2026/310-A1)',
        publicationDate: '2026-12-06',
        verificationDate: '2026-12-10',
        sourceUrl: 'https://kppp.karnataka.gov.in/tenders/addendum/KPPP-PWD-2026-310-A1',
        supersedesVersion: 1,
        changes: [
          {
            field: 'extractedClauses.cl-kppp-emd',
            changeType: 'conflicting',
            before: 'EMD ₹75,000 mandatory via KPPP gateway',
            after: 'References KTPP SC/ST & MSE circular without clarifying works threshold applicability',
            summary: 'EMD exemption applicability conflicts with original NIT Clause 3.',
            isConflicting: true,
            conflictNote: 'Conflicting EMD waiver wording requires PWD clarification before deadline.',
          },
          {
            field: 'effectiveDates.closingDate',
            changeType: 'modified',
            before: '2026-12-15',
            after: '2026-12-28',
            summary: 'Closing date extended to 2026-12-28.',
            isConflicting: false,
          },
        ],
      },
    ],
    officialChecklistPrompts: [
      { id: 'chk-kppp-emd', label: 'Confirm EMD ₹75,000 or written PWD clarification on KTPP exemption', clauseId: 'cl-kppp-emd' },
      { id: 'chk-kppp-turn', label: '2-of-5-year civil turnover certificate (₹40L threshold)', clauseId: 'cl-kppp-turnover' },
      { id: 'chk-kppp-exp', label: 'Completion certificate for ≥₹15L barrier-free civil work', clauseId: 'cl-kppp-exp' },
      { id: 'chk-kppp-a11y', label: 'Verify Harmonised Accessibility Guidelines 2021 slope & tactile specs', clauseId: 'cl-kppp-a11y' },
    ],
  },

  {
    id: 'maha-ulb-2026-774',
    tenderRefNumber: 'MAHA/ULB/2026/774',
    title: 'Supply of Ergonomic Waste Collection Handcarts for Self-Help Group Operators',
    plainTitle: 'Supply of lightweight waste handcarts for local self-help groups (Maharashtra)',
    category: 'goods',
    status: 'unverified',
    authority: {
      id: 'maharashtra-ud-dept',
      name: 'Directorate of Municipal Administration, Maharashtra',
      departmentType: 'state_department',
      portalName: 'Mahatenders e-Procurement Portal',
      portalUrl: 'https://mahatenders.gov.in',
    },
    geography: {
      level: 'state',
      states: ['Maharashtra'],
      districts: [],
      localBody: '',
    },
    jurisdictionRulesSummary:
      'Maharashtra Store Purchase Manual applies; incomplete PDF annexures must never be filled by guesswork.',
    effectiveDates: {
      publicationDate: '2026-09-20',
      effectiveFrom: '2026-09-20',
      effectiveUntil: null,
      closingDate: null,
      verificationDate: '2026-10-01',
      staleAfterDays: 45,
    },
    source: {
      sourceUrl: 'https://mahatenders.gov.in/tenders/MAHA-ULB-2026-774',
      publicationDate: '2026-09-20',
      verificationDate: '2026-10-01',
      verifiedBy: 'Maharashtra Municipal Notice Monitor',
      supersessionHistory: [],
    },
    extractedClauses: [
      {
        clauseId: 'cl-maha-emd',
        sectionRef: 'Notice Summary — EMD',
        clauseType: 'emd',
        verbatimText: 'EMD ₹18,000; MSME exemption subject to Maharashtra Industries Department GR.',
        plainSummary:
          'EMD is ₹18,000; notice mentions Maharashtra GR for MSME exemption, but exact exemption doc list is incomplete.',
        terms: {
          amountInr: 18000,
          msmeExemptionStated: true,
          acceptedInstruments: ['Online SBI MOPS'],
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://mahatenders.gov.in/tenders/MAHA-ULB-2026-774',
          publicationDate: '2026-09-20',
          verificationDate: '2026-10-01',
        },
      },
      {
        clauseId: 'cl-maha-turnover',
        sectionRef: 'Turnover Clause — Not Uploaded',
        clauseType: 'turnover',
        verbatimText: '',
        plainSummary:
          'Annual turnover requirement is NOT stated in the published notice summary (Annexure B missing on portal). Do not assume zero turnover requirement.',
        terms: {
          standardThresholdInr: null,
          relaxedThresholdInr: null,
          relaxationStated: null,
        },
        extractionStatus: 'missing_in_notice',
        uncertaintyNote:
          'Annexure B containing turnover and financial eligibility clauses was not published in the retrieved official notice.',
        sourceCitation: null,
      },
      {
        clauseId: 'cl-maha-a11y',
        sectionRef: 'Accessibility & Language Clause — Missing',
        clauseType: 'accessibility',
        verbatimText: '',
        plainSummary:
          'Portal accessibility / alternative submission / Marathi language support terms are not disclosed in the retrieved notice.',
        terms: {
          wcagTaggedDocs: null,
          assistedSubmissionAvailable: null,
          productAccessibilityRequired: null,
        },
        extractionStatus: 'missing_in_notice',
        uncertaintyNote: 'No accessibility or assistive-submission clause found in official notice text.',
        sourceCitation: null,
      },
    ],
    amendmentHistory: [],
    officialChecklistPrompts: [
      { id: 'chk-maha-annex', label: 'Obtain missing Annexure B & closing date directly from Mahatenders portal', clauseId: 'cl-maha-turnover' },
      { id: 'chk-maha-emd', label: 'Verify Maharashtra GR MSME certificate eligibility for ₹18,000 EMD', clauseId: 'cl-maha-emd' },
    ],
  },

  {
    id: 'pmc-kiosk-2026-402',
    tenderRefNumber: 'PMC/IT/2026/402',
    title: 'Maintenance of Screen-Reader & Braille Citizen Kiosks Across Ward Offices',
    plainTitle: 'Maintain accessible ward citizen kiosks with screen readers and Braille signage',
    category: 'services',
    status: 'published',
    authority: {
      id: 'pune-municipal-corp',
      name: 'Pune Municipal Corporation (IT & Citizen Facilitation Dept)',
      departmentType: 'municipal_corporation',
      portalName: 'PMC e-Procurement Portal',
      portalUrl: 'https://pmc.gov.in',
    },
    geography: {
      level: 'local',
      states: ['Maharashtra'],
      districts: ['Pune'],
      localBody: 'Pune Municipal Corporation',
    },
    jurisdictionRulesSummary:
      'Local Municipal Corporation procurement rules with mandatory RPwD Act accessibility compliance.',
    effectiveDates: {
      publicationDate: '2026-12-01',
      effectiveFrom: '2026-12-01',
      effectiveUntil: '2027-01-10',
      closingDate: '2027-01-10',
      verificationDate: '2026-12-15',
      staleAfterDays: 45,
    },
    source: {
      sourceUrl: 'https://pmc.gov.in/tenders/PMC-IT-2026-402',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-15',
      verifiedBy: 'Civic Procurement Source Desk',
      supersessionHistory: [],
    },
    extractedClauses: [
      {
        clauseId: 'cl-pmc-emd',
        sectionRef: 'Clause 2.1 — EMD',
        clauseType: 'emd',
        verbatimText: 'EMD ₹12,000 payable online; waived for Pune-registered MSEs and women-led micro enterprises holding UDYAM.',
        plainSummary: 'EMD is ₹12,000; explicitly waived for UDYAM micro/small enterprises.',
        terms: {
          amountInr: 12000,
          msmeExemptionStated: true,
          acceptedInstruments: ['Online Payment', 'Bank Guarantee'],
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://pmc.gov.in/tenders/PMC-IT-2026-402',
          publicationDate: '2026-12-01',
          verificationDate: '2026-12-15',
        },
      },
      {
        clauseId: 'cl-pmc-exp',
        sectionRef: 'Clause 3.2 — Prior Experience',
        clauseType: 'experience',
        verbatimText: 'At least 1 year of maintaining public IT kiosks or assistive hardware.',
        plainSummary: 'Requires 1 year of public kiosk or assistive-hardware maintenance experience.',
        terms: {
          minUnitsOrProjects: 1,
          lookbackYears: 1,
          startupWaiverStated: false,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://pmc.gov.in/tenders/PMC-IT-2026-402',
          publicationDate: '2026-12-01',
          verificationDate: '2026-12-15',
        },
      },
      {
        clauseId: 'cl-pmc-a11y',
        sectionRef: 'Clause 6.1 — Accessibility & Multilingual Support',
        clauseType: 'accessibility',
        verbatimText: 'Vendor must support NVDA/JAWS screen-reader compatibility, high-contrast UI, and Marathi/English voice prompts.',
        plainSummary: 'Covers screen-reader testing, high-contrast kiosk UI, and Marathi/English voice prompts.',
        terms: {
          wcagTaggedDocs: true,
          assistedSubmissionAvailable: true,
          productAccessibilityRequired: true,
        },
        extractionStatus: 'verified_from_source',
        sourceCitation: {
          sourceUrl: 'https://pmc.gov.in/tenders/PMC-IT-2026-402',
          publicationDate: '2026-12-01',
          verificationDate: '2026-12-15',
        },
      },
    ],
    amendmentHistory: [],
    officialChecklistPrompts: [
      { id: 'chk-pmc-udyam', label: 'UDYAM certificate for MSE / women-led micro enterprise EMD waiver', clauseId: 'cl-pmc-emd' },
      { id: 'chk-pmc-exp', label: '1-year kiosk / assistive hardware maintenance work order', clauseId: 'cl-pmc-exp' },
      { id: 'chk-pmc-a11y', label: 'Screen-reader & Marathi/English voice compliance checklist', clauseId: 'cl-pmc-a11y' },
    ],
  },

  {
    id: 'pmc-kiosk-2026-402-mirror',
    tenderRefNumber: 'PMC/IT/2026/402',
    title: 'Maintenance of Screen-Reader & Braille Citizen Kiosks Across Ward Offices (Superseded Portal Mirror)',
    plainTitle: 'Duplicate/Superseded mirror of PMC Ward Kiosk tender',
    category: 'services',
    status: 'superseded',
    authority: {
      id: 'pune-municipal-corp',
      name: 'Pune Municipal Corporation (IT & Citizen Facilitation Dept)',
      departmentType: 'municipal_corporation',
      portalName: 'Mahatenders Aggregator Mirror',
      portalUrl: 'https://mahatenders.gov.in',
    },
    geography: {
      level: 'local',
      states: ['Maharashtra'],
      districts: ['Pune'],
      localBody: 'Pune Municipal Corporation',
    },
    jurisdictionRulesSummary: 'Duplicate aggregator record superseded by primary PMC portal notice.',
    effectiveDates: {
      publicationDate: '2026-12-01',
      effectiveFrom: '2026-12-01',
      effectiveUntil: '2027-01-05',
      closingDate: '2027-01-05',
      verificationDate: '2026-12-15',
      staleAfterDays: 45,
    },
    source: {
      sourceUrl: 'https://mahatenders.gov.in/tenders/PMC-IT-2026-402-mirror',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-15',
      verifiedBy: 'Civic Procurement Source Desk',
      supersessionHistory: [
        {
          noticeId: 'pmc-kiosk-2026-402',
          label: 'Superseded in favour of primary PMC portal notice (closing 2027-01-10)',
          date: '2026-12-15',
          sourceUrl: 'https://pmc.gov.in/tenders/PMC-IT-2026-402',
        },
      ],
    },
    extractedClauses: [
      {
        clauseId: 'cl-pmc-dup-emd',
        sectionRef: 'Mirror Summary',
        clauseType: 'emd',
        verbatimText: 'EMD ₹12,000; refer primary PMC tender document.',
        plainSummary: 'Duplicate mirror listing — verify closing date conflict (2027-01-05 vs 2027-01-10) on primary PMC portal.',
        terms: { amountInr: 12000, msmeExemptionStated: null },
        extractionStatus: 'conflicting',
        uncertaintyNote: 'Duplicate tenderRefNumber PMC/IT/2026/402 with different closing date (2027-01-05 vs 2027-01-10).',
        sourceCitation: {
          sourceUrl: 'https://mahatenders.gov.in/tenders/PMC-IT-2026-402-mirror',
          publicationDate: '2026-12-01',
          verificationDate: '2026-12-15',
        },
      },
    ],
    amendmentHistory: [],
    officialChecklistPrompts: [],
  },
];

export const INITIAL_HUMAN_REVIEW_QUEUE = [
  {
    id: 'hr-seed-conflict-1',
    noticeId: 'kppp-pwd-ramp-2026-310',
    tenderRefNumber: 'KPPP/PWD/2026/310',
    reviewType: 'conflict',
    status: 'pending_review',
    summary:
      'Addendum 1 mentions SC/ST & MSE EMD exemption circular, conflicting with original NIT Clause 3 requiring ₹75,000 EMD.',
    officialSourceUrl: 'https://kppp.karnataka.gov.in/tenders/addendum/KPPP-PWD-2026-310-A1',
    submittedAt: '2026-12-10T10:15:00Z',
    submittedByRole: 'procurement_analyst',
    containsSensitiveRedaction: false,
    auditTrail: [
      {
        action: 'created',
        actorRole: 'system_conflict_detector',
        timestamp: '2026-12-10T10:15:00Z',
        note: 'Flagged conflicting EMD clause between v1 and Addendum 1.',
      },
    ],
  },
  {
    id: 'hr-seed-clause-1',
    noticeId: 'kppp-pwd-ramp-2026-310',
    tenderRefNumber: 'KPPP/PWD/2026/310',
    reviewType: 'extracted_clause',
    status: 'pending_review',
    summary:
      'Verify whether engineering drawings PDF in Clause 9.2 has accessible OCR/alt-text for screen-reader suppliers.',
    officialSourceUrl: 'https://kppp.karnataka.gov.in/tenders/KPPP-PWD-2026-310',
    submittedAt: '2026-12-11T08:40:00Z',
    submittedByRole: 'small_supplier',
    containsSensitiveRedaction: false,
    auditTrail: [
      {
        action: 'created',
        actorRole: 'small_supplier',
        timestamp: '2026-12-11T08:40:00Z',
        note: 'Clause cl-kppp-a11y flagged for screen-reader PDF accessibility check.',
      },
    ],
  },
  {
    id: 'hr-seed-corr-1',
    noticeId: 'maha-ulb-2026-774',
    tenderRefNumber: 'MAHA/ULB/2026/774',
    reviewType: 'correction',
    status: 'needs_official_source',
    summary:
      'Requested updated closing date and Annexure B turnover PDF URL for stale Mahatenders notice.',
    officialSourceUrl: 'https://mahatenders.gov.in/tenders/MAHA-ULB-2026-774',
    submittedAt: '2026-12-12T12:00:00Z',
    submittedByRole: 'civic_reviewer',
    containsSensitiveRedaction: false,
    auditTrail: [
      {
        action: 'created',
        actorRole: 'civic_reviewer',
        timestamp: '2026-12-12T12:00:00Z',
        note: 'Notice marked stale (>45d) and missing Annexure B.',
      },
    ],
  },
  {
    id: 'hr-seed-sensitive-1',
    noticeId: 'gem-2026-coldchain-9104',
    tenderRefNumber: 'GEM/2026/B/910412',
    reviewType: 'sensitive_submission',
    status: 'pending_review',
    summary:
      'Quarantined user note containing [REDACTED-PHONE] and [REDACTED-PAN] — raw identifiers stripped prior to queue storage.',
    officialSourceUrl: '',
    submittedAt: '2026-12-13T09:20:00Z',
    submittedByRole: 'small_supplier',
    containsSensitiveRedaction: true,
    auditTrail: [
      {
        action: 'quarantined_redacted',
        actorRole: 'pii_guard',
        timestamp: '2026-12-13T09:20:00Z',
        note: 'Blocked public storage; sensitive personal patterns redacted.',
      },
    ],
  },
];

export const MONITOR_UI_CATALOG = Object.freeze({
  en: {
    eyebrow: 'Public Procurement Accessibility & Participation Monitor',
    title: 'Small-Supplier Tender Monitor & Clause Verifier',
    subtitle:
      'Inspect dated official tender clauses (EMD, turnover, prior experience, and accessibility terms), compare amendments, track private readiness notes, and flag uncertainties for human review.',
    guardrailBanner:
      'Non-Advisory Civic Tool: This monitor never invents legal conclusions, entitlements, fees, deadlines, or tender status. Every rule links to a dated official source; missing or conflicting terms are visibly flagged.',
    lowBandwidthLabel: 'Low-Bandwidth Lite Mode',
    plainLanguageLabel: 'Plain Language',
    glossaryButton: 'Contextual Glossary',
    step1Title: '1. Select Notice & Jurisdiction',
    step2Title: '2. Extracted Clauses & Accessibility',
    step3Title: '3. Amendment Diff & Supersession',
    step4Title: '4. Checklist, Private Notes & Print Summary',
    step5Title: '5. Observations & Human Review Queue',
    officialBadge: 'Official Dated Record',
    observationBadge: 'Unverified User Observation',
  },
  hi: {
    eyebrow: 'सार्वजनिक खरीद सुगम्यता एवं भागीदारी मॉनिटर',
    title: 'लघु-आपूर्तिकर्ता निविदा मॉनिटर एवं क्लॉज़ सत्यापन',
    subtitle:
      'आधिकारिक निविदा शर्तों (ईएमडी, टर्नओवर, अनुभव और सुगम्यता), संशोधन अंतर, निजी तैयारी नोट्स और मानव समीक्षा फ्लैग देखें।',
    guardrailBanner:
      'गैर-कानूनी सलाह सूचना: यह मॉनिटर अधूरे रिकॉर्ड से कोई कानूनी निष्कर्ष, पात्रता, शुल्क या अंतिम तिथि अनुमानित नहीं करता।',
    lowBandwidthLabel: 'लो-बैंडविड्थ लाइट मोड',
    plainLanguageLabel: 'सरल भाषा',
    glossaryButton: 'संदर्भ शब्दावली',
    step1Title: '1. निविदा और क्षेत्राधिकार चुनें',
    step2Title: '2. निकाली गई शर्तें और सुगम्यता',
    step3Title: '3. संशोधन अंतर और प्रतिस्थापन इतिहास',
    step4Title: '4. चेकलिस्ट, निजी नोट्स और प्रिंट सारांश',
    step5Title: '5. उपयोगकर्ता टिप्पणियाँ और मानव समीक्षा कतार',
    officialBadge: 'आधिकारिक दिनांकित रिकॉर्ड',
    observationBadge: 'असत्यापित उपयोगकर्ता टिप्पणी',
  },
  bn: {
    eyebrow: 'সরকারি ক্রয় অ্যাক্সেসযোগ্যতা ও ক্ষুদ্র সরবরাহকারী মনিটর',
    title: 'ক্ষুদ্র সরবরাহকারী টেন্ডার মনিটর ও শর্ত যাচাই',
    subtitle:
      'সরকারি টেন্ডারের শর্ত (EMD, টার্নওভার, অভিজ্ঞতা ও অ্যাক্সেসযোগ্যতা), সংশোধনী পার্থক্য এবং মানব পর্যালোচনা দেখুন।',
    guardrailBanner:
      'অ-আইনি সহায়ক নীতি: অসম্পূর্ণ নথি থেকে কোনো আইনি সিদ্ধান্ত, ফি বা শেষ তারিখ অনুমান করা হয় না।',
    lowBandwidthLabel: 'লো-ব্যান্ডউইথ লাইট মোড',
    plainLanguageLabel: 'সহজ ভাষা',
    glossaryButton: 'প্রাসঙ্গিক শব্দকোষ',
    step1Title: '1. টেন্ডার ও এখতিয়ার নির্বাচন',
    step2Title: '2. উদ্ধৃত শর্ত ও অ্যাক্সেসযোগ্যতা',
    step3Title: '3. সংশোধনী পার্থক্য ও প্রতিস্থাপন ইতিহাস',
    step4Title: '4. চেকলিস্ট, ব্যক্তিগত নোট ও প্রিন্ট সারাংশ',
    step5Title: '5. পর্যবেক্ষণ ও মানব পর্যালোচনা সারি',
    officialBadge: 'সরকারি তারিখযুক্ত নথি',
    observationBadge: 'অযাচাইকৃত ব্যবহারকারী পর্যবেক্ষণ',
  },
  ta: {
    eyebrow: 'அரசு கொள்முதல் அணுகல்தன்மை மற்றும் சிறு விநியோகஸ்தர் கண்காணிப்பு',
    title: 'சிறு விநியோகஸ்தர் ஒப்பந்தப்புள்ளி கண்காணிப்பு',
    subtitle:
      'அரசு ஒப்பந்த விதிகள் (EMD, விற்றுமுதல், அனுபவம், அணுகல்தன்மை), திருத்த வேறுபாடுகள் மற்றும் மனித மதிப்பாய்வை பார்க்கவும்.',
    guardrailBanner:
      'சட்ட ஆலோசனை அல்ல: முழுமையற்ற ஆவணங்களிலிருந்து எந்த சட்ட முடிவும், கட்டணமும் அல்லது காலக்கெடுவும் ஊகிக்கப்படாது.',
    lowBandwidthLabel: 'குறைந்த அலைவரிசை முறை',
    plainLanguageLabel: 'எளிய மொழி',
    glossaryButton: 'சொற்களஞ்சியம்',
    step1Title: '1. ஒப்பந்தம் மற்றும் அதிகார வரம்பு',
    step2Title: '2. பிரித்தெடுக்கப்பட்ட விதிகள் & அணுகல்தன்மை',
    step3Title: '3. திருத்த வேறுபாடு & மாற்று வரலாறு',
    step4Title: '4. சரிபார்ப்புப் பட்டியல் & அச்சு சுருக்கம்',
    step5Title: '5. அவதானிப்புகள் & மனித மதிப்பாய்வு',
    officialBadge: 'அதிகாரப்பூர்வ தேதியிட்ட பதிவு',
    observationBadge: 'சரிபார்க்கப்படாத பயனர் அவதானிப்பு',
  },
});
