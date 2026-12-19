/**
 * Senior Citizen Maintenance Tribunal Case Preparation and Order Follow-Up
 * Issue #3821 | Domain: senior-citizen-maintenance-tribunal
 *
 * Privacy-by-design: Never collects or stores Aadhaar numbers, OTPs,
 * passwords, bank account numbers, or raw personal identity documents.
 * Only collects jurisdiction, summary observations, and evidence references
 * that are necessary for tribunal case preparation and order follow-up.
 */

export const MODULE_METADATA = {
  issueNumber: 3821,
  title: 'Senior Citizen Maintenance Tribunal Case Preparation and Order Follow-Up',
  domain: 'senior-citizen-maintenance-tribunal',
  officialSource: 'https://www.indiacode.nic.in/handle/123456789/2009',
  lastVerified: '2026-12-19',
  status: 'active',
  collectsSensitivePII: false,
};

/**
 * Reusable model: Authority record for tribunal/authority contacts
 * Holds official contact information with verification metadata
 */
export const Authority = {
  DEFAULT: {
    name: 'Maintenance Tribunal',
    type: 'quasi-judicial',
    jurisdiction: 'National',
    contactHelpline: null,
    officialWebsite: 'https://www.indiacode.nic.in/handle/123456789/2009',
    lastVerified: null,
    verificationStatus: 'unknown',
  },
};

/**
 * Reusable model: Geography record for state/district mapping
 * Maps state names to district-level tribunal locations and contact details
 */
export const Geography = {
  createState: function ({ state, districts, officialSource, lastVerified }) {
    const verificationStatus = lastVerified
      ? new Date(lastVerified) > new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        ? 'fresh'
        : 'stale'
      : 'unknown';

    return {
      id: `geo-${state.replace(/\s+/g, '-').toLowerCase()}`,
      state,
      districts: districts || [],
      officialSource,
      lastVerified,
      verificationStatus,
    };
  },

  createDistrict: function ({ district, tribunalName, address, phone, email, officialSource, lastVerified }) {
    const verificationStatus = lastVerified
      ? new Date(lastVerified) > new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        ? 'fresh'
        : 'stale'
      : 'unknown';

    return {
      id: `dist-${district.replace(/\s+/g, '-').toLowerCase()}`,
      district,
      tribunalName,
      address,
      phone: phone || null,
      email: email ? (email.includes('@') ? email : null) : null,
      officialSource,
      lastVerified,
      verificationStatus,
    };
  },
};

/**
 * Reusable model: Category record for case types
 * Classifies maintenance case categories with effective date ranges
 */
export const Category = {
  CASE_TYPES: {
    MAINTENANCE_APPLICATION: {
      id: 'maintenance_application',
      label: 'Maintenance Application',
      description: 'Claim for monthly maintenance allowance under Section 4 of MWPSC Act 2007',
      effectiveDate: '2007-04-01',
      jurisdiction: 'National',
    },
    PROPERTY_VOIDANCE: {
      id: 'property_voidance',
      label: 'Property Transfer Voidance',
      description: 'Declaring property transfer void under Section 23 of MWPSC Act 2007',
      effectiveDate: '2007-04-01',
      jurisdiction: 'National',
    },
    INTERIM_RELIEF: {
      id: 'interim_relief',
      label: 'Interim Relief',
      description: 'Urgent interim maintenance pending final tribunal order',
      effectiveDate: '2007-04-01',
      jurisdiction: 'National',
    },
    APPEAL: {
      id: 'appeal',
      label: 'Tribunal Appeal',
      description: 'Appeal against Assistant Tribunal order or District Collector order',
      effectiveDate: '2007-04-01',
      jurisdiction: 'National',
    },
  },

  getById: function (caseTypeId) {
    return Object.values(Category.CASE_TYPES).find((c) => c.id === caseTypeId) || null;
  },
};

/**
 * Reusable model: Status record for case progression
 * Tracks case status with effective dates and supersession history
 */
