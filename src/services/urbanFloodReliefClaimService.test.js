import { describe, expect, it } from 'vitest';
import {
  ACCESSIBILITY_GUIDANCE,
  DAMAGE_CATEGORIES,
  EMERGENCY_ROUTES,
  ERROR_STATES,
  FIXTURES,
  INSPECTION_TIMELINE_GUIDE,
  JURISDICTIONS,
  MESSAGES,
  OFFICIAL_RELIEF_LINKS,
  RECOVERY_ROUTES,
  SOURCE_STATUS,
  SUPPORTED_LOCALES,
  TRANSLATION_KEYS,
} from '../data/urbanFloodReliefClaimData.js';
import {
  AGING_AFTER_DAYS,
  DEFAULT_NOW,
  ERROR_CODES,
  MAX_PHOTOS_PER_ITEM,
  OBSERVATION_STATUS_LABELS,
  STALE_AFTER_DAYS,
  UrbanFloodReliefError,
  buildLowBandwidthPayload,
  createUrbanFloodReliefStore,
  damageFingerprint,
  detectSensitiveData,
  detectSensitiveText,
  evaluateFixtureSources,
  evaluateSourceFreshness,
  evaluateSources,
  formatChronologyExport,
  getAccessibilityLabels,
  getErrorState,
  getFixture,
  getLocalizedChecklists,
  getLocalizedSteps,
  getModuleGuide,
  getOfficialReliefLinks,
  getRouteContext,
  getStatusLabel,
  isValidDateOnly,
  listJurisdictions,
  normalizeLocale,
  redactSensitiveText,
  resolveAuthoritativeFacts,
  resolveFact,
  resolveJurisdiction,
  resolveMessage,
  stripPhotoMetadata,
  toDateOnly,
  translate,
  validateDamageInput,
} from './urbanFloodReliefClaimService.js';

const setupCase = (store, overrides = {}) =>
  store.createCase({ jurisdictionId: 'DL', locale: 'en', ...overrides });

describe('data model, jurisdictions and official source metadata', () => {
  it('models explicit authority, geography, service categories and effective period per jurisdiction', () => {
    const jurisdictions = listJurisdictions();
    expect(jurisdictions.length).toBeGreaterThanOrEqual(5);
    for (const jurisdiction of jurisdictions) {
      expect(typeof jurisdiction.authority.name).toBe('string');
      expect(jurisdiction.authority.type).toBe('government');
      expect(jurisdiction.geography.country).toBe('India');
      expect(Array.isArray(jurisdiction.serviceCategories)).toBe(true);
      expect(jurisdiction.serviceCategories.length).toBeGreaterThan(0);
      expect(jurisdiction.effectivePeriod.publishedAt).toBeTruthy();
      expect(jurisdiction.effectivePeriod.effectiveFrom).toBeTruthy();
      expect(isValidDateOnly(toDateOnly(jurisdiction.effectivePeriod.verifiedAt))).toBe(true);
      expect(Array.isArray(jurisdiction.emergencyRouteIds)).toBe(true);
      expect(Array.isArray(jurisdiction.recoveryRouteIds)).toBe(true);
    }
    expect(listJurisdictions().map((j) => j.id)).toEqual(expect.arrayContaining(['IN', 'DL', 'MH-MUM', 'TN-CHN']));
  });

  it('resolves aliases and leaves unknown jurisdictions explicitly unknown', () => {
    expect(resolveJurisdiction('Delhi').jurisdiction.id).toBe('DL');
    expect(resolveJurisdiction('Brihanmumbai').jurisdiction.id).toBe('MH-MUM');
    expect(resolveJurisdiction('  chennai ').jurisdiction.id).toBe('TN-CHN');
    expect(resolveJurisdiction('New Delhi').status).toBe('verified');

    const unknown = resolveJurisdiction('Atlantis');
    expect(unknown.status).toBe('unknown');
    expect(unknown.jurisdiction).toBeNull();
    expect(unknown.messageKey).toBe('error.unknownJurisdiction');
  });

  it('keeps every route and official link explicit about source url and dates', () => {
    expect(EMERGENCY_ROUTES.length).toBeGreaterThan(0);
    expect(RECOVERY_ROUTES.length).toBeGreaterThan(0);
    for (const route of [...EMERGENCY_ROUTES, ...RECOVERY_ROUTES]) {
      expect(route.source.url).toMatch(/^https:\/\//);
      expect(isValidDateOnly(route.source.publicationDate)).toBe(true);
      expect(isValidDateOnly(route.source.effectiveFrom)).toBe(true);
      expect(isValidDateOnly(route.source.verifiedAt)).toBe(true);
      expect(route.authority.name).toBeTruthy();
      expect(route.geography.country).toBe('India');
      expect(route.effectivePeriod.publishedAt).toBeTruthy();
      // No unverified amount/deadline/eligibility assertions are shipped.
      expect(route.statedFields).toEqual({});
    }
    for (const link of OFFICIAL_RELIEF_LINKS) {
      expect(link.url).toMatch(/^https:\/\//);
      expect(isValidDateOnly(link.publicationDate)).toBe(true);
      expect(isValidDateOnly(link.effectiveFrom)).toBe(true);
      expect(isValidDateOnly(link.verifiedAt)).toBe(true);
      expect(link.isOfficial).toBe(true);
      expect(link.origin).toBe('official');
      expect(link.authority.name).toBeTruthy();
      expect(link.serviceCategory).toBeTruthy();
    }
    expect(new Set(OFFICIAL_RELIEF_LINKS.map((l) => l.id)).size).toBe(OFFICIAL_RELIEF_LINKS.length);
  });

  it('ships fixture/error-state definitions and a privacy-preserving module disclaimer', () => {
    expect(ERROR_STATES.length).toBeGreaterThanOrEqual(8);
    for (const errorState of ERROR_STATES) {
      expect(errorState.code).toBeTruthy();
      expect(errorState.messageKey).toMatch(/^error\./);
      expect(getErrorState(errorState.code).code).toBe(errorState.code);
    }
    expect(getErrorState('unknown_code').messageKey).toBe('error.generic');
    expect(FIXTURES.staleSource.isFixture).toBe(true);
    expect(getFixture('staleSource').id).toBe('fixture-stale-ward-notice');
    expect(() => getFixture('doesNotExist')).toThrowError(UrbanFloodReliefError);
    expect(INSPECTION_TIMELINE_GUIDE.privateRule).toMatch(/Private milestones/);
  });
});

describe('jurisdiction-aware emergency and recovery routes', () => {
  it('keeps emergency and recovery routes separate for a verified jurisdiction', () => {
    const context = getRouteContext('DL', { now: DEFAULT_NOW, locale: 'en' });
    expect(context.status).toBe('verified');
    expect(context.emergencyRoutes.length).toBeGreaterThan(0);
    expect(context.recoveryRoutes.length).toBeGreaterThan(0);
    expect(context.emergencyRoutes.every((route) => route.routeType === 'emergency')).toBe(true);
    expect(context.recoveryRoutes.every((route) => route.routeType === 'recovery')).toBe(true);
    expect(context.routes.map((r) => r.routeType)).toEqual([
      ...context.emergencyRoutes.map(() => 'emergency'),
      ...context.recoveryRoutes.map(() => 'recovery'),
    ]);
    expect(context.emergencyRoutes.some((r) => r.id.startsWith('rec-'))).toBe(false);
    expect(context.recoveryRoutes.some((r) => r.id.startsWith('em-'))).toBe(false);
    expect(context.emergencyRoutes[0].authority.name).toBeTruthy();
    expect(context.emergencyRoutes[0].freshness.status).toBe(SOURCE_STATUS.CURRENT);
    expect(context.stepsByRoute.emergency.length).toBe(5);
    expect(context.stepsByRoute.recovery.length).toBe(5);
    expect(context.stepsByRoute.emergency[0]).not.toBe(context.stepsByRoute.recovery[0]);
  });

  it('filters by route type and rejects unknown route types', () => {
    const emergencyOnly = getRouteContext('DL', { routeType: 'emergency' });
    expect(emergencyOnly.routes).toHaveLength(emergencyOnly.emergencyRoutes.length);
    expect(emergencyOnly.routes.every((r) => r.routeType === 'emergency')).toBe(true);
    const recoveryOnly = getRouteContext('DL', { routeType: 'recovery' });
    expect(recoveryOnly.routes.every((r) => r.routeType === 'recovery')).toBe(true);
    expect(() => getRouteContext('DL', { routeType: 'other' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD })
    );
  });

  it('returns no guidance and a clear warning for unknown jurisdictions', () => {
    const context = getRouteContext('Missing City');
    expect(context.status).toBe('unknown');
    expect(context.jurisdictionVerified).toBe(false);
    expect(context.emergencyRoutes).toEqual([]);
    expect(context.recoveryRoutes).toEqual([]);
    expect(context.routes).toEqual([]);
    expect(context.messageKey).toBe('error.unknownJurisdiction');
    expect(context.warning).toBeTruthy();

    const links = getOfficialReliefLinks('Missing City');
    expect(links.status).toBe('unknown');
    expect(links.links).toEqual([]);
    expect(links.warning).toBeTruthy();
  });

  it('clears old route guidance and selected route when the jurisdiction changes', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store, { jurisdictionId: 'Delhi' });
    expect(created.jurisdictionId).toBe('DL');
    const delhiContext = store.getCaseRouteContext(created.id);
    const route = store.selectRoute(created.id, 'em-delhi-ddma');
    expect(route.route.id).toBe('em-delhi-ddma');

    const changed = store.changeJurisdiction(created.id, 'Mumbai');
    expect(changed.changed).toBe(true);
    expect(changed.previousJurisdictionId).toBe('DL');
    expect(changed.clearedRouteId).toBe('em-delhi-ddma');
    expect(changed.case.jurisdictionId).toBe('MH-MUM');
    expect(changed.case.selectedRouteId).toBeNull();
    const mumbai = listJurisdictions().find((j) => j.id === 'MH-MUM');
    expect(
      changed.routeContext.emergencyRoutes.every((r) => mumbai.emergencyRouteIds.includes(r.id))
    ).toBe(true);
    expect(changed.routeContext.emergencyRoutes.some((r) => r.id === 'em-mumbai-bmc')).toBe(true);
    expect(changed.routeContext.emergencyRoutes.some((r) => r.id === 'em-delhi-ddma')).toBe(false);
    expect(changed.routeContext.recoveryRoutes.some((r) => r.id === 'rec-delhi-ddma-damage')).toBe(false);

    const links = store.getCaseOfficialLinks(created.id);
    expect(links.jurisdictionId).toBe('MH-MUM');
    expect(links.links.some((l) => l.id === 'link-mumbai-bmc')).toBe(true);
    expect(links.links.some((l) => l.id === 'link-delhi-ddma')).toBe(false);
    expect(links.links.some((l) => l.id === 'link-delhi-revenue')).toBe(false);

    expect(() => store.selectRoute(created.id, 'em-delhi-ddma')).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.NOT_FOUND })
    );
    expect(delhiContext.emergencyRoutes.length).toBeGreaterThan(0);
    const audit = store.getAuditHistory({ caseId: created.id });
    expect(audit.map((event) => event.action)).toContain('jurisdiction_changed');
  });

  it('moves to an unknown jurisdiction without leaking prior guidance', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    store.selectRoute(created.id, 'em-112-immediate-danger');
    const changed = store.changeJurisdiction(created.id, 'Atlantis');
    expect(changed.case.jurisdictionVerified).toBe(false);
    expect(changed.case.jurisdictionStatus).toBe('unknown');
    expect(changed.case.selectedRouteId).toBeNull();
    expect(changed.warning).toBeTruthy();
    expect(changed.routeContext.status).toBe('unknown');
    expect(changed.routeContext.routes).toEqual([]);
    expect(store.getCaseOfficialLinks(created.id).links).toEqual([]);
    expect(() => store.selectRoute(created.id, 'em-112-immediate-danger')).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.UNKNOWN_JURISDICTION })
    );
  });

  it('marks older official timeline records as outside the current jurisdiction after a change', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    store.addOfficialTimelineRecord(created.id, getFixture('officialTimelineRecord'));
    store.changeJurisdiction(created.id, 'Puducherry');
    const official = store.listTimeline(created.id).find((entry) => entry.isOfficial);
    expect(official.outsideCurrentJurisdiction).toBe(true);
  });
});

