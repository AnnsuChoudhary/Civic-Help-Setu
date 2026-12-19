/**
 * Fictional Scenario 1 (Foundational):
 * Kaveri Ward Transit & Follow-Up Handoff
 * Focuses on accessible mobility exit, OPD follow-up slot coordination,
 * state concession pass, and signed discharge paper handoff.
 * Strictly fictional; zero clinical diagnosis or treatment advice.
 */

export const kaveriWardTransitHandoff = {
  id: 'sc-kaveri-ward-transit',
  slug: 'kaveri-ward-transit-handoff',
  title: 'Kaveri District Hospital: Accessible Transit & Follow-Up Handoff',
  plainTitle: 'Practice 1: Getting Home Safely and Booking the Next Hospital Visit',
  summary:
    'Coordinate wheelchair-accessible discharge transport, lock in a ground-floor follow-up slot, verify state travel concession slips, and collect signed summary papers for a fictional attendant.',
  plainSummary:
    'Practise arranging a wheelchair ride home, booking the next clinic visit, checking a travel pass, and collecting signed hospital papers.',
  level: 'foundational',
  estimatedSteps: '3 stages · Untimed practice',
  jurisdiction: 'India · Central & State Public Hospital Norms (Fictional District Facility)',
  sourceVersion: 'v2026.1',
  effectiveDate: '2026-04-01',
  fictional: true,
  fictionalNotice:
    'All people, wards, bus routes, and ticket codes in this scenario are completely fictional. Clinical discharge clearance is already completed; you only coordinate civic logistics and papers.',
  tags: ['accessible-transport', 'follow-up-logistics', 'document-handoff', 'concession-pass'],
  syntheticPatientProfile: {
    attendantAlias: 'Savitri Devi (Fictional Attendant)',
    patientAlias: 'Ramesh Kumar (Fictional Inpatient)',
    facilityName: 'Kaveri Nagar District Public Hospital (Fictional)',
    wardLabel: 'Ward B · Ground-Floor Exit Gate 2 (Fictional)',
    mobilityNeed: 'Requires step-free ramp exit and wheelchair-accessible return transport (no stairs)',
    entitlementContext: 'Holds fictional State Senior & Mobility Transit Concession Card (pending desk stamp)',
    clinicalClearanceNote:
      'Treating doctor has already marked clinical discharge ready. This simulation only covers transport, follow-up booking, entitlement slips, and paper handoffs.',
    containsRealPii: false,
  },
  sources: [
    {
      id: 'nhrc-patient-charter-2026',
      title: 'NHRC / MoHFW Charter of Patients’ Rights — Continuity of Care & Records',
      authority: 'National Human Rights Commission & MoHFW, Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'Charter-2019 / Rev. 2026.1',
      effectiveDate: '2019-06-01',
      lastVerified: '2026-12-16',
      url: 'https://nhrc.nic.in',
      regulationRef: 'Right to Discharge Summary, Follow-Up Instructions & Continuity of Care',
      verificationStatus: 'verified',
      plainSummary:
        'Public and private hospitals must give clear written follow-up instructions and copies of discharge papers when a patient leaves.',
    },
    {
      id: 'nmc-rule-132-records',
      title: 'NMC Ethics Regulations — Rule 1.3.2 (72-Hour / 24-Hour Medical Records)',
      authority: 'National Medical Commission (NMC), Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'IMC-Ethics-2002 / Rule 1.3.2',
      effectiveDate: '2002-04-06',
      lastVerified: '2026-12-16',
      url: 'https://www.nmc.org.in',
      regulationRef: 'Rule 1.3.2 — Supply of Indoor Case Papers & Discharge Summaries within 72h',
      verificationStatus: 'verified',
      plainSummary:
        'Hospitals must provide copies of indoor case papers and discharge summaries within 72 hours of request (or 24 hours in urgent situations).',
    },
    {
      id: 'rpwd-act-2016-access',
      title: 'Rights of Persons with Disabilities Act, 2016 — Barrier-Free Hospital & Transit Access',
      authority: 'Department of Empowerment of Persons with Disabilities, Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'RPwD-Act-2016 / Rule 15',
      effectiveDate: '2017-04-19',
      lastVerified: '2026-12-10',
      url: 'https://disabilityaffairs.gov.in',
      regulationRef: 'Sections 25 & 41 — Accessible Healthcare Premises & Barrier-Free Transport',
      verificationStatus: 'verified',
      plainSummary:
        'Public hospitals and transport services must provide barrier-free ramps, wheelchairs, and accessible boarding support.',
    },
    {
      id: 'kaveri-shuttle-pilot-note',
      title: 'Kaveri Municipal Ward Feeder Shuttle Pilot Bulletin (Illustrative Local Notice)',
      authority: 'Kaveri Nagar Municipal Transit Desk (Fictional Local Bulletin)',
      jurisdiction: 'Kaveri Nagar Municipality (Fictional)',
      sourceVersion: 'Draft-Bulletin-0.2',
      effectiveDate: '2026-01-15',
      lastVerified: '2026-05-01',
      url: 'https://mohfw.gov.in',
      regulationRef: 'Unverified Local Feeder Shuttle Timing Note',
      verificationStatus: 'unverified',
      unverifiedReason:
        'Illustrative local municipal notice not yet confirmed against a live state circular; confirm pickup timings directly with the hospital transport desk.',
      plainSummary:
        'Unverified draft note mentioning a local ramp shuttle every 90 minutes. Always confirm directly with the hospital helpdesk.',
    },
  ],
  stages: [
    {
      id: 'stage-audit',
      type: 'coordination_audit',
      title: 'Stage 1: Match Civic Discharge Needs to the Right Desk',
      plainTitle: 'Step 1: Send Each Discharge Task to the Right Desk',
      prompt:
        'Before leaving Ward B, match each civic coordination item to the desk or channel responsible for handling it.',
      plainPrompt:
        'Pick the right hospital desk or service for each task before leaving the ward.',
      hint:
        'Keep clinical records with the Ward/MRD desk, accessible vehicles with the Referral Transport/108 desk, slot coordination with the OPD Helpdesk, and travel stamps with the Social Worker / Concession counter.',
      plainHint:
        'Ward/MRD handles papers, Transport Desk handles wheelchair rides, OPD Helpdesk books next visits, and the Social Worker stamps concession passes.',
      targets: [
        { id: 'ward-mrd', label: 'Ward Nursing Desk / Medical Records Dept (MRD)' },
        { id: 'transport-desk', label: 'Hospital Referral Transport / 108-102 Accessible Desk' },
        { id: 'opd-followup', label: 'OPD Registration & Follow-Up Helpdesk' },
        { id: 'social-worker', label: 'Hospital Social Worker / Concession Counter' },
      ],
      items: [
        {
          id: 'item-signed-summary',
          domain: 'documents',
          label: 'Signed discharge summary + stamped imaging CD before gate exit',
          plainLabel: 'Signed discharge summary paper and scan CD before leaving',
          recommendedTarget: 'ward-mrd',
          explanation:
            'The Ward Nursing/Treating Unit issues the signed discharge summary, and MRD/diagnostics release copies of imaging films or CDs under NHRC Charter and NMC Rule 1.3.2.',
          sourceIds: ['nhrc-patient-charter-2026', 'nmc-rule-132-records'],
        },
        {
          id: 'item-ramp-vehicle',
          domain: 'transport',
          label: 'Step-free wheelchair transfer from Ward B to a low-floor pickup bay',
          plainLabel: 'Wheelchair help to a flat, no-stairs pickup spot outside the ward',
          recommendedTarget: 'transport-desk',
          explanation:
            'Under RPwD Act 2016 accessibility norms, the Hospital Transport / 108-102 Desk coordinates ward porter wheelchair escorts and low-floor / ramp bay pickups.',
          sourceIds: ['rpwd-act-2016-access', 'kaveri-shuttle-pilot-note'],
        },
        {
          id: 'item-opd-slot',
          domain: 'followUp',
          label: 'Ground-floor follow-up visit token aligned with morning feeder bus hours',
          plainLabel: 'Next clinic visit token on the ground floor during daytime bus hours',
          recommendedTarget: 'opd-followup',
          explanation:
            'The OPD Follow-Up Helpdesk books accessible ground-floor clinic tokens and schedules times that match reachable public transit.',
          sourceIds: ['nhrc-patient-charter-2026', 'rpwd-act-2016-access'],
        },
        {
          id: 'item-transit-concession',
          domain: 'entitlements',
          label: 'Attendant & patient public transit concession endorsement slip',
          plainLabel: 'Official hospital stamp on the free/discounted bus pass form',
          recommendedTarget: 'social-worker',
          explanation:
            'Hospital Social Workers / Rogi Kalyan Samiti counters verify hospital visit slips for state mobility or senior transit concessions without requesting bank or OTP details.',
          sourceIds: ['rpwd-act-2016-access'],
        },
      ],
    },
    {
      id: 'stage-branching',
      type: 'branching',
      title: 'Stage 2: Resolve Discharge Friction Without Gaps',
      plainTitle: 'Step 2: Handle Real-World Handoff Problems',
      entryNodeId: 'node-summary-delay',
      nodes: {
        'node-summary-delay': {
          id: 'node-summary-delay',
          title: 'Decision 1: Discharge Summary Typing Delay & Gate Exit',
          plainTitle: 'Choice 1: The Typed Discharge Paper Is Delayed',
          context:
            'The accessible referral van arrives at Gate 2 in 25 minutes, but the discharge desk says the final typed summary will take 3 more hours. What should Savitri do?',
          plainContext:
            'The wheelchair van will arrive in 25 minutes, but the typed discharge summary needs 3 more hours. What should Savitri do?',
          hint:
            'You do not have to leave empty-handed or miss the accessible van—ask for a signed interim slip and a written MRD pickup/collection window.',
          plainHint:
            'Ask for a signed interim discharge note right now plus a written pickup slip for the full paper.',
          options: [
            {
              id: 'opt-interim-slip',
              label:
                'Request a signed interim discharge note with follow-up date now, plus a stamped MRD collection receipt for the full summary within 72 hours.',
              plainLabel:
                'Ask for a signed short summary note now and a receipt to collect the full typed paper within 72 hours.',
              nextNodeId: 'node-transport-bay',
              outcomeTitle: 'Continuity preserved without missing accessible transport',
              outcomeExplanation:
                'Collecting a signed interim summary keeps follow-up instructions visible for the family and next clinic while preserving the right under NMC Rule 1.3.2 to receive the complete record within 72 hours.',
              plainOutcomeExplanation:
                'You leave on time with a signed short note and a receipt showing when the full paper will be ready.',
              readinessDelta: { documents: 25, followUp: 10, transport: 10, entitlements: 0 },
              outcomeTone: 'constructive',
              sourceIds: ['nhrc-patient-charter-2026', 'nmc-rule-132-records'],
              evidenceRule: 'NMC Rule 1.3.2 (72h record window) & NHRC Continuity of Care Charter',
            },
            {
              id: 'opt-leave-empty',
              label:
                'Board the van immediately with no written paper and plan to ask verbally at the next clinic.',
              plainLabel:
                'Leave now with zero papers and explain everything verbally at the next clinic.',
              nextNodeId: 'node-missing-paper-recovery',
              outcomeTitle: 'Document gap created — recovery step triggered',
              outcomeExplanation:
                'Leaving without any written summary or MRD ticket makes follow-up scheduling harder and delays entitlement endorsements. You will need a recovery step before exiting.',
              plainOutcomeExplanation:
                'Leaving with no paper creates confusion at the next visit. You now have a chance to fix this.',
              readinessDelta: { documents: 5, followUp: 0, transport: 10, entitlements: 0 },
              outcomeTone: 'recoverable',
              sourceIds: ['nhrc-patient-charter-2026'],
              evidenceRule: 'NHRC Charter: Right to Written Discharge & Follow-Up Summary',
            },
          ],
        },
        'node-missing-paper-recovery': {
          id: 'node-missing-paper-recovery',
          title: 'Decision 1B (Recovery): Recovering the Paper Trail Before Gate Exit',
          plainTitle: 'Choice 1B: Fixing the Missing Paper Before Leaving',
          context:
            'At Gate 2, the transport attendant asks for a signed discharge slip and follow-up date so the return trip voucher can be logged. How does Savitri recover?',
          plainContext:
            'At the exit gate, the van staff ask for a discharge slip to log the free ride voucher. What should Savitri do?',
          hint:
            'Use the Ward Nursing station or MRD desk for an interim signed slip—never share personal OTPs or unofficial payments to speed up a voucher.',
          plainHint:
            'Go back to the Ward Desk for a signed interim slip. Never pay extra or share OTPs.',
          options: [
            {
              id: 'opt-recover-ward-slip',
              label:
                'Return to Ward B desk for a signed interim discharge slip and MRD token number before boarding the ramp van.',
              plainLabel:
                'Go to the Ward B desk to get a signed short slip and receipt number before boarding.',
              nextNodeId: 'node-transport-bay',
              outcomeTitle: 'Paper trail restored cleanly',
              outcomeExplanation:
                'Getting the signed interim slip at Ward B enables both the transport voucher log and follow-up booking without delaying discharge.',
              plainOutcomeExplanation:
                'The signed short slip fixes the transport voucher and keeps your follow-up date clear.',
              readinessDelta: { documents: 20, followUp: 5, transport: 5, entitlements: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['nhrc-patient-charter-2026', 'nmc-rule-132-records'],
              evidenceRule: 'NHRC Charter & NMC Rule 1.3.2 Written Record Handoff',
            },
            {
              id: 'opt-use-unverified-broker',
              label:
                'Ask an unverified person near the gate to message a photo of the ward register to your personal phone.',
              plainLabel:
                'Ask a stranger near the gate to send a photo of the register to your phone.',
              nextNodeId: 'node-transport-bay',
              outcomeTitle: 'Privacy and verification risk flagged',
              outcomeExplanation:
                'Unofficial third parties cannot issue valid signed hospital records and exposing inpatient registers risks privacy breaches. Always use official Ward/MRD counters.',
              plainOutcomeExplanation:
                'Only hospital staff at the Ward or MRD counter can give official signed papers. Sharing registers with strangers is unsafe.',
              readinessDelta: { documents: 0, followUp: 0, transport: 5, entitlements: 0 },
              outcomeTone: 'caution',
              sourceIds: ['nhrc-patient-charter-2026'],
              evidenceRule: 'NHRC Charter: Right to Confidentiality & Official Signed Records',
            },
          ],
        },
        'node-transport-bay': {
          id: 'node-transport-bay',
          title: 'Decision 2: Accessible Pickup & Follow-Up Logistics',
          plainTitle: 'Choice 2: Boarding the Van & Setting Up the Next Visit',
          context:
            'The unverified local bulletin mentions a municipal ramp shuttle every 90 minutes, while the hospital’s verified 108/102 accessible desk offers a confirmed step-free drop and ground-floor OPD follow-up token. Which option coordinates continuity best?',
          plainContext:
            'An unverified notice mentions a local shuttle, while the hospital’s verified transport desk can book a confirmed wheelchair drop and a ground-floor next-visit token. What do you choose?',
          hint:
            'Prefer verified hospital transport coordination over unverified local schedules, and align the OPD follow-up token to a ground-floor accessible counter.',
          plainHint:
            'Use the verified hospital transport desk and book a ground-floor clinic visit.',
          options: [
            {
              id: 'opt-verified-accessible-handoff',
              label:
                'Confirm the hospital 108/102 step-free drop, request a wheelchair escort to Gate 2 ramp, and book a ground-floor OPD follow-up token + transit concession stamp.',
              plainLabel:
                'Confirm the hospital wheelchair van, ask for a ramp escort, and book a ground-floor next visit with the pass stamp.',
              nextNodeId: null,
              outcomeTitle: 'Full civic continuity coordinated',
              outcomeExplanation:
                'Using verified accessible transport, barrier-free ramp escort (RPwD Act), a ground-floor OPD follow-up token, and an endorsed transit concession slip eliminates stair barriers and repeat queues.',
              plainOutcomeExplanation:
                'Everything is lined up: wheelchair ramp help, confirmed van ride, ground-floor clinic token, and stamped bus pass.',
              readinessDelta: { transport: 25, followUp: 25, entitlements: 25, documents: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['rpwd-act-2016-access', 'nhrc-patient-charter-2026', 'kaveri-shuttle-pilot-note'],
              evidenceRule: 'RPwD Act 2016 Sections 25 & 41 + NHRC Continuity of Care',
            },
            {
              id: 'opt-unverified-shuttle-only',
              label:
                'Rely solely on the unverified local shuttle bulletin without booking an OPD follow-up token or getting the transit concession stamp.',
              plainLabel:
                'Wait for the unverified street shuttle without booking the next visit or stamping the bus pass.',
              nextNodeId: null,
              outcomeTitle: 'Unverified transit risk & missed follow-up preparation',
              outcomeExplanation:
                'Relying on an unverified local bulletin without confirming with the transport desk risks long wait times at an inaccessible stop, and skipping the OPD token leaves the return visit unscheduled.',
              plainOutcomeExplanation:
                'Waiting on an unverified shuttle may leave you stranded, and without a clinic token or stamped pass the next trip will be harder.',
              readinessDelta: { transport: 5, followUp: 5, entitlements: 5, documents: 0 },
              outcomeTone: 'caution',
              sourceIds: ['kaveri-shuttle-pilot-note', 'rpwd-act-2016-access'],
              evidenceRule: 'Unverified local bulletin warning vs. RPwD Act barrier-free access',
            },
          ],
        },
      },
    },
    {
      id: 'stage-debrief',
      type: 'debrief',
      title: 'Stage 3: Discharge Continuity Summary & Action Plan',
      plainTitle: 'Step 3: Review Your Discharge Plan',
      prompt:
        'Review how your decisions affected transport, follow-up logistics, entitlements, and document handoffs, and verify every rule citation.',
      plainPrompt:
        'Check what went well in your plan and review the official rules behind each step.',
      checklistReminders: [
        'Confirm signed discharge summary or stamped MRD 72-hour pickup slip before exit.',
        'Verify barrier-free ramp escort and accessible vehicle drop-off point.',
        'Carry written OPD follow-up date, floor/room number, and concession pass stamp.',
        'Never share real Aadhaar, ABHA, OTPs, or bank details in practice notes.',
      ],
    },
  ],
};
