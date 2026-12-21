/**
 * @file misinformationTriageScenarios.js
 * @description Fictional & synthetic civic viral message triage scenarios (#3535).
 * Designed to teach source/date/context inspection, uncertainty communication, and safe
 * verification steps without political persuasion or real personal data.
 */

import {
  MESSAGE_CLASSIFICATIONS,
  SOURCE_TYPES,
  TRIAGE_SCHEMA_VERSION,
  VERIFICATION_STATUSES,
} from './misinformationTriageSchema.js';

export const TRIAGE_DATA_VERSION = '2026.12.1';

export const TRIAGE_SCENARIO_PACK = {
  schemaVersion: TRIAGE_SCHEMA_VERSION,
  dataVersion: TRIAGE_DATA_VERSION,
  syntheticOnly: true,
  requiresRealPersonalData: false,
  nonPartisanNotice:
    'Non-Partisan Civic Literacy Focus: All messages and wards are fictional. Scenarios evaluate source quality, dates, missing context, and safe verification—never political opinions.',
  nonInferenceNotice:
    'Educational Only: Game scores measure verification practice habits. They never infer real-world legal eligibility, benefit entitlement, trustworthiness, or personal risk.',
  sources: {
    'SRC-PIB-FACTCHECK-2026': {
      id: 'SRC-PIB-FACTCHECK-2026',
      title: 'Public Information Verification Desk — Synthetic Claim Advisory Pattern',
      plainTitle: 'Official Government Fact-Check Pattern (Sample)',
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      jurisdiction: 'Union of India (Public Information Reference)',
      effectiveDate: '2026-10-15',
      lastReviewedDate: '2026-11-25',
      staleAfterDays: 180,
      referenceUrl: 'https://pib.gov.in/',
      summary:
        'Official advisories advise citizens to verify scheme deadlines only on .gov.in / .nic.in portals and never share OTPs, bank PINs, or Aadhaar numbers on forwarded shortlinks.',
    },
    'SRC-MUNI-WATER-2026': {
      id: 'SRC-MUNI-WATER-2026',
      title: 'Suryapur Municipal Water Board — Fictional Zone B Maintenance Bulletin',
      plainTitle: 'Sample City Water Office — Zone B Pipe Repair Notice',
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      jurisdiction: 'Suryapur Municipal Corporation (Fictional Demo Ward 12)',
      effectiveDate: '2026-11-10',
      lastReviewedDate: '2026-12-05',
      staleAfterDays: 180,
      referenceUrl: 'https://india.gov.in/',
      summary:
        'Scheduled 18-hour valve maintenance affects Zone B only; water tariffs remain unchanged and no private kiosk re-KYC fee exists.',
    },
    'SRC-CERTIN-SAFETY-2026': {
      id: 'SRC-CERTIN-SAFETY-2026',
      title: 'Citizen Cyber Safety Hygiene Pattern — Lookalike Domain Advisory',
      plainTitle: 'Online Safety Guide — Spotting Fake Portal Links',
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      jurisdiction: 'National Cyber Safety Reference',
      effectiveDate: '2026-09-20',
      lastReviewedDate: '2026-11-18',
      staleAfterDays: 180,
      referenceUrl: 'https://www.cert-in.org.in/',
      summary:
        'Lookalike domains ending in .org-verify.info or URL shorteners paired with midnight deadlines are common phishing markers.',
    },
    'SRC-PDS-CIRCULAR-2023': {
      id: 'SRC-PDS-CIRCULAR-2023',
      title: 'Archived Ration Distribution Notice (Dated 2023)',
      plainTitle: 'Old 2023 Ration Shop Circular (Outdated)',
      sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      jurisdiction: 'State Food & Civil Supplies (Archived Sample)',
      effectiveDate: '2023-03-12',
      lastReviewedDate: '2023-04-01',
      staleAfterDays: 180,
      referenceUrl: 'https://nfsa.gov.in/',
      summary:
        'A genuine 2023 winter distribution circular whose dates have expired; recycling its cropped screenshot as a 2026 deadline is misleading without current-year confirmation.',
    },
    'SRC-VIRAL-FORWARD-UNVERIFIED': {
      id: 'SRC-VIRAL-FORWARD-UNVERIFIED',
      title: 'Unattributed Chat Forward ("Forwarded Many Times")',
      plainTitle: 'Unchecked Group Chat Forward (No Official Source)',
      sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
      verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
      jurisdiction: 'Unknown / Social Chat Chain',
      effectiveDate: '2026-12-01',
      lastReviewedDate: null,
      staleAfterDays: 90,
      referenceUrl: null,
      summary:
        'Anonymous screenshot claiming instant cash payouts and emergency shutdowns without department circular number, signatory, or official portal link.',
    },
  },
  scenarios: {
    'MSG-PACK-SUBSIDY-01': {
      id: 'MSG-PACK-SUBSIDY-01',
      title: 'Suryapur Welfare Grant & Ration Forward (Fictional Pack #01)',
      plainTitle: 'Fake Cash Grant & Old Ration Forward (Sample #01)',
      availability: 'available',
      synthetic: true,
      requiresRealPersonalData: false,
      jurisdiction: 'Suryapur Urban District (Fictional)',
      effectiveDate: '2026-12-01',
      summary:
        'Triage viral forwards about a fictional winter cash grant, cropped 2023 ration notices, and unverified helpline numbers.',
      plainSummary:
        'Practice checking viral chat messages about a fake winter cash scheme and old ration notices.',
      baselineMetrics: {
        sourceCheck: 45,
        dateContext: 45,
        uncertaintyClarity: 50,
        safeSharing: 50,
      },
      verifiedSourceIds: [
        'SRC-PIB-FACTCHECK-2026',
        'SRC-MUNI-WATER-2026',
        'SRC-CERTIN-SAFETY-2026',
      ],
      flaggedSourceIds: ['SRC-PDS-CIRCULAR-2023', 'SRC-VIRAL-FORWARD-UNVERIFIED'],
    },
    'MSG-PACK-UTILITY-02': {
      id: 'MSG-PACK-UTILITY-02',
      title: 'Naya Nagar Water Cut & Re-KYC Rumor (Fictional Pack #02)',
      plainTitle: 'Water Cut & Fake Fee Rumor (Sample #02)',
      availability: 'available',
      synthetic: true,
      requiresRealPersonalData: false,
      jurisdiction: 'Naya Nagar Ward 12 (Fictional)',
      effectiveDate: '2026-12-05',
      summary:
        'Separate a genuine single-zone pipe repair notice from viral exaggerations claiming citywide shutoffs and kiosk fees.',
      plainSummary:
        'Learn how a real neighbourhood repair notice gets twisted into a scary citywide rumor.',
      baselineMetrics: {
        sourceCheck: 50,
        dateContext: 40,
        uncertaintyClarity: 45,
        safeSharing: 55,
      },
      verifiedSourceIds: [
        'SRC-MUNI-WATER-2026',
        'SRC-PIB-FACTCHECK-2026',
        'SRC-CERTIN-SAFETY-2026',
      ],
      flaggedSourceIds: ['SRC-PDS-CIRCULAR-2023', 'SRC-VIRAL-FORWARD-UNVERIFIED'],
    },
    'MSG-PACK-OFFLINE-03': {
      id: 'MSG-PACK-OFFLINE-03',
      title: 'Coastal Relief Bulletin Pack (Unavailable Sample #03)',
      plainTitle: 'Coastal Flood Message Pack (Unavailable)',
      availability: 'unavailable',
      synthetic: true,
      requiresRealPersonalData: false,
      jurisdiction: 'Coastal District Demo (Fictional)',
      effectiveDate: '2026-12-01',
      unavailableReason:
        'This regional scenario pack is awaiting source-review sign-off. No unverified rules are fabricated in its place.',
      plainUnavailableReason:
        'This sample pack is not ready yet because its official reference dates are still being checked.',
    },
  },
  levels: [
    {
      id: 'stage-1-source-date',
      order: 1,
      domain: 'source_date_inspection',
      i18nTitleKey: 'triageArena.stage1Title',
      title: 'Stage 1: Inspecting Source, Date & Link Context',
      plainTitle: 'Stage 1: Check Who Sent It, When, and Where the Link Goes',
      objective:
        'Inspect a viral welfare grant forward before reacting: check domain spelling, date stamps, and missing circular details.',
      plainObjective:
        'Look closely at a viral money-grant message to check the website link, date, and missing details.',
      entryNodeId: 's1-classify-forward',
      nodes: [
        {
          id: 's1-classify-forward',
          prompt:
            'How should you classify this forwarded message after inspecting its clues?',
          plainPrompt:
            'After checking the clues below, what kind of message is this?',
          expectedClassification: MESSAGE_CLASSIFICATIONS.MISLEADING_FABRICATED,
          viralMessage: {
            isFictional: true,
            channel: 'Chat Group Forward ("Forwarded many times")',
            senderLabel: 'Unknown Contact — Neighbour Relay',
            claimedJurisdiction: 'Suryapur Welfare Department (Claimed)',
            claimedDate: 'Closes Tonight (No Year)',
            messageText:
              'URGENT!! Suryapur Winter Relief Rs. 4,500 bonus closes at 11:59 PM! Tap bit-demo-suryapur-grant.info and enter Aadhaar + OTP before midnight or lose benefit forever!!',
            plainMessageText:
              'HURRY! City Winter Bonus Rs. 4,500 ends tonight! Click bit-demo-suryapur-grant.info and type Aadhaar + OTP now or you will lose the money!',
            clues: [
              {
                id: 'clue-s1-source',
                kind: 'source',
                label: 'Inspect Link & Sender',
                detail:
                  'Domain is ".info" via an unverified shortlink, not an official ".gov.in" or ".nic.in" municipal portal.',
                plainDetail:
                  'The web link ends in ".info", not an official ".gov.in" government website.',
              },
              {
                id: 'clue-s1-date',
                kind: 'date',
                label: 'Inspect Date & Circular ID',
                detail:
                  'Says "Closes Tonight" with no calendar date, year, or official order number.',
                plainDetail:
                  'It says "Ends Tonight" with no real date, year, or official notice number.',
              },
              {
                id: 'clue-s1-context',
                kind: 'context',
                label: 'Inspect Sensitive Data Ask',
                detail:
                  'Asks for Aadhaar number and OTP—official information portals never ask for OTPs via chat forwards.',
                plainDetail:
                  'It asks for your Aadhaar and OTP. Real government notices do not ask for OTPs in forwards.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s1-1',
              penaltyPoints: 0,
              text: 'Check whether an authentic government scheme uses an unverified ".info" link and demands an OTP before midnight.',
              plainText:
                'Look at the link ending (".info") and notice it asks for an OTP right away.',
            },
          ],
          preferredOptionId: 's1-opt-misleading',
          preferredEvidenceSummary:
            'Lookalike non-.gov.in domains paired with artificial midnight urgency and OTP requests are classic signs of a fabricated phishing forward.',
          options: [
            {
              id: 's1-opt-misleading',
              classification: MESSAGE_CLASSIFICATIONS.MISLEADING_FABRICATED,
              label: 'Classify as Misleading / Fabricated — do not tap link or share',
              plainLabel: 'Fake / Trick Message — do not click or share',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 15,
                dateContext: 10,
                uncertaintyClarity: 10,
                safeSharing: 15,
              },
              reasoning:
                'You spotted three converging red flags: an unofficial ".info" link, a missing calendar date/circular ID, and an unsafe request for Aadhaar + OTP.',
              plainReasoning:
                'Good catch! The fake ".info" link, missing date, and OTP request show this is a trick message.',
              uncertaintyNote:
                'Even if a friend forwarded it with good intentions, forwarding speed never proves authenticity.',
              evidenceSourceIds: ['SRC-PIB-FACTCHECK-2026', 'SRC-CERTIN-SAFETY-2026'],
              nextNodeId: 's1-verify-step',
            },
            {
              id: 's1-opt-uncertain',
              classification: MESSAGE_CLASSIFICATIONS.UNCERTAIN_NEEDS_CHECK,
              label: 'Mark as Uncertain — forward to a group to ask if anyone tried it',
              plainLabel: 'Not Sure — send it to a group to ask others',
              outcomeKind: 'cautious_partial',
              points: 10,
              metricDeltas: {
                sourceCheck: 5,
                dateContext: 0,
                uncertaintyClarity: 5,
                safeSharing: -5,
              },
              reasoning:
                'Pausing to recognize uncertainty is helpful, but forwarding a suspicious link spreads phishing exposure to others.',
              plainReasoning:
                'Waiting to check is good, but sending the bad link to others puts them at risk.',
              uncertaintyNote:
                'When unsure, share the claim in plain text ("Has anyone seen an official notice?") without pasting active suspicious links.',
              evidenceSourceIds: ['SRC-CERTIN-SAFETY-2026'],
              nextNodeId: 's1-verify-step',
            },
            {
              id: 's1-opt-verified',
              classification: MESSAGE_CLASSIFICATIONS.VERIFIED_ACCURATE,
              label: 'Treat as Verified — midnight deadline means no time to check',
              plainLabel: 'Trust It — hurry and click before midnight',
              outcomeKind: 'unverified_risk',
              points: 0,
              metricDeltas: {
                sourceCheck: -10,
                dateContext: -10,
                uncertaintyClarity: -5,
                safeSharing: -15,
              },
              reasoning:
                'Artificial countdown urgency is designed to bypass verification. Unofficial links asking for OTPs risk identity or financial harm.',
              plainReasoning:
                'Rushing because of a "tonight only" warning is how trick links catch people.',
              uncertaintyNote:
                'Real civic benefit deadlines appear on dated official portals with documented grievance windows.',
              evidenceSourceIds: ['SRC-VIRAL-FORWARD-UNVERIFIED', 'SRC-CERTIN-SAFETY-2026'],
              nextNodeId: 's1-verify-step',
            },
          ],
        },
        {
          id: 's1-verify-step',
          prompt:
            'Which verification step should you take next to confirm whether any winter relief scheme actually exists?',
          plainPrompt:
            'What is the safest way to check if a real winter grant exists?',
          viralMessage: {
            isFictional: true,
            channel: 'Follow-up Check — Browser Search',
            senderLabel: 'Player Verification Desk',
            claimedJurisdiction: 'Suryapur Municipal Corporation',
            claimedDate: '2026-12-01',
            messageText:
              'A neighbour asks: "If that link is fake, how do I check whether Suryapur actually launched any winter support scheme this month?"',
            plainMessageText:
              'A neighbour asks: "If that link is fake, how can I check if the city really has a winter help scheme?"',
            clues: [
              {
                id: 'clue-s1-portal',
                kind: 'source',
                label: 'Compare Official Portal Path',
                detail:
                  'Navigate independently to the official .gov.in directory or Civic Help Setu verified service catalog rather than clicking forwarded links.',
                plainDetail:
                  'Go straight to the official .gov.in website yourself instead of clicking links from chats.',
              },
              {
                id: 'clue-s1-uncertainty',
                kind: 'uncertainty',
                label: 'Separate Claim from Verification',
                detail:
                  'A fake forward does not rule out all legitimate relief programs—only an official dated notice confirms what exists.',
                plainDetail:
                  'Just because one forward is fake does not tell us what real schemes exist; check the official list.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s1-2',
              penaltyPoints: 0,
              text: 'Independent verification means typing or bookmarking an official .gov.in portal or calling a published municipal helpline.',
              plainText:
                'Always open the official website yourself or call the official helpline number.',
            },
          ],
          preferredOptionId: 's1-step-official-portal',
          preferredEvidenceSummary:
            'Checking dated circulars on an independently navigated .gov.in portal avoids phishing traps while giving accurate, jurisdiction-specific status.',
          options: [
            {
              id: 's1-step-official-portal',
              label: 'Open the official municipal .gov.in portal independently and check dated circulars',
              plainLabel: 'Open the official .gov.in site yourself and check dated notices',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 15,
                dateContext: 10,
                uncertaintyClarity: 5,
                safeSharing: 10,
              },
              reasoning:
                'Navigating independently ensures you reach the authentic jurisdiction portal and see effective dates and real eligibility rules.',
              plainReasoning:
                'Opening the official site yourself protects you from fake links and shows real dates.',
              uncertaintyNote:
                'If no circular exists for your ward yet, state clearly: "No official notice published as of today."',
              evidenceSourceIds: ['SRC-PIB-FACTCHECK-2026'],
              nextNodeId: null,
            },
            {
              id: 's1-step-reply-bot',
              label: 'Reply "CHECK" to the unknown forward sender to ask for proof',
              plainLabel: 'Message the stranger who sent the forward to ask for proof',
              outcomeKind: 'cautious_partial',
              points: 10,
              metricDeltas: {
                sourceCheck: 5,
                dateContext: 0,
                uncertaintyClarity: 5,
                safeSharing: 0,
              },
              reasoning:
                'Asking for proof shows skepticism, but an unverified sender can reply with another doctored screenshot.',
              plainReasoning:
                'Asking for proof is better than trusting blindly, but a scammer can send another fake picture.',
              uncertaintyNote:
                'Verify against primary official records, not the same unverified chain.',
              evidenceSourceIds: ['SRC-VIRAL-FORWARD-UNVERIFIED'],
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'stage-2-scheme-rumor',
      order: 2,
      domain: 'scheme_benefit_rumor',
      i18nTitleKey: 'triageArena.stage2Title',
      title: 'Stage 2: Outdated Circulars & Missing Context',
      plainTitle: 'Stage 2: Spotting Old Notices & Missing Context',
      objective:
        'Recognize when a real historical government circular is cropped and recycled out of context to mislead citizens.',
      plainObjective:
        'Spot when an old, real notice is cut and shared again as if it is brand new.',
      entryNodeId: 's2-cropped-circular',
      nodes: [
        {
          id: 's2-cropped-circular',
          prompt:
            'A group shares a cropped photo of a real-looking ration shop notice claiming free kits start tomorrow. How do you classify it?',
          plainPrompt:
            'Someone shares a cut photo of a ration notice saying free kits start tomorrow. What is going on?',
          expectedClassification: MESSAGE_CLASSIFICATIONS.MISSING_CONTEXT,
          viralMessage: {
            isFictional: true,
            channel: 'Image Screenshot in Community Chat',
            senderLabel: 'Local RWA Forward',
            claimedJurisdiction: 'State Food & Civil Supplies (Cropped Header)',
            claimedDate: 'Cropped out (Original: 2023-03-12)',
            messageText:
              '"SPECIAL WINTER RATION KIT DISTRIBUTION STARTS TOMORROW FOR ALL CARDHOLDERS — Show original card at counter before 4 PM!" (Top date banner is cut off in screenshot.)',
            plainMessageText:
              '"FREE WINTER RATION KITS START TOMORROW FOR EVERYONE!" (The top part of the paper with the year 2023 is cut off.)',
            clues: [
              {
                id: 'clue-s2-date',
                kind: 'date',
                label: 'Inspect Cropped Date Area',
                detail:
                  'The circular number references "2023/FCS/04" in tiny footer text—over 3 years old relative to December 2026.',
                plainDetail:
                  'Small text at the bottom says "2023", which is more than 3 years old.',
              },
              {
                id: 'clue-s2-jurisdiction',
                kind: 'source',
                label: 'Check Jurisdiction Scope',
                detail:
                  'The archived 2023 circular applied only to two flood-affected talukas, not all wards.',
                plainDetail:
                  'The old 2023 notice was only for two areas, not the whole city.',
              },
              {
                id: 'clue-s2-uncertainty',
                kind: 'uncertainty',
                label: 'Assess What Is True vs Missing',
                detail:
                  'The underlying document was once authentic, making it easy to mistake for current policy without checking effective dates.',
                plainDetail:
                  'Because the paper looks real, people think it is for today unless they check the date.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s2-1',
              penaltyPoints: 0,
              text: 'Real documents with cropped dates or missing regional scope belong in "Missing Context / Outdated" rather than current verified guidance.',
              plainText:
                'When a real old paper is cut to hide the year, it is "Old News or Missing Details".',
            },
          ],
          preferredOptionId: 's2-opt-missing-context',
          preferredEvidenceSummary:
            'Flagging the 2023 circular as stale/missing-context protects neighbours from wasted trips to ration counters without falsely claiming the department never issued any 2023 order.',
          options: [
            {
              id: 's2-opt-missing-context',
              classification: MESSAGE_CLASSIFICATIONS.MISSING_CONTEXT,
              label: 'Classify as Missing Context / Outdated — flag the 2023 date & narrow scope',
              plainLabel: 'Old News or Missing Details — point out the 2023 date',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 10,
                dateContext: 20,
                uncertaintyClarity: 10,
                safeSharing: 10,
              },
              reasoning:
                'You distinguished between an authentic archived circular and a current active entitlement—saving residents wasted queues.',
              plainReasoning:
                'Great check! Showing the 2023 date helps neighbours avoid waiting in line for an old program.',
              uncertaintyNote:
                'Note clearly that an older scheme existed in 2023, while 2026 availability must be confirmed from current circulars.',
              evidenceSourceIds: ['SRC-PDS-CIRCULAR-2023', 'SRC-PIB-FACTCHECK-2026'],
              nextNodeId: 's2-check-eligibility-myth',
            },
            {
              id: 's2-opt-verified',
              classification: MESSAGE_CLASSIFICATIONS.VERIFIED_ACCURATE,
              label: 'Classify as Verified — department seal is visible at the bottom',
              plainLabel: 'True — it has a government stamp at the bottom',
              outcomeKind: 'unverified_risk',
              points: 0,
              metricDeltas: {
                sourceCheck: -5,
                dateContext: -15,
                uncertaintyClarity: -5,
                safeSharing: -10,
              },
              reasoning:
                'A real stamp on a cropped photo only proves the document existed at some point—not that it applies today or in your ward.',
              plainReasoning:
                'A stamp does not mean the notice is still active today.',
              uncertaintyNote:
                'Always read effective date, expiry date, and geographic jurisdiction together.',
              evidenceSourceIds: ['SRC-PDS-CIRCULAR-2023'],
              nextNodeId: 's2-check-eligibility-myth',
            },
          ],
        },
        {
          id: 's2-check-eligibility-myth',
          prompt:
            'A voice note adds: "If you forward this to 5 groups, your ration card automatically qualifies!" What should you clarify?',
          plainPrompt:
            'A voice message says sharing to 5 groups gives automatic eligibility. How should you respond?',
          viralMessage: {
            isFictional: true,
            channel: 'Forwarded Voice Note Transcript',
            senderLabel: 'Unverified Audio Chain',
            claimedJurisdiction: 'Unspecified',
            claimedDate: 'No Date',
            messageText:
              '"Brothers and sisters, forward this message to 5 groups and your ration card gets upgraded automatically—no official check needed!"',
            plainMessageText:
              '"Send this message to 5 groups and your ration card gets upgraded right away!"',
            clues: [
              {
                id: 'clue-s2-voice-source',
                kind: 'source',
                label: 'Inspect Audio Attribution',
                detail:
                  'Voice notes strip out clickable links and visual dates, making verification harder.',
                plainDetail:
                  'Voice notes hide who originally spoke and leave out official links or dates.',
              },
              {
                id: 'clue-s2-eligibility',
                kind: 'uncertainty',
                label: 'Check Eligibility Mechanism',
                detail:
                  'Civic benefits never depend on forwarding chat messages; eligibility depends on official criteria.',
                plainDetail:
                  'No government benefit ever depends on forwarding WhatsApp or chat messages.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s2-2',
              penaltyPoints: 0,
              text: 'Point out both the forwarding myth and the fact that no game or chat forward determines real eligibility.',
              plainText:
                'Explain calmly that forwarding messages never gives government benefits.',
            },
          ],
          preferredOptionId: 's2-opt-clarify-rules',
          preferredEvidenceSummary:
            'Explaining that forwarding chains cannot grant benefits—and pointing neighbours to dated eligibility criteria—prevents chain-rumor fatigue.',
          options: [
            {
              id: 's2-opt-clarify-rules',
              label: 'Explain calmly that forwarding never grants benefits and link the official eligibility guide',
              plainLabel: 'Say calmly that forwarding does not give benefits and share the official guide',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 10,
                dateContext: 10,
                uncertaintyClarity: 15,
                safeSharing: 15,
              },
              reasoning:
                'You addressed the chain-message myth clearly without shaming anyone and directed neighbours to verifiable criteria.',
              plainReasoning:
                'You politely corrected the rumor and pointed people to real eligibility rules.',
              uncertaintyNote:
                'State clearly what is unknown: individual household eligibility can only be checked through official counters/portals.',
              evidenceSourceIds: ['SRC-PIB-FACTCHECK-2026'],
              nextNodeId: null,
            },
            {
              id: 's2-opt-silent-ignore',
              label: 'Forward it once "just in case it helps someone"',
              plainLabel: 'Share it once "just in case it is true"',
              outcomeKind: 'unverified_risk',
              points: 0,
              metricDeltas: {
                sourceCheck: -5,
                dateContext: -5,
                uncertaintyClarity: -10,
                safeSharing: -15,
              },
              reasoning:
                'Sharing unverified benefit claims "just in case" spreads false hope and exposes vulnerable families to follow-up scams.',
              plainReasoning:
                'Sharing "just in case" spreads false hope and wastes people’s time.',
              uncertaintyNote:
                'Verify before you share—especially when vulnerable households might spend transport money based on a rumor.',
              evidenceSourceIds: ['SRC-VIRAL-FORWARD-UNVERIFIED'],
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'stage-3-civic-alert',
      order: 3,
      domain: 'emergency_utility_alert',
      i18nTitleKey: 'triageArena.stage3Title',
      title: 'Stage 3: Triaging Urgent Civic Utility Alerts',
      plainTitle: 'Stage 3: Checking Scary City & Water Alerts',
      objective:
        'Separate localized official maintenance notices from exaggerated citywide panic and fake re-KYC fee demands.',
      plainObjective:
        'Check scary water or power messages to see what part is true and what part is exaggerated.',
      entryNodeId: 's3-triage-water-alert',
      nodes: [
        {
          id: 's3-triage-water-alert',
          prompt:
            'A frantic post claims "ALL city water shuts off for 10 days unless you pay a Rs. 250 meter re-KYC fee at a private kiosk." How do you triage it?',
          plainPrompt:
            'A post says all city water will stop for 10 days unless you pay Rs. 250 at a private shop. How do you sort this claim?',
          expectedClassification: MESSAGE_CLASSIFICATIONS.MISLEADING_FABRICATED,
          viralMessage: {
            isFictional: true,
            channel: 'Neighbourhood Broadcast List',
            senderLabel: 'Unverified Alert Page',
            claimedJurisdiction: 'All Wards of Suryapur',
            claimedDate: '2026-12-05',
            messageText:
              'EMERGENCY: City water cut for 10 DAYS across ALL wards! Also pay Rs. 250 meter re-KYC fee at Star Kiosk before 6 PM or pipe will be disconnected!',
            plainMessageText:
              'ALERT: No water anywhere in the city for 10 days! Pay Rs. 250 fee at a private shop by 6 PM or they will cut your pipe!',
            clues: [
              {
                id: 'clue-s3-official',
                kind: 'source',
                label: 'Cross-Check Municipal Water Bulletin',
                detail:
                  'Official bulletin SRC-MUNI-WATER-2026 (effective 2026-11-10, reviewed 2026-12-05) lists an 18-hour valve repair in Zone B only.',
                plainDetail:
                  'The real city water notice says only Zone B has an 18-hour pipe repair—not 10 days across the whole city.',
              },
              {
                id: 'clue-s3-fee',
                kind: 'context',
                label: 'Inspect Payment Demand',
                detail:
                  'The official bulletin explicitly states there is NO private kiosk re-KYC fee.',
                plainDetail:
                  'The real city notice says there is NO Rs. 250 fee at any private shop.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s3-1',
              penaltyPoints: 0,
              text: 'Notice how a small grain of truth (Zone B 18-hour maintenance) was distorted into a 10-day panic + fake fee.',
              plainText:
                'A small true repair (18 hours in Zone B) was stretched into a scary fake fee message.',
            },
          ],
          preferredOptionId: 's3-opt-separate-fact-from-rumor',
          preferredEvidenceSummary:
            'Matching the claim against the dated Suryapur Municipal Water Bulletin exposes both the 10-day exaggeration and the fabricated Rs. 250 fee.',
          options: [
            {
              id: 's3-opt-separate-fact-from-rumor',
              classification: MESSAGE_CLASSIFICATIONS.MISLEADING_FABRICATED,
              label: 'Flag the 10-day shutoff & Rs. 250 fee as fabricated; share only the verified Zone B 18-hour notice',
              plainLabel: 'Mark the 10-day cut & Rs. 250 fee as fake; share only the real 18-hour Zone B notice',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 15,
                dateContext: 15,
                uncertaintyClarity: 10,
                safeSharing: 15,
              },
              reasoning:
                'You preserved the real safety information (Zone B 18-hour repair) while stopping panic buying and fraudulent fee payments.',
              plainReasoning:
                'Well done! You shared the real Zone B timing and stopped people from paying a fake Rs. 250 fee.',
              uncertaintyNote:
                'If you live outside Zone B and are unsure whether your street is affected, check the official ward boundary list.',
              evidenceSourceIds: ['SRC-MUNI-WATER-2026'],
              nextNodeId: 's3-verify-helpline',
            },
            {
              id: 's3-opt-uncertain-wait',
              classification: MESSAGE_CLASSIFICATIONS.UNCERTAIN_NEEDS_CHECK,
              label: 'Warn neighbours to store 10 days of water anyway just to be safe',
              plainLabel: 'Tell neighbours to store 10 days of water just in case',
              outcomeKind: 'cautious_partial',
              points: 10,
              metricDeltas: {
                sourceCheck: 0,
                dateContext: 5,
                uncertaintyClarity: 0,
                safeSharing: 0,
              },
              reasoning:
                'Avoiding the kiosk fee was wise, but repeating the "10-day" panic claim drains community reserves unnecessarily when an official 18-hour notice exists.',
              plainReasoning:
                'Skipping the fake fee was good, but repeating "10 days" causes unnecessary panic.',
              uncertaintyNote:
                'Cite the official duration ("18 hours in Zone B") and exact review date ("2026-12-05").',
              evidenceSourceIds: ['SRC-MUNI-WATER-2026'],
              nextNodeId: 's3-verify-helpline',
            },
          ],
        },
        {
          id: 's3-verify-helpline',
          prompt:
            'The viral image prints a mobile number for "Emergency Water Waiver." How do you verify contact numbers before calling?',
          plainPrompt:
            'The viral image shows a phone number for "Water Help." How should you check if that number is real?',
          viralMessage: {
            isFictional: true,
            channel: 'Edited Poster Image',
            senderLabel: 'Unknown Graphic',
            claimedJurisdiction: 'Suryapur Water Helpline',
            claimedDate: '2026-12-05',
            messageText:
              '"Call 90000-XXXXX (Fictional Sample Number) immediately with your bank details to waive water penalty!"',
            plainMessageText:
              '"Call 90000-XXXXX right now with your bank details to cancel water fine!"',
            clues: [
              {
                id: 'clue-s3-number',
                kind: 'source',
                label: 'Inspect Number Type',
                detail:
                  'A personal 10-digit mobile number printed on an unverified image asking for bank details is a major impersonation risk.',
                plainDetail:
                  'A random mobile number on a picture asking for bank details is not a safe city helpline.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s3-2',
              penaltyPoints: 0,
              text: 'Cross-check helpline numbers on your printed municipal water bill or official .gov.in portal—never from an edited image.',
              plainText:
                'Check the helpline number on your official water bill or the official city website.',
            },
          ],
          preferredOptionId: 's3-opt-bill-helpline',
          preferredEvidenceSummary:
            'Using helpline numbers printed on official bills or .gov.in directories prevents vishing (voice phishing) scams.',
          options: [
            {
              id: 's3-opt-bill-helpline',
              label: 'Cross-check the helpline on the official municipal portal or printed water bill',
              plainLabel: 'Check the helpline on your official water bill or city website',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 15,
                dateContext: 5,
                uncertaintyClarity: 5,
                safeSharing: 15,
              },
              reasoning:
                'Official bills and verified .gov.in portals provide authentic toll-free or municipal helpline numbers that never request OTPs or bank PINs.',
              plainReasoning:
                'Using the number from your official bill keeps you safe from phone scams.',
              uncertaintyNote:
                'Never share bank details, UPI PINs, or OTPs over any inbound or screenshot-sourced phone call.',
              evidenceSourceIds: ['SRC-MUNI-WATER-2026', 'SRC-CERTIN-SAFETY-2026'],
              nextNodeId: null,
            },
            {
              id: 's3-opt-call-image-num',
              label: 'Call the number on the image to ask if they are official',
              plainLabel: 'Call the number in the picture and ask if they are real',
              outcomeKind: 'unverified_risk',
              points: 0,
              metricDeltas: {
                sourceCheck: -10,
                dateContext: 0,
                uncertaintyClarity: -5,
                safeSharing: -10,
              },
              reasoning:
                'An impersonator answering that number will simply say "Yes, we are official" and try to extract sensitive details.',
              plainReasoning:
                'A scammer will always say they are real if you call their own number.',
              uncertaintyNote:
                'Always verify contact details from an independent official directory.',
              evidenceSourceIds: ['SRC-VIRAL-FORWARD-UNVERIFIED'],
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'stage-4-safe-action',
      order: 4,
      domain: 'verification_action_escalation',
      i18nTitleKey: 'triageArena.stage4Title',
      title: 'Stage 4: Explaining Uncertainty & Safe Sharing',
      plainTitle: 'Stage 4: Explaining Unsure Claims & Sharing Safely',
      objective:
        'Craft non-partisan, plain-language replies that explain what is verified, what remains uncertain, and how to report suspicious claims safely.',
      plainObjective:
        'Practice writing calm, clear replies that explain what is checked and what is still unsure.',
      entryNodeId: 's4-family-reply',
      nodes: [
        {
          id: 's4-family-reply',
          prompt:
            'An older relative forwards a mixed civic claim containing half-accurate road closure timing and an unverified compensation rumour. What reply works best?',
          plainPrompt:
            'A family member shares a message with a real road timing mixed with an unchecked payout rumor. How should you reply?',
          viralMessage: {
            isFictional: true,
            channel: 'Family Messaging Group',
            senderLabel: 'Relative (Good Intent)',
            claimedJurisdiction: 'Suryapur Traffic & Welfare',
            claimedDate: '2026-12-08',
            messageText:
              '"Road near Ward 12 Market closed 8 AM–2 PM on Sunday for cable work. Also heard everyone on this street gets Rs. 1,000 inconvenience voucher via link below!"',
            plainMessageText:
              '"Market road closed Sunday 8 AM–2 PM. Also heard everyone gets Rs. 1,000 from this link!"',
            clues: [
              {
                id: 'clue-s4-mix',
                kind: 'context',
                label: 'Separate Verified Part from Unverified Part',
                detail:
                  'Mixed messages pair a plausible local update with an unverified payout link to gain trust.',
                plainDetail:
                  'Mixing one true detail with one fake link makes the whole message seem real.',
              },
              {
                id: 'clue-s4-tone',
                kind: 'uncertainty',
                label: 'Check Non-Persuasive Tone',
                detail:
                  'Calmly stating what is confirmed vs unconfirmed works better than lecturing or political argument.',
                plainDetail:
                  'A friendly, clear note works much better than scolding someone in a family chat.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s4-1',
              penaltyPoints: 0,
              text: 'Acknowledge the helpful intent, confirm only what has a dated official notice, and explicitly flag the compensation link as unverified.',
              plainText:
                'Thank them calmly, confirm only the checked part, and mark the money link as unverified.',
            },
          ],
          preferredOptionId: 's4-opt-calm-split',
          preferredEvidenceSummary:
            'Separating verified dated facts from unverified claims—without shaming or partisan framing—helps communities pause before sharing.',
          options: [
            {
              id: 's4-opt-calm-split',
              label: 'Reply calmly: confirm only dated official notices, flag the payout link as unverified, and remind everyone not to enter OTPs',
              plainLabel: 'Reply kindly: share what is officially checked, mark the money link unverified, and warn against OTPs',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 10,
                dateContext: 10,
                uncertaintyClarity: 15,
                safeSharing: 15,
              },
              reasoning:
                'Calm, evidence-based clarification builds shared verification habits and clearly marks uncertainty where official records are missing.',
              plainReasoning:
                'Your kind and clear reply helps the whole family stay safe without any argument.',
              uncertaintyNote:
                'If the Sunday road closure itself lacks a municipal bulletin, say: "Road closure not confirmed on the official noticeboard yet."',
              evidenceSourceIds: ['SRC-PIB-FACTCHECK-2026', 'SRC-CERTIN-SAFETY-2026'],
              nextNodeId: 's4-archive-report',
            },
            {
              id: 's4-opt-scold',
              label: 'Reply angrily blaming the sender for spreading fake news',
              plainLabel: 'Reply angrily and scold your relative',
              outcomeKind: 'cautious_partial',
              points: 10,
              metricDeltas: {
                sourceCheck: 5,
                dateContext: 0,
                uncertaintyClarity: 0,
                safeSharing: 5,
              },
              reasoning:
                'While you stopped the link, hostile replies make people defensive and less likely to ask before forwarding next time.',
              plainReasoning:
                'Scolding stops the link today, but makes people afraid to ask questions next time.',
              uncertaintyNote:
                'Keep civic verification constructive, neutral, and focused on evidence quality.',
              evidenceSourceIds: ['SRC-PIB-FACTCHECK-2026'],
              nextNodeId: 's4-archive-report',
            },
          ],
        },
        {
          id: 's4-archive-report',
          prompt:
            'Finally, how should you document or report a suspected civic phishing forward safely?',
          plainPrompt:
            'What is the safest way to report a suspected fake government message?',
          viralMessage: {
            isFictional: true,
            channel: 'Safety Reporting Checklist',
            senderLabel: 'Player Triage Wrap-Up',
            claimedJurisdiction: 'National / Municipal Reporting',
            claimedDate: '2026-12-08',
            messageText:
              'You want to warn local volunteers and report the suspicious forward so others do not fall for it.',
            plainMessageText:
              'You want to warn neighbours and report the suspicious message safely.',
            clues: [
              {
                id: 'clue-s4-privacy',
                kind: 'context',
                label: 'Protect Personal Information',
                detail:
                  'Never enter fake or real Aadhaar, bank, or password details into suspicious forms "to test them," and redact bystander phone numbers before sharing warnings.',
                plainDetail:
                  'Never type Aadhaar, bank, or password info into a bad site—and hide personal phone numbers when warning others.',
              },
            ],
          },
          hints: [
            {
              id: 'hint-s4-2',
              penaltyPoints: 0,
              text: 'Report via official cyber/fact-check channels with redacted screenshots and dated observations.',
              plainText:
                'Use official reporting portals and hide any personal phone numbers or IDs.',
            },
          ],
          preferredOptionId: 's4-opt-safe-report',
          preferredEvidenceSummary:
            'Reporting via official cyber safety channels with redacted screenshots and clear dates helps protect others without exposing personal data.',
          options: [
            {
              id: 's4-opt-safe-report',
              label: 'Save redacted evidence (no personal IDs/phone numbers) and report through official cyber/fact-check channels',
              plainLabel: 'Hide personal details and report through official safety portals',
              outcomeKind: 'verified_match',
              points: 25,
              metricDeltas: {
                sourceCheck: 10,
                dateContext: 10,
                uncertaintyClarity: 10,
                safeSharing: 20,
              },
              reasoning:
                'Redacting personal identifiers while documenting the suspicious domain, claimed date, and jurisdiction supports safe public verification.',
              plainReasoning:
                'Reporting safely with personal details hidden helps protect the community.',
              uncertaintyNote:
                'Remember: this arena is educational practice only—for real financial or cyber emergencies, use official reporting portals.',
              evidenceSourceIds: ['SRC-CERTIN-SAFETY-2026', 'SRC-PIB-FACTCHECK-2026'],
              nextNodeId: null,
            },
            {
              id: 's4-opt-test-form',
              label: 'Open the suspicious link and submit sample details to see what happens next',
              plainLabel: 'Open the bad link and type test details to see where it goes',
              outcomeKind: 'unverified_risk',
              points: 0,
              metricDeltas: {
                sourceCheck: -5,
                dateContext: 0,
                uncertaintyClarity: -5,
                safeSharing: -20,
              },
              reasoning:
                'Visiting unverified phishing pages can expose device metadata, trigger malware downloads, or normalize unsafe interactions.',
              plainReasoning:
                'Opening suspicious links can put your phone or computer at risk.',
              uncertaintyNote:
                'Inspect link text passively; never interact with suspected credential-harvesting forms.',
              evidenceSourceIds: ['SRC-CERTIN-SAFETY-2026'],
              nextNodeId: null,
            },
          ],
        },
      ],
    },
  ],
};
