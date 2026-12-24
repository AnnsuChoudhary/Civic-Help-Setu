import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOCK_SERVICES } from '../src/data/services.js';
import { PARKING_TARIFF_CATALOG } from '../src/data/parkingTariffCatalog.js';
import { safeHttpUrl } from '../src/utils/safeContent.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('parking feature — service discovery & official-link regression checks', () => {
  it('keeps existing MOCK_SERVICES official URLs intact and safe', () => {
    expect(Array.isArray(MOCK_SERVICES)).toBe(true);
    expect(MOCK_SERVICES.length).toBeGreaterThan(0);

    const urls = MOCK_SERVICES
      .map((s) => s.officialUrl || s.applyUrl || s.portalUrl)
      .filter(Boolean);
    urls.forEach((url) => {
      expect(safeHttpUrl(url), `unsafe service URL: ${url}`).toMatch(/^https?:\/\//);
    });
  });

  it('keeps every parking catalog official source and grievance URL strictly HTTPS and safe', () => {
    PARKING_TARIFF_CATALOG.forEach((rec) => {
      expect(safeHttpUrl(rec.source.url), `${rec.id} source`).toMatch(/^https:\/\//);
      (rec.grievanceDestinations || []).forEach((dest) => {
        expect(safeHttpUrl(dest.url), `${rec.id} dest ${dest.label}`).toMatch(/^https:\/\//);
      });
    });
  });

  it('wires /parking-fee-dispute without breaking existing /fee-evidence and /water-tanker routes', () => {
    const appSrc = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSrc).toContain('path="/parking-fee-dispute"');
    expect(appSrc).toContain('path="/parking-receipt-verification"');
    expect(appSrc).toContain('path="/fee-evidence"');
    expect(appSrc).toContain('path="/water-tanker"');

    const navSrc = readFileSync(join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSrc).toContain("to: '/parking-fee-dispute'");
    expect(navSrc).toContain("to: '/fee-evidence'");
    expect(navSrc).toContain("to: '/water-tanker'");

    const enLocale = JSON.parse(readFileSync(join(ROOT, 'src/locales/en.json'), 'utf8'));
    expect(enLocale.nav.parkingFeeDispute).toBe('Parking Fee & Receipt Check');
    expect(enLocale.parkingDispute.title).toBeTruthy();

    const rules = readFileSync(join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rules).toContain('match /parkingTariffReviews/{recordId}');
    expect(rules).toContain('match /parkingCorrectionReports/{receiptCode}');
    expect(rules).toContain('match /parkingReviewAudit/{auditId}');
  });
});