export const Status = {
  PROGRESSION: {
    SUBMITTED: {
      id: 'submitted',
      label: 'Submitted',
      description: 'Case application has been filed with the Tribunal',
      color: 'primary',
      isTerminal: false,
    },
    UNDER_REVIEW: {
      id: 'under_review',
      label: 'Under Review',
      description: 'Tribunal is reviewing the application and evidence',
      color: 'info',
      isTerminal: false,
    },
    INTERIM_ORDER: {
      id: 'interim_order',
      label: 'Interim Order',
      description: 'Interim maintenance order issued by Tribunal',
      color: 'success',
      isTerminal: false,
    },
    FINAL_ORDER: {
      id: 'final_order',
      label: 'Final Order',
      description: 'Final tribunal order determining maintenance amount',
      color: 'success',
      isTerminal: true,
    },
    APPEAL_PENDING: {
      id: 'appeal_pending',
      label: 'Appeal Pending',
      description: 'Appeal has been filed against the Tribunal order',
      color: 'warning',
      isTerminal: false,
    },
    CLOSED: {
      id: 'closed',
      label: 'Closed',
      description: 'Case resolved (settled, withdrawn, or dismissed)',
      color: 'secondary',
      isTerminal: true,
    },
  },

  getById: function (statusId) {
    return Object.values(Status.PROGRESSION).find((s) => s.id === statusId) || null;
  },

  isTerminal: function (statusId) {
    const status = Status.getById(statusId);
    return status ? status.isTerminal : false;
  },
};

/**
 * Reusable model: EffectiveDate record for tracking provision validity
 * Handles publication dates, verification dates, and supersession history
 */
export const EffectiveDate = {
  create: function ({ publicationDate, verificationDate, supersededBy, supersessionReason }) {
    const parsedPub = publicationDate ? new Date(publicationDate) : null;
    const parsedVer = verificationDate ? new Date(verificationDate) : null;

    const ageDays = parsedVer
      ? Math.floor((Date.now() - parsedVer) / (1000 * 60 * 60 * 24))
      : null;

    return {
      publicationDate,
      verificationDate,
      supersededBy,
      supersessionReason,
      publishedState: parsedPub ? (parsedPub > new Date() ? 'future' : 'active') : 'unknown',
      ageDays,
      needsReview: parsedVer ? (Date.now() - parsedVer) > 90 * 24 * 60 * 60 * 1000 : true,
    };
  },

  isStale: function (effectiveDate, thresholdDays = 90) {
    return !effectiveDate.verificationDate || effectiveDate.ageDays > thresholdDays;
  },
};

/**
 * Plain-language, step-by-step user journey for tribunal case preparation
 * Each step includes contextual glossary terms and accessibility considerations
 */
