import { describe, it, expect } from 'vitest';
import {
  buildCollectionDirectory,
  buildHandoverReceipt,
  buildIncidentReport,
  containsSensitiveIdentifier,
  evaluateLastCheckedFreshness,
  filterCollectionPoints,
  validateCollectionPoint,
  validateIncidentReport,
  validateReceiptRecord,
} from './ewasteCollectionService.js';

const REF_DATE = new Date('2026-12-18T12:00:00Z');

const validEntry = {
  id: 'ew-1',
  name: 'CPCB Authorised Centre',
  optionType: 'collection_centre',
  city: 'Delhi NCR',
  area: 'Central Delhi',
  acceptedCategories: ['phones_tablets', 'laptops_pcs'],
  hours: '10:00–17:00',
  sourceName: 'CPCB',
  sourceUrl: 'https://cpcb.nic.in/e-waste/',
  lastChecked: '2026-12-10',
  evidenceReference: 'CPCB-EPR-2026-01',
  evidenceType: 'Official CPCB Registry',
  evidenceVerified: true,
  claimedAuthorised: true,
};

describe('ewasteCollectionService (#3602)', () => {
  describe('evaluateLastCheckedFreshness', () => {
    it('classifies fresh, aging, stale, future-dated, and invalid dates accurately', () => {
      expect(evaluateLastCheckedFreshness('2026-12-01', REF_DATE).status).toBe('fresh');
      expect(evaluateLastCheckedFreshness('2026-08-01', REF_DATE).status).toBe('aging');
      const stale = evaluateLastCheckedFreshness('2026-01-01', REF_DATE);
      expect(stale.status).toBe('stale');
      expect(stale.needsRecheck).toBe(true);

      const future = evaluateLastCheckedFreshness('2027-01-01', REF_DATE);
      expect(future.status).toBe('future-dated');
      expect(future.isInvalidDate).toBe(true);

      const impossible = evaluateLastCheckedFreshness('2026-02-30', REF_DATE);
      expect(impossible.status).toBe('unknown');
      expect(impossible.isInvalidDate).toBe(true);
    });
  });

  describe('no collection point described as authorised without evidence', () => {
    it('marks an entry authorised only when official source, evidence, and valid date are present', () => {
      const check = validateCollectionPoint(validEntry, REF_DATE);
      expect(check.ok).toBe(true);
      expect(check.isAuthorised).toBe(true);
      expect(check.authorisationStatus).toBe('authorised');
    });

    it('downgrades claimedAuthorised entries missing evidence reference to unverified', () => {
      const check = validateCollectionPoint(
        { ...validEntry, id: 'ew-no-ev', evidenceReference: '' },
        REF_DATE
      );
      expect(check.ok).toBe(true);
      expect(check.isAuthorised).toBe(false);
      expect(check.authorisationStatus).toBe('unverified');
      expect(check.unverifiedReasons.join(' ')).toContain('evidence');
    });

    it('downgrades entries with non-official domains or unverified evidence flag', () => {
      const unofficial = validateCollectionPoint(
        { ...validEntry, sourceUrl: 'https://unofficial-collector.example.com/list' },
        REF_DATE
      );
      expect(unofficial.isAuthorised).toBe(false);

      const unverifiedFlag = validateCollectionPoint(
        { ...validEntry, evidenceVerified: false },
        REF_DATE
      );
      expect(unverifiedFlag.isAuthorised).toBe(false);
    });

    it('splits authorised, unverified, and rejected records in buildCollectionDirectory', () => {
      const dir = buildCollectionDirectory(
        [
          validEntry,
          { ...validEntry, id: 'ew-unverified', evidenceVerified: false, lastChecked: '2025-01-01' },
          { id: '', name: 'Broken Record' },
        ],
        REF_DATE
      );
      expect(dir.authorised).toHaveLength(1);
      expect(dir.unverified).toHaveLength(1);
      expect(dir.unverified[0].claimedWithoutEvidence).toBe(true);
      expect(dir.unverified[0].evidenceReference).toBe('');
      expect(dir.rejected).toHaveLength(1);
      expect(dir.staleCount).toBe(1);
    });
  });

  describe('filterCollectionPoints', () => {
    it('filters by query, optionType, category, and authorisedOnly', () => {
      const dir = buildCollectionDirectory(
        [
          validEntry,
          {
            ...validEntry,
            id: 'ew-2',
            name: 'Informal Scrap Desk',
            optionType: 'retail_takeback',
            city: 'Pune',
            area: 'Shivajinagar',
            acceptedCategories: ['batteries_chargers'],
            evidenceVerified: false,
          },
        ],
        REF_DATE
      );

      expect(filterCollectionPoints(dir.allValid, { query: 'delhi' })).toHaveLength(1);
      expect(filterCollectionPoints(dir.allValid, { optionType: 'retail_takeback' })).toHaveLength(1);
      expect(filterCollectionPoints(dir.allValid, { category: 'batteries_chargers' })).toHaveLength(1);
      expect(filterCollectionPoints(dir.allValid, { authorisedOnly: true })).toHaveLength(1);
    });
  });

  describe('privacy boundaries and handover receipt validation', () => {
    it('detects sensitive identifiers such as phone, email, PAN, Aadhaar, and IMEI', () => {
      expect(containsSensitiveIdentifier('Call 9876543210')).toBe(true);
      expect(containsSensitiveIdentifier('IMEI 356938035643809')).toBe(true);
      expect(containsSensitiveIdentifier('user@example.com')).toBe(true);
      expect(containsSensitiveIdentifier('ABCDE1234F')).toBe(true);
      expect(containsSensitiveIdentifier('EPR-2026-041')).toBe(false);
    });

    it('rejects device content uploads, future dates, invalid counts, and PII in receipt builder', () => {
      const withUpload = validateReceiptRecord(
        {
          collectionPointName: 'CPCB Centre',
          handoverDate: '2026-12-18',
          deviceCategory: 'phones_tablets',
          itemCount: 1,
          deviceContents: 'backup.zip',
        },
        REF_DATE
      );
      expect(withUpload.ok).toBe(false);
      expect(withUpload.errors.join(' ')).toContain('Do not attach or upload device contents');

      const withFutureAndPii = buildHandoverReceipt(
        {
          collectionPointName: 'CPCB Centre',
          handoverDate: '2026-12-25',
          deviceCategory: 'phones_tablets',
          itemCount: 0,
          receiptRef: '356938035643809',
        },
        REF_DATE
      );
      expect(withFutureAndPii.ok).toBe(false);
      expect(withFutureAndPii.errors).toHaveLength(3);
    });

    it('builds an optional in-memory handover receipt when inputs are valid', () => {
      const result = buildHandoverReceipt(
        {
          collectionPointName: 'DPCC Authorised Centre',
          handoverDate: '2026-12-17',
          deviceCategory: 'laptops_pcs',
          itemCount: 2,
          receiptRef: 'EPR-ACK-42',
          wipeConfirmed: true,
          notes: 'Handed over intact laptop and charger',
        },
        REF_DATE
      );
      expect(result.ok).toBe(true);
      expect(result.receipt.itemCount).toBe(2);
      expect(result.text).toContain('DPCC Authorised Centre');
      expect(result.text).toContain('EPR-ACK-42');
      expect(result.text).toContain('Data Wipe & Removal Confirmed: Yes');
    });
  });

  describe('unverified dumping and misleading claim report validation', () => {
    it('validates fields and refuses sensitive PII in reports', () => {
      const bad = validateIncidentReport(
        {
          reportType: 'invalid_kind',
          area: '',
          observedDate: '2027-01-01',
          description: 'short',
        },
        REF_DATE
      );
      expect(bad.ok).toBe(false);
      expect(bad.errors).toHaveLength(4);

      const piiReport = buildIncidentReport(
        {
          reportType: 'misleading_claim',
          area: 'Ward 8',
          observedDate: '2026-12-15',
          description: 'Shop claims CPCB license, call 9876543210 for pickup.',
        },
        REF_DATE
      );
      expect(piiReport.ok).toBe(false);
      expect(piiReport.errors.join(' ')).toContain('Remove phone numbers');
    });

    it('builds a clean plain-text incident report draft', () => {
      const good = buildIncidentReport(
        {
          reportType: 'unverified_dumping',
          area: 'Ward 14, Bengaluru',
          observedDate: '2026-12-16',
          pointName: 'Unnamed Vacant Lot',
          claimedSource: 'No signboard or authorisation displayed',
          description: 'Broken CRT monitors and swollen batteries dumped beside storm drain.',
        },
        REF_DATE
      );
      expect(good.ok).toBe(true);
      expect(good.text).toContain('Ward 14, Bengaluru');
      expect(good.text).toContain('Unverified / Illegal E-Waste Dumping or Burning');
    });
  });
});
