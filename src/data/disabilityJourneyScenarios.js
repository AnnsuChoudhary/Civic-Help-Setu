/**
 * Configurable State Rules, Provenance Registry, and Synthetic Multi-Level Scenario Pack
 * for the Disability Benefit Journey Simulator (#3554).
 *
 * All personas and case numbers are synthetic/fictional practice examples.
 * No Aadhaar, bank details, passwords, OTPs, or uploaded documents are requested.
 */

import {
  DISABILITY_JOURNEY_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './disabilityJourneySchema.js';

export const DISABILITY_JOURNEY_DATA_VERSION = '2026.12.19-r1';
export const DISABILITY_JOURNEY_REVIEW_DATE = '2026-12-10';

export const DISABILITY_JOURNEY_SOURCES = {
  'rpwd-act-2016': {
    id: 'rpwd-act-2016',
    title: 'Rights of Persons with Disabilities (RPwD) Act, 2016 (Sections 40, 44, 57–59, 80)',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD), Government of India',
    jurisdiction: 'National (India)',
    effectiveDate: '2017-04-19',
    reviewedAt: '2026-12-10',
    staleAfterDays: 365,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://disabilityaffairs.gov.in',
    summary:
      'Establishes certification by designated medical authorities, right to appeal against rejection, and accessibility obligations for public buildings and digital services.',
  },
  'rpwd-rules-2017': {
    id: 'rpwd-rules-2017',
    title: 'Rights of Persons with Disabilities Rules, 2017 (Rules 17–20: Certificate & Appeal)',
    authority: 'Ministry of Social Justice and Empowerment, Government of India',
    jurisdiction: 'National (India)',
    effectiveDate: '2017-06-15',
    reviewedAt: '2026-12-10',
    staleAfterDays: 365,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://disabilityaffairs.gov.in',
    summary:
      'Details certificate application workflow, 1-month target decision timeline for medical authorities, and review/appeal filing steps.',
  },
  'udid-swavlamban-portal': {
    id: 'udid-swavlamban-portal',
    title: 'Unique Disability ID (UDID) Swavlamban Portal Workflow Guide',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    jurisdiction: 'National (India)',
    effectiveDate: '2023-04-01',
    reviewedAt: '2026-12-10',
    staleAfterDays: 180,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.swavlambancard.gov.in',
    summary:
      'Describes online UDID application stages, medical board assessment scheduling, and status tracking categories without requiring real credentials here.',
  },
  'delhi-social-welfare-rule': {
    id: 'delhi-social-welfare-rule',
    title: 'Delhi Disability Pension & UDID Facilitation Guidelines',
    authority: 'Department of Social Welfare, Government of NCT of Delhi',
    jurisdiction: 'Delhi (NCT)',
    effectiveDate: '2024-07-01',
    reviewedAt: '2026-12-01',
    staleAfterDays: 180,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://socialwelfare.delhi.gov.in',
    summary:
      'Outlines e-District facilitation, medical board hospital tagging, and State Commissioner grievance routes in Delhi NCT.',
  },
  'up-divyangjan-rule': {
    id: 'up-divyangjan-rule',
    title: 'Uttar Pradesh Divyangjan Pension & UDID Facilitation Circular',
    authority: 'Department of Empowerment of Persons with Disabilities, Govt. of Uttar Pradesh',
    jurisdiction: 'Uttar Pradesh',
    effectiveDate: '2024-04-01',
    reviewedAt: '2026-11-20',
    staleAfterDays: 180,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://divyangjan.upsdc.gov.in',
    summary:
      'Covers District Divyangjan Empowerment Officer (DDEO) verification, CMO Medical Board camp days, and state pension tracking.',
  },
  'karnataka-seva-sindhu-rule': {
    id: 'karnataka-seva-sindhu-rule',
    title: 'Karnataka UDID & State Disability Pension Seva Sindhu Workflow',
    authority: 'Department for the Empowerment of Differently Abled and Senior Citizens, Karnataka',
    jurisdiction: 'Karnataka',
    effectiveDate: '2024-06-01',
    reviewedAt: '2026-12-05',
    staleAfterDays: 180,
    official: true,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://sevasindhu.karnataka.gov.in',
    summary:
      'Describes Taluk/District facilitation desks, medical authority scheduling, and State Commissioner review in Karnataka.',
  },
  'community-camp-counter-note': {
    id: 'community-camp-counter-note',
    title: 'Applicant-Reported Note: Specialist Roster Delays at Weekly Hospital Camps',
    authority: 'Civic Help Setu Community Barrier Log (Unverified)',
    jurisdiction: 'Multi-State Community Reports',
    effectiveDate: null,
    reviewedAt: '2025-05-01',
    staleAfterDays: 180,
    official: false,
    sourceType: SOURCE_TYPES.USER_REPORTED_EXPERIENCE,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: null,
    summary:
      'Applicants reported that specific specialist doctors sometimes sit only on designated weekdays; verify the active hospital roster before travelling.',
  },
  'community-portal-status-lag': {
    id: 'community-portal-status-lag',
    title: 'Applicant-Reported Note: Portal Status Showing "Under CMO Review" After Assessment',
    authority: 'Civic Help Setu Community Barrier Log (Unverified)',
    jurisdiction: 'Multi-State Community Reports',
    effectiveDate: null,
    reviewedAt: '2026-11-15',
    staleAfterDays: 180,
    official: false,
    sourceType: SOURCE_TYPES.USER_REPORTED_EXPERIENCE,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: null,
    summary:
      'Users reported multi-week lags between physical Medical Board examination and portal status sync; carrying the stamped acknowledgement slip helps follow-up.',
  },
};

