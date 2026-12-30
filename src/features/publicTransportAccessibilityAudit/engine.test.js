import { describe, expect, it } from 'vitest';
import {
  ASSET_TYPE_CATALOG,
  BARRIER_CATALOG,
  JURISDICTION_PROFILES,
  OFFICIAL_SOURCES,
  getBarriersForAssetType,
} from './catalog.js';
import {
  assessEvidenceReadiness,
  buildComplaintDraft,
  buildEscalationGuidance,
  buildGapReportDraft,
  exportAuditLogCsv,
  exportAuditLogJson,
  getSourceFreshness,
  resolveOperatorAndAuthorityRoute,
  summarizeSourcesFreshness,
  validateAuditDraft,
} from './engine.js';
import { validateOfficialSource } from './schema.js';

const REF_DATE = '2026-12-29';

describe('catalog integrity', () => {
  it('contains only valid official source records with HTTPS-only URLs', () => {
    for (const source of OFFICIAL_SOURCES) {
      const check = validateOfficialSource(source);
      expect(check.valid, `${source.id}: ${check.errors.join('; ')}`).toBe(true);
    }
  });

  it('provides at least two barrier types for every transport asset type', () => {
    for (const asset of ASSET_TYPE_CATALOG) {
      const barriers = getBarriersForAssetType(asset.id);
      expect(barriers.length).toBeGreaterThanOrEqual(2);
    }
    expect(BARRIER_CATALOG.length).toBeGreaterThanOrEqual(18);
  });
});

describe('getSourceFreshness', () => {
  it('marks recently verified HTTPS source as verified', () => {
    const res = getSourceFreshness(
      {
        url: 'https://railmadad.indianrailways.gov.in/',
        lastVerifiedDate: '2026-12-01',
        dataStatus: 'verified',
      },
      REF_DATE
    );
    expect(res.status).toBe('verified');
    expect(res.ageDays).toBe(28);
    expect(res.isActionable).toBe(true);
  });

  it('flags records older than 180 days as stale', () => {
    const res = getSourceFreshness(
      {
        url: 'https://wb.gov.in/',
        lastVerifiedDate: '2026-03-15',
        dataStatus: 'verified',
      },
      REF_DATE
    );
    expect(res.status).toBe('stale');
    expect(res.needsReverification).toBe(true);
    expect(res.ageDays).toBeGreaterThan(180);
  });

  it('flags expired notices past expiresOn date', () => {
    const res = getSourceFreshness(
      {
        url: 'https://disabilityaffairs.gov.in/',
        lastVerifiedDate: '2026-10-01',
        expiresOn: '2026-11-30',
        dataStatus: 'verified',
      },
      REF_DATE
    );
    expect(res.status).toBe('expired');
    expect(res.isActionable).toBe(false);
  });

  it('handles missing, unavailable, conflicting, superseded, incomplete, and HTTP-only sources', () => {
    expect(getSourceFreshness(null, REF_DATE).status).toBe('missing');
    expect(
      getSourceFreshness({ url: 'https://example.gov.in/', lastVerifiedDate: '', dataStatus: 'verified' }, REF_DATE).status
    ).toBe('missing');
    expect(
      getSourceFreshness({ url: 'http://insecure.gov.in/', lastVerifiedDate: REF_DATE, dataStatus: 'verified' }, REF_DATE).status
    ).toBe('unavailable');
    expect(
      getSourceFreshness({ url: '', lastVerifiedDate: REF_DATE, dataStatus: 'unavailable' }, REF_DATE).status
    ).toBe('unavailable');
    expect(
      getSourceFreshness({ url: '', lastVerifiedDate: REF_DATE, dataStatus: 'conflicting', conflictNote: 'Overlap' }, REF_DATE).status
    ).toBe('conflicting');
    expect(
      getSourceFreshness({ url: 'https://example.gov.in/', lastVerifiedDate: REF_DATE, dataStatus: 'superseded' }, REF_DATE).status
    ).toBe('superseded');
    expect(
      getSourceFreshness({ url: 'https://example.gov.in/', lastVerifiedDate: REF_DATE, dataStatus: 'incomplete' }, REF_DATE).status
    ).toBe('incomplete');
  });

  it('summarizes source freshness counts across the registry', () => {
    const summary = summarizeSourcesFreshness(OFFICIAL_SOURCES, REF_DATE);
    expect(summary.total).toBe(OFFICIAL_SOURCES.length);
    expect(summary.verified).toBeGreaterThan(15);
    expect(summary.stale).toBeGreaterThanOrEqual(1);
    expect(summary.expired).toBeGreaterThanOrEqual(1);
    expect(summary.conflicting).toBeGreaterThanOrEqual(1);
    expect(summary.unavailable).toBeGreaterThanOrEqual(1);
  });
});

