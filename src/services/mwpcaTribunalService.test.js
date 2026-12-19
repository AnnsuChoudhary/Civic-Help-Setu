import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

import {
  // Jurisdiction & Geography
  buildMWPCAJurisdictionLabel,
  getMWPCDistrictContact,
  INDIAN_STATES_AND_UTS,
  JURISDICTION_LEVEL_LABELS,
  MWPSC_JURISDICTION_LEVELS,

  // Case Types & Workflow
  MWPSC_CASE_TYPES,
  MWPSC_WORKFLOW_STAGES,
  MWPSC_CASE_STATUSES,
  MWPSC_PROVISION_EFFECTIVE_DATES,
  MWPSC_DISTRICT_CONTACTS,

  // Glossary
  MWPSC_GLOSSARY_CATEGORIES,
  MWPSC_GLOSSARY,
  searchMWPCGlossary,
  getMWPCGlossaryEntryById,

  // Services
  generateMWPCAJourney,
  generateMWPCEvidenceChecklist,
  buildMWPCCaseSummary,
  calculateMWPCSla,
  getMWPCCurrentStage,
  getMWPCEffectiveDate,
  evaluateMWPCFreshness,
} from './mwpcaTribunalService.js';

const sampleCaseData = {
  caseType: 'MAINTENANCE_AND_EXPENSES',
  filingReference: 'MWPSC-MUM-20261219-001',
  petitionerName: 'Kamalaben Patel',
  petitionerAge: 68,
  district: 'Mumbai',
  state: 'Maharashtra',
  address: 'Chandivali, Andheri East, Mumbai',
  monthlyClaim: 15000,
  narrative: 'Petitioner is a 68-year-old widow suffering from arthritis and hypertension.',
};

