/**
 * @file safeMigrationScenarios.js
 * @description Synthetic 4-level branching scenario pack, configurable migration corridors,
 * verified statutory sources, unverified community observations, and offline helpline directory
 * for the Safe Migration Planning Game (#3553).
 *
 * All names, cases, contractors, and addresses are strictly fictional/synthetic practice examples.
 */

import { SAFE_MIGRATION_SCHEMA_VERSION } from './safeMigrationSchema.js';

export const SAFE_MIGRATION_DATA_VERSION = '2026.12.19-r1';

export const MIGRATION_HELPLINES = Object.freeze([
  {
    id: 'helpline-labour-14434',
    name: 'Shramik / National Labour Helpline (e-Shram)',
    number: '14434',
    category: 'Labour & Wage Support',
    availability: 'Toll-Free (8:00 AM - 8:00 PM)',
    purpose: 'Guidance on e-Shram registration, wage disputes, contractor issues, and migrant worker support.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://eshram.gov.in',
  },
  {
    id: 'helpline-emergency-112',
    name: 'National Emergency Response Support System (ERSS)',
    number: '112',
    category: 'Immediate Physical Safety',
    availability: '24x7 Toll-Free',
    purpose: 'Immediate Police, Fire, or Medical rescue if detained, threatened, or unsafe during transit or at destination.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://112.gov.in',
  },
  {
    id: 'helpline-legal-15100',
    name: 'NALSA Free Legal Aid Helpline',
    number: '15100',
    category: 'Legal Aid & Document Recovery',
    availability: 'Toll-Free',
    purpose: 'Free legal representation for unpaid wages, wrongful document retention, or contract disputes.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://nalsa.gov.in',
  },
  {
    id: 'helpline-women-181',
    name: 'Women Helpline',
    number: '181',
    category: 'Women Safety',
    availability: '24x7 Toll-Free',
    purpose: 'Confidential rescue, safe shelter referral, and protection for women facing harassment or unsafe housing.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://wcd.gov.in',
  },
  {
    id: 'helpline-child-1098',
    name: 'CHILDLINE India',
    number: '1098',
    category: 'Child Protection',
    availability: '24x7 Toll-Free',
    purpose: 'Emergency protection if minors are trafficked, separated during migration, or pushed into hazardous labour.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://www.childlineindia.org',
  },
  {
    id: 'helpline-cyber-1930',
    name: 'National Cyber Financial Fraud Helpline',
    number: '1930',
    category: 'Job & Advance-Fee Scams',
    availability: '24x7 Toll-Free',
    purpose: 'Rapid reporting if tricked by a fake job agent or advance-deposit scam via digital payments.',
    jurisdiction: 'Union of India',
    officialUrl: 'https://cybercrime.gov.in',
  },
]);

export const SAFE_MIGRATION_SOURCES = {
  'eshram-official-portal': {
    id: 'eshram-official-portal',
    title: 'e-Shram National Database for Unorganised Workers (Free Self-Registration)',
    authority: 'Ministry of Labour & Employment, Government of India',
    jurisdiction: 'Union of India',
    effectiveDate: '2021-08-26',
    reviewedAt: '2026-11-15',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://eshram.gov.in',
    summary: 'Self-registration on e-Shram is free of cost; workers retain their Universal Account Number (UAN) across states.',
  },
  'labour-ministry-ismw': {
    id: 'labour-ministry-ismw',
    title: 'Inter-State Migrant Workmen Protections & Written Terms of Employment',
    authority: 'Ministry of Labour & Employment, Government of India',
    jurisdiction: 'Union of India',
    effectiveDate: '2020-09-29',
    reviewedAt: '2026-11-10',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://labour.gov.in',
    summary: 'Establishes written employment terms, licensed contractor requirements, timely wages, and prohibition of illegal recruitment fees.',
  },
  'onorc-ration-portability': {
    id: 'onorc-ration-portability',
    title: 'One Nation One Ration Card (ONORC) Inter-State Food Portability',
    authority: 'Department of Food & Public Distribution, Government of India',
    jurisdiction: 'Union of India',
    effectiveDate: '2020-06-01',
    reviewedAt: '2026-11-12',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://nfsa.gov.in',
    summary: 'Allows eligible NFSA ration card holders to lift foodgrains from Fair Price Shops in destination states without surrendering home-state cards.',
  },
  'nalsa-legal-aid': {
    id: 'nalsa-legal-aid',
    title: 'NALSA Free Legal Services & Helpline 15100',
    authority: 'National Legal Services Authority (NALSA)',
    jurisdiction: 'Union of India',
    effectiveDate: '1995-11-09',
    reviewedAt: '2026-11-18',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://nalsa.gov.in',
    summary: 'Provides free legal assistance, wage-claim mediation, and representation via District Legal Services Authorities.',
  },
  'mahashramm-maharashtra-bocw': {
    id: 'mahashramm-maharashtra-bocw',
    title: 'Mahashramm Portal & Maharashtra BOCW Welfare Registration',
    authority: 'Labour Department, Government of Maharashtra',
    jurisdiction: 'Maharashtra (IN-MH)',
    effectiveDate: '2024-01-15',
    reviewedAt: '2026-11-05',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://mahashramm.gov.in',
    summary: 'Official portal for verifying registered establishments, contractor licences, and construction/unorganised worker welfare in Maharashtra.',
  },
  'karnataka-labour-sevasindhu': {
    id: 'karnataka-labour-sevasindhu',
    title: 'Karnataka Labour Department & Seva Sindhu Worker Helpdesk',
    authority: 'Department of Labour, Government of Karnataka',
    jurisdiction: 'Karnataka (IN-KA)',
    effectiveDate: '2024-04-01',
    reviewedAt: '2026-11-05',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://labour.karnataka.gov.in',
    summary: 'Official registration and grievance desk for migrant and unorganised workers in Karnataka.',
  },
  'stale-state-shelter-circular': {
    id: 'stale-state-shelter-circular',
    title: 'Destination Industrial Shelter Directory Circular (Needs Re-Verification)',
    authority: 'State Migrant Facilitation Desk (Archive Circular)',
    jurisdiction: 'Odisha -> Tamil Nadu Corridor (IN-OD-TO-TN)',
    effectiveDate: '2024-03-01',
    reviewedAt: '2025-02-10',
    sourceType: 'verified_requirement',
    official: true,
    verificationStatus: 'verified',
    url: 'https://labour.odisha.gov.in',
    summary: 'Older transit shelter listing that exceeds the 180-day review window and must be confirmed with local helpline before travel.',
  },
  'community-broker-deposit-warning': {
    id: 'community-broker-deposit-warning',
    title: 'Community Observation: Cash Deposits & Original ID Holding by Middlemen',
    authority: 'Community Field Reports (Unverified)',
    jurisdiction: 'Cross-State Informal Feedback',
    effectiveDate: '2026-09-01',
    reviewedAt: '2026-10-15',
    sourceType: 'user_reported_experience',
    official: false,
    verificationStatus: 'unverified',
    url: '',
    summary: 'Workers report informal agents demanding cash "security fees" or original ID documents before departure—these are warning signs, not official fees.',
  },
  'community-hostel-surcharge-note': {
    id: 'community-hostel-surcharge-note',
    title: 'Community Observation: Unwritten Hostel Deductions & Shared Room Rules',
    authority: 'Community Field Reports (Unverified)',
    jurisdiction: 'Destination Industrial Clusters (Unverified)',
    effectiveDate: '2026-08-15',
    reviewedAt: '2026-10-10',
    sourceType: 'user_reported_experience',
    official: false,
    verificationStatus: 'unverified',
    url: '',
    summary: 'Peers report that verbal housing promises sometimes lead to unexpected electricity or bed-rent deductions from wages.',
  },
};