export const STATE_RULE_CONFIGS = {
  'IN-DL': {
    stateCode: 'IN-DL',
    stateName: 'Delhi (NCT)',
    availability: 'available',
    effectiveDate: '2024-07-01',
    authorityName: 'Department of Social Welfare & Office of State Commissioner for PwDs, Delhi',
    certificatePortalLabel: 'UDID Swavlamban + Delhi e-District Facilitation',
    medicalBoardCadence: 'Designated government hospitals issue camp/OPD medical board slots.',
    accommodationContactWindow: 'Request ramp, wheelchair, or sign-language assistance at hospital helpdesk or medical superintendent office before slot date.',
    statusEscalationChannel: 'District Social Welfare Officer (DSWO) & State Commissioner for Persons with Disabilities, Delhi',
    appealDeadlineDays: 30,
    verifiedSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017', 'udid-swavlamban-portal', 'delhi-social-welfare-rule'],
    communityNoteIds: ['community-camp-counter-note', 'community-portal-status-lag'],
  },
  'IN-UP': {
    stateCode: 'IN-UP',
    stateName: 'Uttar Pradesh',
    availability: 'available',
    effectiveDate: '2024-04-01',
    authorityName: 'Dept. of Empowerment of Persons with Disabilities (UP) & District CMO Office',
    certificatePortalLabel: 'UDID Swavlamban + UP SSPY Divyang Pension Portal',
    medicalBoardCadence: 'Chief Medical Officer (CMO) office schedules weekly District Hospital Disability Board camps.',
    accommodationContactWindow: 'Submit written or verbal accommodation request to CMO Disability Desk / DDEO facilitation counter ahead of camp day.',
    statusEscalationChannel: 'District Divyangjan Empowerment Officer (DDEO) & UP Jan Sunwai / State Commissioner for PwDs',
    appealDeadlineDays: 30,
    verifiedSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017', 'udid-swavlamban-portal', 'up-divyangjan-rule'],
    communityNoteIds: ['community-camp-counter-note', 'community-portal-status-lag'],
  },
  'IN-KA': {
    stateCode: 'IN-KA',
    stateName: 'Karnataka',
    availability: 'available',
    effectiveDate: '2024-06-01',
    authorityName: 'Dept. for Empowerment of Differently Abled & Senior Citizens, Karnataka',
    certificatePortalLabel: 'UDID Swavlamban + Seva Sindhu / District Disability Welfare Office',
    medicalBoardCadence: 'District/Taluk Government Hospitals conduct scheduled Medical Authority verification.',
    accommodationContactWindow: 'Request ground-floor screening, tactile/Braille guidance, or interpreter through District Disability Welfare Officer.',
    statusEscalationChannel: 'District Disability Welfare Officer & State Commissioner for Persons with Disabilities, Karnataka',
    appealDeadlineDays: 30,
    verifiedSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017', 'udid-swavlamban-portal', 'karnataka-seva-sindhu-rule'],
    communityNoteIds: ['community-camp-counter-note', 'community-portal-status-lag'],
  },
  'IN-UNCONFIGURED': {
    stateCode: 'IN-UNCONFIGURED',
    stateName: 'Sample Unconfigured Jurisdiction (Unavailable Demo)',
    availability: 'unavailable',
    effectiveDate: null,
    authorityName: 'Pending State Rule Review',
    unavailableReason:
      'State-specific procedural rules for this demonstration jurisdiction have not yet passed official source verification. Verified national RPwD Act principles still apply, while state rule details remain unavailable.',
    verifiedSourceIds: ['rpwd-act-2016'],
    communityNoteIds: ['community-camp-counter-note'],
  },
};

