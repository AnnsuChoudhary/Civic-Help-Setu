import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setCurrentActor, PermissionDeniedError } from './accessControl.js';
import {
  DEFAULT_POND_REFERENCE_DATE,
  INITIAL_PUBLIC_RECORDS,
  ORIGIN_TYPES,
  buildEvidenceChronology,
  buildPrintableSummary,
  computeChecklistProgress,
  createEmptyPondDraft,
  createPondGovernanceEngine,
  detectDuplicateRecords,
  detectForbiddenPondPII,
  detectSensitiveLocationExposure,
  evaluateRecordFreshness,
  getJurisdictionChecklist,
  groupRecordsByJurisdiction,
  isDuplicateObservation,
  migratePondDraftState,
  redactPondText,
  validateObservationInput,
  validateOfficialSourceUrl,
  validatePublicRecord,
} from './communityPondEncroachmentService.js';

const CITIZEN = { id: 'cit-1', role: 'citizen', username: 'Resident Test' };
const ADMIN = { id: 'adm-1', role: 'admin', username: 'Editorial Admin' };

beforeEach(() => setCurrentActor(null));
afterEach(() => setCurrentActor(null));

describe('communityPondEncroachmentService', () => {
  it('validates official source URLs and rejects unsafe schemes, shorteners, and IP literals', () => {
    expect(validateOfficialSourceUrl('https://jalshakti-dowr.gov.in/').valid).toBe(true);
    expect(validateOfficialSourceUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateOfficialSourceUrl('https://bit.ly/fake-notice').valid).toBe(false);
    expect(validateOfficialSourceUrl('http://127.0.0.1/local').valid).toBe(false);
    expect(validateOfficialSourceUrl('').valid).toBe(false);
  });

  it('detects and redacts PII, credentials, OTP literals, and exact GPS coordinates', () => {
    expect(detectForbiddenPondPII({ note: 'Aadhaar 2345 6789 0123' }).clean).toBe(false);
    expect(detectForbiddenPondPII({ note: 'Contact 9876543210 or test@example.org' }).clean).toBe(false);
    expect(detectForbiddenPondPII({ otp: '123456' }).clean).toBe(false);
    expect(detectForbiddenPondPII({ note: 'OTP: 482910' }).clean).toBe(false);
    expect(detectSensitiveLocationExposure({ note: 'Pin 19.0760, 72.8777' }).exposed).toBe(true);
    expect(detectSensitiveLocationExposure({ lat: 19.07, lng: 72.87 }).exposed).toBe(true);

    const redacted = redactPondText('Call 9876543210 at 19.0760, 72.8777 OTP 123456 email a@b.com');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('19.0760');
    expect(redacted).not.toContain('123456');
    expect(redacted).not.toContain('a@b.com');
  });

  it('evaluates freshness accurately across verified, stale, expired, conflicting, unavailable, superseded, and incomplete records', () => {
    const verified = evaluateRecordFreshness(
      {
        issuingAuthority: 'CPCB',
        jurisdictionTier: 'agency',
        sourceUrl: 'https://cpcb.nic.in/',
        effectiveDate: '2026-01-01',
        lastVerifiedAt: '2026-12-10',
        verificationStatus: 'verified',
      },
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(verified.status).toBe('verified');
    expect(verified.needsReview).toBe(false);

    const stale = evaluateRecordFreshness(
      {
        issuingAuthority: 'Ministry of Jal Shakti',
        jurisdictionTier: 'national',
        sourceUrl: 'https://jalshakti-dowr.gov.in/',
        effectiveDate: '2025-01-01',
        lastVerifiedAt: '2026-08-01',
        verificationStatus: 'verified',
      },
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(stale.status).toBe('stale');
    expect(stale.needsReview).toBe(true);

    const expired = evaluateRecordFreshness(
      {
        issuingAuthority: 'ULB',
        jurisdictionTier: 'municipal',
        sourceUrl: 'https://pgportal.gov.in/',
        effectiveDate: '2025-01-01',
        effectiveEndDate: '2025-12-31',
        lastVerifiedAt: '2026-12-01',
        verificationStatus: 'verified',
      },
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(expired.status).toBe('expired');

    const incomplete = evaluateRecordFreshness({ title: 'Missing fields' }, DEFAULT_POND_REFERENCE_DATE);
    expect(incomplete.status).toBe('incomplete');

    const conflicting = evaluateRecordFreshness(
      INITIAL_PUBLIC_RECORDS.find((r) => r.recordId === 'rec-dist-revenue-template'),
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(conflicting.status).toBe('conflicting');

    const unavailable = evaluateRecordFreshness(
      INITIAL_PUBLIC_RECORDS.find((r) => r.recordId === 'rec-mun-unavailable-doc'),
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(unavailable.status).toBe('unavailable');

    const superseded = evaluateRecordFreshness(
      INITIAL_PUBLIC_RECORDS.find((r) => r.recordId === 'rec-st-superseded-notice'),
      DEFAULT_POND_REFERENCE_DATE
    );
    expect(superseded.status).toBe('superseded');
  });

  it('validates public record inputs and blocks invalid dates, PII, and guaranteed outcomes', () => {
    const invalid = validatePublicRecord({
      title: 'Bad',
      issuingAuthority: '',
      jurisdictionTier: 'unknown',
      sourceUrl: 'javascript:evil()',
      effectiveDate: '2026-12-20',
      effectiveEndDate: '2026-12-01',
      lastVerifiedAt: '2027-01-01',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(5);

    const legalClaim = validatePublicRecord({
      title: 'Pond Restoration Guarantee Notice',
      issuingAuthority: 'Municipal Cell',
      jurisdictionTier: 'municipal',
      jurisdictionLabel: 'Ward 5',
      recordType: 'notice',
      sourceUrl: 'https://jalshakti-dowr.gov.in/',
      effectiveDate: '2026-11-01',
      summary: 'This filing gives guaranteed removal and the pond is safe to drink.',
    });
    expect(legalClaim.valid).toBe(false);
    expect(legalClaim.errors.join(' ')).toContain('guaranteed');

    const valid = validatePublicRecord({
      title: 'Ward 9 Pond Boundary Notice',
      issuingAuthority: 'Municipal Lakes Cell',
      jurisdictionTier: 'municipal',
      jurisdictionLabel: 'Ward 9 (Demo)',
      recordType: 'notice',
      sourceUrl: 'https://jalshakti-dowr.gov.in/',
      effectiveDate: '2026-11-01',
      lastVerifiedAt: '',
      summary: 'Published boundary notice summary.',
    });
    expect(valid.valid).toBe(true);
    expect(valid.sanitized.verificationStatus).toBe('incomplete');
    expect(valid.warnings.length).toBe(1);
  });

  it('detects duplicate public records and duplicate observations', () => {
    const refDup = detectDuplicateRecords(INITIAL_PUBLIC_RECORDS, {
      referenceCode: 'NAT-CPGRAMS-REF',
      title: 'Different Title',
      issuingAuthority: 'DARPG',
      jurisdictionTier: 'national',
      sourceUrl: 'https://pgportal.gov.in/',
    });
    expect(refDup.hasDuplicates).toBe(true);
    expect(refDup.duplicates[0].reason).toBe('matching_reference_code');

    const titleDup = detectDuplicateRecords(INITIAL_PUBLIC_RECORDS, {
      title: 'CPGRAMS Centralised Public Grievance Redress and Monitoring System',
      issuingAuthority: 'Department of Administrative Reforms and Public Grievances',
      jurisdictionTier: 'national',
      sourceUrl: 'https://pgportal.gov.in/',
    });
    expect(titleDup.hasDuplicates).toBe(true);

    expect(
      isDuplicateObservation(
        [{ observedDate: '2026-12-14', category: 'inlet_blockage', note: 'Construction debris blocking north storm water inlet channel.' }],
        { observedDate: '2026-12-14', category: 'inlet_blockage', note: 'Construction debris blocking north storm water inlet channel.' }
      )
    ).toBe(true);
  });

  it('strictly separates records and checklists by jurisdiction boundary', () => {
    const grouped = groupRecordsByJurisdiction(INITIAL_PUBLIC_RECORDS, DEFAULT_POND_REFERENCE_DATE);
    expect(grouped.national.records.every((r) => r.jurisdictionTier === 'national')).toBe(true);
    expect(grouped.municipal.records.every((r) => r.jurisdictionTier === 'municipal')).toBe(true);

    const munChecklist = getJurisdictionChecklist('municipal');
    const distChecklist = getJurisdictionChecklist('district');
    expect(munChecklist.every((i) => i.jurisdictionTier === 'municipal')).toBe(true);
    expect(distChecklist.every((i) => i.jurisdictionTier === 'district')).toBe(true);
    expect(getJurisdictionChecklist('invalid')).toEqual([]);

    const progress = computeChecklistProgress('municipal', { [munChecklist[0].id]: true });
    expect(progress.totalCompleted).toBe(1);
    expect(progress.requiredCompleted).toBe(1);
  });

  it('validates user observations and keeps them distinctly tagged from official records', () => {
    const badObs = validateObservationInput({
      observedDate: '2027-01-01',
      category: 'waste_dumping',
      jurisdictionTier: 'municipal',
      note: 'Too short',
    });
    expect(badObs.valid).toBe(false);

    const piiObs = validateObservationInput({
      observedDate: '2026-12-15',
      category: 'waste_dumping',
      jurisdictionTier: 'municipal',
      note: 'Saw debris dumped by resident phone 9876543210 near gate.',
    });
    expect(piiObs.valid).toBe(false);

    const goodObs = validateObservationInput({
      observedDate: '2026-12-15',
      category: 'waste_dumping',
      jurisdictionTier: 'municipal',
      generalLocation: 'Sample Ward 14',
      note: 'Observed fresh concrete rubble near the south edge of the pond.',
    });
    expect(goodObs.valid).toBe(true);
    expect(goodObs.sanitized.origin).toBe(ORIGIN_TYPES.USER_NOTE);

    const timeline = buildEvidenceChronology(
      [{ ...goodObs.sanitized, observationId: 'obs-1' }],
      [INITIAL_PUBLIC_RECORDS.find((r) => r.recordId === 'rec-mun-pond-maintenance')]
    );
    expect(timeline.some((i) => i.origin === ORIGIN_TYPES.USER_NOTE)).toBe(true);
    expect(timeline.some((i) => i.origin === ORIGIN_TYPES.OFFICIAL_RECORD)).toBe(true);
  });

  it('builds a redacted printable summary with explicit non-official disclaimer', () => {
    const draft = createEmptyPondDraft();
    draft.selectedJurisdiction = 'municipal';
    draft.pondLabel = 'Ward 14 Pond 9876543210';
    draft.observations = [
      {
        observationId: 'obs-x',
        observedDate: '2026-12-10',
        category: 'inlet_blockage',
        jurisdictionTier: 'municipal',
        generalLocation: '19.0760, 72.8777',
        note: 'Blocked channel reported; email person@example.org',
        evidenceRef: 'photo-01',
        origin: ORIGIN_TYPES.USER_NOTE,
      },
    ];
    const summary = buildPrintableSummary(draft, INITIAL_PUBLIC_RECORDS, DEFAULT_POND_REFERENCE_DATE);
    expect(summary).toContain('NOT an official government filing');
    expect(summary).toContain('USER-ENTERED DATED OBSERVATIONS (NOT OFFICIAL STATUS)');
    expect(summary).not.toContain('9876543210');
    expect(summary).not.toContain('19.0760');
    expect(summary).not.toContain('person@example.org');
  });

  it('enforces RBAC permissions and preserves append-only version and audit history', () => {
    const engine = createPondGovernanceEngine({ initialRecords: INITIAL_PUBLIC_RECORDS });

    // Anonymous cannot submit drafts, review, or read audit log
    expect(() => engine.submitRecordDraft({})).toThrow(PermissionDeniedError);
    expect(() => engine.reviewRecord('rec-nat-cpgrams', { action: 'approve', reviewerNote: 'ok checked' })).toThrow(
      PermissionDeniedError
    );
    expect(() => engine.getAuditLog()).toThrow(PermissionDeniedError);

    // Citizen can submit drafts and flag issues, but cannot approve or read audit log
    setCurrentActor(CITIZEN);
    const created = engine.submitRecordDraft({
      title: 'Municipal Lake Desilting Work Order 2026',
      issuingAuthority: 'City Lakes Engineering Division',
      jurisdictionTier: 'municipal',
      jurisdictionLabel: 'Zone 4 (Demo)',
      recordType: 'restoration_plan',
      referenceCode: 'ZONE4-DESILT-2026',
      sourceUrl: 'https://jalshakti-dowr.gov.in/',
      effectiveDate: '2026-12-01',
      lastVerifiedAt: '2026-12-10',
      summary: 'Published illustrative work order.',
    });
    expect(created.ok).toBe(true);
    expect(created.record.reviewStatus).toBe('pending_review');
    expect(created.record.verificationStatus).toBe('unverified');

    const flagRes = engine.flagRecordIssue('rec-nat-jalshakti', {
      issueType: 'stale',
      note: 'Portal circular appears updated since August 2026.',
    });
    expect(flagRes.ok).toBe(true);
    expect(() => engine.reviewRecord(created.record.recordId, { action: 'approve', reviewerNote: 'Attempt self approve' })).toThrow(
      PermissionDeniedError
    );
    expect(() => engine.getAuditLog()).toThrow(PermissionDeniedError);

    // Admin can review and inspect intact audit log; version history grows instead of overwriting
    setCurrentActor(ADMIN);
    const shortNoteFail = engine.reviewRecord(created.record.recordId, { action: 'approve', reviewerNote: 'short' });
    expect(shortNoteFail.ok).toBe(false);

    const approved = engine.reviewRecord(created.record.recordId, {
      action: 'approve',
      reviewerNote: 'Verified against published municipal portal record.',
    });
    expect(approved.ok).toBe(true);
    expect(approved.record.version).toBe(2);
    expect(approved.record.versionHistory).toHaveLength(2);

    const audit = engine.getAuditLog();
    expect(audit.length).toBe(3);
    expect(engine.verifyAuditLogIntegrity().intact).toBe(true);
  });

  it('migrates partial legacy draft objects safely', () => {
    const migrated = migratePondDraftState({
      selectedJurisdiction: 'bad-tier',
      checklistState: { 'mun-01': true, bad: 'nope' },
      observations: [{ observedDate: '2026-12-01', category: 'inlet_blockage', note: '<b>Test</b> observation.' }],
    });
    expect(migrated.selectedJurisdiction).toBe('municipal');
    expect(migrated.checklistState).toEqual({ 'mun-01': true });
    expect(migrated.observations[0].note).toBe('Test observation.');
    expect(migrated.observations[0].origin).toBe(ORIGIN_TYPES.USER_NOTE);
  });
});
