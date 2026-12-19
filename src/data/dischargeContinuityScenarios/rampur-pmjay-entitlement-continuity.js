/**
 * Fictional Scenario 2 (Intermediate):
 * Rampur Public Medical College: PM-JAY Entitlement & Non-Detention Handoff
 * Focuses on Ayushman Bharat PM-JAY cashless discharge kit, billing-clearance hold
 * vs. record release rights, voluntary ABHA consent, and follow-up medicine window.
 * Strictly fictional; zero clinical diagnosis or treatment advice.
 */

export const rampurPmjayEntitlementContinuity = {
  id: 'sc-rampur-pmjay-entitlement',
  slug: 'rampur-pmjay-entitlement-continuity',
  title: 'Rampur Public Hospital: PM-JAY Entitlement & Billing-Hold Resolution',
  plainTitle: 'Practice 2: Cashless Scheme Discharge, Papers & Free Follow-Up Help',
  summary:
    'Navigate an insurance pre-auth delay at discharge without risking document detention, protect voluntary digital consent, and coordinate post-discharge entitlement support.',
  plainSummary:
    'Practise handling a cashless card desk delay at discharge, getting your paper summary without extra charges, and lining up follow-up support.',
  level: 'intermediate',
  estimatedSteps: '3 stages · Untimed practice',
  jurisdiction: 'India · Central Health Assurance & Patient Rights Framework (Fictional Hospital)',
  sourceVersion: 'v2026.2',
  effectiveDate: '2026-07-01',
  fictional: true,
  fictionalNotice:
    'All names, hospital counters, and package codes are fictional. Clinical discharge was already approved by the doctor; you coordinate civic entitlements, papers, and transport.',
  tags: ['public-entitlements', 'pmjay', 'document-handoff', 'non-detention'],
  syntheticPatientProfile: {
    attendantAlias: 'Farhan Ali (Fictional Attendant)',
    patientAlias: 'Zarina Begum (Fictional Inpatient)',
    facilityName: 'Rampur State Medical College Hospital (Fictional)',
    wardLabel: 'Surgical Recovery Block · Discharge Lounge (Fictional)',
    mobilityNeed: 'Requires wheelchair escort to public cab/ambulance zone and seated waiting area',
    entitlementContext: 'Fictional beneficiary family enrolled under AB-PMJAY cashless scheme',
    clinicalClearanceNote:
      'Treating unit has signed off clinical discharge. Simulation covers only Ayushman Mitra clearance, non-detention rights, ABHA consent choice, and accessible exit.',
    containsRealPii: false,
  },
  sources: [
    {
      id: 'nha-pmjay-guidelines-2026',
      title: 'AB-PMJAY Cashless Hospitalization & Post-Discharge Support Guidelines',
      authority: 'National Health Authority (NHA), Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'PMJAY-SOP-2026.1',
      effectiveDate: '2026-02-01',
      lastVerified: '2026-12-16',
      url: 'https://pmjay.gov.in',
      regulationRef: 'Ayushman Mitra Desk Clearance, Zero Cash Demand & 15-Day Follow-Up Support',
      verificationStatus: 'verified',
      plainSummary:
        'Empanelled hospitals coordinate cashless discharge through the Ayushman Mitra desk and cannot demand informal cash for covered package items.',
    },
    {
      id: 'nhrc-non-detention-2026',
      title: 'NHRC / MoHFW Charter of Patients’ Rights — Non-Detention & Records',
      authority: 'National Human Rights Commission & MoHFW, Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'Charter-2019 / Rev. 2026.1',
      effectiveDate: '2019-06-01',
      lastVerified: '2026-12-16',
      url: 'https://nhrc.nic.in',
      regulationRef: 'Right Against Detention or Withholding Discharge Records Over Billing Disputes',
      verificationStatus: 'verified',
      plainSummary:
        'Once a doctor clears discharge, a hospital cannot keep the patient or refuse discharge papers because of a billing or TPA delay.',
    },
    {
      id: 'abdm-voluntary-consent-2026',
      title: 'ABDM Health Data Management Policy — Voluntary Consent-First Sharing',
      authority: 'National Health Authority (NHA), Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'HDMP-2022 / Rev. 2026',
      effectiveDate: '2022-04-21',
      lastVerified: '2026-06-15',
      url: 'https://abdm.gov.in',
      regulationRef: 'Voluntary ABHA Health ID & Paper Record Non-Denial Principle',
      verificationStatus: 'verified',
      plainSummary:
        'Linking records to an ABHA digital ID is optional. Hospitals must still give printed or signed paper copies if you decline.',
    },
    {
      id: 'irdai-discharge-tat-2026',
      title: 'IRDAI Master Circular — Cashless Discharge Turnaround & Bima Bharosa',
      authority: 'Insurance Regulatory and Development Authority of India (IRDAI)',
      jurisdiction: 'National (India)',
      sourceVersion: 'IRDAI-2024-MC',
      effectiveDate: '2024-05-29',
      lastVerified: '2026-12-12',
      url: 'https://bimabharosa.irdai.gov.in',
      regulationRef: 'Cashless Authorization Clearance & Grievance Escalation (155255)',
      verificationStatus: 'verified',
      plainSummary:
        'If insurance or scheme approval is delayed at discharge, citizens can obtain written counter status and escalate via official helplines.',
    },
  ],
  stages: [
    {
      id: 'stage-audit',
      type: 'coordination_audit',
      title: 'Stage 1: Route Entitlement & Handoff Tasks Correctly',
      plainTitle: 'Step 1: Match Each Discharge Task to the Right Desk',
      prompt:
        'Assign each discharge coordination requirement at Rampur Public Hospital to the appropriate civic desk.',
      plainPrompt:
        'Choose which desk handles each part of the cashless discharge and trip home.',
      hint:
        'Use the Ayushman Mitra desk for cashless scheme clearance, the Medical Superintendent/GRO for billing-hold record disputes, the Ward/MRD desk for paper copies regardless of ABHA, and the Transport Lounge for seated wheelchair exit.',
      plainHint:
        'Ayushman Mitra handles PM-JAY cashless steps, the Grievance Officer handles held papers, Ward/MRD gives printed copies, and the Transport Lounge helps with wheelchairs.',
      targets: [
        { id: 'ayushman-mitra', label: 'Ayushman Mitra / PM-JAY Kiosk' },
        { id: 'gro-ms-desk', label: 'Medical Superintendent / Grievance Officer (GRO)' },
        { id: 'ward-mrd-desk', label: 'Ward Nursing / Medical Records Dept (MRD)' },
        { id: 'transport-lounge', label: 'Discharge Lounge & Accessible Transport Bay' },
      ],
      items: [
        {
          id: 'item-pmjay-kit',
          domain: 'entitlements',
          label: 'Verify cashless package discharge closure & post-discharge entitlement slip',
          plainLabel: 'Check the PM-JAY cashless discharge slip and free follow-up window',
          recommendedTarget: 'ayushman-mitra',
          explanation:
            'The Ayushman Mitra kiosk updates scheme discharge closure, logs zero-cash status for covered items, and explains the post-discharge entitlement slip without collecting personal OTPs outside official verification.',
          sourceIds: ['nha-pmjay-guidelines-2026'],
        },
        {
          id: 'item-billing-hold',
          domain: 'documents',
          label: 'Escalate a threat to withhold signed discharge papers over TPA portal delay',
          plainLabel: 'Report a desk refusing to hand over papers because insurance approval is slow',
          recommendedTarget: 'gro-ms-desk',
          explanation:
            'Under the NHRC Charter of Patients’ Rights, records cannot be withheld over billing/TPA clearance delays; escalate immediately to the Hospital GRO / Medical Superintendent.',
          sourceIds: ['nhrc-non-detention-2026', 'irdai-discharge-tat-2026'],
        },
        {
          id: 'item-paper-without-abha',
          domain: 'followUp',
          label: 'Obtain physical signed follow-up sheet when declining optional ABHA linking',
          plainLabel: 'Get printed follow-up papers even if you say no to digital health ID linking',
          recommendedTarget: 'ward-mrd-desk',
          explanation:
            'ABDM policy makes digital ABHA linking voluntary. Ward/MRD must still supply signed physical discharge and follow-up papers.',
          sourceIds: ['abdm-voluntary-consent-2026', 'nhrc-non-detention-2026'],
        },
        {
          id: 'item-seated-exit',
          domain: 'transport',
          label: 'Arrange seated discharge lounge wait + wheelchair transfer to low-step transport',
          plainLabel: 'Get a chair in the discharge lounge and wheelchair help to the exit',
          recommendedTarget: 'transport-lounge',
          explanation:
            'The Discharge Lounge and Accessible Transport Bay keep recovering patients comfortable in seated areas while scheme paperwork finishes.',
          sourceIds: ['nhrc-non-detention-2026'],
        },
      ],
    },
    {
      id: 'stage-branching',
      type: 'branching',
      title: 'Stage 2: Navigate Scheme Clearance, Consent & Transport',
      plainTitle: 'Step 2: Solve Scheme, Consent & Ride Problems',
      entryNodeId: 'node-tpa-delay',
      nodes: {
        'node-tpa-delay': {
          id: 'node-tpa-delay',
          title: 'Decision 1: Cashless Portal Sync Delay at Checkout',
          plainTitle: 'Choice 1: The Cashless Approval Screen Is Stuck',
          context:
            'The Ayushman Mitra portal is awaiting final server sync. A billing clerk tells Farhan the patient cannot leave the lounge or take the discharge summary unless the family deposits cash as security. What should Farhan do?',
          plainContext:
            'The PM-JAY portal is taking extra time. A clerk asks for a cash deposit before giving the discharge papers. What should Farhan do?',
          hint:
            'Under NHRC Charter and PM-JAY norms, cash security cannot be demanded to release a clinically cleared patient or their discharge records. Escalate respectfully in writing.',
          plainHint:
            'Do not pay an unofficial cash deposit. Ask the Ayushman Mitra and Hospital Grievance Officer to log the pending sync and release the papers.',
          options: [
            {
              id: 'opt-escalate-gro-pmjay',
              label:
                'Decline the cash deposit, ask the Ayushman Mitra for a written portal-pending ticket, and request the Hospital GRO to release signed discharge papers under NHRC non-detention rules.',
              plainLabel:
                'Refuse the cash deposit, get a written ticket from Ayushman Mitra, and ask the Grievance Officer to release the signed papers.',
              nextNodeId: 'node-abha-consent',
              outcomeTitle: 'Protected cashless rights & secured discharge records',
              outcomeExplanation:
                'Citing NHRC non-detention rights and PM-JAY zero-cash norms prevents improper deposits while keeping an official written ticket for scheme reconciliation.',
              plainOutcomeExplanation:
                'You protect your family from paying extra cash and get an official ticket plus signed papers.',
              readinessDelta: { entitlements: 25, documents: 20, transport: 5, followUp: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['nha-pmjay-guidelines-2026', 'nhrc-non-detention-2026'],
              evidenceRule: 'PM-JAY Zero-Cash Discharge & NHRC Non-Detention Principle',
            },
            {
              id: 'opt-pay-informal-deposit',
              label:
                'Pay an unreceipted cash deposit to speed up exit without logging a grievance or PM-JAY ticket.',
              plainLabel:
                'Pay cash without a receipt just to leave quickly.',
              nextNodeId: 'node-deposit-recovery',
              outcomeTitle: 'Financial & entitlement gap created',
              outcomeExplanation:
                'Paying unreceipted cash on a cashless package creates reimbursement problems and leaves no audit trail. A recovery action is needed.',
              plainOutcomeExplanation:
                'Paying cash without a receipt makes it very hard to get money back later. Let us fix this step.',
              readinessDelta: { entitlements: 0, documents: 10, transport: 5, followUp: 0 },
              outcomeTone: 'recoverable',
              sourceIds: ['nha-pmjay-guidelines-2026'],
              evidenceRule: 'AB-PMJAY Cashless Discharge & Helpline 14555 Escalation',
            },
          ],
        },
        'node-deposit-recovery': {
          id: 'node-deposit-recovery',
          title: 'Decision 1B (Recovery): Documenting & Escalating an Improper Cash Demand',
          plainTitle: 'Choice 1B: Fixing the Cash Demand Before Leaving',
          context:
            'Before handing over any money, Farhan pauses at the Ayushman Mitra kiosk. How can he resolve the clearance hold safely?',
          plainContext:
            'Before paying anything, Farhan stops at the Ayushman Mitra desk. How can he solve this safely?',
          hint:
            'Log an official 14555 / Hospital GRO ticket number (using only an anonymized case reference—never share Aadhaar or OTPs on third-party apps).',
          plainHint:
            'Ask the Ayushman Mitra desk and Helpline 14555 for an official ticket while keeping your papers.',
          options: [
            {
              id: 'opt-log-14555',
              label:
                'Ask the Ayushman Mitra desk for a written clearance reference and note Helpline 14555 / GRO escalation without sharing personal OTPs.',
              plainLabel:
                'Get a written ticket from Ayushman Mitra and note Helpline 14555 without sharing any OTP.',
              nextNodeId: 'node-abha-consent',
              outcomeTitle: 'Escalation path documented cleanly',
              outcomeExplanation:
                'Recording an official PM-JAY 14555 / GRO reference resolves the hold safely without unreceipted cash.',
              plainOutcomeExplanation:
                'The official ticket protects your cashless coverage and keeps your papers moving.',
              readinessDelta: { entitlements: 20, documents: 10, transport: 0, followUp: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['nha-pmjay-guidelines-2026', 'irdai-discharge-tat-2026'],
              evidenceRule: 'PM-JAY Helpline 14555 & GRO Escalation',
            },
            {
              id: 'opt-share-otp-desk',
              label:
                'Give your personal mobile OTP and bank details to an external agent offering faster clearance.',
              plainLabel:
                'Share your phone OTP and bank details with a stranger offering faster help.',
              nextNodeId: 'node-abha-consent',
              outcomeTitle: 'Credential & financial safety breach warned',
              outcomeExplanation:
                'Never share OTPs, Aadhaar numbers, or bank credentials with unverified intermediaries. Official hospital desks never ask for private banking passwords or third-party OTPs.',
              plainOutcomeExplanation:
                'Never share OTPs or bank details with anyone for faster discharge. Only use official hospital desks.',
              readinessDelta: { entitlements: 0, documents: 0, transport: 0, followUp: 0 },
              outcomeTone: 'caution',
              sourceIds: ['abdm-voluntary-consent-2026'],
              evidenceRule: 'Civic Privacy Rule: Never share OTPs, Aadhaar, or financial credentials',
            },
          ],
        },
        'node-abha-consent': {
          id: 'node-abha-consent',
          title: 'Decision 2: Digital Consent Choice, Follow-Up & Accessible Exit',
          plainTitle: 'Choice 2: Digital Health ID Choice & Getting Home',
          context:
            'The counter staff ask if Zarina wants to link her discharge summary to an ABHA digital ID, and also ask how she will return for the follow-up clinic visit in 7 days.',
          plainContext:
            'The desk asks if you want to link the papers to a digital ABHA ID and how Zarina will travel back for the 7-day follow-up visit.',
          hint:
            'ABHA linking is optional—paper copies must still be provided. Also confirm the accessible transport drop and written follow-up date before leaving.',
          plainHint:
            'You can choose yes or no for ABHA—either way, ask for printed signed papers, a written next-visit date, and wheelchair help to the vehicle.',
          options: [
            {
              id: 'opt-informed-consent-paper-and-ride',
              label:
                'Exercise informed choice on ABHA (paper copies guaranteed either way), collect the written 7-day follow-up token & post-discharge entitlement slip, and board via the wheelchair bay.',
              plainLabel:
                'Decide freely on ABHA, still take printed signed papers + the 7-day clinic slip, and use the wheelchair exit.',
              nextNodeId: null,
              outcomeTitle: 'Strong continuity across papers, entitlements, follow-up & transit',
              outcomeExplanation:
                'Honoring voluntary consent (ABDM policy) while securing physical records, post-discharge entitlement coverage, a confirmed follow-up date, and barrier-free exit completes every civic handoff pillar.',
              plainOutcomeExplanation:
                'You leave with printed signed papers, confirmed follow-up details, free scheme support, and a safe wheelchair exit.',
              readinessDelta: { transport: 20, followUp: 25, entitlements: 15, documents: 15 },
              outcomeTone: 'constructive',
              sourceIds: ['abdm-voluntary-consent-2026', 'nhrc-non-detention-2026', 'nha-pmjay-guidelines-2026'],
              evidenceRule: 'ABDM Voluntary Consent Policy + NHRC Continuity of Care',
            },
            {
              id: 'opt-skip-followup-and-papers',
              label:
                'Leave the paper discharge summary behind assuming digital sync will show up automatically later, and skip booking the return transport.',
              plainLabel:
                'Leave the printed papers behind and figure out the next visit and ride later.',
              nextNodeId: null,
              outcomeTitle: 'Incomplete handoff — follow-up & physical paper gap',
              outcomeExplanation:
                'Relying on unconfirmed digital sync without taking printed signed papers or scheduling follow-up logistics risks delays at local clinics or pharmacies.',
              plainOutcomeExplanation:
                'Without printed papers and a follow-up plan, the next clinic visit can be delayed.',
              readinessDelta: { transport: 5, followUp: 5, entitlements: 5, documents: 0 },
              outcomeTone: 'caution',
              sourceIds: ['abdm-voluntary-consent-2026', 'nhrc-non-detention-2026'],
              evidenceRule: 'ABDM Policy: Physical records must remain available alongside optional digital sharing',
            },
          ],
        },
      },
    },
    {
      id: 'stage-debrief',
      type: 'debrief',
      title: 'Stage 3: Entitlement & Continuity Review',
      plainTitle: 'Step 3: Review Your Cashless Discharge Plan',
      prompt:
        'Check your readiness across entitlements, documents, follow-up scheduling, and accessible exit, and note any stale-verified sources.',
      plainPrompt:
        'Look at your discharge checklist and see which official rules apply.',
      checklistReminders: [
        'Never pay unreceipted cash deposits when covered under a verified cashless scheme.',
        'Physical signed discharge papers cannot be denied even if you opt out of digital ID linking.',
        'Note the 14555 helpline and Hospital GRO contact (use ticket IDs, never personal IDs).',
        'Verify accessible seating and ramp transport before leaving the discharge lounge.',
      ],
    },
  ],
};
