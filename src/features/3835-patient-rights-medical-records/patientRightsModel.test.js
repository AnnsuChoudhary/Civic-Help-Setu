import { describe, expect, it } from 'vitest';
import {
  NON_CLINICAL_NOTICE,
  NON_GUARANTEE_NOTICE,
  WORKFLOW_SCHEMA_VERSION,
  buildAuditableCorrectionLedger,
  buildPatientReportSummary,
  buildPatientRightsSnapshot,
  buildPrintablePatientRequestSummary,
  createEvidenceIndexEntry,
  detectClinicalOrLegalAdvicePrompt,
  detectDuplicateAuthorityOrServiceRecords,
  detectEvidenceIndexDuplicates,
  evaluatePatientRequestWorkflow,
  evaluateSourceStatus,
  isOfficialPatientRightsUrl,
  isRealDate,
  partitionRecordsWithEdgeCases,
  scanSensitivePatientInput,
  validateAuthorityRecord,
  validateWorkflowService,
} from './patientRightsModel.js';
import {
  DOCUMENT_CHECKLISTS,
  EDGE_CASE_FIXTURES,
  FIXTURE_REFERENCE_NOW,
  PATIENT_RIGHTS_AUTHORITIES,
  PATIENT_WORKFLOW_SERVICES,
} from './__fixtures__/patientRightsFixtures.js';
import {
  PATIENT_RIGHTS_STORAGE_KEY,
  createInitialWorkflowProgress,
  deletePatientRightsProgress,
  exportPatientRightsDraftJson,
  importPatientRightsDraftJson,
  readPatientRightsProgress,
  savePatientRightsProgress,
} from './patientRightsStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../../services/sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('patientRightsModel (#3835)', () => {
  it('validates all curated official authorities and service pathway fixtures', () => {
    PATIENT_RIGHTS_AUTHORITIES.forEach((auth) => {
      expect(validateAuthorityRecord(auth, { now: FIXTURE_REFERENCE_NOW }), auth.id).toEqual([]);
    });
    PATIENT_WORKFLOW_SERVICES.forEach((svc) => {
      expect(validateWorkflowService(svc, { now: FIXTURE_REFERENCE_NOW }), svc.id).toEqual([]);
    });
  });

  it('enforces official HTTPS URLs, real calendar dates, provenance, and prohibits sensitive/outcome fields', () => {
    expect(isOfficialPatientRightsUrl('https://www.nmc.org.in/')).toBe(true);
    expect(isOfficialPatientRightsUrl('https://nhrc.nic.in/')).toBe(true);
    expect(isOfficialPatientRightsUrl('https://www.clinicalestablishments.gov.in/')).toBe(true);
    expect(isOfficialPatientRightsUrl('http://nhrc.nic.in/')).toBe(false);
    expect(isOfficialPatientRightsUrl('https://nmc.org.in.evil.example/')).toBe(false);
    expect(isOfficialPatientRightsUrl('https://random-hospital.org.in/')).toBe(false);
    expect(isOfficialPatientRightsUrl('https://user:pw@mohfw.gov.in/')).toBe(false);

    expect(isRealDate('2025-02-29')).toBe(false);
    expect(isRealDate('2024-02-29')).toBe(true);

    const bad = {
      ...PATIENT_WORKFLOW_SERVICES[0],
      schemeYear: 'bad-year',
      effectiveFrom: '2026-08-01',
      effectiveTo: '2026-05-01',
      jurisdiction: { level: 'state', states: [] },
      guaranteedOutcome: true,
      rules: [{ label: 'Missing source', source: null }],
      source: { ...PATIENT_WORKFLOW_SERVICES[0].source, verifiedAt: '2031-01-01T00:00:00Z' },
    };
    const errors = validateWorkflowService(bad, { now: FIXTURE_REFERENCE_NOW });
    expect(errors.some((e) => e.includes('schemeYear'))).toBe(true);
    expect(errors.some((e) => e.includes('effectiveTo'))).toBe(true);
    expect(errors.some((e) => e.includes('jurisdiction'))).toBe(true);
    expect(errors.some((e) => e.includes('guaranteedOutcome'))).toBe(true);
    expect(errors.some((e) => e.includes('rules[0].source'))).toBe(true);
    expect(errors.some((e) => e.includes('verifiedAt'))).toBe(true);
  });

  it('evaluates exact millisecond boundaries for expired, stale, broken, and unverified sources', () => {
    const source = {
      sourceTitle: 'MoHFW Record Access Notice',
      issuingAuthority: 'MoHFW',
      sourceUrl: 'https://mohfw.gov.in/',
      verifiedAt: '2026-12-01T00:00:00Z',
      linkStatus: 'active',
      freshnessDays: 14,
    };
    const verifiedMs = Date.parse(source.verifiedAt);
    expect(evaluateSourceStatus(source, { now: verifiedMs + 14 * 86400000 }).status).toBe('current');
    expect(evaluateSourceStatus(source, { now: verifiedMs + 14 * 86400000 + 1 }).status).toBe('stale');

    const endMs = Date.parse('2026-12-10T23:59:59.999Z');
    const longFreshness = { ...source, freshnessDays: 60 };
    expect(evaluateSourceStatus(longFreshness, { now: endMs, effectiveTo: '2026-12-10' }).status).toBe('current');
    expect(evaluateSourceStatus(longFreshness, { now: endMs + 1, effectiveTo: '2026-12-10' }).status).toBe('expired');

    expect(evaluateSourceStatus({ ...source, linkStatus: 'broken' }, { now: verifiedMs }).status).toBe('broken_link');
    expect(evaluateSourceStatus({ ...source, linkStatus: 'unverified' }, { now: verifiedMs }).status).toBe('unverified');
  });

  it('handles changed notices, expired sources, missing data, unavailable portals, conflicts, and duplicate records', () => {
    const combinedAuthorities = [
      ...PATIENT_RIGHTS_AUTHORITIES,
      EDGE_CASE_FIXTURES.expiredAuthority,
      ...EDGE_CASE_FIXTURES.unavailableAndMissing,
      ...EDGE_CASE_FIXTURES.conflictingRules,
      ...EDGE_CASE_FIXTURES.duplicateAuthorityRecords,
    ];
    const partitioned = partitionRecordsWithEdgeCases(combinedAuthorities, { now: FIXTURE_REFERENCE_NOW });

    const superseded = partitioned.archived.find((a) => a.id === 'up-dgmh-lucknow-dra-v1');
    const expired = partitioned.archived.find((a) => a.id === 'expired-2024-pilot-circular');
    expect(superseded?.archivedBecause).toBe('corrected');
    expect(superseded?.supersededBy?.id).toBe('up-dgmh-lucknow-dra');
    expect(expired?.archivedBecause).toBe('expired');

    expect(partitioned.alerts.some((a) => a.type === 'changed_notice')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'unavailable')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'missing')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'conflicting')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'stale')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'broken_link')).toBe(true);
    expect(partitioned.alerts.some((a) => a.type === 'duplicate_record')).toBe(true);

    const dups = detectDuplicateAuthorityOrServiceRecords(EDGE_CASE_FIXTURES.duplicateAuthorityRecords);
    expect(dups).toHaveLength(1);
    expect(dups[0].hasConflict).toBe(true);
  });

  it('evaluates patient record, discharge summary, itemised bill, and grievance workflows without clinical/outcome claims', () => {
    const res = evaluatePatientRequestWorkflow(
      {
        requestType: 'itemised_bill_request',
        requesterRole: 'authorized_representative',
        hospitalTier: 'public_government_hospital',
        state: 'Uttar Pradesh',
        district: 'Lucknow',
        facilityPublicName: 'District Civil Hospital (Illustrative)',
        requestDate: '2026-12-20',
      },
      {
        authorities: PATIENT_RIGHTS_AUTHORITIES,
        services: PATIENT_WORKFLOW_SERVICES,
        checklists: DOCUMENT_CHECKLISTS,
        now: FIXTURE_REFERENCE_NOW,
      }
    );

    expect(res.ok).toBe(true);
    expect(res.jurisdictionLabel).toBe('Lucknow, Uttar Pradesh');
    expect(res.schemeYear).toBe('2026-27');
    expect(res.outcomeGuaranteed).toBe(false);
    expect(res.clinicalAdviceProvided).toBe(false);
    expect(res.legalAdviceProvided).toBe(false);
    expect(res.tailoredChecklist.some((c) => c.id === 'chk-representative-auth-letter')).toBe(true);
    expect(res.tailoredChecklist.some((c) => c.id === 'chk-bill-tariff-cross-check')).toBe(true);
    expect(res.escalationRoutes).toHaveLength(3);

    const invalidDate = evaluatePatientRequestWorkflow({
      requestType: 'medical_record_access',
      requestDate: '2026-02-30',
    });
    expect(invalidDate.ok).toBe(false);
    expect(invalidDate.errorCode).toBe('invalid_request_date');

    const refusedClinical = evaluatePatientRequestWorkflow({
      requestType: 'discharge_summary_request',
      notes: 'Am I fit for discharge or should I take LAMA?',
    });
    expect(refusedClinical.ok).toBe(false);
    expect(refusedClinical.errorCode).toBe('clinical_or_legal_advice_refused');
    expect(detectClinicalOrLegalAdvicePrompt('Guarantee refund of my hospital bill').refused).toBe(true);

    const blockedSensitive = evaluatePatientRequestWorkflow({
      requestType: 'medical_record_access',
      notes: 'Patient UHID 992211 OTP 123456 Aadhaar 1234 5678 9012',
    });
    expect(blockedSensitive.ok).toBe(false);
    expect(blockedSensitive.errorCode).toBe('sensitive_input_blocked');
    expect(scanSensitivePatientInput({ details: 'ABHA 12-3456-7890-1234' }).safe).toBe(false);
  });

  it('manages the private evidence index, flags duplicates, and blocks raw file or PHI uploads', () => {
    const first = createEvidenceIndexEntry(
      {
        itemType: 'mrd_acknowledgement_slip',
        title: 'MRD Inpatient Record Copy Slip',
        requestDate: '2026-12-18',
        channelUsed: 'Hospital MRD Counter',
        maskedReferenceLabel: 'MRD-SLIP-DEC-01',
        physicalStorageHint: 'Blue folder pocket 1',
      },
      { existingItems: [], now: FIXTURE_REFERENCE_NOW }
    );
    expect(first.ok).toBe(true);
    expect(first.hasDuplicateWarning).toBe(false);

    const dup = createEvidenceIndexEntry(
      {
        itemType: 'mrd_acknowledgement_slip',
        title: 'MRD Inpatient Record Copy Slip',
        requestDate: '2026-12-18',
        maskedReferenceLabel: 'MRD-SLIP-DEC-01',
      },
      { existingItems: [first.entry], now: FIXTURE_REFERENCE_NOW + 1000 }
    );
    expect(dup.ok).toBe(true);
    expect(dup.hasDuplicateWarning).toBe(true);
    expect(detectEvidenceIndexDuplicates([first.entry, dup.entry]).length).toBeGreaterThan(0);

    const blockedFile = createEvidenceIndexEntry({
      itemType: 'written_request_copy',
      title: 'discharge scan',
      requestDate: '2026-12-18',
      physicalStorageHint: 'data:application/pdf;base64,JVBERi0xLjQK',
    });
    expect(blockedFile.ok).toBe(false);
    expect(blockedFile.errorCode).toBe('sensitive_input_blocked');
  });

  it('enforces consent-gated allowlisted storage, revision-change reset, suppression, audit ledger, and printable summary', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[PATIENT_RIGHTS_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });

    const storage = createMemoryStorage();
    const svcV1 = PATIENT_WORKFLOW_SERVICES[1];
    const svcV2 = PATIENT_WORKFLOW_SERVICES[0];

    const memOnly = savePatientRightsProgress(
      {
        ...createInitialWorkflowProgress(PATIENT_RIGHTS_AUTHORITIES[0], svcV1),
        consentGranted: false,
        completedChecklistIds: ['chk-written-requisition'],
      },
      storage
    );
    expect(memOnly.consentGranted).toBe(false);
    expect(storage.getItem(PATIENT_RIGHTS_STORAGE_KEY)).toBeNull();

    const saved = savePatientRightsProgress(
      {
        ...createInitialWorkflowProgress(PATIENT_RIGHTS_AUTHORITIES[0], svcV1),
        consentGranted: true,
        completedChecklistIds: ['chk-written-requisition'],
        notes: 'Submitted written requisition at public MRD counter.',
      },
      storage
    );
    expect(saved.schemaVersion).toBe(WORKFLOW_SCHEMA_VERSION);
    expect(readPatientRightsProgress(storage).completedChecklistIds).toEqual(['chk-written-requisition']);

    expect(() =>
      savePatientRightsProgress({ ...saved, notes: 'My OTP is 445566' }, storage)
    ).toThrow(/Blocked sensitive/);

    const draftJson = exportPatientRightsDraftJson(saved, PATIENT_RIGHTS_AUTHORITIES[0], svcV1);
    const sameRev = importPatientRightsDraftJson(draftJson, {
      activeAuthority: PATIENT_RIGHTS_AUTHORITIES[0],
      activeService: svcV1,
    });
    expect(sameRev.revisionChanged).toBe(false);
    expect(sameRev.progress.completedChecklistIds).toEqual(['chk-written-requisition']);

    const newRev = importPatientRightsDraftJson(draftJson, {
      activeAuthority: PATIENT_RIGHTS_AUTHORITIES[0],
      activeService: svcV2,
    });
    expect(newRev.revisionChanged).toBe(true);
    expect(newRev.progress.completedChecklistIds).toEqual([]);
    expect(newRev.progress.serviceRevision).toBe(2);

    deletePatientRightsProgress(storage);
    expect(storage.getItem(PATIENT_RIGHTS_STORAGE_KEY)).toBeNull();

    const under = Array.from({ length: 4 }, (_, i) => ({
      id: `R-${i}`,
      jurisdictionLabel: 'Lucknow, Uttar Pradesh',
      category: 'mrd_request_channel_missing',
      status: 'pending_review',
    }));
    expect(buildPatientReportSummary(under).totalReports).toBeNull();
    expect(buildPatientReportSummary([...under, { ...under[0], id: 'R-5' }]).totalReports).toBe(5);

    const summary = buildPrintablePatientRequestSummary({
      authority: PATIENT_RIGHTS_AUTHORITIES[3],
      service: PATIENT_WORKFLOW_SERVICES[4],
      progress: saved,
      checklistItems: DOCUMENT_CHECKLISTS,
      evidenceIndex: [
        {
          itemType: 'mrd_acknowledgement_slip',
          title: 'Counter Receipt',
          requestDate: '2026-12-20',
          channelUsed: 'MRD Desk',
          maskedReferenceLabel: 'MRD-01',
          physicalStorageHint: 'Blue folder',
        },
      ],
      notes: 'Prepared for MS escalation.',
    });
    expect(summary).toContain('Lucknow, Uttar Pradesh');
    expect(summary).toContain('2026-27');
    expect(summary).toContain('[FILL OFFLINE]');
    expect(summary).toContain(NON_GUARANTEE_NOTICE);
    expect(summary).toContain(NON_CLINICAL_NOTICE);

    const snap = buildPatientRightsSnapshot({
      authorities: PATIENT_RIGHTS_AUTHORITIES,
      services: PATIENT_WORKFLOW_SERVICES,
      correctionHistory: [
        {
          id: 'audit-1',
          recordId: 'PRW-1001-AAAA',
          timestamp: '2026-12-22T12:00:00Z',
          previousStatus: 'pending_review',
          nextStatus: 'approved',
          reason: 'Confirmed updated Lucknow CMO counter notice.',
          reviewerId: 'admin_1',
          jurisdictionLabel: 'Lucknow, Uttar Pradesh',
          schemeYear: '2026-27',
          sourceUrl: 'https://lucknow.nic.in/',
        },
      ],
      now: FIXTURE_REFERENCE_NOW,
    });
    expect(snap.correctionHistory).toHaveLength(1);
    expect(buildAuditableCorrectionLedger(snap.correctionHistory)[0].nextStatus).toBe('approved');
  });
});