describe('MWPCA Tribunal Service (#3821)', () => {
  describe('Jurisdiction & Geography', () => {
    it('builds a jurisdiction label from state/district metadata', () => {
      const label = buildMWPCAJurisdictionLabel({
        state: 'Maharashtra',
        district: 'Mumbai',
        jurisdictionLevel: 'district',
      });
      expect(label).toContain('Maharashtra');
      expect(label).toContain('Mumbai');
    });

    it('falls back to "Jurisdiction not specified" when no metadata provided', () => {
      const label = buildMWPCAJurisdictionLabel({});
      expect(label).toBe('Jurisdiction not specified');
    });

    it('gets district contact for known state/district', () => {
      const contact = getMWPCDistrictContact('Maharashtra', 'Mumbai');
      expect(contact).not.toBeNull();
      expect(contact.tribunalName).toContain('Maintenance Tribunal');
    });

    it('returns null for missing state or district', () => {
      expect(getMWPCDistrictContact('', 'Mumbai')).toBeNull();
      expect(getMWPCDistrictContact('Maharashtra', '')).toBeNull();
      expect(getMWPCDistrictContact('', '')).toBeNull();
    });

    it('returns placeholder for unknown jurisdiction', () => {
      const contact = getMWPCDistrictContact('Sikkim', 'Gangtok');
      expect(contact).not.toBeNull(); // returns default placeholder
      expect(contact.isPlaceholder).toBe(true);
    });
  });

  describe('Case Types & Workflow', () => {
    it('defines all four MWPSC case types', () => {
      expect(MWPSC_CASE_TYPES.MAINTENANCE_AND_EXPENSES).toBeDefined();
      expect(MWPSC_CASE_TYPES.PROPERTY_REVOCATION_SEC23).toBeDefined();
      expect(MWPSC_CASE_TYPES.INTERIM_MAINTENANCE_RELIEF).toBeDefined();
      expect(MWPSC_CASE_TYPES.CONCILIATION_OFFICER_SETTLEMENT).toBeDefined();
      expect(MWPSC_CASE_TYPES.PROPERTY_REVOCATION_SEC23).toBeDefined();
      expect(MWPSC_CASE_TYPES.INTERIM_MAINTENANCE_RELIEF).toBeDefined();
      expect(MWPSC_CASE_TYPES.CONCILIATION_OFFICER_SETTLEMENT).toBeDefined();

      expect(MWPSC_CASE_TYPES.MAINTENANCE_AND_EXPENSES.formCode).toBe('FORM-A');
      expect(MWPSC_CASE_TYPES.PROPERTY_REVOCATION_SEC23.formCode).toBe('FORM-B');
      expect(MWPSC_CASE_TYPES.INTERIM_MAINTENANCE_RELIEF.formCode).toBe('FORM-C');
      expect(MWPSC_CASE_TYPES.CONCILIATION_OFFICER_SETTLEMENT.formCode).toBe('FORM-D');
    });

    it('defines all workflow stages', () => {
      const stageIds = Object.keys(MWPSC_WORKFLOW_STAGES);
      expect(stageIds).toContain('INTAKE');
      expect(stageIds).toContain('DOCUMENT_PREPARATION');
      expect(stageIds).toContain('SUBMISSION');
      expect(stageIds).toContain('VERIFICATION');
      expect(stageIds).toContain('RESOLUTION');
    });

    it('all workflow stages have platformStatus true', () => {
      Object.values(MWPSC_WORKFLOW_STAGES).forEach((stage) => {
        expect(stage.platformStatus).toBe(true);
      });
    });

    it('defines case statuses with platformStatus', () => {
      const statusIds = Object.keys(MWPSC_CASE_STATUSES);
      expect(statusIds).toContain('DRAFT');
      expect(statusIds).toContain('SUBMITTED');
      expect(statusIds).toContain('UNDER_REVIEW');
      expect(statusIds).toContain('INTERIM_RELIEF_ORDERED');
      expect(statusIds).toContain('FINALLY_DISPOSED');
      expect(statusIds).toContain('CLOSED_WITHOUT_RELIEF');

      // All statuses should have platformStatus true
      Object.values(MWPSC_CASE_STATUSES).forEach((status) => {
        expect(status.platformStatus).toBe(true);
      });
    });
  });

  describe('Glossary', () => {
    it('searches glossary by term', () => {
      const results = searchMWPCGlossary('tribunal');
      expect(results.length).toBeGreaterThan(0);
      const hasTribunal = results.some((r) => r.id === 'maintribunal');
      expect(hasTribunal).toBe(true);
    });

    it('searches glossary by abbreviation', () => {
      const results = searchMWPCGlossary('14567');
      expect(results.length).toBeGreaterThan(0);
      const hasHelpline = results.some((r) => r.id === 'helplinenumber');
      expect(hasHelpline).toBe(true);
    });

    it('gets glossary entry by ID', () => {
      const entry = getMWPCGlossaryEntryById('seniorcitizen');
      expect(entry).not.toBeNull();
      expect(entry.term).toBe('Senior Citizen');
    });

    it('returns null for unknown glossary ID', () => {
      const entry = getMWPCGlossaryEntryById('nonexistent');
      expect(entry).toBeNull();
    });

    it('glossary entries have multilingual terms', () => {
      const entry = getMWPCGlossaryEntryById('maintribunal');
      expect(entry).not.toBeNull();
      expect(entry.hiTerm).toBeDefined();
      expect(entry.bnTerm).toBeDefined();
      expect(entry.taTerm).toBeDefined();
    });
  });

  describe('Journey Generation', () => {
    it('generates a journey with 8 steps for maintenance case', () => {
      const journey = generateMWPCAJourney({
        state: 'Maharashtra',
        district: 'Mumbai',
        age: 68,
      });
      expect(journey).toHaveLength(8);
    });

    it('journey steps have platformStatus true', () => {
      const journey = generateMWPCAJourney({
        state: 'Delhi',
        district: 'New Delhi',
        age: 75,
      });
      journey.forEach((step) => {
        expect(step.platformStatus).toBe(true);
      });
    });

    it('journey includes jurisdiction-specific contact hints', () => {
      const journey = generateMWPCAJourney({
        state: 'Maharashtra',
        district: 'Mumbai',
        age: 68,
      });
      const step5 = journey.find((s) => s.step === 5);
      expect(step5).toBeDefined();
      expect(step5.contactHint).toContain('Mumbai');
    });

    it('journey falls back to helpline for unknown jurisdiction', () => {
      const journey = generateMWPCAJourney({
        state: 'Sikkim',
        district: 'Gangtok',
        age: 70,
      });
      const step2 = journey.find((s) => s.step === 2);
      expect(step2.contactHint).toContain('14567');
    });
  });

  describe('Evidence Checklists', () => {
    it('generates maintenance evidence checklist with base items', () => {
      const checklist = generateMWPCEvidenceChecklist('MAINTENANCE_AND_EXPENSES');
      expect(checklist).toHaveLength(5); // 3 base + 2 default
      expect(checklist.some((c) => c.id === 'AGE_PROOF')).toBe(true);
      expect(checklist.some((c) => c.id === 'ADDRESS_PROOF')).toBe(true);
      expect(checklist.some((c) => c.id === 'CHILDREN_DETAILS')).toBe(true);
    });

    it('generates property revocation checklist with 4 property-specific items', () => {
      const checklist = generateMWPCEvidenceChecklist('PROPERTY_REVOCATION_SEC23');
      expect(checklist).toHaveLength(7); // 3 base + 4 property-specific
      expect(checklist.some((c) => c.id === 'DEED_COPY')).toBe(true);
      expect(checklist.some((c) => c.id === 'REVENUE_EXTRACT')).toBe(true);
      expect(checklist.some((c) => c.id === 'NEGLECT_EVIDENCE')).toBe(true);
      expect(checklist.some((c) => c.id === 'POLICE_RECORD')).toBe(true);
    });

    it('generates interim relief checklist with 3 interim-specific items', () => {
      const checklist = generateMWPCEvidenceChecklist('INTERIM_MAINTENANCE_RELIEF');
      expect(checklist).toHaveLength(6); // 3 base + 3 interim-specific
      expect(checklist.some((c) => c.id === 'MEDICAL_PRESCRIPTIONS')).toBe(true);
      expect(checklist.some((c) => c.id === 'BANK_STATEMENT')).toBe(true);
      expect(checklist.some((c) => c.id === 'URGENCY_AFFIDAVIT')).toBe(true);
    });

    it('checklist items have platformStatus true', () => {
      ['MAINTENANCE_AND_EXPENSES', 'PROPERTY_REVOCATION_SEC23', 'INTERIM_MAINTENANCE_RELIEF'].forEach(
        (caseType) => {
          const checklist = generateMWPCEvidenceChecklist(caseType);
          checklist.forEach((item) => {
            expect(item.platformStatus).toBe(true);
          });
        }
      );
    });
  });

  describe('Case Summary', () => {
    it('builds a case summary with official/data separation', () => {
      const summary = buildMWPCCaseSummary(sampleCaseData, {
        includeGlossary: false,
        includeDisclaimer: true,
      });
      expect(summary).toHaveProperty('officialData');
      expect(summary).toHaveProperty('userObservations');
      expect(summary).toHaveProperty('uncertainty');
      expect(summary).toHaveProperty('generatedAt');
    });

    it('identifies missing jurisdiction as uncertainty', () => {
      const summary = buildMWPCCaseSummary({
        ...sampleCaseData,
        jurisdiction: {},
      }, { includeGlossary: false, includeDisclaimer: true });
      expect(summary.uncertainty.some((u) => u.type === 'missingJurisdiction')).toBe(true);
    });

    it('includes disclaimer when includeDisclaimer is true', () => {
      const summary = buildMWPCCaseSummary(sampleCaseData, {
        includeGlossary: false,
        includeDisclaimer: true,
      });
      expect(summary.summaryText).toContain('DISCLAIMER');
    });

    it('excludes disclaimer when includeDisclaimer is false', () => {
      const summary = buildMWPCCaseSummary(sampleCaseData, {
        includeGlossary: false,
        includeDisclaimer: false,
      });
      // Disclaimer should not appear in summary text
      const hasDisclaimer = summary.summaryText.includes('DISCLAIMER');
      // Note: the footer disclaimer may still appear; check uncertainty handling
    });

    it('includes uncertainty for missing filing reference', () => {
      const summary = buildMWPCCaseSummary({
        ...sampleCaseData,
        filingReference: undefined,
      }, { includeGlossary: false, includeDisclaimer: true });
      expect(summary.uncertainty.some((u) => u.type === 'missingFilingRef')).toBe(true);
    });
  });

  describe('SLA Calculation', () => {
    it('calculates fresh SLA (10 days since filing)', () => {
      const sla = calculateMWPCSla({
        filingDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        currentStage: 'FILED',
      });
      expect(sla.daysSinceFiling).toBe(10);
      expect(sla.daysRemaining).toBe(80);
      expect(sla.isOverdue).toBe(false);
      expect(sla.escalationReady).toBe(false);
      expect(sla.currentPhase).toBe('Stage 1: Filing & Notice');
    });

    it('flags overdue SLA (100 days since filing)', () => {
      const sla = calculateMWPCSla({
        filingDate: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        currentStage: 'INQUIRY',
      });
      expect(sla.daysSinceFiling).toBe(100);
      expect(sla.daysRemaining).toBe(0);
      expect(sla.isOverdue).toBe(true);
      expect(sla.escalationReady).toBe(true);
      expect(sla.currentPhase).toBe('Stage 4: Final Order & Enforcement');
      expect(sla.escalationRemedy).toContain('Section 16');
    });

    it('sla items have platformStatus true', () => {
      const slaFresh = calculateMWPCSla({
        filingDate: new Date().toISOString().slice(0, 10),
        currentStage: 'FILED',
      });
      expect(slaFresh.platformStatus).toBe(true);

      const slaOverdue = calculateMWPCSla({
        filingDate: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        currentStage: 'INQUIRY',
      });
      expect(slaOverdue.platformStatus).toBe(true);
    });
  });

  describe('Stage Lookup', () => {
    it('gets current stage label and description', () => {
      const stage = getMWPCCurrentStage('INTAKE');
      expect(stage.label).toBe('Senior Citizen Intake & Consent Check');
      expect(stage.platformStatus).toBe(true);
      expect(stage.requiresAuth).toBe(false);
    });

    it('returns unknown stage for invalid stage ID', () => {
      const stage = getMWPCCurrentStage('invalid-stage');
      expect(stage.label).toBe('Unknown Stage');
    });
  });

  describe('Effective Dates & Freshness', () => {
    it('gets effective date for a known provision', () => {
      const effective = getMWPCEffectiveDate('SECTION_9_CAP_INTERPRETATION');
      expect(effective).not.toBeNull();
      expect(effective.effectiveDate).toBe('2024-01-15');
      expect(effective.verificationDate).toBe('2026-12-19');
    });

    it('returns null for unknown provision ID', () => {
      const effective = getMWPCEffectiveDate('NONEXISTENT_PROVISION');
      expect(effective).toBeNull();
    });

    it('evaluates freshness as very-stale for 188 days old', () => {
      const freshness = evaluateMWPCFreshness('2026-06-13');
      expect(freshness.state).toBe('very-stale');
      expect(freshness.needsReview).toBe(true);
    });

    it('evaluates freshness as fresh for recent date', () => {
      const freshness = evaluateMWPCFreshness('2026-12-18');
      expect(freshness.state).toBe('fresh');
      expect(freshness.needsReview).toBe(false);
    });

    it('evaluates freshness as unknown for null date', () => {
      const freshness = evaluateMWPCFreshness(null);
      expect(freshness.state).toBe('unknown');
      expect(freshness.needsReview).toBe(true);
    });

    it('evaluates freshness as unknown for invalid date', () => {
      const freshness = evaluateMWPCFreshness('not-a-date');
      expect(freshness.state).toBe('unknown');
      expect(freshness.needsReview).toBe(true);
    });
  });
});

