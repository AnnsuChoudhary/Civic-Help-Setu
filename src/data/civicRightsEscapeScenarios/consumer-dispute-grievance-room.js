export const consumerDisputeGrievanceRoom = {
  id: 'consumer-dispute-grievance-room',
  slug: 'consumer-dispute-grievance',
  issue: 3568,
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  status: 'active',
  domain: 'consumer_disputes',
  domainLabel: 'Consumer Disputes',
  plainLanguageDomainLabel: 'Consumer & Bank Complaints',
  level: 'level3',
  difficultyLabel: 'Level 3 · High Difficulty',
  estimatedMinutes: 15,
  title: 'The Hidden Clause: Mis-Sold Appliance Warranty & Unauthorized Auto-Debit',
  plainLanguageTitle: 'Broken Appliance & Unwanted Bank Auto-Debit',
  subtitle:
    'Split District Consumer Commission vs. RBI Integrated Ombudsman jurisdiction, test pecuniary & residence rules (Sec. 34), and counter dark-pattern clauses.',
  plainLanguageSubtitle:
    'Practice sorting a broken product complaint from an unauthorized bank auto-debit and avoiding fake refund scams.',
  summary:
    'Fictional resident Raghavendra Rao (Case #SYN-CD-815, Karmapur District) bought a ₹42,000 inverter AC that failed in month 2. The store points to a pre-ticked "Shield Add-on" clause and says "sue us in our HQ city 600 km away", while a linked bank keeps auto-debiting ₹1,499/month 35 days after written revocation. Split the remedies accurately.',
  plainLanguageSummary:
    'In this fictional story, a new ₹42,000 AC broke and a bank kept taking ₹1,499 every month even after cancellation. Pick the right complaint office for each problem.',
  fictionalProfile: {
    caseCode: 'SYN-CD-815',
    residentName: 'Raghavendra Rao (Fictional Character)',
    locality: 'Karmapur District (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all names, invoice values, bank debits, and store clauses are 100% invented.',
  },
  jurisdiction: 'India (Consumer Protection Act, 2019; 2021 Jurisdiction Rules; RBI Integrated Ombudsman Scheme, 2021)',
  sourceVersion: 'CPA-2019 / RB-IOS-2021 / v2026.12',
  effectiveDate: '2020-07-20',
  fictionalNotice:
    'Practice only — 100% fictional scenario. Never enter real bank accounts, card numbers, CVVs, or OTPs.',
  educationalDisclaimer:
    'Educational practice simulation only. Game scores and paths are never a legal determination, eligibility decision, or official risk assessment.',
  clues: [
    {
      id: 'clue-invoice-darkpattern',
      title: 'Fictional Store Invoice #INV-SYN-815',
      plainLanguageTitle: 'Shop Bill with Pre-Ticked Extra Fee',
      tag: 'Primary Artifact',
      summary:
        'AC price: ₹42,000. Pre-ticked box added "Shield Add-on ₹1,499/mo". Footer states: "All disputes subject exclusively to Seller HQ City courts (600 km away)."',
      plainLanguageSummary:
        'The shop bill pre-ticked a ₹1,499/month extra fee and printed "complaints only in our head-office city 600 km away".',
      redFlag:
        'Pre-ticked add-ons implicate CCPA Dark Patterns Guidelines (basket sneaking); fine-print ouster clauses cannot defeat CPA 2019 Sec. 34(2)(d) home-district filing.',
    },
    {
      id: 'clue-bank-mandate',
      title: 'Fictional Bank Statement & Cancellation Email',
      plainLanguageTitle: 'Bank Statement Showing Debits After Cancellation',
      tag: 'Financial Trail',
      summary:
        'Written e-mandate revocation sent to the bank’s Grievance Redressal / Nodal Officer 35 days ago. Three unauthorized ₹1,499 debits still cleared.',
      plainLanguageSummary:
        'He emailed the bank to stop the ₹1,499 auto-debit 35 days ago, yet money is still being taken.',
      redFlag:
        '30+ days unresolved by a regulated bank/NBFC unlocks the RBI Integrated Ombudsman Scheme (RB-IOS 2021).',
    },
    {
      id: 'clue-forum-matrix',
      title: 'Pecuniary & Subject-Matter Matrix',
      plainLanguageTitle: 'Which Consumer or Bank Office Covers Which Claim',
      tag: 'Verified Statute',
      summary:
        'DCDRC handles consumer complaints up to ₹50 lakh consideration paid (2021 Rules); SCDRC > ₹50 lakh to ₹2 crore; NCDRC > ₹2 crore. RB-IOS 2021 handles regulated banks/NBFCs after 30 days. RERA applies only to real estate.',
      plainLanguageSummary:
        'Claims up to ₹50 lakh go to your local District Consumer Commission. Unresolved bank auto-debits (after 30 days) go to the RBI Ombudsman.',
      redFlag: null,
    },
  ],
  references: [
    {
      id: 'ref-cpa-2019',
      title: 'Consumer Protection Act, 2019 (Sec. 2(46), 2(47), 34(2)(d), 69) & 2021 Jurisdiction Rules',
      authority: 'Department of Consumer Affairs, Govt. of India',
      citation: 'Act No. 35 of 2019 & G.S.R. 912(E) (Dec 30, 2021): DCDRC up to ₹50 lakh',
      jurisdiction: 'India (Central Act & Rules)',
      sourceVersion: 'CPA-2019-Rules-2021',
      effectiveDate: '2021-12-30',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://consumeraffairs.nic.in/',
    },
    {
      id: 'ref-rbios-2021',
      title: 'Reserve Bank - Integrated Ombudsman Scheme, 2021 (RB-IOS)',
      authority: 'Reserve Bank of India',
      citation: 'Complaint to RBI Ombudsman (cms.rbi.org.in) after 30 days of unresolved bank/NBFC grievance',
      jurisdiction: 'India (Regulated Entities)',
      sourceVersion: 'RB-IOS-2021',
      effectiveDate: '2021-11-12',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://cms.rbi.org.in/',
    },
    {
      id: 'ref-ccpa-dark-patterns',
      title: 'CCPA Guidelines for Prevention and Regulation of Dark Patterns, 2023',
      authority: 'Central Consumer Protection Authority (CCPA)',
      citation: 'Basket sneaking, forced action, and drip pricing prohibited as unfair trade practices',
      jurisdiction: 'India',
      sourceVersion: 'CCPA-Dark-Patterns-2023',
      effectiveDate: '2023-11-30',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://consumerhelpline.gov.in/',
    },
  ],
  startStageId: 'room-1-split-forums',
  stages: {
    'room-1-split-forums': {
      id: 'room-1-split-forums',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 1: Splitting Retail Appliance vs. Bank Auto-Debit Forums',
      plainLanguageTitle: 'Door 1: Separate Offices for the AC and the Bank Debit',
      prompt:
        'There are two distinct failures: (A) a defective ₹42,000 AC + pre-ticked store warranty clause, and (B) a bank failing to halt an unauthorized e-mandate 35 days after written revocation. Which forum split is accurate?',
      plainLanguagePrompt:
        'There are two problems: the broken AC from the shop, and the bank taking ₹1,499 after cancellation. Which offices handle them?',
      recommendedClueIds: ['clue-invoice-darkpattern', 'clue-bank-mandate', 'clue-forum-matrix'],
      hints: [
        'RERA is strictly for real-estate builder/allottee disputes.',
        'The RBI Ombudsman handles regulated banks/NBFCs (after 30 days), while Consumer Commissions/NCH handle defective retail appliances.',
      ],
      plainLanguageHints: [
        'RERA is only for flats and property, not home ACs.',
        'Send the AC claim to Consumer Helpline/Commission and the 35-day bank debit to the RBI Ombudsman.',
      ],
      options: [
        {
          id: 'opt-split-dcdrc-rbi',
          label:
            'Route the defective AC & pre-ticked add-on claim to National Consumer Helpline (NCH) / Consumer Commission, AND escalate the 35-day unresolved e-mandate debit to the RBI Integrated Ombudsman (RB-IOS).',
          plainLanguageLabel:
            'Take the broken AC & hidden fee to Consumer Helpline/Commission, and take the 35-day bank debit to the RBI Ombudsman.',
          isOptimal: true,
          nextStageId: 'room-2-jurisdiction',
          citationIds: ['ref-cpa-2019', 'ref-rbios-2021'],
          explanation:
            'Correct forum split. Retail product defects & unfair clauses belong under CPA 2019, while a bank’s 30+ day failure to stop an e-mandate fits RB-IOS 2021.',
          plainLanguageExplanation:
            'Right choice. Each office handles the part it actually regulates.',
        },
        {
          id: 'opt-rera-appliance',
          label:
            'File both the AC warranty dispute and bank auto-debit before the State Real Estate Regulatory Authority (RERA) because the AC is mounted inside a home.',
          plainLanguageLabel:
            'Take both the AC and bank complaints to RERA (Real Estate Authority).',
          isOptimal: false,
          nextStageId: 'detour-rera-1a',
          citationIds: ['ref-cpa-2019'],
          explanation:
            'Wrong subject-matter authority. RERA governs registered real-estate projects and promoter-allottee obligations, not retail appliances or bank e-mandates.',
          plainLanguageExplanation:
            'Wrong office. RERA is only for home builders and property projects, not ACs or banks.',
        },
        {
          id: 'opt-rbi-for-ac-defect',
          label:
            'Ask the RBI Integrated Ombudsman to order the electronics store to replace the AC compressor.',
          plainLanguageLabel:
            'Ask the RBI Ombudsman to fix or replace the AC.',
          isOptimal: false,
          nextStageId: 'detour-rbi-scope-1b',
          citationIds: ['ref-rbios-2021', 'ref-cpa-2019'],
          explanation:
            'Scope mismatch. RB-IOS covers RBI-regulated financial entities (banks, NBFCs, payment participants), not retail electronics dealers.',
          plainLanguageExplanation:
            'Wrong office. The RBI Ombudsman only handles banks and finance companies, not AC shops.',
        },
      ],
    },
    'detour-rera-1a': {
      id: 'detour-rera-1a',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1A: RERA Covers Real Estate Only',
      plainLanguageTitle: 'Detour: RERA Cannot Hear Appliance Claims',
      prompt:
        'RERA declines jurisdiction over retail appliances and bank debits. Re-route the AC defect to Consumer Helpline/Commission and the 35-day bank debit to the RBI Ombudsman.',
      plainLanguagePrompt:
        'RERA turned the claim away. Split the complaints between Consumer Commission and RBI Ombudsman.',
      recommendedClueIds: ['clue-forum-matrix'],
      hints: ['Use Consumer Helpline/Commission for the AC and RBI Ombudsman for the bank debit.'],
      plainLanguageHints: ['Choose Consumer Helpline/Commission + RBI Ombudsman.'],
      options: [
        {
          id: 'opt-recover-split-1a',
          label: 'Route AC & dark-pattern claim to NCH/Consumer Commission and bank e-mandate to RB-IOS.',
          plainLanguageLabel: 'Send the AC issue to Consumer Commission and bank debit to RBI Ombudsman.',
          isOptimal: true,
          nextStageId: 'room-2-jurisdiction',
          citationIds: ['ref-cpa-2019', 'ref-rbios-2021'],
          explanation: 'Recovered. Both claims are now in the right forums.',
          plainLanguageExplanation: 'Good fix. Both problems are routed correctly.',
        },
      ],
    },
    'detour-rbi-scope-1b': {
      id: 'detour-rbi-scope-1b',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1B: RB-IOS Scope Boundary',
      plainLanguageTitle: 'Detour: RBI Ombudsman Covers Banks, Not AC Shops',
      prompt:
        'RB-IOS accepts only the bank/NBFC auto-debit grievance (since 30 days elapsed) and rejects the AC defect. Route the AC claim to NCH / Consumer Commission.',
      plainLanguagePrompt:
        'RBI Ombudsman will look at the bank debit, not the AC defect. Send the AC claim to Consumer Commission.',
      recommendedClueIds: ['clue-forum-matrix'],
      hints: ['Keep RB-IOS for the bank and use NCH/Consumer Commission for the AC.'],
      plainLanguageHints: ['Use Consumer Commission for the AC and RBI Ombudsman for the bank.'],
      options: [
        {
          id: 'opt-recover-split-1b',
          label: 'Keep the e-mandate at RB-IOS and file the AC defect under CPA 2019.',
          plainLanguageLabel: 'Keep the bank debit at RBI Ombudsman and send the AC claim to Consumer Commission.',
          isOptimal: true,
          nextStageId: 'room-2-jurisdiction',
          citationIds: ['ref-cpa-2019', 'ref-rbios-2021'],
          explanation: 'Recovered. Split jurisdiction is properly aligned.',
          plainLanguageExplanation: 'Good fix. Both complaints are now in the right places.',
        },
      ],
    },
    'room-2-jurisdiction': {
      id: 'room-2-jurisdiction',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 2: Pecuniary Tier & Store "HQ Only" Fine Print',
      plainLanguageTitle: 'Door 2: Which Consumer Commission Level & City?',
      prompt:
        'Consideration paid is ₹42,000 (+ ₹4,497 fees). The invoice says "Subject only to Seller HQ City 600 km away." Which Consumer Commission tier and location is legally right?',
      plainLanguagePrompt:
        'The AC cost ₹42,000 and the bill says "complaints only in our head-office city 600 km away". Which Consumer Court level and city can Raghavendra use?',
      recommendedClueIds: ['clue-invoice-darkpattern', 'clue-forum-matrix'],
      hints: [
        'Under the 2021 Jurisdiction Rules, DCDRC covers consideration paid up to ₹50 lakh (NCDRC requires > ₹2 crore).',
        'Section 34(2)(d) of CPA 2019 lets a consumer file where the complainant resides or works for gain.',
      ],
      plainLanguageHints: [
        '₹42,000 is well under ₹50 lakh, so it goes to the District Consumer Commission.',
        'By law, a consumer can file in the district where they live—fine print cannot force a 600 km trip.',
      ],
      options: [
        {
          id: 'opt-dcdrc-home-district',
          label:
            'File in the District Consumer Disputes Redressal Commission (DCDRC — covers up to ₹50 lakh) in Karmapur where Raghavendra resides, per CPA 2019 Sec. 34(2)(d).',
          plainLanguageLabel:
            'File at the local District Consumer Commission where Raghavendra lives (for claims up to ₹50 lakh).',
          isOptimal: true,
          nextStageId: 'room-3-dark-pattern',
          citationIds: ['ref-cpa-2019'],
          explanation:
            'Exact pecuniary & territorial rule. Consideration paid (₹42,000) falls within DCDRC’s ₹50 lakh ceiling, and Sec. 34(2)(d) protects the consumer’s right to file at their place of residence.',
          plainLanguageExplanation:
            'Right choice. Claims up to ₹50 lakh belong in the District Consumer Commission near where the buyer lives.',
        },
        {
          id: 'opt-ncdrc-direct',
          label:
            'File directly before the National Consumer Commission (NCDRC) in New Delhi for faster disposal.',
          plainLanguageLabel:
            'File straight at the National Consumer Commission in New Delhi.',
          isOptimal: false,
          nextStageId: 'detour-ncdrc-2a',
          citationIds: ['ref-cpa-2019'],
          explanation:
            'Pecuniary error. NCDRC original jurisdiction applies only when consideration paid exceeds ₹2 crore.',
          plainLanguageExplanation:
            'Wrong level. The National Commission only hears original claims above ₹2 crore.',
        },
        {
          id: 'opt-hq-600km',
          label:
            'Travel 600 km to the seller’s HQ city because invoice fine print overrides Consumer Protection Act jurisdiction.',
          plainLanguageLabel:
            'Travel 600 km because the small print on the bill says so.',
          isOptimal: false,
          nextStageId: 'detour-hq-clause-2b',
          citationIds: ['ref-cpa-2019'],
          explanation:
            'Jurisdiction myth. One-sided fine print cannot take away the statutory right under Sec. 34(2)(d) to file where the complainant resides.',
          plainLanguageExplanation:
            'Wrong assumption. Small print on a shop bill cannot take away your right to file in your home district.',
        },
      ],
    },
    'detour-ncdrc-2a': {
      id: 'detour-ncdrc-2a',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2A: Pecuniary Jurisdiction Threshold',
      plainLanguageTitle: 'Detour: ₹42,000 Belongs in the District Commission',
      prompt:
        'NCDRC rejects original claims below ₹2 crore. Route the ₹42,000 claim to the local District Consumer Commission (DCDRC).',
      plainLanguagePrompt:
        'The National Commission does not take ₹42,000 cases. File in the local District Consumer Commission.',
      recommendedClueIds: ['clue-forum-matrix'],
      hints: ['Choose DCDRC (up to ₹50 lakh) in the complainant’s district under Sec. 34(2)(d).'],
      plainLanguageHints: ['Choose the local District Consumer Commission.'],
      options: [
        {
          id: 'opt-recover-dcdrc-2a',
          label: 'File in Karmapur DCDRC under the ₹50 lakh threshold and Sec. 34(2)(d).',
          plainLanguageLabel: 'File in the local District Consumer Commission.',
          isOptimal: true,
          nextStageId: 'room-3-dark-pattern',
          citationIds: ['ref-cpa-2019'],
          explanation: 'Recovered. Pecuniary and territorial jurisdiction are valid.',
          plainLanguageExplanation: 'Good fix. Now the claim is at the right court level.',
        },
      ],
    },
    'detour-hq-clause-2b': {
      id: 'detour-hq-clause-2b',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2B: Section 34(2)(d) Overrides Fine-Print Ouster',
      plainLanguageTitle: 'Detour: You Can File Where You Live',
      prompt:
        'Under CPA 2019 Sec. 34(2)(d), the consumer can file where they reside or work for gain. Select local DCDRC filing.',
      plainLanguagePrompt:
        'The law lets you file in your own district. Switch to the local District Consumer Commission.',
      recommendedClueIds: ['clue-invoice-darkpattern'],
      hints: ['Choose Karmapur DCDRC under Sec. 34(2)(d).'],
      plainLanguageHints: ['Choose the local District Consumer Commission.'],
      options: [
        {
          id: 'opt-recover-dcdrc-2b',
          label: 'Invoke Sec. 34(2)(d) and file in the consumer’s home-district DCDRC.',
          plainLanguageLabel: 'File in the local District Consumer Commission where he lives.',
          isOptimal: true,
          nextStageId: 'room-3-dark-pattern',
          citationIds: ['ref-cpa-2019'],
          explanation: 'Recovered. Home-district consumer access preserved.',
          plainLanguageExplanation: 'Good fix. No 600 km trip is needed.',
        },
      ],
    },
    'room-3-dark-pattern': {
      id: 'room-3-dark-pattern',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 3: Pre-Ticked Add-Ons & Limitation Window',
      plainLanguageTitle: 'Door 3: Challenging the Pre-Ticked Fee & Filing Deadline',
      prompt:
        'The seller argues the pre-ticked ₹1,499/month box counts as "informed consent". Which consumer-law doctrine defeats this defense, and within what filing period under Sec. 69?',
      plainLanguagePrompt:
        'The shop claims the pre-ticked extra box means Raghavendra agreed to it. Which rule counters this, and how long is the filing time limit?',
      recommendedClueIds: ['clue-invoice-darkpattern'],
      hints: [
        'Private stores are NOT public authorities under RTI.',
        'Check CCPA Dark Patterns Guidelines (2023) on basket sneaking + CPA 2019 Sec. 2(46)/(47) & Sec. 69 (2 years).',
      ],
      plainLanguageHints: [
        'RTI does not apply to private shops.',
        'Pre-ticked add-on fees are banned "basket sneaking" dark patterns; consumer complaints have a 2-year limit.',
      ],
      options: [
        {
          id: 'opt-ccpa-unfair-2yr',
          label:
            'Challenge the pre-ticked add-on as "basket sneaking" / Unfair Trade Practice under CPA 2019 Sec. 2(47) & CCPA Dark Patterns Guidelines 2023 (and Unfair Contract Sec. 2(46)), filing within the 2-year Sec. 69 window.',
          plainLanguageLabel:
            'Challenge the pre-ticked fee as an unfair "basket sneaking" dark pattern within the 2-year consumer complaint deadline.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-cpa-2019', 'ref-ccpa-dark-patterns'],
          explanation:
            'Precise consumer-protection citation. Basket sneaking violates CCPA Dark Patterns Guidelines 2023 and Sec. 2(47), and Sec. 69 sets a 2-year limitation from cause of action.',
          plainLanguageExplanation:
            'Right choice. Pre-ticked add-ons are banned dark patterns, and you have 2 years to file.',
        },
        {
          id: 'opt-rti-private-store',
          label:
            'Serve an RTI Act Section 6 application on the private electronics shop demanding its internal profit margins.',
          plainLanguageLabel:
            'Send an RTI request to the private electronics shop.',
          isOptimal: false,
          nextStageId: 'detour-rti-private-3a',
          citationIds: ['ref-cpa-2019'],
          explanation:
            'Scope error. Private retail shops are generally not "public authorities" under RTI Act Sec. 2(h). Use CPA 2019 & CCPA remedies.',
          plainLanguageExplanation:
            'Wrong law. RTI applies to government offices, not private shops.',
        },
      ],
    },
    'detour-rti-private-3a': {
      id: 'detour-rti-private-3a',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 3A: RTI Does Not Apply to Private Shops',
      plainLanguageTitle: 'Detour: Use Consumer Law for Private Shops, Not RTI',
      prompt:
        'A private electronics store is not a public authority under RTI. Use CPA 2019 Unfair Trade Practice & CCPA Dark Patterns rules within the 2-year window.',
      plainLanguagePrompt:
        'RTI cannot be sent to a private shop. Use the dark-pattern & unfair trade practice rule instead.',
      recommendedClueIds: ['clue-invoice-darkpattern'],
      hints: ['Cite CPA 2019 Sec. 2(47) & CCPA Dark Patterns Guidelines 2023 within 2 years.'],
      plainLanguageHints: ['Challenge the pre-ticked box as a dark pattern within 2 years.'],
      options: [
        {
          id: 'opt-recover-darkpattern-3a',
          label: 'Cite CPA 2019 Sec. 2(47) & CCPA Dark Patterns Guidelines 2023 within the 2-year Sec. 69 period.',
          plainLanguageLabel: 'Challenge the pre-ticked fee as an unfair dark pattern within 2 years.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-cpa-2019', 'ref-ccpa-dark-patterns'],
          explanation: 'Recovered. Statutory doctrine and limitation period aligned.',
          plainLanguageExplanation: 'Good fix. Now move to the final safety check.',
        },
      ],
    },
    'room-4-final-lock': {
      id: 'room-4-final-lock',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 4: Safe Filing & Anti-Scam Check',
      plainLanguageTitle: 'Door 4: Using Official Portals Safely',
      prompt:
        'While preparing the complaint, a caller claiming to be from "Express Refund Desk" sends a link asking for Raghavendra’s card CVV and an OTP to reverse the ₹1,499 debits. What unlocks the exit?',
      plainLanguagePrompt:
        'Someone calls offering a fast refund if Raghavendra shares his card CVV and OTP on a link. What should he do?',
      recommendedClueIds: ['clue-bank-mandate'],
      hints: [
        'Official Consumer Commissions and the RBI Ombudsman never require OTPs, CVVs, or screen-sharing apps to process a refund.',
      ],
      plainLanguageHints: [
        'Never share OTPs or CVV numbers for a refund—use only official .gov.in / .rbi.org.in portals.',
      ],
      options: [
        {
          id: 'opt-official-portals-no-otp',
          label:
            'Reject the caller, never share OTP/CVV/credentials, and file only through official verified portals (e-Jagriti / consumerhelpline.gov.in and cms.rbi.org.in) with invoice and cancellation-email evidence.',
          plainLanguageLabel:
            'Refuse to share OTPs or CVV, and file only on official government and RBI portals.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-cpa-2019', 'ref-rbios-2021'],
          explanation:
            'Escaped! You protected financial credentials, split DCDRC vs. RB-IOS accurately, used Sec. 34(2)(d), and countered basket-sneaking dark patterns.',
          plainLanguageExplanation:
            'You escaped! You avoided a refund scam and routed both complaints to the right offices.',
        },
        {
          id: 'opt-enter-otp-refund',
          label:
            'Enter the card CVV and OTP on the caller’s link to speed up the refund.',
          plainLanguageLabel:
            'Share the card CVV and OTP to get a quick refund.',
          isOptimal: false,
          nextStageId: 'detour-otp-scam-4a',
          citationIds: ['ref-rbios-2021'],
          explanation:
            'Security breach! Legitimate grievance portals and ombudsmen never ask for OTPs, PINs, CVVs, or remote-access apps.',
          plainLanguageExplanation:
            'Danger! Real consumer and RBI portals never ask for your OTP or CVV.',
        },
      ],
    },
    'detour-otp-scam-4a': {
      id: 'detour-otp-scam-4a',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 4A: Refund-OTP Phishing Trap',
      plainLanguageTitle: 'Detour: Never Share OTPs or CVV for a Refund',
      prompt:
        'Sharing an OTP authorizes an outgoing debit, never an incoming refund. Decline the link and use official government/RBI portals only.',
      plainLanguagePrompt:
        'OTPs only send money out, never in. Reject the link and use official portals.',
      recommendedClueIds: [],
      hints: ['Reject OTP requests and use official e-Jagriti / cms.rbi.org.in portals.'],
      plainLanguageHints: ['Never share OTPs; pick the official portals option.'],
      options: [
        {
          id: 'opt-recover-safe-4a',
          label: 'Block the scam link and file via official e-Jagriti / NCH and cms.rbi.org.in portals.',
          plainLanguageLabel: 'Reject the scam link and use official government and RBI portals.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-cpa-2019', 'ref-rbios-2021'],
          explanation: 'Safe and verified! Room unlocked.',
          plainLanguageExplanation: 'Good fix! Room complete.',
        },
      ],
    },
    'victory-escaped': {
      id: 'victory-escaped',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'terminal',
      title: 'Escaped: Consumer & Banking Remedies Separated',
      plainLanguageTitle: 'Room Complete: Consumer & Bank Paths Clear',
      prompt:
        'You escaped The Hidden Clause by separating retail CPA 2019 (DCDRC up to ₹50 lakh, Sec. 34(2)(d) residence filing, CCPA dark-pattern rules) from bank e-mandate escalation (RB-IOS 2021 after 30 days) and blocking an OTP refund scam.',
      plainLanguagePrompt:
        'You finished all 4 doors! You sorted the shop claim from the bank debit, kept it in the home district, and blocked an OTP scam.',
      recommendedClueIds: [],
      hints: [],
      plainLanguageHints: [],
      options: [],
    },
  },
};