export const UserJourney = {
  STEPS: [
    {
      id: 'step-1-intake',
      title: 'Intake & Eligibility Check',
      order: 1,
      description: 'Verify you are a senior citizen (60+) and identify the type of maintenance claim',
      glossary: [
        { term: 'senior citizen', definition: 'An Indian citizen aged 60 years or above' },
        { term: 'maintenance allowance', definition: 'Monthly financial support ordered by the Tribunal from children/legal heirs' },
      ],
      accessibility: {
        screenReader: 'Step 1 of 5: Verify eligibility for senior citizen maintenance. Press Enter to begin.',
        keyboard: 'Use Tab to navigate, Space to select options.',
        lowBandwidth: 'Uses minimal text and essential icons only.',
      },
    },
    {
      id: 'step-2-documents',
      title: 'Document & Evidence Preparation',
      order: 2,
      description: 'Gather supporting records (property documents, proof of age, income, etc.)',
      glossary: [
        { term: 'self-attested', definition: 'A document signed by the applicant confirming it is a true copy' },
        { term: 'evidence chronology', definition: 'A time-ordered list of relevant events and documents' },
      ],
      accessibility: {
        screenReader: 'Step 2 of 5: Prepare documents. Use Tab to move between document types. Arrow keys to reorder.',
        keyboard: 'Tab navigates document categories, Enter selects/deselects.',
        lowBandwidth: 'Document list loads progressively; no heavy images.',
      },
    },
    {
      id: 'step-3-submission',
      title: 'Official Authority Submission',
      order: 3,
      description: 'Submit the maintenance application to the appropriate Maintenance Tribunal',
      glossary: [
        { term: 'tribunal', definition: 'Maintenance Tribunal established under the MWPSC Act 2007' },
        { term: 'jurisdiction', definition: 'The geographic area (state/district) the Tribunal has authority over' },
      ],
      accessibility: {
        screenReader: 'Step 3 of 5: Submit application. Form fields are labeled for screen readers.',
        keyboard: 'Tab through form fields, Shift+Tab to go back, Enter to submit.',
        lowBandwidth: 'Form fields are simple text inputs; no rich text editors.',
      },
    },
    {
      id: 'step-4-hearing',
      title: 'Hearing Preparation & Follow-Up',
      order: 4,
      description: 'Prepare for hearing dates, track orders, and follow up on case status',
      glossary: [
        { term: 'hearing date', definition: 'The date the Tribunal will hear the case' },
        { term: 'interim order', definition: 'A temporary maintenance order issued before the final decision' },
        { term: 'order follow-up', definition: 'Checking the status of a Tribunal order and ensuring compliance' },
      ],
      accessibility: {
        screenReader: 'Step 4 of 5: Hearing prep. All timelines are announced with clear headings.',
        keyboard: 'Arrow keys navigate calendar, Enter selects dates.',
        lowBandwidth: 'Calendar uses text-only labels; no SVG-dependent visual cues.',
      },
    },
    {
      id: 'step-5-resolution',
      title: 'Resolution & Continuity Tracking',
      order: 5,
      description: 'Track the final order, implement compliance, and plan for future filings if needed',
      glossary: [
        { term: 'compliance', definition: 'Following the Tribunal\'s order, e.g., regular payment of maintenance' },
        { term: 'escalation', definition: 'Filing an appeal or revision if the order is not implemented' },
      ],
      accessibility: {
        screenReader: 'Step 5 of 5: Resolution tracking. Content is announced linearly.',
        keyboard: 'Tab through summary cards, Esc to close modals.',
        lowBandwidth: 'Summary cards are text-only with minimal formatting.',
      },
    },
  ],

  getStep: function (stepId) {
    return this.STEPS.find((s) => s.id === stepId) || null;
  },

  walkthrough: function () {
    return this.STEPS.map((step, idx) => ({
      stepNumber: idx + 1,
      title: step.title,
      description: step.description,
      accessibility: step.accessibility,
      glossaryEntries: step.glossary.map((g) => `${g.term}: ${g.definition}`),
    }));
  },
};

/**
 * Checklist items for tribunal case preparation
 * Separates official requirements from user-submitted observations
 */
export const Checklist = {
  DEFAULT_ITEMS: [
    {
      id: 'chk-jurisdiction',
      label: 'Verify Tribunal Jurisdiction',
      mandatory: true,
      verified: false,
      category: 'official',
      sourceTracking: {
        sourceId: 'src-mwpsc-sec4',
        sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
        lastVerified: '2026-01-15T11:00:00.000Z',
      },
      observation: null,
    },
    {
      id: 'chk-documents',
      label: 'Prepare Supporting Documents',
      mandatory: true,
      verified: false,
      category: 'official',
      sourceTracking: {
        sourceId: 'src-mwpsc-sec4',
        sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
        lastVerified: '2026-01-15T11:00:00.000Z',
      },
      observation: null,
    },
    {
      id: 'chk-evidence-chronology',
      label: 'Create Evidence Chronology',
      mandatory: true,
      verified: false,
      category: 'user',
      sourceTracking: null,
      observation: 'Time-ordered list of events, receipts, and correspondence to attach',
    },
    {
      id: 'chk-order-follow-up',
      label: 'Order Copy Follow-Up',
      mandatory: true,
      verified: false,
      category: 'official',
      sourceTracking: {
        sourceId: 'src-mwpsc-sec23',
        sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
        lastVerified: '2026-01-15T11:30:00.000Z',
      },
      observation: null,
    },
    {
      id: 'chk-source-crosscheck',
      label: 'Cross-Check Official Source URL',
      mandatory: true,
      verified: false,
      category: 'official',
      sourceTracking: {
        sourceId: 'src-mwpsc-sec4',
        sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
        lastVerified: '2026-01-15T11:00:00.000Z',
      },
      observation: null,
    },
    {
      id: 'chk-human-review',
      label: 'Human Review Required',
      mandatory: true,
      verified: false,
      category: 'admin',
      sourceTracking: null,
      observation: 'Mandatory human review for extracted clauses, conflicts, and sensitive submissions',
    },
  ],

  build: function (overrides = []) {
    const overrideMap = new Map(overrides.map((o) => [o.id, o]));
    return this.DEFAULT_ITEMS.map((item) => {
      const custom = overrideMap.get(item.id);
      const result = {
        ...item,
        verified: custom ? Boolean(custom.verified) : item.verified,
      };
      // Merge source tracking if provided
      if (custom && custom.sourceTracking) {
        result.sourceTracking = { ...item.sourceTracking, ...custom.sourceTracking };
      }
      // Merge observation if provided (user observations take precedence for 'user' category)
      if (custom && typeof custom.observation !== 'undefined') {
        result.observation = custom.observation;
      }
      return result;
    });
  },

  computeProgress: function (checklist) {
    if (!Array.isArray(checklist) || checklist.length === 0) {
      return { total: 0, completed: 0, mandatoryRemaining: 0, percent: 0 };
    }
    const total = checklist.length;
    const completed = checklist.filter((c) => c.verified).length;
    const mandatoryRemaining = checklist.filter((c) => c.mandatory && !c.verified).length;
    const percent = Math.round((completed / total) * 100);
    return { total, completed, mandatoryRemaining, percent };
  },

  getByCategory: function (category, checklist) {
    if (!Array.isArray(checklist)) return [];
    return checklist.filter((item) => item.category === category);
  },
};

