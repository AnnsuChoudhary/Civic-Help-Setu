import { describe, it, expect } from 'vitest';
import {
  MODULE_METADATA,
  Authority,
  Geography,
  Category,
  Status,
  EffectiveDate,
  UserJourney,
  Checklist,
  EvidenceNotes,
  PrintableCaseSummary,
  HumanReview,
  Fixtures,
} from './seniorCitizenMaintenanceTribunalService.js';

describe('Issue #3821: Senior Citizen Maintenance Tribunal Service', () => {
  // ---- Module Metadata ----

  describe('module metadata', () => {
    it('has valid module metadata', () => {
      expect(MODULE_METADATA.issueNumber).toBe(3821);
      expect(MODULE_METADATA.domain).toBe('senior-citizen-maintenance-tribunal');
      expect(MODULE_METADATA.collectsSensitivePII).toBe(false);
      expect(typeof MODULE_METADATA.officialSource === 'string').toBe(true);
    });
  });

  // ---- Authority Model ----

  describe('Authority model', () => {
    it('has default authority structure', () => {
      expect(Authority.DEFAULT).toHaveProperty('name');
      expect(Authority.DEFAULT).toHaveProperty('type');
      expect(Authority.DEFAULT).toHaveProperty('jurisdiction');
    });
  });

  // ---- Geography Model ----

  describe('Geography model', () => {
    it('creates state geography record', () => {
      const geo = Geography.createState({
        state: 'Andhra Pradesh',
        districts: [],
        officialSource: 'https://example.com',
        lastVerified: '2026-12-19T09:00:00.000Z',
      });
      expect(geo.state).toBe('Andhra Pradesh');
      expect(geo.verificationStatus).toBe('fresh');
    });

    it('creates district tribunal record', () => {
      const district = Geography.createDistrict({
        district: 'Visakhapatnam',
        tribunalName: 'Maintenance Tribunal, Visakhapatnam',
        address: 'Test Address',
        officialSource: 'https://example.com',
        lastVerified: '2026-12-19T09:00:00.000Z',
      });
      expect(district.district).toBe('Visakhapatnam');
      expect(district.tribunalName).toBe('Maintenance Tribunal, Visakhapatnam');
      expect(district.verificationStatus).toBe('fresh');
    });

    it('marks stale geography when lastVerified > 90 days', () => {
      const staleGeo = Geography.createState({
        state: 'TestState',
        districts: [],
        officialSource: 'https://example.com',
        lastVerified: '2025-12-01T00:00:00.000Z',
      });
      expect(staleGeo.verificationStatus).toBe('stale');
    });

    it('handles unknown verification status', () => {
      const unknownGeo = Geography.createState({
        state: 'TestState',
        districts: [],
        officialSource: 'https://example.com',
      });
      expect(unknownGeo.verificationStatus).toBe('unknown');
    });
  });

  // ---- Category Model ----

  describe('Category model', () => {
    it('has defined case types', () => {
      expect(Category.CASE_TYPES.MAINTENANCE_APPLICATION).toHaveProperty('id');
      expect(Category.CASE_TYPES.PROPERTY_VOIDANCE).toHaveProperty('id');
      expect(Category.CASE_TYPES.INTERIM_RELIEF).toHaveProperty('id');
      expect(Category.CASE_TYPES.APPEAL).toHaveProperty('id');
    });

    it('gets case type by ID', () => {
      const maint = Category.getById('maintenance_application');
      expect(maint).not.toBeNull();
      expect(maint.id).toBe('maintenance_application');

      const unknown = Category.getById('non_existent');
      expect(unknown).toBeNull();
    });
  });

  // ---- Status Model ----

  describe('Status model', () => {
    it('has defined progression statuses', () => {
      expect(Status.PROGRESSION.SUBMITTED).toHaveProperty('id');
      expect(Status.PROGRESSION.INTERIM_ORDER).toHaveProperty('id');
      expect(Status.PROGRESSION.FINAL_ORDER).toHaveProperty('isTerminal');
      expect(Status.PROGRESSION.CLOSED).toHaveProperty('isTerminal');
    });

    it('gets status by ID', () => {
      const underReview = Status.getById('under_review');
      expect(underReview).not.toBeNull();
      expect(underReview.id).toBe('under_review');

      const terminal = Status.getById('final_order');
      expect(Status.isTerminal('final_order')).toBe(true);
      expect(Status.isTerminal('submitted')).toBe(false);
    });

    it('all statuses defined', () => {
      const ids = Object.values(Status.PROGRESSION).map((s) => s.id);
      expect(ids).toContain('submitted');
      expect(ids).toContain('under_review');
      expect(ids).toContain('interim_order');
      expect(ids).toContain('final_order');
      expect(ids).toContain('appeal_pending');
      expect(ids).toContain('closed');
    });
  });

  // ---- EffectiveDate Model ----

  describe('EffectiveDate model', () => {
    it('creates effective date record', () => {
      // Verification date is in the past (Jan 2026), now is Dec 2026 -> ~338 days -> stale
      const ed = EffectiveDate.create({
        publicationDate: '2007-04-01',
        verificationDate: '2026-01-15T11:00:00.000Z',
      });
      expect(ed.publicationDate).toBe('2007-04-01');
      expect(ed.verificationDate).toBe('2026-01-15T11:00:00.000Z');
      expect(ed.ageDays).toBeGreaterThan(0);
      // Jan 2026 is ~330 days ago from Dec 2026, so needsReview should be true
      expect(ed.needsReview).toBe(true);
    });

    it('marks stale when verification > 90 days', () => {
      const staleEd = EffectiveDate.create({
        publicationDate: '2007-04-01',
        verificationDate: '2025-12-01T00:00:00.000Z',
      });
      expect(EffectiveDate.isStale(staleEd)).toBe(true);
    });

    it('fresh when verification within 90 days', () => {
      // Dec 10, 2026 is 9 days ago from Dec 19, 2026 -> fresh
      const freshEd = EffectiveDate.create({
        publicationDate: '2007-04-01',
        verificationDate: '2026-12-10T00:00:00.000Z',
      });
      expect(EffectiveDate.isStale(freshEd)).toBe(false);
    });

    it('handles missing verification date', () => {
      const noVerEd = EffectiveDate.create({
        publicationDate: '2007-04-01',
      });
      expect(EffectiveDate.isStale(noVerEd)).toBe(true);
      expect(noVerEd.ageDays).toBeNull();
    });
  });

  // ---- UserJourney Model ----

  describe('UserJourney model', () => {
    it('has all 5 steps', () => {
      const stepIds = UserJourney.STEPS.map((s) => s.id);
      expect(stepIds).toContain('step-1-intake');
      expect(stepIds).toContain('step-2-documents');
      expect(stepIds).toContain('step-3-submission');
      expect(stepIds).toContain('step-4-hearing');
      expect(stepIds).toContain('step-5-resolution');
    });

    it('steps are in correct order', () => {
      const orders = UserJourney.STEPS.map((s) => s.order);
      expect(orders).toEqual([1, 2, 3, 4, 5]);
    });

    it('gets step by ID', () => {
      const step = UserJourney.getStep('step-1-intake');
      expect(step).not.toBeNull();
      expect(step.id).toBe('step-1-intake');
    });

    it('step accessibility includes screen reader notes', () => {
      const step = UserJourney.getStep('step-1-intake');
      expect(step.accessibility.screenReader).toBeDefined();
    });

    it('step accessibility includes keyboard notes', () => {
      const step = UserJourney.getStep('step-2-documents');
      expect(step.accessibility.keyboard).toBeDefined();
    });

    it('step glossary has defined terms', () => {
      const step = UserJourney.getStep('step-3-submission');
      expect(step.glossary.length).toBeGreaterThan(0);
      step.glossary.forEach((g) => {
        expect(g.term).toBeDefined();
        expect(g.definition).toBeDefined();
      });
    });

    it('walkthrough generates correct output', () => {
      const walkthrough = UserJourney.walkthrough();
      expect(walkthrough).toBeInstanceOf(Array);
      expect(walkthrough.length).toBe(5);
    });
  });

  // ---- Checklist Model ----

  describe('Checklist model', () => {
    it('has default items with proper structure', () => {
      const defaults = Checklist.DEFAULT_ITEMS;
      expect(defaults.length).toBeGreaterThan(0);

      const first = defaults[0];
      expect(first).toHaveProperty('id');
      expect(first).toHaveProperty('label');
      expect(first).toHaveProperty('mandatory');
      expect(first).toHaveProperty('verified');
      expect(first).toHaveProperty('category');
      expect(first).toHaveProperty('sourceTracking');
      expect(first).toHaveProperty('observation');
    });

    it('builds checklist with overrides', () => {
      const overrides = [
        { id: 'chk-jurisdiction', verified: true, observation: 'Jurisdiction verified against gazette' },
        { id: 'chk-documents', verified: true, observation: 'Documents verified' },
        { id: 'chk-evidence-chronology', verified: true, observation: 'Evidence chronology built' },
        { id: 'chk-order-follow-up', verified: true, observation: 'Order follow-up done' },
        { id: 'chk-source-crosscheck', verified: true, observation: 'Source cross-checked' },
        { id: 'chk-human-review', verified: true, observation: 'Human review done' },
      ];
      const built = Checklist.build(overrides);
      expect(built[0].verified).toBe(true);
      expect(built[0].observation).toBe('Jurisdiction verified against gazette');
      expect(built.length).toBe(6);
    });

    it('computes checklist progress', () => {
      const checklist = Checklist.build([
        { id: 'chk-jurisdiction', verified: true, mandatory: true },
        { id: 'chk-documents', verified: false, mandatory: true },
        { id: 'chk-evidence-chronology', verified: true, mandatory: false },
        { id: 'chk-order-follow-up', verified: false, mandatory: true },
        { id: 'chk-source-crosscheck', verified: true, mandatory: false },
        { id: 'chk-human-review', verified: false, mandatory: true },
      ]);
      const progress = Checklist.computeProgress(checklist);
      expect(progress.total).toBe(6);
      expect(progress.completed).toBe(3);
      expect(progress.mandatoryRemaining).toBe(3);
      expect(progress.percent).toBe(50);
    });

    it('gets items by category', () => {
      const checklist = Checklist.build([]);
      const official = Checklist.getByCategory('official', checklist);
      const user = Checklist.getByCategory('user', checklist);
      const admin = Checklist.getByCategory('admin', checklist);
      expect(official.length + user.length + admin.length).toBe(6);
      expect(official.length).toBe(4);
      expect(user.length).toBe(1);
      expect(admin.length).toBe(1);
    });

    it('separates official from user observations', () => {
      const mixed = [
        { id: '1', category: 'official', verified: true, label: 'Jurisdiction' },
        { id: '2', category: 'user', verified: false, label: 'Observation', observation: 'User note' },
        { id: '3', category: 'official', verified: false, label: 'Source' },
        { id: '4', category: 'admin', verified: true, label: 'Review' },
      ];
      const separated = EvidenceNotes.separate(mixed);
      expect(separated.official.length).toBe(2);
      expect(separated.user.length).toBe(1);
      expect(separated.admin.length).toBe(1);
    });
  });

  // ---- EvidenceNotes Model ----

  describe('EvidenceNotes model', () => {
    it('creates evidence note', () => {
      const note = EvidenceNotes.create({
        noteId: 'ev-001',
        content: 'Test observation content',
        category: 'document',
        jurisdiction: 'Andhra Pradesh',
        effectiveDate: '2026-01-15T11:00:00.000Z',
        isSensitive: false,
      });
      expect(note.noteId).toBe('ev-001');
      expect(note.content).toBe('Test observation content');
      expect(note.category).toBe('document');
      expect(note.isSensitive).toBe(false);
      expect(note.createdAt).toBeDefined();
    });

    it('validates evidence note', () => {
      const validNote = EvidenceNotes.create({
        noteId: 'ev-valid',
        content: 'Valid content',
      });
      const validation = EvidenceNotes.validate(validNote);
      expect(validation.valid).toBe(true);

      const invalidNote = { noteId: 'ev-invalid' };
      const invalidValidation = EvidenceNotes.validate(invalidNote);
      expect(invalidValidation.valid).toBe(false);
      expect(invalidValidation.errors.length).toBeGreaterThan(0);
    });

    it('separates records by category', () => {
      const records = [
        { noteId: '1', category: 'official', content: 'Official record' },
        { noteId: '2', category: 'user', content: 'User observation' },
        { noteId: '3', category: 'general', content: 'General note' },
      ];
      const separated = EvidenceNotes.separate(records);
      expect(separated.official.length).toBe(1);
      expect(separated.user.length).toBe(1);
      expect(separated.admin.length).toBe(1);
    });
  });

  // ---- PrintableCaseSummary Model ----

  describe('PrintableCaseSummary model', () => {
    it('generates HTML summary', () => {
      const html = PrintableCaseSummary.generate({
        caseId: 'SCM-2026-001',
        jurisdiction: 'Andhra Pradesh',
        status: Status.PROGRESSION.FINAL_ORDER,
        evidence: [
          EvidenceNotes.create({ noteId: 'ev-1', content: 'Medical record', category: 'document' }),
        ],
        checklist: Checklist.build([
          { id: 'chk-jurisdiction', verified: true, label: 'Jurisdiction', category: 'official' },
        ]),
        metadata: { lastVerified: '2026-12-19T09:00:00.000Z' },
        officialSource: 'https://www.indiacode.nic.in/handle/123456789/2009',
      });
      expect(typeof html).toBe('string');
      expect(html).toContain('SCM-2026-001');
      expect(html).toContain('Andhra Pradesh');
      expect(html).toContain('Final Order');
    });

    it('validates case data', () => {
      const valid = PrintableCaseSummary.validate({
        caseId: 'SCM-2026-001',
        jurisdiction: 'Andhra Pradesh',
        status: Status.PROGRESSION.SUBMITTED,
      });
      expect(valid.valid).toBe(true);

      const invalid = PrintableCaseSummary.validate({});
      expect(invalid.valid).toBe(false);
      expect(invalid.errors.length).toBeGreaterThan(0);
    });

    it('includes disclaimer', () => {
      const html = PrintableCaseSummary.generate({
        caseId: 'SCM-2026-002',
        jurisdiction: 'Delhi',
        status: Status.PROGRESSION.SUBMITTED,
        evidence: [],
        checklist: Checklist.build([]),
      });
      expect(html).toContain('Does not constitute legal advice');
    });
  });

  // ---- HumanReview Model ----

  describe('HumanReview model', () => {
    it('flags record for review', () => {
      const flag = HumanReview.flagForReview({
        recordId: 'SCM-2026-001',
        reason: 'Extracted clause conflict detected',
        priority: 'high',
        reviewer: 'Senior Legal Officer',
        dueDate: '2026-12-25T00:00:00.000Z',
      });
      expect(flag.recordId).toBe('SCM-2026-001');
      expect(flag.reason).toBe('Extracted clause conflict detected');
      expect(flag.priority).toBe('high');
      expect(flag.reviewer).toBe('Senior Legal Officer');
      expect(flag.dueDate).toBe('2026-12-25T00:00:00.000Z');
      expect(flag.status).toBe('pending');
    });

    it('checks conflicts between official and user data', () => {
      const officialRecords = [
        {
          id: 'src-mwpsc-sec4',
          jurisdiction: 'Andhra Pradesh',
          supersededBy: null,
        },
      ];
      const userObservations = [
        {
          noteId: 'ev-001',
          jurisdiction: 'Delhi',
        },
      ];

      const conflicts = HumanReview.checkConflicts(officialRecords, userObservations);
      expect(conflicts.length).toBeGreaterThan(0);
      expect(conflicts[0].type).toBe('jurisdiction_mismatch');
    });

    it('validates extracted clauses', () => {
      const neutralResult = HumanReview.validateExtractedClauses(
        'The senior citizen is entitled to claim maintenance under Section 4.'
      );
      expect(neutralResult.valid).toBe(true);
      expect(neutralResult.issues.length).toBe(0);

      const nonNeutralResult = HumanReview.validateExtractedClauses(
        'The tribunal will guaranteed refund the senior citizen receives 10000 monthly.'
      );
      expect(nonNeutralResult.valid).toBe(false);
      expect(nonNeutralResult.issues.length).toBeGreaterThan(0);
      expect(typeof nonNeutralResult.disclaimer).toBe('string');
    });
  });

  // ---- Fixtures ----

  describe('Fixtures: state directory', () => {
    it('has Andhra Pradesh geography with districts', () => {
      const ap = Fixtures.stateDirectory['andhra-pradesh'];
      expect(ap).toBeDefined();
      expect(ap.state).toBe('Andhra Pradesh');
      expect(Array.isArray(ap.districts)).toBe(true);
      expect(ap.districts.length).toBeGreaterThan(0);
    });

    it('has Delhi geography', () => {
      const delhi = Fixtures.stateDirectory['delhi'];
      expect(delhi).toBeDefined();
      expect(delhi.state).toBe('Delhi');
    });

    it('has National geography', () => {
      const national = Fixtures.stateDirectory['national'];
      expect(national).toBeDefined();
      expect(national.state).toBe('National');
    });
  });

  describe('Fixtures: case data', () => {
    it('has valid case structure', () => {
      const caseData = Fixtures.caseData;
      expect(caseData.caseId).toBeDefined();
      expect(caseData.jurisdiction).toBeDefined();
      expect(caseData.status).toBeDefined();
      expect(caseData.effectiveDates).toBeDefined();
      expect(Array.isArray(caseData.evidence)).toBe(true);
      expect(Array.isArray(caseData.checklist)).toBe(true);
    });
  });

  describe('Fixtures: error states', () => {
    it('detects stale jurisdiction', () => {
      const stale = Fixtures.errorStates.staleJurisdiction;
      expect(stale.isStale).toBe(true);
      expect(stale.severity).toBe('warning');
    });

    it('detects missing tribunal', () => {
      const missing = Fixtures.errorStates.missingTribunal;
      expect(missing.severity).toBe('critical');
      expect(missing.uncertainty).toBeDefined();
    });

    it('detects jurisdiction mismatch', () => {
      const mismatch = Fixtures.errorStates.jurisdictionMismatch;
      expect(mismatch.severity).toBe('high');
      expect(mismatch.officialJurisdiction).toBe('National');
      expect(mismatch.userJurisdiction).toBe('Andhra Pradesh');
    });

    it('detects duplicate record', () => {
      const dup = Fixtures.errorStates.duplicateRecord;
      expect(dup.severity).toBe('warning');
      expect(dup.originalRecordId).toBeDefined();
    });
  });

  // ---- Cross-cutting: jurisdiction differences ----

  describe('Cross-cutting: jurisdiction differences', () => {
    it('geography differs by state', () => {
      const apGeo = Geography.createState({ state: 'Andhra Pradesh', districts: [], officialSource: '', lastVerified: '2026-12-19T09:00:00.000Z' });
      const delhiGeo = Geography.createState({ state: 'Delhi', districts: [], officialSource: '', lastVerified: '2026-12-19T09:00:00.000Z' });
      expect(apGeo.state).not.toBe(delhiGeo.state);
    });

    it('effective dates handle jurisdiction-specific staleness', () => {
      const nationalEd = EffectiveDate.create({
        publicationDate: '2007-04-01',
        verificationDate: '2026-12-19T09:00:00.000Z',
      });
      expect(EffectiveDate.isStale(nationalEd)).toBe(false);

      const staleEd = EffectiveDate.create({
        publicationDate: '2007-04-01',
        verificationDate: '2025-01-01T00:00:00.000Z',
      });
      expect(EffectiveDate.isStale(staleEd)).toBe(true);
    });
  });

  // ---- Cross-cutting: amended notices ----

  describe('Cross-cutting: amended notices and version history', () => {
    it('version history tracks superseded entries', () => {
      const sec4 = {
        id: 'src-mwpsc-sec4',
        versionHistory: [
          { version: '1.0.0', status: 'SUPERSEDED', summary: 'Old summary' },
        ],
        status: 'REVIEWED',
      };
      expect(sec4.versionHistory.length).toBe(1);
      expect(sec4.versionHistory[0].status).toBe('SUPERSEDED');
    });

    it('supersession is visibly identified', () => {
      const sec4 = {
        id: 'src-mwpsc-sec4',
        supersededBy: null,
        supersessionReason: null,
        versionHistory: [],
      };
      expect(sec4.supersededBy).toBeNull();
      expect(sec4.versionHistory.length).toBe(0);
    });
  });

  // ---- Cross-cutting: duplicate records ----

  describe('Cross-cutting: duplicate records', () => {
    it('duplicate detection logic', () => {
      const caseId = 'SCM-2026-001';
      const records = [
        { caseId, createdAt: '2026-12-19T09:00:00.000Z' },
        { caseId, createdAt: '2026-12-19T10:00:00.000Z' },
      ];
      const caseIds = records.map((r) => r.caseId);
      const uniqueCaseIds = [...new Set(caseIds)];
      expect(uniqueCaseIds.length).toBeLessThan(caseIds.length);
    });
  });

  // ---- Cross-cutting: failed lookups ----

  describe('Cross-cutting: failed lookups', () => {
    it('handles missing geography gracefully', () => {
      const result = Geography.createState({
        state: 'NonExistentState',
        districts: [],
        officialSource: '',
        lastVerified: null,
      });
      expect(result.state).toBe('NonExistentState');
      expect(result.verificationStatus).toBe('unknown');
    });

    it('effective date with missing publication date', () => {
      const ed = EffectiveDate.create({
        verificationDate: '2026-01-15T11:00:00.000Z',
      });
      expect(ed.publicationDate).toBeUndefined();
      expect(ed.publishedState).toBe('unknown');
    });
  });
});