describe('resolveOperatorAndAuthorityRoute', () => {
  it('routes Indian Railways to RailMadad 139, CPGRAMS, and CCPD in every jurisdiction', () => {
    for (const j of JURISDICTION_PROFILES) {
      const route = resolveOperatorAndAuthorityRoute({
        jurisdictionId: j.id,
        assetType: 'station',
        barrierType: 'platform_gap_hazard',
        operatorMode: 'indian_railways',
        referenceDate: REF_DATE,
      });
      expect(route.primarySource.id).toBe('src-railmadad');
      expect(route.secondaryAuthorities.some((a) => a.source?.id === 'src-cpgrams')).toBe(true);
      expect(route.secondaryAuthorities.some((a) => a.source?.id === 'src-ccpd')).toBe(true);
    }
  });

  it('routes West Bengal Kolkata Metro to RailMadad 139 (Indian Railways zone)', () => {
    const route = resolveOperatorAndAuthorityRoute({
      jurisdictionId: 'west_bengal',
      assetType: 'lift_escalator',
      barrierType: 'lift_out_of_service',
      operatorMode: 'metro_rail',
      referenceDate: REF_DATE,
    });
    expect(route.primarySource.id).toBe('src-railmadad');
    expect(route.channelSummary).toContain('Kolkata Metro');
  });

  it('surfaces jurisdiction differences across Delhi, Maharashtra, Karnataka, Tamil Nadu, Kerala, and fallback', () => {
    const delhi = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'delhi', operatorMode: 'city_bus', assetType: 'bus', barrierType: 'bus_ramp_inoperable', referenceDate: REF_DATE });
    const mh = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'maharashtra', operatorMode: 'metro_rail', assetType: 'station', barrierType: 'step_free_entrance_missing', referenceDate: REF_DATE });
    const ka = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'karnataka', operatorMode: 'city_bus', assetType: 'bus', barrierType: 'bus_ramp_inoperable', referenceDate: REF_DATE });
    const tn = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'tamil_nadu', operatorMode: 'metro_rail', assetType: 'ticket_counter', barrierType: 'wide_fare_gate_closed', referenceDate: REF_DATE });
    const kl = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'kerala', operatorMode: 'city_bus', assetType: 'bus', barrierType: 'bus_ramp_inoperable', referenceDate: REF_DATE });
    const fallback = resolveOperatorAndAuthorityRoute({ jurisdictionId: 'unknown_xyz', operatorMode: 'city_bus', assetType: 'bus', barrierType: 'bus_ramp_inoperable', referenceDate: REF_DATE });

    expect(delhi.primarySource.id).toBe('src-dtc');
    expect(mh.primarySource.id).toBe('src-mmrda');
    expect(ka.primarySource.id).toBe('src-bmtc');
    expect(tn.primarySource.id).toBe('src-cmrl');
    expect(kl.flags.hasUnavailableSource).toBe(true);
    expect(fallback.jurisdiction.id).toBe('other_state_ut');
    expect(fallback.flags.hasUnavailableSource).toBe(true);
  });

  it('flags municipal vs operator ownership conflict for bus stops and unknown operators', () => {
    const stopRoute = resolveOperatorAndAuthorityRoute({
      jurisdictionId: 'karnataka',
      assetType: 'bus_stop',
      barrierType: 'curb_or_footpath_blocked',
      operatorMode: 'city_bus',
      referenceDate: REF_DATE,
    });
    expect(stopRoute.isStopOrCurbOverlap).toBe(true);
    expect(stopRoute.flags.hasConflictingSource).toBe(true);
    expect(stopRoute.alerts.some((a) => a.title.includes('Shared or uncertain'))).toBe(true);

    const unknownRoute = resolveOperatorAndAuthorityRoute({
      jurisdictionId: 'delhi',
      assetType: 'station',
      barrierType: 'tactile_paving_broken',
      operatorMode: 'unknown_operator',
      referenceDate: REF_DATE,
    });
    expect(unknownRoute.ownershipUncertain).toBe(true);
  });

  it('raises urgent alert for safety hazards and immediate travel assistance', () => {
    const route = resolveOperatorAndAuthorityRoute({
      jurisdictionId: 'delhi',
      assetType: 'lift_escalator',
      barrierType: 'ramp_too_steep_or_escalator_unsafe',
      operatorMode: 'metro_rail',
      isSafetyHazard: true,
      hasImmediateTravelNeed: true,
      referenceDate: REF_DATE,
    });
    expect(route.alerts.some((a) => a.level === 'urgent' && a.message.includes('112'))).toBe(true);
    expect(route.alerts.some((a) => a.level === 'warning')).toBe(true);
  });
});

