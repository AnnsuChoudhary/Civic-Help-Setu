/**
 * Synthetic Kiosk Scenario 1: Municipal Fair-Price Ration Token Kiosk
 * Strictly fictional resident, kiosk ID, and sample screen elements.
 */
export const rationTokenKioskScenario = {
  id: 'kiosk-ration-token',
  slug: 'ration-token-kiosk',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  available: true,
  difficulty: 'Foundational',
  estimatedMinutes: 6,
  title: 'Fair-Price Ration Token Kiosk',
  plainTitle: 'Food Ration Slip Machine Test',
  subtitle:
    'Help fictional resident Asha Devi collect a monthly grain token without hitting confusing terms, tiny buttons, or screen-privacy leaks.',
  plainSubtitle:
    'Find confusing words, hard-to-tap buttons, language gaps, and screen privacy leaks on a practice ration slip machine.',
  residentProfile: {
    name: 'Asha Devi (Fictional Resident)',
    context: '64-year-old daily-wage worker using a public ward kiosk with glare on the screen and a queue waiting behind her.',
    plainContext: 'Older shopper at a busy public screen with sunlight glare and people standing close behind.',
    assistiveNeeds: ['Large touch targets', 'Simple Hindi/local language labels', 'Screen privacy for household details'],
  },
  kioskMeta: {
    kioskId: 'SYNTH-KIOSK-WARD14-01',
    locationLabel: 'Simulated Ward 14 Citizen Center (Fictional)',
    taskGoal: 'Print a synthetic ration collection token for a scheduled slot.',
  },
  provenance: {
    jurisdiction: 'India — Municipal Public Distribution Counter Standards (Synthetic Practice)',
    sourceVersion: 'GIGW 3.0 & WCAG 2.2 AA (Practice Reference)',
    effectiveDate: '2024-04-01',
    lastVerified: '2026-10-15',
    verificationStatus: 'verified',
    citations: [
      {
        id: 'cit-gigw-plain',
        title: 'Guidelines for Indian Government Websites (GIGW 3.0) — Plain Language & Bilingual Labels',
        sourceVersion: 'GIGW 3.0 §4.2',
        effectiveDate: '2023-06-01',
        lastVerified: '2026-10-15',
        verificationStatus: 'verified',
        url: 'https://guidelines.india.gov.in/',
        summary: 'Public digital interfaces should avoid unexplained departmental acronyms and provide regional language switching.',
      },
      {
        id: 'cit-wcag-target',
        title: 'WCAG 2.2 Success Criterion 2.5.8 — Target Size (Minimum) & 2.5.5 Enhanced',
        sourceVersion: 'W3C WCAG 2.2',
        effectiveDate: '2023-10-05',
        lastVerified: '2026-10-15',
        verificationStatus: 'verified',
        url: 'https://www.w3.org/TR/WCAG22/#target-size-minimum',
        summary: 'Interactive kiosk controls should provide at least 24x24 CSS px minimum and 44x44 px recommended touch targets for older adults and motor impairments.',
      },
      {
        id: 'cit-dpdp-min',
        title: 'Digital Personal Data Protection Act, 2023 — Data Minimization & Display Safeguards',
        sourceVersion: 'DPDP Act 2023 §4–§6',
        effectiveDate: '2023-08-11',
        lastVerified: '2026-10-15',
        verificationStatus: 'verified',
        url: 'https://www.meity.gov.in/',
        summary: 'Public terminals must display only the minimum masked token data needed and clear screens automatically between users.',
      },
      {
        id: 'cit-ward-notice',
        title: 'Draft Ward 14 Kiosk Queue Display Circular (Unverified Practice Note)',
        sourceVersion: 'Ward Draft 0.4',
        effectiveDate: '2026-01-10',
        lastVerified: '2026-02-01',
        verificationStatus: 'unverified',
        url: 'https://guidelines.india.gov.in/',
        summary: 'Local draft guidance on kiosk audio announcements; not yet confirmed by state food department.',
      },
    ],
  },
  baselineMetrics: {
    tapTargetPx: 22,
    contrastRatio: 2.9,
    readingGradeLevel: 12,
    exposedPersonalFields: 4,
    estimatedCompletionPct: 42,
  },
  stages: [
    {
      id: 'inspect',
      title: 'Stage 1: Inspect the Fictional Kiosk Screen',
      plainTitle: 'Step 1: Spot Problems on the Screen',
      instruction:
        'Select each highlighted control on the simulated ration kiosk below and classify whether it has a confusing label, inaccessible control, language barrier, privacy risk, or follows good practice.',
      plainInstruction:
        'Click each part of the practice kiosk screen and pick what kind of problem it has.',
      hints: [
        'Look closely at the abbreviations in the header buttons and the small size of the confirm button.',
        'Check what happens when a queue stands behind Asha: does the screen show unmasked household members or a full synthetic address?',
        'Notice whether the language switcher uses readable native script or opaque ISO codes.',
      ],
      elements: [
        {
          id: 'el-jargon-cta',
          label: 'NFSA-RC Entitlement Reconciliation & Biometric Fallback Trigger',
          plainLabel: 'Confusing button: "NFSA-RC Entitlement Reconciliation..."',
          simulatedType: 'button',
          previewSnippet: 'NFSA-RC Entitlement Reconciliation & Biometric Fallback Trigger',
          expectedCategory: 'confusing_label',
          severity: 'high',
          explanation:
            'Residents looking for a simple monthly grain slip cannot tell what "NFSA-RC Entitlement Reconciliation" means. Plain-language task labels like "Get Monthly Ration Slip" reduce abandonment.',
          plainExplanation:
            'This button uses office jargon. "Get Monthly Ration Slip" is much clearer for residents.',
          citationId: 'cit-gigw-plain',
          afterFixPreview: 'Get Monthly Ration Slip (Print Token)',
        },
        {
          id: 'el-lang-dropdown',
          label: 'Lang: EN-IN / HI-DEV (ISO-639)',
          plainLabel: 'Language selector showing "EN-IN / HI-DEV (ISO-639)"',
          simulatedType: 'select',
          previewSnippet: 'Lang: EN-IN / HI-DEV (ISO-639)',
          expectedCategory: 'language_barrier',
          severity: 'high',
          explanation:
            'Language options written in English technical codes ("HI-DEV ISO-639") block non-English readers from even finding their language. Options must appear in their own script (e.g., हिन्दी, தமிழ், বাংলা) with a voice icon.',
          plainExplanation:
            'People who do not read English cannot recognize "HI-DEV". Language buttons should show the language name in its own script.',
          citationId: 'cit-gigw-plain',
          afterFixPreview: 'भाषा चुनें: हिन्दी / English / தமிழ்',
        },
        {
          id: 'el-tiny-confirm',
          label: 'Confirm Slot (22px x 22px icon button)',
          plainLabel: 'Tiny "Confirm Slot" button (22px wide)',
          simulatedType: 'small_button',
          previewSnippet: 'OK (22px)',
          expectedCategory: 'inaccessible_control',
          severity: 'high',
          explanation:
            'A 22x22 px tap target fails WCAG 2.2 minimum target spacing/size and causes repeated mis-taps on resistive or smudged public touchscreens, especially for older adults.',
          plainExplanation:
            'The button is too small to tap reliably. Public kiosks need large buttons (at least 44px tall) with clear text.',
          citationId: 'cit-wcag-target',
          afterFixPreview: 'Confirm Ration Slot (48px Large Button)',
        },
        {
          id: 'el-privacy-summary',
          label: 'Public Screen Card: Full Household Roster, Synthetic Address & Mobile Displayed',
          plainLabel: 'Screen banner showing full household list & address to the queue',
          simulatedType: 'banner',
          previewSnippet: 'Member: Asha Devi | Household: 5 Members | Ward 14 Lane 3 (Full View)',
          expectedCategory: 'privacy_risk',
          severity: 'critical',
          explanation:
            'Displaying full household names, addresses, and contact details on a chest-high public kiosk exposes residents to shoulder-surfing. Show only a masked synthetic token code (e.g., TKN-***41) and auto-clear after 20 seconds.',
          plainExplanation:
            'People waiting in line can read private family details on the big screen. Show only a short masked slip number.',
          citationId: 'cit-dpdp-min',
          afterFixPreview: 'Slip Ready: Token #TKN-***41 (Details Masked · Auto-clears in 20s)',
        },
        {
          id: 'el-help-bell',
          label: 'Audio Read-Aloud & Staff Desk Call Button (48px, Clear Icon + Text)',
          plainLabel: 'Large "Read Screen Aloud / Call Helper" button',
          simulatedType: 'compliant_button',
          previewSnippet: 'Read Aloud & Ask Counter Helper',
          expectedCategory: 'compliant',
          severity: 'none',
          explanation:
            'This control uses clear wording, a generous 48px touch target, high contrast, and offers both audio read-aloud and human assistance without forcing digital-only completion.',
          plainExplanation:
            'This button works well: it is big, easy to understand, and lets residents ask for audio or human help.',
          citationId: 'cit-wcag-target',
          afterFixPreview: 'Read Aloud & Ask Counter Helper',
        },
      ],
    },
    {
      id: 'branch',
      title: 'Stage 2: Branching Resident Task Decision',
      plainTitle: 'Step 2: Help Asha Handle a Blocked Step',
      instruction:
        'Asha taps her synthetic token lookup, but a glare-heavy popup asks for a 45-second confirmation while people behind her wait. Choose what the kiosk workflow should do next.',
      plainInstruction:
        'Asha gets stuck on a sudden popup while people wait behind her. Pick what the kiosk should do.',
      hints: [
        'Avoid paths that force silent timeouts or require personal phone OTPs at a shared kiosk.',
        'Consider whether a resident without a smartphone needs a paper token or counter-desk fallback.',
      ],
      startNodeId: 'node-popup',
      nodes: {
        'node-popup': {
          id: 'node-popup',
          prompt:
            'The kiosk displays a low-contrast yellow popup: "Session expiring in 15s. Enter mobile OTP or restart." Asha does not have her phone with her. Which flow do you test?',
          plainPrompt:
            'The screen warns it will close in 15 seconds unless Asha enters a phone OTP, and she left her phone at home. What should the kiosk allow?',
          options: [
            {
              id: 'opt-extend-and-paper',
              label: 'Pause timeout with one large "Need More Time" button and offer a masked Counter Slip fallback.',
              plainLabel: 'Give more time and print a Counter Slip so she can finish at the desk.',
              quality: 'optimal',
              points: 20,
              nextNodeId: 'node-verify-privacy',
              feedback:
                'Great choice. Pausing timeouts protects older residents and offering a counter-desk fallback prevents exclusion when someone has no phone.',
              citationId: 'cit-wcag-target',
            },
            {
              id: 'opt-force-otp',
              label: 'Require SMS OTP before showing any token, and reset the screen to home after 15 seconds.',
              plainLabel: 'Demand a phone OTP and erase the screen after 15 seconds.',
              quality: 'harmful',
              points: 0,
              nextNodeId: 'node-recovery-blocked',
              feedback:
                'Demanding a personal phone OTP excludes residents without phones and the 15-second silent wipe forces Asha back to the end of the queue.',
              citationId: 'cit-dpdp-min',
            },
            {
              id: 'opt-keep-unlocked',
              label: 'Disable timeouts completely so Asha is never rushed, leaving her household screen open indefinitely.',
              plainLabel: 'Never clear the screen even after she walks away.',
              quality: 'suboptimal',
              points: 8,
              nextNodeId: 'node-recovery-privacy',
              feedback:
                'Removing the rush helps usability, but leaving a session open indefinitely creates a privacy leak for the next person in line.',
              citationId: 'cit-dpdp-min',
            },
          ],
        },
        'node-verify-privacy': {
          id: 'node-verify-privacy',
          prompt:
            'Asha chooses "Print Masked Counter Slip". What should appear on the printed slip and on the screen as she steps away?',
          plainPrompt:
            'Asha picks "Print Masked Counter Slip". What should show on the screen and paper slip?',
          options: [
            {
              id: 'opt-masked-autoclear',
              label: 'Print only Token #TKN-***41 and counter window number; auto-clear screen once printed.',
              plainLabel: 'Print only the short token number and window, then clear the screen.',
              quality: 'optimal',
              points: 20,
              nextNodeId: null,
              feedback:
                'Excellent! Data minimization on both screen and paper prevents bystander snooping while giving Asha a clear next step.',
              citationId: 'cit-dpdp-min',
            },
            {
              id: 'opt-full-receipt',
              label: 'Print full household roster and leave a "Welcome Asha Devi" banner visible for 5 minutes.',
              plainLabel: 'Print all family names on the slip and keep her name on screen for 5 minutes.',
              quality: 'harmful',
              points: 4,
              nextNodeId: null,
              feedback:
                'Printing full household rosters on thermal slips and keeping names on screen risks unnecessary exposure if a slip is dropped.',
              citationId: 'cit-dpdp-min',
            },
          ],
        },
        'node-recovery-blocked': {
          id: 'node-recovery-blocked',
          prompt:
            'Asha is locked out and stressed. To recover the journey without demanding real credentials, what redesign should you trigger?',
          plainPrompt:
            'Asha is stuck because she has no phone OTP. How should the kiosk recover her visit?',
          options: [
            {
              id: 'opt-fallback-desk',
              label: 'Route to a single-tap "Request Counter Assistance Token" that needs zero OTP or personal documents.',
              plainLabel: 'Offer a one-tap "Counter Help Token" without any OTP.',
              quality: 'optimal',
              points: 14,
              nextNodeId: null,
              feedback:
                'Good recovery! A dignified human-desk fallback keeps essential food services accessible to everyone.',
              citationId: 'cit-gigw-plain',
            },
            {
              id: 'opt-ask-neighbor',
              label: 'Prompt Asha to enter a bystander’s mobile number to receive the OTP.',
              plainLabel: 'Ask her to borrow a stranger’s phone number for the OTP.',
              quality: 'harmful',
              points: 0,
              nextNodeId: null,
              feedback:
                'Using a stranger’s phone compromises privacy and links her civic session to someone else’s device.',
              citationId: 'cit-dpdp-min',
            },
          ],
        },
        'node-recovery-privacy': {
          id: 'node-recovery-privacy',
          prompt:
            'Because the screen stays open after Asha leaves, the next resident sees her details. How do you balance unhurried use with privacy?',
          plainPrompt:
            'The next person in line sees Asha’s screen. How can you give enough time AND protect privacy?',
          options: [
            {
              id: 'opt-warn-and-clear',
              label: 'Allow 90 seconds of inactivity, show a clear 20-second "Still here?" prompt, and auto-clear after printing.',
              plainLabel: 'Give 90 seconds, ask "Still here?" with a big button, and clear right after printing.',
              quality: 'optimal',
              points: 16,
              nextNodeId: null,
              feedback:
                'Balanced design! Residents are never rushed mid-task, yet the kiosk never leaves private data behind.',
              citationId: 'cit-dpdp-min',
            },
            {
              id: 'opt-5sec-wipe',
              label: 'Auto-wipe every 5 seconds regardless of activity.',
              plainLabel: 'Clear the screen every 5 seconds no matter what.',
              quality: 'harmful',
              points: 2,
              nextNodeId: null,
              feedback:
                'A 5-second timeout makes the kiosk unusable for anyone reading slowly or using audio assist.',
              citationId: 'cit-wcag-target',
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
        'Select measurable engineering and content fixes for the ration kiosk. Watch how each fix updates touch target size, contrast ratio, reading grade level, privacy exposure, and estimated resident task completion.',
      plainInstruction:
        'Choose fixes below and watch the kiosk test numbers improve.',
      hints: [
        'Aim for touch targets >= 44px, contrast >= 4.5:1, reading level <= Grade 6, and minimal exposed personal fields.',
        'Watch out for a decoy fix that adds a countdown timer or collects extra personal ID numbers!',
      ],
      fixes: [
        {
          id: 'fix-plain-bilingual',
          title: 'Rewrite action labels to Grade 5 plain language & native-script selector',
          plainTitle: 'Use simple words and local script language buttons',
          category: 'confusing_label',
          recommended: true,
          metricDeltas: {
            readingGradeDelta: -7,
            completionDelta: 22,
          },
          measurableOutcome: 'Reading level drops from Grade 12 to Grade 5; language selection errors drop.',
          explanation:
            'Replacing departmental jargon with "Get Monthly Ration Slip" and showing language names in native script eliminates guesswork.',
          citationId: 'cit-gigw-plain',
        },
        {
          id: 'fix-large-targets',
          title: 'Enlarge touch controls to 48x48 px with >= 12 px spacing and high contrast (7.1:1)',
          plainTitle: 'Make buttons big (48px) and high-contrast',
          category: 'inaccessible_control',
          recommended: true,
          metricDeltas: {
            tapTargetDelta: 26,
            contrastDelta: 4.2,
            completionDelta: 18,
          },
          measurableOutcome: 'Touch targets rise from 22px to 48px; contrast rises from 2.9:1 to 7.1:1 (WCAG AAA).',
          explanation:
            'Large buttons and dark-on-light or high-contrast ink remain readable under harsh outdoor or lobby glare.',
          citationId: 'cit-wcag-target',
        },
        {
          id: 'fix-mask-autoclear',
          title: 'Mask household roster to Token #TKN-***41 and auto-clear after slip prints',
          plainTitle: 'Hide private family details and auto-clear after printing',
          category: 'privacy_risk',
          recommended: true,
          metricDeltas: {
            exposedFieldsDelta: -3,
            completionDelta: 12,
          },
          measurableOutcome: 'Exposed personal fields drop from 4 to 1 masked token code.',
          explanation:
            'Queue bystanders can no longer read household names or addresses while waiting behind the terminal.',
          citationId: 'cit-dpdp-min',
        },
        {
          id: 'fix-decoy-strict-timer',
          title: 'Add a 10-second blinking countdown and require full ID re-entry on timeout',
          plainTitle: 'Add a fast 10-second timer (Not recommended)',
          category: 'privacy_risk',
          recommended: false,
          metricDeltas: {
            completionDelta: -14,
          },
          measurableOutcome: 'Increases resident drop-offs by ~14% and creates panic for older or assistive-tech users.',
          explanation:
            'Aggressive timers harm accessibility without improving real security. Gentle inactivity prompts with pause controls work better.',
          citationId: 'cit-wcag-target',
        },
      ],
    },
  ],
};
