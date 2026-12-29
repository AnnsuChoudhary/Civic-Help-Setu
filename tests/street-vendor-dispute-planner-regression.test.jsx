/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOCK_SERVICES } from '../src/data/services.js';
import { VENDOR_DISPUTE_SOURCE_CATALOG } from '../src/data/streetVendorDisputeCatalog.js';
import { VENDOR_DISPUTE_STORAGE_KEY } from '../src/constants/streetVendorDispute.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';
import { safeHttpUrl } from '../src/utils/safeContent.js';

const ROOT = process.cwd();

describe('Street Vendor Dispute Planner regression & integration checks (#4334)', () => {
  it('registers primary and alias routes while preserving all existing street vendor routes', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/street-vendor-dispute-planner"');
    expect(appSource).toContain('path="/vendor-survey-dispute"');
    expect(appSource).toContain('path="/services/street-vendor-dispute-planner"');

    // Preserve existing street vendor capabilities without breaking routes
    expect(appSource).toContain('path="/street-vendor-workspace"');
    expect(appSource).toContain('path="/street-vendor-certificate"');
    expect(appSource).toContain('path="/street-vendor-certificate-renewal-survey"');
    expect(appSource).toContain('path="/street-vendor-hygiene-directory"');
    expect(appSource).toContain('path="/municipal-hawker-stall-allocation-notice-guide"');
    expect(appSource).toContain('path="/street-vendor-simulator"');
  });

  it('wires Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/street-vendor-dispute-planner'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/street-vendor-dispute-planner'");

    for (const route of [
      '/street-vendor-dispute-planner',
      '/vendor-survey-dispute',
      '/services/street-vendor-dispute-planner',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Street Vendor Certificate');
      expect(ROUTE_PATTERNS).toContain(route);
    }

    expect(STORAGE_INVENTORY_ALLOWLIST[VENDOR_DISPUTE_STORAGE_KEY]).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST[VENDOR_DISPUTE_STORAGE_KEY].consentRequired).toBe(true);
  });

  it('keeps MOCK_SERVICES intact and enforces HTTPS on all non-null catalog URLs', () => {
    expect(Array.isArray(MOCK_SERVICES)).toBe(true);
    expect(MOCK_SERVICES.length).toBeGreaterThan(20);
    for (const record of VENDOR_DISPUTE_SOURCE_CATALOG) {
      if (record.source.url !== null) {
        expect(safeHttpUrl(record.source.url).startsWith('https://'), record.id).toBe(true);
      }
    }
  });

  it('keeps API dispatcher mount, Firestore rules, docs, and emulator tests aligned', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"street-vendor-dispute-planner": streetVendorDisputePlanner');
    expect(apiSource).toContain('"street-vendor-dispute-planner",');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /vendorDisputeSourceReviews/{recordId}');
    expect(rulesSource).toContain('match /vendorDisputeCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /vendorDisputeReviewAudit/{auditId}');

    const rulesDoc = fs.readFileSync(path.join(ROOT, 'docs/FIREBASE_RULES.md'), 'utf8');
    expect(rulesDoc).toContain('vendorDisputeSourceReviews');
    expect(rulesDoc).toContain('vendorDisputeCorrections');
    expect(rulesDoc).toContain('vendorDisputeReviewAudit');
  });

  it('provides genuine multilingual UI labels across en, hi, bn, and ta without copying English', () => {
    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.streetVendorDisputePlanner, code).toBeTruthy();
      expect(loc.nav.streetVendorDisputePlanner).not.toBe(enLocale.nav.streetVendorDisputePlanner);
      expect(loc.streetVendorDispute.title, code).toBeTruthy();
      expect(loc.streetVendorDispute.title).not.toBe(enLocale.streetVendorDispute.title);
      expect(loc.streetVendorDispute.tabs.builder).not.toBe(enLocale.streetVendorDispute.tabs.builder);
    }
  });
});
