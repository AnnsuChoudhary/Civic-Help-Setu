import { describe, expect, it } from 'vitest';
import {
  SUPPRESSION_THRESHOLD,
  buildAuditableCorrectionLedger,
  buildGrievanceReportSummary,
  buildOmbudspersonSnapshot,
  buildPrintableEscalationSummary,
  createAcknowledgementRecord,
  createChronologyEntry,
  createEvidenceIndexEntry,
  detectAcknowledgementDuplicates,
  detectChronologyDuplicates,
  detectDuplicateAuthorityOrServiceRecords,
  detectEvidenceIndexDuplicates,
  detectOutcomeOrLegalAdvicePrompt,
  evaluateAcknowledgementWindow,
  evaluateEscalationRoute,
  evaluateSourceStatus,
  isOfficialHigherEdUrl,
  partitionRecordsWithEdgeCases,
  scanSensitiveStudentInput,
  validateAuthorityRecord,
  validateSourceProvenance,
  validateWorkflowService,
} from './ombudspersonModel.js';
import {
  BOUNDARY_TEST_FIXTURES,
  CORRECTION_HISTORY_SEED,
  FIXTURE_REFERENCE_NOW,
  SAMPLE_REPORT_SEED,
  STUDENT_GRIEVANCE_AUTHORITIES,
  STUDENT_GRIEVANCE_SERVICES,
} from './__fixtures__/ombudspersonFixtures.js';
import { getServiceFallbackStatus, getTrackerLocale } from './ombudspersonLocales.js';
import {
  UNIVERSITY_GRIEVANCE_STORAGE_KEY,
  createInitialTrackerProgress,
  exportTrackerDraftJson,
  importTrackerDraftJson,
  loadTrackerProgress,
  purgeTrackerProgress,
  saveTrackerProgress,
} from './ombudspersonStorage.js';

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('ombudspersonModel & fixtures (#3834)', () => {
  it('validates all official higher-education authority and service fixtures with per-item provenance', () => {
    for (const authority of STUDENT_GRIEVANCE_AUTHORITIES) {
      expect(validateAuthorityRecord(authority), authority.id).toEqual([]);
    }
    for (const service of STUDENT_GRIEVANCE_SERVICES) {
      expect(validateWorkflowService(service), service.id).toEqual([]);
    }
  });

  it('enforces official HTTPS higher-education domain allowlist and provenance fields', () => {
    expect(isOfficialHigherEdUrl('https://www.ugc.gov.in/')).toBe(true);
    expect(isOfficialHigherEdUrl('https://samadhaan.ugc.ac.in/')).toBe(true);
    expect(isOfficialHigherEdUrl('https://pgportal.gov.in/')).toBe(true);
    expect(isOfficialHigherEdUrl('https://jansunwai.up.nic.in/')).toBe(true);
    expect(isOfficialHigherEdUrl('https://www.antiragging.in/')).toBe(true);

    expect(isOfficialHigherEdUrl('http://www.ugc.gov.in/')).toBe(false);
    expect(isOfficialHigherEdUrl('https://user:pass@www.ugc.gov.in/')).toBe(false);
    expect(isOfficialHigherEdUrl('https://unofficial-university-help.com/')).toBe(false);

    const badSrcErrors = validateSourceProvenance({
      sourceTitle: '',
      issuingAuthority: '',
      sourceUrl: 'http://random-blog.com',
      publishedAt: '2026-02-30',
      verifiedAt: '2026-12-20',
    });
    expect(badSrcErrors.length).toBeGreaterThanOrEqual(4);
  });

  it('handles changed/superseded circulars, expired windows, stale links, broken links, missing data, unavailable portals, conflicts, and duplicates', () => {
    const partition = partitionRecordsWithEdgeCases(
      [...STUDENT_GRIEVANCE_AUTHORITIES, BOUNDARY_TEST_FIXTURES.unverifiedTimestampAuthority],
      { now: FIXTURE_REFERENCE_NOW }
    );

    const archivedIds = partition.archived.map((r) => r.id);
    expect(archivedIds).toContain('ugc-fee-refund-2025-superseded');
    expect(archivedIds).toContain('ugc-fee-refund-2024-expired');

    const superseded = partition.archived.find((r) => r.id === 'ugc-fee-refund-2025-superseded');
    expect(superseded.archivedBecause).toBe('corrected');

    const expired = partition.archived.find((r) => r.id === 'ugc-fee-refund-2024-expired');
    expect(expired.archivedBecause).toBe('expired');

    const changed = partition.active.find((r) => r.id === 'ugc-fee-refund-2026-current');
    expect(changed.isChangedNotice).toBe(true);

    const stale = partition.active.find((r) => r.id === 'karnataka-hed-stale-fixture');
    expect(stale.sourceEvaluation.status).toBe('stale');

    const broken = partition.active.find((r) => r.id === 'bihar-university-portal-broken-link');
    expect(broken.sourceEvaluation.status).toBe('broken_link');

    const missing = partition.active.find((r) => r.id === 'private-univ-sgrc-missing-disclosure');
    expect(missing.dataStatus).toBe('missing');

    const unverified = partition.active.find((r) => r.id === 'unverified-timestamp-boundary');
    expect(unverified.sourceEvaluation.status).toBe('unverified');

    const servicePartition = partitionRecordsWithEdgeCases(STUDENT_GRIEVANCE_SERVICES, {
      now: FIXTURE_REFERENCE_NOW,
    });
    const unavailable = servicePartition.active.find(
      (s) => s.id === 'rajasthan-portal-unavailable-boundary'
    );
    expect(unavailable.dataStatus).toBe('unavailable');
    expect(servicePartition.alerts.some((a) => a.type === 'unavailable')).toBe(true);
    expect(servicePartition.alerts.some((a) => a.type === 'conflicting')).toBe(true);

    const dupCheck = detectDuplicateAuthorityOrServiceRecords(
      BOUNDARY_TEST_FIXTURES.duplicateAuthorities
    );
    expect(dupCheck).toHaveLength(1);
    expect(dupCheck[0].basis).toBe('matching_name_jurisdiction_category_year');

    const staleEval = evaluateSourceStatus(
      {
        sourceTitle: 'Old notice',
        issuingAuthority: 'State HED',
        sourceUrl: 'https://www.ugc.gov.in/',
        publishedAt: '2026-01-01',
        verifiedAt: '2026-05-01T10:00:00Z',
        freshnessDays: 90,
      },
      { now: FIXTURE_REFERENCE_NOW }
    );
    expect(staleEval.status).toBe('stale');
    expect(staleEval.stale).toBe(true);
  });

  it('rejects OTPs, passwords, Aadhaar/APAAR, PAN, full roll numbers, phone/email, raw files, and outcome/legal advice prompts', () => {
    expect(scanSensitiveStudentInput({ note: 'My OTP is 492011' }).safe).toBe(false);
    expect(scanSensitiveStudentInput({ password: 'secret-value' }).safe).toBe(false);
    expect(scanSensitiveStudentInput({ note: 'Aadhaar 4321 8765 1234' }).safe).toBe(false);
    expect(scanSensitiveStudentInput({ note: 'PAN ABCDE1234F' }).safe).toBe(false);
    expect(scanSensitiveStudentInput({ note: 'Roll No: 2024BCS1098' }).safe).toBe(false);
    expect(scanSensitiveStudentInput({ note: 'Call 9876543210 or mail test@univ.edu' }).safe).toBe(false);
    expect(
      scanSensitiveStudentInput({ payload: 'data:application/pdf;base64,JVBERi0xLjQK' }).safe
    ).toBe(false);

    expect(scanSensitiveStudentInput({ note: 'Submitted dated SGRC letter at Registrar counter.' }).safe).toBe(true);

    expect(
      detectOutcomeOrLegalAdvicePrompt('Please guarantee fee refund and force ombudsperson to rule').refused
    ).toBe(true);
    expect(detectOutcomeOrLegalAdvicePrompt('How do I file with SGRC?').refused).toBe(false);
  });

  it('builds confidential chronology, private evidence index, and acknowledgement tracking with duplicate detection', () => {
    const c1 = createChronologyEntry(
      {
        eventDate: '2026-12-05',
        stage: 'institution_sgrc',
        actorOrOffice: 'SGRC Nodal Desk',
        factualSummary: 'Submitted withdrawal & refund representation with stamped copy.',
        evidenceRefLabel: 'DIARY-XX41',
      },
      { existingEntries: [], now: FIXTURE_REFERENCE_NOW }
    );
    expect(c1.ok).toBe(true);

    const c2 = createChronologyEntry(
      {
        eventDate: '2026-12-01',
        stage: 'department_nodal_officer',
        actorOrOffice: 'Admissions Office',
        factualSummary: 'Requested return of original marksheet after verification.',
      },
      { existingEntries: c1.entries, now: FIXTURE_REFERENCE_NOW }
    );
    expect(c2.entries[0].eventDate).toBe('2026-12-01');
    expect(c2.entries[1].eventDate).toBe('2026-12-05');

    const cDup = createChronologyEntry(
      {
        eventDate: '2026-12-05',
        stage: 'institution_sgrc',
        actorOrOffice: 'SGRC Nodal Desk',
        factualSummary: 'Submitted withdrawal & refund representation with stamped copy.',
      },
      { existingEntries: c2.entries, now: FIXTURE_REFERENCE_NOW }
    );
    expect(cDup.hasDuplicate).toBe(true);
    expect(detectChronologyDuplicates(cDup.entries)).toHaveLength(1);

    const e1 = createEvidenceIndexEntry(
      {
        itemType: 'sgrc_acknowledgement_receipt',
        title: 'Stamped SGRC diary slip',
        evidenceDate: '2026-12-05',
        maskedReferenceLabel: 'DIARY-XX41',
      },
      { existingItems: [], now: FIXTURE_REFERENCE_NOW }
    );
    expect(e1.ok).toBe(true);
    const eDup = createEvidenceIndexEntry(
      {
        itemType: 'sgrc_acknowledgement_receipt',
        title: 'Stamped SGRC diary slip',
        evidenceDate: '2026-12-05',
        maskedReferenceLabel: 'DIARY-XX41',
      },
      { existingItems: e1.items, now: FIXTURE_REFERENCE_NOW }
    );
    expect(eDup.hasDuplicate).toBe(true);
    expect(detectEvidenceIndexDuplicates(eDup.items).length).toBeGreaterThanOrEqual(1);

    const a1 = createAcknowledgementRecord(
      {
        stage: 'institution_sgrc',
        authorityOrOfficeName: 'State University SGRC',
        submittedDate: '2026-11-25',
        acknowledgementDate: '2026-11-26',
        maskedDocketLabel: 'SGRC-XX92',
        status: 'acknowledged_in_review',
        jurisdictionLabel: 'Maharashtra',
        schemeYear: '2026-27',
      },
      { existingRecords: [], now: FIXTURE_REFERENCE_NOW }
    );
    expect(a1.ok).toBe(true);
    expect(a1.record.windowEvaluation.elapsedCalendarDays).toBe(28);
    expect(a1.record.windowEvaluation.referenceWindowElapsed).toBe(true);
    expect(a1.record.windowEvaluation.outcomeGuaranteed).toBe(false);

    const aBadDate = createAcknowledgementRecord({
      stage: 'institution_sgrc',
      authorityOrOfficeName: 'SGRC',
      submittedDate: '2026-12-10',
      acknowledgementDate: '2026-12-05',
    });
    expect(aBadDate.ok).toBe(false);
    expect(aBadDate.errorCode).toBe('invalid_ack_date');

    const aDup = createAcknowledgementRecord(
      {
        stage: 'institution_sgrc',
        authorityOrOfficeName: 'State University SGRC',
        submittedDate: '2026-11-25',
        maskedDocketLabel: 'SGRC-XX92',
      },
      { existingRecords: a1.records, now: FIXTURE_REFERENCE_NOW }
    );
    expect(aDup.hasDuplicate).toBe(true);
    expect(detectAcknowledgementDuplicates(aDup.records).length).toBeGreaterThanOrEqual(1);
    expect(evaluateAcknowledgementWindow({ submittedDate: '2026-12-20', stage: 'university_ombudsperson' }, { referenceDate: '2026-12-23' }).referenceWindowElapsed).toBe(false);
  });

  it('evaluates escalation routes without outcome guarantees and generates [FILL OFFLINE] printable summary', () => {
    const plan = evaluateEscalationRoute({
      state: 'Maharashtra',
      institutionType: 'state_public_university',
      serviceCategory: 'sgrc_institution_grievance',
      schemeYear: '2026-27',
      sgrcAvailable: false,
      sgrcDaysElapsed: 25,
      authorities: STUDENT_GRIEVANCE_AUTHORITIES,
      services: STUDENT_GRIEVANCE_SERVICES,
      now: FIXTURE_REFERENCE_NOW,
    });

    expect(plan.outcomeGuaranteed).toBe(false);
    expect(plan.legalAdviceProvided).toBe(false);
    expect(plan.jurisdictionLabel).toBe('Maharashtra');
    expect(plan.schemeYear).toBe('2026-27');
    expect(plan.escalationLadder).toHaveLength(4);
    expect(plan.warnings.some((w) => /CPGRAMS/i.test(w))).toBe(true);
    expect(plan.warnings.some((w) => /15 working days/i.test(w))).toBe(true);

    const summary = buildPrintableEscalationSummary({
      plan,
      chronology: [
        {
          eventDate: '2026-12-01',
          stage: 'institution_sgrc',
          actorOrOffice: 'SGRC Desk',
          factualSummary: 'Filed fee refund complaint.',
          evidenceRefLabel: 'DIARY-XX1',
        },
      ],
      evidenceItems: [
        {
          status: 'acknowledgement_held',
          title: 'SGRC slip',
          itemType: 'sgrc_acknowledgement_receipt',
          evidenceDate: '2026-12-01',
          channelUsed: 'SGRC Desk',
          maskedReferenceLabel: 'DIARY-XX1',
          physicalStorageHint: 'Folder A',
        },
      ],
      acknowledgements: [],
      completedChecklistIds: ['chk-0'],
    });

    expect(summary).toContain('[FILL OFFLINE]');
    expect(summary).toContain('Jurisdiction: Maharashtra');
    expect(summary).toContain('Academic / Scheme Year: 2026-27');
    expect(summary).toContain('Filed fee refund complaint.');
  });

  it('suppresses small report counts (<5), separates official vs user reports, and enforces consent-gated storage', () => {
    const snap = buildOmbudspersonSnapshot({
      authorities: STUDENT_GRIEVANCE_AUTHORITIES,
      services: STUDENT_GRIEVANCE_SERVICES,
      reports: SAMPLE_REPORT_SEED,
      correctionHistory: CORRECTION_HISTORY_SEED,
      now: FIXTURE_REFERENCE_NOW,
    });

    expect(snap.reportAggregates.suppressionThreshold).toBe(SUPPRESSION_THRESHOLD);
    expect(buildGrievanceReportSummary([]).totalReports).toBe(0);
    const smallBucket = snap.reportAggregates.aggregates.find((a) => a.jurisdictionLabel === 'National');
    expect(smallBucket.suppressed).toBe(true);
    expect(smallBucket.count).toBeNull();
    expect(smallBucket.displayCount).toBe('Suppressed (<5)');

    const largeBucket = snap.reportAggregates.aggregates.find((a) => a.jurisdictionLabel === 'Maharashtra');
    expect(largeBucket.suppressed).toBe(false);
    expect(largeBucket.count).toBe(5);

    const ledger = buildAuditableCorrectionLedger(CORRECTION_HISTORY_SEED);
    expect(ledger.length).toBeGreaterThanOrEqual(2);
    expect(ledger[0].officialRecordsUnchanged).toBe(true);

    // Locales
    expect(getTrackerLocale('hi').title).toContain('शिकायत');
    expect(getServiceFallbackStatus('en').isFallback).toBe(false);
    expect(getServiceFallbackStatus('ta').isFallback).toBe(true);

    // Storage consent-gating & revision reset
    const storage = makeMockStorage();
    const initial = createInitialTrackerProgress(STUDENT_GRIEVANCE_AUTHORITIES[0], STUDENT_GRIEVANCE_SERVICES[0]);
    const noConsentRes = saveTrackerProgress(initial, storage);
    expect(noConsentRes.persisted).toBe(false);
    expect(storage.getItem(UNIVERSITY_GRIEVANCE_STORAGE_KEY)).toBeNull();

    const consented = { ...initial, consentGranted: true, completedChecklistIds: ['chk-0'] };
    const savedRes = saveTrackerProgress(consented, storage);
    expect(savedRes.persisted).toBe(true);
    expect(loadTrackerProgress(STUDENT_GRIEVANCE_AUTHORITIES[0], STUDENT_GRIEVANCE_SERVICES[0], storage).completedChecklistIds).toEqual(['chk-0']);

    const exported = exportTrackerDraftJson(savedRes.progress);
    const importedChanged = importTrackerDraftJson(
      exported,
      { ...STUDENT_GRIEVANCE_AUTHORITIES[0], revision: 99 },
      STUDENT_GRIEVANCE_SERVICES[0]
    );
    expect(importedChanged.ok).toBe(true);
    expect(importedChanged.revisionReset).toBe(true);
    expect(importedChanged.progress.completedChecklistIds).toEqual([]);

    purgeTrackerProgress(storage);
    expect(storage.getItem(UNIVERSITY_GRIEVANCE_STORAGE_KEY)).toBeNull();
  });
});
