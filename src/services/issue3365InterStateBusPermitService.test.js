import { describe, expect, it } from 'vitest';
import {
  COMPLAINT_CHANNELS,
  COMPLAINT_TRACKS,
  EMERGENCY_SAFETY_FIRST_NOTICE,
  ISSUE_3365_METADATA,
  LOCAL_COMPLAINT_PREP_STORAGE_KEY,
  OFFICIAL_NATIONAL_SOURCES,
  OPERATOR_TYPES,
  PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS,
  PERMIT_CATEGORY_GUIDE,
  PERMIT_TYPES,
  PUBLICATION_AND_PRIVACY_POLICY_NOTICE,
  PUBLIC_VERIFICATION_BOUNDARY,
  SAFE_EVIDENCE_CHECKLIST_ITEMS,
  STATE_CODES,
  STATE_TRANSPORT_VERIFICATION_SOURCES,
  assessPublicationSafety,
  buildPrintableComplaintReferenceHtml,
  buildSafeComplaintReferenceSummary,
  classifyComplaintAndRoute,
  detectUnverifiedOrDefamatoryLanguage,
  escapeHtml,
  evaluateEvidenceChecklist,
  evaluateSourceFreshness,
  getInterStateBusPermitReferenceOverview,
  getPublicVerificationGuide,
  hasPrivateOwnerOrSensitivePii,
  loadLocalComplaintPrep,
  redactPrivateOwnerAndPiiText,
  sanitizeComplaintPrepInput,
  saveLocalComplaintPrep,
} from './issue3365InterStateBusPermitService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
  };
}