export const CORRIDOR_RULE_CONFIGS = {
  'IN-UP-TO-MH': {
    corridorCode: 'IN-UP-TO-MH',
    corridorLabel: 'Uttar Pradesh -> Maharashtra (Sample Corridor)',
    availability: 'available',
    effectiveDate: '2026-11-05',
    authorityName: 'Ministry of Labour & Employment + Maharashtra Labour Department',
    verifiedSourceIds: [
      'eshram-official-portal',
      'labour-ministry-ismw',
      'mahashramm-maharashtra-bocw',
      'onorc-ration-portability',
      'nalsa-legal-aid',
    ],
    communityNoteIds: ['community-broker-deposit-warning', 'community-hostel-surcharge-note'],
    contractPortalLabel: 'Verify contractor & establishment registration via Shram Suvidha / Mahashramm before departure.',
    housingStandardNote: 'Confirm written monthly rent, utility split, and independent room access before paying any advance.',
    registrationWindow: 'Self-register free on e-Shram before travel; carry masked copies rather than handing over original IDs.',
    helplineChannel: 'National Labour Helpline 14434, Legal Aid 15100, and ERSS 112.',
  },
  'IN-BR-TO-KA': {
    corridorCode: 'IN-BR-TO-KA',
    corridorLabel: 'Bihar -> Karnataka (Sample Corridor)',
    availability: 'available',
    effectiveDate: '2026-11-05',
    authorityName: 'Ministry of Labour & Employment + Karnataka Labour Department',
    verifiedSourceIds: [
      'eshram-official-portal',
      'labour-ministry-ismw',
      'karnataka-labour-sevasindhu',
      'onorc-ration-portability',
      'nalsa-legal-aid',
    ],
    communityNoteIds: ['community-broker-deposit-warning', 'community-hostel-surcharge-note'],
    contractPortalLabel: 'Check Karnataka Labour / Seva Sindhu registration and written wage-slip commitments.',
    housingStandardNote: 'Ask for written accommodation address, ward name, and exit notice terms before boarding.',
    registrationWindow: 'Link e-Shram UAN and ONORC ration portability so family food access stays uninterrupted.',
    helplineChannel: 'Labour Helpline 14434, NALSA 15100, Women Helpline 181, ERSS 112.',
  },
  'IN-OD-TO-TN': {
    corridorCode: 'IN-OD-TO-TN',
    corridorLabel: 'Odisha -> Tamil Nadu (Contains Stale Circular Flag)',
    availability: 'available',
    effectiveDate: '2025-02-10',
    authorityName: 'State Migrant Facilitation Desk (Archive Review Pending)',
    verifiedSourceIds: [
      'eshram-official-portal',
      'labour-ministry-ismw',
      'stale-state-shelter-circular',
      'nalsa-legal-aid',
    ],
    communityNoteIds: ['community-broker-deposit-warning', 'community-hostel-surcharge-note'],
    contractPortalLabel: 'Verify licensed inter-state contractor details through official state labour portal.',
    housingStandardNote: 'Confirm shelter availability directly by calling 14434 because the archived circular needs re-verification.',
    registrationWindow: 'Complete free e-Shram registration before travel and keep emergency numbers written offline.',
    helplineChannel: 'Call 14434 or 112 to confirm current destination helpdesk hours.',
  },
  'IN-AS-TO-KL': {
    corridorCode: 'IN-AS-TO-KL',
    corridorLabel: 'Assam -> Kerala (Rules Pending Verification)',
    availability: 'unavailable',
    unavailableReason:
      'Corridor-specific state desk rules for Assam -> Kerala are currently marked unavailable pending updated 2026 official source verification. Switch to another corridor or use the offline national helpline reference (14434 / 112 / 15100).',
    communityNoteIds: ['community-broker-deposit-warning'],
  },
};