/**
 * Private evidence notes for case preparation
 * Stores user-submitted observations separately from official data
 */
export const EvidenceNotes = {
  create: function ({ noteId, content, category, jurisdiction, effectiveDate, isSensitive }) {
    const note = {
      noteId,
      content,
      category: category || 'general',
      jurisdiction: jurisdiction || 'National',
      effectiveDate: effectiveDate || null,
      isSensitive: Boolean(isSensitive),
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    return note;
  },

  validate: function (note) {
    const errors = [];
    if (!note || typeof note !== 'object') {
      return { valid: false, errors: ['Evidence note must be an object.'] };
    }
    if (!note.noteId || typeof note.noteId !== 'string') {
      errors.push('Note ID is required.');
    }
    if (!note.content || typeof note.content !== 'string' || note.content.trim().length === 0) {
      errors.push('Note content cannot be empty.');
    }
    if (note.category && typeof note.category !== 'string') {
      errors.push('Category must be a string.');
    }
    if (note.jurisdiction && typeof note.jurisdiction !== 'string') {
      errors.push('Jurisdiction must be a string.');
    }
    return { valid: errors.length === 0, errors };
  },

  separate: function (records) {
    if (!Array.isArray(records)) return { official: [], user: [], admin: [] };

    return records.reduce((acc, record) => {
      const category = record.category || 'general';
      if (category === 'official') {
        acc.official.push(record);
      } else if (category === 'user') {
        acc.user.push(record);
      } else {
        acc.admin.push(record);
      }
      return acc;
    }, { official: [], user: [], admin: [] });
  },
};

/**
 * Printable case summary generator
 * Generates a print-friendly summary of the maintenance tribunal case
 */
export const PrintableCaseSummary = {
  generate: function (caseData) {
    const {
      caseId,
      jurisdiction,
      status,
      evidence = [],
      checklist = [],
      metadata = {},
      officialSource,
    } = caseData;

    const statusInfo = Status.getById(status.id) || {};
    const geo = Geography.createState({
      state: jurisdiction,
      districts: [],
      officialSource: officialSource || 'https://www.indiacode.nic.in/handle/123456789/2009',
      lastVerified: metadata.lastVerified,
    });

    const checksum = {
      totalEvidence: evidence.length,
      verifiedChecklist: checklist.filter((c) => c.verified).length,
      mandatoryOutstanding: checklist.filter((c) => c.mandatory && !c.verified).length,
    };

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Maintenance Tribunal Case Summary - ${caseId}</title>
  <style>
    @page { size: A4; margin: 2cm; }
    body { font-family: system-ui, sans-serif; line-height: 1.5; color: #1a1a1a; }
    .container { max-width: 210mm; margin: 0 auto; }
    h1, h2, h3 { color: #2d3748; page-break-after: avoid; }
    h1 { font-size: 1.5rem; border-bottom: 2px solid #4299e1; padding-bottom: 0.5rem; }
    .meta-row { margin-bottom: 1rem; display: flex; justify-content: space-between; }
    .meta-label { font-weight: 600; color: #4a5568; }
    .meta-value { color: #2d3748; }
    .section { margin-top: 1.5rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; }
    .checklist-item { margin-bottom: 0.5rem; }
    .checklist-label { font-weight: 500; }
    .checklist-status { color: #718096; font-size: 0.85rem; }
    .evidence-item { margin-bottom: 0.75rem; padding-left: 1rem; border-left: 1px solid #cbd5e0; }
    .footer { font-size: 0.75rem; color: #a0a0a0; margin-top: 2rem; text-align: center; }
    .disclaimer { font-size: 0.7rem; color: #718096; margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Maintenance Tribunal Case Summary</h1>

    <div class="meta-row">
      <span class="meta-label">Case ID:</span>
      <span class="meta-value">${caseId || 'N/A'}</span>
    </div>

    <div class="meta-row">
      <span class="meta-label">Jurisdiction:</span>
      <span class="meta-value">${jurisdiction || 'National'}</span>
    </div>

    <div class="meta-row">
      <span class="meta-label">Case Status:</span>
      <span class="meta-value">${statusInfo.label || status.id || 'Unknown'}</span>
    </div>

    <div class="meta-row">
      <span class="meta-label">Verification Date:</span>
      <span class="meta-value">${metadata.lastVerified || 'Not verified'}</span>
    </div>

    ${checklist.length > 0 ? `
    <h2>Checklist (${checklist.length} items)</h2>
    <div>
      ${checklist.map((item) => `
        <div class="checklist-item">
          <span class="checklist-label">${item.label}</span>
          <span class="checklist-status">${item.verified ? '✓ Verified' : item.mandatory ? '✗ Pending' : '─ Optional'}</span>
        </div>
      `).join('')}
    </div>` : ''}

    ${evidence.length > 0 ? `
    <h2>Evidence Chronology (${evidence.length} entries)</h2>
    <div>
      ${evidence.map((ev, idx) => `
        <div class="evidence-item">
          <strong>Entry ${idx + 1}:</strong> ${ev.content || 'No content'}
          ${ev.effectiveDate ? `<br><span style="font-size:0.75rem; color:#718096;">Effective: ${ev.effectiveDate}</span>` : ''}
        </div>
      `).join('')}
    </div>` : ''}

    <div class="footer">
      <p>Generated on ${new Date().toLocaleDateString()}</p>
      <p>Maintenance and Welfare of Parents and Senior Citizens Act, 2007</p>
      <p class="disclaimer">This is a case summary for preparation purposes only. Does not constitute legal advice or guarantee any tribunal outcome.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  },

  validate: function (caseData) {
    const errors = [];
    if (!caseData || typeof caseData !== 'object') {
      return { valid: false, errors: ['Case data must be an object.'] };
    }
    if (!caseData.caseId) {
      errors.push('Case ID is required.');
    }
    if (!caseData.jurisdiction) {
      errors.push('Jurisdiction is required.');
    }
    if (!caseData.status) {
      errors.push('Case status is required.');
    }
    return { valid: errors.length === 0, errors };
  },
};

/**
 * Human review utilities for corrections, conflicts, and sensitive submissions
 */
export const HumanReview = {
  flagForReview: function ({ recordId, reason, priority = 'medium', reviewer, dueDate }) {
    return {
      flagId: `review-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recordId,
      reason,
      priority,
      reviewer,
      dueDate: dueDate || null,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
  },

  checkConflicts: function (officialRecords, userObservations) {
    const conflicts = [];

    if (!Array.isArray(officialRecords) || !Array.isArray(userObservations)) {
      return conflicts;
    }

    officialRecords.forEach((official) => {
      userObservations.forEach((observation) => {
        if (official.jurisdiction && observation.jurisdiction &&
            official.jurisdiction.toLowerCase() !== observation.jurisdiction.toLowerCase()) {
          conflicts.push({
            type: 'jurisdiction_mismatch',
            officialJurisdiction: official.jurisdiction,
            observationJurisdiction: observation.jurisdiction,
            severity: 'high',
            message: `Official record references ${official.jurisdiction} but observation is from ${observation.jurisdiction}`,
          });
        }

        if (official.supersededBy && observation.effectiveDate) {
          conflicts.push({
            type: 'supersession_conflict',
            officialId: official.id,
            officialSupersededBy: official.supersededBy,
            observationDate: observation.effectiveDate,
            severity: 'medium',
            message: 'Official provision has been superseded; user observation may reference outdated text',
          });
        }
      });
    });

    return conflicts;
  },

  validateExtractedClauses: function (extractedText) {
    const issues = [];
    const disclaimer = 'Extracted clauses are provided for reference only. Do not rely on these as definitive legal interpretation. Consult the official statutory text and a qualified legal professional.';

    if (!extractedText || typeof extractedText !== 'string') {
      return { valid: true, issues: ['No text to validate'], disclaimer };
    }

    const outcomeNeutralCheck = {
      guaranteed: /\bguarantee[ds]?\s+refund\b/i.test(extractedText),
      willWin: /\bwill\s+win\b/i.test(extractedText),
      certainToSucceed: /\bcertain\s+to\s+succeed\b/i.test(extractedText),
    };

    if (outcomeNeutralCheck.guaranteed) issues.push('Contains guaranteed outcome language - not outcome-neutral');
    if (outcomeNeutralCheck.willWin) issues.push('Contains "will win" language - not outcome-neutral');
    if (outcomeNeutralCheck.certainToSucceed) issues.push('Contains "certain to succeed" language - not outcome-neutral');

    return {
      valid: issues.length === 0,
      issues,
      disclaimer,
    };
  },
};

/**
 * Fixtures: Realistic test data for jurisdiction, fixtures, error states
 */
export const Fixtures = {
  stateDirectory: {
    'andhra-pradesh': {
      state: 'Andhra Pradesh',
      districts: [
        {
          id: 'dist-visakhapatnam',
          district: 'Visakhapatnam',
          tribunalName: 'Maintenance Tribunal, Visakhapatnam',
          address: 'Collectorate Complex, Jagadamba Center, Visakhapatnam - 530001',
          phone: '+91-891-2567890',
          email: 'mt-visakh@ap.gov.in',
          officialSource: 'https://socialjustice.ap.gov.in/',
          lastVerified: '2026-06-15T10:00:00.000Z',
          verificationStatus: 'fresh',
        },
        {
          id: 'dist-vijayawada',
          district: 'Vijayawada',
          tribunalName: 'Maintenance Tribunal, Vijayawada',
          address: 'District Welfare Office, Krishna Lane, Vijayawada - 520001',
          phone: '+91-866-2345678',
          email: 'mt-vijayawada@ap.gov.in',
          officialSource: 'https://socialjustice.ap.gov.in/',
          lastVerified: '2026-06-10T14:30:00.000Z',
          verificationStatus: 'fresh',
        },
      ],
      officialSource: 'https://socialjustice.ap.gov.in/',
      lastVerified: '2026-12-20T09:00:00.000Z',
      verificationStatus: 'fresh',
    },

    delhi: {
      state: 'Delhi',
      districts: [
        {
          id: 'dist-central-delhi',
          district: 'Central Delhi',
          tribunalName: 'Maintenance Tribunal, Central Delhi',
          address: 'Rajiv Gandhi Bhawan, Patel Marg, New Delhi - 110008',
          phone: '+91-11-23381234',
          email: 'mt-central@delhi.gov.in',
          officialSource: 'https://socialjustice.delhi.gov.in/',
          lastVerified: '2026-06-18T11:00:00.000Z',
          verificationStatus: 'fresh',
        },
      ],
      officialSource: 'https://socialjustice.delhi.gov.in/',
      lastVerified: '2026-12-20T10:00:00.000Z',
      verificationStatus: 'fresh',
    },

    national: {
      state: 'National',
      districts: [],
      officialSource: 'https://www.indiacode.nic.in/handle/123456789/2009',
      lastVerified: '2026-12-19T09:00:00.000Z',
      verificationStatus: 'fresh',
    },
  },

  caseData: {
    caseId: 'SCM-2026-00123',
    caseType: Category.CASE_TYPES.MAINTENANCE_APPLICATION,
    jurisdiction: 'Andhra Pradesh',
    status: Status.PROGRESSION.UNDER_REVIEW,
    effectiveDates: EffectiveDate.create({
      publicationDate: '2007-04-01',
      verificationDate: '2026-01-15T11:00:00.000Z',
    }),
    officialSource: 'https://www.indiacode.nic.in/handle/123456789/2009',
    metadata: {
      lastVerified: '2026-12-19T09:00:00.000Z',
    },
    evidence: [
      EvidenceNotes.create({
        noteId: 'ev-001',
        content: 'Medical records from General Hospital showing age 68, dated 2025-03-15',
        category: 'document',
        jurisdiction: 'Andhra Pradesh',
        effectiveDate: '2026-01-15T11:00:00.000Z',
        isSensitive: false,
      }),
      EvidenceNotes.create({
        noteId: 'ev-002',
        content: 'Property deed copy showing ancestral property transferred in 2018',
        category: 'document',
        jurisdiction: 'Andhra Pradesh',
        effectiveDate: '2026-01-15T11:00:00.000Z',
        isSensitive: false,
      }),
    ],
    checklist: Checklist.build([
      { id: 'chk-jurisdiction', verified: true },
      { id: 'chk-documents', verified: false },
      { id: 'chk-evidence-chronology', verified: true },
      { id: 'chk-order-follow-up', verified: false },
      { id: 'chk-source-crosscheck', verified: true },
      { id: 'chk-human-review', verified: false },
    ]),
    userObservation: 'Father refuses to provide medical care; sister provides partial support but cannot afford full maintenance',
    officialData: {
      sourceId: 'src-mwpsc-sec4',
      sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2009',
      lastVerified: '2026-01-15T11:00:00.000Z',
    },
    auditHistory: [
      {
        action: 'case_created',
        timestamp: '2026-12-19T09:00:00.000Z',
        actor: 'system',
        details: 'Maintenance tribunal case created',
      },
      {
        action: 'checklist_updated',
        timestamp: '2026-12-19T10:30:00.000Z',
        actor: 'user',
        details: 'Jurisdiction and document checklist items updated',
      },
    ],
  },

  errorStates: {
    staleJurisdiction: {
      id: 'stale-jurisdiction',
      message: 'Jurisdiction data is stale (last verified > 90 days). Review required.',
      severity: 'warning',
      isStale: true,
      lastVerified: '2025-12-01T00:00:00.000Z',
    },

    missingTribunal: {
      id: 'missing-tribunal',
      message: 'No Maintenance Tribunal found for the selected district. Please verify jurisdiction.',
      severity: 'critical',
      uncertainty: 'Tribunal contact information could not be retrieved. Confirm district and state selection.',
    },

    jurisdictionMismatch: {
      id: 'jurisdiction-mismatch',
      message: 'Selected provision applies to National jurisdiction; user circumstance is state-specific.',
      severity: 'high',
      officialJurisdiction: 'National',
      userJurisdiction: 'Andhra Pradesh',
      recommendation: 'Switch to state-specific provisions or National benchmark',
    },

    duplicateRecord: {
      id: 'duplicate-record',
      message: 'Duplicate case record detected. Please verify case ID and merge if appropriate.',
      severity: 'warning',
      originalRecordId: 'SCM-2026-00123',
      duplicateRecordId: 'SCM-2026-00123-v2',
      mergeSuggestion: 'Records share same case ID prefix; consider merging with audit trail.',
    },
  },
};

/**
 * Example: Plain-language user journey walkthrough
 */
export const JourneyWalkthrough = {
  walkthrough: function () {
    return this.STEPS.map((step) => ({
      stepNumber: step.order,
      title: step.title,
      description: step.description,
      accessibility: step.accessibility,
      glossaryEntries: step.glossary.map((g) => `${g.term}: ${g.definition}`),
    }));
  },
};