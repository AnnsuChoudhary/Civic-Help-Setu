import { describe, expect, it } from 'vitest';
import {
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
  NO_VACANCY_GUARANTEE_DISCLAIMER,
  SAMARTH_ENQUIRY_CHECKLIST,
  SAMARTH_FACILITY_RECORDS,
  SAMARTH_SCHEME_RULES,
  SAMARTH_STATUSES,
  buildSafeSamarthAnalyticsEvent,
  buildShareableSamarthPath,
  deleteAllPrivateCareNotes,
  deletePrivateCareNote,
  evaluateSamarthPreparedness,
  evaluateSamarthRecord,
  evaluateSamarthRule,
  exportPrivateCareNotes,
  filterSamarthRecords,
  filterSamarthRules,
  hasForbiddenPersonalData,
  readPrivateCareNotes,
  savePrivateCareNote,
} from './samarthNavigatorService.js';

const FRESH_NOW = new Date('2026-12-23T12:00:00Z');
const STALE_NOW = new Date('2027-06-01T12:00:00Z');

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('samarthNavigatorService (#3705)', () => {
  it('covers all 7 official rule categories and all 36 States/UTs plus IN-CENTRAL', () => {
    const categories = new Set(SAMARTH_SCHEME_RULES.map((r) => r.category));
    expect(categories).toEqual(
      new Set(['eligibility', 'admission', 'services', 'fees', 'safety', 'capacity', 'grievance'])
    );
    expect(INDIA_STATES_AND_UTS).toHaveLength(36);
    expect(SAMARTH_FACILITY_RECORDS).toHaveLength(37);
    expect(SAMARTH_ENQUIRY_CHECKLIST.length).toBeGreaterThanOrEqual(5);
  });

  it('validates official provenance and demotes stale sources after MAX_VERIFICATION_AGE_DAYS', () => {
    const eligibilityRule = SAMARTH_SCHEME_RULES.find((r) => r.id === 'samarth-eligibility');
    const freshEval = evaluateSamarthRule(eligibilityRule, FRESH_NOW);
    expect(freshEval.displayStatus).toBe(SAMARTH_STATUSES.ACTIVE);
    expect(freshEval.isStale).toBe(false);
    expect(freshEval.detailsVisible).toBe(true);

    const staleEval = evaluateSamarthRule(eligibilityRule, STALE_NOW);
    expect(staleEval.displayStatus).toBe(SAMARTH_STATUSES.AWAITING_VERIFICATION);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.detailsVisible).toBe(false);
    expect(staleEval.reasons).toContain('stale_source');
    expect(MAX_VERIFICATION_AGE_DAYS).toBe(90);

    const badUrlEval = evaluateSamarthRecord(
      {
        ...SAMARTH_FACILITY_RECORDS[0],
        officialSourceUrl: 'https://unofficial-blog.example.com/samarth',
      },
      FRESH_NOW
    );
    expect(badUrlEval.displayStatus).toBe(SAMARTH_STATUSES.AWAITING_VERIFICATION);
    expect(badUrlEval.provenanceValid).toBe(false);
  });

  it('filters scheme rules by category and jurisdictions by type, state, status, and query', () => {
    const capacityRules = filterSamarthRules(SAMARTH_SCHEME_RULES, 'capacity', FRESH_NOW);
    expect(capacityRules).toHaveLength(1);
    expect(capacityRules[0].rule.plainLanguageSummary).toContain('maximum batch of 30');
    expect(capacityRules[0].rule.details.join(' ')).toContain('extended limit of 39');

    const centralOnly = filterSamarthRecords(
      SAMARTH_FACILITY_RECORDS,
      { jurisdictionType: 'central_reference' },
      FRESH_NOW
    );
    expect(centralOnly.validationError).toBeNull();
    expect(centralOnly.items).toHaveLength(1);
    expect(centralOnly.items[0].record.jurisdictionCode).toBe('IN-CENTRAL');

    const keralaOnly = filterSamarthRecords(
      SAMARTH_FACILITY_RECORDS,
      { jurisdictionCode: 'KL' },
      FRESH_NOW
    );
    expect(keralaOnly.items).toHaveLength(1);
    expect(keralaOnly.items[0].evaluation.displayStatus).toBe(
      SAMARTH_STATUSES.AWAITING_VERIFICATION
    );
  });

  it('provides non-guaranteeing preparedness guidance for National Trust and non-covered disabilities', () => {
    const covered = evaluateSamarthPreparedness({
      jurisdictionCode: 'KL',
      disabilityCovered: 'yes',
      economicCategory: 'orphan_crisis',
      careType: 'respite_short_term',
      hasUdidOrCert: 'no',
      needsLegalGuardianship: 'yes',
    });
    expect(covered.status).toBe('ready_for_centre_enquiry');
    expect(covered.disclaimer).toBe(NO_VACANCY_GUARANTEE_DISCLAIMER);
    expect(covered.documents.join(' ')).toContain('Legal Guardianship Certificate');
    expect(covered.steps.join(' ')).toContain('urgent support');

    const outside = evaluateSamarthPreparedness({ disabilityCovered: 'no' });
    expect(outside.status).toBe('needs_confirmation');
    expect(outside.summary).toContain('do not determine eligibility');
  });

  it('enforces privacy boundaries on search, notes storage, export/delete, share URLs, and analytics', () => {
    expect(hasForbiddenPersonalData('9876543210')).toBe(true);
    expect(hasForbiddenPersonalData('1234 5678 9012')).toBe(true);
    expect(hasForbiddenPersonalData('family@example.com')).toBe(true);
    expect(hasForbiddenPersonalData('Ask about respite duration')).toBe(false);

    const blockedSearch = filterSamarthRecords(
      SAMARTH_FACILITY_RECORDS,
      { query: '9876543210' },
      FRESH_NOW
    );
    expect(blockedSearch.items).toHaveLength(0);
    expect(blockedSearch.validationError).toContain('Search blocked');

    const storage = createMockStorage();
    const blockedSave = savePrivateCareNote(
      'KL',
      { enquiryStage: 'documents_ready', noteText: 'Call 9876543210' },
      storage
    );
    expect(blockedSave.ok).toBe(false);

    const okSave = savePrivateCareNote(
      'KL',
      { enquiryStage: 'documents_ready', noteText: 'Ask about 30/39 cap and fee terms' },
      storage
    );
    expect(okSave.ok).toBe(true);
    expect(readPrivateCareNotes(storage).KL.noteText).toContain('30/39 cap');

    const exported = exportPrivateCareNotes(storage);
    expect(exported.notes.KL.enquiryStage).toBe('documents_ready');

    expect(deletePrivateCareNote('KL', storage).ok).toBe(true);
    expect(readPrivateCareNotes(storage).KL).toBeUndefined();

    savePrivateCareNote('DL', { noteText: 'Check LLC office' }, storage);
    expect(deleteAllPrivateCareNotes(storage).ok).toBe(true);
    expect(readPrivateCareNotes(storage)).toEqual({});

    const { urlPath, omitted } = buildShareableSamarthPath('/samarth-navigator', {
      state: 'KL',
      status: 'awaiting_verification',
      privateNotes: 'Sensitive family detail',
      q: '9876543210',
    });
    expect(urlPath).toBe('/samarth-navigator?state=KL&status=awaiting_verification');
    expect(omitted).toContain('privateNotes');
    expect(omitted).toContain('q');

    const analytics = buildSafeSamarthAnalyticsEvent('samarth_filter', {
      stateFilter: 'KL',
      privateNotes: 'Should be stripped',
      familyEmail: 'a@b.com',
    });
    expect(analytics).toEqual({ event: 'samarth_filter', stateFilter: 'KL' });
  });
});