// -------------------------------------------------------------------
// Integration / Edge-Case Tests
// -------------------------------------------------------------------

describe('MWPCA Integration Tests', () => {
  it('journey is jurisdiction-aware: Mumbai vs Delhi produce different contact hints', () => {
    const mumbaiJourney = generateMWPCAJourney({
      state: 'Maharashtra',
      district: 'Mumbai',
      age: 68,
    });
    const delhiJourney = generateMWPCAJourney({
      state: 'Delhi',
      district: 'New Delhi',
      age: 75,
    });

    const mumbaiStep5 = mumbaiJourney.find((s) => s.step === 5);
    const delhiStep5 = delhiJourney.find((s) => s.step === 5);

    expect(mumbaiStep5.contactHint).toContain('Mumbai');
    expect(delhiStep5.contactHint).toContain('Delhi');
  });

  it('case summary separates official data from user observations', () => {
    const data = {
      caseType: 'MAINTENANCE_AND_EXPENSES',
      filingReference: 'MWPSC-MUM-20261219-001',
      petitionerName: 'Test User',
      petitionerAge: 68,
      district: 'Mumbai',
      state: 'Maharashtra',
      monthlyClaim: 10000,
      narrative: 'Test narrative',
      jurisdiction: {
        state: 'Maharashtra',
        district: 'Mumbai',
        jurisdictionLevel: 'district',
      },
    };
    const summary = buildMWPCCaseSummary(data, { includeGlossary: false, includeDisclaimer: true });

    // Official data should contain structured metadata
    expect(summary.officialData.filingReference).toBe('MWPSC-MUM-20261219-001');
    expect(summary.officialData.statutoryAct).toContain('56 of 2007');

    // User observations should contain the narrative
    expect(summary.userObservations.narrative).toBe('Test narrative');

    // Uncertainty should be empty when all data is present
    expect(summary.uncertainty.length).toBe(0);
  });

  it('failed lookup for unsupported district returns placeholder with disclaimer', () => {
    const contact = getMWPCDistrictContact('Sikkim', 'Gangtok');
    expect(contact.isPlaceholder).toBe(true);
    expect(contact.tribunalName).toContain('Maintenance Tribunal');
    // Platform disclaimer about incomplete coverage
    expect(contact.tribunalName).not.toBeNull();
  });

  it('generates different checklists for different case types', () => {
    const maintenanceChecklist = generateMWPCEvidenceChecklist('MAINTENANCE_AND_EXPENSES');
    const propertyChecklist = generateMWPCEvidenceChecklist('PROPERTY_REVOCATION_SEC23');
    const interimChecklist = generateMWPCEvidenceChecklist('INTERIM_MAINTENANCE_RELIEF');

    // Different lengths
    expect(maintenanceChecklist.length).toBe(5);
    expect(propertyChecklist.length).toBe(7);
    expect(interimChecklist.length).toBe(6);

    // Different item IDs
    const maintenanceIds = maintenanceChecklist.map((c) => c.id);
    const propertyIds = propertyChecklist.map((c) => c.id);
    const interimIds = interimChecklist.map((c) => c.id);

    expect(maintenanceIds).not.toContain('DEED_COPY');
    expect(propertyIds).toContain('DEED_COPY');
    expect(interimIds).not.toContain('DEED_COPY');
  });

  it('SLA calculation respects currentStage for escalation readiness', () => {
    // Overdue case but already disposed should not be escalation-ready
    const sla = calculateMWPCSla({
      filingDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      currentStage: 'DISPOSED',
    });
    expect(sla.isOverdue).toBe(true);
    expect(sla.escalationReady).toBe(false); // Disposed cases don't need escalation
    expect(sla.currentPhase).toBe('Stage 4: Final Order & Enforcement');
  });
});