import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_TYPES,
  CONTRACT_CATEGORIES,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  GEOGRAPHY_LEVELS,
  NON_INFERENCE_POLICY,
  OBSERVATION_CATEGORIES,
  RECORD_VERIFICATION_STATUSES,
  createAuthorityModel,
  createBusServiceContractModel,
  createCategoryModel,
  createEffectiveDatesModel,
  createGeographyModel,
  createSupersessionEntry,
  hasCompleteDatedSource,
  listUnavailableContractFields,
} from './busContractModels.js';
import { BUS_CONTRACT_RECORDS } from './busContractFixtures.js';

describe('busContractModels (#3825)', () => {
  it('constructs reusable frozen models for geography, authority, category, status, and effective dates', () => {
    const geo = createGeographyModel({
      id: 'geo-1',
      level: GEOGRAPHY_LEVELS.CITY,
      state: 'Karnataka',
      city: 'Bengaluru',
      zoneOrWard: 'Mahadevapura',
    });
    const auth = createAuthorityModel({
      id: 'auth-1',
      name: 'BMTC',
      shortCode: 'BMTC',
      jurisdictionId: geo.id,
      authorityType: AUTHORITY_TYPES.STATE_TRANSPORT_UNDERTAKING,
      officialPortalUrl: 'https://mybmtc.karnataka.gov.in/',
    });
    const cat = createCategoryModel({
      id: 'scheduled_headway',
      domain: 'contract',
      label: 'Scheduled Headway',
    });
    const dates = createEffectiveDatesModel({
      publishedAt: '2026-11-18',
      effectiveFrom: '2026-12-01',
      lastVerifiedAt: '2026-12-01',
    });

    expect(Object.isFrozen(geo)).toBe(true);
    expect(Object.isFrozen(auth)).toBe(true);
    expect(Object.isFrozen(cat)).toBe(true);
    expect(dates.stalenessThresholdDays).toBe(DEFAULT_STALENESS_THRESHOLD_DAYS);
    expect(auth.grievanceResponseDeadline).toBeNull();
    expect(CONTRACT_CATEGORIES.length).toBeGreaterThanOrEqual(4);
    expect(OBSERVATION_CATEGORIES.length).toBeGreaterThanOrEqual(5);
  });

  it('never invents missing fees, deadlines, headways, or legal conclusions on incomplete records', () => {
    const empty = createBusServiceContractModel({
      id: 'incomplete-1',
      routeCode: 'TEST-01',
      status: RECORD_VERIFICATION_STATUSES.INCOMPLETE_RECORD,
    });

    expect(empty.publishedHeadwayPeakMins).toBeNull();
    expect(empty.penaltyOrFeeClause).toBeNull();
    expect(empty.passengerRedressDeadline).toBeNull();
    expect(empty.passengerEntitlementNote).toBeNull();
    expect(hasCompleteDatedSource(empty)).toBe(false);
    expect(listUnavailableContractFields(empty)).toEqual([
      'publishedHeadwayPeakMins',
      'firstTripTime',
      'lastTripTime',
      'slaBenchmarkNote',
      'penaltyOrFeeClause',
      'passengerRedressDeadline',
      'passengerEntitlementNote',
    ]);
    expect(NON_INFERENCE_POLICY.noLegalConclusion).toMatch(/do not determine legal breach/i);
  });

  it('retains supersession history and dated source URLs in fixture records', () => {
    const amended = BUS_CONTRACT_RECORDS.find((r) => r.id === 'blr-bmtc-500d');
    expect(amended).toBeTruthy();
    expect(hasCompleteDatedSource(amended)).toBe(true);
    expect(amended.officialSource.supersessionHistory).toHaveLength(1);
    expect(amended.officialSource.supersessionHistory[0].supersededById).toBe('BMTC/TRAFFIC/AMD/2026-88');

    const supEntry = createSupersessionEntry({ version: '2.0', changeSummary: 'Revised peak hours' });
    expect(supEntry.version).toBe('2.0');
  });
});