describe('Samarth roster and privacy (#3725)', () => {
  it('scopes historical organisations by district and state and suppresses stale data', () => {
    const find = (jurisdictionCode, now) => filterSamarthRecords(
      SAMARTH_FACILITY_RECORDS, { jurisdictionCode, query: 'cachar' }, now
    ).items;
    expect(find('TN', FRESH_NOW)).toHaveLength(0);
    expect(find('AS', FRESH_NOW)[0].evaluation.displayStatus).toBe('awaiting_verification');
    expect(find('AS', STALE_NOW)[0].evaluation.provenanceValid).toBe(false);
    const places = SAMARTH_FACILITY_RECORDS.flatMap(r => r.facilities);
    expect(new Set(places.map(f => f.id)).size).toBe(10);
  });

  it('excludes arbitrary free text even without recognizable ID patterns', () => {
    const secret = 'private family history';
    expect(buildShareableSamarthPath(undefined, { q: secret, state: secret }).urlPath)
      .toBe('/samarth-navigator');
    expect(buildSafeSamarthAnalyticsEvent(secret, { stateFilter: secret, query: secret }))
      .toEqual({ event: 'samarth_navigator_interaction' });
    expect(evaluateSamarthPreparedness({}).status).toBe('needs_confirmation');
  });
});
