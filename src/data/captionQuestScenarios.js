/**
 * @file captionQuestScenarios.js
 * @description Synthetic scenario pack for the Civic Accessibility Caption Quest (#3551).
 *
 * All municipal notices, ward names, schedules, helpline examples, and drafts are fictional
 * synthetic practice exercises. Zero real personal data (Aadhaar, bank details, OTPs, passwords)
 * is ever requested or stored.
 */

import { CAPTION_QUEST_SCHEMA_VERSION } from './captionQuestSchema.js';

export const CAPTION_QUEST_SCENARIO_PACK = {
  schemaVersion: CAPTION_QUEST_SCHEMA_VERSION,
  id: 'civic-accessibility-caption-quest-pack',
  dataVersion: '2026.12.19-r1',
  reviewedAt: '2026-12-19',
  isSynthetic: true,
  practiceMode: 'untimed',
  title: {
    standard: 'Civic Accessibility Caption Quest',
    plain: 'Practice Fixing Missing Information in Public Notices',
    i18nKey: 'captionQuest.pageTitle',
  },
  syntheticNotice: {
    standard:
      'SYNTHETIC PRACTICE DATA: All sample municipal notices, ward numbers, schedules, and draft posters are fictional exercises designed to practise accessibility editing.',
    plain:
      'PRACTICE ONLY: All sample notices, ward names, and dates are pretend examples for learning. Do not enter real Aadhaar, bank, password, or OTP details.',
  },
  nonInferenceNotice: {
    standard:
      'No Legal, Eligibility, or Compliance Inference: Practice scores reflect editing decisions inside fictional scenarios only. They do not certify legal accessibility compliance, determine official notice validity, or infer citizen eligibility or risk.',
    plain:
      'Practice Score Only: Your score only shows how you practised fixing sample notices. It is not an official certificate and does not decide eligibility or legal rights.',
  },
  sources: {
    'rpwd-rules-2017-rule-15': {
      id: 'rpwd-rules-2017-rule-15',
      title: 'Rights of Persons with Disabilities Rules, 2017 — Rule 15 (Standards for Public Documents & Websites)',
      authority: 'Ministry of Social Justice and Empowerment, Government of India',
      jurisdiction: 'India (Central Statutory Framework)',
      effectiveDate: '2017-06-15',
      reviewedAt: '2026-11-20',
      verificationStatus: 'verified_official',
      url: 'https://depwd.gov.in/',
      notes: 'Mandates accessible electronic public documents, websites, and audio/video equivalents aligned with national accessibility standards.',
    },
    'gigw-3-guidelines': {
      id: 'gigw-3-guidelines',
      title: 'Guidelines for Indian Government Websites and Apps (GIGW 3.0)',
      authority: 'National Informatics Centre (NIC) & DARPG',
      jurisdiction: 'India (Union & State Public Portals)',
      effectiveDate: '2023-03-01',
      reviewedAt: '2026-12-01',
      verificationStatus: 'verified_official',
      url: 'https://guidelines.india.gov.in/',
      notes: 'Requires logical heading order, descriptive alt text, synchronised captions, plain language, and verified multilingual parity.',
    },
    'wcag-2-2-aa': {
      id: 'wcag-2-2-aa',
      title: 'Web Content Accessibility Guidelines (WCAG) 2.2 — Level AA',
      authority: 'W3C Web Accessibility Initiative (WAI)',
      jurisdiction: 'International Technical Standard (Referenced by GIGW 3.0)',
      effectiveDate: '2023-10-05',
      reviewedAt: '2026-12-10',
      verificationStatus: 'verified_official',
      url: 'https://www.w3.org/TR/WCAG22/',
      notes: 'Covers Info & Relationships (1.3.1), Meaningful Sequence (1.3.2), Non-text Content (1.1.1), Captions (1.2.2), and Language of Parts (3.1.2).',
    },
    'is-17802-ict': {
      id: 'is-17802-ict',
      title: 'IS 17802 (Parts 1 & 2) — Accessibility Requirements for ICT Products and Services',
      authority: 'Bureau of Indian Standards (BIS)',
      jurisdiction: 'India (National Standard)',
      effectiveDate: '2022-01-10',
      reviewedAt: '2026-11-15',
      verificationStatus: 'verified_official',
      url: 'https://www.bis.gov.in/',
      notes: 'Requires transcripts, synchronized captions, and unambiguous plain-language public advisories.',
    },
    'stale-municipal-circular-2024': {
      id: 'stale-municipal-circular-2024',
      title: 'Sample Municipal Notice Formatting Circular (2024 Archive)',
      authority: 'Model Urban Local Body Directorate (Synthetic Reference)',
      jurisdiction: 'State Municipal Practice Template (Needs Re-Verification)',
      effectiveDate: '2024-02-01',
      reviewedAt: '2024-05-10',
      verificationStatus: 'stale_official',
      url: 'https://guidelines.india.gov.in/',
      notes: 'Older than 180 days since last review; verify current state urban-local-body notice rules before relying on local templates.',
    },
    'unverified-community-checklist': {
      id: 'unverified-community-checklist',
      title: 'Crowdsourced Social Media Notice Captioning Blog Tip (Unverified)',
      authority: 'Unverified Community Draft',
      jurisdiction: 'Informal / Unverified',
      effectiveDate: '2025-08-14',
      reviewedAt: '2025-08-14',
      verificationStatus: 'unverified_community',
      url: 'https://www.w3.org/WAI/',
      notes: 'Flagged as unverified community guidance: suggests shortcuts like pasting filenames into alt text or skipping human translation review.',
    },
  },
  scoringRubric: {
    maxScorePerDecision: 25,
    bands: [
      {
        id: 'exemplary-publisher',
        minRatio: 0.85,
        title: {
          standard: 'Exemplary Inclusive Publisher',
          plain: 'Strong Inclusive Notice Editor',
        },
        feedback: {
          standard:
            'You combined automated structural checks with careful human semantic review across headings, reading order, alt text, captions, plain language, and multilingual parity.',
          plain:
            'You checked both the automatic tool and human details—like clear headings, helpful image descriptions, full captions, simple words, and accurate translations.',
        },
      },
      {
        id: 'thorough-reviewer',
        minRatio: 0.65,
        title: {
          standard: 'Thorough Accessibility Reviewer',
          plain: 'Careful Notice Reviewer',
        },
        feedback: {
          standard:
            'You resolved most structural and media barriers and spotted where automated tools alone miss missing context. Revisit any partial fixes to sharpen concise descriptions.',
          plain:
            'You fixed most barriers and noticed where automatic checks miss meaning. You can replay a level to refine any partial edits.',
        },
      },
      {
        id: 'developing-editor',
        minRatio: 0.4,
        title: {
          standard: 'Developing Notice Editor',
          plain: 'Learning Notice Editor',
        },
        feedback: {
          standard:
            'You caught several visible formatting gaps, while some reading-order, caption accuracy, or multilingual parity checks remained incomplete. Use hints to compare evidence.',
          plain:
            'You fixed some notice issues, while reading order, captions, or translations still needed a closer look. Try using the hints to compare choices.',
        },
      },
      {
        id: 'emerging-explorer',
        minRatio: 0,
        title: {
          standard: 'Emerging Accessibility Explorer',
          plain: 'Just Getting Started',
        },
        feedback: {
          standard:
            'Accessibility editing takes practice—every hint and explanation shows why automated checks and human verification work together.',
          plain:
            'Every edit helps you learn. Open the hints and explanations to see what helps screen-reader and multilingual readers.',
        },
      },
    ],
  },
  levels: [
    // =========================================================================
    // LEVEL 1: MEANINGFUL HEADINGS & READING ORDER
    // =========================================================================
    {
      id: 'level-1-headings-reading-order',
      order: 1,
      skillFocus: ['headings', 'reading_order'],
      title: {
        standard: 'Level 1: Meaningful Headings & Reading Order',
        plain: 'Level 1: Clear Headings & Reading Order',
        i18nKey: 'captionQuest.level1Title',
      },
      summary: {
        standard:
          'Repair a synthetic municipal water-supply & ration restoration notice where bold text replaced real headings and two floating columns scramble screen-reader reading order.',
        plain:
          'Fix a sample water and ration notice where headings are just bold text and two side-by-side boxes read in the wrong order.',
      },
      entryNodeId: 'l1-heading-structure',
      nodes: [
        {
          id: 'l1-heading-structure',
          prompt: {
            standard:
              'Automated checks flagged visual-only bold lines and a skipped heading level (H1 → H4) in the Synthetic Ward 14 Water & Ration Notice. Which structural repair should you apply first?',
            plain:
              'The automatic check found bold lines used instead of real headings, and a jump from Heading 1 to Heading 4. What should you fix first?',
          },
          noticeArtifact: {
            noticeId: 'SYN-NOTICE-W14-01',
            title: {
              standard: 'Ward 14 Pipeline Flushing & Ration Distribution Schedule (Synthetic)',
              plain: 'Ward 14 Water & Ration Timing Notice (Sample)',
            },
            jurisdiction: 'Sample Municipal Corporation — Ward 14 (Synthetic)',
            effectiveDate: '2026-12-20',
            blocks: [
              {
                id: 'blk-h1',
                role: 'heading',
                level: 1,
                isSemanticHeading: true,
                text: 'Ward 14 Public Notice: Water Supply & Ration Camp',
                orderIndex: 1,
              },
              {
                id: 'blk-bold-1',
                role: 'heading',
                level: 4,
                isSemanticHeading: false,
                visualBoldOnly: true,
                text: 'AFFECTED LANES AND TIMINGS',
                orderIndex: 2,
              },
              {
                id: 'blk-body-right',
                role: 'paragraph',
                text: 'Emergency Tanker Desk (Synthetic Demo): 1800-000-0114 (08:00–20:00). No fees or Aadhaar required for drinking water tankers.',
                orderIndex: 4,
                visualColumn: 'right-sidebar-floated-first-in-dom',
              },
              {
                id: 'blk-body-left',
                role: 'paragraph',
                text: 'Morning pipe supply pauses 06:00–11:00 on 20 Dec 2026 for flushing. Ration tokens remain valid all week.',
                orderIndex: 3,
                visualColumn: 'left-main-floated-second-in-dom',
              },
            ],
            multilingualEquivalents: {
              en: 'Pipe supply pauses 06:00–11:00 on 20 Dec 2026; ration tokens remain valid all week.',
              hi: '20 दिसम्बर 2026 को सुबह 06:00–11:00 जलापूर्ति बंद रहेगी; राशन टोकन पूरे सप्ताह मान्य रहेंगे।',
              bn: '২০ ডিসেম্বর ২০২৬ সকাল ০৬:০০–১১:০০ জল সরবরাহ বন্ধ থাকবে; রেশন টোকেন সারা সপ্তাহ বৈধ থাকবে।',
              ta: '20 டிசம்பர் 2026 காலை 06:00–11:00 குடிநீர் நிறுத்தம்; ரேஷன் டோக்கன் வாரம் முழுவதும் செல்லும்.',
            },
          },
          automatedRules: [
            {
              id: 'rule-heading-hierarchy',
              type: 'heading_hierarchy',
              standardRef: 'WCAG 2.2 SC 1.3.1 / GIGW 3.0 §4.2',
              label: {
                standard: 'Sequential heading levels without skipped levels (H1 → H2 → H3)',
                plain: 'Headings go in order (H1, then H2) without skipping numbers',
              },
            },
            {
              id: 'rule-visual-headings',
              type: 'visual_pseudo_headings',
              standardRef: 'WCAG 2.2 SC 1.3.1',
              label: {
                standard: 'No visual-only bold text pretending to be section headings',
                plain: 'Section titles use real heading tags, not just bold text',
              },
            },
            {
              id: 'rule-reading-order',
              type: 'reading_order_sequence',
              standardRef: 'WCAG 2.2 SC 1.3.2 (Meaningful Sequence)',
              label: {
                standard: 'DOM reading order matches logical visual reading sequence',
                plain: 'Screen-reader reading order matches the page layout',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l1-meaningful-title',
              prompt: {
                standard: 'Human review: Do the heading labels describe the action/content clearly rather than vague labels like "Details"?',
                plain: 'Human check: Do headings clearly say what each section is about?',
              },
            },
          ],
          hints: [
            {
              id: 'l1-h1',
              text: {
                standard: 'Screen-reader users jump between sections with heading shortcuts (H / 1–6). Bold paragraphs (`<p><strong>`) are invisible to heading navigation.',
                plain: 'Screen readers jump by real headings. Bold paragraphs look like headings on screen, but screen readers skip them.',
              },
            },
            {
              id: 'l1-h2',
              text: {
                standard: 'After H1 ("Ward 14 Public Notice"), the next major section should be a semantic H2—not H4—so assistive technology preserves the document outline.',
                plain: 'After Heading 1, the next section should be Heading 2—not Heading 4.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-semantic-h2',
              label: {
                standard: 'Convert the bold section line into a semantic H2 ("Affected Lanes, Dates & Water Tanker Timings") and normalize outline levels.',
                plain: 'Change the bold line into a real Heading 2 with a clear title.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l1-reading-order',
              skillTags: ['headings'],
              appliedPatch: {
                fixHeadings: true,
              },
              reasoning: {
                standard:
                  'Converting visual bold text to a descriptive H2 directly satisfies WCAG 1.3.1 and GIGW 3.0. Screen-reader users can jump straight to timings without guessing.',
                plain:
                  'Making it a real Heading 2 lets screen readers jump directly to the timings section.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines', 'rpwd-rules-2017-rule-15'],
            },
            {
              id: 'l1-opt-keep-h4',
              label: {
                standard: 'Add an H4 tag because it matches the smaller visual font size, without changing CSS styling.',
                plain: 'Use Heading 4 because the text looks small.',
              },
              points: 10,
              outcomeKind: 'partial_fix',
              nextNodeId: 'l1-reading-order',
              skillTags: ['headings'],
              appliedPatch: {
                fixBoldOnlyKeepSkip: true,
              },
              reasoning: {
                standard:
                  'Using a semantic heading tag helps slightly more than bold text, but skipping H2 and H3 confuses assistive-tech outline navigation. Style size with CSS, not skipped heading levels.',
                plain:
                  'Using a heading tag is better than bold text, but skipping Heading 2 and 3 still confuses screen readers.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'stale-municipal-circular-2024'],
            },
            {
              id: 'l1-opt-keep-bold',
              label: {
                standard: 'Leave it as uppercase bold paragraph text since sighted readers can already spot it.',
                plain: 'Leave it as bold text because it is easy to see.',
              },
              points: 0,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l1-reading-order-remediation',
              skillTags: ['headings'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Visual-only bold formatting fails WCAG 1.3.1 and RPwD Rule 15: blind and low-vision users navigating by headings cannot jump to critical shutoff timings.',
                plain:
                  'Bold text alone cannot be navigated by screen-reader heading shortcuts, so users can miss the shutoff time.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'rpwd-rules-2017-rule-15'],
            },
          ],
        },
        {
          id: 'l1-reading-order-remediation',
          prompt: {
            standard:
              'Automated audit still flags an outline gap AND a reading-order inversion: the floated right sidebar ("Tanker Desk") reads before the main pause schedule. How do you repair both before publishing?',
            plain:
              'The check still flags missing headings and a mixed-up reading order where the side box reads before the main schedule. How do you fix both?',
          },
          automatedRules: [
            {
              id: 'rule-heading-hierarchy-recheck',
              type: 'heading_hierarchy',
              standardRef: 'WCAG 2.2 SC 1.3.1',
              label: {
                standard: 'Sequential heading outline (H1 → H2)',
                plain: 'Headings go in order (H1 → H2)',
              },
            },
            {
              id: 'rule-reading-order-recheck',
              type: 'reading_order_sequence',
              standardRef: 'WCAG 2.2 SC 1.3.2',
              label: {
                standard: 'Logical DOM source order before CSS grid/flex positioning',
                plain: 'Source text reads in logical order',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l1-tab-walk',
              prompt: {
                standard: 'Human review: Walked through the notice with Tab / screen reader from top to bottom to verify dates precede helpline details.',
                plain: 'Human check: Tested reading from top to bottom so dates come before helpline numbers.',
              },
            },
          ],
          hints: [
            {
              id: 'l1-remed-h1',
              text: {
                standard: 'Reorder the HTML/DOM blocks so the main schedule appears before the secondary tanker sidebar, and use CSS layout rather than DOM hacks.',
                plain: 'Put the main schedule first in the document order, then place the helpline box after it.',
              },
            },
          ],
          options: [
            {
              id: 'l1-remed-fix-both',
              label: {
                standard: 'Promote section titles to H2, move the main schedule ahead of the sidebar in DOM order, and verify top-to-bottom focus flow.',
                plain: 'Fix the H2 headings and put the main schedule first in reading order.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l1-terminal',
              skillTags: ['headings', 'reading_order'],
              appliedPatch: {
                fixHeadings: true,
                fixReadingOrder: true,
              },
              reasoning: {
                standard:
                  'Restoring both semantic H2 headings and logical DOM source order ensures linear reading for screen readers, magnifiers, and keyboard users.',
                plain:
                  'Fixing both headings and reading order makes the notice clear for screen readers and keyboard users.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines'],
            },
            {
              id: 'l1-remed-order-only',
              label: {
                standard: 'Use CSS `order: -1` visually while leaving the helpline sidebar first in the DOM.',
                plain: 'Change only the visual CSS order and keep the document order unchanged.',
              },
              points: 5,
              outcomeKind: 'needs_human_review',
              nextNodeId: 'l1-terminal',
              skillTags: ['reading_order'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'CSS `order` changes visual placement without fixing DOM/screen-reader reading order, leaving keyboard and assistive-tech users reading out of sequence.',
                plain:
                  'Visual CSS order does not fix what a screen reader reads first.',
              },
              evidenceSourceIds: ['wcag-2-2-aa'],
            },
          ],
        },
        {
          id: 'l1-reading-order',
          prompt: {
            standard:
              'Headings are now semantic. Next, the automated check flags a reading-order mismatch: the floated "Emergency Tanker Desk" box appears in the DOM before the core "Morning pipe supply pauses" paragraph. What fixes the reading order cleanly?',
            plain:
              'Headings are fixed. Now the check warns that the side helpline box reads before the main water pause schedule. What fixes the reading order?',
          },
          automatedRules: [
            {
              id: 'rule-heading-ok',
              type: 'heading_hierarchy',
              standardRef: 'WCAG 2.2 SC 1.3.1',
              label: {
                standard: 'Sequential heading outline verified',
                plain: 'Headings go in order',
              },
            },
            {
              id: 'rule-reading-order-2',
              type: 'reading_order_sequence',
              standardRef: 'WCAG 2.2 SC 1.3.2',
              label: {
                standard: 'DOM source order matches logical narrative sequence',
                plain: 'Reading order matches the logical story',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l1-read-sequence',
              prompt: {
                standard: 'Human review: Confirm a listener hearing the notice linearly understands WHAT is happening and WHEN before secondary helpline info.',
                plain: 'Human check: Confirm a listener hears WHAT happens and WHEN before the side notes.',
              },
            },
          ],
          hints: [
            {
              id: 'l1-ro-h1',
              text: {
                standard: 'Assistive technology reads the underlying DOM order, not CSS `float` or visual `grid-column` placement.',
                plain: 'Screen readers follow document order, not visual box placement.',
              },
            },
          ],
          options: [
            {
              id: 'l1-ro-dom-fix',
              label: {
                standard: 'Place the main schedule block before the Tanker Desk box in DOM source order and use responsive CSS grid/flex for visual placement.',
                plain: 'Put the main schedule first in document order and style columns with responsive CSS.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l1-terminal',
              skillTags: ['reading_order'],
              appliedPatch: {
                fixReadingOrder: true,
              },
              reasoning: {
                standard:
                  'Aligning DOM source order with the logical sequence (event & date → affected lanes → tanker helpline) satisfies WCAG 1.3.2 on both desktop columns and mobile single-column views.',
                plain:
                  'Putting the main facts first in document order makes the notice read clearly on screen readers and phones.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines'],
            },
            {
              id: 'l1-ro-tabindex',
              label: {
                standard: 'Keep the DOM reversed and add positive `tabindex="1"` / `tabindex="2"` attributes on paragraphs.',
                plain: 'Keep the mixed-up order and add positive tabindex numbers.',
              },
              points: 5,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l1-terminal',
              skillTags: ['reading_order'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Positive `tabindex` breaks predictable keyboard navigation and does not fix screen-reader browse mode reading order.',
                plain:
                  'Positive tabindex numbers confuse keyboard users and do not fix screen-reader reading order.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'unverified-community-checklist'],
            },
          ],
        },
        {
          id: 'l1-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 1 complete: You practised converting visual bold text into sequential semantic headings and aligning DOM reading order with visual columns.',
            plain:
              'Level 1 finished: You practised using real headings and fixing reading order.',
          },
        },
      ],
    },

    // =========================================================================
    // LEVEL 2: ALT TEXT & COMPLEX VISUALS
    // =========================================================================
    {
      id: 'level-2-alt-text-visuals',
      order: 2,
      skillFocus: ['alt_text'],
      title: {
        standard: 'Level 2: Alt Text & Complex Visuals',
        plain: 'Level 2: Image Descriptions (Alt Text)',
        i18nKey: 'captionQuest.level2Title',
      },
      summary: {
        standard:
          'Repair a synthetic Flood Relief Shelter Notice containing a filename alt attribute (`IMG_2026_map.png`), an unlabelled shelter capacity chart, and a decorative municipal seal.',
        plain:
          'Fix a sample flood shelter notice that has a camera filename as alt text, a chart with no text summary, and a decorative stamp.',
      },
      entryNodeId: 'l2-map-alt-text',
      nodes: [
        {
          id: 'l2-map-alt-text',
          prompt: {
            standard:
              'The automated checker flagged `alt="IMG_2026_map.png"` on the Ward 9 Flood Shelter route graphic, and an empty decorative border seal with `alt="blue decorative swirl stamp"`. How should you repair the route graphic alt text?',
            plain:
              'The automatic check caught `alt="IMG_2026_map.png"` on the shelter map image. What is the best replacement?',
          },
          noticeArtifact: {
            noticeId: 'SYN-NOTICE-W09-02',
            title: {
              standard: 'Ward 9 Monsoon Relief Shelter & Step-Free Access Notice (Synthetic)',
              plain: 'Ward 9 Flood Shelter & Step-Free Entry Notice (Sample)',
            },
            jurisdiction: 'Sample District Disaster Authority (Synthetic)',
            effectiveDate: '2026-12-18',
            blocks: [
              {
                id: 'blk-l2-h1',
                role: 'heading',
                level: 1,
                isSemanticHeading: true,
                text: 'Ward 9 Relief Shelter & Accessible Entry Route',
                orderIndex: 1,
              },
              {
                id: 'blk-l2-seal',
                role: 'image',
                decorative: true,
                altText: 'blue decorative swirl stamp',
                caption: '',
                text: 'Decorative municipal border emblem',
                orderIndex: 2,
              },
              {
                id: 'blk-l2-map',
                role: 'image',
                decorative: false,
                isComplexChart: true,
                altText: 'IMG_2026_map.png',
                longDescription: '',
                text: 'Route map from Main Bus Stand to Model School Shelter (ramp gate on East Lane)',
                orderIndex: 3,
              },
            ],
            multilingualEquivalents: {
              en: 'Model School Relief Shelter opens 24x7; step-free ramp entrance is on East Lane.',
              hi: 'मॉडल स्कूल राहत आश्रय 24x7 खुला है; रैंप प्रवेश पूर्वी लेन पर है।',
              bn: 'মডেল স্কুল ত্রাণ আশ্রয় ২৪x৭ খোলা; র‍্যাম্প প্রবেশপথ পূর্ব লেনে।',
              ta: 'மாடல் பள்ளி நிவாரண முகாம் 24x7 திறந்துள்ளது; சாய்தள நுழைவு கிழக்கு தெருவில் உள்ளது.',
            },
          },
          automatedRules: [
            {
              id: 'rule-alt-filename',
              type: 'alt_text_filename_check',
              standardRef: 'WCAG 2.2 SC 1.1.1 (Non-text Content)',
              label: {
                standard: 'Informative images must not use raw filenames as alt text',
                plain: 'Images must not use camera filenames like IMG_2026.png',
              },
            },
            {
              id: 'rule-alt-presence',
              type: 'alt_text_presence',
              standardRef: 'WCAG 2.2 SC 1.1.1 / GIGW 3.0 §4.1',
              label: {
                standard: 'Complex maps/charts include concise alt text plus structured text equivalent',
                plain: 'Maps and charts have both short alt text and full text directions',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l2-landmark-accuracy',
              prompt: {
                standard: 'Human review: Confirm the text alternative names the exact step-free entrance (East Lane ramp gate) and landmark distance.',
                plain: 'Human check: Confirm the description gives the exact ramp gate street name (East Lane).',
              },
            },
          ],
          hints: [
            {
              id: 'l2-h1',
              text: {
                standard: 'Automated checks can detect a filename like `.png`, but only human review knows whether "East Lane ramp gate" is accurately described.',
                plain: 'An automatic check catches ".png", while a human must check that the street name and ramp gate are included.',
              },
            },
            {
              id: 'l2-h2',
              text: {
                standard: 'For complex route maps, combine concise `alt` text with a structured bullet/paragraph text route right below the image.',
                plain: 'For a complex map, write a short alt summary plus step-by-step text directions nearby.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-concise-plus-text',
              label: {
                standard: 'Set concise alt text ("Map of Ward 9 step-free route from Main Bus Stand to Model School East Lane ramp gate") and add step-by-step text directions below.',
                plain: 'Add a clear map summary in alt text plus step-by-step text directions below.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l2-decorative-seal',
              skillTags: ['alt_text'],
              appliedPatch: {
                fixMapAltText: true,
                addMapLongDescription: true,
              },
              reasoning: {
                standard:
                  'Concise alt text identifies the image immediately, while the adjacent text directions convey every street turn and ramp entrance without stuffing 100 words into an `alt` attribute.',
                plain:
                  'Short alt text plus full text directions gives blind and low-vision readers every turn and ramp gate.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines', 'rpwd-rules-2017-rule-15'],
            },
            {
              id: 'l2-opt-generic-alt',
              label: {
                standard: 'Replace the filename with `alt="Flood shelter map"`.',
                plain: 'Change the filename to `alt="Flood shelter map"`.',
              },
              points: 10,
              outcomeKind: 'needs_human_review',
              nextNodeId: 'l2-decorative-seal',
              skillTags: ['alt_text'],
              appliedPatch: {
                fixMapAltTextGenericOnly: true,
              },
              reasoning: {
                standard:
                  'Removing the filename passes basic automated checks, but human review reveals the critical information—the East Lane step-free ramp entrance—is still missing for screen-reader users.',
                plain:
                  'An automatic check passes, but a reader still does not know where the shelter or ramp gate is.',
              },
              evidenceSourceIds: ['wcag-2-2-aa'],
            },
            {
              id: 'l2-opt-empty-alt-map',
              label: {
                standard: 'Set `alt=""` on the shelter map so the automated filename warning disappears.',
                plain: 'Make alt text empty (`alt=""`) so the warning disappears.',
              },
              points: 0,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l2-decorative-seal',
              skillTags: ['alt_text'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Using `alt=""` on an informative map hides essential route and step-free entrance details from screen-reader users. Empty alt is only for purely decorative graphics.',
                plain:
                  'Empty alt hides the map completely from screen readers, even though the map has vital directions.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'unverified-community-checklist'],
            },
          ],
        },
        {
          id: 'l2-decorative-seal',
          prompt: {
            standard:
              'Next, review the purely decorative corner border swirl (`alt="blue decorative swirl stamp"`). How should decorative graphics be marked so screen readers stay focused on the notice?',
            plain:
              'Next, look at the decorative corner swirl image (`alt="blue decorative swirl stamp"`). How should decorative art be marked?',
          },
          automatedRules: [
            {
              id: 'rule-alt-presence-seal',
              type: 'alt_text_presence',
              standardRef: 'WCAG 2.2 SC 1.1.1',
              label: {
                standard: 'Informative graphics have meaningful alt; decorative graphics use alt=""',
                plain: 'Useful images are described; decorative art uses empty alt=""',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l2-decorative-judgment',
              prompt: {
                standard: 'Human review: Verify the graphic conveys no official seal number, date, or instructional meaning before marking it decorative.',
                plain: 'Human check: Confirm the swirl has no seal number or important words before hiding it.',
              },
            },
          ],
          hints: [
            {
              id: 'l2-seal-h1',
              text: {
                standard: 'Only humans can judge whether an image is decorative vs informative. Purely ornamental borders use `alt=""` (null alt) so screen readers skip noise.',
                plain: 'Purely decorative borders use `alt=""` so screen readers do not announce "swirl stamp" repeatedly.',
              },
            },
          ],
          options: [
            {
              id: 'l2-seal-null-alt',
              label: {
                standard: 'Confirm it carries no text/seal metadata and mark it decorative (`alt=""` and `aria-hidden="true"`).',
                plain: 'Check it holds no useful words and set `alt=""` so screen readers skip it.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l2-terminal',
              skillTags: ['alt_text'],
              appliedPatch: {
                fixDecorativeSeal: true,
              },
              reasoning: {
                standard:
                  'Using `alt=""` after human verification prevents repetitive screen-reader clutter while ensuring informative official seals with text remain described.',
                plain:
                  'Setting `alt=""` on pure decoration keeps the notice clean and easy to listen to.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines'],
            },
            {
              id: 'l2-seal-long-desc',
              label: {
                standard: 'Expand the alt text to "Ornamental blue gradient border swirl in top right corner of page".',
                plain: 'Write a long description of the blue swirl border.',
              },
              points: 10,
              outcomeKind: 'partial_fix',
              nextNodeId: 'l2-terminal',
              skillTags: ['alt_text'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'While descriptive, announcing purely ornamental borders slows down citizens trying to reach emergency shelter details.',
                plain:
                  'Long descriptions of decoration waste time when people are looking for shelter info.',
              },
              evidenceSourceIds: ['wcag-2-2-aa'],
            },
          ],
        },
        {
          id: 'l2-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 2 complete: You distinguished informative complex maps (requiring concise alt + text directions) from decorative borders (`alt=""`).',
            plain:
              'Level 2 finished: You practised writing clear map descriptions and hiding decorative clutter.',
          },
        },
      ],
    },

    // =========================================================================
    // LEVEL 3: CAPTIONS, TRANSCRIPTS & AUDIO/VIDEO BRIEFINGS
    // =========================================================================
    {
      id: 'level-3-captions-transcripts',
      order: 3,
      skillFocus: ['captions'],
      title: {
        standard: 'Level 3: Captions, Transcripts & Audio/Video Briefings',
        plain: 'Level 3: Video Captions & Text Transcripts',
        i18nKey: 'captionQuest.level3Title',
      },
      summary: {
        standard:
          'Repair a synthetic Cyclone Alert & Public Hearing briefing video where auto-captions garbled emergency numbers, omitted speaker labels, and skipped visual-only deadline cards.',
        plain:
          'Fix a sample emergency briefing video where auto-captions got phone numbers wrong and missed on-screen dates.',
      },
      entryNodeId: 'l3-caption-repair',
      nodes: [
        {
          id: 'l3-caption-repair',
          prompt: {
            standard:
              'The notice embeds a 90-second video briefing. Auto-captions generated `"Call one one two or one zero seven zero for boat rescue"` with no speaker labels, and skipped a silent end-card showing the shelter cutoff time (`18:30 IST`). What must be repaired?',
            plain:
              'The video has auto-captions that missed speaker names, wrote numbers in unclear words, and skipped a silent screen showing the `18:30` deadline. How do you fix it?',
          },
          noticeArtifact: {
            noticeId: 'SYN-NOTICE-CYC-03',
            title: {
              standard: 'Coastal Ward Evacuation & Public Hearing Video Advisory (Synthetic)',
              plain: 'Storm Evacuation & Hearing Video Notice (Sample)',
            },
            jurisdiction: 'Sample State Emergency Briefing Cell (Synthetic)',
            effectiveDate: '2026-12-19',
            blocks: [
              {
                id: 'blk-l3-h1',
                role: 'heading',
                level: 1,
                isSemanticHeading: true,
                text: 'Synthetic Coastal Advisory Video Briefing',
                orderIndex: 1,
              },
              {
                id: 'blk-l3-video',
                role: 'media',
                hasCaptions: true,
                captionsHumanReviewed: false,
                hasSpeakerLabels: false,
                hasVisualCardDescription: false,
                hasTranscript: false,
                captionSample: 'call one one two or one zero seven zero for shelter transport',
                text: '90-second briefing by Ward Officer & Sign Language Interpreter (Synthetic)',
                orderIndex: 2,
              },
            ],
            multilingualEquivalents: {
              en: 'Evacuation buses depart at 18:30 IST; emergency helplines 112 and 1070.',
              hi: 'निकासी बसें 18:30 IST पर रवाना होंगी; आपातकालीन हेल्पलाइन 112 और 1070।',
              bn: 'উদ্ধার বাস ১৮:৩০ IST-তে ছাড়বে; জরুরি হেল্পলাইন ১১২ এবং ১০৭০।',
              ta: 'மீட்பு பேருந்துகள் 18:30 IST மணிக்கு புறப்படும்; அவசர உதவி எண்கள் 112 மற்றும் 1070.',
            },
          },
          automatedRules: [
            {
              id: 'rule-captions-speakers',
              type: 'captions_and_speakers',
              standardRef: 'WCAG 2.2 SC 1.2.2 (Captions) / IS 17802',
              label: {
                standard: 'Synchronized captions include speaker identification and exact numerals',
                plain: 'Video captions show who is speaking and clear digits (112, 1070)',
              },
            },
            {
              id: 'rule-transcript',
              type: 'transcript_presence',
              standardRef: 'WCAG 2.2 SC 1.2.3 / 1.2.5 / GIGW 3.0',
              label: {
                standard: 'Full plain-text transcript includes silent visual-card deadlines',
                plain: 'Full text transcript includes silent on-screen dates and times',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l3-helpline-digits',
              prompt: {
                standard: 'Human review: Verify every helpline digit (112, 1070) and cutoff time (18:30 IST) in the VTT captions matches the audio and visual slide verbatim.',
                plain: 'Human check: Confirm helpline numbers (112, 1070) and time (18:30) match the video exactly.',
              },
            },
          ],
          hints: [
            {
              id: 'l3-h1',
              text: {
                standard: 'Automated checkers only verify that a `<track kind="captions">` file exists—they cannot catch mis-transcribed emergency digits or missing speaker names.',
                plain: 'Automatic checks only check that a caption file exists—they miss wrong numbers and missing speaker names.',
              },
            },
            {
              id: 'l3-h2',
              text: {
                standard: 'Silent visual text cards ("Bus leaves 18:30 IST") must appear in both an audio description/spoken summary and the downloadable text transcript.',
                plain: 'Silent text shown on screen must also be described in audio/text transcript for blind users.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-full-caption-transcript',
              label: {
                standard: 'Human-edit the captions with speaker labels (`[Ward Officer]:`) and clear numerals (`112`, `1070`), add the `18:30 IST` slide info to audio description, and publish a full transcript.',
                plain: 'Fix the captions with speaker names and clear digits, describe the silent 18:30 slide, and add a full transcript.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l3-transcript-format',
              skillTags: ['captions'],
              appliedPatch: {
                fixCaptionsAndSpeakers: true,
                fixTranscript: true,
              },
              reasoning: {
                standard:
                  'Human-verified captions protect Deaf and hard-of-hearing citizens from ASR errors on numbers, while audio description + a full transcript serve blind, DeafBlind, and low-bandwidth readers.',
                plain:
                  'Edited captions with clear numbers plus a full text transcript help Deaf, blind, and low-bandwidth readers.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'is-17802-ict', 'rpwd-rules-2017-rule-15'],
            },
            {
              id: 'l3-opt-autocaption-only',
              label: {
                standard: 'Keep the unedited auto-captions because a caption track is technically attached.',
                plain: 'Keep the automatic captions as-is because captions are already turned on.',
              },
              points: 5,
              outcomeKind: 'needs_human_review',
              nextNodeId: 'l3-transcript-format',
              skillTags: ['captions'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Unreviewed ASR captions frequently mangle Indian place names, speaker changes, and helpline digits, failing WCAG 1.2.2 accuracy requirements.',
                plain:
                  'Unchecked auto-captions often get place names and phone numbers wrong.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'is-17802-ict'],
            },
            {
              id: 'l3-opt-burn-in-only',
              label: {
                standard: 'Burn open text onto the video frames and skip VTT captions and transcripts.',
                plain: 'Put text only inside the video picture and skip caption files and transcripts.',
              },
              points: 5,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l3-transcript-format',
              skillTags: ['captions'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Burned-in text cannot be resized, translated, read by Braille displays, or indexed on low-bandwidth text views.',
                plain:
                  'Text inside the video picture cannot be read by screen readers or resized.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines'],
            },
          ],
        },
        {
          id: 'l3-transcript-format',
          prompt: {
            standard:
              'Before publishing the transcript for low-bandwidth and screen-reader users, how should the transcript present non-speech cues and visual-only schedule tables?',
            plain:
              'How should the text transcript show sound cues and visual schedule details?',
          },
          automatedRules: [
            {
              id: 'rule-transcript-format',
              type: 'transcript_presence',
              standardRef: 'WCAG 2.2 SC 1.2.3 / IS 17802',
              label: {
                standard: 'Descriptive transcript includes dialogue, speaker tags, and on-screen text',
                plain: 'Transcript includes speech, speaker names, and on-screen text',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l3-no-visual-only-gap',
              prompt: {
                standard: 'Human review: Confirm no deadline or shelter address appears only in video frames without appearing in the transcript.',
                plain: 'Human check: Confirm every deadline and address from the video is also in the text transcript.',
              },
            },
          ],
          hints: [
            {
              id: 'l3-t-h1',
              text: {
                standard: 'A descriptive transcript weaves spoken dialogue, `[Siren test]` sound cues, and `[On-screen notice: Buses depart 18:30 IST]` together in plain HTML/text.',
                plain: 'Include who spoke, important sounds, and any text shown on screen.',
              },
            },
          ],
          options: [
            {
              id: 'l3-t-descriptive-html',
              label: {
                standard: 'Publish an inline expandable HTML transcript (plus plain-text download) containing speaker labels, sound cues, and all on-screen card text.',
                plain: 'Publish a readable page transcript with speaker names, sound cues, and on-screen text.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l3-terminal',
              skillTags: ['captions'],
              appliedPatch: {
                fixCaptionsAndSpeakers: true,
                fixTranscript: true,
              },
              reasoning: {
                standard:
                  'An HTML descriptive transcript works offline, on 2G connections, and with screen readers or refreshable Braille displays.',
                plain:
                  'A page transcript works on slow internet and with screen readers or Braille devices.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'is-17802-ict', 'gigw-3-guidelines'],
            },
            {
              id: 'l3-t-scanned-pdf',
              label: {
                standard: 'Upload a scanned image PDF of the speaker notes without OCR text.',
                plain: 'Upload a photo PDF of the notes.',
              },
              points: 0,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l3-terminal',
              skillTags: ['captions'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'An image-only scanned PDF is completely unreadable to screen readers and violates RPwD Rule 15 and GIGW 3.0.',
                plain:
                  'A photo PDF cannot be read by screen readers.',
              },
              evidenceSourceIds: ['rpwd-rules-2017-rule-15', 'gigw-3-guidelines'],
            },
          ],
        },
        {
          id: 'l3-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 3 complete: You paired human-reviewed captions and speaker labels with a descriptive HTML transcript capturing silent visual deadlines.',
            plain:
              'Level 3 finished: You fixed video captions, speaker names, and the full text transcript.',
          },
        },
      ],
    },

    // =========================================================================
    // LEVEL 4: PLAIN LANGUAGE & MULTILINGUAL EQUIVALENTS
    // =========================================================================
    {
      id: 'level-4-plain-language-multilingual',
      order: 4,
      skillFocus: ['plain_language', 'multilingual'],
      title: {
        standard: 'Level 4: Plain Language & Multilingual Equivalents',
        plain: 'Level 4: Simple Words & Accurate Translations',
        i18nKey: 'captionQuest.level4Title',
      },
      summary: {
        standard:
          'Repair a synthetic Municipal Concession Notice packed with undefined acronyms ("U.L.B.", "A.R.V."), passive legal jargon, and a Hindi/Tamil/Bengali equivalent that dropped the "optional" and deadline clause.',
        plain:
          'Fix a sample fee-waiver notice full of hard acronyms and translations that left out the deadline and changed "optional" to "must".',
      },
      entryNodeId: 'l4-plain-language',
      nodes: [
        {
          id: 'l4-plain-language',
          prompt: {
            standard:
              'The draft reads: "Pursuant to U.L.B. G.O. No. 412, assessees desiring remission of A.R.V. surcharge shall tender self-attested annexures prior to the penultimate working day." How should you rewrite this for citizens while keeping official provenance intact?',
            plain:
              'The draft says: "Pursuant to U.L.B. G.O. No. 412, assessees desiring remission of A.R.V. surcharge shall tender..." How do you make it plain and clear?',
          },
          noticeArtifact: {
            noticeId: 'SYN-NOTICE-TAX-04',
            title: {
              standard: 'Senior & Disability Property Tax Concession Notice (Synthetic)',
              plain: 'Property Tax Discount Notice for Seniors & Persons with Disabilities (Sample)',
            },
            jurisdiction: 'Sample Municipal Finance Department (Synthetic)',
            effectiveDate: '2026-12-15',
            blocks: [
              {
                id: 'blk-l4-h1',
                role: 'heading',
                level: 1,
                isSemanticHeading: true,
                text: 'Property Tax Discount Notice (Synthetic Practice)',
                orderIndex: 1,
              },
              {
                id: 'blk-l4-body',
                role: 'paragraph',
                hasUndefinedAcronyms: true,
                plainLanguageApplied: false,
                text: 'Pursuant to U.L.B. G.O. No. 412, assessees desiring remission of A.R.V. surcharge shall tender self-attested annexures prior to the penultimate working day.',
                orderIndex: 2,
              },
            ],
            multilingualEquivalents: {
              en: 'Submit your optional discount request online or at the ward counter by 30 Dec 2026. No Aadhaar or bank password is required for this practice example.',
              hi: 'छूट आवेदन अनिवार्य रूप से जमा करें। (तिथि गायब / गलत अनुवाद: "वैकल्पिक" को "अनिवार्य" लिखा गया)',
              bn: 'ছাড়ের আবেদন জমা দিন। (শেষ তারিখ ৩০ ডিসেম্বর ২০২৬ অনুপস্থিত)',
              ta: 'வரிச் சலுகை விண்ணப்பம் சமர்ப்பிக்கவும். (கடைசி தேதி மற்றும் விருப்பத் தேர்வு விடுபட்டுள்ளது)',
            },
            multilingualParityVerified: false,
          },
          automatedRules: [
            {
              id: 'rule-jargon',
              type: 'plain_language_jargon',
              standardRef: 'WCAG 2.2 SC 3.1.4 (Abbreviations) / GIGW 3.0 §5.1',
              label: {
                standard: 'Undefined acronyms (ULB, GO, ARV) expanded on first use & active voice used',
                plain: 'Short forms are explained and sentences use simple everyday words',
              },
            },
            {
              id: 'rule-multilingual',
              type: 'multilingual_parity',
              standardRef: 'GIGW 3.0 §5.3 / WCAG 2.2 SC 3.1.2',
              label: {
                standard: 'All supported language blocks preserve deadlines, fees, and optionality',
                plain: 'Translations in Hindi, Bengali, and Tamil keep the same deadline and rules',
              },
            },
            {
              id: 'rule-provenance',
              type: 'provenance_metadata',
              standardRef: 'Civic Help Setu Provenance Policy',
              label: {
                standard: 'Jurisdiction, effective date, and source link attached to notice metadata',
                plain: 'Office name, start date, and source link are shown clearly',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l4-no-meaning-drift',
              prompt: {
                standard: 'Human review: Confirm simplifying the language did NOT erase the exact Government Order citation or effective date.',
                plain: 'Human check: Confirm simple wording still keeps the exact order number and date.',
              },
            },
          ],
          hints: [
            {
              id: 'l4-h1',
              text: {
                standard: 'Plain language keeps legal precision (exact date, exact order number) while replacing "tender annexures prior to the penultimate working day" with "apply by 30 Dec 2026".',
                plain: 'Use simple words like "apply by 30 Dec 2026", while still keeping the exact order number.',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-plain-plus-ref',
              label: {
                standard: 'Rewrite in active plain language expanding acronyms ("Urban Local Body Government Order 412; Annual Rental Value") with an exact deadline (30 Dec 2026) and a source citation box.',
                plain: 'Use simple active words, spell out short forms, state 30 Dec 2026, and keep the order reference box.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l4-multilingual-parity',
              skillTags: ['plain_language'],
              appliedPatch: {
                fixPlainLanguage: true,
              },
              reasoning: {
                standard:
                  'Active voice, expanded abbreviations (WCAG 3.1.4), and a separate provenance citation box give citizens immediate clarity without sacrificing legal traceability.',
                plain:
                  'Simple words plus expanded short forms help everyone understand, while the reference box preserves the exact rule.',
              },
              evidenceSourceIds: ['wcag-2-2-aa', 'gigw-3-guidelines', 'rpwd-rules-2017-rule-15'],
            },
            {
              id: 'l4-opt-drop-date',
              label: {
                standard: 'Shorten it to "Eligible owners can get a property tax discount—check with your ward office" and remove the order number and deadline.',
                plain: 'Make it very short by removing the order number and deadline.',
              },
              points: 5,
              outcomeKind: 'needs_human_review',
              nextNodeId: 'l4-multilingual-parity',
              skillTags: ['plain_language'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Deleting the effective date, deadline, and order number makes the notice shorter but leaves citizens unable to verify eligibility or cite the rule at a counter.',
                plain:
                  'Removing the date and order number makes the notice too vague to use.',
              },
              evidenceSourceIds: ['gigw-3-guidelines'],
            },
          ],
        },
        {
          id: 'l4-multilingual-parity',
          prompt: {
            standard:
              'Automated check shows non-empty Hindi, Bengali, and Tamil text blocks—so a naive script reports "All languages present". Human review spots that the Hindi text wrote "अनिवार्य" ("mandatory") instead of "वैकल्पिक" ("optional") and all three translations dropped the `30 Dec 2026` deadline! What should happen before release?',
            plain:
              'The automatic check says Hindi, Bengali, and Tamil text exists, so it looks green. But human review finds the Hindi text says "mandatory" instead of "optional", and all three miss `30 Dec 2026`. What should you do?',
          },
          automatedRules: [
            {
              id: 'rule-multilingual-2',
              type: 'multilingual_parity',
              standardRef: 'GIGW 3.0 §5.3 / WCAG 2.2 SC 3.1.2',
              label: {
                standard: 'Multilingual equivalents verified for deadline, fee, and optionality parity',
                plain: 'Hindi, Bengali, and Tamil versions match the exact deadline and rules',
              },
            },
          ],
          humanReviewChecks: [
            {
              id: 'hr-l4-translation-parity',
              prompt: {
                standard: 'Human review: Bilingual reviewer verified that English, Hindi, Bengali, and Tamil versions all state "optional", "30 Dec 2026", and "no Aadhaar/bank password required".',
                plain: 'Human check: A fluent reviewer checked that all languages state the same deadline and "optional" rule.',
              },
            },
          ],
          hints: [
            {
              id: 'l4-m-h1',
              text: {
                standard: 'Automated presence checks only test string length—they cannot catch a reversed legal meaning like "optional" → "mandatory". Human bilingual review is essential.',
                plain: 'Automatic checks only see that words exist; a human must verify that the meaning is identical.',
              },
            },
          ],
          options: [
            {
              id: 'l4-m-fix-parity',
              label: {
                standard: 'Correct the Hindi, Bengali, and Tamil equivalents so every version accurately includes "optional", the `30 Dec 2026` deadline, and `lang` attributes—or mark untranslated sections honestly until reviewed.',
                plain: 'Fix the Hindi, Bengali, and Tamil text to match the exact deadline and "optional" rule, and mark review status clearly.',
              },
              points: 25,
              outcomeKind: 'best_practice',
              nextNodeId: 'l4-terminal',
              skillTags: ['multilingual'],
              appliedPatch: {
                fixMultilingualParity: true,
              },
              reasoning: {
                standard:
                  'Fixing semantic parity across languages and tagging language changes (`lang="hi"`, `lang="bn"`, `lang="ta"`) prevents citizens from missing deadlines or believing an optional concession is compulsory.',
                plain:
                  'Matching the exact meaning across all languages ensures nobody misses a deadline or gets misled.',
              },
              evidenceSourceIds: ['gigw-3-guidelines', 'wcag-2-2-aa', 'rpwd-rules-2017-rule-15'],
            },
            {
              id: 'l4-m-ship-anyway',
              label: {
                standard: 'Publish immediately since the automated check confirmed non-empty strings in all four languages.',
                plain: 'Publish now because the automatic check showed all four languages are filled in.',
              },
              points: 0,
              outcomeKind: 'barrier_remains',
              nextNodeId: 'l4-terminal',
              skillTags: ['multilingual'],
              appliedPatch: {},
              reasoning: {
                standard:
                  'Blindly trusting automated string-presence checks ships dangerous translation errors ("mandatory" instead of "optional") and missing deadlines to non-English readers.',
                plain:
                  'Automatic checks cannot see wrong translations, so publishing without review misleads readers.',
              },
              evidenceSourceIds: ['gigw-3-guidelines', 'unverified-community-checklist'],
            },
          ],
        },
        {
          id: 'l4-terminal',
          isTerminal: true,
          summary: {
            standard:
              'Level 4 complete: You paired plain-language rewrites with human bilingual verification to catch translation drift that automated checks missed.',
            plain:
              'Level 4 finished: You used simple words and checked translations for exact meaning.',
          },
        },
      ],
    },
  ],
};