describe('issue3365InterStateBusPermitService', () => {
  it('exposes verified official national and state transport verification sources with fresh dates', () => {
    expect(ISSUE_3365_METADATA.issueNumber).toBe(3365);
    expect(ISSUE_3365_METADATA.publishesUnverifiedAllegations).toBe(false);
    expect(ISSUE_3365_METADATA.publishesPrivateVehicleOwnerData).toBe(false);

    for (const src of OFFICIAL_NATIONAL_SOURCES) {
      expect(src.isOfficial).toBe(true);
      expect(src.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    for (const state of Object.values(STATE_TRANSPORT_VERIFICATION_SOURCES)) {
      expect(state.isOfficial).toBe(true);
      expect(state.statePortalUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(state.publicVerificationUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }

    const freshness = evaluateSourceFreshness();
    expect(freshness.allValid).toBe(true);
    expect(freshness.staleOrInvalidIds).toEqual([]);

    const staleCheck = evaluateSourceFreshness(
      [
        {
          id: 'stale-example',
          name: 'Stale Portal',
          url: 'https://vahan.parivahan.gov.in',
          lastVerified: '2025-01-01',
        },
        {
          id: 'unofficial-example',
          name: 'Third-party Scraper',
          url: 'https://unofficial-bus-owner-lookup.example.com',
          lastVerified: '2026-12-17',
        },
      ],
      '2026-12-17'
    );
    expect(staleCheck.allValid).toBe(false);
    expect(staleCheck.staleOrInvalidIds).toEqual(['stale-example', 'unofficial-example']);
  });

  it('builds public verification route guides and distinguishes public vs masked owner fields', () => {
    const guide = getPublicVerificationGuide({
      originStateCode: STATE_CODES.DELHI,
      destinationStateCode: STATE_CODES.UTTAR_PRADESH,
      operatorType: OPERATOR_TYPES.AGGREGATOR_BOOKED_PRIVATE,
      permitType: PERMIT_TYPES.ALL_INDIA_TOURIST_PERMIT,
    });

    expect(guide.isInterStateDifferent).toBe(true);
    expect(guide.originState.statePortalUrl).toBe('https://transport.delhi.gov.in');
    expect(guide.destinationState.statePortalUrl).toBe('https://uptransport.upsdc.gov.in');
    expect(guide.matchedPermit?.permitType).toBe(PERMIT_TYPES.ALL_INDIA_TOURIST_PERMIT);
    expect(guide.verificationSteps).toHaveLength(4);
    expect(guide.publicVerificationBoundary).toEqual(PUBLIC_VERIFICATION_BOUNDARY);
    expect(guide.publicVerificationBoundary.nonPublicOrMaskedFields.join(' ')).toContain(
      'residential address'
    );
    expect(guide.operatorGuidance).toContain('Vahan');
  });

  it('clearly distinguishes passenger service complaints, regulatory permit enforcement, and immediate safety emergencies', () => {
    expect(PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS.length).toBeGreaterThanOrEqual(5);
    expect(PERMIT_CATEGORY_GUIDE.map((p) => p.permitType)).toEqual([
      PERMIT_TYPES.STAGE_CARRIAGE,
      PERMIT_TYPES.CONTRACT_CARRIAGE,
      PERMIT_TYPES.ALL_INDIA_TOURIST_PERMIT,
      PERMIT_TYPES.RECIPROCAL_INTER_STATE,
    ]);

    const serviceOnly = classifyComplaintAndRoute({
      refundOrCancellationDispute: true,
      fareOverchargeOrAmenityFailure: true,
    });
    expect(serviceOnly.primaryTrack).toBe(COMPLAINT_TRACKS.PASSENGER_SERVICE);
    expect(serviceOnly.isDualTrack).toBe(false);
    expect(serviceOnly.recommendedChannels.some((c) => c.id === 'nch-1915')).toBe(true);
    expect(serviceOnly.recommendedChannels.some((c) => c.id === 'sta-rto-enforcement')).toBe(false);

    const regulatoryOnly = classifyComplaintAndRoute({
      unpermittedOrExpiredPermit: true,
      expiredFitnessOrInsurance: true,
      originStateCode: STATE_CODES.MAHARASHTRA,
      destinationStateCode: STATE_CODES.KARNATAKA,
    });
    expect(regulatoryOnly.primaryTrack).toBe(COMPLAINT_TRACKS.REGULATORY_PERMIT);
    expect(regulatoryOnly.isDualTrack).toBe(false);
    expect(regulatoryOnly.recommendedChannels.some((c) => c.id === 'sta-rto-enforcement')).toBe(true);
    expect(regulatoryOnly.originEnforcementScope).toContain('Maharashtra');
    expect(regulatoryOnly.destinationEnforcementScope).toContain('Karnataka');

    const dualTrack = classifyComplaintAndRoute({
      illegalEnRoutePickup: true,
      refundOrCancellationDispute: true,
    });
    expect(dualTrack.primaryTrack).toBe(COMPLAINT_TRACKS.REGULATORY_PERMIT);
    expect(dualTrack.isDualTrack).toBe(true);
    expect(dualTrack.dualTrackNotice).toContain('RTO enforcement does not automatically process');

    const emergency = classifyComplaintAndRoute({
      drunkOrRecklessDriving: true,
      refundOrCancellationDispute: true,
    });
    expect(emergency.primaryTrack).toBe(COMPLAINT_TRACKS.IMMEDIATE_SAFETY_EMERGENCY);
    expect(emergency.emergencyTriggered).toBe(true);
    expect(emergency.emergencyNotice).toBe(EMERGENCY_SAFETY_FIRST_NOTICE);
    expect(emergency.recommendedChannels[0].id).toBe('erss-112-highway');
  });

  it('strictly prevents publishing unverified allegations or private vehicle-owner data', () => {
    expect(
      hasPrivateOwnerOrSensitivePii({
        ownerAddress: '123 MG Road, Lucknow',
      })
    ).toBe(true);
    expect(
      hasPrivateOwnerOrSensitivePii({
        chassisNumber: 'MA1TA2MK0G2123456',
      })
    ).toBe(true);
    expect(hasPrivateOwnerOrSensitivePii('Owner phone: 9876543210')).toBe(true);
    expect(hasPrivateOwnerOrSensitivePii('Bus departed 45 minutes late at toll plaza.')).toBe(false);

    const redacted = redactPrivateOwnerAndPiiText(
      'Owner Name: Ramesh Kumar, Phone 9876543210, Aadhaar 1234 5678 9012, email test@example.com'
    );
    expect(redacted).not.toContain('Ramesh Kumar');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('test@example.com');
    expect(redacted).toContain('[REDACTED_PRIVATE_OWNER_DATA]');
    expect(redacted).toContain('[REDACTED_PII]');

    const defamatory = detectUnverifiedOrDefamatoryLanguage(
      'This operator is a total scammer and corrupt mafia!'
    );
    expect(defamatory.flagged).toBe(true);
    expect(defamatory.matchedPhrases.length).toBeGreaterThanOrEqual(1);

    const blockedUnverified = assessPublicationSafety({
      text: 'The operator is a scammer running without a permit.',
      allegationVerifiedByOfficialRecord: false,
      includesUnverifiedAllegations: true,
    });
    expect(blockedUnverified.canPublish).toBe(false);
    expect(blockedUnverified.recommendedMode).toBe('private_official_filing_only');
    expect(blockedUnverified.hasUnverifiedAllegation).toBe(true);
    expect(blockedUnverified.blockingReasons.length).toBeGreaterThanOrEqual(2);

    const blockedOwnerPii = assessPublicationSafety({
      text: 'Verified order #42',
      payload: { ownerAddress: 'Private House 9, Pune' },
      allegationVerifiedByOfficialRecord: true,
      includesUnverifiedAllegations: false,
    });
    expect(blockedOwnerPii.canPublish).toBe(false);
    expect(blockedOwnerPii.hasPrivateOwnerOrPii).toBe(true);

    const verifiedFactual = assessPublicationSafety({
      text: 'STA Order No. STA/2026/88 suspended permit on 2026-11-10.',
      allegationVerifiedByOfficialRecord: true,
      includesUnverifiedAllegations: false,
      includesPrivateOwnerData: false,
    });
    expect(verifiedFactual.canPublish).toBe(true);
    expect(verifiedFactual.recommendedMode).toBe('verified_official_reference_only');
  });

  it('evaluates the safe incident and ticket evidence checklist and sanitizes inputs', () => {
    const partial = evaluateEvidenceChecklist({
      checkedItemIds: ['ticket-pnr-and-operator', 'visible-bus-registration-plate'],
      incidentNotes: 'AC failed at 01:30; Owner Phone: 9811122233',
    });
    expect(partial.totalItems).toBe(SAFE_EVIDENCE_CHECKLIST_ITEMS.length);
    expect(partial.completedCount).toBe(2);
    expect(partial.readyForOfficialSubmission).toBe(false);
    expect(partial.missingCriticalIds).toContain('vahan-public-status-snapshot');
    expect(partial.publicationSafety.canPublish).toBe(false);
    expect(partial.publicationSafety.sanitizedText).not.toContain('9811122233');

    const allIds = SAFE_EVIDENCE_CHECKLIST_ITEMS.map((item) => item.id);
    const complete = evaluateEvidenceChecklist({
      checkedItemIds: allIds,
      incidentNotes: 'Bus stopped 40 km before destination without alternative coach.',
    });
    expect(complete.readinessPercentage).toBe(100);
    expect(complete.readyForOfficialSubmission).toBe(true);
    expect(complete.missingCriticalIds).toEqual([]);
    expect(complete.publicationSafety.canPublish).toBe(false);

    const sanitized = sanitizeComplaintPrepInput({
      originStateCode: STATE_CODES.DELHI,
      ownerName: 'Private Person',
      chassisNumber: 'ABCD12345678',
      note: 'Call 9876543210 for details',
    });
    expect(sanitized.rejectedKeys).toEqual(['ownerName', 'chassisNumber']);
    expect(sanitized.sanitized.note).toContain('[REDACTED_PII]');
    expect(sanitized.sanitized.ownerName).toBeUndefined();
  });

  it('blocks saving private owner data in local storage and preserves sanitized prep state', () => {
    const storage = createMemoryStorage();
    const rejected = saveLocalComplaintPrep(
      {
        originStateCode: STATE_CODES.KERALA,
        ownerAddress: 'House 12, Kochi',
      },
      storage
    );
    expect(rejected.saved).toBe(false);
    expect(storage.getItem(LOCAL_COMPLAINT_PREP_STORAGE_KEY)).toBeNull();

    const saved = saveLocalComplaintPrep(
      {
        originStateCode: STATE_CODES.KERALA,
        destinationStateCode: STATE_CODES.KARNATAKA,
        operatorType: OPERATOR_TYPES.PRIVATE_OPERATOR,
        permitType: PERMIT_TYPES.CONTRACT_CARRIAGE,
        checkedItemIds: ['ticket-pnr-and-operator', 'invalid-id'],
        incidentNotes: 'Departed late; contact 9988776655 omitted',
      },
      storage
    );
    expect(saved.saved).toBe(true);
    expect(saved.state.checkedItemIds).toEqual(['ticket-pnr-and-operator']);
    expect(saved.state.incidentNotes).not.toContain('9988776655');

    const loaded = loadLocalComplaintPrep(storage);
    expect(loaded.originStateCode).toBe(STATE_CODES.KERALA);
    expect(loaded.destinationStateCode).toBe(STATE_CODES.KARNATAKA);
    expect(loaded.checkedItemIds).toEqual(['ticket-pnr-and-operator']);
  });

  it('builds XSS-safe printable reference HTML with [FILL OFFLINE] placeholders and full overview', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );

    const html = buildPrintableComplaintReferenceHtml({
      originStateCode: STATE_CODES.RAJASTHAN,
      destinationStateCode: STATE_CODES.GUJARAT,
      scenario: {
        unpermittedOrExpiredPermit: true,
        refundOrCancellationDispute: true,
      },
      checkedItemIds: ['ticket-pnr-and-operator'],
      incidentNotes: '<img src=x onerror=alert(1)> AC stopped working',
    });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('https://vahan.parivahan.gov.in');
    expect(html).toContain(escapeHtml(PUBLICATION_AND_PRIVACY_POLICY_NOTICE));
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');

    const summary = buildSafeComplaintReferenceSummary({
      originStateCode: STATE_CODES.TAMIL_NADU,
      destinationStateCode: STATE_CODES.TELANGANA,
      scenario: { refundOrCancellationDispute: true },
      incidentNotes: 'Refund pending after trip cancellation.',
    });
    expect(summary.neverPublishPublicly).toBe(true);

    const overview = getInterStateBusPermitReferenceOverview();
    expect(overview.metadata.issueNumber).toBe(3365);
    expect(overview.complaintChannels).toEqual(COMPLAINT_CHANNELS);
    expect(overview.sourceFreshness.allValid).toBe(true);
  });
});
