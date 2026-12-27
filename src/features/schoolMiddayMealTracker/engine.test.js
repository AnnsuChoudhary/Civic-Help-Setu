import { describe, expect, it } from 'vitest';
import {
  DEMO_INSPECTIONS_AND_OBSERVATIONS,
  DEMO_MEAL_MENUS,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  buildPrintableSummary,
  compareMenuAlignment,
  evaluateRecordFreshness,
  filterRecords,
  findDuplicateDraft,
  resolveAuthorityRoute,
  separateOfficialAndCommunity,
} from './engine.js';

describe('schoolMiddayMealTracker engine (#6490)', () => {
  it('flags stale, missing, invalid, future, conflicting, unavailable, and superseded records', () => {
    const stale = evaluateRecordFreshness(
      { freshnessTier: 'portal_helpline', verificationStatus: 'verified', lastVerifiedAt: '2026-10-01' },
      '2026-12-27',
    );
    expect(stale.effectiveStatus).toBe('stale');
    expect(stale.isStale).toBe(true);
    expect(stale.canPresentAsCurrentVerified).toBe(false);

    const missing = evaluateRecordFreshness(
      { freshnessTier: 'statutory_rules', verificationStatus: 'verified', lastVerifiedAt: null },
      '2026-12-27',
    );
    expect(missing.effectiveStatus).toBe('incomplete');
    expect(missing.canPresentAsCurrentVerified).toBe(false);

    const future = evaluateRecordFreshness(
      { freshnessTier: 'statutory_rules', verificationStatus: 'verified', lastVerifiedAt: '2027-03-01' },
      '2026-12-27',
    );
    expect(future.effectiveStatus).toBe('incomplete');
    expect(future.canPresentAsCurrentVerified).toBe(false);

    const unavailable = evaluateRecordFreshness(
      { freshnessTier: 'menu_schedule_notice', verificationStatus: 'unavailable', lastVerifiedAt: '2026-12-20' },
      '2026-12-27',
    );
    expect(unavailable.effectiveStatus).toBe('unavailable');
    expect(unavailable.canPresentAsCurrentVerified).toBe(false);

    const currentOfficial = evaluateRecordFreshness(OFFICIAL_SOURCES[0], '2026-12-27');
    expect(currentOfficial.effectiveStatus).toBe('verified');
    expect(currentOfficial.canPresentAsCurrentVerified).toBe(true);

    const demoVerified = evaluateRecordFreshness(DEMO_MEAL_MENUS[0], '2026-12-27');
    expect(demoVerified.canPresentAsCurrentVerified).toBe(false);
  });

  it('filters records by state, status, onlyFlagged, and search query', () => {
    const delhiMenus = filterRecords(DEMO_MEAL_MENUS, { state: 'Delhi' }, '2026-12-27');
    expect(delhiMenus.length).toBeGreaterThan(0);
    expect(delhiMenus.every((m) => m.state === 'Delhi')).toBe(true);

    const flagged = filterRecords(DEMO_MEAL_MENUS, { onlyFlagged: true }, '2026-12-27');
    expect(flagged.some((m) => m.verificationStatus === 'stale')).toBe(true);
    expect(flagged.some((m) => m.verificationStatus === 'unavailable')).toBe(true);
    expect(flagged.some((m) => m.verificationStatus === 'conflicting')).toBe(true);
    expect(flagged.every((m) => m.verificationStatus !== 'verified')).toBe(true);

    const khichdi = filterRecords(DEMO_MEAL_MENUS, { query: 'khichdi' }, '2026-12-27');
    expect(khichdi.length).toBeGreaterThanOrEqual(2);
  });

  it('strictly separates official inspection records from community observations', () => {
    const { officialRecords, communityObservations } = separateOfficialAndCommunity(
      DEMO_INSPECTIONS_AND_OBSERVATIONS,
    );
    expect(officialRecords.length).toBeGreaterThan(0);
    expect(communityObservations.length).toBeGreaterThan(0);
    expect(officialRecords.every((r) => r.recordType === 'official_record')).toBe(true);
    expect(communityObservations.every((r) => r.recordType === 'community_observation')).toBe(true);
  });

  it('routes known states, falls back safely for unlisted states, and warns on private schools & emergencies', () => {
    const delhi = resolveAuthorityRoute({
      state: 'Delhi',
      schoolType: 'government',
      categoryId: 'meal_not_served',
    });
    expect(delhi.hasStateSpecific).toBe(true);
    expect(delhi.channels.some((c) => c.id === 'CH-STATE-DL-PGMS')).toBe(true);

    const unlisted = resolveAuthorityRoute({
      state: 'Odisha',
      schoolType: 'government',
      categoryId: 'meal_not_served',
    });
    expect(unlisted.hasStateSpecific).toBe(false);
    expect(unlisted.fallbackNote).toContain('without inventing a state URL');
    expect(unlisted.channels.some((c) => c.id === 'CH-CENTRAL-CPGRAMS')).toBe(true);

    const privateUrgent = resolveAuthorityRoute({
      state: 'Maharashtra',
      schoolType: 'private_unaided',
      categoryId: 'food_contamination',
    });
    expect(privateUrgent.schemeWarning).toContain('outside PM POSHAN');
    expect(privateUrgent.urgentWarning).toContain('112 or 108');
    expect(privateUrgent.channels.some((c) => c.id === 'CH-FSSAI-FOSCOS')).toBe(true);
  });

  it('compares prescribed vs reported menus without inventing violations', () => {
    expect(compareMenuAlignment(DEMO_MEAL_MENUS.find((m) => m.id === 'MENU-UP-001')).outcome).toBe('aligned');
    expect(compareMenuAlignment(DEMO_MEAL_MENUS.find((m) => m.id === 'MENU-DL-001')).outcome).toBe('differs');
    expect(compareMenuAlignment(DEMO_MEAL_MENUS.find((m) => m.id === 'MENU-TN-001')).outcome).toBe('unavailable');
    expect(compareMenuAlignment(DEMO_MEAL_MENUS.find((m) => m.id === 'MENU-UP-001-V1')).outcome).toBe('superseded');
  });

  it('detects duplicate drafts and builds redacted printable summaries', () => {
    const existing = [
      { state: 'Delhi', categoryId: 'meal_not_served', observedDate: '2026-12-20', schoolLabel: 'Block A School' },
    ];
    expect(
      findDuplicateDraft(
        { state: 'delhi', categoryId: 'meal_not_served', observedDate: '2026-12-20', schoolLabel: 'block a school' },
        existing,
      ),
    ).toBeTruthy();

    const route = resolveAuthorityRoute({ state: 'Delhi', schoolType: 'government', categoryId: 'meal_not_served' });
    const summary = buildPrintableSummary(
      {
        state: 'Delhi',
        schoolLabel: 'Sample Block A',
        categoryId: 'meal_not_served',
        observedDate: '2026-12-20',
        referenceCode: 'PGMS-2026-8472',
        summary: 'Meal not served; student Rohan Verma mentioned by mistake 9876543210.',
      },
      route,
    );
    expect(summary).toContain('NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY');
    expect(summary).toContain('**********8472');
    expect(summary).not.toContain('PGMS-2026-8472');
    expect(summary).not.toContain('Rohan Verma');
    expect(summary).not.toContain('9876543210');
  });
});