describe('validateAuditDraft', () => {
  it('rejects missing fields, mismatched asset/barrier, invalid or future dates', () => {
    const bad = validateAuditDraft(
      {
        jurisdictionId: 'delhi',
        assetType: 'bus',
        barrierType: 'lift_out_of_service',
        operatorMode: 'city_bus',
        severity: 'access_blocked',
        generalLocation: 'A',
        observedDate: '2027-01-10',
        description: 'short',
      },
      REF_DATE
    );
    expect(bad.valid).toBe(false);
    expect(bad.errors.barrierType).toBeTruthy();
    expect(bad.errors.generalLocation).toBeTruthy();
    expect(bad.errors.observedDate).toContain('cannot be after');
    expect(bad.errors.description).toBeTruthy();
  });

  it('accepts valid drafts and flags/redacts sensitive patterns automatically', () => {
    const res = validateAuditDraft(
      {
        jurisdictionId: 'delhi',
        assetType: 'station',
        barrierType: 'step_free_entrance_missing',
        operatorMode: 'metro_rail',
        severity: 'access_blocked',
        generalLocation: 'Central Station Gate 2',
        routeOrLine: 'Blue Line',
        observedDate: '2026-12-20',
        description: 'Ramp blocked by barrier. Call me at 9876543210 or email user@example.com with PNR AB123456.',
      },
      REF_DATE
    );
    expect(res.valid).toBe(true);
    expect(res.privacyFindings.length).toBeGreaterThanOrEqual(2);
    expect(res.sanitizedDraft.description).not.toContain('9876543210');
    expect(res.sanitizedDraft.description).not.toContain('user@example.com');
  });
});

describe('assessEvidenceReadiness', () => {
  it('returns empty status when no evidence is added', () => {
    expect(assessEvidenceReadiness([]).status).toBe('empty');
  });

  it('flags missing alt text, missing transcript, unchecked privacy, and sensitive filenames', () => {
    const res = assessEvidenceReadiness([
      {
        modality: 'photo_with_alt_text',
        sourceMode: 'local_file_reference',
        summary: 'Blocked ramp',
        altTextOrTranscript: 'short',
        fileLabel: 'my_aadhaar_scan.jpg',
        facesAndPlatesRemoved: false,
        noPersonalOrMedicalDataConfirmed: false,
      },
      {
        modality: 'audio_note_with_transcript',
        sourceMode: 'metadata_only',
        summary: 'No announcements heard',
        altTextOrTranscript: '',
        noPersonalOrMedicalDataConfirmed: true,
      },
    ]);
    expect(res.status).toBe('needs_attention');
    expect(res.accessibilityGaps.length).toBe(2);
    expect(res.privacyWarnings.length).toBe(3);
  });

  it('marks fully documented and privacy-confirmed evidence as ready', () => {
    const res = assessEvidenceReadiness([
      {
        modality: 'photo_with_alt_text',
        sourceMode: 'metadata_only',
        summary: 'Closed lift door at concourse',
        altTextOrTranscript: 'Metal shutter pulled down across Lift B with no alternate route sign.',
        facesAndPlatesRemoved: true,
        noPersonalOrMedicalDataConfirmed: true,
      },
    ]);
    expect(res.status).toBe('ready');
    expect(res.readyCount).toBe(1);
  });
});

