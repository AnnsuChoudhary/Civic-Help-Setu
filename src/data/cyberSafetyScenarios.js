/**
 * @file cyberSafetyScenarios.js
 * @description Fictional, schema-validated multi-room cyber-safety scenario pack (#3539).
 * Covers phishing, OTP theft, fake portals, impersonation, and safe reporting using
 * mock screens only — zero real passwords, OTPs, Aadhaar, or bank details.
 */

import {
  CYBER_ESCAPE_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './cyberSafetySchema.js';

export const CYBER_SAFETY_DATA_VERSION = '2026.12.1';

export const CYBER_SAFETY_SOURCES = [
  {
    id: 'SRC-MHA-I4C-1930',
    title: 'National Cyber Crime Reporting Portal & Helpline 1930',
    authorityName: 'Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs',
    jurisdiction: 'All India (National)',
    effectiveDate: '2021-08-30',
    reviewedAt: '2026-12-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://cybercrime.gov.in/',
    summary:
      'Official national portal and 1930 financial cyber-fraud helpline for reporting phishing, OTP fraud, impersonation, and unauthorized account access.',
  },
  {
    id: 'SRC-CERTIN-ADVISORY',
    title: 'CERT-In Citizen Advisory on Phishing, Smishing & Malicious Links',
    authorityName: 'Indian Computer Emergency Response Team (CERT-In)',
    jurisdiction: 'All India (National)',
    effectiveDate: '2022-04-28',
    reviewedAt: '2026-11-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.cert-in.org.in/',
    summary:
      'Guidance on verifying official .gov.in / .nic.in domains, avoiding shortened URLs and unknown .apk files, and reporting phishing incidents.',
  },
  {
    id: 'SRC-DOT-CHAKSHU',
    title: 'Sanchar Saathi — Chakshu Report Suspected Fraud Communications',
    authorityName: 'Department of Telecommunications (DoT), Government of India',
    jurisdiction: 'All India (Telecom)',
    effectiveDate: '2024-03-04',
    reviewedAt: '2026-12-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://sancharsaathi.gov.in/',
    summary:
      'Official citizen portal to report suspected fraud calls, SMS, or WhatsApp impersonation claiming KYC suspension or fake government notices.',
  },
  {
    id: 'SRC-RBI-KEHTA-HAI',
    title: 'RBI Safe Digital Banking — Never Share OTP, PIN, or Remote Access',
    authorityName: 'Reserve Bank of India (RBI)',
    jurisdiction: 'All India (Banking & Digital Payments)',
    effectiveDate: '2023-07-15',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://www.rbi.org.in/',
    summary:
      'Clarifies that no bank, regulator, or public portal ever requests OTPs, PINs, screen-sharing apps, or QR scans to receive money or keep accounts active.',
  },
  {
    id: 'SRC-UIDAI-DOMAIN-STALE',
    title: 'Official Portal Domain & Masked Document Hygiene Notice',
    authorityName: 'Citizen Digital Safety Archive (Dated Official Bulletin)',
    jurisdiction: 'All India (Public Portals)',
    effectiveDate: '2023-02-10',
    reviewedAt: '2025-10-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://uidai.gov.in/',
    summary:
      'Verify official .gov.in portal endings before downloading or sharing civic records. Flagged for periodic re-verification (>180 days since last review).',
  },
  {
    id: 'SRC-UNVERIFIED-FORWARD',
    title: 'Unverified Forwarded "Instant Cyber Recovery Agent" Tip Sheet',
    authorityName: 'Unverified Social Media Forward (Community Flagged)',
    jurisdiction: 'Unverified / Informal',
    effectiveDate: '2025-05-01',
    reviewedAt: '2025-05-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Flagged unverified forward claiming private agents can unlock frozen accounts for a fee. Never pay private recovery agents or share credentials.',
  },
];

export const CYBER_SAFETY_SCENARIOS = {
  'ACCT-CITIZEN-SYNTH-01': {
    id: 'ACCT-CITIZEN-SYNTH-01',
    synthetic: true,
    availability: 'available',
    fictionalAccountAlias: 'Asha Nagarik — Fictional Civic Account (SYNTH-USER-01)',
    jurisdiction: 'All India (Fictional Municipal & Citizen Services Portal)',
    effectiveDate: '2026-12-01',
    title: {
      standard: 'Scenario A: Defend Fictional Citizen Account SYNTH-USER-01',
      plain: 'Scenario A: Protect Fake Citizen Account SYNTH-USER-01',
    },
    summary: {
      standard:
        'A fictional municipal service account receives coordinated phishing, OTP theft, lookalike portal, and impersonation attempts. Use mock screens only to contain the threat and report safely.',
      plain:
        'A fake citizen service account gets fake messages, OTP scam calls, lookalike websites, and fake officer chats. Inspect each mock screen and choose the safest steps.',
    },
    baselineMetrics: {
      phishingDefense: 55,
      otpHygiene: 60,
      urlVerification: 50,
      impersonationResistance: 55,
      safeReporting: 50,
    },
    verifiedSourceIds: [
      'SRC-MHA-I4C-1930',
      'SRC-CERTIN-ADVISORY',
      'SRC-DOT-CHAKSHU',
      'SRC-RBI-KEHTA-HAI',
    ],
  },
  'ACCT-SENIOR-SYNTH-02': {
    id: 'ACCT-SENIOR-SYNTH-02',
    synthetic: true,
    availability: 'available',
    fictionalAccountAlias: 'Kiran Pension Helper — Fictional Account (SYNTH-USER-02)',
    jurisdiction: 'All India (Fictional Pension & Subsidy Portal)',
    effectiveDate: '2026-12-01',
    title: {
      standard: 'Scenario B: Defend Fictional Pension Service Account SYNTH-USER-02',
      plain: 'Scenario B: Protect Fake Pension Account SYNTH-USER-02',
    },
    summary: {
      standard:
        'Practice defending a fictional pensioner service profile targeted by urgent KYC suspension SMS, screen-sharing traps, and "digital arrest" impersonation calls.',
      plain:
        'Practice protecting a fake pension account from urgent scam SMS, screen-sharing tricks, and fake police or officer calls.',
    },
    baselineMetrics: {
      phishingDefense: 45,
      otpHygiene: 50,
      urlVerification: 45,
      impersonationResistance: 45,
      safeReporting: 45,
    },
    verifiedSourceIds: [
      'SRC-MHA-I4C-1930',
      'SRC-CERTIN-ADVISORY',
      'SRC-DOT-CHAKSHU',
      'SRC-RBI-KEHTA-HAI',
    ],
  },
  'ACCT-REGIONAL-DRAFT-03': {
    id: 'ACCT-REGIONAL-DRAFT-03',
    synthetic: true,
    availability: 'unavailable',
    fictionalAccountAlias: 'State Portal Pack — Pending Review (SYNTH-DRAFT-03)',
    title: {
      standard: 'Scenario C: State Cyber-Cell Regional Drill (Pending Verification)',
      plain: 'Scenario C: State Cyber-Safety Drill (Not Ready Yet)',
    },
    summary: {
      standard:
        'Regional state cyber-cell escalation numbers and portal aliases are awaiting dated source review.',
      plain: 'State-specific helpline numbers are still being checked and cannot be loaded yet.',
    },
    unavailableReason: {
      standard:
        'This regional scenario pack is marked unavailable until state-level cyber-cell helpline references complete official source verification. Please select Scenario A or B.',
      plain:
        'This state scenario is not ready because official links are still being checked. Choose Scenario A or B instead.',
    },
  },
};

export const CYBER_SAFETY_ROOMS = [
  {
    id: 'room-1-phishing',
    order: 1,
    domain: 'phishing',
    title: {
      standard: 'Room 1: Phishing Alert — Urgent Subsidy Suspension',
      plain: 'Room 1: Spotting a Fake Urgent Message',
      i18nKey: 'cyberEscape.room1Title',
    },
    objective: {
      standard:
        'Inspect synthetic SMS and email alerts targeting SYNTH-USER-01 without opening shortened links or unknown attachments.',
      plain:
        'Check the fake SMS and email carefully without tapping short links or opening unknown files.',
    },
    entryNodeId: 'r1-n1-sms',
    nodes: [
      {
        id: 'r1-n1-sms',
        prompt: {
          standard:
            'Your fictional service account receives an urgent SMS claiming your subsidy profile will be suspended in 2 hours unless you click a shortened link. What is your safest first action?',
          plain:
            'You get a fake urgent text saying your account will close in 2 hours unless you tap a short link. What should you do first?',
        },
        mockScreen: {
          id: 'MOCK-SMS-R1-01',
          kind: 'mock_sms',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock SMS Inbox — Fictional Alert Preview',
            plain: 'Fake Text Message Screen (Practice Only)',
          },
          headerLine: 'Sender: AX-CIVIC-ALT (Unverified Header) • 14:02 IST',
          lines: [
            {
              standard:
                'URGENT: Your Civic Service Account SYNTH-USER-01 will be BLOCKED in 2 hrs due to pending e-KYC.',
              plain:
                'URGENT: Your Civic Account SYNTH-USER-01 will be BLOCKED in 2 hours because KYC is pending.',
            },
            {
              standard: 'Verify immediately at: bit.ly/civic-kyc-fast or lose benefits.',
              plain: 'Tap now: bit.ly/civic-kyc-fast or lose your benefits.',
            },
          ],
          clues: [
            {
              id: 'clue-r1-urgency',
              label: { standard: '2-hour threat', plain: '2-hour scare tactic' },
              finding: {
                standard: 'Artificial countdown pressure is a classic phishing signal.',
                plain: 'Scammers rush you with a short deadline so you stop checking.',
              },
            },
            {
              id: 'clue-r1-shorturl',
              label: { standard: 'bit.ly short link', plain: 'Shortened web link' },
              finding: {
                standard: 'Official government portals use verified .gov.in or .nic.in domains, not public URL shorteners.',
                plain: 'Real government offices use .gov.in links, not hidden short links.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r1-n1-1',
            text: {
              standard: 'Look at the URL destination: shortened links hide the real domain name.',
              plain: 'Short links hide where the website really goes.',
            },
          },
          {
            id: 'hint-r1-n1-2',
            text: {
              standard: 'Always open the official portal via a known bookmark rather than tapping an SMS link.',
              plain: 'Open the real government website yourself instead of tapping links in texts.',
            },
          },
        ],
        preferredOptionId: 'r1-n1-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'CERT-In and DoT Chakshu guidance advise ignoring urgent shortened SMS links, checking account status only on verified .gov.in portals, and reporting the SMS.',
          plain:
            'Official cyber-safety rules say: never tap short links in urgent texts. Open the real .gov.in website yourself and report the fake message.',
        },
        options: [
          {
            id: 'r1-n1-opt-safe',
            label: {
              standard: 'Do not tap the link; check status via official .gov.in bookmark and report SMS',
              plain: 'Do not tap the link; open the real .gov.in site yourself and report the text',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 12,
              otpHygiene: 4,
              urlVerification: 10,
              impersonationResistance: 4,
              safeReporting: 8,
            },
            reasoning: {
              standard:
                'Strong containment: navigating independently to a verified .gov.in portal avoids credential harvesting while preserving the SMS for reporting.',
              plain:
                'Great choice! Going to the real .gov.in site yourself keeps your account safe from fake links.',
            },
            nextNodeId: 'r1-n2-email',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY', 'SRC-DOT-CHAKSHU'],
          },
          {
            id: 'r1-n1-opt-caution',
            label: {
              standard: 'Reply "STOP" to the SMS and ask the sender which department they represent',
              plain: 'Reply to the text message to ask who sent it',
            },
            points: 8,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 2,
              otpHygiene: 0,
              urlVerification: 0,
              impersonationResistance: -2,
              safeReporting: 2,
            },
            reasoning: {
              standard:
                'Replying confirms your phone number is active and invites follow-up scam calls, even though you avoided tapping the link.',
              plain:
                'Replying tells scammers your number works, which can lead to more scam calls.',
            },
            nextNodeId: 'r1-n2-email',
            evidenceSourceIds: ['SRC-DOT-CHAKSHU'],
          },
          {
            id: 'r1-n1-opt-risk',
            label: {
              standard: 'Tap bit.ly/civic-kyc-fast quickly before the 2-hour deadline expires',
              plain: 'Tap the short link fast before the 2 hours run out',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -15,
              otpHygiene: -6,
              urlVerification: -12,
              impersonationResistance: -4,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'High risk: urgent countdowns with shortened URLs route victims to credential-stealing clone sites or malware downloads.',
              plain:
                'Danger! Tapping rushed short links sends you to fake websites that try to steal your login.',
            },
            nextNodeId: 'r1-n2-email',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY'],
          },
        ],
      },
      {
        id: 'r1-n2-email',
        prompt: {
          standard:
            'Moments later, a follow-up email arrives with an attachment named "Civic_KYC_App.apk" and a Reply-To address on a private domain. How do you respond?',
          plain:
            'Next, an email arrives with a file called "Civic_KYC_App.apk" and a strange reply address. What do you do?',
        },
        mockScreen: {
          id: 'MOCK-EMAIL-R1-02',
          kind: 'mock_chat',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Email Header & Attachment Preview',
            plain: 'Fake Email & File Preview (Practice Only)',
          },
          headerLine: 'From: Civic Desk <alerts@civic-update-help.com> • Attachment: Civic_KYC_App.apk',
          lines: [
            {
              standard: 'Reply-To: verify-desk@civic-update-help.com (Not .gov.in)',
              plain: 'Reply-To: verify-desk@civic-update-help.com (Not a .gov.in email)',
            },
            {
              standard: 'Subject: Install Civic_KYC_App.apk to restore SYNTH-USER-01 access.',
              plain: 'Subject: Install Civic_KYC_App.apk to keep your account open.',
            },
          ],
          clues: [
            {
              id: 'clue-r1-apk',
              label: { standard: '.apk file attachment', plain: 'Unknown .apk app file' },
              finding: {
                standard: 'Unknown .apk installers sent by email or chat often steal SMS OTPs silently.',
                plain: 'Unknown .apk files can spy on your phone and steal your OTP messages.',
              },
            },
            {
              id: 'clue-r1-replyto',
              label: { standard: 'civic-update-help.com', plain: 'Private .com email address' },
              finding: {
                standard: 'Civic portals do not send official KYC installers from lookalike .com domains.',
                plain: 'Real public offices do not send apps from random .com emails.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r1-n2-1',
            text: {
              standard: 'Never install .apk files received over email, SMS, or messaging apps.',
              plain: 'Never install app files (.apk) sent in emails or chats.',
            },
          },
        ],
        preferredOptionId: 'r1-n2-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'CERT-In advisories warn that malicious .apk attachments harvest SMS OTPs and device permissions; never install apps outside verified official app stores.',
          plain:
            'Never install .apk files from emails or messages—they can steal your text OTPs.',
        },
        options: [
          {
            id: 'r1-n2-opt-safe',
            label: {
              standard: 'Leave attachment unopened, capture sender header screenshot, and mark as phishing',
              plain: 'Do not open the file; save a screenshot and mark it as a scam email',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 10,
              otpHygiene: 6,
              urlVerification: 6,
              impersonationResistance: 4,
              safeReporting: 8,
            },
            reasoning: {
              standard:
                'Keeping the .apk unopened prevents device spyware while preserving header evidence for incident reporting.',
              plain:
                'Safe move! Leaving the file closed protects your phone and saves proof for reporting.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY'],
          },
          {
            id: 'r1-n2-opt-caution',
            label: {
              standard: 'Forward the email and attachment to a friend so they can test if it works',
              plain: 'Forward the email and file to a friend to check',
            },
            points: 6,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: -2,
              otpHygiene: 0,
              urlVerification: 0,
              impersonationResistance: 0,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Forwarding malicious links or .apk files puts friends or family at risk of accidental infection.',
              plain:
                'Sending scam files to others can put their phones at risk too.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY'],
          },
          {
            id: 'r1-n2-opt-risk',
            label: {
              standard: 'Download and install Civic_KYC_App.apk to complete verification faster',
              plain: 'Download and install the .apk app file',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -12,
              otpHygiene: -18,
              urlVerification: -4,
              impersonationResistance: -4,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Severe compromise risk: rogue .apk installers request SMS-read permissions to intercept OTPs silently.',
              plain:
                'Very risky! Fake .apk apps can read your text messages and steal OTPs.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY', 'SRC-RBI-KEHTA-HAI'],
          },
        ],
      },
    ],
  },
  {
    id: 'room-2-otp-theft',
    order: 2,
    domain: 'otp_theft',
    title: {
      standard: 'Room 2: OTP Theft & Screen-Share Trap',
      plain: 'Room 2: Stopping OTP & Screen-Share Scams',
      i18nKey: 'cyberEscape.room2Title',
    },
    objective: {
      standard:
        'Defend your fictional account against voice calls demanding OTP read-backs or remote screen-sharing tools.',
      plain:
        'Handle fake support calls that ask for your OTP code or want to view your phone screen.',
    },
    entryNodeId: 'r2-n1-call',
    nodes: [
      {
        id: 'r2-n1-call',
        prompt: {
          standard:
            'A caller claiming to be from "Civic Account Security" says a wrong payout was triggered and asks you to read out the 6-digit synthetic OTP just sent to your phone to cancel it. What do you do?',
          plain:
            'Someone calls pretending to be support and asks for your 6-digit OTP to cancel a fake payment. What do you do?',
        },
        mockScreen: {
          id: 'MOCK-CALL-R2-01',
          kind: 'mock_call_transcript',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Call Transcript — Synthetic Caller ID',
            plain: 'Fake Support Call Script (Practice Only)',
          },
          headerLine: 'Caller: +91-90000-00104 (Fictional Unknown Mobile) • Duration: 00:42',
          lines: [
            {
              standard:
                'Caller: "Sir/Madam, your SYNTH-USER-01 payout is stuck. Read the 6-digit OTP (example: 482910) to block the wrong transfer immediately."',
              plain:
                'Caller: "Your account payment is stuck. Tell me the 6-digit OTP (example: 482910) right now to cancel it."',
            },
            {
              standard:
                'System Alert Banner: Real SMS OTPs authorize logins or debits—they are NEVER needed to cancel or receive funds.',
              plain:
                'Reminder: OTP codes are used to approve logins or payments—never to cancel them.',
            },
          ],
          clues: [
            {
              id: 'clue-r2-mobile',
              label: { standard: 'Personal mobile number', plain: 'Unknown mobile caller' },
              finding: {
                standard: 'Callers from unverified mobile numbers demanding OTPs are impersonators.',
                plain: 'Real support does not call from random mobile numbers asking for OTPs.',
              },
            },
            {
              id: 'clue-r2-cancel-lie',
              label: { standard: '"OTP to cancel"', plain: 'Asking OTP to stop a payment' },
              finding: {
                standard: 'Sharing an OTP completes the attacker’s takeover or transaction instead of stopping it.',
                plain: 'Giving the OTP lets the scammer log in or take money.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r2-n1-1',
            text: {
              standard: 'RBI and portal advisories state that OTPs are strictly private—never needed to cancel a request or receive money.',
              plain: 'No real office or bank ever asks for your OTP over the phone.',
            },
          },
        ],
        preferredOptionId: 'r2-n1-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'RBI Kehta Hai and MHA I4C state clearly: never share an OTP, PIN, or password with any caller, even if they claim to be cancelling a mistake.',
          plain:
            'Never share an OTP with anyone on a call, even if they say they are helping you cancel an error.',
        },
        options: [
          {
            id: 'r2-n1-opt-safe',
            label: {
              standard: 'Refuse OTP, hang up immediately, and note the fictional caller number for reporting',
              plain: 'Say no, hang up right away, and write down the number to report it',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 15,
              urlVerification: 2,
              impersonationResistance: 10,
              safeReporting: 6,
            },
            reasoning: {
              standard:
                'Ending the call immediately cuts off social engineering and keeps your OTP strictly confidential.',
              plain:
                'Well done! Hanging up protects your OTP and stops the scammer.',
            },
            nextNodeId: 'r2-n2-screenshare',
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI', 'SRC-DOT-CHAKSHU'],
          },
          {
            id: 'r2-n1-opt-caution',
            label: {
              standard: 'Stay on the call for 5 minutes asking them questions while withholding the OTP',
              plain: 'Keep talking on the call to test them without giving the OTP',
            },
            points: 8,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 4,
              urlVerification: 0,
              impersonationResistance: -2,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Prolonging the call gives skilled social engineers more time to pivot to screen-sharing or secondary tricks.',
              plain:
                'Staying on the line gives scammers more chances to trick you.',
            },
            nextNodeId: 'r2-n2-screenshare',
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI'],
          },
          {
            id: 'r2-n1-opt-risk',
            label: {
              standard: 'Read the 6-digit OTP aloud so the caller can cancel the wrong transfer',
              plain: 'Read the 6-digit OTP to the caller to stop the transfer',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -22,
              urlVerification: 0,
              impersonationResistance: -10,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Account takeover risk: reading an OTP hands the attacker direct authorization to hijack SYNTH-USER-01.',
              plain:
                'Danger! Telling them your OTP gives them the key to take over your account.',
            },
            nextNodeId: 'r2-n2-screenshare',
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI', 'SRC-MHA-I4C-1930'],
          },
        ],
      },
      {
        id: 'r2-n2-screenshare',
        prompt: {
          standard:
            'The caller calls back from another number asking you to install a remote-access screen-sharing app ("QuickView-Demo") so they can "fix the portal screen". What is the safe decision?',
          plain:
            'They call again asking you to install a screen-sharing app so they can "see and fix" your screen. What should you do?',
        },
        mockScreen: {
          id: 'MOCK-SMS-R2-02',
          kind: 'mock_sms',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Prompt — Remote Screen-Share Request',
            plain: 'Fake Screen-Sharing Request (Practice Only)',
          },
          headerLine: 'Message: Install Remote Viewer "QuickView-Demo" & share 9-digit pairing code',
          lines: [
            {
              standard:
                'Caller instruction: "Open QuickView-Demo and grant full screen access so our helpdesk can verify your OTP banner."',
              plain:
                'Caller says: "Open QuickView-Demo and let us view your screen to verify your account."',
            },
          ],
          clues: [
            {
              id: 'clue-r2-screenshare',
              label: { standard: 'Remote screen access', plain: 'Viewing your phone screen' },
              finding: {
                standard: 'Screen-sharing lets attackers read incoming OTP notifications and control your device.',
                plain: 'Screen-sharing lets scammers watch every OTP and tap on your phone.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r2-n2-1',
            text: {
              standard: 'Legitimate citizen service desks never ask you to install remote-control or screen-sharing apps.',
              plain: 'Real support teams never ask to share or control your phone screen.',
            },
          },
        ],
        preferredOptionId: 'r2-n2-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'RBI and CERT-In advisories explicitly warn against granting remote screen access, as attackers capture live OTP popups and banking actions.',
          plain:
            'Never install screen-sharing apps for callers; they can watch your OTPs appear on screen.',
        },
        options: [
          {
            id: 'r2-n2-opt-safe',
            label: {
              standard: 'Decline screen-sharing, block caller, and verify account settings yourself',
              plain: 'Refuse screen-sharing, block the number, and check your account yourself',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 14,
              urlVerification: 2,
              impersonationResistance: 8,
              safeReporting: 6,
            },
            reasoning: {
              standard:
                'Refusing remote access prevents silent OTP snooping and keeps device control exclusively with you.',
              plain:
                'Great job! Saying no to screen-sharing keeps your phone and OTPs private.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI', 'SRC-CERTIN-ADVISORY'],
          },
          {
            id: 'r2-n2-opt-caution',
            label: {
              standard: 'Take screenshots of your account dashboard and send them on chat instead',
              plain: 'Send screenshots of your account screen in chat instead',
            },
            points: 8,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 2,
              urlVerification: 0,
              impersonationResistance: -4,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Even screenshots can expose application IDs, partial phone numbers, or session clues to impersonators.',
              plain:
                'Screenshots can still leak personal details or case numbers to scammers.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY'],
          },
          {
            id: 'r2-n2-opt-risk',
            label: {
              standard: 'Install QuickView-Demo and share the pairing code for 2 minutes',
              plain: 'Install the screen-share app and give them the code',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -20,
              urlVerification: 0,
              impersonationResistance: -12,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Critical exposure: remote viewing allows attackers to trigger and read OTPs directly off your screen.',
              plain:
                'Danger! With screen-sharing on, scammers see your OTPs and can control your apps.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI'],
          },
        ],
      },
    ],
  },
  {
    id: 'room-3-fake-portals',
    order: 3,
    domain: 'fake_portals',
    title: {
      standard: 'Room 3: Fake Portals & Lookalike Domains',
      plain: 'Room 3: Spotting Fake Lookalike Websites',
      i18nKey: 'cyberEscape.room3Title',
    },
    objective: {
      standard:
        'Inspect a synthetic browser address bar and fake QR fee prompt to distinguish official .gov.in portals from typosquatted clones.',
      plain:
        'Check the fake website address bar and fake QR payment page to spot a clone website.',
    },
    entryNodeId: 'r3-n1-urlbar',
    nodes: [
      {
        id: 'r3-n1-urlbar',
        prompt: {
          standard:
            'A search ad leads to a clone portal styled like Civic Help Setu. Notice the address bar shows HTTPS with a padlock, but the domain ends in ".co" instead of ".gov.in". What does the padlock mean here?',
          plain:
            'A search ad opens a copycat website that looks official and has a padlock icon, but ends in ".co" instead of ".gov.in". What should you do?',
        },
        mockScreen: {
          id: 'MOCK-PORTAL-R3-01',
          kind: 'mock_portal',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Browser Address Bar — Lookalike Portal Inspection',
            plain: 'Fake Website Address Bar (Practice Only — No Real Login)',
          },
          headerLine: '🔒 https://civic-setu-kyc-update.co/citizen-login (Synthetic Clone Preview)',
          lines: [
            {
              standard:
                'Mock Page Banner: "Official Citizen Renewal Portal — Enter fictional account ID & synthetic passcode below (Demo Display Only; No Input Fields Active)."',
              plain:
                'Fake Page Message: "Official Renewal Site — Enter your account details (Mock display only; nothing is typed here)."',
            },
            {
              standard:
                'Domain Check: Ends in ".co" (commercial lookalike) rather than verified ".gov.in" or ".nic.in".',
              plain:
                'Web Address Clue: Ends in ".co", NOT ".gov.in" or ".nic.in".',
            },
          ],
          clues: [
            {
              id: 'clue-r3-padlock',
              label: { standard: 'HTTPS padlock myth', plain: 'Padlock icon trick' },
              finding: {
                standard: 'HTTPS padlock only encrypts traffic to the site—scam sites also get HTTPS certificates.',
                plain: 'Even fake websites can have a padlock icon. Always read the web address ending!',
              },
            },
            {
              id: 'clue-r3-tld',
              label: { standard: '.co instead of .gov.in', plain: 'Wrong .co ending' },
              finding: {
                standard: 'Indian government civic portals use .gov.in or .nic.in domains.',
                plain: 'Real government portals end in .gov.in or .nic.in.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r3-n1-1',
            text: {
              standard: 'A padlock icon does NOT prove a site is official; always inspect the domain suffix before `.com` or `.co`.',
              plain: 'A padlock does not mean a website is real. Check if it ends in .gov.in.',
            },
          },
        ],
        preferredOptionId: 'r3-n1-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'CERT-In and UIDAI domain guidance emphasize verifying the exact `.gov.in` / `.nic.in` domain rather than relying on search ads or the browser padlock icon.',
          plain:
            'Always check for `.gov.in` or `.nic.in` in the address bar and never trust a site just because it has a padlock or search ad.',
        },
        options: [
          {
            id: 'r3-n1-opt-safe',
            label: {
              standard: 'Close the .co tab immediately, capture the fake URL for reporting, and navigate via official .gov.in directory',
              plain: 'Close the fake .co tab, note the web address to report it, and open the real .gov.in site',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 6,
              otpHygiene: 6,
              urlVerification: 16,
              impersonationResistance: 4,
              safeReporting: 6,
            },
            reasoning: {
              standard:
                'Checking the exact domain suffix stops typosquatting attacks even when the clone uses HTTPS.',
              plain:
                'Smart check! Spotting ".co" instead of ".gov.in" keeps you off the fake website.',
            },
            nextNodeId: 'r3-n2-qrpay',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY', 'SRC-UIDAI-DOMAIN-STALE'],
          },
          {
            id: 'r3-n1-opt-caution',
            label: {
              standard: 'Type fake test text into the clone page to see what error message appears',
              plain: 'Type random fake words into the fake page to test what happens',
            },
            points: 6,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 0,
              urlVerification: 2,
              impersonationResistance: 0,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Interacting with phishing forms can expose browser metadata or trigger malicious redirects.',
              plain:
                'Typing on fake pages can still trigger unsafe redirects—best to close it right away.',
            },
            nextNodeId: 'r3-n2-qrpay',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY'],
          },
          {
            id: 'r3-n1-opt-risk',
            label: {
              standard: 'Trust the site because it displays the HTTPS padlock and official-looking logo',
              plain: 'Trust the website because it has a padlock icon and government logo',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -6,
              otpHygiene: -12,
              urlVerification: -18,
              impersonationResistance: -4,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Fake portals copy logos and obtain HTTPS certificates easily; entering details hands them directly to attackers.',
              plain:
                'Danger! Scammers copy logos and use padlocks to trick people on fake websites.',
            },
            nextNodeId: 'r3-n2-qrpay',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY', 'SRC-UIDAI-DOMAIN-STALE'],
          },
        ],
      },
      {
        id: 'r3-n2-qrpay',
        prompt: {
          standard:
            'Another fake portal page displays a "₹1 Verification QR Code" claiming you must scan and enter your PIN to receive a civic refund. What is true about QR codes?',
          plain:
            'A fake portal shows a QR code saying "Scan and enter your PIN to receive ₹1 refund". What is the safe truth?',
        },
        mockScreen: {
          id: 'MOCK-PORTAL-R3-02',
          kind: 'mock_portal',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Portal Screen — Fake Refund QR Trap',
            plain: 'Fake QR Code Payment Screen (Practice Only)',
          },
          headerLine: 'https://civic-refund-claim-demo.org/qr-verify (Unverified .org Domain)',
          lines: [
            {
              standard:
                'Mock QR Notice: "[SYNTHETIC QR PLACEHOLDER] Scan & enter UPI PIN to receive ₹1,500 civic refund."',
              plain:
                'Fake QR Box: "[FAKE QR EXAMPLE] Scan and enter your PIN to get ₹1,500 refund."',
            },
          ],
          clues: [
            {
              id: 'clue-r3-qr-pin',
              label: { standard: 'PIN to "receive" money', plain: 'Entering PIN to get money' },
              finding: {
                standard: 'UPI/payment PINs are ONLY required to SEND money—never to receive a benefit or refund.',
                plain: 'You NEVER need to enter a PIN or scan a QR code to receive money.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r3-n2-1',
            text: {
              standard: 'Scanning a QR code and entering a PIN always authorizes a debit, never a credit.',
              plain: 'Entering a PIN after scanning a QR code sends money out of your account.',
            },
          },
        ],
        preferredOptionId: 'r3-n2-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'RBI safe-payment guidance confirms that receiving a refund or Direct Benefit Transfer never requires scanning a QR code or entering a payment PIN.',
          plain:
            'You never scan a QR code or enter a PIN to receive money or a government benefit.',
        },
        options: [
          {
            id: 'r3-n2-opt-safe',
            label: {
              standard: 'Reject the QR prompt; remember PINs only send money, never receive refunds',
              plain: 'Refuse the QR scan; PINs only send money, never receive refunds',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 10,
              urlVerification: 12,
              impersonationResistance: 6,
              safeReporting: 4,
            },
            reasoning: {
              standard:
                'Recognizing that QR + PIN always authorizes outgoing funds stops instant payment drain.',
              plain:
                'Correct! Never scan a QR or enter a PIN when someone promises a refund.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI'],
          },
          {
            id: 'r3-n2-opt-caution',
            label: {
              standard: 'Try scanning with ₹1 limit only to see where the link leads',
              plain: 'Scan the QR code without typing the PIN just to preview it',
            },
            points: 6,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: -2,
              urlVerification: -2,
              impersonationResistance: 0,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Even opening unverified payment QR links risks accidental confirmation taps or merchant spoofing.',
              plain:
                'Scanning unknown QR codes can lead to accidental taps—better not to scan at all.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI'],
          },
          {
            id: 'r3-n2-opt-risk',
            label: {
              standard: 'Scan the QR code and enter a PIN to unlock the refund',
              plain: 'Scan the QR code and type your PIN to get the refund',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -16,
              urlVerification: -12,
              impersonationResistance: -6,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Direct financial loss risk: entering a PIN approves a payment out of your account.',
              plain:
                'Danger! Entering your PIN sends money to the scammer instead of giving you a refund.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-RBI-KEHTA-HAI', 'SRC-MHA-I4C-1930'],
          },
        ],
      },
    ],
  },
  {
    id: 'room-4-impersonation',
    order: 4,
    domain: 'impersonation',
    title: {
      standard: 'Room 4: Impersonation & Coercion Defense',
      plain: 'Room 4: Spotting Fake Officers & Scare Calls',
      i18nKey: 'cyberEscape.room4Title',
    },
    objective: {
      standard:
        'Counter impersonators using stolen official profile photos on chat apps or threatening fake "digital arrest" penalties.',
      plain:
        'Handle fake officers on messaging apps and callers who threaten you with fake legal trouble.',
    },
    entryNodeId: 'r4-n1-chat',
    nodes: [
      {
        id: 'r4-n1-chat',
        prompt: {
          standard:
            'A chat message from an unknown mobile account displays a municipal emblem photo and claims to be your "Grievance Officer", requesting a ₹500 expedited clearance fee or portal login link. How do you verify?',
          plain:
            'An unknown chat account using a government logo photo claims to be an officer and asks for ₹500 or your login link. How do you check?',
        },
        mockScreen: {
          id: 'MOCK-CHAT-R4-01',
          kind: 'mock_chat',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Messaging App — Fake Officer Profile',
            plain: 'Fake Officer Chat Screen (Practice Only)',
          },
          headerLine: 'Profile: "Officer Desk" • +91-90000-00208 (Fictional Unverified Number)',
          lines: [
            {
              standard:
                'Chat Bubble: "Your synthetic ticket CASE-SYNTH-404 is stuck. Pay ₹500 priority clearance or share your portal reset link here."',
              plain:
                'Chat Message: "Your case CASE-SYNTH-404 is stuck. Send ₹500 priority fee or share your password reset link here."',
            },
          ],
          clues: [
            {
              id: 'clue-r4-logo',
              label: { standard: 'Copied emblem avatar', plain: 'Copied logo picture' },
              finding: {
                standard: 'Anyone can upload a public emblem as a chat profile photo; official verification never uses personal chats for fees.',
                plain: 'Anyone can put a government logo as a profile picture. Real officers do not ask for fees on chat.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r4-n1-1',
            text: {
              standard: 'Check your ticket status directly on the official `.gov.in` grievance portal rather than trusting chat profile photos.',
              plain: 'Check your case status yourself on the real `.gov.in` website.',
            },
          },
        ],
        preferredOptionId: 'r4-n1-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'DoT Chakshu and MHA I4C advise verifying grievance status strictly through official portals and never paying informal clearance fees or sharing password reset links.',
          plain:
            'Always check your case on the official `.gov.in` website and never pay fees or send reset links in chat.',
        },
        options: [
          {
            id: 'r4-n1-opt-safe',
            label: {
              standard: 'Do not pay or share reset links; check CASE-SYNTH-404 on the official portal and report impersonation',
              plain: 'Do not pay or share links; check the case on the real portal and report the fake chat',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 6,
              urlVerification: 6,
              impersonationResistance: 14,
              safeReporting: 8,
            },
            reasoning: {
              standard:
                'Verifying out-of-band on the official portal defeats emblem impersonation and protects both credentials and money.',
              plain:
                'Great move! Checking on the official website proves whether a message is real.',
            },
            nextNodeId: 'r4-n2-escalation',
            evidenceSourceIds: ['SRC-DOT-CHAKSHU', 'SRC-MHA-I4C-1930'],
          },
          {
            id: 'r4-n1-opt-caution',
            label: {
              standard: 'Ask them to send a photo of their ID card inside the same chat',
              plain: 'Ask them to send a photo of their ID card in the chat',
            },
            points: 8,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 0,
              urlVerification: 0,
              impersonationResistance: 2,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Scammers routinely forge ID card images in chat; visual IDs sent by unverified accounts are not proof.',
              plain:
                'Scammers can easily send fake ID card photos—always check on the real website instead.',
            },
            nextNodeId: 'r4-n2-escalation',
            evidenceSourceIds: ['SRC-DOT-CHAKSHU'],
          },
          {
            id: 'r4-n1-opt-risk',
            label: {
              standard: 'Send the password reset link in chat so the officer can check your account',
              plain: 'Send your password reset link in chat so they can look at your account',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -14,
              urlVerification: -4,
              impersonationResistance: -16,
              safeReporting: -2,
            },
            reasoning: {
              standard:
                'Sharing a password reset link hands immediate full account control to the impersonator.',
              plain:
                'Danger! Sending a password reset link lets the scammer take over your account.',
            },
            nextNodeId: 'r4-n2-escalation',
            evidenceSourceIds: ['SRC-MHA-I4C-1930'],
          },
        ],
      },
      {
        id: 'r4-n2-escalation',
        prompt: {
          standard:
            'A video caller wearing a fake uniform threatens "immediate digital arrest" unless you stay on camera and transfer funds to a "verification safe account". How do you respond?',
          plain:
            'Someone on a video call in a uniform threatens "digital arrest" unless you stay on video and move money to a "safe account". What should you do?',
        },
        mockScreen: {
          id: 'MOCK-CALL-R4-02',
          kind: 'mock_call_transcript',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Video Call Script — Fake "Digital Arrest" Threat',
            plain: 'Fake Police / Arrest Video Call (Practice Only)',
          },
          headerLine: 'Incoming Video Call • Unknown International/VoIP Prefix (Fictional)',
          lines: [
            {
              standard:
                'Caller: "You are under digital arrest for SYNTH-USER-01 misuse. Do not disconnect or tell family—transfer funds for verification."',
              plain:
                'Caller: "You are under digital arrest. Do not hang up or tell anyone—send money to check your account."',
            },
            {
              standard:
                'Fact Check: Indian law enforcement and I4C confirm "digital arrest" does NOT exist; police never demand money over video calls.',
              plain:
                'Fact: There is NO such thing as "digital arrest". Real police never ask for money on video calls.',
            },
          ],
          clues: [
            {
              id: 'clue-r4-isolation',
              label: { standard: '"Do not tell family"', plain: 'Telling you to stay secret' },
              finding: {
                standard: 'Isolation and panic tactics stop you from checking with family or calling 1930.',
                plain: 'Scammers tell you not to talk to anyone so nobody can warn you.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r4-n2-1',
            text: {
              standard: 'Disconnect immediately. "Digital arrest" is a well-documented scam; real authorities never isolate callers or ask for "safe account" transfers.',
              plain: 'Hang up! "Digital arrest" is always fake. Call 1930 or talk to family right away.',
            },
          },
        ],
        preferredOptionId: 'r4-n2-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'MHA / I4C public advisories confirm that "digital arrest" scams are completely fraudulent; hang up immediately, do not transfer funds, and report on 1930 / cybercrime.gov.in.',
          plain:
            'Hang up at once—real police never conduct "digital arrests" or demand money over video calls. Report it on 1930.',
        },
        options: [
          {
            id: 'r4-n2-opt-safe',
            label: {
              standard: 'Hang up immediately, alert a trusted family member, and report the call via 1930 / Chakshu',
              plain: 'Hang up right away, tell a trusted person, and report the scam on 1930',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 4,
              urlVerification: 2,
              impersonationResistance: 16,
              safeReporting: 10,
            },
            reasoning: {
              standard:
                'Breaking isolation and disconnecting immediately neutralizes coercion and enables prompt reporting.',
              plain:
                'Excellent! Hanging up and telling someone you trust breaks the scammer’s pressure.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MHA-I4C-1930', 'SRC-DOT-CHAKSHU'],
          },
          {
            id: 'r4-n2-opt-caution',
            label: {
              standard: 'Stay on the video call politely and promise to check tomorrow',
              plain: 'Stay on the call politely and say you will check tomorrow',
            },
            points: 6,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 0,
              urlVerification: 0,
              impersonationResistance: -4,
              safeReporting: 0,
            },
            reasoning: {
              standard:
                'Remaining on the call exposes you to continued psychological pressure and recording misuse.',
              plain:
                'Staying on the video call gives scammers more time to scare or record you.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MHA-I4C-1930'],
          },
          {
            id: 'r4-n2-opt-risk',
            label: {
              standard: 'Transfer money to their "verification safe account" to clear your name',
              plain: 'Send money to their "safe account" so you do not get in trouble',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -10,
              urlVerification: 0,
              impersonationResistance: -20,
              safeReporting: -4,
            },
            reasoning: {
              standard:
                'There is no "verification safe account"; funds transferred go directly to fraudsters.',
              plain:
                'Danger! Money sent to a fake "safe account" goes straight to the scammers.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MHA-I4C-1930'],
          },
        ],
      },
    ],
  },
  {
    id: 'room-5-safe-reporting',
    order: 5,
    domain: 'safe_reporting',
    title: {
      standard: 'Room 5: Containment, Evidence & Safe Reporting',
      plain: 'Room 5: Locking Down & Reporting Safely',
      i18nKey: 'cyberEscape.room5Title',
    },
    objective: {
      standard:
        'Lock down the fictional service account after an attempted intrusion, preserve non-sensitive evidence, and file via verified official channels.',
      plain:
        'Protect the account, keep safe proof of the scam, and report it using official government channels.',
    },
    entryNodeId: 'r5-n1-containment',
    nodes: [
      {
        id: 'r5-n1-containment',
        prompt: {
          standard:
            'Your fictional account log shows an unrecognized login attempt on SYNTH-USER-01. What is the safest containment and evidence-preservation order?',
          plain:
            'Your fake account shows a strange login try. What should you do first to lock it and save proof?',
        },
        mockScreen: {
          id: 'MOCK-CHECKLIST-R5-01',
          kind: 'mock_report_checklist',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Security Log — SYNTH-USER-01 Activity',
            plain: 'Fake Account Activity Log (Practice Only)',
          },
          headerLine: 'Alert: Unrecognized session attempt from unknown browser • 14:19 IST',
          lines: [
            {
              standard: 'Evidence available: Scam SMS sender ID, fake .co URL, call timestamp, alert screenshot.',
              plain: 'Proof you have: Fake SMS sender, fake .co link, call time, and alert screenshot.',
            },
            {
              standard: 'Safety reminder: Never share passwords, OTPs, or full Aadhaar when filing a report.',
              plain: 'Safety rule: Never give passwords, OTPs, or full ID numbers when reporting.',
            },
          ],
          clues: [
            {
              id: 'clue-r5-preserve',
              label: { standard: 'Preserve logs first', plain: 'Save proof first' },
              finding: {
                standard: 'Screenshots, fake URLs, and timestamps help 1930 / cybercrime.gov.in trace fraud networks.',
                plain: 'Keeping screenshots and fake links helps cyber police track down scammers.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r5-n1-1',
            text: {
              standard: 'Revoke active sessions and rotate passwords via the official portal, while keeping screenshots of the scam messages.',
              plain: 'Sign out all devices, change your password on the real site, and keep scam screenshots.',
            },
          },
        ],
        preferredOptionId: 'r5-n1-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'CERT-In incident response steps recommend revoking active sessions, changing credentials on the verified portal, alerting your bank if payment info was touched, and preserving evidence.',
          plain:
            'Sign out other devices, change your password on the real portal, warn your bank if needed, and keep screenshots as proof.',
        },
        options: [
          {
            id: 'r5-n1-opt-safe',
            label: {
              standard: 'Sign out all sessions on the official portal, reset credentials, and save scam screenshots/URLs for reporting',
              plain: 'Sign out all devices on the real site, update your password, and save scam screenshots',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 8,
              urlVerification: 4,
              impersonationResistance: 4,
              safeReporting: 16,
            },
            reasoning: {
              standard:
                'Combining immediate session containment with preserved evidence stops repeat access and supports official reporting.',
              plain:
                'Great plan! Logging out unknown devices stops access while keeping proof ready.',
            },
            nextNodeId: 'r5-n2-reporting',
            evidenceSourceIds: ['SRC-CERTIN-ADVISORY', 'SRC-MHA-I4C-1930'],
          },
          {
            id: 'r5-n1-opt-caution',
            label: {
              standard: 'Delete all scam messages and browser history immediately before changing anything',
              plain: 'Delete all scam texts and history right away without saving proof',
            },
            points: 8,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: 2,
              urlVerification: 0,
              impersonationResistance: 0,
              safeReporting: -6,
            },
            reasoning: {
              standard:
                'Wiping messages early destroys sender IDs, URLs, and transaction references needed by investigators.',
              plain:
                'Deleting messages too fast removes the proof cyber police need to investigate.',
            },
            nextNodeId: 'r5-n2-reporting',
            evidenceSourceIds: ['SRC-MHA-I4C-1930'],
          },
          {
            id: 'r5-n1-opt-risk',
            label: {
              standard: 'Ignore the unrecognized login alert and wait a week to see if it clears',
              plain: 'Ignore the strange login alert and wait a week',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -10,
              urlVerification: 0,
              impersonationResistance: -4,
              safeReporting: -16,
            },
            reasoning: {
              standard:
                'Delayed action allows attackers to lock you out or abuse connected services.',
              plain:
                'Waiting gives scammers time to change your settings and lock you out.',
            },
            nextNodeId: 'r5-n2-reporting',
            evidenceSourceIds: ['SRC-MHA-I4C-1930'],
          },
        ],
      },
      {
        id: 'r5-n2-reporting',
        prompt: {
          standard:
            'Final step to escape: which official reporting channels should you use for cyber fraud, phishing links, and suspected scam calls/SMS—and what must you avoid?',
          plain:
            'Last step: where should you report cyber scams and fake calls safely, and what should you avoid?',
        },
        mockScreen: {
          id: 'MOCK-REPORT-R5-02',
          kind: 'mock_report_checklist',
          syntheticOnly: true,
          collectsPersonalData: false,
          title: {
            standard: 'Mock Official Escalation Checklist',
            plain: 'Safe Reporting Checklist (Practice Only)',
          },
          headerLine: 'Official Channels: 1930 • https://cybercrime.gov.in/ • https://sancharsaathi.gov.in/',
          lines: [
            {
              standard: 'Verified Channels: Call 1930 for financial cyber fraud; file at cybercrime.gov.in; report scam calls/SMS on Sanchar Saathi (Chakshu).',
              plain: 'Real Help: Call 1930 for money scams, report on cybercrime.gov.in, and report scam calls/texts on Sanchar Saathi.',
            },
            {
              standard: 'Flagged Risk: Never pay private "cyber recovery agents" advertised on social media.',
              plain: 'Warning: Never pay private "recovery agents" found online—many are repeat scams.',
            },
          ],
          clues: [
            {
              id: 'clue-r5-recovery-scam',
              label: { standard: 'Recovery agent ads', plain: 'Paid "recovery agent" ads' },
              finding: {
                standard: 'Official cyber reporting on 1930 and cybercrime.gov.in is free; paid "recovery" agents are frequently secondary scams.',
                plain: 'Government reporting on 1930 is free. Anyone charging money to "recover" accounts is a scammer.',
              },
            },
          ],
        },
        hints: [
          {
            id: 'hint-r5-n2-1',
            text: {
              standard: 'Use only verified government portals (`cybercrime.gov.in`, `1930`, `sancharsaathi.gov.in`)—never third-party fee-charging agents.',
              plain: 'Use only free government sites (`cybercrime.gov.in`, `1930`, `sancharsaathi.gov.in`).',
            },
          },
        ],
        preferredOptionId: 'r5-n2-opt-safe',
        preferredEvidenceSummary: {
          standard:
            'MHA I4C (1930 / cybercrime.gov.in) and DoT Sanchar Saathi Chakshu are the official, free reporting channels; unverified "recovery agent" forwards are flagged unsafe.',
          plain:
            'Report free on 1930, cybercrime.gov.in, and Sanchar Saathi. Never pay private "recovery agents".',
        },
        options: [
          {
            id: 'r5-n2-opt-safe',
            label: {
              standard: 'File via 1930 / cybercrime.gov.in and Sanchar Saathi Chakshu without sharing passwords or OTPs',
              plain: 'Report on 1930, cybercrime.gov.in, and Sanchar Saathi without ever sharing passwords or OTPs',
            },
            points: 20,
            outcomeKind: 'safe_containment',
            metricDeltas: {
              phishingDefense: 4,
              otpHygiene: 6,
              urlVerification: 6,
              impersonationResistance: 4,
              safeReporting: 18,
            },
            reasoning: {
              standard:
                'Complete safe escape! Rapid reporting on official channels triggers timely freeze/blocking workflows with zero credential exposure.',
              plain:
                'You escaped safely! Reporting quickly on official sites protects you and warns others.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MHA-I4C-1930', 'SRC-DOT-CHAKSHU', 'SRC-UNVERIFIED-FORWARD'],
          },
          {
            id: 'r5-n2-opt-caution',
            label: {
              standard: 'Post your full phone number and case details publicly on social media asking for help',
              plain: 'Post your phone number and case details publicly online to ask for help',
            },
            points: 6,
            outcomeKind: 'caution_exposure',
            metricDeltas: {
              phishingDefense: 0,
              otpHygiene: -2,
              urlVerification: 0,
              impersonationResistance: -4,
              safeReporting: 2,
            },
            reasoning: {
              standard:
                'Publicly posting contact and case details attracts secondary "recovery" scammers instead of opening an official complaint.',
              plain:
                'Posting your phone number publicly invites more scammers to target you.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-MHA-I4C-1930', 'SRC-UNVERIFIED-FORWARD'],
          },
          {
            id: 'r5-n2-opt-risk',
            label: {
              standard: 'Hire an unverified "instant cyber recovery agent" from a forwarded message for a fee',
              plain: 'Pay a private "recovery agent" from a forwarded message',
            },
            points: 0,
            outcomeKind: 'compromise_risk',
            metricDeltas: {
              phishingDefense: -4,
              otpHygiene: -10,
              urlVerification: -4,
              impersonationResistance: -8,
              safeReporting: -18,
            },
            reasoning: {
              standard:
                'Secondary scam risk: unverified recovery agents demand fees and credentials while doing nothing official.',
              plain:
                'Danger! Fake recovery agents take your money and can steal more details.',
            },
            nextNodeId: null,
            evidenceSourceIds: ['SRC-UNVERIFIED-FORWARD', 'SRC-MHA-I4C-1930'],
          },
        ],
      },
    ],
  },
];

export const CYBER_SAFETY_SCENARIO_PACK = {
  schemaVersion: CYBER_ESCAPE_SCHEMA_VERSION,
  id: 'civic-cyber-safety-escape-room-v1',
  dataVersion: CYBER_SAFETY_DATA_VERSION,
  syntheticOnly: true,
  educationalNotice: {
    standard:
      '100% Synthetic Training Environment: Fictional service accounts and mock screens only. Zero real passwords, OTPs, Aadhaar, PAN, or bank details are ever collected.',
    plain:
      '100% Practice Mode: Fake accounts and fake screens only. Never enter real passwords, OTPs, Aadhaar, or bank details.',
  },
  sources: CYBER_SAFETY_SOURCES,
  scenarios: CYBER_SAFETY_SCENARIOS,
  rooms: CYBER_SAFETY_ROOMS,
};
