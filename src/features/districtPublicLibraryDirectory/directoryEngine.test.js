import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  FORBIDDEN_LIVE_FIELDS,
  UNKNOWN_VALUE_LABEL,
  buildDirectoryRecords,
  buildSourceAuditRows,
  createFeedbackEntry,
  evaluateSourceFreshness,
  filterDirectoryRecords,
  formatCurrencyOrUnknown,
  formatFeedbackSlip,
  getFilterOptions,
  validateFeedbackDraft,
} from './directoryEngine.js';
import { OFFICIAL_SYSTEM_REFERENCES } from './catalog.js';
import { clearDirectoryState, loadDirectoryState, saveDirectoryState } from './storage.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('districtPublicLibraryDirectory engine', () => {
  const records = buildDirectoryRecords({ referenceDate: '2026-12-27' });

  it('contains both official references and clearly marked illustrative samples', () => {
    expect(records.some((r) => r.dataKind === 'official_reference')).toBe(true);
    expect(records.some((r) => r.dataKind === 'illustrative_sample')).toBe(true);
  });

  it('never fabricates live seat counts or occupancy fields', () => {
    for (const rec of records) {
      for (const field of FORBIDDEN_LIVE_FIELDS) {
        expect(rec[field]).toBeUndefined();
      }
    }
  });

  it('correctly classifies fresh, aging, stale, overdue, and unavailable sources', () => {
    expect(evaluateSourceFreshness('https://dpl.gov.in', '2026-10-15', 'active', '2026-12-27').status).toBe('fresh');
    expect(evaluateSourceFreshness('https://dpl.gov.in', '2026-08-14', 'active', '2026-12-27').status).toBe('aging');
    expect(evaluateSourceFreshness('https://rrrlf.nic.in', '2026-04-10', 'active', '2026-12-27').status).toBe('stale');
    expect(evaluateSourceFreshness('https://statelibrary.kerala.gov.in/rules', '2024-01-10', 'active', '2026-12-27').status).toBe('overdue');
    expect(evaluateSourceFreshness('', '', 'unavailable', '2026-12-27').status).toBe('unavailable');
    expect(evaluateSourceFreshness('https://example.gov.in', '', 'active', '2026-12-27').status).toBe('unavailable');
  });

  it('filters by state, department, accessibility, digital resources, freshness, and query', () => {
    const options = getFilterOptions(records);
    expect(options.states).toContain('Delhi');
    expect(options.departments.some((d) => d.id === 'district_authority')).toBe(true);

    const delhi = filterDirectoryRecords(records, { ...DEFAULT_FILTERS, state: 'Delhi' });
    expect(delhi.length).toBeGreaterThanOrEqual(1);
    expect(delhi.every((r) => r.state === 'Delhi')).toBe(true);

    const stale = filterDirectoryRecords(records, { ...DEFAULT_FILTERS, freshness: 'stale_or_overdue' });
    expect(stale.some((r) => r.id === 'kerala-state-central-library-trivandrum')).toBe(true);
    expect(stale.some((r) => r.id === 'sample-district-central-library-stale')).toBe(true);

    const unavailable = filterDirectoryRecords(records, { ...DEFAULT_FILTERS, freshness: 'unavailable' });
    expect(unavailable.some((r) => r.id === 'sample-block-branch-library-unavailable')).toBe(true);

    const accessible = filterDirectoryRecords(records, {
      ...DEFAULT_FILTERS,
      accessibility: { ...DEFAULT_FILTERS.accessibility, wheelchair: true, braille: true },
    });
    expect(accessible.every((r) => r.accessibility.wheelchairAccessible && r.accessibility.brailleSection)).toBe(true);

    const empty = filterDirectoryRecords(records, { ...DEFAULT_FILTERS, query: 'zzznonexistentlibrary999' });
    expect(empty).toHaveLength(0);
  });

  it('renders explicit unknown labels for unrecorded fees/deposits', () => {
    expect(formatCurrencyOrUnknown(null)).toBe(UNKNOWN_VALUE_LABEL);
    expect(formatCurrencyOrUnknown(0)).toBe('Free (₹0)');
    expect(formatCurrencyOrUnknown(100)).toBe('₹100');
  });

  it('validates feedback drafts, blocks reading history, detects duplicates, and formats honest slips', () => {
    const invalid = validateFeedbackDraft({ libraryId: '', category: 'bad', locationZone: '', description: 'short' });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.libraryId).toBeTruthy();
    expect(invalid.errors.category).toBeTruthy();
    expect(invalid.errors.locationZone).toBeTruthy();
    expect(invalid.errors.description).toBeTruthy();

    const readingHist = validateFeedbackDraft({
      libraryId: 'delhi-public-library-central',
      category: 'other_service_barrier',
      locationZone: 'Front desk',
      description: 'My borrowing history is missing some books I borrowed last week.',
    });
    expect(readingHist.valid).toBe(false);
    expect(readingHist.readingHistoryDetected).toBe(true);

    const valid = validateFeedbackDraft({
      libraryId: 'delhi-public-library-central',
      category: 'ramp_or_wheelchair_access',
      severity: 'high',
      locationZone: 'Main Entrance Ramp',
      description: 'Temporary metal barricade blocks wheelchair passage at the entrance ramp.',
      evidenceUrl: 'https://dpl.gov.in/notice?ref=abc',
    });
    expect(valid.valid).toBe(true);

    const dpl = records.find((r) => r.id === 'delhi-public-library-central');
    const entry = createFeedbackEntry(valid.sanitizedDraft, dpl, '2026-12-27T00:00:00Z');
    expect(entry.submittedToGovernment).toBe(false);
    expect(entry.eligibilityVerified).toBe(false);
    expect(entry.submissionStatus).toBe('draft_local');

    const dup = validateFeedbackDraft(valid.sanitizedDraft, [entry]);
    expect(dup.duplicate).toBeTruthy();

    const slip = formatFeedbackSlip(entry, dpl);
    expect(slip).toContain('NOT an official ticket');
    expect(slip).toContain('does NOT submit membership applications');
    expect(slip).toContain('https://dpl.gov.in/membership-rules');
    expect(slip).not.toContain('?ref=abc');
  });

  it('handles consent-gated storage, corrupt JSON recovery, and erasure', () => {
    const store = makeMemoryStorage();
    expect(loadDirectoryState(store).state.consentGranted).toBe(false);

    // Without consent, drafts are never persisted.
    saveDirectoryState(
      {
        consentGranted: false,
        feedbackDrafts: [{ id: '1', previewCode: 'LOCAL-LIB-1', locationZone: 'Ramp', description: 'Blocked ramp area.' }],
      },
      store,
    );
    expect(loadDirectoryState(store).state.feedbackDrafts).toHaveLength(0);

    // Corrupt storage recovers cleanly with warning.
    store.setItem('chs_district_library_dir_v1', '{broken-json');
    const broken = loadDirectoryState(store);
    expect(broken.ok).toBe(false);
    expect(broken.error).toBeTruthy();

    // Clearing wipes everything.
    clearDirectoryState(store);
    expect(loadDirectoryState(store).state.feedbackDrafts).toHaveLength(0);
  });

  it('builds complete source audit rows including system references and libraries', () => {
    const audit = buildSourceAuditRows(records, OFFICIAL_SYSTEM_REFERENCES, '2026-12-27');
    expect(audit.length).toBe(records.length + OFFICIAL_SYSTEM_REFERENCES.length);
  });
});
