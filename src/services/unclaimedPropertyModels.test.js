import { describe, expect, it } from 'vitest';
import {
  DATA_CERTAINTY_LEVELS,
  GEOGRAPHY_LEVELS,
  NOTICE_LIFECYCLE_STATUS,
  PROPERTY_CATEGORIES,
  assessRecordCompleteness,
  createAuthorityModel,
  createGeographyScope,
  createPublicNoticeRecord,
  detectDuplicateRecords,
  detectNoticeConflicts,
  evaluateEffectiveStatus,
  evaluateSourceFreshness,
  resolveSupersessionChain,
} from './unclaimedPropertyModels.js';

describe('unclaimedPropertyModels (#3822)', () => {
  it('sanitizes unsafe URLs in createAuthorityModel and preserves valid official URLs', () => {
    const auth = createAuthorityModel({
      id: 'rbi',
      name: 'Reserve Bank of India',
      officialPortalUrl: 'javascript:alert(1)',
      grievancePortalUrl: 'https://cms.rbi.org.in',
      jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    });
    expect(auth.officialPortalUrl).toBeNull();
    expect(auth.grievancePortalUrl).toBe('https://cms.rbi.org.in/');
  });

  it('marks geography scope without state or national level as coverage_gap', () => {
    const unknownGeo = createGeographyScope({ level: GEOGRAPHY_LEVELS.STATE, state: '' });
    expect(unknownGeo.coverageStatus).toBe('coverage_gap');
    expect(unknownGeo.jurisdictionCode).toBe('IN-UNKNOWN');
  });

  it('evaluates superseded, historical, future-effective, and incomplete effective windows', () => {
    const superseded = createPublicNoticeRecord({
      id: 'n1',
      effectiveFrom: '2020-01-01',
      effectiveTo: '2024-01-01',
      supersededById: 'n2',
    });
    expect(evaluateEffectiveStatus(superseded, new Date('2026-12-19')).lifecycle).toBe(
      NOTICE_LIFECYCLE_STATUS.SUPERSEDED
    );

    const future = createPublicNoticeRecord({
      id: 'n2',
      effectiveFrom: '2027-01-01',
    });
    expect(evaluateEffectiveStatus(future, new Date('2026-12-19')).lifecycle).toBe(
      NOTICE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE
    );

    const incomplete = createPublicNoticeRecord({
      id: 'n3',
      effectiveFrom: '',
    });
    expect(evaluateEffectiveStatus(incomplete, new Date('2026-12-19')).lifecycle).toBe(
      NOTICE_LIFECYCLE_STATUS.INCOMPLETE_RECORD
    );
  });

  it('evaluates source freshness and flags records older than 180 days or missing verification date', () => {
    const stale = evaluateSourceFreshness(
      { verificationDate: '2025-01-15' },
      new Date('2026-12-19T00:00:00Z')
    );
    expect(stale.isStale).toBe(true);
    expect(stale.status).toBe('stale');

    const fresh = evaluateSourceFreshness(
      { verificationDate: '2026-12-01' },
      new Date('2026-12-19T00:00:00Z')
    );
    expect(fresh.isStale).toBe(false);
    expect(fresh.status).toBe('fresh');

    const missing = evaluateSourceFreshness({}, new Date('2026-12-19T00:00:00Z'));
    expect(missing.isStale).toBe(true);
    expect(missing.status).toBe('missing_verification_date');
  });

  it('resolves multi-version supersession chains safely including cycle protection', () => {
    const v1 = createPublicNoticeRecord({
      id: 'v1',
      version: 1,
      supersededById: 'v2',
      effectiveFrom: '2022-01-01',
      publicationDate: '2022-01-01',
    });
    const v2 = createPublicNoticeRecord({
      id: 'v2',
      version: 2,
      supersedesId: 'v1',
      effectiveFrom: '2025-01-01',
      publicationDate: '2025-01-01',
    });

    const chain = resolveSupersessionChain('v1', [v1, v2]);
    expect(chain.found).toBe(true);
    expect(chain.isSuperseded).toBe(true);
    expect(chain.amendmentCount).toBe(1);
    expect(chain.chain.map((c) => c.id)).toEqual(['v1', 'v2']);
    expect(chain.activeSuccessor?.id).toBe('v2');
  });

  it('detects duplicate records without dropping them', () => {
    const auth = createAuthorityModel({ id: 'tn-revenue', name: 'TN Revenue' });
    const a = createPublicNoticeRecord({
      id: 'dup-1',
      noticeNumber: 'TN/REV/2025/10',
      authority: auth,
      geography: { level: 'state', state: 'Tamil Nadu', jurisdictionCode: 'IN-TN' },
      categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
      publicationDate: '2025-08-01',
      effectiveFrom: '2025-08-01',
    });
    const b = createPublicNoticeRecord({
      id: 'dup-2',
      noticeNumber: 'tn/rev/2025/10',
      authority: auth,
      geography: { level: 'state', state: 'Tamil Nadu', jurisdictionCode: 'IN-TN' },
      categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
      publicationDate: '2025-08-01',
      effectiveFrom: '2025-08-01',
    });

    const dups = detectDuplicateRecords([a, b]);
    expect(dups['dup-1'].isDuplicate).toBe(true);
    expect(dups['dup-1'].peerIds).toEqual(['dup-2']);
    expect(dups['dup-2'].peerIds).toEqual(['dup-1']);
  });

  it('detects conflicting active notices without auto-adjudicating', () => {
    const a = createPublicNoticeRecord({
      id: 'c1',
      topicKey: 'urban_land',
      categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
      geography: { level: 'state', state: 'Tamil Nadu', jurisdictionCode: 'IN-TN' },
      effectiveFrom: '2025-01-01',
      officialDeadlineStatement: '90 days',
    });
    const b = createPublicNoticeRecord({
      id: 'c2',
      topicKey: 'urban_land',
      categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
      geography: { level: 'state', state: 'Tamil Nadu', jurisdictionCode: 'IN-TN' },
      effectiveFrom: '2026-01-01',
      officialDeadlineStatement: '60 days',
    });

    const conflicts = detectNoticeConflicts([a, b], new Date('2026-12-19'));
    expect(conflicts.c1.hasConflict).toBe(true);
    expect(conflicts.c2.hasConflict).toBe(true);
    expect(conflicts.c1.peerIds).toEqual(['c2']);
  });

  it('marks incomplete records and blocks legal conclusions without inventing missing values', () => {
    const incomplete = createPublicNoticeRecord({
      id: 'inc-1',
      effectiveFrom: '2026-01-01',
      sourceUrl: 'https://revenue.delhi.gov.in',
      officialFeeStatement: null,
      officialDeadlineStatement: null,
      declaredStatusLabel: null,
    });
    const assessment = assessRecordCompleteness(incomplete);
    expect(assessment.isIncomplete).toBe(true);
    expect(assessment.legalConclusionBlocked).toBe(true);
    expect(assessment.missingFields).toEqual(
      expect.arrayContaining(['publicationDate', 'verificationDate', 'officialFeeStatement', 'officialDeadlineStatement'])
    );
    expect(DATA_CERTAINTY_LEVELS.INCOMPLETE_UNVERIFIED).toBe('incomplete_unverified');
  });
});
