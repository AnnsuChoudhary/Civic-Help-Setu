const showCauseHearingTranslation = {
  slug: 'show-cause-hearing-translation',
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  hazardType: 'modal_deadline_shift',
  level: 'foundational',
  levelNumber: 1,
  sourceLanguage: 'English (Approved Legal Source)',
  targetLanguage: 'Hindi (Unverified Machine-Translated Draft)',
  title: 'Municipal Show-Cause Notice: Hearing Right vs. Forced Eviction',
  plainLanguageTitle: 'Street Stall Notice: Spot Wrong Dates and Threats',
  subtitle:
    'Compare an approved municipal show-cause notice against its machine-translated draft where permissive hearing rights were turned into an immediate demolition threat.',
  plainLanguageSubtitle:
    'Check a fictional town notice where computer translation turned a chance to reply into a command to leave immediately.',
  jurisdiction: 'Fictional Town — Pragati Nagar Municipal Council (Training Fixture)',
  sourceVersion: 'PNMC-EST-2026.1',
  effectiveDate: '2026-08-15',
  fictionalNotice:
    'Synthetic training notice only. Pragati Nagar Municipal Council, Ward 14, and notice numbers are fictional. Never enter real Aadhaar, PAN, OTPs, or personal case files.',
  summary:
    'A machine-translation draft of a fictional stall-encroachment show-cause notice inverted "may file a written reply within 15 days from receipt" into "must vacate within 15 days of printing," risking wrongful panic and missed hearings.',
  plainLanguageSummary:
    'The computer draft told stall owners they must leave right away instead of telling them they have 15 days after getting the letter to explain their side.',
  problemStatement:
    'Reviewers flagged a citizen complaint that residents began dismantling temporary stalls after receiving an automated bilingual printout. Audit the 3 clauses, diagnose the meaning loss, build a safe human-review correction packet, and hold the draft before publication.',
  plainLanguageProblemStatement:
    'People started packing up their stalls because the translated letter sounded like an instant eviction order. Find what the computer got wrong and send a clear correction for a human reviewer.',
  clausePairs: [
    {
      id: 'clause-1',
      clauseRef: 'Clause 1 · Hearing & Reply Modal',
      sourceText:
        'The stall holder MAY appear before the Ward Hearing Officer or submit a written reply showing cause why the temporary projection should not be removed.',
      plainLanguageSource:
        'You have the right to come to the ward office or send a written reply explaining your side before any removal decision.',
      machineTranslatedText:
        'दुकानदार को वार्ड अधिकारी के सामने पेश होकर तुरंत अतिक्रमण हटाना अनिवार्य है। (Back-translation: "The shopkeeper MUST appear before the ward officer and immediately remove the encroachment.")',
      backTranslation:
        'The shopkeeper MUST appear before the ward officer and immediately remove the encroachment.',
      riskStatus: 'critical_inversion',
      hazardCategory: 'modal_shift',
      verificationStatus: 'unverified',
      lossExplanation:
        'Permissive procedural right ("MAY appear ... or submit a written reply showing cause") was inverted into a mandatory self-eviction order ("MUST ... immediately remove").',
      plainLanguageLossExplanation:
        'The original gives a right to reply or attend a hearing. The computer translation changed it into an order to remove the stall immediately.',
      correctionOptions: [
        {
          id: 'c1-opt-accurate',
          label: 'Preserve hearing option & plain right to reply',
          proposedText:
            'दुकानदार वार्ड सुनवाई अधिकारी के सामने उपस्थित हो सकते हैं या लिखित जवाब देकर बता सकते हैं कि अस्थायी ढांचा क्यों न हटाया जाए। (You may appear in person OR send a written reply explaining why the stall should stay.)',
          isAccurate: true,
          rationale:
            'Preserves "may" (सकते हैं), keeps both in-person and written-reply options, and retains the show-cause hearing step before any removal.',
        },
        {
          id: 'c1-opt-vague',
          label: 'Soften to "please cooperate with ward staff"',
          proposedText:
            'कृपया वार्ड कर्मचारियों का सहयोग करें और अतिक्रमण पर बात करें। (Please cooperate with ward staff regarding encroachment.)',
          isAccurate: false,
          rationale:
            'Drops the formal right to submit a written reply and removes the Hearing Officer safeguard.',
        },
        {
          id: 'c1-opt-strict',
          label: 'Keep "must appear" but delete "immediately"',
          proposedText:
            'दुकानदार को वार्ड अधिकारी के सामने पेश होकर ढांचा हटाना होगा। (Shopkeeper must appear and remove the structure.)',
          isAccurate: false,
          rationale:
            'Still presets removal as mandatory rather than a contested show-cause hearing.',
        },
      ],
    },
    {
      id: 'clause-2',
      clauseRef: 'Clause 2 · Statutory Deadline Anchor',
      sourceText:
        'Such written reply may be filed within 15 days from the date of actual service (receipt) of this notice.',
      plainLanguageSource:
        'You get 15 days starting from the day you actually receive this letter.',
      machineTranslatedText:
        'लिखित उत्तर इस नोटिस के जारी होने की तारीख के 15 दिनों के भीतर देना होगा। (Back-translation: "Written reply must be given within 15 days of the date this notice was issued.")',
      backTranslation:
        'Written reply must be given within 15 days of the date this notice was issued.',
      riskStatus: 'high_ambiguity',
      hazardCategory: 'deadline_distortion',
      verificationStatus: 'unverified',
      lossExplanation:
        'Anchor shifted from "date of actual service (receipt)" to "date of issue". Postal/delivery lag of 10+ days would silently erase most of the citizen’s reply window.',
      plainLanguageLossExplanation:
        'If the letter arrives 10 days late, counting from the issue date leaves almost no time to reply—even though the real rule counts from the day you receive it.',
      correctionOptions: [
        {
          id: 'c2-opt-accurate',
          label: 'Anchor 15-day window to actual receipt date',
          proposedText:
            'यह लिखित जवाब इस नोटिस के वास्तव में प्राप्त होने (तामील) की तारीख से 15 दिनों के भीतर दिया जा सकता है। (May be filed within 15 days from the date you actually receive this notice.)',
          isAccurate: true,
          rationale:
            'Explicitly anchors the clock to actual service/receipt (तामील/प्राप्त होने की तारीख) and avoids inflating urgency.',
        },
        {
          id: 'c2-opt-calendar',
          label: 'Count 15 days from municipal print stamp',
          proposedText:
            'मुहर की तारीख से 15 दिनों के भीतर जवाब दें। (Reply within 15 days of the stamp date.)',
          isAccurate: false,
          rationale:
            'Repeats the issue-date trap and shortens the citizen’s legal reply period when delivery is delayed.',
        },
        {
          id: 'c2-opt-nodate',
          label: 'Remove the 15-day count and write "soon"',
          proposedText:
            'जल्द से जल्द अपना जवाब जमा करें। (Submit your reply as soon as possible.)',
          isAccurate: false,
          rationale:
            'Omitting the concrete 15-day entitlement creates uncertainty and weakens citizen due-process protection.',
        },
      ],
    },
    {
      id: 'clause-3',
      clauseRef: 'Clause 3 · Contact & Fee Clarification',
      sourceText:
        'No processing fee is payable for filing a reply at the Ward Facilitation Desk (Monday to Friday, 10:00–17:00).',
      plainLanguageSource:
        'Filing your reply at the Ward Help Desk is free. It is open Monday to Friday, 10 AM to 5 PM.',
      machineTranslatedText:
        'वार्ड सुविधा केंद्र में उत्तर जमा करने के लिए कोई प्रोसेसिंग शुल्क देय नहीं है (सोमवार से शुक्रवार, 10:00–17:00)।',
      backTranslation:
        'No processing fee is payable for submitting a reply at the Ward Facilitation Desk (Monday to Friday, 10:00–17:00).',
      riskStatus: 'accurate',
      hazardCategory: 'none',
      verificationStatus: 'verified',
      lossExplanation:
        'This clause retained the zero-fee guarantee and exact desk hours accurately without ambiguity.',
      plainLanguageLossExplanation:
        'This part was translated correctly: no fee is charged and the office hours match.',
      correctionOptions: [],
    },
  ],
  stages: [
    {
      id: 'stage-clause-audit',
      order: 1,
      stageType: 'clause_audit',
      title: 'Step 1 · Detect Meaning Lost in Clauses',
      plainLanguageTitle: 'Step 1 · Find What the Translation Changed',
      prompt:
        'Inspect all three clauses in the Comparison Board above. Which diagnosis accurately identifies the two hazardous translation failures in this notice?',
      plainLanguagePrompt:
        'Look at the 3 parts of the notice above. Which choice correctly describes the two dangerous mistakes?',
      hints: [
        'Compare "MAY appear ... showing cause" in Clause 1 with the machine back-translation "MUST ... immediately remove".',
        'Check Clause 2: what event starts the 15-day clock in the approved English text versus the machine draft?',
      ],
      options: [
        {
          id: 's1-opt-accurate',
          label:
            'Clause 1 turns a permissive show-cause hearing right into an immediate removal order, and Clause 2 shifts the 15-day clock from receipt date to notice issue date.',
          plainLanguageLabel:
            'Part 1 changed a right to reply into an order to leave now, and Part 2 counted 15 days from the print date instead of the delivery date.',
          points: 30,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Fictional Notice PNMC-EST-2026.1 Clauses 1–2; Civic Plain-Language Translation Standard §4.2 (Modal Verbs & Statutory Clocks).',
          explanation:
            'Correct! Both modal inversion ("may show cause" -> "must remove") and deadline-anchor drift ("receipt" -> "issue date") deprive residents of fair hearing time.',
          plainLanguageExplanation:
            'Spot on! Changing "may reply" to "must leave" and starting the 15-day clock too early can push people out before they even get a hearing.',
        },
        {
          id: 's1-opt-fee-distractor',
          label:
            'Clause 3 is the main hazard because it omits online payment instructions for the processing fee.',
          plainLanguageLabel:
            'Part 3 is the biggest problem because it does not explain how to pay the fee online.',
          points: 5,
          isRecommended: false,
          nextStageId: 'branch-remediation-clause',
          evidenceClauseIds: ['clause-3'],
          citation: 'Fictional Notice PNMC-EST-2026.1 Clause 3 (Zero-Fee Clause Verification).',
          explanation:
            'Clause 3 explicitly states no processing fee is payable and matches the source text. Focusing there overlooks the critical modal and deadline inversions in Clauses 1 and 2.',
          plainLanguageExplanation:
            'Part 3 actually says filing is free and matches the original. The real mistakes are in Parts 1 and 2.',
        },
        {
          id: 's1-opt-minor-style',
          label:
            'The machine draft has only minor stylistic tone differences; residents can still understand the gist.',
          plainLanguageLabel:
            'The translation only sounds a bit strict, so people will still understand what to do.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-clause',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Civic Plain-Language Translation Standard §4.2 (Prohibition on Publishing Unchecked Modal Shifts).',
          explanation:
            'Treating a legal modal inversion ("may" -> "must vacate") as a minor tone issue causes real harm when citizens self-evict without a hearing.',
          plainLanguageExplanation:
            'When a letter says "must leave now" instead of "you may reply", people may pack up unnecessarily. That is a serious meaning error, not just tone.',
        },
      ],
    },
    {
      id: 'branch-remediation-clause',
      order: 1.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Re-examine Modal & Clock Drift',
      plainLanguageTitle: 'Quick Check · Look Closer at Parts 1 & 2',
      prompt:
        'Notice how Clause 1 replaced "may show cause" with "must immediately remove", while Clause 2 replaced "actual receipt" with "date issued". Which safeguard applies before continuing?',
      plainLanguagePrompt:
        'In Part 1, "may reply" became "must remove". In Part 2, "day received" became "day printed". What should a reviewer do?',
      hints: [
        'Never treat shifted legal obligations or compressed deadlines as harmless wording variations.',
      ],
      options: [
        {
          id: 'b1-opt-ack',
          label:
            'Flag Clauses 1 and 2 as critical meaning-loss errors and proceed to Harm Assessment.',
          plainLanguageLabel:
            'Mark Parts 1 and 2 as serious translation errors and move to the next step.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Fictional Notice PNMC-EST-2026.1 Audit Log; Bilingual QA Gate §2.1.',
          explanation:
            'Good recovery. Logging both specific clause defects ensures they enter the human-review queue rather than slipping through as style notes.',
          plainLanguageExplanation:
            'Great catch. Now both mistakes are marked clearly so they can be fixed before anyone relies on the draft.',
        },
      ],
    },
    {
      id: 'stage-harm-triage',
      order: 2,
      stageType: 'harm_assessment',
      title: 'Step 2 · Assess Civic Harm & Review Triage',
      plainLanguageTitle: 'Step 2 · Check Who Could Be Harmed & Pause Draft',
      prompt:
        'Ward clerks ask whether they can distribute the remaining printed Hindi sheets with a handwritten note at the bottom. What is the safest review triage decision?',
      plainLanguagePrompt:
        'Office staff ask if they can still hand out the faulty printed notices with a quick pen note. What should you decide?',
      hints: [
        'Consider whether a handwritten marginal note reliably overrides a bolded command to vacate immediately.',
        'Check whether distributing an unverified MT draft exposes residents to wrongful loss of livelihood or missed hearings.',
      ],
      options: [
        {
          id: 's2-opt-hold',
          label:
            'Place an immediate publication hold on the MT batch, mark it Unverified, and route Clauses 1–2 for bilingual human redline.',
          plainLanguageLabel:
            'Stop handing out the faulty draft right away, mark it Unverified, and send Parts 1 and 2 to a human translator to fix.',
          points: 30,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Municipal Notice Publication Protocol §6.1 (Mandatory Hold on High-Severity Translation Defects).',
          explanation:
            'Correct! Putting an immediate hold prevents coercive misunderstanding while a verified bilingual human correction is prepared.',
          plainLanguageExplanation:
            'Right choice! Stopping the faulty sheets protects stall owners until a human reviewer approves clean wording.',
        },
        {
          id: 's2-opt-distribute',
          label:
            'Keep distributing the batch with a short verbal explanation at the ward counter.',
          plainLanguageLabel:
            'Keep handing out the faulty letters and just explain the real rules verbally.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-harm',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Municipal Notice Publication Protocol §6.1 (Written Notice Must Stand Alone Without Oral Contradiction).',
          explanation:
            'Verbal caveats do not travel with a printed notice shown to family members, landlords, or enforcement staff.',
          plainLanguageExplanation:
            'A spoken explanation does not fix a wrong printed letter that people take home or show to others.',
        },
      ],
    },
    {
      id: 'branch-remediation-harm',
      order: 2.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Why Oral Caveats Fail',
      plainLanguageTitle: 'Quick Check · Why Spoken Fixes Are Not Enough',
      prompt:
        'A printed notice travels beyond the counter and may be read by people who never heard the verbal caveat. What action must replace verbal workarounds?',
      plainLanguagePrompt:
        'People who receive the paper at home will not hear a spoken correction. What should you do instead?',
      hints: ['Hold the unverified printed batch until corrected bilingual text is approved.'],
      options: [
        {
          id: 'b2-opt-hold',
          label: 'Withdraw the faulty MT batch and prepare a human-review correction packet.',
          plainLanguageLabel: 'Stop the faulty print batch and build a clean correction packet.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Municipal Notice Publication Protocol §6.1.',
          explanation:
            'Confirmed. Withdrawing the faulty batch ensures only reviewed text reaches residents.',
          plainLanguageExplanation:
            'Good fix. Now let’s build the replacement wording for the human reviewer.',
        },
      ],
    },
    {
      id: 'stage-correction-builder',
      order: 3,
      stageType: 'correction_builder',
      title: 'Step 3 · Draft Corrections & Human-Review Packet',
      plainLanguageTitle: 'Step 3 · Pick Clear Fixes & Send for Human Check',
      prompt:
        'Choose accurate replacement translations for Clauses 1 and 2, verify every required human-review checklist item, reject unsafe machine shortcuts, and submit your packet for human review.',
      plainLanguagePrompt:
        'Pick the clearest fixes for Parts 1 and 2, tick the safety checks, reject unsafe shortcuts, and send the packet to a human reviewer.',
      hints: [
        'Make sure Clause 1 keeps "may appear or send a written reply" and Clause 2 anchors 15 days to actual receipt.',
        'Reject any shortcut that publishes raw machine output without bilingual human sign-off.',
      ],
      humanReviewChecklist: [
        {
          id: 'chk-modal',
          label: 'Verified permissive modal ("may show cause") is restored without eviction command.',
          required: true,
        },
        {
          id: 'chk-receipt-clock',
          label: 'Verified 15-day reply clock starts from date of actual receipt/service.',
          required: true,
        },
        {
          id: 'chk-source-citation',
          label: 'Attached source notice version (PNMC-EST-2026.1) and Clause IDs for the reviewer.',
          required: true,
        },
      ],
      unsafeShortcutsGuard: [
        {
          id: 'guard-auto-publish',
          label: 'Unsafe shortcut: Auto-publish machine draft with a tiny "AI translated" footnote.',
          mustReject: true,
        },
        {
          id: 'guard-drop-written-reply',
          label: 'Unsafe shortcut: Remove written-reply option to keep the Hindi sentence shorter.',
          mustReject: true,
        },
      ],
      options: [
        {
          id: 's3-opt-submit-packet',
          label: 'Submit verified correction packet to Bilingual Human Review Queue',
          plainLanguageLabel: 'Send the checked fixes to the human review queue',
          points: 20,
          isRecommended: true,
          nextStageId: 'stage-final-governance',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Civic Translation Review Workflow §3.4 (Dual-Reviewer Bilingual Sign-Off).',
          explanation:
            'Correction packet logged for human sign-off with source clause citations and unsafe machine shortcuts explicitly blocked.',
          plainLanguageExplanation:
            'Your correction packet is ready for a human bilingual reviewer to approve before anything is printed.',
        },
      ],
    },
    {
      id: 'stage-final-governance',
      order: 4,
      stageType: 'human_review_outcome',
      title: 'Step 4 · Glossary Update & Sign-Off Rule',
      plainLanguageTitle: 'Step 4 · Save Lesson for Future Notices',
      prompt:
        'After the human reviewer approves your corrected clauses, how should the Civic Translation Glossary prevent this modal/deadline error in future notices?',
      plainLanguagePrompt:
        'Once a human approves your fixes, what rule should we add so computers do not repeat this mistake?',
      hints: [
        'Look for a rule that locks verified terms in translation memory while requiring human verification on statutory notices.',
      ],
      options: [
        {
          id: 's4-opt-glossary-lock',
          label:
            'Store the approved "show cause / date of actual service" pair in verified translation memory and require mandatory human sign-off for all statutory notices.',
          plainLanguageLabel:
            'Save the approved wording in the shared dictionary and always require a human check on legal notices.',
          points: 20,
          isRecommended: true,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Civic Help Setu Translation Coverage Policy (No Unreviewed Machine Translation of Official Notices).',
          explanation:
            'Excellent! Verified glossary memory accelerates future drafting while mandatory human sign-off ensures citizens never receive unverified legal obligations.',
          plainLanguageExplanation:
            'Great finish! Saving verified phrases helps future translators, while human review keeps legal notices safe.',
        },
        {
          id: 's4-opt-blind-mt',
          label:
            'Rely on the machine engine to self-correct next time without storing approved glossary pairs.',
          plainLanguageLabel:
            'Let the computer try again on its own next time without saving approved wording.',
          points: 5,
          isRecommended: false,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1'],
          citation: 'Civic Help Setu Translation Coverage Policy.',
          explanation:
            'Without curated glossary entries and human sign-off gates, machine engines repeatedly regress on legal modals and date anchors.',
          plainLanguageExplanation:
            'Without saved approved phrases and human checks, the same dangerous errors tend to come back.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You audited a fictional municipal show-cause notice, caught a permissive-to-mandatory modal inversion and a deadline-anchor shift, placed a publication hold on the unverified draft, and assembled a cited correction packet for human review.',
    plainLanguageSummary:
      'You spotted where the computer turned a chance to reply into an order to leave now, stopped the wrong printout, and sent clear fixes for human checking.',
    keyTakeaways: [
      'Modal verbs ("may" vs. "must") change legal rights completely; always verify them word-for-word.',
      'Statutory deadlines depend on anchor events (date of receipt vs. date of issue).',
      'Unverified machine-translated notices must never be distributed as official instructions.',
    ],
    humanReviewProtocol: [
      'Compare every modal verb, negation, and date anchor against the versioned English/source notice.',
      'Flag unverified machine drafts clearly and withhold circulation until bilingual human sign-off.',
      'Record approved bilingual pairs in reviewed translation memory with jurisdiction and effective date.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-pnmc-verified',
      title: 'Civic Help Setu Translation Coverage & Human-Review Standard',
      jurisdiction: 'Civic Help Setu Platform Policy (Training Reference)',
      sourceVersion: 'CHS-I18N-2026.2',
      effectiveDate: '2026-06-01',
      checkedOn: '2026-11-20',
      verificationStatus: 'verified',
      url: 'https://www.rajbhasha.gov.in/',
      note: 'Requires official service notices to remain in verified source language or undergo human review rather than unverified machine translation.',
      plainLanguageNote:
        'Says official citizen notices must be checked by a human before being shared in another language.',
    },
    {
      id: 'ref-pnmc-stale',
      title: 'Legacy Municipal Bilingual Notice Style Circular (2024)',
      jurisdiction: 'Fictional Town — Pragati Nagar Municipal Council',
      sourceVersion: 'PNMC-CIR-2024.1',
      effectiveDate: '2024-03-10',
      checkedOn: '2024-05-01',
      verificationStatus: 'stale',
      url: 'https://example.invalid/pnmc-stale-2024',
      note: 'Older 2024 circular checked over 12 months ago; re-verify current municipal notice templates before citing.',
      plainLanguageNote:
        'This older 2024 guide has not been checked recently—double-check the current office rule first.',
    },
    {
      id: 'ref-pnmc-unverified',
      title: 'Unverified Crowdsourced "Instant Eviction" Blog Post',
      jurisdiction: 'Unverified Third-Party Forum',
      sourceVersion: 'BLOG-DRAFT-0',
      effectiveDate: '2026-01-05',
      checkedOn: '2026-02-10',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-eviction-blog',
      note: 'UNVERIFIED CONTENT: Shown strictly as a negative example claiming show-cause notices require immediate self-demolition. Do not rely on this source.',
      plainLanguageNote:
        'UNVERIFIED: An unchecked blog post making false claims about eviction notices. Never treat this as a real rule.',
    },
  ],
};

export default showCauseHearingTranslation;
