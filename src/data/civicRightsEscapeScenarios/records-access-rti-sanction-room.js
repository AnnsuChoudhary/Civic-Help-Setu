export const recordsAccessRtiSanctionRoom = {
  id: 'records-access-rti-sanction-room',
  slug: 'records-access-rti-sanction',
  issue: 3568,
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  status: 'active',
  domain: 'records_access',
  domainLabel: 'Records Access',
  plainLanguageDomainLabel: 'Getting Public Records',
  level: 'level3',
  difficultyLabel: 'Level 3 · High Difficulty',
  estimatedMinutes: 15,
  title: 'The Sealed Archive: Municipal Road Sanction & Measurement Book Dispute',
  plainLanguageTitle: 'Getting Public Road Work Records (RTI)',
  subtitle:
    'Navigate RTI Act Sections 4, 6, 8(1)(j), 10 (Severability), 18 vs. 19(1)/19(3), and third-party representation rules without falling for oral refusals.',
  plainLanguageSubtitle:
    'Practice using Right to Information (RTI) rules to get public road repair files while keeping workers’ personal bank details private.',
  summary:
    'Fictional resident Arjun Mehta (Case #SYN-RA-209, Saraswati Puram Municipal Council) inspects a newly laid lane that broke apart within 3 weeks. A clerk orally rejects his records request citing "third-party privacy" and tells him to go straight to the State Information Commission. Escape by picking the exact RTI remedies.',
  plainLanguageSummary:
    'In this fictional story, a new neighbourhood road broke in 3 weeks and an office clerk refused to share the contract files. Learn the exact RTI steps to get the public records.',
  fictionalProfile: {
    caseCode: 'SYN-RA-209',
    residentName: 'Arjun Mehta (Fictional Character)',
    locality: 'Ward 6, Saraswati Puram Municipal Council (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all names, municipal wards, file numbers, and slips are 100% invented.',
  },
  jurisdiction: 'India (Right to Information Act, 2005 — Central Act No. 22 of 2005; state RTI fee rules vary)',
  sourceVersion: 'RTI-Act-2005 / v2026.12',
  effectiveDate: '2005-10-12',
  fictionalNotice:
    'Practice only — 100% fictional scenario. Never enter real identity numbers, credentials, or sensitive documents.',
  educationalDisclaimer:
    'Educational practice simulation only. Game scores and paths are never a legal determination, eligibility decision, or official risk assessment.',
  clues: [
    {
      id: 'clue-oral-rejection',
      title: 'Unsigned Counter Slip (Fictional)',
      plainLanguageTitle: 'Unsigned Refusal Note',
      tag: 'Primary Artifact',
      summary:
        'Clerk wrote by hand: "Whole file exempt under Sec. 8(1)(j) because worker bank accounts are attached. Go to SIC." No PIO name, diary number, or Sec. 7(8) appeal particulars were given.',
      plainLanguageSummary:
        'A clerk wrote "refused for privacy" on a slip without a signature, diary number, or appeal instructions.',
      redFlag:
        'Oral/unsigned refusals do not satisfy RTI Act Sec. 7(1) & Sec. 7(8), and skipping First Appeal breaks Sec. 19(3).',
    },
    {
      id: 'clue-rti-severability',
      title: 'Rule Pointer: Section 10(1) Severability',
      plainLanguageTitle: 'Rule: Black Out Private Info, Share Public Parts',
      tag: 'Verified Statute',
      summary:
        'RTI Act Section 10(1) states that if part of a record contains exempt personal data (e.g., worker Aadhaar/bank accounts under Sec. 8(1)(j)), the PIO must sever/redact the exempt part and disclose the remaining public-expenditure record.',
      plainLanguageSummary:
        'If a file mixes private bank numbers with public road bills, the officer must hide the private numbers and give you the public bills.',
      redFlag: null,
    },
    {
      id: 'clue-sec18-vs-sec19',
      title: 'High-Difficulty Rule: Section 18 Complaint vs. Section 19 Appeal',
      plainLanguageTitle: 'Rule: Complaint (Penalty) vs. Appeal (Getting Files)',
      tag: 'Supreme Court Distinction',
      summary:
        'Under Sec. 19(1) -> Sec. 19(3), appellate authorities can direct disclosure of requested records. Under Sec. 18 (per CIC v. State of Manipur, 2011), the Information Commission can inquire/impose penalties for obstruction, not substitute for Sec. 19 disclosure appeals.',
      plainLanguageSummary:
        'To actually receive copies of the files, you must file a Section 19 appeal—not just a Section 18 penalty complaint.',
      redFlag: null,
    },
  ],
  references: [
    {
      id: 'ref-rti-2005',
      title: 'Right to Information Act, 2005 (Sections 2(f), 4, 6, 7, 8(1)(j), 10, 11, 18 & 19)',
      authority: 'Department of Personnel and Training (DoPT), Govt. of India',
      citation: 'Central Act No. 22 of 2005 — RTI filing, severability, and two-tier appeals',
      jurisdiction: 'India (Central Act; state RTI fee/appeal rules apply by jurisdiction)',
      sourceVersion: 'RTI-Act-2005',
      effectiveDate: '2005-10-12',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://rtionline.gov.in/',
    },
    {
      id: 'ref-cic-manipur-2011',
      title: 'Chief Information Commissioner & Anr. v. State of Manipur (Sec. 18 vs. Sec. 19)',
      authority: 'Supreme Court of India (Civil Appeal Nos. 10787–10788 of 2011)',
      citation: 'Distinction between Sec. 18 inquiry/penalty jurisdiction and Sec. 19 appellate disclosure orders',
      jurisdiction: 'India',
      sourceVersion: '2011-12-12-SC',
      effectiveDate: '2011-12-12',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://cic.gov.in/',
    },
  ],
  startStageId: 'room-1-rti-filing',
  stages: {
    'room-1-rti-filing': {
      id: 'room-1-rti-filing',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 1: Defeating an Oral Counter Refusal',
      plainLanguageTitle: 'Door 1: How to File When Turned Away Orally',
      prompt:
        'The clerk orally refuses Arjun’s plain inquiry and tells him to approach the State Information Commission directly. What is the legally valid starting step under the RTI Act?',
      plainLanguagePrompt:
        'A clerk turns Arjun away without a receipt and tells him to go straight to the State Commission. What is the right first step?',
      recommendedClueIds: ['clue-oral-rejection'],
      hints: [
        'Information Commissions hear Second Appeals AFTER the PIO and First Appellate Authority.',
        'RTI Sec. 2(f) requires requesting specific existing records (work order, MB abstract, lab test report), not open-ended "why" accusations.',
      ],
      plainLanguageHints: [
        'Do not jump straight to the State Commission.',
        'Send a written Section 6(1) RTI request to the Public Information Officer (PIO) asking for named records.',
      ],
      options: [
        {
          id: 'opt-pio-sec6-records',
          label:
            'Submit a dated written Section 6(1) RTI application to the Municipal Council’s Public Information Officer (PIO) specifying exact records (work order, Measurement Book abstract, quality test report) with prescribed fee/exemption proof.',
          plainLanguageLabel:
            'Send a written Section 6(1) RTI request to the Public Information Officer (PIO) naming the exact documents needed.',
          isOptimal: true,
          nextStageId: 'room-2-severability',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Correct starting step. Filing under Sec. 6(1) with the PIO triggers the statutory 30-day clock under Sec. 7(1) and defines existing records under Sec. 2(f).',
          plainLanguageExplanation:
            'Right choice. Sending a written request to the PIO starts the 30-day legal clock.',
        },
        {
          id: 'opt-direct-sic-skip',
          label:
            'Bypass the PIO and file a Second Appeal directly at the State Information Commission on Day 1.',
          plainLanguageLabel:
            'Skip the local office and appeal directly to the State Information Commission.',
          isOptimal: false,
          nextStageId: 'detour-skip-pio-1a',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Premature escalation. Under Sec. 19(3), a Second Appeal lies only after a PIO decision (or 30-day deemed refusal) and a First Appeal under Sec. 19(1).',
          plainLanguageExplanation:
            'Too early. You must go through the PIO and First Appellate Authority before reaching the State Commission.',
        },
        {
          id: 'opt-ask-why-opinions',
          label:
            'File an RTI asking "Why did the engineer take a bribe and why is he incompetent?" without naming any record.',
          plainLanguageLabel:
            'Ask "Why did the engineer cheat?" instead of asking for documents.',
          isOptimal: false,
          nextStageId: 'detour-opinion-1b',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Framing trap. RTI Sec. 2(f) covers material/records held in existing form, not interrogatory "why" questions or hypothetical explanations.',
          plainLanguageExplanation:
            'Wrong question style. RTI gets existing files like contracts and lab reports, not "why" opinions.',
        },
      ],
    },
    'detour-skip-pio-1a': {
      id: 'detour-skip-pio-1a',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1A: Returned for Skipping PIO & First Appeal',
      plainLanguageTitle: 'Detour: Must Start with the PIO',
      prompt:
        'The State Information Commission registry returns the filing as premature because no Sec. 6(1) application or Sec. 19(1) First Appeal exists on record. Submit a proper Sec. 6(1) request to the PIO.',
      plainLanguagePrompt:
        'The State Commission sent the papers back because no local RTI was filed first. File with the PIO now.',
      recommendedClueIds: ['clue-oral-rejection'],
      hints: ['Submit a written Section 6(1) request naming exact road-work records to the PIO.'],
      plainLanguageHints: ['Pick the written Section 6(1) request to the PIO.'],
      options: [
        {
          id: 'opt-recover-pio-1a',
          label: 'File a written Sec. 6(1) request to the Municipal PIO naming the work order and MB abstract.',
          plainLanguageLabel: 'Send a written Section 6(1) request to the PIO for the work order and test report.',
          isOptimal: true,
          nextStageId: 'room-2-severability',
          citationIds: ['ref-rti-2005'],
          explanation: 'Recovered. The 30-day statutory timeline is now active.',
          plainLanguageExplanation: 'Good fix. Your RTI request is now properly filed.',
        },
      ],
    },
    'detour-opinion-1b': {
      id: 'detour-opinion-1b',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1B: Refusal for Interrogatory Questions vs. Records',
      plainLanguageTitle: 'Detour: Ask for Existing Files, Not "Why" Opinions',
      prompt:
        'The PIO replies that asking "why" without citing documents falls outside "information" in Sec. 2(f). Reframe the application around concrete public works records.',
      plainLanguagePrompt:
        'The office refused because you asked "why" instead of asking for files. Ask for the actual road documents.',
      recommendedClueIds: ['clue-oral-rejection'],
      hints: ['Request work order, Measurement Book abstract, and lab test certificates under Sec. 6(1).'],
      plainLanguageHints: ['Ask for the work order, measurement book summary, and quality test reports.'],
      options: [
        {
          id: 'opt-recover-pio-1b',
          label: 'Reframe under Sec. 2(f) & 6(1) requesting work order, MB abstract, and quality test certificates.',
          plainLanguageLabel: 'Ask for the work order, measurement summary, and quality test reports.',
          isOptimal: true,
          nextStageId: 'room-2-severability',
          citationIds: ['ref-rti-2005'],
          explanation: 'Recovered. Specific records cannot be dismissed as hypothetical queries.',
          plainLanguageExplanation: 'Good fix. Naming exact files keeps the RTI valid.',
        },
      ],
    },
    'room-2-severability': {
      id: 'room-2-severability',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 2: Blanket Privacy Refusal & Severability',
      plainLanguageTitle: 'Door 2: When Private Details Are Mixed Into a Public File',
      prompt:
        'On Day 25, the PIO refuses the ENTIRE road-work file under Section 8(1)(j) because one annexure lists labourers’ personal bank account numbers, and claims the contractor has an automatic Section 11 veto. How do you defeat this blanket denial?',
      plainLanguagePrompt:
        'The PIO blocks the whole road file because one page has workers’ bank numbers, and says the contractor vetoed it. Which rule unlocks the public file?',
      recommendedClueIds: ['clue-rti-severability'],
      hints: [
        'Section 11 only allows a third party to submit objections—it is NOT an automatic veto.',
        'Section 10(1) requires redacting personal bank details while releasing the public work order, MB abstract, and quality reports.',
      ],
      plainLanguageHints: [
        'A contractor does not get an automatic veto.',
        'Use Section 10(1) to hide private bank numbers and release the public road details.',
      ],
      options: [
        {
          id: 'opt-sec10-severability',
          label:
            'Invoke Section 10(1) Severability to redact personal worker bank/ID details while releasing the public work order, BOQ rates, MB abstract, and quality reports (noting Sec. 11 gives representation rights, not a veto).',
          plainLanguageLabel:
            'Use Section 10(1) to black out workers’ personal bank numbers and release the public road contract and test reports.',
          isOptimal: true,
          nextStageId: 'room-3-remedy-hierarchy',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Sharp statutory analysis. Sec. 10(1) prevents using an exempt annexure as an excuse to hide an entire public-expenditure file, and Sec. 11 does not confer an absolute contractor veto.',
          plainLanguageExplanation:
            'Right choice. Hiding private bank details lets the public road contract and test results be shared safely.',
        },
        {
          id: 'opt-demand-worker-bank',
          label:
            'Insist on receiving unredacted personal bank account numbers and Aadhaar numbers of every labourer.',
          plainLanguageLabel:
            'Demand the unredacted personal bank account and Aadhaar numbers of the workers.',
          isOptimal: false,
          nextStageId: 'detour-personal-pii-2a',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Privacy overreach. Personal bank/identity numbers of third-party individuals are protected under Sec. 8(1)(j) unless overriding public interest is proved; demanding them weakens your claim to the public works data.',
          plainLanguageExplanation:
            'Not right. Workers’ private bank and ID numbers should stay hidden; ask only for the public road spending records.',
        },
        {
          id: 'opt-accept-sec11-veto',
          label:
            'Accept that if a private contractor objects under Section 11, the PIO is legally barred from disclosing any public contract details.',
          plainLanguageLabel:
            'Give up because the contractor objected under Section 11.',
          isOptimal: false,
          nextStageId: 'detour-sec11-veto-2b',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Misread statute. Section 11 only requires notice and considering third-party submissions; the PIO must still weigh public interest and apply Sec. 10 severability.',
          plainLanguageExplanation:
            'Wrong reading. A contractor’s objection does not automatically stop public road records from being shared.',
        },
      ],
    },
    'detour-personal-pii-2a': {
      id: 'detour-personal-pii-2a',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2A: Narrow Request via Section 10 Severability',
      plainLanguageTitle: 'Detour: Protect Personal Data, Ask for Public Records',
      prompt:
        'Under Sec. 8(1)(j) and data-minimization principles, personal bank/Aadhaar numbers remain redacted. Narrow the demand using Sec. 10(1) severability to unlock the road quality & measurement records.',
      plainLanguagePrompt:
        'Keep workers’ private numbers redacted and ask only for the road work and quality records.',
      recommendedClueIds: ['clue-rti-severability'],
      hints: ['Choose Section 10(1) Severability.'],
      plainLanguageHints: ['Use Section 10(1) to black out private numbers and get the public records.'],
      options: [
        {
          id: 'opt-recover-sec10-2a',
          label: 'Confirm Sec. 10(1) redaction of personal bank/ID numbers and request only the public contract & MB records.',
          plainLanguageLabel: 'Ask for the public road contract and test reports with private numbers blacked out.',
          isOptimal: true,
          nextStageId: 'room-3-remedy-hierarchy',
          citationIds: ['ref-rti-2005'],
          explanation: 'Recovered. Severability unlocks the public records cleanly.',
          plainLanguageExplanation: 'Good fix. Now your request targets only public records.',
        },
      ],
    },
    'detour-sec11-veto-2b': {
      id: 'detour-sec11-veto-2b',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2B: Section 11 Is Not an Absolute Veto',
      plainLanguageTitle: 'Detour: Contractor Objections Are Not a Veto',
      prompt:
        'Giving up lets the blanket denial stand. Challenge the overbroad withholding using Section 10(1) severability and public-expenditure transparency.',
      plainLanguagePrompt:
        'Do not give up—challenge the refusal using Section 10(1) severability.',
      recommendedClueIds: ['clue-rti-severability'],
      hints: ['Invoke Section 10(1) Severability.'],
      plainLanguageHints: ['Use Section 10(1) to separate public records from private details.'],
      options: [
        {
          id: 'opt-recover-sec10-2b',
          label: 'Reassert Section 10(1) severability over the blanket Sec. 8(1)(j)/Sec. 11 refusal.',
          plainLanguageLabel: 'Challenge the full refusal using Section 10(1) severability.',
          isOptimal: true,
          nextStageId: 'room-3-remedy-hierarchy',
          citationIds: ['ref-rti-2005'],
          explanation: 'Recovered. Public expenditure records remain challengeable.',
          plainLanguageExplanation: 'Good fix. Now you can move to the appeal step.',
        },
      ],
    },
    'room-3-remedy-hierarchy': {
      id: 'room-3-remedy-hierarchy',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 3: Section 19 First Appeal vs. Section 18 Complaint',
      plainLanguageTitle: 'Door 3: Choosing the Appeal That Actually Releases Files',
      prompt:
        'The PIO maintains the blanket refusal without reasoned Section 10 analysis. Arjun wants a binding order directing release of the severed Measurement Book and test report. Which RTI remedy directly empowers disclosure?',
      plainLanguagePrompt:
        'The PIO still refuses the files. Which RTI path can actually order the office to hand over the documents?',
      recommendedClueIds: ['clue-sec18-vs-sec19'],
      hints: [
        'Check the Supreme Court distinction between Section 18 (inquiry/penalty) and Section 19 (appellate disclosure).',
        'A First Appeal goes to the First Appellate Authority (FAA) under Section 19(1) within 30 days.',
      ],
      plainLanguageHints: [
        'Section 18 is for punishing an officer, not ordering document release.',
        'File a Section 19(1) First Appeal within 30 days.',
      ],
      options: [
        {
          id: 'opt-sec19-first-appeal',
          label:
            'File a Section 19(1) First Appeal before the designated First Appellate Authority (FAA) within 30 days, seeking a reasoned disclosure order under Sec. 10(1) (preserving Sec. 19(3) Second Appeal rights).',
          plainLanguageLabel:
            'File a Section 19(1) First Appeal within 30 days asking the senior appeal officer to order release of the files.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-rti-2005', 'ref-cic-manipur-2011'],
          explanation:
            'Exact appellate remedy. Sec. 19(1) -> Sec. 19(3) is the statutory route for obtaining disclosure orders, whereas Sec. 18 is an inquiry/penalty power.',
          plainLanguageExplanation:
            'Right choice. A Section 19(1) First Appeal is the proper way to get an order releasing the documents.',
        },
        {
          id: 'opt-sec18-only',
          label:
            'Skip the First Appellate Authority and file ONLY a Section 18 Complaint with the SIC expecting the Commission to directly order document release.',
          plainLanguageLabel:
            'Skip the First Appeal and file only a Section 18 penalty complaint.',
          isOptimal: false,
          nextStageId: 'detour-sec18-manipur-3a',
          citationIds: ['ref-cic-manipur-2011', 'ref-rti-2005'],
          explanation:
            'High-difficulty trap! In CIC v. State of Manipur (2011), the Supreme Court held that Sec. 18 empowers inquiry/penalty into administrative refusal, while Sec. 19 is the appellate route to direct access to information.',
          plainLanguageExplanation:
            'Trap avoided by learning! A Section 18 complaint only looks into officer penalties—you need a Section 19 appeal to get the documents.',
        },
      ],
    },
    'detour-sec18-manipur-3a': {
      id: 'detour-sec18-manipur-3a',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 3A: CIC v. State of Manipur Distinction',
      plainLanguageTitle: 'Detour: Section 18 Cannot Replace Section 19 Appeal',
      prompt:
        'A pure Section 18 complaint risks dismissal of your disclosure prayer without exhausting Section 19(1) & 19(3). File the Section 19(1) First Appeal within 30 days.',
      plainLanguagePrompt:
        'Switch to a Section 19(1) First Appeal so the appeal officer can order the files released.',
      recommendedClueIds: ['clue-sec18-vs-sec19'],
      hints: ['Pick the Section 19(1) First Appeal before the FAA.'],
      plainLanguageHints: ['Choose the Section 19(1) First Appeal.'],
      options: [
        {
          id: 'opt-recover-sec19-3a',
          label: 'File the Section 19(1) First Appeal with the FAA within 30 days.',
          plainLanguageLabel: 'File the Section 19(1) First Appeal within 30 days.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-rti-2005', 'ref-cic-manipur-2011'],
          explanation: 'Recovered cleanly. Disclosure appeal route preserved.',
          plainLanguageExplanation: 'Good fix. Now your appeal can actually unlock the documents.',
        },
      ],
    },
    'room-4-final-lock': {
      id: 'room-4-final-lock',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 4: Proactive Disclosure & Second Appeal Window',
      plainLanguageTitle: 'Door 4: Long-Term Public Disclosure & Appeal Deadline',
      prompt:
        'To lock in systemic transparency and preserve escalation if the FAA misses its deadline, which closing action completes the archive escape?',
      plainLanguagePrompt:
        'Pick the final step that keeps your Second Appeal right safe and pushes for public posting of road contracts.',
      recommendedClueIds: ['clue-rti-severability', 'clue-sec18-vs-sec19'],
      hints: [
        'Section 4(1)(b) promotes proactive disclosure of public works; Section 19(3) allows a Second Appeal within 90 days of FAA order/expiry.',
      ],
      plainLanguageHints: [
        'Use Section 4(1)(b) for public posting and keep the 90-day Section 19(3) deadline in mind.',
      ],
      options: [
        {
          id: 'opt-sec4-sec19-3-lock',
          label:
            'Cite Section 4(1)(b) proactive disclosure for municipal works contracts and track the 90-day window for a Section 19(3) Second Appeal if the FAA fails to decide.',
          plainLanguageLabel:
            'Ask for public posting under Section 4(1)(b) and track the 90-day deadline for a Second Appeal.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Escaped! You mastered the full RTI lifecycle: Sec. 6(1) -> Sec. 10(1) severability -> Sec. 19(1) FAA -> Sec. 19(3) SIC & Sec. 4 proactive disclosure.',
          plainLanguageExplanation:
            'You escaped! You learned the full RTI steps from PIO request to severability and appeals.',
        },
        {
          id: 'opt-ignore-90day-window',
          label:
            'Wait 12 months without tracking any timeline, assuming RTI appeals have zero statutory limitation.',
          plainLanguageLabel:
            'Wait 12 months without checking any deadline because RTI has no time limits.',
          isOptimal: false,
          nextStageId: 'detour-timeline-4a',
          citationIds: ['ref-rti-2005'],
          explanation:
            'Timeline error. Section 19(1) prescribes 30 days and Section 19(3) prescribes 90 days (late admission requires proving sufficient cause).',
          plainLanguageExplanation:
            'Wrong timing. RTI appeals have 30-day and 90-day deadlines.',
        },
      ],
    },
    'detour-timeline-4a': {
      id: 'detour-timeline-4a',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 4A: Statutory Appeal Deadlines',
      plainLanguageTitle: 'Detour: Watch the 30-Day and 90-Day Deadlines',
      prompt:
        'Missing the 90-day Sec. 19(3) window forces you to seek delay condonation. Switch to tracking the 90-day Second Appeal window and Sec. 4 proactive disclosure.',
      plainLanguagePrompt:
        'Track the 90-day deadline and ask for Section 4 public posting to finish.',
      recommendedClueIds: [],
      hints: ['Track the 90-day Sec. 19(3) window and cite Sec. 4(1)(b).'],
      plainLanguageHints: ['Pick the option tracking the 90-day deadline and Section 4(1)(b).'],
      options: [
        {
          id: 'opt-recover-timeline-4a',
          label: 'Track the 90-day Sec. 19(3) window and cite Sec. 4(1)(b) proactive disclosure.',
          plainLanguageLabel: 'Track the 90-day deadline and ask for Section 4(1)(b) public posting.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-rti-2005'],
          explanation: 'Timelines preserved. Room unlocked.',
          plainLanguageExplanation: 'Good fix! Room complete.',
        },
      ],
    },
    'victory-escaped': {
      id: 'victory-escaped',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'terminal',
      title: 'Escaped: Records Access & Appellate Path Mastered',
      plainLanguageTitle: 'Room Complete: RTI Records Path Mastered',
      prompt:
        'You escaped The Sealed Archive by countering an oral refusal with Sec. 6(1), separating private worker data under Sec. 10(1) severability, choosing Sec. 19(1) disclosure appeals over Sec. 18-only complaints, and preserving the 90-day Sec. 19(3) window.',
      plainLanguagePrompt:
        'You finished all 4 doors! You know how to request public road records, black out private worker numbers, and appeal properly.',
      recommendedClueIds: [],
      hints: [],
      plainLanguageHints: [],
      options: [],
    },
  },
};
