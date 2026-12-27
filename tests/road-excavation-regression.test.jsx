/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROAD_EXCAVATION_SOURCE_CATALOG } from '../src/data/roadExcavationCatalog.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

const ROOT = process.cwd();

describe('Road Excavation Permit & Restoration Tracker regression & discovery checks (#4295)', () => {
  it('registers primary, alias, learn, and existing road routes without breaking prior features', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/road-excavation-tracker"');
    expect(appSource).toContain('path="/road-excavation-compliance"');
    expect(appSource).toContain('path="/services/road-excavation-tracker"');
    // Existing road routes remain intact
    expect(appSource).toContain('path="/roadworks"');
    expect(appSource).toContain('path="/road-safety"');

    const learnRoute = fs.readFileSync(
      path.join(ROOT, 'src/learn/routes/road-excavation-tracker.js'),
      'utf8'
    );
    expect(learnRoute).toContain('roadExcavation/Navigator.jsx');
  });

  it('wires Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/road-excavation-tracker'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/road-excavation-tracker'");

    for (const route of [
      '/road-excavation-tracker',
      '/road-excavation-compliance',
      '/services/road-excavation-tracker',
      '/learn/road-excavation-tracker',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Road Excavation Permit');
    }

    expect(ROUTE_PATTERNS).toContain('/road-excavation-tracker');
    expect(ROUTE_PATTERNS).toContain('/road-excavation-compliance');
    expect(ROUTE_PATTERNS).toContain('/services/road-excavation-tracker');
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_road_excavation_tracker_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_road_excavation_tracker_v1'].consentRequired).toBe(true);
  });

  it('keeps API dispatcher mount and server-only Firestore rules intact', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"road-excavation-tracker": roadExcavation');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /roadExcavationReviews/{recordId}');
    expect(rulesSource).toContain('match /roadExcavationCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /roadExcavationAudit/{auditId}');
  });

  it('ensures every non-null official source URL in the catalog uses HTTPS', () => {
    for (const record of ROAD_EXCAVATION_SOURCE_CATALOG) {
      if (record.source.url !== null) {
        expect(record.source.url.startsWith('https://'), record.id).toBe(true);
        expect(() => new URL(record.source.url)).not.toThrow();
      }
    }
  });

  it('provides genuine multilingual UI labels across en, hi, bn, and ta without copying English', () => {
    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.roadExcavationTracker).toBeTruthy();
      expect(loc.nav.roadExcavationTracker).not.toBe(enLocale.nav.roadExcavationTracker);
      expect(loc.roadExcavation.title).toBeTruthy();
      expect(loc.roadExcavation.title).not.toBe(enLocale.roadExcavation.title);
      expect(loc.roadExcavation.tabs.builder).not.toBe(enLocale.roadExcavation.tabs.builder);
    }
  });
});
