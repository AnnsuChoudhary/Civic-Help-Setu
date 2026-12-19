import { describe, it, expect } from 'vitest';
import {
  UNVERIFIED_AUTHORITY_ID,
  VERIFIED_CARCASS_REMOVAL_AUTHORITIES,
} from '../data/animalCarcassAuthorities.js';
import {
  CARCASS_STATUSES,
  buildCompletionReceiptText,
  confirmCarcassRemoval,
  correctCarcassRemovalRequest,
  createCarcassRemovalRequest,
  detectProhibitedCarcassData,
  evaluateAuthorityVerification,
  filterCarcassRequests,
  recordCarcassAcknowledgement,
  recordRemovalDispatch,
  reopenCarcassRequest,
  summarizeCarcassRequests,
  validateCarcassRemovalInput,
} from './animalCarcassRemovalService.js';

const NOW = new Date('2026-11-20T10:00:00Z');

function validPayload(overrides = {}) {
  return {
    jurisdictionId: 'delhi-mcd',
    wardOrLocality: 'Ward 42 / Rohini Sector 7',
    publicLandmark: 'Outer Ring Road near Madhuban Chowk bus stop',
    spaceType: 'public_road',
    animalCategory: 'small_companion_stray',
    roadSafetyRisk: 'active_traffic_obstruction',
    observedAt: '2026-11-20T09:30:00Z',
    observationNotes: 'Lying near westbound bus bay edge',
    nonContactAcknowledged: true,
    ...overrides,
  };
}

