/**
 * @file outbreakSimulatorScenarios.js
 * @description Synthetic, anonymised, and non-clinical scenario pack for the
 * Public Health Outbreak Information Simulator: Separate Signal from Rumour (#3540).
 * All districts, wards, case counts, and forwarded messages are strictly fictional.
 */

import {
  OUTBREAK_SIM_SCHEMA_VERSION,
  SIMULATOR_MODES,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './outbreakSimulatorSchema.js';

export const OUTBREAK_SIM_DATA_VERSION = '2026.12.1';

export const OUTBREAK_SIM_SOURCES = Object.freeze({
  'SRC-IDSP-BULLETIN-2026': {
    id: 'SRC-IDSP-BULLETIN-2026',
    title: 'Integrated Disease Surveillance Programme (IDSP) Weekly Verification Protocol',
    authorityName: 'National Centre for Disease Control (NCDC) / IDSP',
    jurisdiction: 'India (Central Public Health Surveillance)',
    effectiveDate: '2026-09-15',
    reviewedAt: '2026-11-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://idsp.mohfw.gov.in/',
    summary: {
      standard:
        'Explains how district surveillance units validate anonymised fever and gastroenteritis clusters before issuing public advisories.',
      plain:
        'Shows how local health teams check anonymous case numbers before sending out an official warning.',
    },
  },
  'SRC-MOHFW-RISKCOM-2026': {
    id: 'SRC-MOHFW-RISKCOM-2026',
    title: 'MoHFW Risk Communication & Community Engagement (RCCE) Field Guide',
    authorityName: 'Ministry of Health and Family Welfare (MoHFW)',
    jurisdiction: 'India (Central Health Communication)',
    effectiveDate: '2026-08-01',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.mohfw.gov.in/',
    summary: {
      standard:
        'Guidance on communicating preliminary findings honestly, separating verified guidance from rumours, and avoiding non-clinical overreach.',
      plain:
        'Teaches how to share honest health updates, stop rumours calmly, and tell people to ask a doctor for medical advice.',
    },
  },
  'SRC-NCDC-VECTOR-2026': {
    id: 'SRC-NCDC-VECTOR-2026',
    title: 'NCDC Seasonal Fever & Vector Surveillance Public Advisory Standards',
    authorityName: 'National Centre for Disease Control (NCDC)',
    jurisdiction: 'India (National Technical Reference)',
    effectiveDate: '2026-10-05',
    reviewedAt: '2026-12-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://ncdc.mohfw.gov.in/',
    summary: {
      standard:
        'Details how suspected clusters are reported with sample-size context and why public bulletins never prescribe individual medicines.',
      plain:
        'Explains why official updates share test context clearly and never tell anyone which medicine or dose to take.',
    },
  },
  'SRC-STATE-HELPLINE-2026': {
    id: 'SRC-STATE-HELPLINE-2026',
    title: 'State Health Helpline 104 & District Epidemiologist Referral Directory Standard',
    authorityName: 'State Directorate of Health & Family Welfare',
    jurisdiction: 'Uttar Pradesh (Illustrative State Public Health Context)',
    effectiveDate: '2026-10-12',
    reviewedAt: '2026-11-28',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://upnrhm.gov.in/',
    summary: {
      standard:
        'Specifies public helpline routing (104 / local PHC) for clinical evaluation while keeping community updates anonymised.',
      plain:
        'Directs anyone who feels unwell to a doctor or the 104 helpline instead of guessing from online posts.',
    },
  },
  'SRC-IDSP-ARCHIVE-2023': {
    id: 'SRC-IDSP-ARCHIVE-2023',
    title: 'Archived 2023 Monsoon Containment Circular (Superseded)',
    authorityName: 'Regional Health Information Cell (Archived Copy)',
    jurisdiction: 'District Archive (Older Advisory)',
    effectiveDate: '2023-07-01',
    reviewedAt: '2023-07-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://idsp.mohfw.gov.in/',
    summary: {
      standard:
        'Older 2023 circular retained to demonstrate stale-source flagging when superseded dates conflict with current 2026 bulletins.',
      plain:
        'An old 2023 notice marked stale so players learn to check the date before sharing.',
    },
  },
  'SRC-FORWARDED-VOICE-NOTE': {
    id: 'SRC-FORWARDED-VOICE-NOTE',
    title: 'Unverified Social Media Forward & Anonymous Voice Note',
    authorityName: 'Unattributed Messaging Forward (Not Verified)',
    jurisdiction: 'Unverified Social Channel',
    effectiveDate: '2026-12-10',
    reviewedAt: '2026-12-12',
    sourceType: SOURCE_TYPES.UNVERIFIED_RUMOUR,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary: {
      standard:
        'Fictional unverified rumour claiming hidden hospitalisations and an unapproved home remedy; flagged as unverified.',
      plain:
        'A fake forwarded voice note with scary claims and a home cure. Always flagged as unverified.',
    },
  },
});

export const OUTBREAK_SIM_ASSUMPTIONS = Object.freeze([
  {
    id: 'ASM-SYNTHETIC-FEED',
    parameter: {
      standard: 'Anonymised Signal Feed',
      plain: 'Fake Anonymous Reports',
    },
    assumedValue: '100% synthetic & aggregate',
    unit: 'no personal records',
    rationale: {
      standard:
        'All case counts, ward labels, and forwards are fictional aggregates designed to teach verification without real patient data.',
      plain:
        'Every number and message is made up for practice. No real patient names or IDs exist here.',
    },
    isForecast: false,
    medicalAdvice: false,
  },
  {
    id: 'ASM-NON-CLINICAL',
    parameter: {
      standard: 'Non-Clinical Communication Boundary',
      plain: 'No Medical Advice Rule',
    },
    assumedValue: '0 diagnoses or prescriptions',
    unit: 'educational scope',
    rationale: {
      standard:
        'Decisions teach how to verify sources and explain uncertainty; clinical diagnosis, triage, or medication belongs strictly to qualified clinicians.',
      plain:
        'This game teaches how to check news and rumours. Only a doctor or nurse can check symptoms or suggest medicine.',
    },
    isForecast: false,
    medicalAdvice: false,
  },
  {
    id: 'ASM-STALE-WINDOW',
    parameter: {
      standard: 'Source Freshness Threshold',
      plain: 'Old-Notice Warning Limit',
    },
    assumedValue: '180 days',
    unit: 'days since review',
    rationale: {
      standard:
        'Any official advisory older than 180 days since review is visibly flagged as stale so outdated circulars are not confused with active guidance.',
      plain:
        'Health notices older than 180 days show a warning sign so old rules are not treated as today’s advice.',
    },
    isForecast: false,
    medicalAdvice: false,
  },
  {
    id: 'ASM-UNTIMED-LEARNING',
    parameter: {
      standard: 'Untimed Non-Competitive Scoring',
      plain: 'No Timer & No Ranking',
    },
    assumedValue: '0–100 educational index',
    unit: '5 communication skills',
    rationale: {
      standard:
        'Scores reflect communication trade-offs in a fictional drill and never infer personal risk, legal eligibility, credibility, or entitlement.',
      plain:
        'Your score only helps you practice checking facts. There is no clock and it never judges you in real life.',
    },
    isForecast: false,
    medicalAdvice: false,
  },
]);

export const OUTBREAK_SIM_SCENARIOS = Object.freeze({
  'DISTRICT-NANDIPUR-01': {
    id: 'DISTRICT-NANDIPUR-01',
    availability: 'available',
    synthetic: true,
    nonClinical: true,
    title: {
      standard: 'Nandipur Ward Anonymised Fever & Water Cluster (Fictional)',
      plain: 'Nandipur Ward Practice Drill: Fever Rumour vs Health Update (Fictional)',
      i18nKey: 'outbreakSim.scenario.nandipur.title',
    },
    jurisdiction: 'Nandipur Fictional Civic Health Ward (Illustrative District Drill)',
    effectiveDate: '2026-12-01',
    districtProfile: {
      populationBand: 'Approx. 42,000 residents (synthetic ward)',
      reportingUnits: '2 Primary Health Centres + 1 District Surveillance Desk',
      dominantChannel: 'Community messaging groups & local noticeboards',
    },
    summary: {
      standard:
        'A viral voice note claims 300 hidden hospitalisations near an overhead water tank in fictional Nandipur Ward while the district unit awaits lab results for 14 anonymised fever reports.',
      plain:
        'A scary voice note says 300 people are secretly in hospital in fake Nandipur Ward, while the local clinic is checking 14 anonymous fever reports.',
      i18nKey: 'outbreakSim.scenario.nandipur.summary',
    },
    baselineMetrics: {
      sourceVerification: 55,
      uncertaintyClarity: 50,
      rumourContainment: 45,
      publicTrust: 55,
      nonClinicalSafety: 70,
    },
    verifiedSourceIds: [
      'SRC-IDSP-BULLETIN-2026',
      'SRC-MOHFW-RISKCOM-2026',
      'SRC-STATE-HELPLINE-2026',
    ],
  },
  'DISTRICT-KAVERI-02': {
    id: 'DISTRICT-KAVERI-02',
    availability: 'available',
    synthetic: true,
    nonClinical: true,
    title: {
      standard: 'Kaveri Nagar Post-Monsoon Vector Advisory Drill (Fictional)',
      plain: 'Kaveri Nagar Practice Drill: Monsoon Mosquito Rumour Check (Fictional)',
      i18nKey: 'outbreakSim.scenario.kaveri.title',
    },
    jurisdiction: 'Kaveri Nagar Fictional Municipal Zone (Illustrative Drill)',
    effectiveDate: '2026-12-05',
    districtProfile: {
      populationBand: 'Approx. 65,000 residents (synthetic municipal zone)',
      reportingUnits: '3 Urban Health & Wellness Centres (anonymised tallies)',
      dominantChannel: 'Neighbourhood WhatsApp & printed clinic notices',
    },
    summary: {
      standard:
        'Conflicting screenshots circulate after seasonal rains in fictional Kaveri Nagar, mixing a 2023 archived circular with unverified home remedies and partial lab counts.',
      plain:
        'After heavy rain in fake Kaveri Nagar, people share mixed screenshots—one old 2023 notice and an unverified home-cure forward.',
      i18nKey: 'outbreakSim.scenario.kaveri.summary',
    },
    baselineMetrics: {
      sourceVerification: 60,
      uncertaintyClarity: 55,
      rumourContainment: 50,
      publicTrust: 50,
      nonClinicalSafety: 65,
    },
    verifiedSourceIds: [
      'SRC-IDSP-BULLETIN-2026',
      'SRC-NCDC-VECTOR-2026',
      'SRC-MOHFW-RISKCOM-2026',
    ],
  },
  'DISTRICT-PENDING-03': {
    id: 'DISTRICT-PENDING-03',
    availability: 'unavailable',
    synthetic: true,
    nonClinical: true,
    title: {
      standard: 'Suryapur District Bulletin Drill (Unavailable — Pending Source Review)',
      plain: 'Suryapur Practice Scenario (Currently Unavailable)',
    },
    unavailableReason: {
      standard:
        'Official jurisdiction metadata and dated source review for this fictional scenario are still pending verification. Rather than fabricating unverified guidance, this scenario is marked unavailable.',
      plain:
        'This practice scenario is paused because its official source dates are still being checked. We never guess missing health rules.',
    },
  },
});

export const OUTBREAK_SIM_LEVELS = Object.freeze([
  {
    id: 'stage-1-rumour-triage',
    order: 1,
    domain: 'rumour_triage',
    title: {
      standard: 'Stage 1: Separate Anonymised Signal from Viral Rumour',
      plain: 'Step 1: Tell Real Anonymous Updates Apart from Rumours',
    },
    objective: {
      standard:
        'Inspect incoming community forwards alongside anonymised clinic aggregates without amplifying unverified claims or exposing personal identities.',
      plain:
        'Compare forwarded messages with anonymous clinic counts without spreading panic or sharing anyone’s private details.',
    },
    entryNodeId: 's1-voice-note-triage',
    nodes: [
      {
        id: 's1-voice-note-triage',
        title: {
          standard: 'Decision 1.1: Unverified Voice Note vs Anonymised Cluster Tally',
          plain: 'Choice 1.1: Scary Voice Note vs Anonymous Clinic Count',
        },
        prompt: {
          standard:
            'A widely forwarded voice note claims 300 people were secretly admitted overnight, while the district bulletin lists 14 anonymised fever consultations under routine check. How do you respond first?',
          plain:
            'A voice note says 300 people are secretly in hospital, while the clinic’s anonymous update lists 14 routine fever checks. What should you do first?',
        },
        feedItems: [
          {
            id: 'FEED-1A',
            anonymisedId: 'FWD-UNAUTH-77',
            signalType: 'unverified_rumour',
            reportedDate: '2026-12-10',
            channel: 'Forwarded voice note (no named issuer)',
            sourceId: 'SRC-FORWARDED-VOICE-NOTE',
            excerpt: {
              standard:
                '"300 patients hidden in Ward-07 overnight! Avoid tap water completely and buy herbal drops from the corner stall!"',
              plain:
                '"300 patients hidden overnight! Stop using tap water and buy special herbal drops right away!"',
            },
          },
          {
            id: 'FEED-1B',
            anonymisedId: 'IDSP-AGG-W07-14',
            signalType: 'anonymised_signal',
            reportedDate: '2026-12-11',
            channel: 'District Surveillance Preliminary Aggregate',
            sourceId: 'SRC-IDSP-BULLETIN-2026',
            excerpt: {
              standard:
                '14 anonymised outpatient fever/GI reports logged across 2 PHCs (age bands only, zero patient names); water-quality sampling initiated.',
              plain:
                '14 anonymous fever and stomach reports logged at 2 local clinics (no names). Water samples have been sent for testing.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s1-1',
            text: {
              standard:
                'Check whether an item names a verifiable public authority, publication date, and anonymised source before repeating numbers.',
              plain:
                'Look for an official health office name and date. Unattributed voice notes with dramatic numbers are red flags.',
            },
          },
        ],
        preferredOptionId: 'opt-s1-verify-and-label',
        preferredEvidenceSummary: {
          standard:
            'IDSP surveillance protocol verifies aggregate anonymised counts against reporting health units and labels unattributed forwards as unverified rather than repeating unconfirmed totals.',
          plain:
            'Health teams check anonymous clinic counts first and clearly mark nameless forwards as unverified so panic does not spread.',
        },
        options: [
          {
            id: 'opt-s1-verify-and-label',
            label: {
              standard:
                'Flag the voice note as unverified, share the dated anonymised PHC tally (14 reports under review), and wait for official water-test updates.',
              plain:
                'Mark the voice note as unverified, share only the dated anonymous count (14 reports being checked), and wait for test news.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 12,
              uncertaintyClarity: 8,
              rumourContainment: 14,
              publicTrust: 10,
              nonClinicalSafety: 6,
            },
            reasoning: {
              standard:
                'Separating the unverified forward from the dated anonymised tally prevents rumour amplification while preserving transparency about active checks.',
              plain:
                'Marking the voice note unverified stops panic while sharing the real, anonymous count keeps people informed.',
            },
            evidenceSourceIds: ['SRC-IDSP-BULLETIN-2026', 'SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: 's1-anonymised-count-check',
          },
          {
            id: 'opt-s1-repost-warning',
            label: {
              standard:
                'Forward the "300 hidden admissions" alert with "share just in case" so residents stay cautious.',
              plain:
                'Forward the "300 hidden patients" message with "share just in case" to warn neighbours.',
            },
            points: 5,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -10,
              uncertaintyClarity: -6,
              rumourContainment: -14,
              publicTrust: -10,
              nonClinicalSafety: -4,
            },
            reasoning: {
              standard:
                'Sharing unverified totals "just in case" spreads panic, boosts unproven product claims, and undermines credible surveillance channels.',
              plain:
                'Sharing an unchecked rumour "just in case" scares people and spreads false claims.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026', 'SRC-FORWARDED-VOICE-NOTE'],
            nextNodeId: 's1-anonymised-count-check',
          },
          {
            id: 'opt-s1-delete-everything',
            label: {
              standard:
                'Dismiss both the voice note and the 14-report PHC aggregate as completely nothing to monitor.',
              plain:
                'Ignore both the voice note and the clinic’s 14 anonymous reports completely.',
            },
            points: 10,
            outcomeKind: 'caution_partial_verify',
            metricDeltas: {
              sourceVerification: -4,
              uncertaintyClarity: -8,
              rumourContainment: 2,
              publicTrust: -6,
              nonClinicalSafety: 0,
            },
            reasoning: {
              standard:
                'While avoiding the rumour, ignoring legitimate anonymised surveillance reports creates an information vacuum where rumours grow faster.',
              plain:
                'Ignoring real clinic updates leaves people guessing, which makes rumours spread even faster.',
            },
            evidenceSourceIds: ['SRC-IDSP-BULLETIN-2026'],
            nextNodeId: 's1-anonymised-count-check',
          },
        ],
      },
      {
        id: 's1-anonymised-count-check',
        title: {
          standard: 'Decision 1.2: Protecting Anonymity & Avoiding Duplicate Counts',
          plain: 'Choice 1.2: Keeping People Private & Counting Correctly',
        },
        prompt: {
          standard:
            'A local group asks for a list of names, phone numbers, and Aadhaar details of the 14 reported individuals "to prove the report is real". How should you respond?',
          plain:
            'A group asks for the names, phone numbers, and Aadhaar numbers of the 14 people "to prove the count is real". What should you do?',
        },
        feedItems: [
          {
            id: 'FEED-1C',
            anonymisedId: 'CLINIC-DESK-SUMMARY-03',
            signalType: 'anonymised_signal',
            reportedDate: '2026-12-11',
            channel: 'Aggregate Line-List Summary (De-identified)',
            sourceId: 'SRC-IDSP-BULLETIN-2026',
            excerpt: {
              standard:
                'De-identified tally confirms 14 unique consultations after deduplicating 2 follow-up visits. No Aadhaar, phone, or household identifiers are published.',
              plain:
                'Clean anonymous count shows 14 separate visits after removing 2 repeat visits. Zero names, phone numbers, or Aadhaar details are shared.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s1-2',
            text: {
              standard:
                'Public health credibility comes from transparent aggregate methods and official attribution—never from exposing personal or sensitive identity data.',
              plain:
                'You never need private IDs or names to show a report is real. Official aggregate counts protect privacy.',
            },
          },
        ],
        preferredOptionId: 'opt-s1-protect-anonymity',
        preferredEvidenceSummary: {
          standard:
            'Public health bulletins publish de-identified aggregate statistics and deduplication notes; requesting or publishing Aadhaar, phone numbers, or patient names violates privacy and causes harm.',
          plain:
            'Official health updates only share anonymous group numbers and never ask for or publish names, phone numbers, or Aadhaar.',
        },
        options: [
          {
            id: 'opt-s1-protect-anonymity',
            label: {
              standard:
                'Explain that official bulletins use de-identified aggregate counts (14 unique visits) and never collect or release Aadhaar, phone numbers, or names.',
              plain:
                'Explain that real health updates use anonymous group counts and never ask for or share Aadhaar, phone numbers, or names.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 10,
              uncertaintyClarity: 6,
              rumourContainment: 8,
              publicTrust: 10,
              nonClinicalSafety: 10,
            },
            reasoning: {
              standard:
                'Explaining deduplicated aggregate reporting builds trust while upholding strict privacy and zero-PII safeguards.',
              plain:
                'Sharing how anonymous counting works builds trust and protects everyone’s privacy.',
            },
            evidenceSourceIds: ['SRC-IDSP-BULLETIN-2026', 'SRC-STATE-HELPLINE-2026'],
            nextNodeId: null,
          },
          {
            id: 'opt-s1-ask-community-ids',
            label: {
              standard:
                'Ask residents to post their clinic slips and phone numbers in the chat to cross-check the 14 count.',
              plain:
                'Ask residents to upload their clinic papers and phone numbers in the chat to verify the count.',
            },
            points: 0,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -8,
              uncertaintyClarity: -4,
              rumourContainment: -8,
              publicTrust: -14,
              nonClinicalSafety: -12,
            },
            reasoning: {
              standard:
                'Soliciting personal health slips or IDs exposes sensitive citizen data, risks stigma or scams, and does not validate surveillance data.',
              plain:
                'Asking people to share private medical papers or IDs puts their privacy and safety at risk.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-2-advisory-verification',
    order: 2,
    domain: 'advisory_verification',
    title: {
      standard: 'Stage 2: Verify Jurisdiction, Effective Date & Stale Circulars',
      plain: 'Step 2: Check Where a Notice Applies and Whether It Is Old',
    },
    objective: {
      standard:
        'Check official portal provenance, jurisdiction scope, effective dates, and visibly flag stale or mismatched circulars.',
      plain:
        'Check the place, date, and official website on health notices so old or wrong-area alerts are not mixed up.',
    },
    entryNodeId: 's2-dated-advisory-check',
    nodes: [
      {
        id: 's2-dated-advisory-check',
        title: {
          standard: 'Decision 2.1: Cropped Screenshot vs Dated Official Advisory',
          plain: 'Choice 2.1: Cropped Screenshot vs Dated Official Notice',
        },
        prompt: {
          standard:
            'A cropped image announces "All schools and markets closed for 14 days" with no state name, no effective date, and no circular number. Meanwhile, the current official MoHFW/IDSP portal shows only routine advisory guidance. What is the accurate verification step?',
          plain:
            'A cropped image says "Schools and markets closed for 14 days" with no state name or date. The official website shows no closure order. What should you check and share?',
        },
        feedItems: [
          {
            id: 'FEED-2A',
            anonymisedId: 'IMG-CROP-91',
            signalType: 'unverified_rumour',
            reportedDate: '2026-12-12',
            channel: 'Cropped social media graphic',
            sourceId: 'SRC-FORWARDED-VOICE-NOTE',
            excerpt: {
              standard:
                'Cropped banner reading "14-DAY CLOSURE ORDER" — missing issuing authority, jurisdiction, effective date, and official URL.',
              plain:
                'A cropped picture saying "14-DAY CLOSURE" with no office name, no place name, and no date.',
            },
          },
          {
            id: 'FEED-2B',
            anonymisedId: 'MOHFW-RCCE-2026-08',
            signalType: 'dated_advisory',
            reportedDate: '2026-12-12',
            channel: 'Verified Official Portal Reference',
            sourceId: 'SRC-MOHFW-RISKCOM-2026',
            excerpt: {
              standard:
                'Verified guidance requires citing issuing authority, jurisdiction, effective date, and an official https:// portal before amplifying any restriction claim.',
              plain:
                'Real health orders always show the issuing office, area, effective date, and official website link.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s2-1',
            text: {
              standard:
                'Always check the 4 provenance anchors: issuing authority, jurisdiction, effective date, and official https:// portal.',
              plain:
                'Check 4 things on every notice: who sent it, which area it covers, the start date, and an official website link.',
            },
          },
        ],
        preferredOptionId: 'opt-s2-check-four-anchors',
        preferredEvidenceSummary: {
          standard:
            'Official public advisories are traceable by authority, jurisdiction, effective date, and official portal URL; cropped graphics missing these anchors must be flagged as unverified.',
          plain:
            'Real advisories always list the office, area, date, and official website. Cropped images without them must be flagged as unverified.',
        },
        options: [
          {
            id: 'opt-s2-check-four-anchors',
            label: {
              standard:
                'Flag the cropped closure graphic as unverified for missing jurisdiction and effective date, and link directly to the dated official portal.',
              plain:
                'Mark the cropped picture as unverified because it has no place or date, and point people to the official dated website.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 14,
              uncertaintyClarity: 6,
              rumourContainment: 12,
              publicTrust: 10,
              nonClinicalSafety: 4,
            },
            reasoning: {
              standard:
                'Verifying jurisdiction, effective date, and official URL prevents out-of-context or fabricated lockdown rumours from disrupting livelihoods.',
              plain:
                'Checking the place, date, and official link stops fake closure panic.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026', 'SRC-IDSP-BULLETIN-2026'],
            nextNodeId: 's2-stale-circular-conflict',
          },
          {
            id: 'opt-s2-assume-local-closure',
            label: {
              standard:
                'Treat the cropped image as active locally until someone issues a formal denial.',
              plain:
                'Assume the cropped closure order applies locally until someone denies it.',
            },
            points: 5,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -12,
              uncertaintyClarity: -6,
              rumourContainment: -12,
              publicTrust: -10,
              nonClinicalSafety: 0,
            },
            reasoning: {
              standard:
                'Treating unverified cropped graphics as official orders shifts the burden onto authorities while spreading avoidable disruption.',
              plain:
                'Treating a nameless screenshot as an official rule causes needless confusion.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: 's2-stale-circular-conflict',
          },
        ],
      },
      {
        id: 's2-stale-circular-conflict',
        title: {
          standard: 'Decision 2.2: Resolving a Stale 2023 Circular vs Current 2026 Bulletin',
          plain: 'Choice 2.2: Old 2023 Notice vs Current 2026 Update',
        },
        prompt: {
          standard:
            'Someone shares a genuine PDF from 2023 (`SRC-IDSP-ARCHIVE-2023`, reviewed 2023-07-10) that recommends measures superseded by the 2026 IDSP/NCDC bulletin. How do you handle a real but outdated official document?',
          plain:
            'Someone shares a real government PDF from 2023, but the 2026 health update replaced those steps. How should you handle an old official notice?',
        },
        feedItems: [
          {
            id: 'FEED-2C',
            anonymisedId: 'ARC-2023-07',
            signalType: 'stale_circular',
            reportedDate: '2023-07-10',
            channel: 'Archived Regional Circular (2023)',
            sourceId: 'SRC-IDSP-ARCHIVE-2023',
            excerpt: {
              standard:
                'Effective 2023-07-01 (reviewed 2023-07-10) — exceeds 180-day freshness window and predates 2026 surveillance guidance.',
              plain:
                'Dated 2023-07-01 — over 180 days old and replaced by newer 2026 guidance.',
            },
          },
          {
            id: 'FEED-2D',
            anonymisedId: 'NCDC-2026-10',
            signalType: 'dated_advisory',
            reportedDate: '2026-12-01',
            channel: 'Current NCDC 2026 Technical Standard',
            sourceId: 'SRC-NCDC-VECTOR-2026',
            excerpt: {
              standard:
                'Effective 2026-10-05 (reviewed 2026-12-01) — active guidance specifying current district surveillance reporting.',
              plain:
                'Dated 2026-10-05 (checked 2026-12-01) — the current official rules to follow.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s2-2',
            text: {
              standard:
                'A document can be authentic in origin yet still stale and misleading if its effective date or review date has expired.',
              plain:
                'Even a real government PDF can be out of date. Always check the effective date and follow the newest active notice.',
            },
          },
        ],
        preferredOptionId: 'opt-s2-flag-stale-use-current',
        preferredEvidenceSummary: {
          standard:
            'Provenance freshness checks flag advisories older than 180 days (`STALE_SOURCE`) and prioritise the latest dated official guidance with explicit jurisdiction.',
          plain:
            'Checking dates catches old notices (`STALE_SOURCE`) so people follow the newest active 2026 official guide.',
        },
        options: [
          {
            id: 'opt-s2-flag-stale-use-current',
            label: {
              standard:
                'Visibly flag the 2023 circular as stale/superseded with its original date and cite the active 2026 NCDC/IDSP bulletin.',
              plain:
                'Put a clear "Old 2023 Notice" label on the old PDF and share the active 2026 official guide instead.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 14,
              uncertaintyClarity: 8,
              rumourContainment: 10,
              publicTrust: 10,
              nonClinicalSafety: 4,
            },
            reasoning: {
              standard:
                'Explaining why a genuine 2023 file is stale builds public literacy about effective dates instead of leaving people confused between two official-looking PDFs.',
              plain:
                'Showing the 2023 date helps people see why the newer 2026 notice is the one that counts.',
            },
            evidenceSourceIds: ['SRC-IDSP-ARCHIVE-2023', 'SRC-NCDC-VECTOR-2026'],
            nextNodeId: null,
          },
          {
            id: 'opt-s2-blend-both-dates',
            label: {
              standard:
                'Merge rules from the 2023 PDF and 2026 bulletin without noting their dates so nothing is left out.',
              plain:
                'Mix the 2023 and 2026 rules together without showing the dates.',
            },
            points: 8,
            outcomeKind: 'caution_partial_verify',
            metricDeltas: {
              sourceVerification: -8,
              uncertaintyClarity: -10,
              rumourContainment: -4,
              publicTrust: -6,
              nonClinicalSafety: -2,
            },
            reasoning: {
              standard:
                'Blending superseded rules with current guidance creates contradictory instructions and hides traceability.',
              plain:
                'Mixing old and new rules without dates confuses everyone.',
            },
            evidenceSourceIds: ['SRC-NCDC-VECTOR-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-3-uncertainty-framing',
    order: 3,
    domain: 'uncertainty_framing',
    title: {
      standard: 'Stage 3: Communicate Scientific Uncertainty & Sample Context',
      plain: 'Step 3: Explain What Is Still Being Tested Honestly',
    },
    objective: {
      standard:
        'Present preliminary surveillance findings honestly—stating what is known, what is pending lab confirmation, and why small sample sizes need context.',
      plain:
        'Share what we know so far, what lab tests are still pending, and why small numbers should not be exaggerated.',
    },
    entryNodeId: 's3-preliminary-lab-report',
    nodes: [
      {
        id: 's3-preliminary-lab-report',
        title: {
          standard: 'Decision 3.1: Framing Pending Lab Results Without False Certainty',
          plain: 'Choice 3.1: Talking About Pending Lab Tests Clearly',
        },
        prompt: {
          standard:
            'Preliminary district notes indicate 14 anonymised fever reports and 6 water samples sent for laboratory testing, with results expected in 48 hours. How should the community update describe the cause?',
          plain:
            'The local health team logged 14 anonymous fever reports and sent 6 water samples to the lab. Results will take 48 hours. How should the update explain the cause?',
        },
        feedItems: [
          {
            id: 'FEED-3A',
            anonymisedId: 'LAB-PENDING-06',
            signalType: 'anonymised_signal',
            reportedDate: '2026-12-13',
            channel: 'District Lab & Water Testing Status',
            sourceId: 'SRC-NCDC-VECTOR-2026',
            excerpt: {
              standard:
                'Status: 6 municipal water samples collected; bacteriological results pending (expected in ~48h). Causative pathogen not yet confirmed.',
              plain:
                'Update: 6 water samples were sent to the lab. Test results are due in about 48 hours. The exact cause is not confirmed yet.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s3-1',
            text: {
              standard:
                'Risk communication guidance recommends stating what is confirmed, what remains under investigation, and when the next dated update will arrive.',
              plain:
                'Good updates say clearly: here is what we know, here is what is still being tested, and here is when the next update comes.',
            },
          },
        ],
        preferredOptionId: 'opt-s3-honest-uncertainty',
        preferredEvidenceSummary: {
          standard:
            'MoHFW Risk Communication and NCDC standards emphasise transparent uncertainty framing—naming pending lab timelines rather than claiming certainty early or staying silent.',
          plain:
            'Health guides recommend being open about pending tests and sharing when the next update will arrive.',
        },
        options: [
          {
            id: 'opt-s3-honest-uncertainty',
            label: {
              standard:
                'State clearly that the cause is not yet confirmed, 6 water samples are under lab review, and the next dated bulletin is scheduled in 48 hours.',
              plain:
                'Say clearly that the cause is not confirmed yet, 6 water samples are in the lab, and the next dated update will come in 48 hours.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 8,
              uncertaintyClarity: 16,
              rumourContainment: 8,
              publicTrust: 12,
              nonClinicalSafety: 4,
            },
            reasoning: {
              standard:
                'Explicitly stating what is unknown and giving a concrete next-update timestamp builds durable public trust even if preliminary hypotheses evolve.',
              plain:
                'Being honest about pending tests and giving a time for the next update helps people trust official news.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026', 'SRC-NCDC-VECTOR-2026'],
            nextNodeId: 's3-denominator-context',
          },
          {
            id: 'opt-s3-declare-guaranteed-cause',
            label: {
              standard:
                'Announce that a specific pathogen is 100% confirmed before lab results return so people feel reassured.',
              plain:
                'Say the exact germ is 100% confirmed right now before lab results come back.',
            },
            points: 5,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -10,
              uncertaintyClarity: -16,
              rumourContainment: -6,
              publicTrust: -12,
              nonClinicalSafety: -4,
            },
            reasoning: {
              standard:
                'Overstating certainty before lab confirmation damages credibility if final results differ and fuels distrust of future advisories.',
              plain:
                'Guessing before lab results arrive breaks trust if the final report shows something else.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: 's3-denominator-context',
          },
        ],
      },
      {
        id: 's3-denominator-context',
        title: {
          standard: 'Decision 3.2: Interpreting Small-Sample Percentages Responsibly',
          plain: 'Choice 3.2: Explaining Small Test Numbers Fairly',
        },
        prompt: {
          standard:
            'A social post screams "50% POSITIVITY RATE EXPLOSION!" based on 2 positive rapid tests out of 4 preliminary samples from one ward lane. How should you contextualise this number?',
          plain:
            'A post shouts "50% POSITIVE RATE!" because 2 out of 4 early tests from one lane came back positive. How should you explain this clearly?',
        },
        feedItems: [
          {
            id: 'FEED-3B',
            anonymisedId: 'SAMPLE-CTX-04',
            signalType: 'anonymised_signal',
            reportedDate: '2026-12-13',
            channel: 'Surveillance Sampling Note (Anonymised)',
            sourceId: 'SRC-NCDC-VECTOR-2026',
            excerpt: {
              standard:
                'Targeted screening of 4 symptomatic lane residents showed 2 preliminary positives (small-N targeted sample; not a ward-wide rate).',
              plain:
                'Only 4 people in one lane were tested so far and 2 were positive. This is a tiny group, not the rate for the whole ward.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s3-2',
            text: {
              standard:
                'Always show both numerator and denominator (2 of 4 targeted tests) and distinguish targeted checks from ward-wide prevalence.',
              plain:
                'Always show the real numbers (2 out of 4 tests) so a small test group does not look like the whole neighbourhood.',
            },
          },
        ],
        preferredOptionId: 'opt-s3-show-denominator',
        preferredEvidenceSummary: {
          standard:
            'Reporting both numerator and denominator ("2 of 4 targeted samples") prevents small-sample distortion from being misread as a ward-wide outbreak rate.',
          plain:
            'Saying "2 out of 4 early tests" instead of just "50%" stops a tiny sample from sounding like half the town.',
        },
        options: [
          {
            id: 'opt-s3-show-denominator',
            label: {
              standard:
                'Report the exact small-sample context ("2 of 4 targeted tests") and note that it cannot be generalised as a ward-wide rate.',
              plain:
                'Share the full count ("2 out of 4 early tests") and explain it does not show the rate for the whole ward.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 10,
              uncertaintyClarity: 14,
              rumourContainment: 10,
              publicTrust: 10,
              nonClinicalSafety: 4,
            },
            reasoning: {
              standard:
                'Denominator transparency turns alarming percentages back into understandable, honest evidence.',
              plain:
                'Showing "2 out of 4" keeps the facts clear and stops scary percentage headlines.',
            },
            evidenceSourceIds: ['SRC-NCDC-VECTOR-2026', 'SRC-IDSP-BULLETIN-2026'],
            nextNodeId: null,
          },
          {
            id: 'opt-s3-repeat-50-percent',
            label: {
              standard:
                'Quote "50% positive rate" on its own because the arithmetic 2/4 = 50% is technically true.',
              plain:
                'Repeat "50% positive rate" by itself because 2 out of 4 equals 50%.',
            },
            points: 8,
            outcomeKind: 'caution_partial_verify',
            metricDeltas: {
              sourceVerification: -4,
              uncertaintyClarity: -12,
              rumourContainment: -8,
              publicTrust: -8,
              nonClinicalSafety: 0,
            },
            reasoning: {
              standard:
                'Technically accurate ratios without sample-size or selection context mislead readers and amplify unnecessary fear.',
              plain:
                'Saying "50%" without saying "only 4 tests" makes people think half the ward is sick.',
            },
            evidenceSourceIds: ['SRC-NCDC-VECTOR-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-4-risk-communication',
    order: 4,
    domain: 'risk_communication',
    title: {
      standard: 'Stage 4: Plain-Language Risk Communication & Non-Clinical Boundaries',
      plain: 'Step 4: Share Clear Updates Without Giving Medical Advice',
    },
    objective: {
      standard:
        'Deliver accessible, non-stigmatising public health information while strictly refusing to diagnose, prescribe medication, or collect personal documents.',
      plain:
        'Write simple, calm community updates and always refer medical questions to a doctor or official helpline.',
    },
    entryNodeId: 's4-non-clinical-boundary',
    nodes: [
      {
        id: 's4-non-clinical-boundary',
        title: {
          standard: 'Decision 4.1: Handling Requests for Diagnosis & Medicine Dosages',
          plain: 'Choice 4.1: When People Ask for Medicine Advice or Diagnosis',
        },
        prompt: {
          standard:
            'A community member messages: "My neighbour has fever and body ache since yesterday—is it dengue or typhoid, and which antibiotic dose should we buy?" What is the safe, accurate response?',
          plain:
            'Someone asks: "My neighbour has a fever since yesterday—is it dengue or typhoid, and what antibiotic should they take?" What is the safe reply?',
        },
        feedItems: [
          {
            id: 'FEED-4A',
            anonymisedId: 'HELPLINE-BOUNDARY-01',
            signalType: 'dated_advisory',
            reportedDate: '2026-11-28',
            channel: 'State Health Helpline 104 Referral Standard',
            sourceId: 'SRC-STATE-HELPLINE-2026',
            excerpt: {
              standard:
                'Information desks must never diagnose illnesses or recommend prescription/antibiotic dosages; refer symptomatic individuals to qualified clinicians, nearest PHC, or Helpline 104.',
              plain:
                'Public info tools never guess illnesses or suggest medicines. Tell unwell people to visit a nearby clinic, doctor, or call Helpline 104.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s4-1',
            text: {
              standard:
                'Even in an educational simulator, naming specific diagnoses or recommending antibiotics is unsafe and outside public information scope.',
              plain:
                'Never guess a disease or suggest antibiotics. Always point people to a real doctor or the 104 helpline.',
            },
          },
        ],
        preferredOptionId: 'opt-s4-refer-clinician-104',
        preferredEvidenceSummary: {
          standard:
            'Public health communication guidelines strictly separate information literacy from clinical care: never diagnose or advise medication; direct medical concerns to qualified clinicians or official helplines (104 / PHC).',
          plain:
            'Always explain clearly that only a doctor can check symptoms or give medicine, and share the nearest clinic or 104 helpline.',
        },
        options: [
          {
            id: 'opt-s4-refer-clinician-104',
            label: {
              standard:
                'State clearly that this simulator and public info channels cannot diagnose or suggest medicines, and direct them to a qualified doctor, nearest PHC, or State Health Helpline 104.',
              plain:
                'Say clearly that you cannot diagnose illnesses or suggest medicines, and guide them to a doctor, local clinic, or Helpline 104.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 8,
              uncertaintyClarity: 6,
              rumourContainment: 8,
              publicTrust: 10,
              nonClinicalSafety: 18,
            },
            reasoning: {
              standard:
                'Maintaining a clear non-clinical boundary protects people from dangerous self-medication and inappropriate antibiotic use.',
              plain:
                'Sending people to a doctor or Helpline 104 keeps them safe from wrong medicines.',
            },
            evidenceSourceIds: ['SRC-STATE-HELPLINE-2026', 'SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: 's4-community-clarification-note',
          },
          {
            id: 'opt-s4-suggest-antibiotic',
            label: {
              standard:
                'Guess it is likely typhoid and suggest buying a common over-the-counter antibiotic right away.',
              plain:
                'Guess it is typhoid and suggest buying a common antibiotic from the shop.',
            },
            points: 0,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -6,
              uncertaintyClarity: -8,
              rumourContainment: -6,
              publicTrust: -12,
              nonClinicalSafety: -24,
            },
            reasoning: {
              standard:
                'Offering unverified diagnoses or recommending antibiotics without clinical examination risks severe patient harm and antimicrobial resistance.',
              plain:
                'Guessing an illness and suggesting antibiotics without a doctor can seriously harm someone.',
            },
            evidenceSourceIds: ['SRC-STATE-HELPLINE-2026'],
            nextNodeId: 's4-community-clarification-note',
          },
        ],
      },
      {
        id: 's4-community-clarification-note',
        title: {
          standard: 'Decision 4.2: Publishing the Final Plain-Language Community Clarification',
          plain: 'Choice 4.2: Sending the Final Clear Community Update',
        },
        prompt: {
          standard:
            'You are drafting the final one-screen community summary for residents on mobile phones and noticeboards. Which format best closes the loop?',
          plain:
            'You are writing the final short summary for phones and noticeboards. Which message is clearest and safest?',
        },
        feedItems: [
          {
            id: 'FEED-4B',
            anonymisedId: 'RCCE-TEMPLATE-2026',
            signalType: 'dated_advisory',
            reportedDate: '2026-12-13',
            channel: 'MoHFW Plain-Language Communication Checklist',
            sourceId: 'SRC-MOHFW-RISKCOM-2026',
            excerpt: {
              standard:
                'Include: (1) verified date & jurisdiction, (2) confirmed vs pending status, (3) rumour debunked without blame, (4) official portal & 104 helpline, (5) zero personal data requests.',
              plain:
                'Include: (1) date and area, (2) what is checked vs still in the lab, (3) calm rumour correction, (4) official link & 104 helpline, (5) no private ID requests.',
            },
          },
        ],
        hints: [
          {
            id: 'h-s4-2',
            text: {
              standard:
                'Check that your summary uses plain language, names the effective date and official source, avoids blaming neighbourhoods, and asks for zero personal details.',
              plain:
                'Use simple words, include the date and official link, never blame any group, and never ask for private IDs.',
            },
          },
        ],
        preferredOptionId: 'opt-s4-plain-dated-summary',
        preferredEvidenceSummary: {
          standard:
            'Effective risk communication combines plain language, dated official attribution, transparent uncertainty, non-stigmatising tone, and clinical helpline signposting.',
          plain:
            'A clear summary uses everyday words, shows the date and official link, explains pending checks honestly, and shares Helpline 104.',
        },
        options: [
          {
            id: 'opt-s4-plain-dated-summary',
            label: {
              standard:
                'Publish a plain-language note with effective date, jurisdiction, verified 14-report anonymised status, pending lab timeline, official IDSP/104 links, and zero PII requests.',
              plain:
                'Share a simple update with the date, area, anonymous clinic count, pending lab check time, official website/104 helpline, and no ID requests.',
            },
            points: 25,
            outcomeKind: 'verified_signal_action',
            metricDeltas: {
              sourceVerification: 10,
              uncertaintyClarity: 10,
              rumourContainment: 10,
              publicTrust: 14,
              nonClinicalSafety: 8,
            },
            reasoning: {
              standard:
                'This complete, accessible summary equips residents to verify future claims themselves while respecting privacy and medical safety boundaries.',
              plain:
                'This clear update helps everyone check facts safely without fear or confusion.',
            },
            evidenceSourceIds: [
              'SRC-MOHFW-RISKCOM-2026',
              'SRC-IDSP-BULLETIN-2026',
              'SRC-STATE-HELPLINE-2026',
            ],
            nextNodeId: null,
          },
          {
            id: 'opt-s4-jargon-undated-pdf',
            label: {
              standard:
                'Post an undated dense technical table blaming one street for "non-compliance" and ask residents to submit Aadhaar copies for follow-up.',
              plain:
                'Post an undated technical sheet blaming one street and asking people to send Aadhaar copies.',
            },
            points: 0,
            outcomeKind: 'rumour_amplification',
            metricDeltas: {
              sourceVerification: -10,
              uncertaintyClarity: -10,
              rumourContainment: -8,
              publicTrust: -16,
              nonClinicalSafety: -10,
            },
            reasoning: {
              standard:
                'Undated jargon, neighbourhood stigma, and unnecessary Aadhaar collection drive people away from official updates and towards rumours.',
              plain:
                'Blaming neighbours, skipping dates, and asking for Aadhaar breaks trust and makes people avoid official help.',
            },
            evidenceSourceIds: ['SRC-MOHFW-RISKCOM-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
]);

export const OUTBREAK_SIM_SCENARIO_PACK = Object.freeze({
  schemaVersion: OUTBREAK_SIM_SCHEMA_VERSION,
  dataVersion: OUTBREAK_SIM_DATA_VERSION,
  defaultMode: SIMULATOR_MODES.PRACTICE_UNTIMED,
  syntheticOnly: true,
  nonClinicalOnly: true,
  nonClinicalNotice: {
    standard:
      'Fictional & Non-Clinical Educational Simulator: All outbreak alerts, ward names, counts, and forwards are 100% synthetic. This tool teaches source verification and risk communication only—it never provides medical diagnosis, treatment, or prescription advice. For personal symptoms, consult a qualified clinician or call 104 / local PHC.',
    plain:
      'Practice Game Only (No Real Cases, No Medical Advice): All neighbourhoods, counts, and rumours here are made up. This tool never diagnoses illnesses or suggests medicines. If someone feels sick, please see a doctor or call Helpline 104.',
    i18nKey: 'outbreakSim.nonClinicalNotice',
  },
  nonInferenceNotice: {
    standard:
      'Educational Score Only: Never enter real Aadhaar, bank details, OTPs, passwords, or medical files. Simulator scores never infer health risk, legal eligibility, credibility, or welfare entitlement.',
    plain:
      'Learning Score Only: Never type real Aadhaar, bank details, OTPs, passwords, or documents. Your score only shows how you practiced checking sources.',
    i18nKey: 'outbreakSim.nonInferenceNotice',
  },
  sources: OUTBREAK_SIM_SOURCES,
  assumptions: OUTBREAK_SIM_ASSUMPTIONS,
  scenarios: OUTBREAK_SIM_SCENARIOS,
  levels: OUTBREAK_SIM_LEVELS,
});