describe('source freshness, staleness, conflicts and authoritative facts', () => {
  const baseSource = {
    id: 'test-source',
    title: 'Test official notice',
    url: 'https://example.gov.in/test-notice',
    publisher: 'Test Authority',
    jurisdictionId: 'DL',
    serviceCategory: 'Recovery Claim',
    publicationDate: '2026-06-01',
    effectiveFrom: '2026-06-01',
    effectiveTo: null,
    verifiedAt: '2026-12-01',
    availability: 'available',
    isOfficial: true,
    origin: 'official',
  };

  it('classifies current, aging, stale, expired, upcoming, unknown, unavailable and invalid sources', () => {
    expect(evaluateSourceFreshness(baseSource, { now: DEFAULT_NOW }).status).toBe('current');
    expect(
      evaluateSourceFreshness({ ...baseSource, verifiedAt: '2026-08-01' }, { now: DEFAULT_NOW }).status
    ).toBe('aging');
    const stale = evaluateSourceFreshness(
      { ...baseSource, verifiedAt: '2026-01-01', publicationDate: '2026-01-01', effectiveFrom: '2026-01-01' },
      { now: DEFAULT_NOW }
    );
    expect(stale.status).toBe('stale');
    expect(stale.usableAsCurrent).toBe(false);
    expect(stale.daysSinceVerification).toBeGreaterThan(STALE_AFTER_DAYS);

    const expired = evaluateSourceFreshness(
      { ...baseSource, effectiveFrom: '2025-01-01', effectiveTo: '2025-12-31', publicationDate: '2025-01-01' },
      { now: DEFAULT_NOW }
    );
    expect(expired.status).toBe('expired');
    expect(expired.usableAsCurrent).toBe(false);

    const upcoming = evaluateSourceFreshness(
      { ...baseSource, effectiveFrom: '2027-01-01', publicationDate: '2026-12-01' },
      { now: DEFAULT_NOW }
    );
    expect(upcoming.status).toBe('upcoming');

    const unknown = evaluateSourceFreshness({ ...baseSource, verifiedAt: null }, { now: DEFAULT_NOW });
    expect(unknown.status).toBe('unknown');

    const unavailable = evaluateSourceFreshness(
      { ...baseSource, availability: 'unavailable', url: null },
      { now: DEFAULT_NOW }
    );
    expect(unavailable.status).toBe('unavailable');

    const invalid = evaluateSourceFreshness({ ...baseSource, url: 'not-a-url' }, { now: DEFAULT_NOW });
    expect(invalid.status).toBe('invalid');
    expect(invalid.reasons).toContain('invalid_url');
    expect(evaluateSourceFreshness({ ...baseSource, verifiedAt: '2027-01-01' }, { now: DEFAULT_NOW }).status).toBe(
      'invalid'
    );
    expect(evaluateSourceFreshness({ ...baseSource, verifiedAt: '2026-02-30' }, { now: DEFAULT_NOW }).status).toBe(
      'invalid'
    );
  });

  it('handles fixture sources for stale, conflicting, unavailable and incomplete data', () => {
    const stale = evaluateFixtureSources('staleSource')[0];
    expect(stale.status).toBe('expired');
    expect(stale.usableAsCurrent).toBe(false);

    const conflicts = evaluateFixtureSources('conflictingSources');
    expect(conflicts).toHaveLength(2);
    expect(conflicts.every((entry) => entry.status === 'conflicting')).toBe(true);
    expect(conflicts[0].conflictingWith).toEqual(['fixture-conflict-b']);

    const unavailable = evaluateFixtureSources('unavailableSource')[0];
    expect(unavailable.status).toBe('unavailable');

    const incomplete = evaluateFixtureSources('incompleteSource')[0];
    expect(incomplete.status).toBe('invalid');
  });

  it('marks sources with conflicting statements in the same group as conflicting even when dates are fresh', () => {
    const evaluations = evaluateSources(FIXTURES.conflictingSources, { now: DEFAULT_NOW });
    expect(evaluations.map((entry) => entry.status)).toEqual(['conflicting', 'conflicting']);
    expect(evaluations[0].isCurrent).toBe(false);
    expect(evaluations[0].usableAsCurrent).toBe(false);
  });

  it('resolves a fact only when a current authoritative source expressly states it', () => {
    const current = resolveFact({
      sources: [getFixture('authoritativeCurrentSource')],
      field: 'deadline',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(current.status).toBe('current');
    expect(current.value).toBe('2027-01-15');
    expect(current.sourceId).toBe('fixture-current-guidance');
    expect(current.inferred).toBe(false);

    const unknownField = resolveFact({
      sources: [getFixture('authoritativeCurrentSource')],
      field: 'hearingOutcome',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(unknownField.status).toBe('unknown');
    expect(unknownField.value).toBeNull();
    expect(unknownField.reason).toBe('not_stated_in_current_source');
  });

  it('never serves values from stale, expired, conflicting, unavailable or unknown sources', () => {
    const stale = resolveFact({
      sources: [{ ...baseSource, verifiedAt: '2025-01-01', authoritativeFields: { amount: 'stale amount' } }],
      field: 'amount',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(stale.status).toBe('stale');
    expect(stale.value).toBeNull();
    expect(stale.inferred).toBe(false);

    const aging = resolveFact({
      sources: [{ ...baseSource, verifiedAt: '2026-08-01', authoritativeFields: { amount: 'aging amount' } }],
      field: 'amount',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(aging.status).toBe('aging');
    expect(aging.value).toBeNull();

    const expired = resolveFact({
      sources: [getFixture('staleSource')],
      field: 'deadline',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(expired.status).toBe('expired');
    expect(expired.value).toBeNull();

    const conflicting = resolveFact({
      sources: FIXTURES.conflictingSources,
      field: 'deadline',
      jurisdictionId: 'DL',
      serviceCategory: 'Inspection Follow-up',
      now: DEFAULT_NOW,
    });
    expect(conflicting.status).toBe('conflicting');
    expect(conflicting.value).toBeNull();
    expect(conflicting.conflictingSourceIds).toEqual(['fixture-conflict-a', 'fixture-conflict-b']);

    const unavailable = resolveFact({
      sources: [getFixture('unavailableSource')],
      field: 'deadline',
      jurisdictionId: 'DL',
      serviceCategory: 'Relief Information',
      now: DEFAULT_NOW,
    });
    expect(unavailable.status).toBe('unavailable');
    expect(unavailable.value).toBeNull();

    const noSource = resolveFact({
      sources: [],
      field: 'amount',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(noSource.status).toBe('unknown');
    expect(noSource.value).toBeNull();
    expect(noSource.reason).toBe('no_matching_source');
  });

  it('treats conflicting field values from two fresh sources as conflicting without picking one', () => {
    const sourceA = {
      ...baseSource,
      id: 'a',
      authoritativeFields: { amount: '5000' },
    };
    const sourceB = {
      ...baseSource,
      id: 'b',
      url: 'https://example.gov.in/test-notice-b',
      publicationDate: '2026-06-02',
      effectiveFrom: '2026-06-02',
      verifiedAt: '2026-12-02',
      authoritativeFields: { amount: '7000' },
    };
    const fact = resolveFact({
      sources: [sourceA, sourceB],
      field: 'amount',
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(fact.status).toBe('conflicting');
    expect(fact.value).toBeNull();
    expect(fact.reason).toBe('conflicting_field_values');

    const facts = resolveAuthoritativeFacts({
      sources: [{ ...baseSource, authoritativeFields: { amount: '5000' } }],
      fields: ['amount', 'eligibility'],
      jurisdictionId: 'DL',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(facts.amount.status).toBe('current');
    expect(facts.eligibility.status).toBe('unknown');
    expect(facts.eligibility.value).toBeNull();
  });

  it('respects jurisdiction and service category filters when resolving facts', () => {
    const wrongJurisdiction = resolveFact({
      sources: [getFixture('authoritativeCurrentSource')],
      field: 'deadline',
      jurisdictionId: 'TN-CHN',
      serviceCategory: 'Recovery Claim',
      now: DEFAULT_NOW,
    });
    expect(wrongJurisdiction.status).toBe('unknown');
    expect(wrongJurisdiction.value).toBeNull();

    const wrongCategory = resolveFact({
      sources: [getFixture('authoritativeCurrentSource')],
      field: 'deadline',
      jurisdictionId: 'DL',
      serviceCategory: 'Household Damage Assessment',
      now: DEFAULT_NOW,
    });
    expect(wrongCategory.status).toBe('unknown');
    expect(wrongCategory.value).toBeNull();
  });
});

describe('household damage inventory and photo metadata privacy', () => {
  it('validates a complete damage entry and records private provenance', () => {
    const normalized = validateDamageInput(getFixture('damageItem'), { now: DEFAULT_NOW });
    expect(normalized.categoryId).toBe('contents');
    expect(normalized.categoryLabel).toBe('Household contents');
    expect(normalized.severity).toBe('moderate');
    expect(normalized.observedOn).toBe('2026-12-15');
    expect(normalized.origin).toBe('user_entered');
    expect(normalized.visibility).toBe('private');
    expect(normalized.photos).toHaveLength(1);
    expect(damageFingerprint(normalized)).toBe('contents|fixture sofa set|2026-12-15');
  });

  it('strips GPS, device, EXIF, serial, filename and time metadata from photos', () => {
    const normalized = validateDamageInput(getFixture('damageItemWithMetadata'), { now: DEFAULT_NOW });
    const photo = normalized.photos[0];
    expect(photo.capturedOn).toBe('2026-12-15');
    expect(photo.metadataStripped).toBe(true);
    expect(photo.strippedFields).toEqual(
      expect.arrayContaining(['gps', 'cameraModel', 'deviceSerial', 'exif', 'fileName'])
    );
    expect(photo.gps).toBeUndefined();
    expect(photo.cameraModel).toBeUndefined();
    expect(photo.deviceSerial).toBeUndefined();
    expect(photo.exif).toBeUndefined();
    expect(photo.fileName).toBeUndefined();
    const serialized = JSON.stringify(photo);
    expect(serialized).not.toContain('28.6139');
    expect(serialized).not.toContain('FixtureCam');
    expect(serialized).not.toContain('FIXTURE-SERIAL');
    expect(serialized).not.toContain('fixture-owner-name');
    expect(serialized).not.toContain('T14:33');
  });

  it('refuses raw image data and unsupported media types', () => {
    expect(() => stripPhotoMetadata(getFixture('photoWithRawData'), { now: DEFAULT_NOW })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.RAW_IMAGE_NOT_STORED, messageKey: 'error.rawImage' })
    );
    expect(() =>
      stripPhotoMetadata(
        { caption: 'raw bytes field', mediaType: 'jpeg', bytes: 'AAAA' },
        { now: DEFAULT_NOW }
      )
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.RAW_IMAGE_NOT_STORED }));
    expect(() =>
      stripPhotoMetadata({ mediaType: 'exe', caption: 'unsupported' }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
  });

  it('rejects incomplete records with field-level errors', () => {
    try {
      validateDamageInput(getFixture('incompleteDamageItem'), { now: DEFAULT_NOW });
      throw new Error('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(UrbanFloodReliefError);
      expect(error.code).toBe(ERROR_CODES.INCOMPLETE_RECORD);
      expect(error.messageKey).toBe('error.incomplete');
      expect(error.details.fields).toHaveProperty('categoryId');
      expect(error.details.fields).toHaveProperty('itemLabel');
      expect(error.details.fields).toHaveProperty('observedOn');
    }
    expect(() =>
      validateDamageInput({ ...getFixture('damageItem'), observedOn: '2026-12-25' }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ messageKey: 'error.futureDate' }));
    expect(() =>
      validateDamageInput({ ...getFixture('damageItem'), observedOn: '2026-02-30' }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ messageKey: 'error.invalidDate' }));
    expect(() =>
      validateDamageInput({ ...getFixture('damageItem'), categoryId: 'not-a-category' }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    const tooManyPhotos = Array.from({ length: MAX_PHOTOS_PER_ITEM + 1 }, () => ({
      caption: 'photo',
      mediaType: 'jpeg',
    }));
    expect(() =>
      validateDamageInput({ ...getFixture('damageItem'), photos: tooManyPhotos }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
  });

  it('prevents storing credentials or unnecessary personal data', () => {
    const cases = [
      { itemLabel: 'Aadhaar 1234 5678 9012 card' },
      { itemLabel: 'PAN ABCDE1234F document' },
      { itemLabel: 'Phone 9876543210 lost' },
      { itemLabel: 'Email owner@example.com not working' },
      { itemLabel: 'Account 123456789012 damaged' },
      { description: 'OTP 123456 was written on the wall' },
      { description: 'House No. 42/A kitchen wall' },
    ];
    for (const bad of cases) {
      expect(() =>
        validateDamageInput({ ...getFixture('damageItem'), ...bad }, { now: DEFAULT_NOW })
      ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA, messageKey: 'error.sensitive' }));
    }
    expect(() =>
      validateDamageInput({ ...getFixture('damageItem'), aadhaar: '123456789012' }, { now: DEFAULT_NOW })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));
    expect(() =>
      validateDamageInput(
        {
          ...getFixture('damageItem'),
          photos: [{ caption: 'Call 9876543210 for photo', mediaType: 'jpeg' }],
        },
        { now: DEFAULT_NOW }
      )
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));

    const findings = detectSensitiveData({ note: 'Aadhaar 123456789012 and phone 9876543210' });
    expect(findings.map((f) => f.type)).toEqual(expect.arrayContaining(['aadhaar', 'phone']));
    expect(JSON.stringify(findings)).not.toContain('123456789012');
    expect(detectSensitiveText('nothing private here')).toEqual([]);
    const redacted = redactSensitiveText('Call 9876543210 or email owner@example.com');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('owner@example.com');
  });

  it('detects duplicate damage reports across whitespace and case differences', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const first = store.addDamageItem(created.id, getFixture('damageItem'));
    expect(first.id).toBe('damage-1');
    expect(() =>
      store.addDamageItem(created.id, {
        ...getFixture('damageItem'),
        itemLabel: '  FIXTURE   sofa set ',
        description: 'Different description but same item, category and date.',
      })
    ).toThrowError(
      expect.objectContaining({
        code: ERROR_CODES.DUPLICATE_REPORT,
        messageKey: 'error.duplicate',
      })
    );
    expect(store.listDamageItems(created.id)).toHaveLength(1);
    // A different category or date is a distinct entry.
    const second = store.addDamageItem(created.id, {
      ...getFixture('damageItem'),
      categoryId: 'structure',
      itemLabel: 'Fixture sofa set',
    });
    expect(second.id).toBe('damage-2');
  });

  it('updates damage items, preserves stripped photos and catches duplicates on update', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const first = store.addDamageItem(created.id, getFixture('damageItemWithMetadata'));
    const updated = store.updateDamageItem(created.id, first.id, { description: 'Updated description only.' });
    expect(updated.description).toBe('Updated description only.');
    expect(updated.photos[0].capturedOn).toBe('2026-12-15');
    expect(updated.photos[0].gps).toBeUndefined();
    expect(updated.photos[0].metadataStripped).toBe(true);

    const second = store.addDamageItem(created.id, {
      ...getFixture('damageItem'),
      categoryId: 'structure',
      itemLabel: 'Second wall',
    });
    expect(() =>
      store.updateDamageItem(created.id, second.id, {
        categoryId: updated.categoryId,
        itemLabel: updated.itemLabel,
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.DUPLICATE_REPORT }));
    expect(() => store.updateDamageItem(created.id, 'damage-missing', { itemLabel: 'x' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.NOT_FOUND })
    );
  });

  it('reports incomplete cases until jurisdiction, incident date and at least one damage item exist', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    let completeness = store.getCaseCompleteness(created.id);
    expect(completeness.complete).toBe(false);
    expect(completeness.missing).toEqual(expect.arrayContaining(['incidentDate', 'damageInventory']));
    expect(completeness.warnings).toContain('no_official_record_yet');

    store.setIncidentDate(created.id, '2026-12-14');
    store.addDamageItem(created.id, getFixture('damageItem'));
    completeness = store.getCaseCompleteness(created.id);
    expect(completeness.complete).toBe(true);
    expect(completeness.missing).toEqual([]);

    const unknownCase = store.createCase({ jurisdictionId: 'Nowhere' });
    const unknownCompleteness = store.getCaseCompleteness(unknownCase.id);
    expect(unknownCompleteness.missing).toContain('jurisdiction');
    expect(unknownCompleteness.warnings).toContain('jurisdiction_unknown');
  });
});

describe('inspection timeline and official-vs-private separation', () => {
  it('stores private milestones as private user-entered notes, never official records', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const milestone = store.addMilestone(created.id, getFixture('milestone'));
    expect(milestone.origin).toBe('user_entered');
    expect(milestone.isOfficial).toBe(false);
    expect(milestone.visibility).toBe('private');
    expect(milestone.status).toBe('private');
    expect(milestone.jurisdictionId).toBe('DL');
    const grouped = store.groupTimelineByOrigin(created.id);
    expect(grouped.privateMilestones.map((entry) => entry.id)).toContain(milestone.id);
    expect(grouped.officialRecords.some((entry) => entry.id === milestone.id)).toBe(false);
    expect(grouped.all.map((entry) => entry.kind)).toContain('case_opened');
  });

  it('validates private milestones and blocks official updates without source details', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    expect(() => store.addMilestone(created.id, { ...getFixture('milestone'), title: '' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD })
    );
    expect(() =>
      store.addMilestone(created.id, { ...getFixture('milestone'), occurredOn: '2026-12-25' })
    ).toThrowError(expect.objectContaining({ messageKey: 'error.futureDate' }));
    expect(() =>
      store.addMilestone(created.id, { ...getFixture('milestone'), kind: 'official_update' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.addMilestone(created.id, {
        ...getFixture('milestone'),
        note: 'Call me on 9876543210 about this.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));
    expect(() => store.addMilestone(created.id, { ...getFixture('milestone'), kind: 'nonsense' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD })
    );
  });

  it('requires authority, https source URL and publication/effective/verification dates for official records', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const record = getFixture('officialTimelineRecord');
    const added = store.addOfficialTimelineRecord(created.id, record);
    expect(added.origin).toBe('official');
    expect(added.isOfficial).toBe(true);
    expect(added.status).toBe('current');
    expect(added.freshness.usableAsCurrent).toBe(true);
    expect(added.source.url).toBe(record.source.url);
    expect(added.source.publicationDate).toBe('2026-12-17');
    expect(added.source.effectiveFrom).toBe('2026-12-17');
    expect(added.source.effectiveTo).toBe('2027-03-31');
    expect(added.source.verifiedAt).toBe('2026-12-18');

    expect(() =>
      store.addOfficialTimelineRecord(created.id, { ...record, authority: '' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.addOfficialTimelineRecord(created.id, {
        ...record,
        source: { ...record.source, url: 'http://insecure.example.gov.in/notice' },
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.addOfficialTimelineRecord(created.id, {
        ...record,
        source: { ...record.source, verifiedAt: null },
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.addOfficialTimelineRecord(created.id, {
        ...record,
        source: { ...record.source, effectiveFrom: 'not-a-date' },
      })
    ).toThrowError(expect.objectContaining({ messageKey: 'error.invalidDate' }));
  });

  it('keeps stale/expired official records visible with a clear expired status warning', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const stale = store.addOfficialTimelineRecord(created.id, getFixture('staleOfficialTimelineRecord'));
    expect(stale.status).toBe('expired');
    expect(stale.statusLabel).toBe('Effective period has ended');
    expect(stale.freshness.usableAsCurrent).toBe(false);
    const grouped = store.groupTimelineByOrigin(created.id);
    expect(grouped.officialRecords.find((entry) => entry.id === stale.id).status).toBe('expired');
    const text = store.exportChronology(created.id, { format: 'text' }).content;
    expect(text).toContain('OFFICIAL RECORDS');
    expect(text).toContain('Effective period has ended');
  });

  it('keeps official records and private milestones clearly separate in sorted timeline listings', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    store.addMilestone(created.id, getFixture('milestone'));
    store.addOfficialTimelineRecord(created.id, getFixture('officialTimelineRecord'));
    const timeline = store.listTimeline(created.id);
    const dates = timeline.map((entry) => entry.occurredOn);
    expect([...dates].sort()).toEqual(dates);
    const origins = new Set(timeline.map((entry) => entry.origin));
    expect(origins.has('official')).toBe(true);
    expect(origins.has('user_entered')).toBe(true);
    const official = timeline.find((entry) => entry.origin === 'official');
    expect(official.originLabel).toBe('Official record');
    const privateEntry = timeline.find((entry) => entry.origin === 'user_entered');
    expect(privateEntry.originLabel).toBe('Private user-entered milestone');
  });
});

describe('downloadable chronology', () => {
  const populate = () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    store.setIncidentDate(created.id, '2026-12-14');
    store.addDamageItem(created.id, getFixture('damageItemWithMetadata'));
    store.addMilestone(created.id, getFixture('milestone'));
    store.addOfficialTimelineRecord(created.id, getFixture('officialTimelineRecord'));
    return { store, created };
  };

  it('exports text, JSON and CSV chronologies with provenance, status labels and disclaimers', () => {
    const { store, created } = populate();
    const expectedEntries = store.listTimeline(created.id, { now: DEFAULT_NOW }).length;
    expect(expectedEntries).toBe(4);
    for (const format of ['text', 'json', 'csv']) {
      const result = store.exportChronology(created.id, { format, now: DEFAULT_NOW });
      expect(result.caseId).toBe(created.id);
      expect(result.format).toBe(format);
      expect(result.filename).toContain(`urban-flood-relief-chronology-${created.id}-2026-12-19.`);
      expect(result.mimeType).toBeTruthy();
      expect(result.generatedAt).toBe(DEFAULT_NOW);
      expect(result.entryCount).toBe(expectedEntries);
      expect(result.content.length).toBeGreaterThan(100);
    }
    const text = store.exportChronology(created.id, { format: 'text' }).content;
    expect(text).toContain('DISCLAIMER');
    expect(text).toContain('OFFICIAL RECORDS');
    expect(text).toContain('PRIVATE USER-ENTERED MILESTONES');
    expect(text).toContain('HOUSEHOLD DAMAGE INVENTORY');
    expect(text).toContain('Effective: 2026-12-17 to 2027-03-31');
    expect(text).toContain('Verified: 2026-12-18');

    const json = JSON.parse(store.exportChronology(created.id, { format: 'json' }).content);
    expect(json.documentType).toBe('urban-flood-relief-household-chronology');
    expect(json.caseSummary.jurisdictionStatus).toBe('verified');
    expect(json.damageInventory[0].photos[0].capturedOn).toBe('2026-12-15');
    expect(json.damageInventory[0].photos[0].metadataStripped).toBe(true);
    expect(JSON.stringify(json)).not.toContain('28.6139');
    expect(JSON.stringify(json)).not.toContain('FixtureCam');
    expect(json.timeline.some((entry) => entry.isOfficial && entry.source.url)).toBe(true);
    expect(json.timeline.some((entry) => !entry.isOfficial && entry.originLabel === 'Private user-entered milestone')).toBe(true);

    const csv = store.exportChronology(created.id, { format: 'csv' }).content;
    expect(csv.split('\n')[0]).toBe(
      'section,date,origin,status,title,detail,source_url,publication_date,effective_from,effective_to,verified_at,reference'
    );
    expect(csv).toContain('timeline,2026-12-17,Official record');
    expect(csv).toContain('damage_inventory,2026-12-15');
  });

  it('exports even incomplete records and reports missing fields clearly', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const result = store.exportChronology(created.id, { format: 'json' });
    expect(result.completeness.complete).toBe(false);
    const doc = JSON.parse(result.content);
    expect(doc.caseSummary.completeness.missing).toEqual(
      expect.arrayContaining(['incidentDate', 'damageInventory'])
    );
    expect(doc.caseSummary.completeness.complete).toBe(false);
  });

  it('includes private observations with status but never leaks reporter tokens or rejects invalid formats', () => {
    const { store, created } = populate();
    const obs = store.addCommunityObservation(created.id, getFixture('communityObservation'));
    const exportedDefault = store.exportChronology(created.id, { format: 'json' });
    const doc = JSON.parse(exportedDefault.content);
    expect(doc.communityObservations).toHaveLength(1);
    expect(doc.communityObservations[0].status).toBe('private');
    expect(doc.communityObservations[0].originLabel).toBe('Community-submitted observation');
    expect(exportedDefault.content).not.toContain('synthetic-reporter-1');
    expect(exportedDefault.content).not.toContain('reporterToken');
    expect(obs.id).toBe('observation-1');

    expect(() => store.exportChronology(created.id, { format: 'xml' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.INVALID_EXPORT_FORMAT })
    );
    expect(() => store.exportChronology('case-missing')).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.NOT_FOUND })
    );
    expect(() =>
      formatChronologyExport({ timeline: [], communityObservations: [] }, 'yaml')
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INVALID_EXPORT_FORMAT }));
  });

  it('protects CSV cells against formula injection', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    store.addMilestone(created.id, {
      ...getFixture('milestone'),
      title: '=HYPERLINK("https://bad.example")',
    });
    const csv = store.exportChronology(created.id, { format: 'csv' }).content;
    expect(csv).toContain("'=HYPERLINK");
  });

  it('accepts localized chronology export and logs the export in audit history', () => {
    const { store, created } = populate();
    const result = store.exportChronology(created.id, { format: 'text', locale: 'hi' });
    expect(result.locale).toBe('hi');
    const resolved = resolveMessage('app.disclaimer', 'hi').text;
    expect(result.content).toContain(resolved);
    const audit = store.getAuditHistory({ caseId: created.id });
    expect(audit.some((entry) => entry.action === 'chronology_exported')).toBe(true);
  });
});

describe('community observations: private by default, explicit sharing, moderation', () => {
  const setupObservation = () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    const obs = store.addCommunityObservation(created.id, getFixture('communityObservation'));
    return { store, created, obs };
  };

  it('keeps observations private and absent from public results until shared and approved', () => {
    const { store, created, obs } = setupObservation();
    expect(obs.status).toBe('private');
    expect(obs.visibility).toBe('private');
    expect(obs.origin).toBe('community');
    expect(obs.originLabel).toBe('Community-submitted observation');
    expect(obs.reporterToken).toBeUndefined();
    expect(store.listCommunityObservations(created.id)).toHaveLength(1);
    expect(store.listCommunityObservations(created.id, { publicOnly: true })).toEqual([]);
    expect(store.getPublishedObservations()).toEqual([]);
    expect(store.getPublishedObservations({ jurisdictionId: 'DL' })).toEqual([]);
  });

  it('requires explicit share confirmation and still queues for human moderation', () => {
    const { store, created, obs } = setupObservation();
    expect(() => store.shareCommunityObservation(created.id, obs.id, {})).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.MODERATION_REQUIRED })
    );
    expect(() =>
      store.shareCommunityObservation(created.id, obs.id, { confirmedExplicit: 'yes' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.MODERATION_REQUIRED }));
    const shared = store.shareCommunityObservation(created.id, obs.id, { confirmedExplicit: true });
    expect(shared.status).toBe('pending_moderation');
    expect(shared.visibility).toBe('shared_pending_moderation');
    expect(shared.sharedAt).toBeTruthy();
    expect(store.getPublishedObservations()).toEqual([]);
    // Sharing twice is idempotent from the sharing screen.
    const again = store.shareCommunityObservation(created.id, obs.id, { confirmedExplicit: true });
    expect(again.status).toBe('pending_moderation');
  });

  it('requires a reviewer role for moderation and blocks self-moderation', () => {
    const { store, created, obs } = setupObservation();
    store.shareCommunityObservation(created.id, obs.id, { confirmedExplicit: true });
    expect(() =>
      store.moderateCommunityObservation(created.id, obs.id, { decision: 'approve' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED }));
    expect(() =>
      store.moderateCommunityObservation(created.id, obs.id, {
        reviewerRole: 'resident',
        decision: 'approve',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED }));
    expect(() =>
      store.moderateCommunityObservation(created.id, obs.id, {
        reviewerRole: 'reviewer',
        reviewerId: 'synthetic-reporter-1',
        decision: 'approve',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED }));
  });

  it('publishes only after moderator approval and hides rejected observations', () => {
    const { store, created, obs } = setupObservation();
    store.shareCommunityObservation(created.id, obs.id, { confirmedExplicit: true });
    const approved = store.moderateCommunityObservation(created.id, obs.id, {
      reviewerRole: 'moderator',
      reviewerId: 'mod-7',
      decision: 'approve',
      note: 'Checked against the notice board.',
    });
    expect(approved.status).toBe('published');
    expect(approved.visibility).toBe('public_moderated');
    expect(approved.moderatedBy).toBe('mod-7');
    const publicList = store.getPublishedObservations({ jurisdictionId: 'DL' });
    expect(publicList).toHaveLength(1);
    expect(publicList[0].id).toBe(obs.id);
    expect(publicList[0].originLabel).toBe('Community-submitted observation');
    expect(publicList[0].reporterToken).toBeUndefined();
    expect(store.getPublishedObservations({ jurisdictionId: 'TN-CHN' })).toEqual([]);
    // Moderation is only allowed while pending; approving again is refused.
    expect(() =>
      store.moderateCommunityObservation(created.id, obs.id, {
        reviewerRole: 'reviewer',
        decision: 'approve',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.MODERATION_REQUIRED }));

    const second = store.addCommunityObservation(created.id, {
      ...getFixture('communityObservation'),
      text: 'A different observation about a different counter.',
      observedOn: '2026-12-18',
    });
    store.shareCommunityObservation(created.id, second.id, { confirmedExplicit: true });
    const rejected = store.moderateCommunityObservation(created.id, second.id, {
      reviewerRole: 'reviewer',
      decision: 'reject',
      note: 'Could not verify.',
    });
    expect(rejected.status).toBe('rejected');
    expect(rejected.visibility).toBe('private');
    expect(store.getPublishedObservations()).toHaveLength(1);
    expect(() =>
      store.shareCommunityObservation(created.id, second.id, { confirmedExplicit: true })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.MODERATION_REQUIRED }));
  });

  it('rejects duplicate community reports and sensitive or unrelated targets', () => {
    const { store, created, obs } = setupObservation();
    expect(() => store.addCommunityObservation(created.id, getFixture('communityObservation'))).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.DUPLICATE_REPORT, messageKey: 'error.duplicate' })
    );
    expect(() =>
      store.addCommunityObservation(created.id, {
        ...getFixture('communityObservation'),
        text: 'Call the owner on 9876543210 about the counter.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));
    expect(() =>
      store.addCommunityObservation(created.id, {
        ...getFixture('communityObservation'),
        targetType: 'official_link',
        targetId: 'link-does-not-exist',
        text: 'A fresh observation about an unknown target.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.NOT_FOUND }));
    expect(() =>
      store.addCommunityObservation(created.id, {
        ...getFixture('communityObservation'),
        jurisdictionId: 'Atlantis',
        text: 'A fresh observation in an unknown place.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.UNKNOWN_JURISDICTION }));
    expect(() =>
      store.shareCommunityObservation(created.id, 'observation-missing', { confirmedExplicit: true })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.NOT_FOUND }));
    expect(obs.id).toBe('observation-1');
  });

  it('rejects new community observations that copy a different report in the same case', () => {
    const { store, created } = setupObservation();
    expect(() =>
      store.addCommunityObservation(created.id, {
        ...getFixture('communityObservation'),
        text: '  Synthetic fixture: the ward notice board listed a different counter timing today.  ',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.DUPLICATE_REPORT }));
  });
});

describe('human review queue and audit history', () => {
  const setupReview = () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store);
    return { store, created };
  };

  it('queues corrections, conflicts and outdated entries with status transitions', () => {
    const { store, created } = setupReview();
    const correction = store.submitReviewRequest(created.id, getFixture('reviewRequests').correction);
    const conflict = store.submitReviewRequest(created.id, getFixture('reviewRequests').conflict);
    const outdated = store.submitReviewRequest(created.id, getFixture('reviewRequests').outdated);
    expect([correction.status, conflict.status, outdated.status]).toEqual(['open', 'open', 'open']);
    expect(correction.reason).toBe('correction');
    expect(conflict.reason).toBe('conflict');
    expect(outdated.reason).toBe('outdated');
    expect(correction.targetTitle).toBe('Delhi Disaster Management Authority (DDMA)');
    expect(correction.officialSourceModified).toBe(false);

    const queue = store.listReviewQueue({ reviewerRole: 'reviewer' });
    expect(queue).toHaveLength(3);
    expect(store.listReviewQueue({ reviewerRole: 'reviewer', reason: 'conflict' }).map((e) => e.id)).toEqual([
      conflict.id,
    ]);
    expect(store.listReviewQueue({ reviewerRole: 'reviewer', jurisdictionId: 'TN-CHN' })).toEqual([]);
    const summary = store.getReviewQueueSummary({ reviewerRole: 'reviewer' });
    expect(summary.counts).toMatchObject({ open: 3, in_review: 0, resolved: 0, rejected: 0, total: 3 });
    expect(summary.byReason).toMatchObject({ correction: 1, conflict: 1, outdated: 1 });

    const assigned = store.assignReviewEntry(correction.id, {
      reviewerRole: 'reviewer',
      reviewerId: 'reviewer-1',
    });
    expect(assigned.status).toBe('in_review');
    expect(assigned.assignedTo).toBe('reviewer-1');
    expect(assigned.assignedAt).toBe(DEFAULT_NOW);
    const resolved = store.resolveReviewEntry(correction.id, {
      reviewerRole: 'reviewer',
      reviewerId: 'reviewer-1',
      decision: 'resolve',
      resolutionNote: 'Checked the ward notice and confirmed the title.',
    });
    expect(resolved.status).toBe('resolved');
    expect(resolved.decision).toBe('resolve');
    expect(resolved.officialSourceModified).toBe(false);
    expect(resolved.resolvedBy).toBe('reviewer-1');

    const rejected = store.resolveReviewEntry(conflict.id, {
      reviewerRole: 'moderator',
      reviewerId: 'moderator-2',
      decision: 'reject',
      resolutionNote: 'Duplicate of an existing conflict report.',
    });
    expect(rejected.status).toBe('rejected');
    expect(rejected.decision).toBe('reject');
    expect(store.getReviewEntry(outdated.id, { reviewerRole: 'reviewer' }).status).toBe('open');
  });

  it('rejects duplicate active review requests and incomplete or sensitive review details', () => {
    const { store, created } = setupReview();
    store.submitReviewRequest(created.id, getFixture('reviewRequests').correction);
    expect(() =>
      store.submitReviewRequest(created.id, {
        ...getFixture('reviewRequests').correction,
        description: '  Synthetic fixture: the page title differs from the ward notice.  ',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.DUPLICATE_REPORT }));
    expect(() =>
      store.submitReviewRequest(created.id, {
        ...getFixture('reviewRequests').correction,
        description: 'tiny',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.submitReviewRequest(created.id, {
        ...getFixture('reviewRequests').correction,
        reason: 'unknown-reason',
        description: 'Valid length description here.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.submitReviewRequest(created.id, {
        ...getFixture('reviewRequests').correction,
        description: 'Contact the owner at owner@example.com about this entry.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));
    expect(() =>
      store.submitReviewRequest(created.id, {
        ...getFixture('reviewRequests').correction,
        targetId: 'link-missing',
        description: 'Valid length description about a missing target.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.NOT_FOUND }));
  });

  it('requires a reviewer or moderator role for queue inspection and actions', () => {
    const { store, created } = setupReview();
    const request = store.submitReviewRequest(created.id, getFixture('reviewRequests').correction);
    expect(() => store.listReviewQueue({})).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED, messageKey: 'error.permission' })
    );
    expect(() => store.listReviewQueue({ reviewerRole: 'resident' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED })
    );
    expect(() => store.getReviewQueueSummary({ reviewerRole: 'resident' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED })
    );
    expect(() => store.getReviewEntry(request.id, {})).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED })
    );
    expect(() =>
      store.assignReviewEntry(request.id, { reviewerRole: 'community_volunteer' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED }));
    expect(() =>
      store.resolveReviewEntry(request.id, {
        reviewerRole: 'resident',
        resolutionNote: 'Trying to resolve without permission.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.PERMISSION_DENIED }));
  });

  it('validates resolution notes and closed entries', () => {
    const { store, created } = setupReview();
    const request = store.submitReviewRequest(created.id, getFixture('reviewRequests').correction);
    expect(() =>
      store.resolveReviewEntry(request.id, {
        reviewerRole: 'reviewer',
        resolutionNote: 'no',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.resolveReviewEntry(request.id, {
        reviewerRole: 'reviewer',
        resolutionNote: 'Phone 9876543210 belongs to the reporter.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.SENSITIVE_DATA }));
    store.resolveReviewEntry(request.id, {
      reviewerRole: 'reviewer',
      resolutionNote: 'Verified with the ward office notice.',
      decision: 'resolve',
    });
    expect(() =>
      store.assignReviewEntry(request.id, { reviewerRole: 'reviewer' })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() =>
      store.resolveReviewEntry(request.id, {
        reviewerRole: 'reviewer',
        resolutionNote: 'Trying to resolve twice.',
      })
    ).toThrowError(expect.objectContaining({ code: ERROR_CODES.INCOMPLETE_RECORD }));
    expect(() => store.getReviewEntry('review-missing', { reviewerRole: 'reviewer' })).toThrowError(
      expect.objectContaining({ code: ERROR_CODES.NOT_FOUND })
    );
  });

  it('accumulates a chronological audit history without storing rejected sensitive input', () => {
    const { store, created } = setupReview();
    store.setIncidentDate(created.id, '2026-12-14');
    store.addDamageItem(created.id, getFixture('damageItem'));
    store.addMilestone(created.id, getFixture('milestone'));
    const request = store.submitReviewRequest(created.id, getFixture('reviewRequests').correction);
    store.resolveReviewEntry(request.id, {
      reviewerRole: 'reviewer',
      resolutionNote: 'Checked and closed.',
      decision: 'resolve',
    });
    try {
      store.addMilestone(created.id, { ...getFixture('milestone'), note: 'Aadhaar 123456789012' });
    } catch {
      // expected rejection
    }
    const audit = store.getAuditHistory({ caseId: created.id });
    const actions = audit.map((entry) => entry.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'case_created',
        'incident_date_set',
        'damage_item_added',
        'milestone_added',
        'review_requested',
        'review_resolved',
      ])
    );
    expect(audit.map((entry) => entry.sequence)).toEqual(
      [...audit.map((entry) => entry.sequence)].sort((a, b) => a - b)
    );
    expect(new Set(audit.map((entry) => entry.id)).size).toBe(audit.length);
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain('123456789012');
    expect(serialized).not.toContain('synthetic-reporter');
    expect(serialized).not.toContain('Aadhaar');
  });
});

describe('multilingual content, accessibility and low-bandwidth mode', () => {
  it('provides complete message catalogs for every supported locale and translates plain-language steps', () => {
    expect(SUPPORTED_LOCALES).toEqual(expect.arrayContaining(['en', 'hi', 'bn', 'ta']));
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of TRANSLATION_KEYS) {
        expect(MESSAGES[locale][key], `${locale}:${key}`).toBeTruthy();
      }
    }
    expect(translate('nav.emergency', 'hi')).not.toBe(translate('nav.emergency', 'en'));
    expect(translate('nav.recovery', 'ta')).not.toBe(translate('nav.recovery', 'en'));
    expect(translate('nav.damageInventory', 'bn')).toBeTruthy();
    expect(getLocalizedSteps('emergency', 'hi')[0].text).not.toBe(getLocalizedSteps('emergency', 'en')[0].text);
    expect(getLocalizedSteps('recovery', 'ta')).toHaveLength(5);
    expect(getLocalizedSteps('unknown-route', 'hi')).toEqual([]);
    expect(normalizeLocale('hi-IN')).toBe('hi');
    expect(normalizeLocale('fr')).toBe('en');
    expect(normalizeLocale('')).toBe('en');
    expect(getStatusLabel('conflicting', 'hi')).not.toBe(getStatusLabel('conflicting', 'en'));
  });

  it('falls back to English for missing translation keys without throwing', () => {
    const partial = { en: MESSAGES.en, hi: { 'nav.language': 'भाषा' } };
    const found = resolveMessage('nav.language', 'hi', partial);
    expect(found).toMatchObject({ text: 'भाषा', localeUsed: 'hi', fallback: false });
    const fallback = resolveMessage('nav.emergency', 'hi', partial);
    expect(fallback.text).toBe(MESSAGES.en['nav.emergency']);
    expect(fallback).toMatchObject({ localeUsed: 'en', fallback: true });
    const missing = resolveMessage('does.not.exist', 'hi', partial);
    expect(missing).toMatchObject({ text: 'does.not.exist', missing: true });
    const unsupported = resolveMessage('nav.emergency', 'fr');
    expect(unsupported.localeUsed).toBe('en');
    expect(translate('nav.language', 'hi', {})).toBe('भाषा');
  });

  it('exposes keyboard, screen-reader and non-colour status guidance with translated labels', () => {
    const labels = getAccessibilityLabels('hi');
    expect(labels.locale).toBe('hi');
    expect(labels.labels.jurisdiction).toBeTruthy();
    expect(labels.labels.lowBandwidth).toBe(translate('nav.lowBandwidth', 'hi'));
    expect(labels.skipLink).toBe(ACCESSIBILITY_GUIDANCE.keyboard.skipLink);
    expect(labels.keyboard.routeSwitch).toMatch(/Arrow/);
    expect(labels.screenReader.liveStatus).toMatch(/aria-live/);
    expect(labels.screenReader.errors).toMatch(/role="alert"/);
    expect(labels.screenReader.labels.routeTabs).toMatch(/separate/);
    expect(labels.contrast).toMatch(/text labels/);
    expect(labels.roleChecklists).toHaveLength(4);
    expect(labels.roleChecklists.map((c) => c.id)).toEqual(
      expect.arrayContaining(['resident', 'community_volunteer', 'municipal_officer', 'reviewer'])
    );
    expect(getLocalizedChecklists('ta')[0].title).toBeTruthy();
    const guide = getModuleGuide('bn');
    expect(guide.title).toBe(translate('app.title', 'bn'));
    expect(guide.glossary.length).toBeGreaterThanOrEqual(8);
    expect(guide.damageCategories).toHaveLength(DAMAGE_CATEGORIES.length);
    expect(guide.privacy.photoNote).toBeTruthy();
    expect(guide.privacy.noPiiNote).toBeTruthy();
  });

  it('builds a compact low-bandwidth payload without descriptions, glossary, captions or audit detail', () => {
    const store = createUrbanFloodReliefStore();
    const created = setupCase(store, { locale: 'en' });
    store.addDamageItem(created.id, getFixture('damageItem'));
    store.addMilestone(created.id, getFixture('milestone'));
    const view = store.getLowBandwidthView(created.id, { routeType: 'recovery' });
    expect(view.lowBandwidth).toBe(true);
    expect(view.routeType).toBe('recovery');
    expect(view.jurisdiction).toMatchObject({ id: 'DL', status: 'verified' });
    expect(view.routes.length).toBeGreaterThan(0);
    expect(view.routes.every((route) => route.routeType === 'recovery')).toBe(true);
    expect(view.officialLinks.length).toBeGreaterThan(0);
    expect(view.counts.damageItems).toBe(1);
    expect(view.counts.communityObservations).toBe(0);
    expect(view.inventory[0].photoCount).toBe(1);
    for (const route of view.routes) {
      expect(route).toHaveProperty('sourceUrl');
      expect(route).toHaveProperty('status');
      expect(route).toHaveProperty('verifiedAt');
      expect(route).not.toHaveProperty('summary');
      expect(route).not.toHaveProperty('steps');
    }
    for (const link of view.officialLinks) {
      expect(link).toHaveProperty('sourceUrl');
      expect(link).not.toHaveProperty('description');
      expect(link).not.toHaveProperty('publisher');
    }
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain('Synthetic fixture living room photo');
    expect(serialized).not.toContain('Synthetic fixture: floodwater reached');
    expect(serialized).not.toContain('Watch out for moving water'); // glossary/route summary text is omitted
    expect(serialized).not.toContain('Synthetic fixture: private note');
    expect(serialized).not.toContain('strippedFields');
    expect(serialized).not.toContain('audit-');
    expect(view.timeline[0]).toHaveProperty('statusLabel');

    const pure = buildLowBandwidthPayload({ jurisdictionId: 'UnknownPlace', routeType: 'emergency' });
    expect(pure.jurisdiction.status).toBe('unknown');
    expect(pure.routes).toEqual([]);
    expect(pure.officialLinks).toEqual([]);
    expect(pure.notices.warning).toBeTruthy();
  });
});

describe('pure validation and date helpers', () => {
  it('validates real calendar dates and extracts date-only values from timestamps', () => {
    expect(isValidDateOnly('2026-12-19')).toBe(true);
    expect(isValidDateOnly('2024-02-29')).toBe(true);
    expect(isValidDateOnly('2025-02-29')).toBe(false);
    expect(isValidDateOnly('2026-13-01')).toBe(false);
    expect(isValidDateOnly('19-12-2026')).toBe(false);
    expect(isValidDateOnly('not-a-date')).toBe(false);
    expect(toDateOnly('2026-12-15T14:33:00+05:30')).toBe('2026-12-15');
    expect(toDateOnly('2026-02-30')).toBeNull();
    expect(toDateOnly(null)).toBeNull();
  });

  it('exposes observation status labels clearly distinguishing private, pending and published states', () => {
    expect(OBSERVATION_STATUS_LABELS.private).toMatch(/Private/);
    expect(OBSERVATION_STATUS_LABELS.pending_moderation).toMatch(/waiting for moderator/);
    expect(OBSERVATION_STATUS_LABELS.published).toMatch(/not an official record/);
  });

  it('errors expose stable codes and message keys', () => {
    const error = new UrbanFloodReliefError(ERROR_CODES.DUPLICATE_REPORT, 'error.duplicate', { existingId: 'x' });
    expect(error.name).toBe('UrbanFloodReliefError');
    expect(error.code).toBe('duplicate_report');
    expect(error.messageKey).toBe('error.duplicate');
    expect(error.details).toEqual({ existingId: 'x' });
    expect(AGING_AFTER_DAYS).toBeLessThan(STALE_AFTER_DAYS);
  });
});