export const SAFE_MIGRATION_SCENARIO_PACK = {
  schemaVersion: SAFE_MIGRATION_SCHEMA_VERSION,
  id: 'safe-migration-planning-v1',
  dataVersion: SAFE_MIGRATION_DATA_VERSION,
  reviewedAt: '2026-11-18',
  isSynthetic: true,
  syntheticNotice:
    'SYNTHETIC PRACTICE DATA: All personas, job offers, contractors, hostels, and journeys in this planner are fictional practice scenarios. Never enter real Aadhaar numbers, bank accounts, passwords, OTPs, or personal documents.',
  nonInferenceNotice:
    'Learning Feedback Only: Scores and badges reflect practice choices inside fictional scenarios. They never determine legal eligibility, job credibility, immigration/migrant status, or real-world safety risk.',
  sources: SAFE_MIGRATION_SOURCES,
  corridorRules: CORRIDOR_RULE_CONFIGS,
  helplines: MIGRATION_HELPLINES,
  scoringRubric: {
    maxScorePerDecision: 25,
    bands: [
      {
        minPercent: 0,
        label: 'Building Verification Habits',
        guidance: 'Review the official contract, document-custody, and helpline explanations to spot early warning signs before travel.',
      },
      {
        minPercent: 55,
        label: 'Careful Pre-Travel Planner',
        guidance: 'You caught key safeguards. Revisit any partial-caution steps to confirm written proof and safe exit contacts.',
      },
      {
        minPercent: 85,
        label: 'Safety-First Journey Planner',
        guidance: 'You consistently checked written terms, protected original documents, used official free portals, and kept emergency-safe exit routes ready.',
      },
    ],
  },
  levels: [
    {
      id: 'level-1-work-contract',
      order: 1,
      domain: 'work_contract_checks',
      title: {
        standard: 'Level 1: Work Offer & Contract Verification',
        plain: 'Level 1: Check Your Job Offer Before You Travel',
        i18nKey: 'safeMigration.level1Title',
      },
      summary: {
        standard:
          'Practice scenario (Case #MIG-SYN-101): Fictional worker Meera receives a WhatsApp message offering warehouse work at "Aarav Logistics (Fictional Sample)" with an urgent train ticket tomorrow.',
        plain:
          'Practice story (Case #MIG-SYN-101): Meera gets a phone message offering warehouse work far from home, with a ticket for tomorrow.',
      },
      entryNodeId: 'l1-node-1',
      nodes: [
        {
          id: 'l1-node-1',
          prompt: {
            standard:
              'The recruiter sends a voice note promising "₹18,000/month plus free food" and asks for a ₹2,500 "joining fee" tonight so they can book the train. What should Meera verify first?',
            plain:
              'The agent promises ₹18,000 a month on a voice message and asks for ₹2,500 tonight to book the train. What should Meera do first?',
          },
          corridorHighlightField: 'contractPortalLabel',
          verifiedRequirementSummary: {
            standard:
              'Legitimate employers/licensed contractors must provide clear written terms (wage rate, hours, deductions, work address) and cannot charge workers illegal recruitment fees.',
            plain:
              'Real jobs give written pay and work details first. Workers should not have to pay a middleman fee just to get hired.',
          },
          userReportedSummary: {
            standard:
              'Community reports note that agents demanding urgent night-time transfers before issuing written terms often vanish or change wage terms upon arrival.',
            plain:
              'People report that agents who rush you to pay money at night often break their pay promises later.',
          },
          hints: [
            {
              id: 'l1-h1',
              text: {
                standard: 'Check whether an employer name, work-site address, and written wage breakdown exist before paying any money.',
                plain: 'Ask for the written job letter with exact pay and workplace address before paying anything.',
              },
            },
            {
              id: 'l1-h2',
              text: {
                standard: 'You can always pause travel or take an Emergency-Safe Exit if someone pressures you with a countdown.',
                plain: 'Never rush onto a train if an agent refuses to put job details in writing.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-written-verify',
              label: {
                standard: 'Refuse the upfront fee; ask for a written offer letter (employer name, wage, hours, work address) and check contractor registration on the official labour portal.',
                plain: 'Do not pay the fee. Ask for written job details and check the contractor on the official labour website.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l1-node-2-terms',
              reasoning: {
                standard:
                  'Requesting written employment terms and verifying licensed contractor details before travel protects against wage substitution and advance-fee scams.',
                plain:
                  'Getting pay and workplace details in writing before you leave stops agents from changing your pay after you arrive.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'mahashramm-maharashtra-bocw', 'community-broker-deposit-warning'],
            },
            {
              id: 'l1-opt-ask-friend-only',
              label: {
                standard: 'Skip the written contract for now, pay half the fee (₹1,250), and rely on a friend saying the agent seemed polite.',
                plain: 'Pay half the fee (₹1,250) without written papers because a friend said the agent sounded nice.',
              },
              points: 10,
              outcomeKind: 'partial_caution',
              nextNodeId: 'l1-node-2-pressure',
              reasoning: {
                standard:
                  'Paying any unverified advance without written terms leaves no enforceable proof of promised wages or work location.',
                plain:
                  'Paying even half without written proof makes it very hard to prove what pay was promised.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'community-broker-deposit-warning'],
            },
            {
              id: 'l1-opt-pay-and-board',
              label: {
                standard: 'Send the full ₹2,500 via instant transfer without written terms and board the morning train.',
                plain: 'Pay the full ₹2,500 right away with no written paper and get on the train.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l1-node-2-pressure',
              reasoning: {
                standard:
                  'Paying unverified recruitment fees without a written contract or verified work address creates high risk of financial loss and stranded arrival.',
                plain:
                  'Sending money without written job proof puts you at high risk of losing money or arriving with no real job.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'community-broker-deposit-warning'],
            },
          ],
        },
        {
          id: 'l1-node-2-terms',
          prompt: {
            standard:
              'A written sheet arrives showing ₹14,000 basic pay + ₹4,000 deducted monthly for "agent loan recovery" and states the worker must hand over their original ID card for 6 months. How should Meera respond?',
            plain:
              'A paper arrives showing ₹4,000 cut every month for an "agent loan" and says Meera must give her original ID card for 6 months. What should she do?',
          },
          verifiedRequirementSummary: {
            standard:
              'Workers must keep custody of their own original identity documents; debt-bondage deductions and ID confiscation are illegal.',
            plain:
              'Never hand over your original ID card. Nobody is allowed to trap you with fake loan cuts from pay.',
          },
          hints: [
            {
              id: 'l1-h3',
              text: {
                standard: 'If a contract demands surrendering original IDs or unexplained wage deductions, walking away is the safest choice.',
                plain: 'Any job that demands your original ID card is unsafe—step back and report or exit.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-reject-bondage',
              label: {
                standard: 'Decline the unfair terms, keep all original IDs, and call Labour Helpline 14434 or NALSA 15100 to verify safe alternatives before travelling.',
                plain: 'Say no to those terms, keep your original ID cards, and call 14434 or 15100 for safe help.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l1-terminal',
              reasoning: {
                standard:
                  'Refusing illegal ID retention and unexplained loan deductions—while keeping travel unbooked—prevents debt bondage before departure.',
                plain:
                  'Saying no before you travel keeps you safe from debt traps and keeps your ID cards in your own hands.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'nalsa-legal-aid'],
            },
            {
              id: 'l1-opt-safe-exit-l1',
              label: {
                standard: 'Use Emergency-Safe Exit: stop contact with the recruiter, save screenshots locally, and inform a trusted family contact before considering any other offer.',
                plain: 'Use Safe Exit: stop talking to the agent, save screenshots, and tell a trusted family member.',
              },
              points: 25,
              outcomeKind: 'safe_exit_activated',
              nextNodeId: 'l1-terminal',
              reasoning: {
                standard:
                  'Activating an early safe-exit step when coercive terms appear preserves full personal safety and avoids sunk-cost travel.',
                plain:
                  'Stopping early when warning signs appear is always a smart and safe choice.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'nalsa-legal-aid'],
            },
          ],
        },
        {
          id: 'l1-node-2-pressure',
          prompt: {
            standard:
              'Before departure, the agent now tells Meera to bring her original ration card, bank passbook, and signed blank paper "for company security". What is the safest step right now?',
            plain:
              'Before leaving, the agent asks Meera to bring her original ration card, bank passbook, and a signed blank paper. What should she do?',
          },
          verifiedRequirementSummary: {
            standard:
              'Never sign blank papers or surrender original passbooks/IDs. Only purpose-marked copies should be shown when lawfully required.',
            plain:
              'Never sign blank paper or hand over original bank passbooks or ID cards.',
          },
          hints: [
            {
              id: 'l1-h4',
              text: {
                standard: 'You have not boarded yet—declining travel and calling 14434 / 1930 protects you immediately.',
                plain: 'Since you have not left home yet, stop the trip and call 14434 or 1930 if money was taken.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-cancel-and-report',
              label: {
                standard: 'Cancel travel, keep all original documents, and report any lost advance via Cyber Financial Fraud Helpline 1930 and Labour Helpline 14434.',
                plain: 'Cancel the trip, keep your original papers, and call 1930 / 14434 if you paid money.',
              },
              points: 20,
              outcomeKind: 'safe_exit_activated',
              nextNodeId: 'l1-terminal',
              reasoning: {
                standard:
                  'Cancelling travel when asked for blank signatures and reporting upfront payment scams via 1930 stops deeper exploitation.',
                plain:
                  'Cancelling the trip right away keeps your documents safe and lets 1930 trace any scam payment.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'nalsa-legal-aid', 'community-broker-deposit-warning'],
            },
            {
              id: 'l1-opt-sign-blank',
              label: {
                standard: 'Sign the blank paper anyway so the earlier money is not wasted.',
                plain: 'Sign the blank paper anyway so you do not lose the money you paid.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l1-terminal',
              reasoning: {
                standard:
                  'Signed blank papers and surrendered passbooks can be misused for false debt claims or unauthorized withdrawals.',
                plain:
                  'A signed blank paper can be used to create fake debts against you later.',
              },
              evidenceSourceIds: ['nalsa-legal-aid', 'community-broker-deposit-warning'],
            },
          ],
        },
        {
          id: 'l1-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 1 complete: You practised verifying written job terms, refusing recruitment fees, protecting original documents, and taking a safe exit before travel.',
            plain:
              'Level 1 done: You practised checking written job offers, saying no to agent fees, and keeping original IDs safe.',
          },
        },
      ],
    },
    {
      id: 'level-2-housing-safety',
      order: 2,
      domain: 'housing_safety',
      title: {
        standard: 'Level 2: Pre-Travel Housing & Deposit Safety',
        plain: 'Level 2: Check Housing and Rent Safety Before You Go',
        i18nKey: 'safeMigration.level2Title',
      },
      summary: {
        standard:
          'Practice scenario (Case #MIG-SYN-204): Fictional worker Kabir is arranging shared worker housing near "Sahara Transit Industrial Park (Fictional Sample)" before arriving.',
        plain:
          'Practice story (Case #MIG-SYN-204): Kabir needs a safe room near the new workplace before he arrives.',
      },
      entryNodeId: 'l2-node-1',
      nodes: [
        {
          id: 'l2-node-1',
          prompt: {
            standard:
              'A listing offers a shared room near the factory for ₹3,000/month, but the caretaker asks for 3 months cash advance via QR code before letting Kabir know the exact street address or exit notice rules.',
            plain:
              'A room ad asks for 3 months advance cash by QR code before sharing the exact address or rules for moving out. What should Kabir do?',
          },
          corridorHighlightField: 'housingStandardNote',
          verifiedRequirementSummary: {
            standard:
              'Always verify the physical address, written rent/utility terms, and receipt mechanism before sending any housing deposit.',
            plain:
              'Get the exact room address, written rent rules, and receipt details before sending any deposit.',
          },
          userReportedSummary: {
            standard:
              'Peers report unverified QR deposit listings and sudden utility/curfew lock-ins when hostel rules are not written down beforehand.',
            plain:
              'Workers report fake room QR scams and surprise extra bills when nothing is written down.',
          },
          hints: [
            {
              id: 'l2-h1',
              text: {
                standard: 'Never transfer a multi-month deposit to an unverified QR code without an address, inspection, and written receipt.',
                plain: 'Do not pay 3 months rent before seeing the room or getting the real address in writing.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-verify-address-receipt',
              label: {
                standard: 'Refuse remote 3-month QR advance; request full street/ward address, written rent + utility terms, and book a short verified transit stay for in-person inspection first.',
                plain: 'Do not pay 3 months upfront. Ask for the full address and written rent rules, and inspect the room in person first.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l2-node-2-safety',
              reasoning: {
                standard:
                  'Verifying physical address, written exit-notice terms, and receipts prevents advance-rent fraud and hidden utility deductions.',
                plain:
                  'Checking the real room and written rules first protects your savings from fake listings.',
              },
              evidenceSourceIds: ['mahashramm-maharashtra-bocw', 'community-hostel-surcharge-note'],
            },
            {
              id: 'l2-opt-partial-token',
              label: {
                standard: 'Send a smaller ₹1,500 token without an address so the room is held.',
                plain: 'Send ₹1,500 without the address just to hold the room.',
              },
              points: 5,
              outcomeKind: 'partial_caution',
              nextNodeId: 'l2-node-2-safety',
              reasoning: {
                standard:
                  'Even a small advance without a verified street address or receipt can be lost to fake listings.',
                plain:
                  'Sending even a small amount without the real address or a receipt is risky.',
              },
              evidenceSourceIds: ['community-hostel-surcharge-note'],
            },
            {
              id: 'l2-opt-pay-3-months',
              label: {
                standard: 'Pay all ₹9,000 upfront so accommodation is settled before the train.',
                plain: 'Pay all ₹9,000 right now so the room is booked before the train.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l2-node-2-lockin',
              reasoning: {
                standard:
                  'Sending large unverified deposits before verifying the address or lease terms leaves no recourse if the room does not exist.',
                plain:
                  'Paying ₹9,000 blindly risks losing all your deposit if the room is fake or unsafe.',
              },
              evidenceSourceIds: ['community-hostel-surcharge-note', 'nalsa-legal-aid'],
            },
          ],
        },
        {
          id: 'l2-node-2-safety',
          prompt: {
            standard:
              'When inspecting the site accommodation, Kabir notices the hostel gate is locked from outside after 8 PM and only the supervisor holds keys. What housing-safety check matters most?',
            plain:
              'At the hostel, Kabir sees the main gate is locked from outside at 8 PM and only the supervisor has the key. What should he check?',
          },
          verifiedRequirementSummary: {
            standard:
              'Safe accommodation must allow free entry/exit (especially in fire or medical emergencies) and must not restrict worker movement.',
            plain:
              'Safe housing lets you leave freely at any time, especially in an emergency.',
          },
          hints: [
            {
              id: 'l2-h2',
              text: {
                standard: 'Locked gates controlled only by an employer or supervisor are both a fire hazard and a restriction-of-movement warning sign.',
                plain: 'Being locked inside a hostel is unsafe in a fire or emergency—choose another place or exit.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-reject-locked-hostel',
              label: {
                standard: 'Reject locked-in housing, verify an independent rental or municipal night shelter, and share the verified street address with a trusted family contact.',
                plain: 'Say no to locked housing. Pick an independent room or safe shelter and share the exact address with family.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l2-terminal',
              reasoning: {
                standard:
                  'Independent exit access and sharing your verified destination address with a trusted contact are core pre-travel safety safeguards.',
                plain:
                  'Being able to exit freely and letting family know your exact address keeps you safe.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'community-hostel-surcharge-note'],
            },
            {
              id: 'l2-opt-accept-lockin',
              label: {
                standard: 'Move in anyway because locked gates mean nobody can steal luggage.',
                plain: 'Move in anyway because a locked gate keeps bags safe.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l2-terminal',
              reasoning: {
                standard:
                  'External lock-ins block emergency evacuation and can trap workers during wage or safety disputes.',
                plain:
                  'External locks trap you inside during fires or emergencies and limit your freedom.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'nalsa-legal-aid'],
            },
          ],
        },
        {
          id: 'l2-node-2-lockin',
          prompt: {
            standard:
              'The caretaker stops replying after receiving the advance. What recovery and safe-plan step should Kabir take before travelling?',
            plain:
              'The caretaker stops answering calls after taking the advance money. What should Kabir do before travelling?',
          },
          verifiedRequirementSummary: {
            standard:
              'Report digital advance scams promptly to 1930 and arrange verified temporary stay before boarding.',
            plain:
              'Call 1930 quickly to report payment fraud and do not travel without a safe place to stay.',
          },
          hints: [
            {
              id: 'l2-h3',
              text: {
                standard: 'Calling 1930 quickly helps freeze fraudulent digital transfers; delaying travel avoids arriving homeless.',
                plain: 'Call 1930 fast about the lost payment and wait until you have a verified stay.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-report-1930-delay',
              label: {
                standard: 'Pause travel, call 1930 with the transaction reference to report the advance scam, and arrange a verified stay first.',
                plain: 'Pause travel, call 1930 to report the scam payment, and find a safe verified room first.',
              },
              points: 20,
              outcomeKind: 'safe_exit_activated',
              nextNodeId: 'l2-terminal',
              reasoning: {
                standard:
                  'Pausing departure and reporting promptly to 1930 avoids arriving stranded at an unfamiliar destination.',
                plain:
                  'Reporting to 1930 and pausing travel keeps you from arriving with nowhere safe to sleep.',
              },
              evidenceSourceIds: ['nalsa-legal-aid', 'community-hostel-surcharge-note'],
            },
            {
              id: 'l2-opt-travel-anyway',
              label: {
                standard: 'Travel anyway and hope to find the caretaker at the railway station.',
                plain: 'Travel anyway and hope to meet the caretaker at the station.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l2-terminal',
              reasoning: {
                standard:
                  'Travelling without a verified address after contact goes silent increases risk of overnight stranding.',
                plain:
                  'Travelling when an agent disappears puts you at risk of being stranded at the station.',
              },
              evidenceSourceIds: ['community-hostel-surcharge-note'],
            },
          ],
        },
        {
          id: 'l2-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 2 complete: You practised checking housing addresses, avoiding blind advance deposits, ensuring unlocked emergency exit access, and reporting payment scams.',
            plain:
              'Level 2 done: You practised checking real room addresses, avoiding blind deposits, and making sure you can exit safely.',
          },
        },
      ],
    },
    {
      id: 'level-3-registration-docs',
      order: 3,
      domain: 'official_registration_docs',
      title: {
        standard: 'Level 3: Official Registration & Document Safety',
        plain: 'Level 3: Official Registration & Keeping Papers Safe',
        i18nKey: 'safeMigration.level3Title',
      },
      summary: {
        standard:
          'Practice scenario (Case #MIG-SYN-309): Fictional worker Priya is preparing official worker registrations and copies of IDs before moving across states.',
        plain:
          'Practice story (Case #MIG-SYN-309): Priya is getting her worker registration and ID copies ready before moving.',
      },
      entryNodeId: 'l3-node-1',
      nodes: [
        {
          id: 'l3-node-1',
          prompt: {
            standard:
              'A local shop offers to register Priya on e-Shram for ₹500 and asks her to leave her OTP and bank PIN on a notepad. What is the official rule?',
            plain:
              'A shop asks for ₹500, an OTP, and a bank PIN to do e-Shram registration. What is the real rule?',
          },
          corridorHighlightField: 'registrationWindow',
          verifiedRequirementSummary: {
            standard:
              'Self-registration on e-Shram is free on eshram.gov.in (or free at CSCs for eligible unorganised workers); never share bank PINs or unknown OTPs.',
            plain:
              'e-Shram self-registration is free. Never write down or share bank PINs or OTPs.',
          },
          hints: [
            {
              id: 'l3-h1',
              text: {
                standard: 'Official portals never ask you to write down a bank PIN on a notepad or pay ₹500 middleman fees.',
                plain: 'Nobody needs your bank PIN for worker registration, and e-Shram self-registration is free.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-free-eshram',
              label: {
                standard: 'Decline the paid shop; self-register free on official eshram.gov.in (or verified facilitation desk) and never share bank PINs or OTPs.',
                plain: 'Say no to the ₹500 shop. Register free on eshram.gov.in and keep your PIN and OTP private.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l3-node-2-docs',
              reasoning: {
                standard:
                  'Using the free official portal protects money and prevents OTP/PIN credential theft.',
                plain:
                  'Using the free official site saves money and keeps your bank account safe.',
              },
              evidenceSourceIds: ['eshram-official-portal', 'community-broker-deposit-warning'],
            },
            {
              id: 'l3-opt-pay-shop-no-pin',
              label: {
                standard: 'Pay ₹500 for convenience, though refuse to share the bank PIN.',
                plain: 'Pay ₹500 to save time, without giving the bank PIN.',
              },
              points: 10,
              outcomeKind: 'partial_caution',
              nextNodeId: 'l3-node-2-docs',
              reasoning: {
                standard:
                  'Keeping the bank PIN private avoids theft, but paying ₹500 to an unverified middleman for a free service is unnecessary.',
                plain:
                  'Protecting your PIN is good, but you do not need to pay ₹500 for free registration.',
              },
              evidenceSourceIds: ['eshram-official-portal'],
            },
            {
              id: 'l3-opt-leave-pin-otp',
              label: {
                standard: 'Leave the bank PIN and OTP on the notepad so the shop can finish later.',
                plain: 'Write down your bank PIN and OTP so the shop can finish it later.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l3-node-2-docs',
              reasoning: {
                standard:
                  'Sharing bank PINs and OTPs exposes accounts to immediate unauthorized withdrawal.',
                plain:
                  'Sharing a PIN or OTP lets someone take money from your account.',
              },
              evidenceSourceIds: ['eshram-official-portal', 'community-broker-deposit-warning'],
            },
          ],
        },
        {
          id: 'l3-node-2-docs',
          prompt: {
            standard:
              'Before boarding, how should Priya carry her identity, e-Shram UAN, and ration portability records?',
            plain:
              'Before leaving, how should Priya carry her ID, e-Shram UAN, and ration card details?',
          },
          verifiedRequirementSummary: {
            standard:
              'Keep originals in your own custody, share only masked/purpose-dated copies when lawfully needed, and keep ONORC ration portability & emergency contacts accessible offline.',
            plain:
              'Keep original IDs with yourself. Share only masked copies marked with the date and reason, and keep helpline numbers on paper too.',
          },
          hints: [
            {
              id: 'l3-h2',
              text: {
                standard: 'Writing the date and purpose across photocopies prevents reuse, and a paper card of helpline numbers works even if your phone battery dies.',
                plain: 'Write the date and reason across ID copies, and keep helpline numbers on paper in case your phone switches off.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-custody-masked-onorc',
              label: {
                standard: 'Keep original IDs in personal custody, carry masked purpose-dated copies, note e-Shram UAN & ONORC ration details, and keep an offline card with 14434 / 15100 / 112.',
                plain: 'Keep originals with yourself, mark copies with date and reason, save e-Shram & ONORC details, and write 14434 / 15100 / 112 on paper.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l3-terminal',
              reasoning: {
                standard:
                  'Maintaining personal custody of originals, using masked/purpose-tagged copies, enabling ONORC portability, and keeping offline helpline numbers builds multi-layer safety.',
                plain:
                  'Keeping originals safe, marking copies, and writing helpline numbers on paper protects you even without internet.',
              },
              evidenceSourceIds: ['eshram-official-portal', 'onorc-ration-portability', 'nalsa-legal-aid'],
            },
            {
              id: 'l3-opt-give-originals-to-mate',
              label: {
                standard: 'Give all original IDs to the contractor for "safe keeping" during the trip.',
                plain: 'Hand over all original IDs to the contractor so you do not lose them.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l3-terminal',
              reasoning: {
                standard:
                  'Handing original IDs to a contractor makes it difficult to leave an unsafe job or prove identity independently.',
                plain:
                  'If the contractor holds your original IDs, it becomes much harder to leave safely if trouble starts.',
              },
              evidenceSourceIds: ['labour-ministry-ismw', 'nalsa-legal-aid'],
            },
          ],
        },
        {
          id: 'l3-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 3 complete: You practised free official e-Shram registration, protecting PINs/OTPs, ONORC ration portability, and keeping original documents in your own custody.',
            plain:
              'Level 3 done: You practised free e-Shram registration, protecting PINs/OTPs, ration portability, and keeping original IDs safe.',
          },
        },
      ],
    },
    {
      id: 'level-4-helplines-exit',
      order: 4,
      domain: 'helplines_safe_exit',
      title: {
        standard: 'Level 4: Arrival Support, Helplines & Emergency-Safe Exit',
        plain: 'Level 4: Using Helplines and Leaving Safely in an Emergency',
        i18nKey: 'safeMigration.level4Title',
      },
      summary: {
        standard:
          'Practice scenario (Case #MIG-SYN-412): Fictional worker Rohan reaches the destination site and discovers unpaid wages and pressure not to leave the site.',
        plain:
          'Practice story (Case #MIG-SYN-412): Rohan reaches the work site, is not paid on time, and is told he cannot leave.',
      },
      entryNodeId: 'l4-node-1',
      nodes: [
        {
          id: 'l4-node-1',
          prompt: {
            standard:
              'After two weeks at "Nirmala Site Works (Fictional Sample)", wages are withheld and the supervisor threatens not to let workers exit the compound. Which support and safe-exit step should Rohan choose?',
            plain:
              'After two weeks, wages are not paid and the supervisor threatens workers who try to leave. What should Rohan do?',
          },
          corridorHighlightField: 'helplineChannel',
          verifiedRequirementSummary: {
            standard:
              'If movement is restricted or safety is threatened, call 112 immediately for physical safety; use 14434 (Labour Helpline) and 15100 (NALSA Free Legal Aid) for wage recovery and safe exit support.',
            plain:
              'If someone blocks you from leaving or threatens you, call 112 right away. Call 14434 or 15100 for pay and free legal help.',
          },
          hints: [
            {
              id: 'l4-h1',
              text: {
                standard: 'Physical safety and safe exit come before recovering disputed pay directly from a hostile supervisor.',
                plain: 'Your safety comes first—get to a safe place and call 112, 14434, or 15100.',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-safe-exit-helplines',
              label: {
                standard: 'Activate Emergency-Safe Exit: move to a safe public space with personal IDs, share live location/address with trusted contact, and call 112 (safety) plus 14434 / 15100 (labour & free legal aid).',
                plain: 'Use Safe Exit: take your IDs to a safe public place, tell family where you are, and call 112, 14434, and 15100.',
              },
              points: 25,
              outcomeKind: 'safe_exit_activated',
              nextNodeId: 'l4-node-2-recovery',
              reasoning: {
                standard:
                  'Prioritising physical exit, contacting ERSS 112 for coercion, and documenting details with 14434/15100 gives immediate protection and legal backing.',
                plain:
                  'Getting to safety first and calling 112, 14434, and 15100 protects you and starts official help.',
              },
              evidenceSourceIds: ['nalsa-legal-aid', 'labour-ministry-ismw'],
            },
            {
              id: 'l4-opt-wait-silently',
              label: {
                standard: 'Stay inside the compound without telling anyone and hope wages appear next month.',
                plain: 'Stay quiet inside and hope they pay next month.',
              },
              points: 0,
              outcomeKind: 'risk_warning',
              nextNodeId: 'l4-node-2-recovery',
              reasoning: {
                standard:
                  'Remaining isolated when movement is threatened increases vulnerability and delays official intervention.',
                plain:
                  'Staying silent when someone threatens you makes it harder to get help quickly.',
              },
              evidenceSourceIds: ['nalsa-legal-aid', 'labour-ministry-ismw'],
            },
          ],
        },
        {
          id: 'l4-node-2-recovery',
          prompt: {
            standard:
              'At a safe transit point, a legal aid volunteer asks what factual notes help file an official wage & safe-return complaint—without risking sensitive personal leaks. What should Rohan share?',
            plain:
              'At a safe help desk, what simple facts help file a wage complaint without sharing bank PINs or passwords?',
          },
          verifiedRequirementSummary: {
            standard:
              'Share employer/contractor name, work-site address, dates worked, and copy of any written offer/attendance record with the District Legal Services Authority (15100) or Labour Officer.',
            plain:
              'Share the employer name, work address, days worked, and any written offer or attendance notes with 15100 or the Labour Officer.',
          },
          hints: [
            {
              id: 'l4-h2',
              text: {
                standard: 'Dates worked, site address, and written offer copies are enough to open a labour/legal aid claim—never share OTPs or PINs.',
                plain: 'Work dates, site address, and offer copies help file a claim. Never give OTPs or PINs.',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-factual-dossier',
              label: {
                standard: 'Provide employer name, work-site address, dates worked, and offer/wage notes to DLSA (15100) / Labour Officer—keeping passwords and OTPs private.',
                plain: 'Give the company name, site address, work dates, and offer copy to 15100 / Labour Office, keeping PINs and OTPs private.',
              },
              points: 25,
              outcomeKind: 'safe_verified',
              nextNodeId: 'l4-terminal',
              reasoning: {
                standard:
                  'Factual work-site dates and employer details enable official conciliation under labour laws while maintaining digital security.',
                plain:
                  'Clear dates, addresses, and offer notes help officials act fast without putting your bank details at risk.',
              },
              evidenceSourceIds: ['nalsa-legal-aid', 'labour-ministry-ismw', 'eshram-official-portal'],
            },
            {
              id: 'l4-opt-give-up-no-written',
              label: {
                standard: 'Do not file anything because there was no formal stamp paper contract.',
                plain: 'Do not report it because there was no stamp paper.',
              },
              points: 5,
              outcomeKind: 'partial_caution',
              nextNodeId: 'l4-terminal',
              reasoning: {
                standard:
                  'Even without formal stamp paper, dates worked, messages, co-worker witnesses, and site details can support a free legal aid claim via 15100.',
                plain:
                  'Even without stamp paper, messages, dates, and co-worker details can still support a free claim through 15100.',
              },
              evidenceSourceIds: ['nalsa-legal-aid'],
            },
          ],
        },
        {
          id: 'l4-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 4 complete: You practised activating Emergency-Safe Exit routes, contacting 112 / 14434 / 15100, and preparing safe factual records for legal aid.',
            plain:
              'Level 4 done: You practised leaving safely in an emergency, calling 112 / 14434 / 15100, and sharing safe work-date notes.',
          },
        },
      ],
    },
  ],
};
