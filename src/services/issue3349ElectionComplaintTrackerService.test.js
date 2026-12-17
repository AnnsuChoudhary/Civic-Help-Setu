import { describe, expect, it } from 'vitest';
import {
  AUTHORITY_IDS,
  COMPLAINT_CATEGORIES,
  ELECTION_AUTHORITIES,
  ISSUE_3349_METADATA,
  JURISDICTION_CODES,
  LOCAL_TRACKER_STORAGE_KEY,
  NON_SUBMISSION_DISCLAIMER,
  OFFICIAL_COMPLAINT_STATUS_CHANNELS,
  PRIVACY_MINIMIZATION_NOTICE,
  TRACKING_STATUSES,
  addElectionComplaintRecord,
  buildPrintableElectionComplaintTrackerHtml,
  clearAllElectionComplaintRecords,
  computeFollowUpStatus,
  deleteElectionComplaintRecord,
  evaluateSourceFreshness,
  exportElectionComplaintRecordsCsv,
  exportElectionComplaintRecordsJson,
  getElectionComplaintTrackerOverview,
  getFollowUpScheduleSummary,
  getNextStageAuthorityGuidance,
  getOfficialStatusChannels,
  hasSensitivePii,
  isValidIsoDate,
  loadElectionComplaintTracker,
  redactSensitiveText,
  resolveAuthorityInput,
  updateElectionComplaintRecord,
  validateComplaintRecordInput,
} from './issue3349ElectionComplaintTrackerService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('issue3349ElectionComplaintTrackerService', () => {
  it('enforces local-only, non-submission metadata and verified official status channels', () => {
    expect(ISSUE_3349_METADATA.issueNumber).toBe(3349);
    expect(ISSUE_3349_METADATA.localOnlyByDefault).toBe(true);
    expect(ISSUE_3349_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3349_METADATA.savingSubmitsOrEscalatesComplaint).toBe(false);
    expect(ISSUE_3349_METADATA.collectsSensitivePII).toBe(false);

    for (const channel of OFFICIAL_COMPLAINT_STATUS_CHANNELS) {
      expect(channel.isOfficial).toBe(true);
      expect(channel.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    const freshness = evaluateSourceFreshness();
    expect(freshness.allValid).toBe(true);
    expect(freshness.staleOrInvalidIds).toEqual([]);

    const badFreshness = evaluateSourceFreshness(
      [
        {
          id: 'stale-portal',
          url: 'https://voters.eci.gov.in',
          lastVerified: '2024-01-01',
        },
        {
          id: 'unofficial-portal',
          url: 'https://election-tracker.example.com',
          lastVerified: '2026-12-17',
        },
      ],
      '2026-12-17'
    );
    expect(badFreshness.allValid).toBe(false);
    expect(badFreshness.staleOrInvalidIds).toEqual(['stale-portal', 'unofficial-portal']);
  });

  it('validates user-entered reference, date, authority (known or custom), and follow-up date', () => {
    expect(isValidIsoDate('2026-12-17')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('17-12-2026')).toBe(false);

    const knownAuth = resolveAuthorityInput(AUTHORITY_IDS.BLO_ERO);
    expect(knownAuth.isKnownAuthority).toBe(true);
    expect(knownAuth.authorityId).toBe(AUTHORITY_IDS.BLO_ERO);

    const customAuth = resolveAuthorityInput('Ward 14 Returning Officer Desk');
    expect(customAuth.isKnownAuthority).toBe(false);
    expect(customAuth.authorityId).toBe(AUTHORITY_IDS.CUSTOM);
    expect(customAuth.authorityName).toBe('Ward 14 Returning Officer Desk');

    const validResult = validateComplaintRecordInput({
      referenceNumber: 'NGSP-2026-44109',
      filedDate: '2026-12-10',
      authority: 'District Election Officer, Pune',
      nextFollowUpDate: '2026-12-20',
      complaintCategory: COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
    });
    expect(validResult.isValid).toBe(true);
    expect(validResult.errors).toEqual([]);
    expect(validResult.sanitized.referenceNumber).toBe('NGSP-2026-44109');
    expect(validResult.sanitized.authorityName).toBe('District Election Officer, Pune');
    expect(validResult.sanitized.nextFollowUpDate).toBe('2026-12-20');

    const invalidChronology = validateComplaintRecordInput({
      referenceNumber: 'CVIGIL-9001',
      filedDate: '2026-12-15',
      authority: AUTHORITY_IDS.CVIGIL_FST_SST,
      nextFollowUpDate: '2026-12-12',
    });
    expect(invalidChronology.isValid).toBe(false);
    expect(invalidChronology.errors).toContain('nextFollowUpDate cannot be earlier than filedDate.');

    const missingFields = validateComplaintRecordInput({
      referenceNumber: 'ab',
      filedDate: '2026-02-29',
      authority: '',
    });
    expect(missingFields.isValid).toBe(false);
    expect(missingFields.errors.length).toBe(3);
  });

  it('blocks sensitive PII in references/authorities and redacts PII in notes', () => {
    expect(hasSensitivePii('1234 5678 9012')).toBe(true);
    expect(hasSensitivePii('ABCDE1234F')).toBe(true);
    expect(hasSensitivePii('9876543210')).toBe(true);
    expect(hasSensitivePii('citizen@example.com')).toBe(true);
    expect(hasSensitivePii('SBIN0001234')).toBe(true);
    expect(hasSensitivePii('OTP: 482910')).toBe(true);

    const rejectedPii = validateComplaintRecordInput({
      referenceNumber: '9876543210',
      filedDate: '2026-12-10',
      authority: AUTHORITY_IDS.RO_DEO,
      aadhaar: '123456789012',
      phone: '9876543210',
      notes: 'Called officer on 9876543210 and emailed test@example.com; PAN ABCDE1234F.',
    });
    expect(rejectedPii.isValid).toBe(false);
    expect(rejectedPii.strippedPiiKeys).toEqual(['aadhaar', 'phone']);
    expect(rejectedPii.errors[0]).toMatch(/cannot contain Aadhaar, PAN, phone/i);

    const redacted = redactSensitiveText(
      'Follow up regarding Aadhaar 1234 5678 9012, email voter@example.com, IFSC SBIN0001234.'
    );
    expect(redacted).toContain('[REDACTED_AADHAAR]');
    expect(redacted).toContain('[REDACTED_EMAIL]');
    expect(redacted).toContain('[REDACTED_IFSC]');
  });

  it('identifies the next-stage authority accurately and distinguishes ECI vs SEC local-body elections', () => {
    const rollGuidance = getNextStageAuthorityGuidance({
      complaintCategory: COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
      authorityId: AUTHORITY_IDS.BLO_ERO,
    });
    expect(rollGuidance.currentAuthority.id).toBe(AUTHORITY_IDS.BLO_ERO);
    expect(rollGuidance.nextStageAuthority.id).toBe(AUTHORITY_IDS.RO_DEO);
    expect(rollGuidance.timelineGuidance).toContain('Section 24');
    expect(rollGuidance.submittedOfficially).toBe(false);
    expect(rollGuidance.escalatedOfficially).toBe(false);
    expect(rollGuidance.savedLocallyOnly).toBe(true);

    const apexEci = getNextStageAuthorityGuidance({
      complaintCategory: COMPLAINT_CATEGORIES.MCC_VIOLATION,
      authorityId: AUTHORITY_IDS.ECI_NGSP,
    });
    expect(apexEci.isAtHighestAdministrativeStage).toBe(true);
    expect(apexEci.nextStageAuthority).toBeNull();
    expect(apexEci.escalationNote).toContain('Election Petition');

    const localBodyGuidance = getNextStageAuthorityGuidance({
      complaintCategory: COMPLAINT_CATEGORIES.LOCAL_BODY_PANCHAYAT_MUNICIPAL,
      authorityId: AUTHORITY_IDS.LOCAL_BODY_RO_ERO,
    });
    expect(localBodyGuidance.nextStageAuthority.id).toBe(
      AUTHORITY_IDS.DISTRICT_COLLECTOR_LOCAL_BODIES
    );
    expect(localBodyGuidance.timelineGuidance).toContain('State Election Commission');

    const customGuidance = getNextStageAuthorityGuidance({
      complaintCategory: COMPLAINT_CATEGORIES.MCC_VIOLATION,
      authorityId: AUTHORITY_IDS.CUSTOM,
      authorityName: 'Sub-Divisional Control Desk',
    });
    expect(customGuidance.currentAuthority.name).toBe('Sub-Divisional Control Desk');
    expect(customGuidance.nextStageAuthority.id).toBe(AUTHORITY_IDS.RO_DEO);
  });

  it('returns official complaint-status channels where available and clarifies local-body SEC gaps', () => {
    const delhiRollChannels = getOfficialStatusChannels({
      jurisdictionCode: JURISDICTION_CODES.DELHI,
      complaintCategory: COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
    });
    expect(delhiRollChannels.hasUnifiedOnlineStatusTracker).toBe(true);
    expect(delhiRollChannels.channels.some((c) => c.url === 'https://voters.eci.gov.in')).toBe(true);
    expect(delhiRollChannels.channels.some((c) => c.url === 'https://ceodelhi.gov.in')).toBe(true);

    const localBodyChannels = getOfficialStatusChannels({
      jurisdictionCode: JURISDICTION_CODES.MAHARASHTRA,
      complaintCategory: COMPLAINT_CATEGORIES.LOCAL_BODY_PANCHAYAT_MUNICIPAL,
    });
    expect(localBodyChannels.hasUnifiedOnlineStatusTracker).toBe(false);
    expect(localBodyChannels.availabilitySummary).toContain('State Election Commission');
    expect(localBodyChannels.localBodyNote).toContain('voters.eci.gov.in');
  });

  it('persists, updates, schedules follow-ups, and deletes records locally without implying submission', () => {
    const storage = createMemoryStorage();
    expect(loadElectionComplaintTracker(storage).records).toEqual([]);

    const added = addElectionComplaintRecord(
      {
        id: 'rec-1',
        referenceNumber: 'NGSP-MH-2026-118',
        filedDate: '2026-12-05',
        authorityId: AUTHORITY_IDS.RO_DEO,
        nextFollowUpDate: '2026-12-17',
        complaintCategory: COMPLAINT_CATEGORIES.MCC_VIOLATION,
        jurisdictionCode: JURISDICTION_CODES.MAHARASHTRA,
        notes: 'Submitted at RO desk; check phone 9876543210 removed.',
      },
      storage,
      { asOfDate: '2026-12-17' }
    );

    expect(added.saved).toBe(true);
    expect(added.savedLocallyOnly).toBe(true);
    expect(added.submittedOfficially).toBe(false);
    expect(added.escalatedOfficially).toBe(false);
    expect(added.nonSubmissionNotice).toBe(NON_SUBMISSION_DISCLAIMER);
    expect(added.followUpStatus.status).toBe('DUE_TODAY');
    expect(added.nextStageGuidance.nextStageAuthority.id).toBe(AUTHORITY_IDS.CEO_STATE);
    expect(added.record.notes).toContain('[REDACTED_PHONE]');

    const storedRaw = JSON.parse(storage.getItem(LOCAL_TRACKER_STORAGE_KEY));
    expect(storedRaw.records).toHaveLength(1);
    expect(storedRaw.savingSubmitsOrEscalatesComplaint).toBe(false);

    const overdueStatus = computeFollowUpStatus(added.record, '2026-12-20');
    expect(overdueStatus).toEqual({
      status: 'OVERDUE',
      daysUntilFollowUp: -3,
      isActionDue: true,
    });

    const updated = updateElectionComplaintRecord(
      'rec-1',
      {
        nextFollowUpDate: '2026-12-24',
        trackingStatus: TRACKING_STATUSES.CITIZEN_FOLLOWED_UP_EXTERNALLY,
      },
      storage,
      { asOfDate: '2026-12-17' }
    );
    expect(updated.updated).toBe(true);
    expect(updated.followUpStatus.status).toBe('UPCOMING');
    expect(updated.followUpStatus.daysUntilFollowUp).toBe(7);
    expect(updated.submittedOfficially).toBe(false);

    const schedule = getFollowUpScheduleSummary(storage, '2026-12-17');
    expect(schedule.totalCount).toBe(1);
    expect(schedule.upcomingCount).toBe(1);

    const delResult = deleteElectionComplaintRecord('rec-1', storage);
    expect(delResult.deleted).toBe(true);
    expect(delResult.remainingCount).toBe(0);

    addElectionComplaintRecord(
      {
        id: 'rec-2',
        referenceNumber: 'ERO-DL-902',
        filedDate: '2026-12-01',
        authority: ELECTION_AUTHORITIES[AUTHORITY_IDS.BLO_ERO].name,
      },
      storage
    );
    const cleared = clearAllElectionComplaintRecords(storage);
    expect(cleared.cleared).toBe(true);
    expect(loadElectionComplaintTracker(storage).records).toEqual([]);
  });

  it('recovers safely from malformed localStorage JSON', () => {
    const brokenStorage = createMemoryStorage();
    brokenStorage.setItem(LOCAL_TRACKER_STORAGE_KEY, '{not-valid-json');
    const loaded = loadElectionComplaintTracker(brokenStorage);
    expect(loaded.records).toEqual([]);
    expect(loaded.localOnlyByDefault).toBe(true);
  });

  it('exports privacy-safe JSON, formula-safe CSV, and XSS-safe printable HTML with non-submission disclaimers', () => {
    const storage = createMemoryStorage();
    addElectionComplaintRecord(
      {
        id: 'rec-export-1',
        referenceNumber: '=CMD_INJECT_REF-99',
        filedDate: '2026-12-10',
        authorityId: AUTHORITY_IDS.BLO_ERO,
        nextFollowUpDate: '2026-12-15',
        complaintCategory: COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
        notes: '<script>alert("xss")</script> +SUM(1,2)',
      },
      storage,
      { asOfDate: '2026-12-17' }
    );

    const jsonText = exportElectionComplaintRecordsJson(storage, { asOfDate: '2026-12-17' });
    const parsedJson = JSON.parse(jsonText);
    expect(parsedJson.issueNumber).toBe(3349);
    expect(parsedJson.localOnlyByDefault).toBe(true);
    expect(parsedJson.submittedOfficially).toBe(false);
    expect(parsedJson.escalatedOfficially).toBe(false);
    expect(parsedJson.disclaimer).toBe(NON_SUBMISSION_DISCLAIMER);
    expect(parsedJson.privacyNotice).toBe(PRIVACY_MINIMIZATION_NOTICE);
    expect(parsedJson.records[0].followUpStatus).toBe('OVERDUE');

    const csvText = exportElectionComplaintRecordsCsv(storage, { asOfDate: '2026-12-17' });
    expect(csvText).toContain(`"'=CMD_INJECT_REF-99"`);
    expect(csvText).toContain('NOT_SUBMITTED_OR_ESCALATED_BY_TRACKER');

    const html = buildPrintableElectionComplaintTrackerHtml(storage, { asOfDate: '2026-12-17' });
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('PRIVATE LOCAL TRACKER ONLY');

    const overview = getElectionComplaintTrackerOverview({
      jurisdictionCode: JURISDICTION_CODES.KARNATAKA,
      complaintCategory: COMPLAINT_CATEGORIES.ELECTORAL_ROLL_AND_EPIC,
    });
    expect(overview.metadata.issueNumber).toBe(3349);
    expect(overview.sourceFreshness.allValid).toBe(true);
  });
});