describe('complaint draft, escalation guidance, gap report & exports', () => {
  it('builds a privacy-safe bilingual complaint draft without claiming auto-submission', () => {
    const route = resolveOperatorAndAuthorityRoute({
      jurisdictionId: 'tamil_nadu',
      assetType: 'passenger_info_system',
      barrierType: 'missing_audio_announcements',
      operatorMode: 'metro_rail',
      referenceDate: REF_DATE,
    });
    const draftEn = buildComplaintDraft({
      draft: {
        assetType: 'passenger_info_system',
        barrierType: 'missing_audio_announcements',
        severity: 'information_gap',
        generalLocation: 'Sample Metro Platform 1',
        observedDate: '2026-12-28',
        description: 'Audio announcements were silent during peak hours. Email test@example.com.',
      },
      route,
      evidenceItems: [],
      referenceDate: REF_DATE,
      lang: 'en',
    });
    expect(draftEn).toContain('NOT submitted automatically');
    expect(draftEn).toContain('CMRL');
    expect(draftEn).not.toContain('test@example.com');

    const draftHi = buildComplaintDraft({
      draft: { generalLocation: 'Sample Stop', description: 'Audio notice missing.' },
      route,
      referenceDate: REF_DATE,
      lang: 'hi',
    });
    expect(draftHi).toContain('सुगम्यता शिकायत ड्राफ्ट');
  });

  it('branches escalation steps between Railways (CCPD) and State operators (SCPD) and flags missing ref', () => {
    const rail = buildEscalationGuidance({
      jurisdictionId: 'maharashtra',
      operatorMode: 'indian_railways',
      currentStage: 'submitted_externally',
      daysWaiting: 20,
      hasWrittenRef: false,
      isSystemicBarrier: true,
      referenceDate: REF_DATE,
    });
    expect(rail.isRailway).toBe(true);
    expect(rail.steps[2].authority).toContain('CCPD');
    expect(rail.guidanceNotes.some((n) => n.includes('written acknowledgement'))).toBe(true);
    expect(rail.guidanceNotes.some((n) => n.includes('systemic'))).toBe(true);
    expect(rail.guidanceNotes.some((n) => n.includes('20 days'))).toBe(true);

    const bus = buildEscalationGuidance({
      jurisdictionId: 'maharashtra',
      operatorMode: 'city_bus',
      currentStage: 'closed_unresolved',
      daysWaiting: 0,
      hasWrittenRef: true,
      isSystemicBarrier: false,
      referenceDate: REF_DATE,
    });
    expect(bus.isRailway).toBe(false);
    expect(bus.steps[2].authority).toContain('Maharashtra');
  });

  it('validates gap reports and exports formula-safe CSV and JSON metadata', () => {
    expect(buildGapReportDraft({ issueType: 'broken_official_link', jurisdictionId: 'delhi', summary: 'too short' }, REF_DATE).valid).toBe(false);
    const ok = buildGapReportDraft(
      {
        issueType: 'broken_official_link',
        jurisdictionId: 'delhi',
        officialUrl: 'https://dtc.delhi.gov.in/?token=secret#frag',
        summary: 'Verified link redirected; contact 9876543210 removed automatically.',
      },
      REF_DATE
    );
    expect(ok.valid).toBe(true);
    expect(ok.markdown).not.toContain('token=secret');
    expect(ok.markdown).not.toContain('9876543210');

    const csv = exportAuditLogCsv([
      {
        id: '1',
        shortLabel: '=CMD("calc")',
        jurisdictionId: 'delhi',
        assetType: 'station',
        barrierType: 'lift_out_of_service',
        operatorMode: 'metro_rail',
        severity: 'intermittent_outage',
        generalLocation: '+1+1',
        stage: 'draft_prepared',
        observedDate: REF_DATE,
        evidenceItems: [],
        isSystemicBarrier: true,
      },
    ]);
    expect(csv).toContain(`"'=CMD(""calc"")"`);
    expect(csv).toContain(`"'+1+1"`);

    const json = JSON.parse(exportAuditLogJson([], REF_DATE));
    expect(json.dataKind).toBe('local_draft_unverified');
    expect(json.exportedDate).toBe(REF_DATE);
  });
});
