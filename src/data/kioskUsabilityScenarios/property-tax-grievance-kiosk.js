/**
 * Synthetic Kiosk Scenario 3: Ward Property Tax & Grievance Slip Kiosk
 * Includes an intentionally stale source verification date (> 180 days) so
 * stale-source warnings and unverified-content flags are clearly demonstrated.
 */
export const propertyTaxGrievanceKioskScenario = {
  id: 'kiosk-property-grievance',
  slug: 'property-tax-grievance-kiosk',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  available: true,
  difficulty: 'Advanced',
  estimatedMinutes: 7,
  title: 'Ward Property Tax & Grievance Slip Kiosk',
  plainTitle: 'Ward Tax & Complaint Machine Test',
  subtitle:
    'Spot a pre-checked extra fee dark pattern, mirrored "Cancel / Confirm" buttons, unverified fee rules, and an out-of-date kiosk circular.',
  plainSubtitle:
    'Catch a tricky pre-checked extra charge, confusing buttons, and old unverified fee rules on a practice ward kiosk.',
  residentProfile: {
    name: 'Meera Nair (Fictional Resident)',
    context: '38-year-old shopkeeper submitting a synthetic ward waterlogging complaint and checking tax slip status.',
    plainContext: 'Shopkeeper filing a practice drain complaint and checking a tax slip on a ward kiosk.',
    assistiveNeeds: ['Clear fee transparency', 'Consistent button placement', 'Accessible receipt confirmation'],
  },
  kioskMeta: {
    kioskId: 'SYNTH-KIOSK-WARD09-03',
    locationLabel: 'Simulated Ward 9 Municipal Zonal Office (Fictional)',
    taskGoal: 'Print a synthetic grievance acknowledgement slip without accidental paid add-ons.',
  },
  provenance: {
    jurisdiction: 'India — Municipal Zonal Grievance & Receipt Kiosk (Synthetic Practice)',
    sourceVersion: 'Municipal Kiosk Circular v1.8 (Contains Stale & Unverified Items)',
    effectiveDate: '2024-07-01',
    lastVerified: '2025-02-10',
    verificationStatus: 'stale',
    citations: [
      {
        id: 'cit-ccpa-dark',
        title: 'Guidelines for Prevention and Regulation of Dark Patterns, 2023 — Basket Sneaking & Confirm Shaming',
        sourceVersion: 'CCPA Dark Patterns Guidelines 2023',
        effectiveDate: '2023-11-30',
        lastVerified: '2026-09-20',
        verificationStatus: 'verified',
        url: 'https://consumeraffairs.nic.in/',
        summary: 'Pre-selecting optional paid add-ons or disguising extra convenience charges violates dark-pattern prohibitions.',
      },
      {
        id: 'cit-municipal-stale',
        title: 'Municipal Zonal Kiosk Fee & Receipt Circular (Stale — Needs Re-Verification)',
        sourceVersion: 'Zonal Circular 2024-B',
        effectiveDate: '2024-07-01',
        lastVerified: '2025-02-10',
        verificationStatus: 'stale',
        url: 'https://guidelines.india.gov.in/',
        summary: 'Sample fee waiver rules from 2024/2025; flagged stale because last verification exceeded 180 days.',
      },
      {
        id: 'cit-unverified-sms',
        title: 'Third-Party SMS Alert Add-on Notice (Unverified)',
        sourceVersion: 'Unverified Draft Note',
        effectiveDate: '2025-01-05',
        lastVerified: '2025-01-05',
        verificationStatus: 'unverified',
        url: 'https://guidelines.india.gov.in/',
        summary: 'Unverified notice claiming SMS grievance tracking requires an add-on fee.',
      },
    ],
  },
  baselineMetrics: {
    tapTargetPx: 26,
    contrastRatio: 3.1,
    readingGradeLevel: 12,
    exposedPersonalFields: 3,
    estimatedCompletionPct: 45,
  },
  stages: [
    {
      id: 'inspect',
      title: 'Stage 1: Inspect the Zonal Grievance Kiosk',
      plainTitle: 'Step 1: Spot Traps & Barriers on the Screen',
      instruction:
        'Identify the dark pattern, confusing action buttons, language/jargon barrier, and privacy risk on this simulated municipal kiosk.',
      plainInstruction:
        'Click each screen part and choose which problem it represents.',
      hints: [
        'Watch for a pre-ticked optional SMS receipt fee hidden in fine print.',
        'Check whether the primary green button actually cancels or submits!',
      ],
      elements: [
        {
          id: 'el-sneaky-fee',
          label: 'Pre-Checked Checkbox: "Add Priority SMS Courier Pack (Unverified Fee)"',
          plainLabel: 'Already-ticked checkbox adding an unverified extra fee',
          simulatedType: 'checkbox',
          previewSnippet: '[x] Include Priority SMS Pack (unverified add-on)',
          expectedCategory: 'confusing_label',
          severity: 'critical',
          explanation:
            'Pre-checking optional paid add-ons ("basket sneaking") tricks residents into paying unnecessary fees for a free grievance slip. Optional extras must default to unchecked with plain disclosure.',
          plainExplanation:
            'A pre-ticked extra fee tricks people into paying when grievance slips are supposed to be clear and optional.',
          citationId: 'cit-ccpa-dark',
          afterFixPreview: '[ ] Free Acknowledgement Slip (No paid add-ons selected)',
        },
        {
          id: 'el-swapped-buttons',
          label: 'Green Highlighted "Reset All" Next to Tiny Grey "Submit Slip" (26px)',
          plainLabel: 'Bright green "Reset All" button next to a tiny grey "Submit" button',
          simulatedType: 'small_button',
          previewSnippet: '[Green: Reset All]   [Tiny Grey: Submit]',
          expectedCategory: 'inaccessible_control',
          severity: 'high',
          explanation:
            'Using bright green for a destructive "Reset All" action while making "Submit" small and low-contrast causes residents to lose their typed complaint repeatedly.',
          plainExplanation:
            'Making "Reset" bright green and "Submit" tiny grey causes people to erase their own work by mistake.',
          citationId: 'cit-ccpa-dark',
          afterFixPreview: '[48px Primary: Print Slip]   [Secondary: Start Over (Ask Confirmation)]',
        },
        {
          id: 'el-legalese-receipt',
          label: 'Notice: "Pursuant to Sub-Clause IV, Redressal Cognizance is Non-Justiciable Hereon"',
          plainLabel: 'Receipt warning written in heavy legal English',
          simulatedType: 'banner',
          previewSnippet: 'Pursuant to Sub-Clause IV, Redressal Cognizance is Non-Justiciable...',
          expectedCategory: 'language_barrier',
          severity: 'high',
          explanation:
            'Dense legal phrasing leaves citizens unsure whether their complaint was actually logged or when they can expect a response. Use plain local-language SLA timelines.',
          plainExplanation:
            'Heavy legal words confuse residents. Say clearly: "Your slip is logged. Check status at Counter 2."',
          citationId: 'cit-municipal-stale',
          afterFixPreview: 'Slip Logged (Synthetic Demo): Keep this reference number to check status.',
        },
        {
          id: 'el-unmasked-grievance-log',
          label: 'Public "Recent Ward Complaints" Ticker Showing Full Names & House Numbers',
          plainLabel: 'Scrolling list showing neighbours’ full names and house numbers',
          simulatedType: 'privacy_prompt',
          previewSnippet: 'Recent: Sunita S., House 44B — Unresolved Tax Arrears (Synthetic)',
          expectedCategory: 'privacy_risk',
          severity: 'critical',
          explanation:
            'Broadcasting residents’ names, house numbers, and arrears on an unattended kiosk ticker violates privacy and invites harassment.',
          plainExplanation:
            'Showing full names and house numbers on a public screen leaks neighbours’ private details.',
          citationId: 'cit-ccpa-dark',
          afterFixPreview: 'Ward Summary: 14 Open Drain Reports This Week (All Names Masked)',
        },
        {
          id: 'el-qr-tracking',
          label: 'Printed Slip Reference ID With Plain Next-Step Instructions',
          plainLabel: 'Clear printed slip reference number with counter instructions',
          simulatedType: 'compliant_button',
          previewSnippet: 'Synthetic Ref: GRV-SYN-2026-08 · Counter 2',
          expectedCategory: 'compliant',
          severity: 'none',
          explanation:
            'Giving every resident a plain-text reference number and physical counter location works both online and offline.',
          plainExplanation:
            'A clear slip number and counter direction helps everyone track their request.',
          citationId: 'cit-municipal-stale',
          afterFixPreview: 'Synthetic Ref: GRV-SYN-2026-08 · Counter 2',
        },
      ],
    },
    {
      id: 'branch',
      title: 'Stage 2: Branching Resident Safeguard Decision',
      plainTitle: 'Step 2: Protect Meera From Traps & Stale Rules',
      instruction:
        'Meera notices the pre-checked unverified SMS fee and an outdated 2025 circular date. Decide how the kiosk should handle unverified notices and destructive resets.',
      plainInstruction:
        'Meera sees an unverified fee box and an old notice date. Pick the safest kiosk design.',
      hints: [
        'Never keep optional fees pre-checked or hide unverified circular warnings.',
        'Destructive "Start Over" actions should always confirm before wiping input.',
      ],
      startNodeId: 'node-tax-start',
      nodes: {
        'node-tax-start': {
          id: 'node-tax-start',
          prompt:
            'The kiosk displays an unverified fee checkbox pre-ticked by default, alongside a green "Reset" button. Which fix takes priority?',
          plainPrompt:
            'The screen has a pre-ticked extra fee and a green "Reset" button. What should you fix first?',
          options: [
            {
              id: 'opt-uncheck-and-flag',
              label: 'Remove pre-checked fees, display a visible "Unverified / Stale Notice" warning, and require confirmation before Reset.',
              plainLabel: 'Untick extra fees, flag old rules clearly, and ask before erasing the form.',
              quality: 'optimal',
              points: 20,
              nextNodeId: 'node-tax-receipt',
              feedback:
                'Strong safeguard! Residents avoid accidental charges, see clearly when a circular is stale, and do not lose work from a swapped button.',
              citationId: 'cit-ccpa-dark',
            },
            {
              id: 'opt-hide-date',
              label: 'Hide the circular verification date so residents are not confused by old dates.',
              plainLabel: 'Hide the old date so people do not notice it.',
              quality: 'harmful',
              points: 0,
              nextNodeId: 'node-tax-audit',
              feedback:
                'Hiding stale dates misleads residents into trusting outdated fee or deadline rules.',
              citationId: 'cit-municipal-stale',
            },
          ],
        },
        'node-tax-receipt': {
          id: 'node-tax-receipt',
          prompt:
            'How should the public "Recent Ward Complaints" screen on idle mode behave?',
          plainPrompt:
            'What should appear on the idle screen instead of neighbours’ names and house numbers?',
          options: [
            {
              id: 'opt-aggregate-only',
              label: 'Show only anonymized ward-level counts (e.g., "14 drainage reports logged") with zero personal names.',
              plainLabel: 'Show only ward totals (like "14 drain reports") with no personal names.',
              quality: 'optimal',
              points: 20,
              nextNodeId: null,
              feedback:
                'Clean privacy preservation! Aggregate civic transparency without exposing individual residents.',
              citationId: 'cit-ccpa-dark',
            },
            {
              id: 'opt-initials',
              label: 'Display initials and full house number.',
              plainLabel: 'Keep full house numbers with initials.',
              quality: 'suboptimal',
              points: 5,
              nextNodeId: null,
              feedback:
                'A full house number still uniquely identifies the household on a street.',
              citationId: 'cit-ccpa-dark',
            },
          ],
        },
        'node-tax-audit': {
          id: 'node-tax-audit',
          prompt:
            'A resident relies on the hidden stale fee rule and gets turned away at Counter 2. How should the kiosk communicate unverified rules?',
          plainPrompt:
            'A resident followed an old rule because the date was hidden. How should the kiosk show unverified rules?',
          options: [
            {
              id: 'opt-visible-stale-badge',
              label: 'Show a high-contrast "Unverified / Needs Counter Confirmation" badge with jurisdiction, version, and effective date.',
              plainLabel: 'Show a clear "Old / Unverified — Confirm at Counter" badge with the date.',
              quality: 'optimal',
              points: 15,
              nextNodeId: null,
              feedback:
                'Transparent provenance builds trust and prevents citizens from acting on stale guidance.',
              citationId: 'cit-municipal-stale',
            },
            {
              id: 'opt-disclaimer-footer',
              label: 'Bury a tiny 8px disclaimer in light grey at the bottom.',
              plainLabel: 'Put tiny grey fine print at the bottom.',
              quality: 'harmful',
              points: 2,
              nextNodeId: null,
              feedback:
                'Tiny low-contrast footnotes are invisible on kiosks and fail accessibility standards.',
              citationId: 'cit-municipal-stale',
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
        'Select measurable usability and integrity fixes for the ward tax & grievance kiosk.',
      plainInstruction:
        'Pick fixes to remove traps, protect privacy, and improve readability.',
      hints: [
        'Combine dark-pattern removal, button hierarchy fixes, plain-language slips, and anonymized idle tickers.',
      ],
      fixes: [
        {
          id: 'fix-remove-sneaky-fee',
          title: 'Eliminate pre-checked add-ons and flag unverified fee circulars visibly',
          plainTitle: 'Remove pre-ticked fees and clearly mark unverified notices',
          category: 'confusing_label',
          recommended: true,
          metricDeltas: {
            completionDelta: 18,
          },
          measurableOutcome: 'Accidental add-on fee selections drop to 0%; stale rules are visibly flagged.',
          explanation:
            'Compliant with dark-pattern safeguards and builds resident confidence.',
          citationId: 'cit-ccpa-dark',
        },
        {
          id: 'fix-button-hierarchy',
          title: 'Make "Print Slip" 48px high-contrast primary; add confirmation modal on "Start Over"',
          plainTitle: 'Make Print Slip big and clear; confirm before erasing',
          category: 'inaccessible_control',
          recommended: true,
          metricDeltas: {
            tapTargetDelta: 22,
            contrastDelta: 3.9,
            completionDelta: 16,
          },
          measurableOutcome: 'Target size rises from 26px to 48px; contrast reaches 7.0:1.',
          explanation:
            'Consistent button hierarchy prevents accidental data loss.',
          citationId: 'cit-ccpa-dark',
        },
        {
          id: 'fix-plain-slip-anonymize',
          title: 'Rewrite legal receipt text to Grade 5 plain language & anonymize public ward ticker',
          plainTitle: 'Use simple receipt text and hide neighbours’ private names/houses',
          category: 'privacy_risk',
          recommended: true,
          metricDeltas: {
            readingGradeDelta: -7,
            exposedFieldsDelta: -2,
            completionDelta: 14,
          },
          measurableOutcome: 'Reading level drops from Grade 12 to Grade 5; personal fields on idle ticker drop to 0.',
          explanation:
            'Citizens understand next steps immediately without exposing neighbours’ data.',
          citationId: 'cit-municipal-stale',
        },
        {
          id: 'fix-decoy-auto-submit',
          title: 'Auto-submit forms without a review step to save 5 seconds',
          plainTitle: 'Submit without letting users review (Not recommended)',
          category: 'inaccessible_control',
          recommended: false,
          metricDeltas: {
            completionDelta: -10,
          },
          measurableOutcome: 'Increases correction errors and traps users with typos.',
          explanation:
            'WCAG error prevention requires a clear review step before final submission.',
          citationId: 'cit-ccpa-dark',
        },
      ],
    },
  ],
};
