/**
 * Fictional Scenario 3 (Advanced):
 * Janakpur Rural-to-District Elder Caregiver Coordination
 * Focuses on inter-facility referral follow-up (tele-followup / CHC vs district OPD),
 * rural free referral transport (102/108), caregiver entitlement attestation,
 * and handling unverified local transport notes without clinical advice.
 * Strictly fictional; zero clinical diagnosis or treatment advice.
 */

export const janakpurElderCaregiverCoordination = {
  id: 'sc-janakpur-elder-caregiver',
  slug: 'janakpur-elder-caregiver-coordination',
  title: 'Janakpur Referral Center: Rural Transit, Caregiver Support & Follow-Up',
  plainTitle: 'Practice 3: Village Return Ride, Caregiver Pass & Local Clinic Follow-Up',
  summary:
    'Coordinate a long-distance rural return after district hospital discharge, align follow-up between a district specialist and a local health center, and verify older-person entitlements.',
  plainSummary:
    'Practise arranging a safe ride back to a village, linking the local health center for follow-up, and checking elder support slips.',
  level: 'advanced',
  estimatedSteps: '3 stages · Untimed practice',
  jurisdiction: 'India · Inter-Facility Referral & Rural Civic Care Norms (Fictional Block)',
  sourceVersion: 'v2026.1',
  effectiveDate: '2026-08-15',
  fictional: true,
  fictionalNotice:
    'Janakpur CHC, District Hospital North, and all people/routes are fictional. Treating clinicians already cleared discharge; this game practices civic transport, referral papers, and entitlement coordination.',
  tags: ['accessible-transport', 'follow-up-logistics', 'public-entitlements', 'rural-referral'],
  syntheticPatientProfile: {
    attendantAlias: 'Lakshmi Narayan (Fictional Family Caregiver)',
    patientAlias: 'Kamla Devi (Fictional Older Adult Inpatient)',
    facilityName: 'District Hospital North & Janakpur CHC Link (Fictional)',
    wardLabel: 'Geriatric Support Bay · Inter-Facility Desk (Fictional)',
    mobilityNeed: 'Needs stretcher-capable or low-step 102/108 drop-back to village PHC/home (38 km)',
    entitlementContext: 'Fictional older adult eligible for state senior referral transport & free PHC follow-up check-in',
    clinicalClearanceNote:
      'Discharge fitness was confirmed by the treating unit. Simulation focuses strictly on non-clinical return transit, referral slips, caregiver leave/travel letters, and local follow-up.',
    containsRealPii: false,
  },
  sources: [
    {
      id: 'nhm-referral-transport-2026',
      title: 'NHM 102 / 108 Referral & Drop-Back Transport Guidelines',
      authority: 'National Health Mission (MoHFW), Govt. of India',
      jurisdiction: 'National / State NHM Framework',
      sourceVersion: 'NHM-RefTrans-2026.1',
      effectiveDate: '2025-04-01',
      lastVerified: '2026-12-14',
      url: 'https://nhm.gov.in',
      regulationRef: 'Public Referral & Drop-Back Transport Coordination for Eligible Patients',
      verificationStatus: 'verified',
      plainSummary:
        'Public 102/108 referral transport desks help coordinate safe hospital-to-home or hospital-to-CHC drop-back trips for eligible patients.',
    },
    {
      id: 'esanjeevani-telefollowup-2026',
      title: 'MoHFW eSanjeevani / Hub-and-Spoke Follow-Up Coordination Framework',
      authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'eSanjeevani-2.0',
      effectiveDate: '2023-03-01',
      lastVerified: '2026-12-15',
      url: 'https://esanjeevani.mohfw.gov.in',
      regulationRef: 'HWC / CHC Assisted Tele-Follow-Up Scheduling with District Referral Note',
      verificationStatus: 'verified',
      plainSummary:
        'Local Health & Wellness Centres or CHCs can schedule assisted video follow-ups with district hospitals when patients carry written referral notes.',
    },
    {
      id: 'nphce-elder-access-2026',
      title: 'NPHCE — Priority Queue & Geriatric Caregiver Facilitation Norms',
      authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
      jurisdiction: 'National (India)',
      sourceVersion: 'NPHCE-2026.1',
      effectiveDate: '2024-01-10',
      lastVerified: '2026-06-01',
      url: 'https://mohfw.gov.in',
      regulationRef: 'Senior Citizen Priority OPD Counter & Caregiver Discharge Briefing',
      verificationStatus: 'verified',
      plainSummary:
        'Public hospitals run priority counters for older adults and coordinate follow-up slips for accompanying caregivers.',
    },
    {
      id: 'janakpur-local-van-notice',
      title: 'Janakpur Block Volunteer Auto-Van Timing Sheet (Unverified Community Note)',
      authority: 'Janakpur Block Citizen Board (Fictional Unverified Notice)',
      jurisdiction: 'Janakpur Block (Fictional)',
      sourceVersion: 'Unverified-v0.1',
      effectiveDate: '2026-03-01',
      lastVerified: '2026-04-10',
      url: 'https://nhm.gov.in',
      regulationRef: 'Unverified Community Shuttle Schedule',
      verificationStatus: 'unverified',
      unverifiedReason:
        'Community-submitted schedule with no official block health officer verification; verify availability with the 102/108 hospital transport desk.',
      plainSummary:
        'Unverified community note about a morning van. Always confirm with the official 102/108 transport desk instead of relying on this sheet.',
    },
  ],
  stages: [
    {
      id: 'stage-audit',
      type: 'coordination_audit',
      title: 'Stage 1: Coordinate Rural Return & Local Continuity Desks',
      plainTitle: 'Step 1: Send Each Rural Care Task to the Right Desk',
      prompt:
        'Match each civic discharge task for Kamla Devi’s 38 km return to Janakpur Block with the right official counter.',
      plainPrompt:
        'Match each task for the ride back to Janakpur and the local follow-up visit to the right desk.',
      hint:
        '102/108 handles verified drop-back rides, the Inter-Facility / Tele-Follow-Up desk links the district referral note to Janakpur CHC, Ward/MRD supplies duplicate copies for both caregiver and CHC, and the Social Welfare/NPHCE desk stamps senior & caregiver slips.',
      plainHint:
        '102/108 books the return van, the Tele-Follow-Up desk links the village clinic, Ward/MRD prints two paper sets, and the Senior Support desk stamps pass slips.',
      targets: [
        { id: 'referral-102-108', label: '102 / 108 Drop-Back & Referral Transport Desk' },
        { id: 'chc-tele-desk', label: 'Inter-Facility & eSanjeevani CHC Link Desk' },
        { id: 'ward-mrd-copies', label: 'Ward / MRD Duplicate Handoff Counter' },
        { id: 'nphce-social-desk', label: 'NPHCE Senior Priority & Caregiver Welfare Desk' },
      ],
      items: [
        {
          id: 'item-dropback-ambulance',
          domain: 'transport',
          label: 'Schedule a step-free 102/108 drop-back vehicle to Janakpur Block',
          plainLabel: 'Book a free or public step-free 102/108 ride back to Janakpur',
          recommendedTarget: 'referral-102-108',
          explanation:
            'The 102/108 Referral Transport Desk verifies eligibility and dispatches accessible drop-back transport instead of leaving families to unverified private vans.',
          sourceIds: ['nhm-referral-transport-2026', 'janakpur-local-van-notice'],
        },
        {
          id: 'item-chc-tele-link',
          domain: 'followUp',
          label: 'Set up an assisted CHC tele-followup slot so Kamla avoids a 76 km round trip',
          plainLabel: 'Book a local village clinic video follow-up to avoid a long bus trip',
          recommendedTarget: 'chc-tele-desk',
          explanation:
            'Linking the discharge referral slip to Janakpur CHC’s eSanjeevani counter lets the older adult attend follow-up check-ins closer to home.',
          sourceIds: ['esanjeevani-telefollowup-2026'],
        },
        {
          id: 'item-dual-records',
          domain: 'documents',
          label: 'Collect 2 signed sets: one family copy and one sealed CHC referral copy',
          plainLabel: 'Get two signed paper sets: one for home and one for the village clinic',
          recommendedTarget: 'ward-mrd-copies',
          explanation:
            'Carrying a signed family set plus a CHC referral copy ensures both the caregiver and local health center hold the exact discharge timeline and follow-up date.',
          sourceIds: ['esanjeevani-telefollowup-2026'],
        },
        {
          id: 'item-caregiver-priority',
          domain: 'entitlements',
          label: 'Obtain senior priority OPD follow-up card & caregiver attendance certificate',
          plainLabel: 'Get the senior priority pass and a caregiver hospital attendance slip',
          recommendedTarget: 'nphce-social-desk',
          explanation:
            'The NPHCE / Social Welfare desk issues priority senior OPD tags and standard caregiver attendance slips without collecting sensitive financial credentials.',
          sourceIds: ['nphce-elder-access-2026'],
        },
      ],
    },
    {
      id: 'stage-branching',
      type: 'branching',
      title: 'Stage 2: Resolve Multi-Facility Friction',
      plainTitle: 'Step 2: Solve Rural Transit & Clinic Link Problems',
      entryNodeId: 'node-rural-ride',
      nodes: {
        'node-rural-ride': {
          id: 'node-rural-ride',
          title: 'Decision 1: Unverified Private Van vs. 102/108 Drop-Back Wait',
          plainTitle: 'Choice 1: Choosing the Safe Ride Home',
          context:
            'The verified 102/108 drop-back vehicle has a 45-minute dispatch wait, while an unverified notice board lists a private auto-van outside the gate. How should Lakshmi coordinate Kamla’s return?',
          plainContext:
            'The official 102/108 ride takes 45 minutes to arrive, while an unverified street flyer mentions a private auto-van outside. What should Lakshmi do?',
          hint:
            'Wait safely inside the geriatric discharge bay for the confirmed 102/108 drop-back vehicle and use those 45 minutes to complete the CHC referral copy.',
          plainHint:
            'Wait in the seated area for the confirmed 102/108 ride and pick up the village clinic referral papers while waiting.',
          options: [
            {
              id: 'opt-confirm-102-and-chc',
              label:
                'Confirm the 102/108 drop-back booking, wait in the seated geriatric bay, and collect the dual signed discharge & CHC referral sets.',
              plainLabel:
                'Book the 102/108 ride, wait in the seated area, and collect both signed paper sets.',
              nextNodeId: 'node-followup-modality',
              outcomeTitle: 'Safe transit & dual paper trail locked in',
              outcomeExplanation:
                'Using the 45-minute window to collect both signed record sets ensures Kamla travels in an accessible 102/108 vehicle with complete referral paperwork.',
              plainOutcomeExplanation:
                'Kamla gets a safe step-free ride and both sets of signed papers are ready before you leave.',
              readinessDelta: { transport: 25, documents: 20, entitlements: 10, followUp: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['nhm-referral-transport-2026', 'janakpur-local-van-notice'],
              evidenceRule: 'NHM 102/108 Verified Drop-Back vs. Unverified Local Flyer',
            },
            {
              id: 'opt-take-unverified-van',
              label:
                'Skip the 102/108 booking and board the unverified private auto-van without picking up the CHC referral copy.',
              plainLabel:
                'Take the unverified street van now without the village clinic referral papers.',
              nextNodeId: 'node-van-recovery',
              outcomeTitle: 'Accessibility & referral continuity gap',
              outcomeExplanation:
                'Unverified street transport lacks step-free accessibility guarantees, and leaving without the CHC referral copy breaks local follow-up coordination.',
              plainOutcomeExplanation:
                'The street van may not be wheelchair-safe, and the village clinic will lack your referral paper. Let us recover before leaving.',
              readinessDelta: { transport: 5, documents: 0, entitlements: 0, followUp: 0 },
              outcomeTone: 'recoverable',
              sourceIds: ['janakpur-local-van-notice', 'nhm-referral-transport-2026'],
              evidenceRule: 'Unverified Transport Warning & Referral Continuity Requirement',
            },
          ],
        },
        'node-van-recovery': {
          id: 'node-van-recovery',
          title: 'Decision 1B (Recovery): Switching Back to Verified Drop-Back & Papers',
          plainTitle: 'Choice 1B: Fixing the Ride and Papers at the Gate',
          context:
            'At the gate, the private van has high metal steps and no space for mobility support. How can Lakshmi fix the plan?',
          plainContext:
            'At the gate, the private van has steep steps that Kamla cannot climb. What should Lakshmi do?',
          hint:
            'Return to the 102/108 desk for the accessible drop-back vehicle and pick up the CHC referral papers.',
          plainHint:
            'Go back inside to the 102/108 desk for the flat-floor ride and get the CHC referral slip.',
          options: [
            {
              id: 'opt-switch-to-102',
              label:
                'Return to the geriatric bay, confirm the 102/108 low-step vehicle, and collect the signed CHC referral slip.',
              plainLabel:
                'Go back inside, book the 102/108 low-step van, and collect the village clinic slip.',
              nextNodeId: 'node-followup-modality',
              outcomeTitle: 'Accessible drop-back & referral papers recovered',
              outcomeExplanation:
                'Switching back to verified 102/108 transport prevents unsafe boarding and keeps the CHC referral handoff intact.',
              plainOutcomeExplanation:
                'Going back inside gets Kamla a safe low-step ride and the clinic referral slip.',
              readinessDelta: { transport: 20, documents: 15, entitlements: 5, followUp: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['nhm-referral-transport-2026', 'esanjeevani-telefollowup-2026'],
              evidenceRule: 'NHM 102/108 Accessible Drop-Back & Referral Documentation',
            },
            {
              id: 'opt-board-steep-van',
              label:
                'Proceed anyway with the high-step van and promise to return next week without any referral slip.',
              plainLabel:
                'Climb into the steep van anyway with no village clinic referral paper.',
              nextNodeId: 'node-followup-modality',
              outcomeTitle: 'High physical barrier & missing referral slip noted',
              outcomeExplanation:
                'Boarding high-step unverified transport creates avoidable physical strain and leaves the CHC without discharge context.',
              plainOutcomeExplanation:
                'Climbing steep steps is unsafe and the village clinic will not have your discharge paper.',
              readinessDelta: { transport: 0, documents: 0, entitlements: 0, followUp: 0 },
              outcomeTone: 'caution',
              sourceIds: ['janakpur-local-van-notice'],
              evidenceRule: 'Barrier-Free Transit & Inter-Facility Record Continuity',
            },
          ],
        },
        'node-followup-modality': {
          id: 'node-followup-modality',
          title: 'Decision 2: Hub-and-Spoke Follow-Up & Caregiver Entitlements',
          plainTitle: 'Choice 2: Setting Up the Village Clinic Visit & Elder Pass',
          context:
            'Before boarding the return ride, the Inter-Facility Desk asks whether you want an eSanjeevani-assisted follow-up slot at Janakpur CHC (1.5 km from home) plus the NPHCE senior priority tag.',
          plainContext:
            'Before leaving, the desk offers to book a local video check-in at Janakpur village clinic (1.5 km from home) and issue a senior priority card.',
          hint:
            'Combining local CHC assisted follow-up with the NPHCE senior priority card and caregiver slip cuts travel burden while keeping district continuity.',
          plainHint:
            'Book the local village clinic check-in and take the senior priority card + caregiver slip.',
          options: [
            {
              id: 'opt-chc-esanjeevani-and-nphce',
              label:
                'Book the Janakpur CHC assisted eSanjeevani follow-up slot, verify the senior priority OPD card, and collect the caregiver attendance slip.',
              plainLabel:
                'Book the Janakpur clinic video check-in, get the senior priority card, and take the caregiver slip.',
              nextNodeId: null,
              outcomeTitle: 'Coordinated hub-and-spoke discharge continuity',
              outcomeExplanation:
                'Combining CHC assisted tele-followup with written referral papers, NPHCE senior priority tagging, and 102/108 transport minimizes travel barriers and preserves continuity.',
              plainOutcomeExplanation:
                'You have a local clinic visit booked near home, priority elder support, caregiver papers, and a safe ride.',
              readinessDelta: { followUp: 25, entitlements: 25, transport: 5, documents: 5 },
              outcomeTone: 'constructive',
              sourceIds: ['esanjeevani-telefollowup-2026', 'nphce-elder-access-2026'],
              evidenceRule: 'eSanjeevani CHC Assisted Follow-Up & NPHCE Priority Norms',
            },
            {
              id: 'opt-no-chc-link',
              label:
                'Decline the local CHC link and senior priority card, planning an unscheduled walk-in back to the district hospital later.',
              plainLabel:
                'Skip the village clinic link and senior card, and just walk in at the city hospital later.',
              nextNodeId: null,
              outcomeTitle: 'Avoidable travel & queue burden left unresolved',
              outcomeExplanation:
                'Skipping CHC linkage and NPHCE priority tagging forces an unscheduled 76 km round trip and long general OPD waits.',
              plainOutcomeExplanation:
                'Without the local clinic link or senior card, Kamla will face a long trip and long queues later.',
              readinessDelta: { followUp: 5, entitlements: 5, transport: 0, documents: 5 },
              outcomeTone: 'caution',
              sourceIds: ['esanjeevani-telefollowup-2026', 'nphce-elder-access-2026'],
              evidenceRule: 'eSanjeevani Hub-and-Spoke Access & NPHCE Priority Counter',
            },
          ],
        },
      },
    },
    {
      id: 'stage-debrief',
      type: 'debrief',
      title: 'Stage 3: Rural Continuity & Caregiver Handoff Review',
      plainTitle: 'Step 3: Review Your Village Return & Clinic Plan',
      prompt:
        'Inspect how your coordination choices protected accessible drop-back transit, local CHC follow-up, elder entitlements, and duplicate referral records.',
      plainPrompt:
        'Review your plan for the ride home, village clinic visit, and papers.',
      checklistReminders: [
        'Keep one signed discharge set for home and one referral copy for the local CHC.',
        'Prefer verified 102/108 referral transport over unverified gate flyers.',
        'Use CHC-assisted eSanjeevani slots and NPHCE senior priority counters to avoid long queues.',
        'Practice notes stay strictly anonymized and local-only.',
      ],
    },
  ],
};
