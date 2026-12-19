/**
 * Synthetic Kiosk Scenario 2: District Hospital OPD Registration & Fee Kiosk
 * Strictly fictional resident, kiosk ID, and sample screen elements.
 */
export const hospitalOpdKioskScenario = {
  id: 'kiosk-hospital-opd',
  slug: 'hospital-opd-kiosk',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  available: true,
  difficulty: 'Intermediate',
  estimatedMinutes: 7,
  title: 'District Hospital OPD Registration Kiosk',
  plainTitle: 'Hospital Check-In Machine Test',
  subtitle:
    'Audit a fictional hospital check-in kiosk where low-contrast alerts, medical acronyms, keyboard focus traps, and over-collection of sensitive fields block patients.',
  plainSubtitle:
    'Spot medical jargon, hard-to-see alerts, keyboard traps, and unnecessary personal questions on a practice hospital machine.',
  residentProfile: {
    name: 'Rameshwar Prasad (Fictional Patient)',
    context: '52-year-old visitor using a tactile keypad because of low vision and hand tremors.',
    plainContext: 'Visitor with low vision using the physical keypad buttons instead of the touchscreen.',
    assistiveNeeds: ['Keyboard/tactile keypad focus visibility', 'Plain department names', 'Color + text error messages'],
  },
  kioskMeta: {
    kioskId: 'SYNTH-KIOSK-OPD-07',
    locationLabel: 'Simulated District General Hospital Lobby (Fictional)',
    taskGoal: 'Book a synthetic general medicine check-in slip without unnecessary personal data entry.',
  },
  provenance: {
    jurisdiction: 'India — Public Health Facility Accessibility & Digital Kiosk Reference (Synthetic)',
    sourceVersion: 'RPwD Act 2016 Accessibility Standards / WCAG 2.2 AA',
    effectiveDate: '2024-01-15',
    lastVerified: '2026-11-02',
    verificationStatus: 'verified',
    citations: [
      {
        id: 'cit-wcag-focus',
        title: 'WCAG 2.2 SC 2.1.2 (No Keyboard Trap) & SC 2.4.7 (Focus Visible)',
        sourceVersion: 'W3C WCAG 2.2',
        effectiveDate: '2023-10-05',
        lastVerified: '2026-11-02',
        verificationStatus: 'verified',
        url: 'https://www.w3.org/TR/WCAG22/#no-keyboard-trap',
        summary: 'Tactile keypad and keyboard users must be able to move focus into and out of every kiosk widget with a visible focus ring.',
      },
      {
        id: 'cit-wcag-color',
        title: 'WCAG 2.2 SC 1.4.1 (Use of Color) & SC 1.4.3 (Contrast Minimum)',
        sourceVersion: 'W3C WCAG 2.2',
        effectiveDate: '2023-10-05',
        lastVerified: '2026-11-02',
        verificationStatus: 'verified',
        url: 'https://www.w3.org/TR/WCAG22/#use-of-color',
        summary: 'Errors and status states cannot rely solely on red/green tinting and must meet at least 4.5:1 text contrast.',
      },
      {
        id: 'cit-dpdp-health',
        title: 'DPDP Act 2023 — Necessary Purpose Limitation at Public Terminals',
        sourceVersion: 'DPDP Act 2023 §6',
        effectiveDate: '2023-08-11',
        lastVerified: '2026-11-02',
        verificationStatus: 'verified',
        url: 'https://www.meity.gov.in/',
        summary: 'A lobby queue kiosk should not ask for unrelated financial or full identity credentials just to issue a department token.',
      },
    ],
  },
  baselineMetrics: {
    tapTargetPx: 30,
    contrastRatio: 2.4,
    readingGradeLevel: 13,
    exposedPersonalFields: 3,
    estimatedCompletionPct: 38,
  },
  stages: [
    {
      id: 'inspect',
      title: 'Stage 1: Inspect the Hospital OPD Screen',
      plainTitle: 'Step 1: Spot Problems on the Hospital Screen',
      instruction:
        'Review each simulated hospital kiosk control and classify the usability or privacy barrier.',
      plainInstruction:
        'Click each part of the hospital screen and choose what problem it causes.',
      hints: [
        'Check whether medical department codes like "Otorhinolaryngology / ENT-OPD-B2" are understandable to first-time visitors.',
        'Watch for a control that traps keypad navigation or an error message shown only as a faint red border.',
      ],
      elements: [
        {
          id: 'el-medical-jargon',
          label: 'Select Dept: Otorhinolaryngology / Nephrology / Gastro-IPD',
          plainLabel: 'Department list using technical names like "Otorhinolaryngology"',
          simulatedType: 'select',
          previewSnippet: 'Dept: Otorhinolaryngology · Nephrology · Gastro-IPD',
          expectedCategory: 'language_barrier',
          severity: 'high',
          explanation:
            'Most patients search by symptoms or simple terms like "Ear, Nose & Throat (ENT)" or "Kidney Clinic", especially in local languages. Technical Latin/Greek terms create an immediate language barrier.',
          plainExplanation:
            'Patients know "Ear, Nose & Throat", not "Otorhinolaryngology". Use everyday words plus local language.',
          citationId: 'cit-wcag-color',
          afterFixPreview: 'Ear, Nose & Throat (ENT) · General Medicine · Eye Clinic',
        },
        {
          id: 'el-focus-trap',
          label: 'Custom Slot Calendar Widget (Keypad Focus Trapped Inside Date Grid)',
          plainLabel: 'Date picker box where keypad Tab gets stuck',
          simulatedType: 'trap_widget',
          previewSnippet: 'Slot Date Grid [Tab trapped — cannot reach Confirm]',
          expectedCategory: 'inaccessible_control',
          severity: 'critical',
          explanation:
            'Users relying on the kiosk tactile keypad or switch device get stuck inside the calendar grid and cannot reach the "Print Token" button, violating WCAG 2.1.2.',
          plainExplanation:
            'Keypad users get trapped inside the calendar and can never move down to the Next button.',
          citationId: 'cit-wcag-focus',
          afterFixPreview: 'Simple Slot Picker: Today / Tomorrow (Full Keypad Navigation)',
        },
        {
          id: 'el-faint-error',
          label: 'Faint Grey/Pink Border Error ("Invalid Entry" 2.4:1 contrast, no fix hint)',
          plainLabel: 'Low-contrast error message "Invalid Entry" with no instruction',
          simulatedType: 'error_banner',
          previewSnippet: 'Invalid Entry (pale pink text)',
          expectedCategory: 'confusing_label',
          severity: 'high',
          explanation:
            'A vague "Invalid Entry" message in low-contrast pink fails WCAG 1.4.3 and leaves visitors unsure what went wrong or how to correct it.',
          plainExplanation:
            '"Invalid Entry" is hard to read and does not say what to fix.',
          citationId: 'cit-wcag-color',
          afterFixPreview: 'Please select a clinic department above before printing your slip.',
        },
        {
          id: 'el-overcollection',
          label: 'Mandatory "Full Identity Number, Income Bracket & Bank Reference" Step',
          plainLabel: 'Screen asking for full ID, income, and bank details for a free check-in slip',
          simulatedType: 'privacy_prompt',
          previewSnippet: 'Required: Full ID Ref + Income + Bank Ref (Simulated Warning)',
          expectedCategory: 'privacy_risk',
          severity: 'critical',
          explanation:
            'Issuing a synthetic OPD queue slip does not require bank details or sensitive identity numbers at an open lobby kiosk. Over-collection creates privacy and scam exposure.',
          plainExplanation:
            'You do not need bank details or private ID numbers just to get a clinic queue number.',
          citationId: 'cit-dpdp-health',
          afterFixPreview: 'Optional: Synthetic Visit Reference Only (No Bank or ID Docs Needed)',
        },
        {
          id: 'el-wheelchair-height',
          label: 'Bottom-Docked Accessibility & High-Contrast Mode Toggle (Reachable Zone)',
          plainLabel: 'Easy-to-reach High Contrast & Audio button at bottom of screen',
          simulatedType: 'compliant_button',
          previewSnippet: 'High Contrast · Large Text · Audio Assist',
          expectedCategory: 'compliant',
          severity: 'none',
          explanation:
            'Placing high-contrast and audio controls in the lower reach zone ensures seated and wheelchair users can activate accommodations immediately.',
          plainExplanation:
            'Putting contrast and audio buttons near the bottom helps wheelchair users reach them easily.',
          citationId: 'cit-wcag-focus',
          afterFixPreview: 'High Contrast · Large Text · Audio Assist',
        },
      ],
    },
    {
      id: 'branch',
      title: 'Stage 2: Branching Patient Navigation Decision',
      plainTitle: 'Step 2: Help Rameshwar Finish Check-In',
      instruction:
        'Rameshwar uses the kiosk tactile keypad and reaches the clinic list, but the calendar traps focus and the screen asks for unnecessary personal documents. Pick the redesign path.',
      plainInstruction:
        'Rameshwar is stuck on the keypad and sees a request for extra ID details. What should the kiosk do?',
      hints: [
        'Eliminate the keyboard trap by offering simple "Today / Tomorrow" buttons with visible focus outlines.',
        'Never require bank details or full ID entry for a basic clinic queue slip.',
      ],
      startNodeId: 'node-opd-start',
      nodes: {
        'node-opd-start': {
          id: 'node-opd-start',
          prompt:
            'Rameshwar presses the Next key on the tactile keypad, but focus stays stuck inside the 30-day calendar grid. How should the slot selector work?',
          plainPrompt:
            'Rameshwar’s keypad gets stuck in the 30-day calendar. How should picking a visit day work?',
          options: [
            {
              id: 'opt-two-day-buttons',
              label: 'Replace the grid with 2 focusable radio buttons ("Today OPD" / "Tomorrow OPD") with a 3px focus ring.',
              plainLabel: 'Use two big buttons ("Today" / "Tomorrow") that work cleanly with the keypad.',
              quality: 'optimal',
              points: 20,
              nextNodeId: 'node-opd-privacy',
              feedback:
                'Smart simplification! Over 90% of walk-in OPD visitors need Today or Tomorrow, and two clean radio buttons eliminate the keyboard trap.',
              citationId: 'cit-wcag-focus',
            },
            {
              id: 'opt-touch-only',
              label: 'Display "Touch screen directly to pick date" and disable the keypad during calendar step.',
              plainLabel: 'Tell him to touch the screen instead and turn off the keypad.',
              quality: 'harmful',
              points: 0,
              nextNodeId: 'node-opd-locked',
              feedback:
                'Disabling the keypad excludes low-vision and blind visitors who rely on tactile buttons.',
              citationId: 'cit-wcag-focus',
            },
          ],
        },
        'node-opd-privacy': {
          id: 'node-opd-privacy',
          prompt:
            'Next, the legacy form asks for bank reference and full identity numbers before printing an OPD token. What do you change?',
          plainPrompt:
            'The machine asks for bank info and full ID before printing a clinic slip. What should you change?',
          options: [
            {
              id: 'opt-remove-sensitive',
              label: 'Remove bank & full ID prompts; issue a synthetic queue token (OPD-SYN-19) and let registration desk verify concessions privately.',
              plainLabel: 'Remove the bank & ID questions and print a simple clinic queue number.',
              quality: 'optimal',
              points: 20,
              nextNodeId: null,
              feedback:
                'Well done! Sensitive eligibility documents belong at a private staffed counter, never on a public lobby screen.',
              citationId: 'cit-dpdp-health',
            },
            {
              id: 'opt-mask-stars',
              label: 'Keep requesting bank reference and full ID on screen, just mask characters with asterisks.',
              plainLabel: 'Still ask for bank info and ID, just hide the letters with stars.',
              quality: 'suboptimal',
              points: 6,
              nextNodeId: null,
              feedback:
                'Masking reduces shoulder-surfing slightly, but collecting unneeded financial data on a public kiosk still violates data minimization.',
              citationId: 'cit-dpdp-health',
            },
          ],
        },
        'node-opd-locked': {
          id: 'node-opd-locked',
          prompt:
            'Rameshwar cannot touch the small calendar cells accurately. How do you get him back on track?',
          plainPrompt:
            'Rameshwar cannot tap the small calendar boxes. How can the kiosk help him?',
          options: [
            {
              id: 'opt-audio-desk-shortcut',
              label: 'Enable tactile key "0" at all times to jump directly to "Today General OPD Token" or summon desk help.',
              plainLabel: 'Let pressing "0" on the keypad jump straight to Today’s slip or call desk help.',
              quality: 'optimal',
              points: 15,
              nextNodeId: null,
              feedback:
                'Reliable tactile shortcuts give keypad users a fast, trap-free escape hatch.',
              citationId: 'cit-wcag-focus',
            },
            {
              id: 'opt-reset-lobby',
              label: 'Tell him to wait in the manual line outside.',
              plainLabel: 'Tell him the kiosk is not for him and send him outside.',
              quality: 'harmful',
              points: 0,
              nextNodeId: null,
              feedback:
                'Sending disabled visitors away due to broken kiosk navigation creates unequal service barriers.',
              citationId: 'cit-wcag-focus',
            },
          ],
        },
      },
    },
    {
      id: 'fix',
      title: 'Stage 3: Propose Measurable Usability Fixes',
      plainTitle: 'Step 3: Pick Measurable Fixes',
      instruction:
        'Apply targeted fixes for the hospital OPD kiosk and verify the measurable improvement in contrast, keypad navigation, reading level, and privacy.',
      plainInstruction:
        'Choose fixes below to improve the hospital kiosk metrics.',
      hints: [
        'Pair symptom-based plain clinic names with WCAG-compliant contrast (>= 4.5:1) and focusable Today/Tomorrow controls.',
      ],
      fixes: [
        {
          id: 'fix-symptom-labels',
          title: 'Use symptom-friendly clinic names ("Ear, Nose & Throat") + bilingual audio labels',
          plainTitle: 'Replace medical jargon with everyday clinic names',
          category: 'language_barrier',
          recommended: true,
          metricDeltas: {
            readingGradeDelta: -7,
            completionDelta: 20,
          },
          measurableOutcome: 'Reading grade improves from 13 to 6; clinic mis-selection drops significantly.',
          explanation:
            'Patients locate the right OPD desk without needing a medical dictionary.',
          citationId: 'cit-wcag-color',
        },
        {
          id: 'fix-keypad-contrast',
          title: 'Replace calendar trap with Today/Tomorrow keypad controls & 6.8:1 error alerts',
          plainTitle: 'Fix keypad trap and make error alerts high-contrast with clear steps',
          category: 'inaccessible_control',
          recommended: true,
          metricDeltas: {
            tapTargetDelta: 18,
            contrastDelta: 4.4,
            completionDelta: 22,
          },
          measurableOutcome: 'Target size rises from 30px to 48px; alert contrast improves from 2.4:1 to 6.8:1.',
          explanation:
            'Visible focus rings and descriptive error text ensure both keypad and touch users complete check-in.',
          citationId: 'cit-wcag-focus',
        },
        {
          id: 'fix-drop-bank-id',
          title: 'Remove unneeded bank reference & full ID fields from lobby kiosk flow',
          plainTitle: 'Stop asking for bank info and full IDs on the public screen',
          category: 'privacy_risk',
          recommended: true,
          metricDeltas: {
            exposedFieldsDelta: -2,
            completionDelta: 14,
          },
          measurableOutcome: 'Sensitive lobby inputs drop from 3 fields to 1 optional synthetic token reference.',
          explanation:
            'Concession verification happens privately at the staffed desk instead of in front of a waiting crowd.',
          citationId: 'cit-dpdp-health',
        },
        {
          id: 'fix-decoy-tooltip',
          title: 'Keep medical jargon and add a tiny hover tooltip explaining Latin terms',
          plainTitle: 'Keep technical medical terms and add a tiny hover note (Not recommended)',
          category: 'confusing_label',
          recommended: false,
          metricDeltas: {
            completionDelta: -8,
          },
          measurableOutcome: 'Hover tooltips do not work on touch kiosks or screen readers.',
          explanation:
            'Public touchscreens have no mouse hover state; plain labels must be visible directly on buttons.',
          citationId: 'cit-wcag-color',
        },
      ],
    },
  ],
};
