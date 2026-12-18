const schoolMiddayMealSafetyReport = {
  slug: 'school-midday-meal-safety-report',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'education_safety',
  level: 'Level 3 · School Food Safety Inspection Pack',
  levelNumber: 4,
  title: 'Municipal School Kitchen Hygiene & Lab Inspection Record',
  plainLanguageTitle: 'Share a School Meal Safety Report Without Exposing Students or Parents',
  subtitle:
    'Redact parent phone numbers, student class/roll identifiers, and kitchen staff UPI handles while keeping food-lab test dates, hygiene scores, and kitchen suspension orders intact.',
  plainLanguageSubtitle:
    'Hide student details, parent phones, and worker payment IDs, while keeping lab test dates, kitchen scores, and official action visible.',
  jurisdiction: 'Fictional Municipal Education & Food Safety Board (PM-POSHAN / FSSAI Practice)',
  sourceVersion: 'POSHAN-SAFETY-2026.1',
  effectiveDate: '2026-10-18',
  fictionalNotice:
    'Synthetic training record from fictional Vidya Nagar Primary School. Never enter real student names, parent phones, Aadhaar, or bank details.',
  summary:
    'Following a food-hygiene inspection at a centralized school kitchen, parents requested the lab test report. Prepare a public record that discloses test dates and corrective directives while protecting children and complainants.',
  plainLanguageSummary:
    'Inspectors tested a school kitchen and found hygiene issues. Share the lab results and fix orders without exposing any child, parent, or worker.',
  problemStatement:
    'The raw inspection annex mixes lab test results and supplier suspension orders with a student’s class/roll detail, a parent’s phone number, and a cook’s personal UPI handle.',
  plainLanguageProblemStatement:
    'The report mixes public food safety results with private details about a student, a parent, and a cook.',
  document: {
    recordTitle: 'Kitchen Inspection & Lab Annex — Ref: MFS/EDU/2026/10-18',
    recordDate: '2026-10-18',
    issuingOffice: 'Municipal Food Safety & School Nutrition Officer (Fictional)',
    segments: [
      {
        id: 'seg-lab-sample-dates',
        label: 'Inspection & Lab Sample Dates',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 15,
        rawText:
          'Kitchen Lot K-109 sampled on 2026-10-14; Municipal Food Lab Report #MFL-2026-502 issued on 2026-10-18.',
        redactionTag: 'LAB DATES & SAMPLE ID',
        explanation:
          'Sampling dates, kitchen lot IDs, and lab report numbers are public food-safety accountability data.',
        plainLanguageExplanation:
          'Keep the sampling date, kitchen ID, and lab report number visible.',
        citation: 'FSSAI Food Safety Inspection & PM-POSHAN Transparency Guidelines',
      },
      {
        id: 'seg-student-class-detail',
        label: 'Affected Student Roll & Section',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['minor_identity', 'medical_detail'],
        rawText: 'Complaint triggered after Student Roll #14 (Class 4-B, Aarav N.) reported stomach cramps.',
        redactionTag: 'MINOR STUDENT PII',
        explanation:
          'Any student name, roll number, class section, or health symptom identifies a minor and must be strictly redacted.',
        plainLanguageExplanation:
          'Always hide a child’s name, class, roll number, and symptoms.',
        citation: 'Child Privacy & RTI Act Sec. 8(1)(j)',
      },
      {
        id: 'seg-parent-contact',
        label: 'Parent Complainant Phone & Email',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['phone_number', 'email_address'],
        rawText: 'Submitted by parent Meera N. (+91-96000-00342, parent.meera@example.invalid).',
        redactionTag: 'PARENT CONTACT',
        explanation:
          'Parent names, phone numbers, and email addresses are personal contact PII and must be redacted.',
        plainLanguageExplanation:
          'Hide the parent’s name, phone number, and email.',
        citation: 'RTI Act 2005, Sec. 8(1)(j)',
      },
      {
        id: 'seg-corrective-directive',
        label: 'Lab Failure Finding & Kitchen Corrective Order',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 20,
        rawText:
          'Decision dated 2026-10-18: Storage hygiene scored 48/100 (below 70 threshold). Kitchen K-109 supply paused until cold-chain repairs pass re-inspection on or after 2026-10-25.',
        redactionTag: 'SAFETY ORDER',
        explanation:
          'Hygiene scores, supply pause orders, and re-inspection dates inform parents and communities about meal safety.',
        plainLanguageExplanation:
          'Keep the hygiene score, pause order, and re-check date visible so parents know the kitchen is being fixed.',
        citation: 'PM-POSHAN Food Safety & Public Disclosure Mandate',
      },
      {
        id: 'seg-cook-upi',
        label: 'Kitchen Helper Personal UPI Handle',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 15,
        piiTags: ['financial_token'],
        rawText: 'Honorarium note attached to helper handle ramesh.cook@synthupi.',
        redactionTag: 'PERSONAL UPI ID',
        explanation:
          'Personal UPI handles and worker payout identifiers must be redacted before publishing inspection annexes.',
        plainLanguageExplanation:
          'Hide any worker’s personal UPI payment ID.',
        citation: 'RTI Act 2005, Sec. 8(1)(j)',
      },
      {
        id: 'seg-ward-school-quasi',
        label: 'Specific Bus Stop & Drop-off Corner',
        category: 'quasi_identifier',
        expectedAction: 'mask',
        acceptedActions: ['mask', 'redact'],
        points: 15,
        quasiIdGroup: 'parent-location',
        rawText: 'Parent resides opposite Pillar 8 at School Back-Gate Lane.',
        maskedText: 'Parent resides within the school catchment area.',
        redactionTag: 'LOCAL ADDRESS CLUE',
        explanation:
          'Pinpointing a specific pillar near a school back gate can expose the complainant family; generalize to catchment area.',
        plainLanguageExplanation:
          'Change the exact lane and pillar to "school catchment area" so the family stays private.',
        citation: 'Location Privacy Generalization Rule',
      },
    ],
  },
  stages: [
    {
      id: 'stage-minor-privacy',
      order: 1,
      title: 'Protecting Minor & Parent Details',
      plainLanguageTitle: 'Keep Children and Parents Private',
      prompt:
        'A parent group asks for the full annex to see if the kitchen was actually paused. Should the student’s Class 4-B roll number stay in the record to prove the complaint was real?',
      plainLanguagePrompt:
        'Should you keep the student’s Class 4-B roll number in the public file to prove the complaint was real?',
      hints: [
        'Proving the inspection happened relies on the Lab Report ID, sample date, and hygiene score—not a child’s roll number.',
      ],
      options: [
        {
          id: 'opt-redact-minor-keep-lab',
          label: 'Redact student roll/section and parent contact completely while keeping Lab Report #MFL-2026-502 and the pause order',
          plainLanguageLabel: 'Hide the student and parent details, and keep the lab report number and pause order',
          isOptimal: true,
          points: 25,
          nextStageId: 'stage-metadata-check',
          outcomeTitle: 'Child Privacy & Public Evidence Balanced',
          explanation:
            'Parents receive full lab and corrective evidence without any minor student being identifiable.',
          plainLanguageExplanation:
            'Everyone can see the lab test and safety order while the child stays protected.',
          citation: 'RTI Act 2005, Sec. 8(1)(j) & Sec. 10(1)',
        },
        {
          id: 'opt-keep-class-roll',
          label: 'Keep Class 4-B and Roll #14 visible because the student’s full surname was abbreviated',
          plainLanguageLabel: 'Keep Class 4-B and Roll #14 visible because only an initial was used',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage-minor-remediation',
          outcomeTitle: 'Minor Re-Identification Risk',
          explanation:
            'Class section + roll number + initial uniquely identifies a single child in any school.',
          plainLanguageExplanation:
            'Anyone at the school can immediately look up Roll #14 in Class 4-B.',
          citation: 'Minor Identity Protection Standard',
        },
      ],
    },
    {
      id: 'stage-minor-remediation',
      order: 2,
      isBranchOnly: true,
      title: 'Recovery Check: Redacting Minor Identifiers',
      plainLanguageTitle: 'Fix: Remove Class & Roll Number',
      prompt:
        'The review board blocked the draft because Roll #14 and Class 4-B identify a minor. What is the correct remediation?',
      plainLanguagePrompt:
        'The reviewer stopped the draft because Class 4-B and Roll #14 point to a child. How do you fix it?',
      hints: ['Redact all student identifiers while preserving the kitchen score (48/100) and re-inspection date.'],
      options: [
        {
          id: 'opt-remove-roll-keep-score',
          label: 'Redact student roll/class/name and parent phone, keeping hygiene score 48/100 and re-inspection date',
          plainLanguageLabel: 'Hide the student and parent details, and keep the 48/100 score and re-check date',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-metadata-check',
          outcomeTitle: 'Minor Identifiers Redacted',
          explanation:
            'Removing minor identifiers while retaining the kitchen’s hygiene score satisfies both child safety and public transparency.',
          plainLanguageExplanation:
            'The child is protected and parents still get the safety score and re-check date.',
          citation: 'RTI Act 2005, Sec. 10(1)',
        },
        {
          id: 'opt-hide-score-too',
          label: 'Hide the 48/100 score and re-inspection date as well',
          plainLanguageLabel: 'Also hide the 48/100 score and re-check date',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage-metadata-check',
          outcomeTitle: 'Accountability Information Lost',
          explanation:
            'Kitchen hygiene scores and re-inspection schedules are non-personal safety data.',
          plainLanguageExplanation:
            'Parents need the score and re-check date to know when the kitchen is safe again.',
          citation: 'PM-POSHAN Transparency Standard',
        },
      ],
    },
    {
      id: 'stage-metadata-check',
      order: 3,
      title: 'Metadata Scrub & Human Sign-Off',
      plainLanguageTitle: 'Clean Hidden File History & Get Human Sign-Off',
      prompt:
        'The kitchen photo annex still carries GPS EXIF coordinates pointing to the parent’s street corner, and the document header lists the complainant’s username as Author. What completes safe release?',
      plainLanguagePrompt:
        'The photo still has location tags and the file header shows the parent’s username. What must you do before release?',
      hints: ['Strip EXIF, author metadata, and revision logs, flatten redactions, and record human sign-off.'],
      options: [
        {
          id: 'opt-scrub-exif-flatten-approve',
          label: 'Strip EXIF/author metadata, apply irreversible redaction flattening, and record human reviewer sign-off',
          plainLanguageLabel: 'Remove photo location tags and file history, delete hidden text permanently, and get human sign-off',
          isOptimal: true,
          points: 25,
          nextStageId: null,
          outcomeTitle: 'Metadata Scrubbed & Safely Published',
          explanation:
            'Stripping EXIF and author properties prevents hidden-layer leaks before publishing.',
          plainLanguageExplanation:
            'Cleaning photo location tags and file history ensures nothing private leaks.',
          citation: 'Document Sanitization & EXIF Stripping Guideline',
        },
        {
          id: 'opt-rename-file-only',
          label: 'Rename the PDF file without stripping EXIF or author metadata',
          plainLanguageLabel: 'Just rename the file without cleaning hidden tags',
          isOptimal: false,
          points: 0,
          nextStageId: null,
          outcomeTitle: 'Hidden Metadata Leak',
          explanation:
            'Renaming a file leaves embedded author tags and EXIF coordinates completely intact.',
          plainLanguageExplanation:
            'Changing a file name does not erase hidden photo locations or author names.',
          citation: 'Digital Document Metadata Risk Advisory',
        },
      ],
    },
  ],
  officialReferences: [
    {
      id: 'ref-pm-poshan',
      title: 'PM-POSHAN (Midday Meal) Food Safety & Social Audit Guidelines',
      authority: 'Ministry of Education',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'POSHAN-2021-Rev',
      effectiveDate: '2021-09-29',
      checkedOn: '2026-11-25',
      verificationStatus: 'verified',
      url: 'https://pmposhan.education.gov.in/',
      note: 'Verified framework for school meal inspection disclosure and safety compliance.',
      plainLanguageNote: 'Official rules for checking school meal kitchens and sharing safety results.',
    },
    {
      id: 'ref-fssai-hygiene',
      title: 'FSSAI Hygiene Rating & Inspection Disclosure Standard',
      authority: 'Food Safety and Standards Authority of India',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'FSSAI-HR-2024',
      effectiveDate: '2024-04-01',
      checkedOn: '2024-05-01',
      verificationStatus: 'stale',
      url: 'https://fssai.gov.in/',
      staleNote: 'Checked over 365 days ago (2024-05-01); re-verify latest FSSAI circular before live reliance.',
      note: 'Hygiene rating standard flagged stale due to verification age.',
      plainLanguageNote: 'Older food safety standard (needs re-checking because it was checked in 2024).',
    },
  ],
  debrief: {
    summary:
      'School inspection disclosures must scrub minor student details, parent contact info, worker payment handles, and hidden EXIF/author metadata while preserving lab report IDs, hygiene scores, and corrective timelines.',
    plainLanguageSummary:
      'Hide child details, parent phones, cook payment IDs, and hidden file tags, while keeping lab dates and kitchen safety orders visible.',
    keyPrinciples: [
      'Never expose a minor’s name, class section, roll number, or health symptoms.',
      'Strip EXIF coordinates and file author metadata alongside text redaction.',
      'Keep lab report numbers, scores, and re-inspection dates public for accountability.',
    ],
    plainLanguageTakeaways: [
      'Keep children and parents private.',
      'Clean hidden photo location and author tags.',
      'Keep food safety scores and repair dates clear.',
    ],
  },
};

export default schoolMiddayMealSafetyReport;
