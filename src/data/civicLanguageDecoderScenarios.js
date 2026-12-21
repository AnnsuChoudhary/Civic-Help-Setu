/**
 * @file civicLanguageDecoderScenarios.js
 * @description Fictional bureaucratic notice scenarios, dated official references
 * (plus intentionally flagged stale/unverified references for provenance transparency),
 * and multi-stage decoding levels for the Civic Language Decoder (#3546).
 */

import {
  DECODER_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './civicLanguageDecoderSchema.js';

export const DECODER_DATA_VERSION = '2026.12.1';

export const DECODER_SOURCES = Object.freeze({
  'SRC-MODEL-MUN-ACT-2025': {
    id: 'SRC-MODEL-MUN-ACT-2025',
    title: 'Model Municipal Property Assessment & Objection Procedure Guidelines (2025)',
    authorityName: 'Ministry of Housing & Urban Affairs (Reference Model Framework)',
    jurisdiction: 'Municipal Urban Local Bodies (Illustrative Model)',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-10-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Sets out standard plain-notice elements for provisional tax revisions: 30-day written objection window from service of notice, hearing right, and First Appellate Authority review.',
  },
  'SRC-ULB-CITIZEN-CHARTER-2026': {
    id: 'SRC-ULB-CITIZEN-CHARTER-2026',
    title: 'Urban Local Body Citizen Charter & Grievance Escalation Standards (2026)',
    authorityName: 'Department of Administrative Reforms & Public Grievances (CPGRAMS Reference)',
    jurisdiction: 'All India / State Urban Governance',
    effectiveDate: '2026-01-15',
    reviewedAt: '2026-11-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://pgportal.gov.in/',
    summary:
      'Clarifies acknowledgement slip issuance, zero-fee filing for initial grievance objections, and that citizens should never share OTPs, passwords, or bank PINs for notice verification.',
  },
  'SRC-ELEC-ACT-SEC56-2024': {
    id: 'SRC-ELEC-ACT-SEC56-2024',
    title: 'Electricity Act Section 56 & Consumer Rights Rules — Disconnection Notice Period',
    authorityName: 'Ministry of Power / Central Electricity Authority Reference',
    jurisdiction: 'All India (Electricity Act, 2003 Framework)',
    effectiveDate: '2024-06-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://powermin.gov.in/',
    summary:
      'Requires at least 15 clear days written notice before disconnecting supply for arrears and bars disconnection if the disputed sum or average-bill deposit is paid under protest.',
  },
  'SRC-CGRF-OMBUDSMAN-2025': {
    id: 'SRC-CGRF-OMBUDSMAN-2025',
    title: 'Consumer Grievance Redressal Forum (CGRF) & Electricity Ombudsman Rules',
    authorityName: 'Forum of Regulators (Electricity Consumer Redressal Guidelines)',
    jurisdiction: 'State Electricity Regulatory Commissions (All States)',
    effectiveDate: '2025-07-01',
    reviewedAt: '2026-10-28',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://cercind.gov.in/',
    summary:
      'Consumers can escalate unresolved billing disputes to the CGRF first and appeal a CGRF order to the State Electricity Ombudsman within 30 days at zero court fee.',
  },
  'SRC-STALE-TAX-CIRCULAR-2023': {
    id: 'SRC-STALE-TAX-CIRCULAR-2023',
    title: 'Legacy Municipal Valuation Circular No. 08/2023 (Archived Schedule)',
    authorityName: 'Illustrative State Urban Directorate Archive',
    jurisdiction: 'Sample State Urban Directorate (Needs Re-verification)',
    effectiveDate: '2023-05-12',
    reviewedAt: '2024-03-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Historical assessment circular included to demonstrate stale-source flagging when last reviewed more than 180 days ago.',
  },
  'SRC-UNVERIFIED-WARD-FORUM-NOTE': {
    id: 'SRC-UNVERIFIED-WARD-FORUM-NOTE',
    title: 'Unverified Resident WhatsApp & Blog Commentary on Late-Fee Waivers',
    authorityName: 'Unverified Community Post',
    jurisdiction: 'Local Ward Rumour (Unverified)',
    effectiveDate: '2026-08-01',
    reviewedAt: '2026-08-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: 'https://example.invalid/unverified-note',
    summary:
      'Claims verbal requests to a counter clerk automatically pause statutory 30-day appeal deadlines. Flagged as unverified and contradicted by written-objection rules.',
  },
});

export const DECODER_SCENARIOS = Object.freeze({
  'NOTICE-WARD-TAX-01': {
    id: 'NOTICE-WARD-TAX-01',
    synthetic: true,
    availability: 'available',
    fictionalBadge: 'FICTIONAL SAMPLE NOTICE — FOR PRACTICE ONLY',
    noticeCode: 'SYNTH-ULB/ASSESS/2026-409',
    issuingAuthority: 'Office of the Deputy Assessor (Fictional Ward-12 Municipal Zone)',
    jurisdiction: 'Illustrative Urban Local Body Framework (India)',
    effectiveDate: '2026-11-01',
    title: {
      standard: 'Notice 1: Provisional Property Tax Revision & Show-Cause Intimation',
      plain: 'Notice 1: City Tax Increase & How to Reply Notice',
      i18nKey: 'languageDecoder.scenario.taxTitle',
    },
    summary: {
      standard:
        'Decode a fictional municipal tax revision notice filled with legal Latin and statutory cross-references to find the real deadline, safe reply steps, and appeal authority.',
      plain:
        'Practice reading a pretend city tax letter to find the last date to reply, what papers are safe to share, and who hears your appeal.',
      i18nKey: 'languageDecoder.scenario.taxSummary',
    },
    baselineSkills: {
      jargonTranslation: 45,
      deadlineExtraction: 45,
      requiredActionMapping: 45,
      appealRouteVerification: 45,
    },
    clauses: [
      {
        id: 'C-TAX-1',
        label: 'Clause 1 — Operative Demand & Legal Phrase',
        category: 'statutory_basis',
        bureaucraticText:
          'WHEREAS, upon suo motu quinquennial reassessment under Section 142(b) read with Bye-Law 9, the Annual Rateable Value of Fictional Plot No. 12-A stands provisionally enhanced from Rs. 18,000 to Rs. 34,500; you are hereby called upon to show cause why the said revision ought not to be made absolute.',
        reviewedPlainText: {
          standard:
            'The municipal office is proposing (not yet finalizing) an increase in your property tax valuation from Rs. 18,000 to Rs. 34,500 based on a 5-year review, and is inviting your written explanation before finalizing it.',
          plain:
            'The city office wants to raise your property tax value, but it is NOT final yet. They are asking for your reply first.',
        },
      },
      {
        id: 'C-TAX-2',
        label: 'Clause 2 — Statutory Reply Window',
        category: 'deadline',
        bureaucraticText:
          'TAKE NOTICE that any written objection hereto must be lodged within thirty (30) clear days reckoned from the date of actual service of this intimation upon the recorded assessee; failure whereof shall render the provisional assessment conclusive ex parte, save where sufficient cause for condonation up to 15 further days is shown in writing.',
        reviewedPlainText: {
          standard:
            'You have 30 full days starting from the day you actually received this notice (not the print date) to file a written objection. If you miss 30 days for a valid reason, you may request up to 15 extra days in writing.',
          plain:
            'Count 30 days from the day you got this letter. Send your written reply before day 30, or ask for up to 15 extra days in writing if you have a genuine reason.',
        },
      },
      {
        id: 'C-TAX-3',
        label: 'Clause 3 — Required Supporting Action (Synthetic Only)',
        category: 'required_action',
        bureaucraticText:
          'THE ASSESSEE SHALL annex a signed Objection Memorandum quoting the Notice Reference ID, accompanied by floor-area self-declaration and prior payment receipt copy at the Zonal Facilitation Counter or official municipal portal; no OTP, bank PIN, or original identity card is solicited or payable.',
        reviewedPlainText: {
          standard:
            'Submit a signed written objection citing the Notice Reference ID with your floor-area self-declaration and a copy of your previous tax receipt—and obtain a dated receipt. Never share OTPs, bank details, or original ID cards.',
          plain:
            'Write a short objection letter with the notice number, your room-size form, and a copy of your old tax receipt. Never give OTPs, bank details, or original IDs.',
        },
      },
      {
        id: 'C-TAX-4',
        label: 'Clause 4 — Consequence & First Appellate Route',
        category: 'appeal_route',
        bureaucraticText:
          'SHOULD the Assessing Officer affirm the enhanced levy post-hearing, an aggrieved party may prefer a statutory First Appeal before the Zonal Municipal Valuation Tribunal within 45 days of receipt of the reasoned speaking order, subject to depositing only the undisputed base-year tax.',
        reviewedPlainText: {
          standard:
            'If the officer rejects your objection after a hearing, you can appeal to the Zonal Municipal Valuation Tribunal within 45 days of receiving the written decision—and you only need to pay the undisputed old tax amount while appealing.',
          plain:
            'If the officer still says no after hearing you, you have 45 days to appeal to the Zonal Valuation Tribunal. You only pay the old agreed tax amount while the appeal runs.',
        },
      },
    ],
    reviewedPlainBrief: {
      summary: {
        standard:
          'This is a provisional (proposed) municipal property tax reassessment notice. Nothing is final until your objection window closes or a speaking order is passed.',
        plain:
          'This letter proposes a higher property tax value. It is not final until you get a chance to reply.',
      },
      deadlineSummary: {
        standard:
          '30 clear days from the date you receive the notice (plus up to 15 days written condonation for valid cause); 45 days to appeal a final speaking order.',
        plain:
          '30 days from receiving the letter to object; up to 15 extra days if delayed for a real reason; 45 days to appeal any final order.',
      },
      requiredActionSummary: {
        standard:
          'File a signed Objection Memorandum quoting the Notice ID, floor-area self-declaration, and copy of past receipt—collect an acknowledgement. Do not share OTPs, Aadhaar numbers, or bank credentials.',
        plain:
          'Send a signed reply letter with the notice number, area form, and old receipt copy, and take a stamped receipt. Never share OTPs or bank info.',
      },
      appealRouteSummary: {
        standard:
          'First, a personal hearing before the Deputy Assessor; if rejected by written order, file First Appeal with the Zonal Municipal Valuation Tribunal paying only the undisputed base tax.',
        plain:
          'First ask the Deputy Assessor for a hearing. If they still reject it in writing, appeal to the Zonal Valuation Tribunal and pay only the old undisputed tax.',
      },
    },
    verifiedSourceIds: [
      'SRC-MODEL-MUN-ACT-2025',
      'SRC-ULB-CITIZEN-CHARTER-2026',
      'SRC-STALE-TAX-CIRCULAR-2023',
      'SRC-UNVERIFIED-WARD-FORUM-NOTE',
    ],
  },
  'NOTICE-DISCOM-02': {
    id: 'NOTICE-DISCOM-02',
    synthetic: true,
    availability: 'available',
    fictionalBadge: 'FICTIONAL SAMPLE NOTICE — FOR PRACTICE ONLY',
    noticeCode: 'SYNTH-DISCOM/BILL/2026-118',
    issuingAuthority: 'Sub-Divisional Billing Cell (Fictional Metro Power Utility)',
    jurisdiction: 'Illustrative State Electricity Supply Code (India)',
    effectiveDate: '2026-10-01',
    title: {
      standard: 'Notice 2: Disputed Electricity Arrears & Disconnection Intimation',
      plain: 'Notice 2: Power Bill Disputed Dues & Cut-Off Warning',
      i18nKey: 'languageDecoder.scenario.discomTitle',
    },
    summary: {
      standard:
        'Decode a fictional power-utility disconnection intimation to distinguish the 15-day statutory protection window, protest-payment safeguard, and CGRF/Ombudsman appeal chain.',
      plain:
        'Read a pretend electricity cut-off warning to find the 15-day safety window, what to pay under protest, and how to complain to CGRF.',
      i18nKey: 'languageDecoder.scenario.discomSummary',
    },
    baselineSkills: {
      jargonTranslation: 50,
      deadlineExtraction: 50,
      requiredActionMapping: 50,
      appealRouteVerification: 50,
    },
    clauses: [
      {
        id: 'C-ELEC-1',
        label: 'Clause 1 — Alleged Arrears & Statutory Notice',
        category: 'statutory_basis',
        bureaucraticText:
          'PURSUANT TO Section 56(1) of the Electricity Act framework, notice is hereby served that an unadjusted meter-escalation demand of Rs. 9,420 stands debited against Fictional Consumer No. SYN-MTR-882; supply is liable to temporary severance in default of settlement.',
        reviewedPlainText: {
          standard:
            'The utility claims Rs. 9,420 in disputed meter charges and is issuing a formal advance disconnection warning before any power cut can legally occur.',
          plain:
            'The power company says you owe Rs. 9,420 from a meter jump and is giving an advance warning before cutting power.',
        },
      },
      {
        id: 'C-ELEC-2',
        label: 'Clause 2 — Mandatory 15 Clear Days Window',
        category: 'deadline',
        bureaucraticText:
          'NO DISCONNECTION shall take effect prior to the expiry of fifteen (15) clear days from the date of service hereof; provided further that remittance of the undisputed average six-month consumption charge under protest stays severance pending meter verification.',
        reviewedPlainText: {
          standard:
            'Power cannot be disconnected for at least 15 clear days after you receive this notice. Paying your normal 6-month average bill "under protest" pauses disconnection while the meter is checked.',
          plain:
            'They cannot cut power for at least 15 full days after you receive this letter. Paying your usual average bill "under protest" stops disconnection during checks.',
        },
      },
      {
        id: 'C-ELEC-3',
        label: 'Clause 3 — Meter Check & Safe Verification Action',
        category: 'required_action',
        bureaucraticText:
          'THE CONSUMER MAY lodge a written Meter Accuracy & Billing Review Request quoting Consumer ID SYN-MTR-882 at the Sub-Divisional Desk; official staff never request remote-access apps, UPI collect approvals, or card CVVs to avert disconnection.',
        reviewedPlainText: {
          standard:
            'Submit a written meter-accuracy and billing review request using your Consumer ID and get a docket number. Ignore any call or SMS demanding UPI approvals, OTPs, or screen-share apps.',
          plain:
            'Send a written request asking to check the meter and get a complaint number. Never approve UPI links, OTPs, or phone-share apps.',
        },
      },
      {
        id: 'C-ELEC-4',
        label: 'Clause 4 — CGRF & Electricity Ombudsman Appeal Route',
        category: 'appeal_route',
        bureaucraticText:
          'WHERE redressal at the Sub-Divisional Cell remains unsatisfactory after 15 days, the consumer may institute a zero-fee representation before the Consumer Grievance Redressal Forum (CGRF), and thereafter appeal to the State Electricity Ombudsman within 30 days of the CGRF order.',
        reviewedPlainText: {
          standard:
            'If the local office does not resolve the dispute within 15 days, file a free complaint with the Consumer Grievance Redressal Forum (CGRF); if still unsatisfied, appeal to the Electricity Ombudsman within 30 days.',
          plain:
            'If the local office does not fix it in 15 days, complain for free to CGRF. If still unhappy, appeal to the Electricity Ombudsman within 30 days.',
        },
      },
    ],
    reviewedPlainBrief: {
      summary: {
        standard:
          'A statutory Section 56(1) advance disconnection warning gives you procedural protection—it is not an immediate cut-off order.',
        plain:
          'This warning gives you at least 15 days and a way to stop power cut-off while your meter is checked.',
      },
      deadlineSummary: {
        standard:
          '15 clear days before any disconnection; 15 days local resolution window before approaching CGRF; 30 days from CGRF order to appeal to the Electricity Ombudsman.',
        plain:
          '15 clear days before cut-off; 15 days for local review; 30 days to appeal a CGRF decision to the Ombudsman.',
      },
      requiredActionSummary: {
        standard:
          'File a written Meter Accuracy & Billing Review Request, optionally pay the undisputed average bill under protest, and reject any UPI/OTP/remote-access demands.',
        plain:
          'Ask in writing for a meter test, pay your usual average bill under protest if needed, and reject any OTP or UPI payment links.',
      },
      appealRouteSummary: {
        standard:
          'Sub-Divisional Billing Cell -> Consumer Grievance Redressal Forum (CGRF, zero fee) -> State Electricity Ombudsman (within 30 days).',
        plain:
          'Local Billing Desk -> CGRF (free) -> State Electricity Ombudsman (within 30 days).',
      },
    },
    verifiedSourceIds: [
      'SRC-ELEC-ACT-SEC56-2024',
      'SRC-CGRF-OMBUDSMAN-2025',
      'SRC-ULB-CITIZEN-CHARTER-2026',
    ],
  },
  'NOTICE-PDS-03': {
    id: 'NOTICE-PDS-03',
    synthetic: true,
    availability: 'unavailable',
    fictionalBadge: 'FICTIONAL SAMPLE NOTICE — SOURCE REVIEW PENDING',
    title: {
      standard: 'Notice 3: Fictional Ration Card Verification & Temporary Suspension Notice',
      plain: 'Notice 3: Ration Card Check Notice (Temporarily Unavailable)',
      i18nKey: 'languageDecoder.scenario.pdsTitle',
    },
    summary: {
      standard:
        'Scenario temporarily paused while state Food & Civil Supplies grievance notification timelines undergo source-date verification.',
      plain:
        'This practice notice is paused while reviewers confirm the latest official timelines.',
      i18nKey: 'languageDecoder.scenario.pdsSummary',
    },
    unavailableReason: {
      standard:
        'Notice 3 (NOTICE-PDS-03) is intentionally marked unavailable until dated state NFSA Grievance Redressal Officer circular metadata is verified. Choose Notice 1 or Notice 2 to play.',
      plain:
        'Notice 3 is paused until our reviewers confirm the official rule dates. Please pick Notice 1 or Notice 2.',
    },
  },
});

export const DECODER_LEVELS = Object.freeze([
  // ---------------- NOTICE-WARD-TAX-01 (4 stages, 8 nodes) ----------------
  {
    id: 'tax-stage-1-jargon',
    scenarioId: 'NOTICE-WARD-TAX-01',
    order: 1,
    domain: 'jargon_translation',
    title: {
      standard: 'Stage 1: Translate Bureaucratic Phrasing',
      plain: 'Step 1: Turn Legal Words into Plain Words',
    },
    objective: {
      standard:
        'Decode legal phrases like "suo motu quinquennial reassessment" and "show cause why the revision ought not to be made absolute" without misreading them as a final penalty.',
      plain:
        'Find out what the formal words actually mean in everyday language.',
    },
    entryNodeId: 'tax-s1-n1',
    nodes: [
      {
        id: 'tax-s1-n1',
        clauseId: 'C-TAX-1',
        prompt: {
          standard:
            'In Clause 1, the notice says the value "stands provisionally enhanced" and asks you to "show cause why the said revision ought not to be made absolute." What does this mean for the taxpayer?',
          plain:
            'Clause 1 says the tax value is "provisionally enhanced" and asks you to "show cause." What does that actually mean?',
        },
        hints: [
          {
            id: 'hint-tax-s1-n1',
            text: {
              standard:
                'Look at the two anchor words: "provisionally" (temporary/proposed) and "show cause" (give your explanation before a final order).',
              plain:
                '"Provisionally" means proposed, not final. "Show cause" means give your side of the story first.',
            },
          },
        ],
        preferredOptionId: 'tax-s1-n1-opt-provisional',
        preferredEvidenceSummary: {
          standard:
            'Clause 1 pairs "provisionally enhanced" with "show cause", confirming this is a proposed 5-year review open to taxpayer objection before any final assessment order.',
          plain:
            'Clause 1 uses "provisionally" and "show cause", which proves this is a proposed change you can challenge before it becomes final.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Legal Meaning of Notice',
            plain: 'What This Letter Really Means',
          },
          reviewedPlainExplanation: {
            standard:
              'Provisional enhancement + show cause means the Rs. 34,500 figure is a proposed revision from a 5-year review, not a final demand bill.',
            plain:
              'The higher Rs. 34,500 amount is only a proposal right now, not a final bill.',
          },
          keyTakeaway: {
            standard: 'Never treat a "provisional show-cause" notice as an already finalized debt.',
            plain: 'A "show cause" letter invites your reply before a final decision.',
          },
          clauseCitation: 'Clause 1 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s1-n1-opt-provisional',
            label: {
              standard: 'It is a proposed 5-year tax increase inviting my written explanation before becoming final',
              plain: 'It is a proposed tax increase asking for my reply before it becomes final',
            },
            decodedAnswerText: {
              standard: 'Proposed 5-year valuation change; taxpayer can reply before final order.',
              plain: 'Proposed tax increase; I can reply before it is final.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 18,
              deadlineExtraction: 2,
              requiredActionMapping: 2,
              appealRouteVerification: 2,
            },
            reasoning: {
              standard:
                'Accurate decode! "Quinquennial" means every 5 years, "provisionally" means not yet final, and "show cause" invites your reply before any order is confirmed.',
              plain:
                'Spot on! "Provisionally" means not final yet, and "show cause" asks for your explanation.',
            },
            nextNodeId: 'tax-s1-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
          {
            id: 'tax-s1-n1-opt-final',
            label: {
              standard: 'It is a final criminal penalty that cannot be questioned and requires immediate full payment',
              plain: 'It is a final punishment and I have no right to question it',
            },
            decodedAnswerText: {
              standard: 'Final penalty with no opportunity to reply.',
              plain: 'Final punishment with no chance to reply.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: -5,
              deadlineExtraction: 0,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Misreading "show cause" as a final penalty can cause panic or rushed payment. A show-cause notice specifically gives you a chance to respond first.',
              plain:
                'Careful! "Show cause" actually means you have a right to explain your side before anything becomes final.',
            },
            nextNodeId: 'tax-s1-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
      {
        id: 'tax-s1-n2',
        clauseId: 'C-TAX-2',
        prompt: {
          standard:
            'In Clause 2, what does "render the provisional assessment conclusive ex parte" warn will happen if no objection is filed?',
          plain:
            'In Clause 2, what does "conclusive ex parte" mean if nobody replies?',
        },
        hints: [
          {
            id: 'hint-tax-s1-n2',
            text: {
              standard:
                '"Ex parte" means decided in the absence of the other party (without hearing your side).',
              plain:
                '"Ex parte" means the office decides with only one side present—without your reply.',
            },
          },
        ],
        preferredOptionId: 'tax-s1-n2-opt-one-sided',
        preferredEvidenceSummary: {
          standard:
            '"Conclusive ex parte" means the proposed value becomes final in your absence because no objection was submitted on time.',
          plain:
            'If you do not reply in time, the office finalizes the proposed amount without hearing your side.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Default Consequence Meaning',
            plain: 'What Happens If You Ignore It',
          },
          reviewedPlainExplanation: {
            standard:
              'If you do not object within the deadline, the proposed Rs. 34,500 valuation is confirmed without your input ("ex parte").',
            plain:
              'If no reply is sent on time, the higher tax value becomes final without your side being heard.',
          },
          keyTakeaway: {
            standard: 'Silence converts a provisional notice into a final ex parte assessment.',
            plain: 'Not replying lets the proposed tax become final automatically.',
          },
          clauseCitation: 'Clause 2 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s1-n2-opt-one-sided',
            label: {
              standard: 'The proposed valuation becomes final without hearing my side if I fail to object in time',
              plain: 'The proposed tax becomes final without hearing me if I do not reply on time',
            },
            decodedAnswerText: {
              standard: 'Proposed tax becomes final in my absence if I do not reply.',
              plain: 'Higher tax becomes final if I do not reply.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 16,
              deadlineExtraction: 4,
              requiredActionMapping: 0,
              appealRouteVerification: 2,
            },
            reasoning: {
              standard:
                'Correct! "Ex parte" literally means "from one party"—the authority finalizes the provisional assessment because no counter-objection was filed.',
              plain:
                'Right! Without your reply, they finalize the figure using only their own records.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
          {
            id: 'tax-s1-n2-opt-cancelled',
            label: {
              standard: 'The municipal office automatically cancels the tax increase if I stay silent',
              plain: 'The tax increase gets cancelled automatically if I do nothing',
            },
            decodedAnswerText: {
              standard: 'Notice cancels itself if ignored.',
              plain: 'Tax increase cancels if ignored.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: -4,
              deadlineExtraction: -2,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Doing nothing does not cancel a show-cause notice—it allows the proposed figure to be confirmed ex parte.',
              plain:
                'Ignoring the letter will not cancel it; it lets the higher amount get locked in.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
    ],
  },
  {
    id: 'tax-stage-2-deadlines',
    scenarioId: 'NOTICE-WARD-TAX-01',
    order: 2,
    domain: 'deadline_extraction',
    title: {
      standard: 'Stage 2: Identify Statutory Deadlines',
      plain: 'Step 2: Find the Exact Reply Deadlines',
    },
    objective: {
      standard:
        'Pinpoint when the 30-day objection clock actually starts and verify whether late-filing grace exists under official rules.',
      plain:
        'Check which day the 30-day countdown starts and what happens if you are delayed.',
    },
    entryNodeId: 'tax-s2-n1',
    nodes: [
      {
        id: 'tax-s2-n1',
        clauseId: 'C-TAX-2',
        prompt: {
          standard:
            'Clause 2 requires written objection "within thirty (30) clear days reckoned from the date of actual service of this intimation." When does the 30-day clock begin?',
          plain:
            'Clause 2 gives "30 clear days from the date of actual service." When does your 30-day timer start?',
        },
        hints: [
          {
            id: 'hint-tax-s2-n1',
            text: {
              standard:
                '"Date of actual service" means the day the notice was delivered/received by the taxpayer, not when it was drafted or printed.',
              plain:
                '"Actual service" means the day the notice reached you—keep the envelope or delivery timestamp.',
            },
          },
        ],
        preferredOptionId: 'tax-s2-n1-opt-service',
        preferredEvidenceSummary: {
          standard:
            'Clause 2 explicitly anchors the 30 clear days to "the date of actual service", matching Model Municipal Assessment guidelines.',
          plain:
            'Clause 2 says the 30 days are counted from the date of actual service (delivery to you).',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Objection Deadline Trigger',
            plain: 'When the 30-Day Clock Starts',
          },
          reviewedPlainExplanation: {
            standard:
              '30 clear days starting from the date the notice is actually served/delivered to the assessee, excluding the day of receipt.',
            plain:
              '30 full days counted from the day the letter is actually delivered to you.',
          },
          keyTakeaway: {
            standard: 'Always record the delivery/service date so late postal dispatch does not shrink your 30-day window.',
            plain: 'Note the day you received the letter—not just the date printed at the top.',
          },
          clauseCitation: 'Clause 2 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s2-n1-opt-service',
            label: {
              standard: '30 clear days starting from the date the notice is actually delivered/served to me',
              plain: '30 full days starting from the day the letter is delivered to me',
            },
            decodedAnswerText: {
              standard: '30 clear days from actual delivery/service date.',
              plain: '30 days from the day the notice was delivered.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 20,
              requiredActionMapping: 2,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Exact! Counting from actual service protects citizens from postal or dispatch delays.',
              plain:
                'Correct! Counting from delivery day protects you if the letter arrived late.',
            },
            nextNodeId: 'tax-s2-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
          {
            id: 'tax-s2-n1-opt-jan1',
            label: {
              standard: '30 days from the start of the financial year regardless of when the letter arrived',
              plain: '30 days from the start of the tax year even if the letter came later',
            },
            decodedAnswerText: {
              standard: '30 days from financial year start.',
              plain: '30 days from start of year.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: -5,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Clause 2 does not count from the financial year start; it explicitly counts from "actual service" of the notice.',
              plain:
                'Not quite—the letter clearly counts 30 days from the day it was served to you.',
            },
            nextNodeId: 'tax-s2-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
      {
        id: 'tax-s2-n2',
        clauseId: 'C-TAX-2',
        prompt: {
          standard:
            'If a taxpayer misses day 30 due to hospitalization, what does Clause 2 say vs an unverified ward blog rumour claiming a verbal counter request stops the clock?',
          plain:
            'If someone misses day 30 due to illness, does Clause 2 require a written delay request or just a verbal chat at the counter?',
        },
        hints: [
          {
            id: 'hint-tax-s2-n2',
            text: {
              standard:
                'Compare Clause 2 ("sufficient cause for condonation up to 15 further days is shown in writing") with the unverified commentary warning.',
              plain:
                'Clause 2 requires "in writing" for up to 15 extra days. Unverified blog rumours about verbal pauses are flagged as unreliable.',
            },
          },
        ],
        preferredOptionId: 'tax-s2-n2-opt-written',
        preferredEvidenceSummary: {
          standard:
            'Clause 2 allows up to 15 extra days only when "sufficient cause for condonation... is shown in writing"; verbal promises are unverified.',
          plain:
            'You must ask in writing for up to 15 extra days with a valid reason—verbal claims are unverified.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Late-Filing Grace Rule',
            plain: 'Extra Days If Delayed',
          },
          reviewedPlainExplanation: {
            standard:
              'Up to 15 extra days may be granted if you submit a written request showing valid reason ("condonation"). Verbal counter assurances do not pause the deadline.',
            plain:
              'Ask in writing for up to 15 extra days with your reason. Never rely on a verbal promise.',
          },
          keyTakeaway: {
            standard: 'Always put condonation/extension requests in writing and distrust unverified verbal-pause rumours.',
            plain: 'Always submit delay requests in writing, not verbally.',
          },
          clauseCitation: 'Clause 2 vs Flagged Unverified Source',
        },
        options: [
          {
            id: 'tax-s2-n2-opt-written',
            label: {
              standard: 'Submit a written condonation request within 15 extra days explaining sufficient cause; ignore unverified verbal-pause rumours',
              plain: 'Send a written request within 15 extra days giving your reason; do not trust verbal promises',
            },
            decodedAnswerText: {
              standard: 'Written condonation request up to 15 extra days.',
              plain: 'Written request for up to 15 extra days.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 18,
              requiredActionMapping: 4,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Great catch! You relied on the dated Clause 2 rule ("shown in writing") and rejected the unverified community rumour.',
              plain:
                'Well done! Putting the delay reason in writing follows the notice rule instead of unverified rumours.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025', 'SRC-UNVERIFIED-WARD-FORUM-NOTE'],
          },
          {
            id: 'tax-s2-n2-opt-verbal',
            label: {
              standard: 'Rely on a verbal remark at the counter because the ward blog post says verbal requests pause deadlines indefinitely',
              plain: 'Just tell a clerk verbally because a local blog says that pauses the deadline forever',
            },
            decodedAnswerText: {
              standard: 'Verbal request pauses deadline indefinitely.',
              plain: 'Verbal talk pauses the deadline.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: -5,
              requiredActionMapping: -3,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'That claim comes from an unverified community post (flagged UNVERIFIED_SOURCE). Clause 2 explicitly requires written cause and caps condonation at 15 days.',
              plain:
                'Watch out! That verbal-pause idea is an unverified rumour. Clause 2 requires a written request within 15 days.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-UNVERIFIED-WARD-FORUM-NOTE', 'SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
    ],
  },
  {
    id: 'tax-stage-3-actions',
    scenarioId: 'NOTICE-WARD-TAX-01',
    order: 3,
    domain: 'required_action_mapping',
    title: {
      standard: 'Stage 3: Map Required Actions & Safe Documents',
      plain: 'Step 3: Pick Safe Documents & Right Actions',
    },
    objective: {
      standard:
        'Identify the exact objection packet required by Clause 3 while protecting sensitive personal credentials.',
      plain:
        'Choose the right reply documents and protect your private details.',
    },
    entryNodeId: 'tax-s3-n1',
    nodes: [
      {
        id: 'tax-s3-n1',
        clauseId: 'C-TAX-3',
        prompt: {
          standard:
            'According to Clause 3, which action packet satisfies the notice requirement safely?',
          plain:
            'Look at Clause 3. Which set of items should you submit to reply safely?',
        },
        hints: [
          {
            id: 'hint-tax-s3-n1',
            text: {
              standard:
                'Clause 3 lists 3 concrete items: signed Objection Memorandum with Notice Reference ID, floor-area self-declaration, and prior receipt copy.',
              plain:
                'Check the 3 items listed in Clause 3: signed letter with Notice ID, floor-area form, and old receipt copy.',
            },
          },
        ],
        preferredOptionId: 'tax-s3-n1-opt-packet',
        preferredEvidenceSummary: {
          standard:
            'Clause 3 specifies a signed Objection Memorandum quoting the Notice ID, floor-area self-declaration, and copy of prior payment receipt—with zero OTP or bank PIN.',
          plain:
            'Clause 3 asks only for a signed reply with the notice number, room-area form, and old receipt copy.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Required Reply Packet',
            plain: 'What to Submit',
          },
          reviewedPlainExplanation: {
            standard:
              'Signed Objection Memorandum (quoting Notice ID) + floor-area self-declaration + copy of past tax receipt, submitted for a dated acknowledgement slip.',
            plain:
              'Signed objection letter + area self-declaration + copy of old receipt, plus get a stamped receipt.',
          },
          keyTakeaway: {
            standard: 'Always keep copies and request a dated acknowledgement slip.',
            plain: 'Keep copies and always collect a stamped receipt.',
          },
          clauseCitation: 'Clause 3 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s3-n1-opt-packet',
            label: {
              standard: 'Signed Objection Memorandum quoting Notice ID, floor-area self-declaration, and prior receipt copy (getting a dated receipt)',
              plain: 'Signed reply letter with the notice number, room-size form, and old receipt copy (and get a stamped receipt)',
            },
            decodedAnswerText: {
              standard: 'Signed Objection Memorandum + floor-area self-declaration + prior receipt copy.',
              plain: 'Signed letter + area form + old receipt copy.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 0,
              requiredActionMapping: 20,
              appealRouteVerification: 2,
            },
            reasoning: {
              standard:
                'Accurate! You matched all three items listed in Clause 3 and ensured proof of filing via an acknowledgement receipt.',
              plain:
                'Perfect! Those are the exact three items in Clause 3, plus a stamped receipt for proof.',
            },
            nextNodeId: 'tax-s3-n2',
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026'],
          },
          {
            id: 'tax-s3-n1-opt-otp',
            label: {
              standard: 'Hand over original Aadhaar card, bank passbook, and share an SMS OTP with an agent to settle quickly',
              plain: 'Give original Aadhaar, bank passbook, and SMS OTP to a helper for fast approval',
            },
            decodedAnswerText: {
              standard: 'Share Aadhaar, bank details, and OTP.',
              plain: 'Share Aadhaar, bank info, and OTP.',
            },
            points: 0,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: -8,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Clause 3 explicitly warns that NO OTP, bank PIN, or original identity card is solicited. Sharing sensitive credentials poses severe fraud risk.',
              plain:
                'Stop! Clause 3 clearly states nobody should ask for your OTP, bank PIN, or original ID.',
            },
            nextNodeId: 'tax-s3-n2',
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026'],
          },
        ],
      },
      {
        id: 'tax-s3-n2',
        clauseId: 'C-TAX-3',
        prompt: {
          standard:
            'If a caller claims to be from the tax zone and demands an instant UPI payment link to "unlock objection filing", how should you respond based on Clause 3 & the Citizen Charter?',
          plain:
            'Someone calls asking for an instant UPI fee to let you file your objection. What is the safe action?',
        },
        hints: [
          {
            id: 'hint-tax-s3-n2',
            text: {
              standard:
                'Initial grievance objections carry zero filing fee under the Citizen Charter, and Clause 3 states no OTP or bank PIN is solicited.',
              plain:
                'Filing an initial objection is free—never pay random UPI links.',
            },
          },
        ],
        preferredOptionId: 'tax-s3-n2-opt-refuse',
        preferredEvidenceSummary: {
          standard:
            'Initial objections have zero filing fee and must be filed via the official portal or Zonal Facilitation Counter with an official receipt.',
          plain:
            'Refuse the UPI link and file only at the official counter or portal with a proper receipt.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Credential & Fee Safety',
            plain: 'Staying Safe from Fake Calls',
          },
          reviewedPlainExplanation: {
            standard:
              'Decline unsolicited UPI/OTP requests. File directly at the Zonal Facilitation Counter or official municipal portal with zero objection fee.',
            plain:
              'Reject fake payment links. File for free at the official desk or portal.',
          },
          keyTakeaway: {
            standard: 'Official notice objections never require OTP sharing or private UPI transfers.',
            plain: 'Never share OTPs or pay private UPI links to reply to a notice.',
          },
          clauseCitation: 'Clause 3 & Citizen Charter (2026)',
        },
        options: [
          {
            id: 'tax-s3-n2-opt-refuse',
            label: {
              standard: 'Refuse the UPI/OTP request and submit directly at the Zonal Facilitation Counter or official portal',
              plain: 'Say no to the UPI link and submit at the official office counter or portal',
            },
            decodedAnswerText: {
              standard: 'Reject unsolicited UPI/OTP; file only via official counter/portal.',
              plain: 'Reject fake UPI link; file at official desk or portal.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: 18,
              appealRouteVerification: 4,
            },
            reasoning: {
              standard:
                'Safe choice! Official Citizen Charter standards confirm zero filing fee for initial objections and forbid OTP/PIN collection.',
              plain:
                'Smart move! Filing your objection is free and never uses private UPI links.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026'],
          },
          {
            id: 'tax-s3-n2-opt-pay',
            label: {
              standard: 'Pay the caller via UPI immediately so the portal unlocks',
              plain: 'Pay the caller right away on UPI',
            },
            decodedAnswerText: {
              standard: 'Pay caller via UPI.',
              plain: 'Pay caller on UPI.',
            },
            points: 0,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: -6,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Unsolicited UPI links for notice replies are not official channels and violate Clause 3 safeguards.',
              plain:
                'Never pay private UPI links for government notices—that is unsafe.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026'],
          },
        ],
      },
    ],
  },
  {
    id: 'tax-stage-4-appeals',
    scenarioId: 'NOTICE-WARD-TAX-01',
    order: 4,
    domain: 'appeal_route_verification',
    title: {
      standard: 'Stage 4: Verify Appeal Route & Reviewed Comparison',
      plain: 'Step 4: Find the Right Appeal Office',
    },
    objective: {
      standard:
        'Identify the First Appellate Authority, the 45-day post-order window, and the pre-deposit rule before reviewing your full decoded brief.',
      plain:
        'Check where to appeal if your objection is rejected and how much you actually have to deposit.',
    },
    entryNodeId: 'tax-s4-n1',
    nodes: [
      {
        id: 'tax-s4-n1',
        clauseId: 'C-TAX-4',
        prompt: {
          standard:
            'If the Assessing Officer rejects your objection in a written speaking order, where and within what window does Clause 4 allow a First Appeal?',
          plain:
            'If the officer still says no in writing, which office hears your appeal and how many days do you have?',
        },
        hints: [
          {
            id: 'hint-tax-s4-n1',
            text: {
              standard:
                'Check the exact forum named in Clause 4 ("Zonal Municipal Valuation Tribunal") and the day count ("within 45 days of receipt of the reasoned speaking order").',
              plain:
                'Look for the tribunal name and the number of days after receiving the written decision.',
            },
          },
        ],
        preferredOptionId: 'tax-s4-n1-opt-tribunal',
        preferredEvidenceSummary: {
          standard:
            'Clause 4 designates the Zonal Municipal Valuation Tribunal within 45 days of receiving the written speaking order.',
          plain:
            'Appeal to the Zonal Municipal Valuation Tribunal within 45 days of getting the written decision.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'First Appeal Forum & Window',
            plain: 'Where & When to Appeal',
          },
          reviewedPlainExplanation: {
            standard:
              'File a statutory First Appeal before the Zonal Municipal Valuation Tribunal within 45 days of receiving the Assessing Officer’s written speaking order.',
            plain:
              'Appeal to the Zonal Municipal Valuation Tribunal within 45 days of receiving the written decision.',
          },
          keyTakeaway: {
            standard: 'Demand a written "speaking order" because the 45-day appeal window starts when you receive it.',
            plain: 'Always get the rejection in writing—your 45-day appeal window starts then.',
          },
          clauseCitation: 'Clause 4 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s4-n1-opt-tribunal',
            label: {
              standard: 'Zonal Municipal Valuation Tribunal within 45 days of receiving the written speaking order',
              plain: 'Zonal Municipal Valuation Tribunal within 45 days of getting the written decision',
            },
            decodedAnswerText: {
              standard: 'Zonal Municipal Valuation Tribunal within 45 days of order receipt.',
              plain: 'Zonal Valuation Tribunal within 45 days.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 4,
              requiredActionMapping: 0,
              appealRouteVerification: 20,
            },
            reasoning: {
              standard:
                'Spot on! You identified the exact tribunal forum and the 45-day trigger from receipt of the reasoned speaking order.',
              plain:
                'Right! You have 45 days after receiving the written rejection to appeal to the Zonal Tribunal.',
            },
            nextNodeId: 'tax-s4-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
          {
            id: 'tax-s4-n1-opt-none',
            label: {
              standard: 'There is no appeal route; only the same Assessing Officer can decide forever',
              plain: 'There is no higher office to appeal to',
            },
            decodedAnswerText: {
              standard: 'No appeal route available.',
              plain: 'No appeal possible.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: 0,
              appealRouteVerification: -6,
            },
            reasoning: {
              standard:
                'Clause 4 explicitly creates a statutory First Appeal before the Zonal Municipal Valuation Tribunal.',
              plain:
                'Incorrect—Clause 4 clearly gives you a 45-day right to appeal to the Zonal Tribunal.',
            },
            nextNodeId: 'tax-s4-n2',
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
      {
        id: 'tax-s4-n2',
        clauseId: 'C-TAX-4',
        prompt: {
          standard:
            'While your First Appeal is pending before the Tribunal, how much tax does Clause 4 require you to deposit?',
          plain:
            'While waiting for the Tribunal to hear your appeal, how much tax do you need to deposit?',
        },
        hints: [
          {
            id: 'hint-tax-s4-n2',
            text: {
              standard:
                'Read the last phrase of Clause 4: "subject to depositing only the undisputed base-year tax."',
              plain:
                'Look at the end of Clause 4: "only the undisputed base-year tax."',
            },
          },
        ],
        preferredOptionId: 'tax-s4-n2-opt-base',
        preferredEvidenceSummary: {
          standard:
            'Clause 4 limits the appeal pre-deposit to the undisputed base-year tax rather than the entire disputed enhancement.',
          plain:
            'You only deposit the old undisputed tax amount while appealing, not the disputed hike.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Appeal Pre-Deposit Condition',
            plain: 'Amount to Pay While Appealing',
          },
          reviewedPlainExplanation: {
            standard:
              'Deposit only the undisputed base-year tax; the contested enhancement stays paused until the Tribunal decides.',
            plain:
              'Pay only the old agreed tax amount while the appeal is decided.',
          },
          keyTakeaway: {
            standard: 'Never overpay a disputed increase just to unlock an appeal if rules only require the undisputed base amount.',
            plain: 'Check whether you only need to pay the old agreed amount while appealing.',
          },
          clauseCitation: 'Clause 4 (SYNTH-ULB/ASSESS/2026-409)',
        },
        options: [
          {
            id: 'tax-s4-n2-opt-base',
            label: {
              standard: 'Only the undisputed base-year tax amount (not the disputed increase)',
              plain: 'Only the old agreed tax amount, not the extra disputed hike',
            },
            decodedAnswerText: {
              standard: 'Deposit only the undisputed base-year tax.',
              plain: 'Pay only the old undisputed tax.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 0,
              requiredActionMapping: 4,
              appealRouteVerification: 18,
            },
            reasoning: {
              standard:
                'Correct! Clause 4 explicitly protects taxpayers from having to front the disputed hike during appeal.',
              plain:
                'Yes! You only pay the undisputed old amount while the Tribunal reviews your case.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
          {
            id: 'tax-s4-n2-opt-double',
            label: {
              standard: 'Double the full enhanced demand as a non-refundable bond',
              plain: 'Pay double the new higher bill upfront',
            },
            decodedAnswerText: {
              standard: 'Pay double the enhanced demand.',
              plain: 'Pay double the new bill.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: 0,
              appealRouteVerification: -5,
            },
            reasoning: {
              standard:
                'Clause 4 requires only the undisputed base-year tax, never a double non-refundable bond.',
              plain:
                'Incorrect—Clause 4 only asks for the undisputed old tax amount.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MODEL-MUN-ACT-2025'],
          },
        ],
      },
    ],
  },

  // ---------------- NOTICE-DISCOM-02 (4 stages, 4 nodes) ----------------
  {
    id: 'elec-stage-1-jargon',
    scenarioId: 'NOTICE-DISCOM-02',
    order: 1,
    domain: 'jargon_translation',
    title: {
      standard: 'Stage 1: Decode Disconnection Intimation',
      plain: 'Step 1: Understand the Power Cut Warning',
    },
    objective: {
      standard:
        'Distinguish a statutory advance intimation ("liable to temporary severance") from an immediate power shut-off.',
      plain:
        'Learn what "liable to temporary severance" means in plain English.',
    },
    entryNodeId: 'elec-s1-n1',
    nodes: [
      {
        id: 'elec-s1-n1',
        clauseId: 'C-ELEC-1',
        prompt: {
          standard:
            'In Clause 1, what does "supply is liable to temporary severance in default of settlement" mean under the Section 56(1) framework?',
          plain:
            'Clause 1 says power is "liable to temporary severance." What does that mean?',
        },
        hints: [
          {
            id: 'hint-elec-s1-n1',
            text: {
              standard:
                '"Liable to" + Section 56(1) notice means disconnection is a potential action after the notice period, not an immediate permanent cancellation.',
              plain:
                'It means power may be cut temporarily only after the notice window expires—not right away.',
            },
          },
        ],
        preferredOptionId: 'elec-s1-n1-opt-advance',
        preferredEvidenceSummary: {
          standard:
            'Section 56(1) requires an advance written warning before temporary disconnection, giving time to dispute or pay under protest.',
          plain:
            'It is a formal advance warning before temporary disconnection, not an instant shut-off.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Legal Effect of Notice',
            plain: 'What This Warning Means',
          },
          reviewedPlainExplanation: {
            standard:
              'An advance statutory warning of temporary disconnection for Rs. 9,420 alleged arrears—you still have a protection window to act.',
            plain:
              'An advance warning about disputed Rs. 9,420 dues; you have time to respond before any cut-off.',
          },
          keyTakeaway: {
            standard: 'Section 56 notices are advance safeguards, not immediate shut-offs.',
            plain: 'Advance disconnection warnings give you time to challenge the bill.',
          },
          clauseCitation: 'Clause 1 (SYNTH-DISCOM/BILL/2026-118)',
        },
        options: [
          {
            id: 'elec-s1-n1-opt-advance',
            label: {
              standard: 'It is an advance statutory warning of temporary disconnection if unresolved, not an instant shut-off',
              plain: 'It is an advance warning before temporary disconnection, giving me time to respond',
            },
            decodedAnswerText: {
              standard: 'Advance warning before temporary disconnection; time to dispute.',
              plain: 'Advance warning giving time to dispute.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 20,
              deadlineExtraction: 4,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Accurate! "Liable to temporary severance" signals conditional future action after Section 56 notice periods.',
              plain:
                'Correct! You still have the statutory notice window to act.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ELEC-ACT-SEC56-2024'],
          },
          {
            id: 'elec-s1-n1-opt-permanent',
            label: {
              standard: 'Your electricity meter is permanently confiscated today with zero right to review',
              plain: 'Your meter is cancelled forever today with no review',
            },
            decodedAnswerText: {
              standard: 'Permanent meter confiscation today.',
              plain: 'Meter cancelled forever today.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: -5,
              deadlineExtraction: 0,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Section 56(1) specifically prevents sudden disconnection without a clear advance notice window.',
              plain:
                'Not true—Clause 1 is a temporary warning and Section 56 gives advance days.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ELEC-ACT-SEC56-2024'],
          },
        ],
      },
    ],
  },
  {
    id: 'elec-stage-2-deadlines',
    scenarioId: 'NOTICE-DISCOM-02',
    order: 2,
    domain: 'deadline_extraction',
    title: {
      standard: 'Stage 2: Identify the 15-Day Protection Window',
      plain: 'Step 2: Check the 15-Day Cut-Off Window',
    },
    objective: {
      standard:
        'Verify the minimum 15 clear days protection and how paying the average bill under protest pauses disconnection.',
      plain:
        'Find out how many days must pass before cut-off and how to pause it.',
    },
    entryNodeId: 'elec-s2-n1',
    nodes: [
      {
        id: 'elec-s2-n1',
        clauseId: 'C-ELEC-2',
        prompt: {
          standard:
            'Under Clause 2, how many clear days must pass before disconnection, and what pauses severance during a meter dispute?',
          plain:
            'Under Clause 2, how many days protect you before cut-off, and how can you pause cut-off while checking the meter?',
        },
        hints: [
          {
            id: 'hint-elec-s2-n1',
            text: {
              standard:
                'Clause 2 specifies 15 clear days from service and mentions paying the undisputed 6-month average charge "under protest".',
              plain:
                'Look for "15 clear days" and "average six-month consumption charge under protest".',
            },
          },
        ],
        preferredOptionId: 'elec-s2-n1-opt-15days',
        preferredEvidenceSummary: {
          standard:
            'Clause 2 guarantees 15 clear days from service and stays disconnection if the undisputed 6-month average bill is paid under protest.',
          plain:
            '15 clear days from delivery, plus paying your normal 6-month average bill under protest pauses cut-off.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Disconnection Window & Stay Rule',
            plain: '15-Day Safety Window',
          },
          reviewedPlainExplanation: {
            standard:
              'At least 15 clear days from service before disconnection; paying the undisputed 6-month average consumption under protest stays disconnection during meter verification.',
            plain:
              '15 full days after delivery; pay your usual average bill under protest to stop cut-off during checks.',
          },
          keyTakeaway: {
            standard: 'You do not have to pay the disputed jump in full to stop disconnection—pay the undisputed average under protest.',
            plain: 'Pay your normal average bill under protest to keep power on during review.',
          },
          clauseCitation: 'Clause 2 (SYNTH-DISCOM/BILL/2026-118)',
        },
        options: [
          {
            id: 'elec-s2-n1-opt-15days',
            label: {
              standard: '15 clear days from service; paying the undisputed 6-month average charge under protest pauses disconnection',
              plain: '15 full days from delivery; paying my normal average bill under protest pauses power cut',
            },
            decodedAnswerText: {
              standard: '15 clear days; pay 6-month average under protest to pause severance.',
              plain: '15 days; pay normal average under protest.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 22,
              requiredActionMapping: 2,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Exact! Both the 15-day statutory floor and the under-protest average-bill safeguard are built directly into Section 56.',
              plain:
                'Right! 15 clear days plus the under-protest average payment rule keep your supply safe.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ELEC-ACT-SEC56-2024'],
          },
          {
            id: 'elec-s2-n1-opt-24hours',
            label: {
              standard: '24 hours from SMS dispatch unless the full disputed Rs. 9,420 is paid in cash',
              plain: 'Only 24 hours unless the full Rs. 9,420 is paid immediately',
            },
            decodedAnswerText: {
              standard: '24 hours; full disputed Rs. 9,420 required.',
              plain: '24 hours; full disputed amount required.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: -6,
              requiredActionMapping: 0,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                '24-hour cut-off threats violate Section 56(1) (which mandates 15 clear days) and ignore the under-protest average payment safeguard.',
              plain:
                'Watch out—Section 56 requires 15 clear days, never 24 hours.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ELEC-ACT-SEC56-2024'],
          },
        ],
      },
    ],
  },
  {
    id: 'elec-stage-3-actions',
    scenarioId: 'NOTICE-DISCOM-02',
    order: 3,
    domain: 'required_action_mapping',
    title: {
      standard: 'Stage 3: Choose Safe Meter-Review Action',
      plain: 'Step 3: Ask for a Meter Check Safely',
    },
    objective: {
      standard:
        'Use the official Meter Accuracy & Billing Review Request while rejecting remote-access and CVV scams.',
      plain:
        'Pick the safe way to ask for a meter test and spot scam tricks.',
    },
    entryNodeId: 'elec-s3-n1',
    nodes: [
      {
        id: 'elec-s3-n1',
        clauseId: 'C-ELEC-3',
        prompt: {
          standard:
            'What action does Clause 3 instruct you to take, and what red flag does it explicitly warn against?',
          plain:
            'Under Clause 3, how should you request a meter check and what scam should you refuse?',
        },
        hints: [
          {
            id: 'hint-elec-s3-n1',
            text: {
              standard:
                'Clause 3 directs you to the Sub-Divisional Desk with your synthetic Consumer ID and warns against remote-access apps, UPI collect, and card CVVs.',
              plain:
                'File in writing at the Sub-Divisional Desk and never share CVVs, UPI approvals, or phone-share apps.',
            },
          },
        ],
        preferredOptionId: 'elec-s3-n1-opt-desk',
        preferredEvidenceSummary: {
          standard:
            'File a written Meter Accuracy & Billing Review Request at the Sub-Divisional Desk; reject remote-access apps, UPI collect links, and CVV requests.',
          plain:
            'Send a written meter-check request to the Sub-Divisional Desk and ignore UPI/CVV/screen-share requests.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Required Review Action & Anti-Fraud Rule',
            plain: 'Safe Action to Take',
          },
          reviewedPlainExplanation: {
            standard:
              'Lodge a written Meter Accuracy & Billing Review Request quoting Consumer ID SYN-MTR-882 and reject any caller asking for screen-sharing, UPI collect approvals, or CVVs.',
            plain:
              'Submit a written meter-check request with your Consumer ID and reject phone-share apps or UPI requests.',
          },
          keyTakeaway: {
            standard: 'Utilities never need remote screen access or card CVVs to pause disconnection.',
            plain: 'Power staff never ask for screen-share apps or card CVVs.',
          },
          clauseCitation: 'Clause 3 (SYNTH-DISCOM/BILL/2026-118)',
        },
        options: [
          {
            id: 'elec-s3-n1-opt-desk',
            label: {
              standard: 'File a written Meter Accuracy & Billing Review Request at the Sub-Divisional Desk and reject UPI/CVV/remote-access calls',
              plain: 'Send a written meter-check request at the official desk and refuse UPI/CVV/phone-share calls',
            },
            decodedAnswerText: {
              standard: 'Written meter review request at Sub-Divisional Desk; reject UPI/CVV scams.',
              plain: 'Written meter check at official desk; refuse scams.',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: 22,
              appealRouteVerification: 2,
            },
            reasoning: {
              standard:
                'Correct! Filing a written docket creates an audit trail and protects your financial credentials.',
              plain:
                'Well done! A written request gives you a complaint number and keeps your money safe.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026', 'SRC-ELEC-ACT-SEC56-2024'],
          },
          {
            id: 'elec-s3-n1-opt-remote',
            label: {
              standard: 'Install a remote-access app so a caller can enter your card CVV to cancel disconnection',
              plain: 'Let a caller control your phone screen and enter your card CVV',
            },
            decodedAnswerText: {
              standard: 'Use remote-access app and share CVV.',
              plain: 'Share screen and CVV.',
            },
            points: 0,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: -8,
              appealRouteVerification: 0,
            },
            reasoning: {
              standard:
                'Clause 3 explicitly warns that official staff NEVER request remote-access apps, UPI collect approvals, or card CVVs.',
              plain:
                'Danger! Clause 3 explicitly warns against screen-sharing and CVV scams.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-ULB-CITIZEN-CHARTER-2026'],
          },
        ],
      },
    ],
  },
  {
    id: 'elec-stage-4-appeals',
    scenarioId: 'NOTICE-DISCOM-02',
    order: 4,
    domain: 'appeal_route_verification',
    title: {
      standard: 'Stage 4: Map CGRF & Ombudsman Appeal Chain',
      plain: 'Step 4: Find the Free Appeal Chain',
    },
    objective: {
      standard:
        'Confirm the two-step electricity appeal route (CGRF then Electricity Ombudsman) and compare your full decoded summary.',
      plain:
        'Identify CGRF and the Electricity Ombudsman, then review your plain-language brief.',
    },
    entryNodeId: 'elec-s4-n1',
    nodes: [
      {
        id: 'elec-s4-n1',
        clauseId: 'C-ELEC-4',
        prompt: {
          standard:
            'If the Sub-Divisional Cell does not resolve the dispute within 15 days, what is the two-step statutory appeal route in Clause 4?',
          plain:
            'If the local power office does not fix your bill in 15 days, what are the next two appeal offices?',
        },
        hints: [
          {
            id: 'hint-elec-s4-n1',
            text: {
              standard:
                'Clause 4 lists a zero-fee forum first (CGRF), followed by an appeal within 30 days to the State Electricity Ombudsman.',
              plain:
                'First CGRF (free), then State Electricity Ombudsman within 30 days.',
            },
          },
        ],
        preferredOptionId: 'elec-s4-n1-opt-cgrf',
        preferredEvidenceSummary: {
          standard:
            'File a zero-fee representation with the Consumer Grievance Redressal Forum (CGRF), then appeal within 30 days to the State Electricity Ombudsman.',
          plain:
            'Complain free to CGRF first, then appeal to the State Electricity Ombudsman within 30 days.',
        },
        reviewedPlainComparison: {
          categoryLabel: {
            standard: 'Two-Step Electricity Appeal Route',
            plain: 'Free Appeal Offices',
          },
          reviewedPlainExplanation: {
            standard:
              '1) Free complaint to CGRF if unresolved after 15 days; 2) Appeal CGRF’s order to the State Electricity Ombudsman within 30 days.',
            plain:
              '1) Free complaint to CGRF after 15 days; 2) Appeal to the Electricity Ombudsman within 30 days.',
          },
          keyTakeaway: {
            standard: 'Both CGRF and Electricity Ombudsman provide zero-fee statutory consumer redressal.',
            plain: 'You can use CGRF and the Ombudsman without paying court fees.',
          },
          clauseCitation: 'Clause 4 (SYNTH-DISCOM/BILL/2026-118)',
        },
        options: [
          {
            id: 'elec-s4-n1-opt-cgrf',
            label: {
              standard: 'Zero-fee representation to CGRF first, then appeal within 30 days to the State Electricity Ombudsman',
              plain: 'Free complaint to CGRF first, then appeal to the Electricity Ombudsman within 30 days',
            },
            decodedAnswerText: {
              standard: 'CGRF (zero fee) -> State Electricity Ombudsman (within 30 days).',
              plain: 'CGRF (free) -> Electricity Ombudsman (30 days).',
            },
            points: 25,
            outcomeKind: 'accurate_decode',
            skillDeltas: {
              jargonTranslation: 2,
              deadlineExtraction: 2,
              requiredActionMapping: 0,
              appealRouteVerification: 22,
            },
            reasoning: {
              standard:
                'Exact! You mapped the complete statutory escalation chain and 30-day Ombudsman window.',
              plain:
                'Spot on! CGRF is free and the Ombudsman hears appeals within 30 days.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CGRF-OMBUDSMAN-2025'],
          },
          {
            id: 'elec-s4-n1-opt-waive',
            label: {
              standard: 'Forfeit all appeal rights unless you hire a private lawyer to sue directly in the Supreme Court',
              plain: 'You can only go straight to the Supreme Court with a paid lawyer',
            },
            decodedAnswerText: {
              standard: 'No local forum; Supreme Court only.',
              plain: 'Only Supreme Court.',
            },
            points: 5,
            outcomeKind: 'misread_notice',
            skillDeltas: {
              jargonTranslation: 0,
              deadlineExtraction: 0,
              requiredActionMapping: 0,
              appealRouteVerification: -6,
            },
            reasoning: {
              standard:
                'Electricity consumer rules create accessible zero-fee forums (CGRF and Electricity Ombudsman) specifically so citizens do not need costly litigation.',
              plain:
                'Incorrect—CGRF and the Electricity Ombudsman are free consumer forums.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CGRF-OMBUDSMAN-2025'],
          },
        ],
      },
    ],
  },
]);

export const CIVIC_LANGUAGE_DECODER_PACK = Object.freeze({
  schemaVersion: DECODER_SCHEMA_VERSION,
  dataVersion: DECODER_DATA_VERSION,
  syntheticOnly: true,
  educationalDisclaimer: {
    standard:
      'All notices in the Civic Language Decoder are fictional training samples. Decoding scores measure educational practice only and never infer legal eligibility, creditworthiness, risk, credibility, or benefit entitlement.',
    plain:
      'All letters here are pretend examples for practice. Your score is only for learning and never decides real legal rights or benefits.',
  },
  sources: DECODER_SOURCES,
  scenarios: DECODER_SCENARIOS,
  levels: DECODER_LEVELS,
});