describe('animalCarcassRemovalService (#3592)', () => {
  describe('validation and privacy boundaries', () => {
    it('requires the non-contact safety pledge before logging a request', () => {
      const res = validateCarcassRemovalInput(validPayload({ nonContactAcknowledged: false }), NOW);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.includes('NOT touch, lift, or move'))).toBe(true);
    });

    it('rejects missing approximate location, invalid categories, and future timestamps', () => {
      const res = validateCarcassRemovalInput(
        validPayload({
          wardOrLocality: 'A',
          publicLandmark: 'Road',
          animalCategory: 'invalid',
          roadSafetyRisk: 'invalid',
          observedAt: '2026-11-20T12:00:00Z',
        }),
        NOW
      );
      expect(res.valid).toBe(false);
      expect(res.errors.length).toBeGreaterThanOrEqual(4);
    });

    it('requires custom municipality name when unverified-other is chosen', () => {
      const res = validateCarcassRemovalInput(
        validPayload({ jurisdictionId: UNVERIFIED_AUTHORITY_ID, customJurisdiction: 'AB' }),
        NOW
      );
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.includes('municipality or local body name'))).toBe(true);
    });

    it('blocks phone numbers, emails, Aadhaar, residential flat/house numbers, and precise GPS coordinates', () => {
      expect(detectProhibitedCarcassData('Call 9876543210').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData('Mail me@example.org').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData('Aadhaar 1234 5678 9012').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData('Outside Flat No 12B').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData('Near House #45').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData('Coords 28.6139, 77.2090').hasProhibited).toBe(true);
      expect(detectProhibitedCarcassData({ reporterPhone: '9876543210' }).hasProhibited).toBe(true);

      const res = createCarcassRemovalRequest(
        validPayload({ publicLandmark: 'Opposite Flat No 14A at 28.6139, 77.2090' }),
        { now: NOW }
      );
      expect(res.ok).toBe(false);
      expect(res.errors[0]).toContain('Remove personal identifiers or precise reporter location');
    });
  });

  describe('request creation & authority provenance', () => {
    it('creates a no-login request with precise location omitted and verified authority snapshot', () => {
      const res = createCarcassRemovalRequest(validPayload(), { now: NOW });
      expect(res.ok).toBe(true);
      expect(res.request.noLogin).toBe(true);
      expect(res.request.publicPreciseLocationShared).toBe(false);
      expect(res.request.approximateLocation.preciseLocationOmitted).toBe(true);
      expect(res.request.trackingCode).toMatch(/^ACR-2026-[A-Z0-9]{6}$/);
      expect(res.request.stage).toBe(CARCASS_STATUSES.SUBMITTED);
      expect(res.request.authoritySnapshot.verificationStatus).toBe('verified');
      expect(res.request.authoritySnapshot.officialSource.url).toBe('https://mcdonline.nic.in/');
    });

    it('flags stale or unverified authority sources accurately', () => {
      const unverified = VERIFIED_CARCASS_REMOVAL_AUTHORITIES.find((a) => a.id === UNVERIFIED_AUTHORITY_ID);
      expect(evaluateAuthorityVerification(unverified, NOW).status).toBe('unverified');

      const staleDate = new Date('2027-06-01T00:00:00Z');
      const mcd = VERIFIED_CARCASS_REMOVAL_AUTHORITIES.find((a) => a.id === 'delhi-mcd');
      expect(evaluateAuthorityVerification(mcd, staleDate).status).toBe('needs_reverification');
    });
  });

  describe('lifecycle state transitions & completion receipt', () => {
    it('prevents skipping acknowledgement/dispatch directly to removal confirmation', () => {
      const created = createCarcassRemovalRequest(validPayload(), { now: NOW }).request;
      const skipped = confirmCarcassRemoval(
        created,
        { removalVerified: true, sanitizationConfirmed: true },
        NOW
      );
      expect(skipped.ok).toBe(false);
      expect(skipped.errors[0]).toContain('Cannot transition request from "submitted" to "removed_confirmed"');
    });

    it('tracks submitted -> acknowledged -> removal_dispatched -> removed_confirmed -> reopened -> removed_confirmed', () => {
      const created = createCarcassRemovalRequest(validPayload(), { now: NOW }).request;

      const acked = recordCarcassAcknowledgement(
        created,
        { docketReference: 'MCD-88412', channelUsed: 'Helpline 155305', note: 'Forwarded to Zone 4' },
        new Date('2026-11-20T10:15:00Z')
      );
      expect(acked.ok).toBe(true);
      expect(acked.request.stage).toBe(CARCASS_STATUSES.ACKNOWLEDGED);

      const dispatched = recordRemovalDispatch(
        acked.request,
        { crewReference: 'Sanitation Van 07', dispatchNote: 'En route' },
        new Date('2026-11-20T11:00:00Z')
      );
      expect(dispatched.ok).toBe(true);
      expect(dispatched.request.stage).toBe(CARCASS_STATUSES.REMOVAL_DISPATCHED);

      const confirmed = confirmCarcassRemoval(
        dispatched.request,
        {
          removalVerified: true,
          sanitizationConfirmed: true,
          crewOrUnitRef: 'Sanitation Van 07',
          disposalMethod: 'municipal_sanitation_van',
          confirmationNotes: 'Carcass lifted and lime sprinkled',
        },
        new Date('2026-11-20T12:10:00Z')
      );
      expect(confirmed.ok).toBe(true);
      expect(confirmed.request.stage).toBe(CARCASS_STATUSES.REMOVED_CONFIRMED);
      expect(confirmed.request.completionReceipt.receiptId).toMatch(/^RCP-20261120-/);
      expect(confirmed.request.completionReceipt.publicPreciseLocationShared).toBe(false);
      expect(confirmed.request.completionReceipt.sanitizationConfirmed).toBe(true);

      const receiptText = buildCompletionReceiptText(confirmed.request);
      expect(receiptText).toContain('DO NOT TOUCH, LIFT, OR MOVE THE CARCASS');
      expect(receiptText).toContain('Precise Reporter Location: OMITTED');
      expect(receiptText).toContain(confirmed.request.completionReceipt.receiptId);

      const reopened = reopenCarcassRequest(
        confirmed.request,
        { reason: 'Spot still needs disinfectant washing' },
        new Date('2026-11-20T13:00:00Z')
      );
      expect(reopened.ok).toBe(true);
      expect(reopened.request.stage).toBe(CARCASS_STATUSES.REOPENED);
      expect(reopened.request.completionReceipt.supersededAt).toBeTruthy();

      const reconfirmed = confirmCarcassRemoval(
        reopened.request,
        { removalVerified: true, sanitizationConfirmed: true },
        new Date('2026-11-20T14:00:00Z')
      );
      expect(reconfirmed.ok).toBe(true);
      expect(reconfirmed.request.stage).toBe(CARCASS_STATUSES.REMOVED_CONFIRMED);
      expect(reconfirmed.request.completionReceipt.supersededAt).toBeUndefined();
    });

    it('rejects PII in acknowledgement, dispatch, confirmation, reopen, and correction updates', () => {
      const created = createCarcassRemovalRequest(validPayload(), { now: NOW }).request;
      const badAck = recordCarcassAcknowledgement(
        created,
        { docketReference: 'DOC-1', channelUsed: '9876543210' },
        NOW
      );
      expect(badAck.ok).toBe(false);

      const acked = recordCarcassAcknowledgement(
        created,
        { docketReference: 'DOC-100', channelUsed: '155305' },
        NOW
      ).request;

      const badEdit = correctCarcassRemovalRequest(
        acked,
        { publicLandmark: 'House No 22 near gate' },
        NOW
      );
      expect(badEdit.ok).toBe(false);

      const goodEdit = correctCarcassRemovalRequest(
        acked,
        { publicLandmark: 'Outer Ring Road eastbound bus bay' },
        NOW
      );
      expect(goodEdit.ok).toBe(true);
      expect(goodEdit.request.approximateLocation.publicLandmark).toBe('Outer Ring Road eastbound bus bay');
    });

    it('filters and summarizes requests accurately', () => {
      const r1 = createCarcassRemovalRequest(validPayload(), { now: NOW }).request;
      const r2Base = createCarcassRemovalRequest(
        validPayload({ roadSafetyRisk: 'off_carriageway_verge', wardOrLocality: 'Ward 12' }),
        { now: NOW }
      ).request;
      const r2Ack = recordCarcassAcknowledgement(r2Base, { docketReference: 'DOC-22', channelUsed: '155305' }, NOW).request;
      const r2Done = confirmCarcassRemoval(r2Ack, { removalVerified: true, sanitizationConfirmed: true }, NOW).request;

      const summary = summarizeCarcassRequests([r1, r2Done]);
      expect(summary).toEqual({
        total: 2,
        criticalHazards: 1,
        awaitingRemoval: 1,
        receiptsIssued: 1,
      });

      expect(filterCarcassRequests([r1, r2Done], { query: 'Ward 12' })).toHaveLength(1);
      expect(filterCarcassRequests([r1, r2Done], { stage: CARCASS_STATUSES.REMOVED_CONFIRMED })).toHaveLength(1);
    });
  });
});
