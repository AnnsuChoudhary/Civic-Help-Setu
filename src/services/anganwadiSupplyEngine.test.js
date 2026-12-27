import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CHECKLIST_TEMPLATE,
  FRESHNESS_MAX_AGE_DAYS,
} from '../constants/anganwadiSupply.js';
import { ANGANWADI_SOURCE_CATALOG } from '../data/anganwadiSupplyCatalog.js';
import { ANGANWADI_EDGE_FIXTURES } from '../data/anganwadiSupplyFixtures.js';
import {
  addAnganwadiProcessEvent,
  evaluateAnganwadiFreshness,
  evaluateAnganwadiObservation,
  generateAnganwadiSummary,
  getAnganwadiCatalog,
  importAnganwadiSourceBatch,
  mapAnganwadiToAuthorities,
  scanForSensitiveInput,
  searchAnganwadiRecords,
  validateAnganwadiRecord,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from './anganwadiSupplyEngine.js';

const REF_DATE = new Date('2026-12-26T00:00:00Z');

describe('anganwadiSupplyEngine — validation, fixtures, freshness, routing & search', () => {
  it('validates the entire bundled catalog with zero duplicates or invalid links', () => {
    const batch = importAnganwadiSourceBatch(ANGANWADI_SOURCE_CATALOG);
    expect(batch.ok).toBe(true);
    expect(batch.errors).toEqual([]);
    expect(batch.accepted.length).toBe(ANGANWADI_SOURCE_CATALOG.length);
  });

  it('collapses identical duplicate records and rejects conflicting duplicates', () => {
    const same = importAnganwadiSourceBatch([
      ANGANWADI_EDGE_FIXTURES.validMinimal,
      ANGANWADI_EDGE_FIXTURES.validMinimal,
    ]);
    expect(same.ok).toBe(true);
    expect(same.accepted).toHaveLength(1);
    expect(same.deduplicatedIds).toEqual(['AWC-TEST-VALID-001']);

    const conflicting = importAnganwadiSourceBatch(ANGANWADI_EDGE_FIXTURES.duplicateIds);
    expect(conflicting.ok).toBe(false);
    expect(conflicting.errors[0].id).toBe('AWC-TEST-DUP-008');
  });

  it('rejects missing fields, invalid calendar dates, and unsafe URLs via fixtures', () => {
    expect(validateAnganwadiRecord(ANGANWADI_EDGE_FIXTURES.missingFields).valid).toBe(false);
    expect(validateAnganwadiRecord(ANGANWADI_EDGE_FIXTURES.invalidDate).valid).toBe(false);
    expect(validateAnganwadiRecord(ANGANWADI_EDGE_FIXTURES.unsafeUrl).valid).toBe(false);
  });

  it('evaluates configurable freshness intervals and blocks stale, future, or conflicting records from current verified status', () => {
    const fresh = evaluateAnganwadiFreshness(ANGANWADI_EDGE_FIXTURES.validMinimal, REF_DATE);
    expect(fresh.freshnessState).toBe('fresh');
    expect(fresh.canPresentAsCurrentVerified).toBe(true);

    const stale = evaluateAnganwadiFreshness(ANGANWADI_EDGE_FIXTURES.staleSource, REF_DATE);
    expect(stale.freshnessState).toBe('stale');
    expect(stale.isStale).toBe(true);
    expect(stale.canPresentAsCurrentVerified).toBe(false);

    const future = evaluateAnganwadiFreshness(ANGANWADI_EDGE_FIXTURES.futureVerifiedDate, REF_DATE);
    expect(future.freshnessState).toBe('future_dated');
    expect(future.canPresentAsCurrentVerified).toBe(false);

    const conflicting = evaluateAnganwadiFreshness(ANGANWADI_EDGE_FIXTURES.conflictingRecord, REF_DATE);
    expect(conflicting.freshnessState).toBe('unverified_status');
    expect(conflicting.canPresentAsCurrentVerified).toBe(false);

    // Custom tighter policy flags validMinimal (6 days old) when threshold is set to 3 days
    const strict = evaluateAnganwadiFreshness(ANGANWADI_EDGE_FIXTURES.validMinimal, REF_DATE, {
      ...FRESHNESS_MAX_AGE_DAYS,
      state_grievance_portal: 3,
    });
    expect(strict.isStale).toBe(true);
    expect(strict.canPresentAsCurrentVerified).toBe(false);
  });

  it('maps steps across institutional, municipal, district, state, and central authorities and handles unavailable states', () => {
    const upMap = mapAnganwadiToAuthorities({
      issueType: 'thr_shortfall_or_disruption',
      state: 'Uttar Pradesh',
    });
    expect(upMap.hasStateSpecificPortal).toBe(true);
    expect(upMap.unavailableNotice).toBeNull();
    const levels = upMap.steps.map((s) => s.authorityLevel);
    expect(levels).toEqual(expect.arrayContaining(['institutional', 'municipal', 'district', 'state', 'central']));

    const unlistedMap = mapAnganwadiToAuthorities({
      issueType: 'thr_shortfall_or_disruption',
      state: ANGANWADI_EDGE_FIXTURES.unavailableAuthorityState,
    });
    expect(unlistedMap.hasStateSpecificPortal).toBe(false);
    expect(unlistedMap.unavailableNotice).toContain('Lakshadweep');
    expect(unlistedMap.steps.some((s) => s.status === 'unavailable_state_specific')).toBe(true);

    const rtiMap = mapAnganwadiToAuthorities({
      issueType: 'request_stock_or_attendance_records',
      state: 'Tamil Nadu',
    });
    expect(rtiMap.steps.some((s) => s.record?.id === 'AWC-IN-RTI-006')).toBe(true);
  });

  it('performs deterministic search with synonym expansion and ranking explanation', () => {
    const catalog = getAnganwadiCatalog({ referenceDate: REF_DATE });
    const thrSearch = searchAnganwadiRecords(catalog, { query: 'thr', sortBy: 'relevance' });
    expect(thrSearch.items.length).toBeGreaterThan(0);
    expect(thrSearch.items[0].matchExplanation).toContain('Matched fields:');

    const byAuthority = searchAnganwadiRecords(catalog, { sortBy: 'authority_asc' });
    expect(byAuthority.items[0].authorityLevel).toBe('central');
    expect(byAuthority.items.at(-1).authorityLevel).toBe('institutional');

    const byId = searchAnganwadiRecords(catalog, { recordId: 'AWC-HP-HELPLINE-001' });
    expect(byId.items).toHaveLength(1);
    expect(byId.items[0].jurisdiction.state).toBe('Himachal Pradesh');
  });

  it('produces neutral observations without declaring statutory violations or outcomes', () => {
    const obs = evaluateAnganwadiObservation({
      issueType: 'thr_shortfall_or_disruption',
      beneficiaryGroup: 'child_6m_3y',
      scheduleSource: 'conflicting_notices',
      observedStatus: 'unavailable',
      centreAccount: 'available_as_scheduled',
    });
    expect(obs.classification).toBe('reported_observation');
    expect(obs.flags.accountsDiffer).toBe(true);
    expect(obs.flags.conflictingNotices).toBe(true);
    expect(obs.observations.join(' ')).toContain('Seek neutral clarification');
    expect(obs.caveats.join(' ')).toContain('NOT an independently verified finding');
  });

  it('detects sensitive PII and child-health identifiers', () => {
    const check = scanForSensitiveInput(ANGANWADI_EDGE_FIXTURES.piiContaminatedText);
    expect(check.hasSensitiveData).toBe(true);
    expect(check.findings.map((f) => f.type)).toEqual(
      expect.arrayContaining(['aadhaar', 'phone', 'email', 'pan', 'otp_or_password', 'child_health'])
    );
  });

  it('validates user-entered chronology entries and rejects future dates or PII', () => {
    const badFuture = addAnganwadiProcessEvent(
      [],
      { date: '2099-01-01', stage: 'centre_visit_noted', actor: 'community_member_note', note: 'Future' },
      { referenceDate: REF_DATE }
    );
    expect(badFuture.valid).toBe(false);

    const badPii = addAnganwadiProcessEvent(
      [],
      { date: '2026-12-20', stage: 'centre_visit_noted', actor: 'community_member_note', note: 'Call 9876543210' },
      { referenceDate: REF_DATE }
    );
    expect(badPii.valid).toBe(false);

    const ok = addAnganwadiProcessEvent(
      [],
      { date: '2026-12-20', stage: 'centre_visit_noted', actor: 'community_member_note', note: 'Checked menu board' },
      { referenceDate: REF_DATE }
    );
    expect(ok.valid).toBe(true);
    expect(ok.events).toHaveLength(1);
  });

  it('validates public zero-PII corrections, classification appeals, and maintainer field-diff transitions', () => {
    const badCor = validateCorrectionPayload({
      submissionKind: 'source_correction',
      recordId: 'AWC-IN-MWCD-001',
      reason: 'broken_official_link',
      note: 'My phone is 9876543210 and URL fails',
    });
    expect(badCor.valid).toBe(false);

    const goodAppeal = validateCorrectionPayload({
      submissionKind: 'classification_appeal',
      appealTarget: 'authority_route_mapping',
      reason: 'automated_classification_appeal',
      note: 'Block office falls under urban municipal ward ICDS cell rather than rural Panchayat.',
    });
    expect(goodAppeal.valid).toBe(true);

    const target = ANGANWADI_SOURCE_CATALOG[0];
    const staleRev = validateReviewTransition({
      record: target,
      currentReview: { revision: 2, status: 'verified' },
      action: 'correct',
      reason: 'Updated PDF link',
      expectedRevision: 1,
    });
    expect(staleRev.valid).toBe(false);
    expect(staleRev.status).toBe(409);

    const diffCheck = validateReviewTransition({
      record: target,
      currentReview: { revision: 0, status: 'verified' },
      action: 'correct',
      reason: 'Updated verified MWCD URL',
      expectedRevision: 0,
      correctedFields: { url: 'https://wcd.gov.in/' },
      now: REF_DATE,
    });
    expect(diffCheck.valid).toBe(true);
    expect(diffCheck.changes.some((c) => c.field === 'url')).toBe(true);

    expect(validateCorrectionResolution({ resolution: 'resolved', reason: 'Updated source URL' }).valid).toBe(true);
    expect(validateCorrectionResolution({ resolution: 'bad', reason: 'Updated' }).valid).toBe(false);
  });

  it('generates structured summaries preserving full source context and non-submission notice', () => {
    const authorityMap = mapAnganwadiToAuthorities({
      issueType: 'thr_shortfall_or_disruption',
      state: 'Himachal Pradesh',
    });
    const text = generateAnganwadiSummary({
      caseForm: {
        issueType: 'thr_shortfall_or_disruption',
        state: 'Himachal Pradesh',
        observationDate: '2026-12-20',
      },
      authorityMap,
      checklistItems: DEFAULT_CHECKLIST_TEMPLATE,
      checkedIds: { 'awc-chk-coverage': true },
      evidenceItems: [{ name: 'notice.jpg', mimeType: 'image/jpeg', size: 1200, metadataStripped: true }],
      generatedAt: '2026-12-26',
    });
    expect(text).toContain('REPORTED OBSERVATION');
    expect(text).toContain('does NOT submit complaints');
    expect(text).toContain('AWC-HP-HELPLINE-001');
    expect(text).toContain('https://dit.hp.gov.in/cm-helpline/');
    expect(text).toContain('EXIF stripped locally');
  });
});
