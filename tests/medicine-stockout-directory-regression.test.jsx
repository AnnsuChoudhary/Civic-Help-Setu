/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOCK_SERVICES } from '../src/data/services.js';
import { MEDICINE_STOCKOUT_SOURCE_CATALOG } from '../src/data/medicineStockoutDirectoryCatalog.js';
import { MEDICINE_STOCKOUT_STORAGE_KEY } from '../src/constants/medicineStockoutDirectory.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';
import { safeHttpUrl } from '../src/utils/safeContent.js';

const ROOT = process.cwd();

describe('Public Hospital Essential Medicine Stock-Out Directory regression & discovery checks (#4302)', () => {
  it('registers primary, alias, and learn routes while preserving existing health & medicine routes', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/medicine-stockout-directory"');
    expect(appSource).toContain('path="/hospital-medicine-stockout"');
    expect(appSource).toContain('path="/services/medicine-stockout-directory"');

    // Existing health & medicine routes remain intact
    expect(appSource).toContain('path="/medicine-price-control"');
    expect(appSource).toContain('path="/hospital-grievance-escalation"');
    expect(appSource).toContain('path="/health-services"');
    expect(appSource).toContain('path="/patient-rights-workflow"');

    const learnRoute = fs.readFileSync(
      path.join(ROOT, 'src/learn/routes/medicine-stockout-directory.js'),
      'utf8'
    );
    expect(learnRoute).toContain('medicineStockoutDirectory/Navigator.jsx');

    expect(
      fs.existsSync(path.join(ROOT, 'src/services/issue3336FreeMedicineEntitlementGuideService.js'))
    ).toBe(true);
  });

  it('wires Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/medicine-stockout-directory'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/medicine-stockout-directory'");

    for (const route of [
      '/medicine-stockout-directory',
      '/hospital-medicine-stockout',
      '/services/medicine-stockout-directory',
      '/learn/medicine-stockout-directory',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain(
        'Public Hospital Essential Medicine Stock-Out Reporting'
      );
    }

    expect(ROUTE_PATTERNS).toContain('/medicine-stockout-directory');
    expect(ROUTE_PATTERNS).toContain('/hospital-medicine-stockout');
    expect(ROUTE_PATTERNS).toContain('/services/medicine-stockout-directory');
    expect(STORAGE_INVENTORY_ALLOWLIST[MEDICINE_STOCKOUT_STORAGE_KEY]).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST[MEDICINE_STOCKOUT_STORAGE_KEY].consentRequired).toBe(true);
  });

  it('keeps existing MOCK_SERVICES official URLs intact and ensures every non-null catalog URL uses HTTPS .gov.in/.nic.in', () => {
    expect(Array.isArray(MOCK_SERVICES)).toBe(true);
    expect(MOCK_SERVICES.length).toBeGreaterThan(20);
    for (const service of MOCK_SERVICES) {
      const url = service.officialUrl || service.applyUrl || service.portalUrl;
      if (url) {
        expect(safeHttpUrl(url), service.id).toMatch(/^https?:\/\//);
      }
    }

    for (const record of MEDICINE_STOCKOUT_SOURCE_CATALOG) {
      if (record.source.url !== null) {
        expect(record.source.url.startsWith('https://'), record.id).toBe(true);
        const parsed = new URL(record.source.url);
        expect(/(^|\.)(gov|nic)\.in$/i.test(parsed.hostname), record.id).toBe(true);
      }
    }
  });

  it('keeps API dispatcher mount and server-only Firestore rules intact', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"medicine-stockout-directory": medicineStockoutDirectory');
    expect(apiSource).toContain('"medicine-stockout-directory",');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /medicineStockoutReviews/{recordId}');
    expect(rulesSource).toContain('match /medicineStockoutCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /medicineStockoutAudit/{auditId}');
  });

  it('provides valid JSON and genuine multilingual UI labels across en, hi, bn, and ta without copying English', () => {
    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.medicineStockoutDirectory, code).toBeTruthy();
      expect(loc.nav.medicineStockoutDirectory).not.toBe(enLocale.nav.medicineStockoutDirectory);
      expect(loc.medicineStockout.title, code).toBeTruthy();
      expect(loc.medicineStockout.title).not.toBe(enLocale.medicineStockout.title);
      expect(loc.medicineStockout.tabs.builder).not.toBe(enLocale.medicineStockout.tabs.builder);
    }
  });
});
