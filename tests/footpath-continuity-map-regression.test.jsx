/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_CORRIDOR_RECORDS } from '../src/features/5232-public-city-footpath-continuity-crossing-gap-map/catalog.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

const ROOT = process.cwd();

describe('Public City Footpath Continuity & Accessible Crossing Gap Mapping Tool regression (#5232)', () => {
  it('registers #5232 routes while keeping existing footpath and pedestrian routes intact', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/footpath-continuity-map"');
    expect(appSource).toContain('path="/services/footpath-continuity-map"');

    // Existing Civic Help Setu pedestrian & footpath routes preserved
    expect(appSource).toContain('path="/footpath-resolution"');
    expect(appSource).toContain('path="/pedestrian-barrier-map"');
    expect(appSource).toContain('path="/pedestrian-routes"');
    expect(appSource).toContain('path="/accessible-routes"');
    expect(appSource).toContain('path="/municipal-footpath-obstruction-complaint"');

    const learnRoute = fs.readFileSync(
      path.join(ROOT, 'src/learn/routes/5232-public-city-footpath-continuity-crossing-gap-map.js'),
      'utf8'
    );
    expect(learnRoute).toContain('FootpathContinuityMapWorkspace.jsx');
  });

  it('wires Navbar, Services, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/footpath-continuity-map'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/footpath-continuity-map'");

    for (const route of [
      '/footpath-continuity-map',
      '/services/footpath-continuity-map',
      '/learn/5232-public-city-footpath-continuity-crossing-gap-map',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Footpath Continuity');
    }

    expect(ROUTE_PATTERNS).toContain('/footpath-continuity-map');
    expect(ROUTE_PATTERNS).toContain('/services/footpath-continuity-map');
    expect(ROUTE_PATTERNS).toContain('/learn/5232-public-city-footpath-continuity-crossing-gap-map');

    expect(STORAGE_INVENTORY_ALLOWLIST['chs_footpath_continuity_map_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_footpath_continuity_map_v1'].consentRequired).toBe(true);
  });

  it('wires API dispatcher mount, server-only Firestore rules, and operations docs', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"footpath-continuity-map": footpathContinuityMap');
    expect(apiSource).toContain('"footpath-continuity-map",');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /footpathContinuityRecords/{recordId}');
    expect(rulesSource).toContain('match /footpathContinuityObservations/{receiptCode}');
    expect(rulesSource).toContain('match /footpathContinuityAudit/{auditId}');

    const docSource = fs.readFileSync(path.join(ROOT, 'docs/footpath-continuity-crossing-gap-map.md'), 'utf8');
    expect(docSource).toContain('Data Ownership');
    expect(docSource).toContain('Source-Review Cadence');
    expect(docSource).toContain('Moderation Responsibilities');
    expect(docSource).toContain('Known Limitations');
    expect(docSource).toContain('Migration & Rollback');
  });

  it('ensures HTTPS official URLs and genuine multilingual translations across en, hi, bn, and ta', () => {
    for (const record of BASELINE_CORRIDOR_RECORDS) {
      expect(record.sourceUrl.startsWith('https://')).toBe(true);
      expect(() => new URL(record.sourceUrl)).not.toThrow();
    }

    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.footpathContinuityMap).toBeTruthy();
      expect(loc.nav.footpathContinuityMap).not.toBe(enLocale.nav.footpathContinuityMap);
      expect(loc.footpathContinuityMap.title).toBeTruthy();
      expect(loc.footpathContinuityMap.title).not.toBe(enLocale.footpathContinuityMap.title);
      expect(loc.footpathContinuityMap.tabs.map).not.toBe(enLocale.footpathContinuityMap.tabs.map);
    }
  });
});
