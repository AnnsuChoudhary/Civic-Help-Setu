/**
 * Curated Contributor Impact Stories (#6563)
 *
 * Every story below is grounded in a real merged pull request in
 * https://github.com/GoldRay19/Civic-Help-Setu verified from Git history.
 *
 * Evidence hygiene rules:
 * - No measured citizen outcomes, service adoption, or government endorsement
 *   are claimed here because repository Git history cannot measure real-world
 *   citizen usage.
 * - `potentialBenefits` are strictly separated from `measuredOutcomes`.
 * - Multi-contributor attribution only lists roles verifiable from Git history;
 *   unrecorded roles (e.g. designer, independent tester) remain open for
 *   attribution update requests.
 */

import { REPO_BASE_URL } from '../services/contributorImpactStoriesService';

export const CURATED_IMPACT_STORIES = [
  {
    id: 'story-pr-6251',
    title: 'Street Food Hygiene Directory',
    serviceArea: 'Food Safety & Vendor Licensing Information',
    civicDomain: 'food-safety',
    userNeed:
      'Citizens and small food vendors need a structured place to look up hygiene-related guidance and verification pathways in plain language across supported languages.',
    whatChanged:
      'Added the Street Food Hygiene Directory page, data module, service helpers, local storage layer, route metadata, multilingual locale entries, documentation, and unit/regression tests.',
    whoMayBenefit:
      'People checking local street-food hygiene guidance and contributors maintaining food-safety reference pages.',
    potentialBenefits: [
      'Centralizes hygiene guidance, route metadata, and localized labels in one navigable page.',
      'Adds test coverage around directory behavior, storage, and service logic to catch regressions during updates.',
    ],
    measuredOutcomes: [],
    limitations:
      'Real-world usage, vendor compliance impact, and inspection outcomes are not measured by this repository. Local directory records require periodic manual checking against official FSSAI or municipal notices.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit c4f4c09ad (PR #6251): 22 files changed across UI, data, locales, docs, and tests.',
    projectWork: {
      prNumber: 6251,
      prUrl: `${REPO_BASE_URL}/pull/6251`,
      commitSha: 'c4f4c09ad',
      commitUrl: `${REPO_BASE_URL}/commit/c4f4c09ad`,
      mergedAt: '2026-12-27',
      filesChanged: 22,
    },
    contributionTypes: ['author', 'reviewer', 'tester', 'documentation'],
    attributions: [
      {
        name: 'Pruthviraj-patil20',
        handle: 'Pruthviraj-patil20',
        role: 'author',
        contributionNote: 'Authored directory page, data module, services, locale strings, and tests in PR #6251.',
        profileUrl: 'https://github.com/Pruthviraj-patil20',
      },
      {
        name: 'Pruthviraj-patil20',
        handle: 'Pruthviraj-patil20',
        role: 'tester',
        contributionNote: 'Added unit and regression test files bundled with PR #6251.',
        profileUrl: 'https://github.com/Pruthviraj-patil20',
      },
      {
        name: 'Pruthviraj-patil20',
        handle: 'Pruthviraj-patil20',
        role: 'documentation',
        contributionNote: 'Added docs/street-food-hygiene-directory.md describing the module.',
        profileUrl: 'https://github.com/Pruthviraj-patil20',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6251 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-6183',
    title: 'Multi-Department Social Pension Delay Resolution Workspace',
    serviceArea: 'Social Welfare & Pension Grievance Support',
    civicDomain: 'social-welfare',
    userNeed:
      'Applicants facing delayed social pension payments often have to coordinate across multiple departments, notices, and escalation steps without a structured checklist.',
    whatChanged:
      'Added a dedicated social pension delay workspace with case state helpers, jurisdiction rules panel, history/notices panel, escalation correction panel, checklist export panel, storage, and SSR/unit tests.',
    whoMayBenefit:
      'Pension applicants organizing follow-up paperwork and community volunteers assisting with escalation steps.',
    potentialBenefits: [
      'Organizes notices, jurisdiction rules, and checklist exports into discrete, reviewable panels.',
      'Includes provenance badges and an escalation correction panel to keep user records clearer.',
    ],
    measuredOutcomes: [],
    limitations:
      'Does not submit grievances to government portals or guarantee faster disbursement. Jurisdiction rules need ongoing verification against current state circulars.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit a096f1ba1 (PR #6183): 19 files added under src/features/socialPensionDelay and guide metadata.',
    projectWork: {
      prNumber: 6183,
      prUrl: `${REPO_BASE_URL}/pull/6183`,
      commitSha: 'a096f1ba1',
      commitUrl: `${REPO_BASE_URL}/commit/a096f1ba1`,
      mergedAt: '2026-12-26',
      filesChanged: 19,
    },
    contributionTypes: ['author', 'reviewer', 'tester'],
    attributions: [
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'author',
        contributionNote: 'Built the multi-panel social pension delay workspace and case/directory modules in PR #6183.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'tester',
        contributionNote: 'Included Workspace SSR, Workspace unit, case, and directory tests.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6183 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-6180',
    title: 'District Public Hospital Grievance Routing & Response Tracker',
    serviceArea: 'Public Health & Hospital Grievance Guidance',
    civicDomain: 'health',
    userNeed:
      'Patients and caregivers raising complaints at district hospitals need a clear way to track which routing channel applies and log response steps.',
    whatChanged:
      'Introduced the districtHospitalGrievance feature module with Entries, Tracker, case logic, routing definitions, styles, guide data, and component/logic tests.',
    whoMayBenefit:
      'Patients, attendants, and helpers documenting hospital grievance routing steps locally before escalating through official channels.',
    potentialBenefits: [
      'Provides a single structured view for logging grievance entries and reviewing route options.',
      'Keeps core routing and case logic covered by automated tests.',
    ],
    measuredOutcomes: [],
    limitations:
      'Not connected to official hospital or state grievance portals; no data on hospital response speed or resolution rates is tracked here.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit b92ef2909 (PR #6180): 8 files added under src/features/districtHospitalGrievance.',
    projectWork: {
      prNumber: 6180,
      prUrl: `${REPO_BASE_URL}/pull/6180`,
      commitSha: 'b92ef2909',
      commitUrl: `${REPO_BASE_URL}/commit/b92ef2909`,
      mergedAt: '2026-12-26',
      filesChanged: 8,
    },
    contributionTypes: ['author', 'reviewer', 'tester'],
    attributions: [
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'author',
        contributionNote: 'Implemented the tracker, entry list, routing helpers, and stylesheet in PR #6180.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'tester',
        contributionNote: 'Added Tracker.test.jsx and case.test.js.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6180 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-6178',
    title: 'School Infrastructure Safety Disclosure & Repair Follow-Up Monitor',
    serviceArea: 'Education & Public School Infrastructure Transparency',
    civicDomain: 'education',
    userNeed:
      'Parents, school committees, and community observers need a consistent format to record school safety disclosures and track pending repair follow-ups.',
    whatChanged:
      'Added the schoolRepairMonitor feature containing Monitor and Register views, source references, domain logic, CSS styles, guide metadata, and unit tests.',
    whoMayBenefit:
      'School management committee members, parents, and civic researchers tracking repair disclosures and follow-up dates.',
    potentialBenefits: [
      'Structures safety disclosure items alongside source metadata for easier reference.',
      'Separates UI components, data logic, and source records for simpler maintenance.',
    ],
    measuredOutcomes: [],
    limitations:
      'Does not verify physical school inspections or confirm whether repairs are completed on the ground.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit 40f0bdd74 (PR #6178): 8 files added under src/features/schoolRepairMonitor.',
    projectWork: {
      prNumber: 6178,
      prUrl: `${REPO_BASE_URL}/pull/6178`,
      commitSha: '40f0bdd74',
      commitUrl: `${REPO_BASE_URL}/commit/40f0bdd74`,
      mergedAt: '2026-12-26',
      filesChanged: 8,
    },
    contributionTypes: ['author', 'reviewer', 'tester'],
    attributions: [
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'author',
        contributionNote: 'Created Monitor, Register, sources, and domain logic files in PR #6178.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'gavalidivya0-arch',
        handle: 'gavalidivya0-arch',
        role: 'tester',
        contributionNote: 'Added Monitor.test.jsx and monitor.test.js.',
        profileUrl: 'https://github.com/gavalidivya0-arch',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6178 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-6061',
    title: 'Skill Training Accessibility Guide',
    serviceArea: 'Accessibility & Vocational Training Guidance',
    civicDomain: 'accessibility',
    userNeed:
      'Learners with disabilities and training coordinators need accessible, structured reference guidance about accommodations and accessibility checks for skill training programs.',
    whatChanged:
      'Added the SkillTrainingAccessibility guide component, structured dataset, stylesheet, and component test file.',
    whoMayBenefit:
      'Prospective trainees looking for accessibility reference details and contributors building inclusive education guides.',
    potentialBenefits: [
      'Makes accessibility information easier to browse in a dedicated guide component.',
      'Adds a baseline test ensuring the guide renders as expected.',
    ],
    measuredOutcomes: [],
    limitations:
      'No independent screen-reader user study or training-centre adoption measurement has been attached to this PR.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit e8dc228c1 (PR #6061): 4 files added for the Skill Training Accessibility guide.',
    projectWork: {
      prNumber: 6061,
      prUrl: `${REPO_BASE_URL}/pull/6061`,
      commitSha: 'e8dc228c1',
      commitUrl: `${REPO_BASE_URL}/commit/e8dc228c1`,
      mergedAt: '2026-12-26',
      filesChanged: 4,
    },
    contributionTypes: ['author', 'reviewer', 'tester'],
    attributions: [
      {
        name: 'AnnsuChoudhary',
        handle: 'AnnsuChoudhary',
        role: 'author',
        contributionNote: 'Added SkillTrainingAccessibility component, styles, and guide data in PR #6061.',
        profileUrl: 'https://github.com/AnnsuChoudhary',
      },
      {
        name: 'AnnsuChoudhary',
        handle: 'AnnsuChoudhary',
        role: 'tester',
        contributionNote: 'Included SkillTrainingAccessibility.test.jsx.',
        profileUrl: 'https://github.com/AnnsuChoudhary',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6061 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-6054',
    title: 'Community Radio Schedule Accessibility Guide',
    serviceArea: 'Accessibility & Public Information Broadcasts',
    civicDomain: 'accessibility',
    userNeed:
      'Listeners relying on community radio for local public notices benefit from accessible schedule guidance and catalogue discoverability.',
    whatChanged:
      'Added the CommunityRadioScheduleAccessibility guide component, dataset, stylesheet, unit test, and registered the guide in NSOC26GuideCatalogue.jsx.',
    whoMayBenefit:
      'Community members consulting local broadcast schedules and contributors auditing civic accessibility guides.',
    potentialBenefits: [
      'Improves discoverability by registering the guide directly in the NSOC26 guide catalogue.',
      'Provides structured schedule accessibility references in a reusable component.',
    ],
    measuredOutcomes: [],
    limitations:
      'Does not connect to live radio station feeds or verify broadcast accuracy in individual districts.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit 9283feae0 (PR #6054): 5 files changed across component, data, test, and catalogue registration.',
    projectWork: {
      prNumber: 6054,
      prUrl: `${REPO_BASE_URL}/pull/6054`,
      commitSha: '9283feae0',
      commitUrl: `${REPO_BASE_URL}/commit/9283feae0`,
      mergedAt: '2026-12-26',
      filesChanged: 5,
    },
    contributionTypes: ['author', 'reviewer', 'tester'],
    attributions: [
      {
        name: 'AnnsuChoudhary',
        handle: 'AnnsuChoudhary',
        role: 'author',
        contributionNote: 'Built the guide and registered it in NSOC26GuideCatalogue.jsx in PR #6054.',
        profileUrl: 'https://github.com/AnnsuChoudhary',
      },
      {
        name: 'AnnsuChoudhary',
        handle: 'AnnsuChoudhary',
        role: 'tester',
        contributionNote: 'Included CommunityRadioScheduleAccessibility.test.jsx.',
        profileUrl: 'https://github.com/AnnsuChoudhary',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #6054 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-1609',
    title: 'First-Time Contribution Pathway Cards',
    serviceArea: 'Open Source Onboarding & Community Hub',
    civicDomain: 'contributor-experience',
    userNeed:
      'New open-source contributors often struggle to tell which files and issues match their skills across frontend, accessibility, civic data, AI safety, testing, and docs.',
    whatChanged:
      'Created responsive ContributionPathwayCards linking directly to targeted good-first-issue searches and repository folders, accompanied by documentation and SSR tests.',
    whoMayBenefit:
      'First-time contributors choosing a realistic entry point and maintainers guiding onboarding questions.',
    potentialBenefits: [
      'Directs newcomers to labeled issue queries and relevant directories without guessing.',
      'Highlights non-code contribution areas such as accessibility, civic data verification, and docs.',
    ],
    measuredOutcomes: [],
    limitations:
      'No telemetry or onboarding survey is attached to measure whether pathway cards increased first-PR completion.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit 76ba5876b (PR #1609): 4 files added including component, CSS, test, and docs/contribution-pathway-cards.md.',
    projectWork: {
      prNumber: 1609,
      prUrl: `${REPO_BASE_URL}/pull/1609`,
      commitSha: '76ba5876b',
      commitUrl: `${REPO_BASE_URL}/commit/76ba5876b`,
      mergedAt: '2026-11-28',
      filesChanged: 4,
    },
    contributionTypes: ['author', 'reviewer', 'tester', 'documentation'],
    attributions: [
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'author',
        contributionNote: 'Implemented ContributionPathwayCards component and responsive styles in PR #1609.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'tester',
        contributionNote: 'Added ContributionPathwayCards.test.jsx.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'documentation',
        contributionNote: 'Authored docs/contribution-pathway-cards.md.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #1609 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
  {
    id: 'story-pr-1610',
    title: 'Contributor Recognition Directory with Accessible Filters',
    serviceArea: 'Open Source Recognition & Community Hub',
    civicDomain: 'contributor-experience',
    userNeed:
      'Community hubs often highlight commit counts alone, overlooking accessible filtering and explicit recognition across diverse contribution areas.',
    whatChanged:
      'Added ContributorRecognitionDirectory with an ARIA radiogroup filter toolbar, polite live-region count announcements, safe GitHub profile links, empty-state reset, docs, and tests.',
    whoMayBenefit:
      'Contributors exploring peer work across domains and screen-reader users navigating the community directory.',
    potentialBenefits: [
      'Provides keyboard- and screen-reader-friendly category filtering with live result announcements.',
      'Links straight to verifiable GitHub profiles instead of unverified static records.',
    ],
    measuredOutcomes: [],
    limitations:
      'Filtering relies on tags passed into the component; automatic role attribution across all historical PRs is not implemented.',
    evidenceBasis: 'git-merge-and-diff',
    evidenceSummary:
      'Verified from merge commit ec7b8980e (PR #1610): 4 files added including component, CSS, test, and docs/contributor-recognition-cards.md.',
    projectWork: {
      prNumber: 1610,
      prUrl: `${REPO_BASE_URL}/pull/1610`,
      commitSha: 'ec7b8980e',
      commitUrl: `${REPO_BASE_URL}/commit/ec7b8980e`,
      mergedAt: '2026-11-28',
      filesChanged: 4,
    },
    contributionTypes: ['author', 'reviewer', 'tester', 'documentation'],
    attributions: [
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'author',
        contributionNote: 'Implemented ContributorRecognitionDirectory and accessible filter toolbar in PR #1610.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'tester',
        contributionNote: 'Added ContributorRecognitionDirectory.test.jsx.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Babin Bid',
        handle: 'Babin123456',
        role: 'documentation',
        contributionNote: 'Authored docs/contributor-recognition-cards.md.',
        profileUrl: 'https://github.com/Babin123456',
      },
      {
        name: 'Esha Jha',
        handle: 'GoldRay19',
        role: 'reviewer',
        contributionNote: 'Recorded merge committer for PR #1610 (full review thread available on GitHub).',
        profileUrl: 'https://github.com/GoldRay19',
      },
    ],
  },
];