export const DISABILITY_BENEFIT_SCENARIO_PACK = {
  schemaVersion: DISABILITY_JOURNEY_SCHEMA_VERSION,
  id: 'disability-benefit-journey-v1',
  dataVersion: DISABILITY_JOURNEY_DATA_VERSION,
  reviewedAt: DISABILITY_JOURNEY_REVIEW_DATE,
  isSynthetic: true,
  syntheticLabel: 'Synthetic Practice Scenario — Fictional Case Data Only',
  syntheticNotice:
    'All personas, clinic names, docket numbers, and timelines in this simulator are fictional practice examples. Never enter real Aadhaar numbers, bank accounts, passwords, OTPs, or personal medical files.',
  nonInferenceNotice:
    'Learning Aid Only: Your simulator score reflects practice choices around process barriers. It does NOT determine statutory disability eligibility, application credibility, legal outcomes, or approval risk.',
  title: {
    standard: 'Disability Benefit Journey Simulator: Find & Fix Process Barriers',
    plain: 'Practice Simulator: Spot and Fix Disability Benefit Process Barriers',
    i18nKey: 'disabilitySimulator.packTitle',
  },
  sources: DISABILITY_JOURNEY_SOURCES,
  stateRules: STATE_RULE_CONFIGS,
  scoringRubric: {
    maxScorePerDecision: 25,
    bands: [
      {
        id: 'barrier-spotter',
        minPercent: 80,
        label: {
          standard: 'Strong Barrier & Evidence Readiness',
          plain: 'Great job spotting barriers and checking official rules',
        },
        feedback: {
          standard:
            'You consistently checked official provenance, requested accessible accommodations proactively, and separated verified rules from informal rumours.',
          plain:
            'You checked official rules first, asked for access support early, and avoided shortcuts that cause delays.',
        },
      },
      {
        id: 'steady-learner',
        minPercent: 50,
        label: {
          standard: 'Developing Process Awareness',
          plain: 'Good progress — a few process traps caught along the way',
        },
        feedback: {
          standard:
            'You navigated several checkpoints and saw how missing acknowledgements or unverified advice create detours. Review the evidence notes to strengthen follow-up readiness.',
          plain:
            'You finished the practice steps and saw which missing slips or unverified tips slow things down.',
        },
      },
      {
        id: 'guided-exploration',
        minPercent: 0,
        label: {
          standard: 'Exploratory Practice Complete',
          plain: 'Practice finished — review the barrier notes below',
        },
        feedback: {
          standard:
            'Exploring barrier paths helps highlight why clear receipts, accommodation requests, and official reason codes matter. Replay any level anytime—scores are never a judgment.',
          plain:
            'Trying out different choices shows why receipts and clear access requests help. You can retry any level without pressure.',
        },
      },
    ],
  },
  levels: [
    {
      id: 'level-1-certificate',
      order: 1,
      domain: 'certificate_steps',
      title: {
        standard: 'Level 1: Disability Certificate & UDID Steps',
        plain: 'Step 1: Getting Your Disability Certificate & UDID',
      },
      summary: {
        standard:
          'Guide fictional applicant Meera (synthetic case) through pre-visit UDID registration, hospital Medical Board scheduling, and fixing an unexpected specialist-roster barrier.',
        plain:
          'Help fictional applicant Meera prepare for a UDID and disability certificate visit without falling into common counter traps.',
      },
      entryNodeId: 'l1-prep-checklist',
      nodes: [
        {
          id: 'l1-prep-checklist',
          title: {
            standard: 'Checkpoint 1.1: Pre-Visit Verification & Privacy Safe Prep',
            plain: 'Before You Go: Checking Requirements Safely',
          },
          prompt: {
            standard:
              'Synthetic Case (Case #SYN-104): Meera wants to apply for a UDID card and disability certificate under the configured state workflow. A local shop offers to collect her Aadhaar number, bank passbook copy, and OTP on a shared kiosk to "fast-track" the slot. What is the safest process choice?',
            plain:
              'Meera (practice case) wants a UDID card. A local shop asks for her Aadhaar number, bank copy, and OTP to "speed up" the booking. What should she do?',
          },
          barrierTag: 'Unverified Intermediary & Sensitive Data Risk',
          stateRuleHighlightField: 'certificatePortalLabel',
          verifiedRequirementSummary:
            'UDID applications run through the official Swavlamban portal or designated government facilitation centres; applicants never need to hand over OTPs or bank credentials for certificate booking.',
          userReportedSummary:
            'Applicants frequently report unauthorised agents charging extra fees while misentering disability category details.',
          hints: [
            {
              id: 'l1-n1-h1',
              text: {
                standard: 'Check whether an official portal or government facilitation desk requires sharing OTPs or bank details to book a Medical Board slot.',
                plain: 'Official portals never ask you to share an OTP with an agent just to book a slot.',
              },
            },
            {
              id: 'l1-n1-h2',
              text: {
                standard: 'Under RPwD Rules 2017, confirm the designated Medical Authority hospital and carry only the permitted document categories and acknowledgement slip.',
                plain: 'Verify the right hospital board day first and keep your own acknowledgement receipt.',
              },
            },
          ],
          options: [
            {
              id: 'verify-official-portal-prep',
              label: {
                standard: 'Use the official UDID / state facilitation channel, keep OTPs private, and verify the hospital Medical Board day first',
                plain: 'Use the official portal or govt desk, keep OTPs private, and check the hospital board day',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l1-board-roster',
              reasoning: {
                standard:
                  'Correct barrier fix: Official UDID registration generates a traceable acknowledgement number without exposing OTPs or bank credentials to third parties, and confirming hospital board days prevents wasted travel.',
                plain:
                  'Great choice! Using official channels protects OTPs and gives a real receipt number.',
              },
              evidenceSourceIds: ['udid-swavlamban-portal', 'rpwd-rules-2017', 'community-camp-counter-note'],
            },
            {
              id: 'pay-kiosk-fast-track',
              label: {
                standard: 'Share Aadhaar, bank details, and OTP with the private shop so they submit immediately',
                plain: 'Give Aadhaar, bank details, and OTP to the private shop',
              },
              points: 5,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l1-remediation-detour',
              reasoning: {
                standard:
                  'Process barrier encountered: Sharing OTPs and personal numbers creates identity risk and often leaves the applicant without their own acknowledgement slip or editable contact details.',
                plain:
                  'This caused a problem: sharing OTPs is unsafe and leaves you without your own receipt.',
              },
              evidenceSourceIds: ['udid-swavlamban-portal', 'community-camp-counter-note'],
            },
            {
              id: 'walk-in-without-check',
              label: {
                standard: 'Walk directly into any clinic without checking whether it is a notified Medical Authority',
                plain: 'Go to any nearby clinic without checking if it handles disability boards',
              },
              points: 10,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l1-remediation-detour',
              reasoning: {
                standard:
                  'Process barrier encountered: Only notified Medical Authorities under the state configuration can issue UDID-linked disability certificates.',
                plain:
                  'Only approved Medical Authority hospitals can issue UDID certificates, causing a wasted trip.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017'],
            },
          ],
        },
        {
          id: 'l1-remediation-detour',
          title: {
            standard: 'Detour 1.1b: Recovering From an Unverified Referral',
            plain: 'Fixing the Detour: Getting Back on Track',
          },
          prompt: {
            standard:
              'Meera did not receive a traceable UDID acknowledgement number and the clinic turned her away because the specialist board meets only at the notified District Hospital. How does she fix this barrier?',
            plain:
              'Meera has no receipt and the clinic cannot issue the certificate. How can she fix this?',
          },
          barrierTag: 'Missing Acknowledgement & Wrong Facility Detour',
          stateRuleHighlightField: 'medicalBoardCadence',
          verifiedRequirementSummary:
            'RPwD Rules 2017 specify applying to the notified Medical Authority in the district of residence/treatment and keeping the dated acknowledgement.',
          userReportedSummary:
            'Community notes highlight that verifying the specialist OPD day in advance avoids repeat visits.',
          hints: [
            {
              id: 'l1-detour-h1',
              text: {
                standard: 'Locate the state-notified hospital board schedule and obtain a fresh dated UDID/hospital acknowledgement.',
                plain: 'Find the approved District Hospital board day and get a dated receipt.',
              },
            },
          ],
          options: [
            {
              id: 'recover-at-facilitation-desk',
              label: {
                standard: 'Confirm the notified District Hospital board schedule and collect a dated acknowledgement receipt',
                plain: 'Check the District Hospital board schedule and get a dated receipt',
              },
              points: 15,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l1-board-roster',
              reasoning: {
                standard:
                  'Barrier resolved: Recovering via the notified hospital desk restores an auditable trail and prepares Meera for the assessment camp.',
                plain:
                  'Recovered well! Now Meera has the right hospital schedule and a dated receipt.',
              },
              evidenceSourceIds: ['rpwd-rules-2017', 'community-camp-counter-note'],
            },
            {
              id: 'abandon-acknowledgement',
              label: {
                standard: 'Skip getting an acknowledgement slip and wait informally for a verbal call',
                plain: 'Skip the receipt and wait for someone to call',
              },
              points: 5,
              outcomeKind: 'barrier_partial',
              nextNodeId: 'l1-board-roster',
              reasoning: {
                standard:
                  'Partial step: Without a dated receipt, tracking the 1-month assessment timeline under RPwD Rules becomes difficult.',
                plain:
                  'Without a dated receipt, it is hard to prove when you applied.',
              },
              evidenceSourceIds: ['rpwd-rules-2017'],
            },
          ],
        },
        {
          id: 'l1-board-roster',
          title: {
            standard: 'Checkpoint 1.2: Medical Board Verification & Timeline Check',
            plain: 'At the Medical Board: Timing & Records',
          },
          prompt: {
            standard:
              'At the notified hospital board, the clerk says the assessment file may take weeks and offers no receipt for the medical assessment attendance. What should Meera do?',
            plain:
              'After the hospital checkup, the clerk says the file may take weeks and gives no attendance slip. What is best?',
          },
          barrierTag: 'Unrecorded Assessment Attendance',
          stateRuleHighlightField: 'medicalBoardCadence',
          verifiedRequirementSummary:
            'Under RPwD Rules 2017 (Rule 18), the Medical Authority is expected to issue the certificate or communicate reasons within one month of application.',
          userReportedSummary:
            'Applicants note that keeping a stamped attendance slip or UDID diary number helps resolve portal sync delays later.',
          hints: [
            {
              id: 'l1-n2-h1',
              text: {
                standard: 'Ask for the application/diary reference or stamped attendance slip so the 1-month statutory benchmark is traceable.',
                plain: 'Ask for a stamped slip or reference number showing you attended the checkup.',
              },
            },
          ],
          options: [
            {
              id: 'request-stamped-diary-ref',
              label: {
                standard: 'Politely request a stamped attendance / diary reference and note the 1-month RPwD Rules benchmark',
                plain: 'Ask for a stamped reference slip and note the 1-month timeline',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l1-complete',
              reasoning: {
                standard:
                  'Strong preparation: Having a stamped diary reference links the physical exam to the portal record and anchors the statutory 1-month review window.',
                plain:
                  'Smart move! A stamped slip makes follow-up much easier if the website updates slowly.',
              },
              evidenceSourceIds: ['rpwd-rules-2017', 'community-portal-status-lag'],
            },
            {
              id: 'leave-without-reference',
              label: {
                standard: 'Leave without noting any reference number or assessment date',
                plain: 'Leave without any reference number or date',
              },
              points: 10,
              outcomeKind: 'barrier_partial',
              nextNodeId: 'l1-complete',
              reasoning: {
                standard:
                  'Missed safeguard: Leaving without an assessment date or diary reference makes follow-up harder if portal status lags behind.',
                plain:
                  'Without a date or slip, following up on delays becomes harder later.',
              },
              evidenceSourceIds: ['community-portal-status-lag'],
            },
          ],
        },
        {
          id: 'l1-complete',
          isTerminal: true,
          title: {
            standard: 'Level 1 Complete: Certificate Readiness Secured',
            plain: 'Step 1 Complete: Certificate Prep Done',
          },
          prompt: {
            standard:
              'You completed the certificate and UDID preparation stage. Next, Level 2 examines physical and communication accessibility barriers at the assessment centre.',
            plain:
              'Step 1 is done! Next, Step 2 looks at asking for accessibility support at the centre.',
          },
        },
      ],
    },
    {
      id: 'level-2-accommodations',
      order: 2,
      domain: 'accessibility_accommodations',
      title: {
        standard: 'Level 2: Accessibility Accommodations',
        plain: 'Step 2: Asking for Access & Support',
      },
      summary: {
        standard:
          'Navigate physical, sensory, and communication barriers for synthetic applicant Aarav at an assessment counter and assert reasonable accommodations.',
        plain:
          'Help synthetic applicant Aarav request ramps, interpreters, or accessible forms when a counter is hard to use.',
      },
      entryNodeId: 'l2-counter-access',
      nodes: [
        {
          id: 'l2-counter-access',
          title: {
            standard: 'Checkpoint 2.1: Second-Floor Counter & Missing Ramp',
            plain: 'Barrier: Stairs Only to Verification Room',
          },
          prompt: {
            standard:
              'Synthetic Case (Case #SYN-208): Aarav arrives for verification, but the desk is on the second floor with a broken lift and steep stairs. A guard says "everyone climbs up." What process fix applies?',
            plain:
              'The verification room is upstairs with a broken lift. A guard says everyone has to climb. What should Aarav do?',
          },
          barrierTag: 'Physical Infrastructure Barrier',
          stateRuleHighlightField: 'accommodationContactWindow',
          verifiedRequirementSummary:
            'RPwD Act 2016 (Sections 40 & 44) mandates barrier-free access and reasonable accommodation in public buildings and service counters.',
          userReportedSummary:
            'Applicants report that contacting the Medical Superintendent or Nodal Officer often triggers ground-floor verification.',
          hints: [
            {
              id: 'l2-n1-h1',
              text: {
                standard: 'Request a ground-floor temporary desk or mobile verification from the Nodal Officer / Medical Superintendent.',
                plain: 'Ask the officer in charge for a ground-floor counter instead of climbing unsafe stairs.',
              },
            },
          ],
          options: [
            {
              id: 'request-ground-floor-accommodation',
              label: {
                standard: 'Ask the Nodal Officer / Helpdesk for a ground-floor verification arrangement citing RPwD accessibility norms',
                plain: 'Ask the officer in charge for a ground-floor desk',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l2-communication-access',
              reasoning: {
                standard:
                  'Barrier fixed: Escalating politely to the Nodal Officer with an accommodation request creates an accessible ground-floor alternative without unsafe physical strain.',
                plain:
                  'Well done! Asking the Nodal Officer gets a safe ground-floor arrangement.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'delhi-social-welfare-rule'],
            },
            {
              id: 'accept-stairs-barrier',
              label: {
                standard: 'Give up on the appointment and return home without logging the barrier',
                plain: 'Leave without telling anyone about the broken lift',
              },
              points: 5,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l2-accommodation-detour',
              reasoning: {
                standard:
                  'Unresolved barrier: Leaving without logging the inaccessible counter forfeits the slot and leaves the barrier undocumented.',
                plain:
                  'Leaving without reporting means you lose your slot and nothing gets fixed.',
              },
              evidenceSourceIds: ['rpwd-act-2016'],
            },
          ],
        },
        {
          id: 'l2-accommodation-detour',
          title: {
            standard: 'Detour 2.1b: Logging an Access Barrier for Rescheduling',
            plain: 'Fixing the Detour: Logging the Access Issue',
          },
          prompt: {
            standard:
              'Before leaving the campus, how can Aarav preserve his appointment priority and record the inaccessible counter?',
            plain:
              'How can Aarav protect his appointment and report the broken lift before leaving?',
          },
          barrierTag: 'Unlogged Slot Loss',
          stateRuleHighlightField: 'accommodationContactWindow',
          verifiedRequirementSummary:
            'Logging a written accommodation request with the facility head preserves an evidence trail under RPwD Act accessibility obligations.',
          userReportedSummary:
            'Citizens note that getting a brief stamped receipt of the access complaint prevents being marked "absent."',
          hints: [
            {
              id: 'l2-detour-h1',
              text: {
                standard: 'Submit a short non-PII written note to the facilitation desk requesting an accessible ground-floor slot.',
                plain: 'Leave a short written note at the helpdesk asking for a ground-floor slot.',
              },
            },
          ],
          options: [
            {
              id: 'file-written-reschedule-note',
              label: {
                standard: 'Submit a dated accommodation note at the helpdesk requesting a ground-floor slot so you are not marked absent',
                plain: 'Give a dated note at the helpdesk asking for a ground-floor slot',
              },
              points: 15,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l2-communication-access',
              reasoning: {
                standard:
                  'Recovered well: A dated request protects against an automatic "no-show" closure and documents the facility barrier.',
                plain:
                  'Good fix! A dated note stops the office from marking you absent.',
              },
              evidenceSourceIds: ['rpwd-act-2016'],
            },
            {
              id: 'leave-verbal-remark-only',
              label: {
                standard: 'Mention it verbally to the guard without a dated helpdesk note',
                plain: 'Tell the guard verbally and leave without a written note',
              },
              points: 5,
              outcomeKind: 'barrier_partial',
              nextNodeId: 'l2-communication-access',
              reasoning: {
                standard:
                  'Partial step: Verbal remarks at the gate are rarely logged, leaving no proof that an accessible counter was requested.',
                plain:
                  'Telling only the guard leaves no written proof that you asked for access help.',
              },
              evidenceSourceIds: ['rpwd-act-2016'],
            },
          ],
        },
        {
          id: 'l2-communication-access',
          title: {
            standard: 'Checkpoint 2.2: Communication & Form Format Support',
            plain: 'Clear Communication & Readable Forms',
          },
          prompt: {
            standard:
              'Next, a companion needs large-print instructions or a sign-language / scribe option at the consent desk. What is the appropriate step?',
            plain:
              'An applicant needs large-print instructions or a scribe/interpreter at the desk. What should happen?',
          },
          barrierTag: 'Information & Communication Barrier',
          stateRuleHighlightField: 'accommodationContactWindow',
          verifiedRequirementSummary:
            'RPwD Act Section 42 & 44 promote accessible formats, assistive support, and clear explanations without forcing unnecessary disclosure.',
          userReportedSummary:
            'Carrying a brief pre-written communication preference note speeds up counter coordination.',
          hints: [
            {
              id: 'l2-n2-h1',
              text: {
                standard: 'Request large-print/read-aloud assistance or permitted companion/scribe support and confirm key terms before signing.',
                plain: 'Ask for large print or read-aloud help so every form line is clear before signing.',
              },
            },
          ],
          options: [
            {
              id: 'request-accessible-format-support',
              label: {
                standard: 'Request read-aloud / large-print / interpreter support and verify form entries before final consent',
                plain: 'Ask for large-print or read-aloud support and check entries before signing',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l2-complete',
              reasoning: {
                standard:
                  'Strong advocacy: Requesting accessible communication formats ensures informed consent and catches clerical errors before submission.',
                plain:
                  'Great job! Checking the form in an accessible format prevents clerical mistakes.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'karnataka-seva-sindhu-rule'],
            },
            {
              id: 'sign-unread-form',
              label: {
                standard: 'Sign a small-print form blindly without having the entries read or explained',
                plain: 'Sign the form quickly without checking what is written',
              },
              points: 10,
              outcomeKind: 'barrier_partial',
              nextNodeId: 'l2-complete',
              reasoning: {
                standard:
                  'Risk of clerical barrier: Signing unverified entries often leads to spelling or category mismatches that take months to correct.',
                plain:
                  'Signing without checking can cause name or category errors that delay benefits.',
              },
              evidenceSourceIds: ['rpwd-act-2016'],
            },
          ],
        },
        {
          id: 'l2-complete',
          isTerminal: true,
          title: {
            standard: 'Level 2 Complete: Accessibility Accommodations Practised',
            plain: 'Step 2 Complete: Access Rights Practised',
          },
          prompt: {
            standard:
              'You navigated both physical and communication access barriers. Proceed to Level 3 to handle application status delays safely.',
            plain:
              'Step 2 is complete! Next, Step 3 covers checking delayed application statuses.',
          },
        },
      ],
    },
    {
      id: 'level-3-status',
      order: 3,
      domain: 'application_status',
      title: {
        standard: 'Level 3: Application Status & Follow-up',
        plain: 'Step 3: Checking Application Status & Delays',
      },
      summary: {
        standard:
          'Diagnose why a synthetic pension/benefit status is stuck after assessment, without sharing bank account numbers or live portal credentials.',
        plain:
          'Find out why a practice application is stuck and how to follow up safely without sharing bank numbers.',
      },
      entryNodeId: 'l3-status-lag',
      nodes: [
        {
          id: 'l3-status-lag',
          title: {
            standard: 'Checkpoint 3.1: Portal Stuck on "Under CMO Review"',
            plain: 'Status Stuck After Checkup',
          },
          prompt: {
            standard:
              'Synthetic Case (Case #SYN-315): Six weeks after the hospital assessment, the synthetic status tracker still says "Under CMO Review." Remember: this simulator does not show live government status. What is the best follow-up move?',
            plain:
              'Six weeks after the checkup, the status still says "Under Review." What is the best next step?',
          },
          barrierTag: 'Portal Sync Lag vs Statutory Timeline',
          stateRuleHighlightField: 'statusEscalationChannel',
          verifiedRequirementSummary:
            'RPwD Rules 2017 set a 1-month target for Medical Authority action; state escalation channels handle verification delays.',
          userReportedSummary:
            'Applicants report that carrying the stamped diary slip to the District Welfare / CMO desk often clears unsynced batch uploads.',
          hints: [
            {
              id: 'l3-n1-h1',
              text: {
                standard: 'Compare the stamped assessment date against the 1-month benchmark and escalate via the configured state welfare / CMO desk.',
                plain: 'Use your stamped checkup date and contact the District Welfare or CMO desk.',
              },
            },
          ],
          options: [
            {
              id: 'structured-status-followup',
              label: {
                standard: 'Follow up with the configured state escalation desk using the synthetic application reference and assessment date',
                plain: 'Contact the District Welfare / CMO desk with your receipt number and checkup date',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l3-dbt-check',
              reasoning: {
                standard:
                  'Effective follow-up: Presenting the dated assessment slip to the designated district officer targets the exact sync bottleneck.',
                plain:
                  'Great step! Showing your dated slip helps the office find and push the pending file.',
              },
              evidenceSourceIds: ['rpwd-rules-2017', 'up-divyangjan-rule', 'community-portal-status-lag'],
            },
            {
              id: 'reapply-duplicate',
              label: {
                standard: 'Submit a brand-new duplicate application immediately without checking the pending file',
                plain: 'Submit a second new application right away',
              },
              points: 5,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l3-dbt-check',
              reasoning: {
                standard:
                  'Barrier risk: Duplicate applications frequently trigger automated de-duplication holds, lengthening the delay.',
                plain:
                  'Sending a duplicate application often causes automatic holds and extra delays.',
              },
              evidenceSourceIds: ['udid-swavlamban-portal', 'community-portal-status-lag'],
            },
          ],
        },
        {
          id: 'l3-dbt-check',
          title: {
            standard: 'Checkpoint 3.2: Conceptual Benefit-Linkage Check (No Bank Data)',
            plain: 'Checking Benefit Readiness Safely',
          },
          prompt: {
            standard:
              'A status message mentions "Payment routing verification pending." Without typing any bank account number, IFSC, or Aadhaar here, how should an applicant verify readiness officially?',
            plain:
              'The notice mentions a payment routing check. How should you verify it safely without sharing details on unofficial sites?',
          },
          barrierTag: 'Unverified Financial Helper Trap',
          stateRuleHighlightField: 'statusEscalationChannel',
          verifiedRequirementSummary:
            'Benefit-account verification must happen only through official bank branches or verified government portals—never via third-party simulators or chat links.',
          userReportedSummary:
            'Users warn against unofficial "DBT check" websites that ask for Aadhaar or bank numbers.',
          hints: [
            {
              id: 'l3-n2-h1',
              text: {
                standard: 'Verify seeding/routing directly with the bank branch or official government portal, never inside unofficial websites.',
                plain: 'Check directly at your bank branch or official govt portal—never type bank details into third-party tools.',
              },
            },
          ],
          options: [
            {
              id: 'verify-at-official-bank-branch',
              label: {
                standard: 'Check routing status directly with the official bank branch / govt portal and keep all numbers out of third-party tools',
                plain: 'Check directly at the bank branch or official portal and keep numbers private',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l3-complete',
              reasoning: {
                standard:
                  'Privacy-safe verification: Checking directly with the bank or official portal resolves routing holds while keeping sensitive financial data protected.',
                plain:
                  'Safe and smart! Only your bank or official govt portal should ever check account status.',
              },
              evidenceSourceIds: ['delhi-social-welfare-rule', 'up-divyangjan-rule'],
            },
            {
              id: 'enter-bank-on-unofficial-checker',
              label: {
                standard: 'Type bank account and Aadhaar numbers into a social-media "instant status checker" link',
                plain: 'Enter bank and Aadhaar numbers into a social-media link',
              },
              points: 0,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l3-complete',
              reasoning: {
                standard:
                  'Critical safety barrier: Unofficial links collecting Aadhaar or bank numbers expose citizens to fraud without providing real status.',
                plain:
                  'Never do this—unofficial links cannot check govt status and risk financial fraud.',
              },
              evidenceSourceIds: ['udid-swavlamban-portal'],
            },
          ],
        },
        {
          id: 'l3-complete',
          isTerminal: true,
          title: {
            standard: 'Level 3 Complete: Status Troubleshooting Finished',
            plain: 'Step 3 Complete: Status Checks Done',
          },
          prompt: {
            standard:
              'You completed status follow-up diagnostics safely. Continue to Level 4 to prepare an appeal when a barrier or rejection occurs.',
            plain:
              'Step 3 is finished! Next, Step 4 shows how to prepare an appeal.',
          },
        },
      ],
    },
    {
      id: 'level-4-appeal',
      order: 4,
      domain: 'appeal_preparation',
      title: {
        standard: 'Level 4: Appeal & Redressal Preparation',
        plain: 'Step 4: Preparing an Appeal',
      },
      summary: {
        standard:
          'Review a synthetic rejection/reduction notice, identify missing statutory reason codes, and organize a non-sensitive appeal checklist.',
        plain:
          'Spot missing reasons in a practice rejection letter and organize what you need for an appeal.',
      },
      entryNodeId: 'l4-spot-notice-gap',
      nodes: [
        {
          id: 'l4-spot-notice-gap',
          title: {
            standard: 'Checkpoint 4.1: Incomplete Rejection / Reduction Notice',
            plain: 'Checking a Rejection Notice for Missing Reasons',
          },
          prompt: {
            standard:
              'Synthetic Case (Case #SYN-422): Meera receives a brief one-line rejection stating "Not eligible" with no medical assessment reason, percentage breakdown, or appellate officer address. What barrier is present?',
            plain:
              'A practice notice just says "Not eligible" without explaining why or where to appeal. What is missing?',
          },
          barrierTag: 'Missing Reasoned Order & Appellate Details',
          stateRuleHighlightField: 'statusEscalationChannel',
          verifiedRequirementSummary:
            'Under RPwD Act Section 59 and RPwD Rules 2017 (Rule 19–20), rejections must be communicated in writing with reasons and information on the right to apply for review/appeal.',
          userReportedSummary:
            'Applicants report receiving one-line SMS rejections without the underlying Medical Authority order.',
          hints: [
            {
              id: 'l4-n1-h1',
              text: {
                standard: 'Request the written reasoned order from the Medical Authority before or alongside filing a review/appeal.',
                plain: 'Ask for the full written reason from the Medical Authority so you know what to challenge.',
              },
            },
          ],
          options: [
            {
              id: 'request-reasoned-order-and-appeal-route',
              label: {
                standard: 'Request the written reasoned Medical Authority order and note the State appellate / Commissioner pathway',
                plain: 'Ask for the full written reason and check the official appeal office',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l4-evidence-bundle',
              reasoning: {
                standard:
                  'Correct statutory preparation: RPwD Rules require written reasons and provide a defined reassessment/appeal channel.',
                plain:
                  'Right move! Having the written reason lets you address the exact issue in an appeal.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017'],
            },
            {
              id: 'accept-one-line-sms-as-final',
              label: {
                standard: 'Treat the one-line message as a permanent legal bar and stop pursuing review',
                plain: 'Assume the short message is final and give up',
              },
              points: 5,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l4-evidence-bundle',
              reasoning: {
                standard:
                  'Missed right of review: An unreasoned rejection notice can be challenged through statutory review/reassessment procedures.',
                plain:
                  'A short message without reasons is not the end—you have the right to ask for a review.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017'],
            },
          ],
        },
        {
          id: 'l4-evidence-bundle',
          title: {
            standard: 'Checkpoint 4.2: Building a Safe, Traceable Appeal Checklist',
            plain: 'Packing Your Appeal Checklist',
          },
          prompt: {
            standard:
              'When preparing an appeal summary (such as for a Medical Authority review or State Commissioner representation), which approach best balances completeness and privacy?',
            plain:
              'What is the best way to organize your appeal notes safely?',
          },
          barrierTag: 'Disorganized or Overshared Appeal Packet',
          stateRuleHighlightField: 'statusEscalationChannel',
          verifiedRequirementSummary:
            'State rules specify attaching the application reference, copy of the contested communication, and relevant clinical/barrier summary directly to the designated authority—never publishing personal records online.',
          userReportedSummary:
            'Clear chronological timelines with dates and docket numbers help appellate offices resolve delays faster.',
          hints: [
            {
              id: 'l4-n2-h1',
              text: {
                standard: 'List dates, docket references, and specific procedural gaps chronologically while keeping sensitive numbers out of public drafts.',
                plain: 'Write a simple date-by-date timeline with your receipt numbers, without posting private numbers online.',
              },
            },
          ],
          options: [
            {
              id: 'chronological-non-pii-appeal-checklist',
              label: {
                standard: 'Organize a chronological timeline of dates, receipt numbers, and process gaps to submit only to the official appellate desk',
                plain: 'Make a date-by-date timeline with receipt numbers for the official appeal office only',
              },
              points: 25,
              outcomeKind: 'barrier_fixed',
              nextNodeId: 'l4-complete',
              reasoning: {
                standard:
                  'Complete appeal readiness: A chronological barrier timeline with official citations keeps the case clear and avoids unnecessary exposure of sensitive data.',
                plain:
                  'Excellent! A clear date-by-date timeline helps the appeal officer act quickly.',
              },
              evidenceSourceIds: ['rpwd-act-2016', 'rpwd-rules-2017', 'karnataka-seva-sindhu-rule'],
            },
            {
              id: 'post-documents-publicly',
              label: {
                standard: 'Upload Aadhaar, bank passbooks, and medical records onto public forums hoping for faster action',
                plain: 'Post Aadhaar, bank, and medical papers publicly online',
              },
              points: 0,
              outcomeKind: 'barrier_hit',
              nextNodeId: 'l4-complete',
              reasoning: {
                standard:
                  'Privacy hazard: Publicly posting Aadhaar, bank, or clinical records compromises safety and does not replace a formal appellate filing.',
                plain:
                  'Posting private papers publicly puts your data at risk and does not file an official appeal.',
              },
              evidenceSourceIds: ['rpwd-act-2016'],
            },
          ],
        },
        {
          id: 'l4-complete',
          isTerminal: true,
          title: {
            standard: 'Level 4 Complete: Full Journey Practice Finished',
            plain: 'Step 4 Complete: Full Practice Finished',
          },
          prompt: {
            standard:
              'You completed all four journey levels! Review your barrier log, official source provenance, and non-competitive learning summary below.',
            plain:
              'You finished all four steps! Look over the barriers you spotted and the official links below.',
          },
        },
      ],
    },
  ],
};
