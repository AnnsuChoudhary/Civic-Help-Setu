/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FOOTPATH_SOURCE_CATALOG } from '../src/data/footpathResolutionCatalog.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

const ROOT = process.cwd();

describe('Footpath Encroachment & Accessible Walking Route Planner regression & discovery checks (#4296)', () => {
  it('registers primary, alias, learn, and existing pedestrian routes without breaking prior features', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/footpath-resolution"');
    expect(appSource).toContain('path="/footpath-encroachment-planner"');
    expect(appSource).toContain('path="/services/footpath-resolution"');

    // Existing pedestrian & footpath routes remain intact
    expect(appSource).toContain('path="/pedestrian-barrier-map"');
    expect(appSource).toContain('path="/pedestrian-routes"');
    expect(appSource).toContain('path="/accessible-routes"');
    expect(appSource).toContain('path="/municipal-footpath-obstruction-complaint"');

    const learnRoute = fs.readFileSync(
      path.join(ROOT, 'src/learn/routes/footpath-resolution.js'),
      'utf8'
    );
    expect(learnRoute).toContain('footpathResolution/Navigator.jsx');
  });

  it('wires Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/footpath-resolution'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/footpath-resolution'");

    for (const route of [
      '/footpath-resolution',
      '/footpath-encroachment-planner',
      '/services/footpath-resolution',
      '/learn/footpath-resolution',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Footpath Encroachment');
    }

    expect(ROUTE_PATTERNS).toContain('/footpath-resolution');
    expect(ROUTE_PATTERNS).toContain('/footpath-encroachment-planner');
    expect(ROUTE_PATTERNS).toContain('/services/footpath-resolution');
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_footpath_resolution_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_footpath_resolution_v1'].consentRequired).toBe(true);
  });

  it('keeps API dispatcher mount and server-only Firestore rules intact', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"footpath-resolution": footpathResolution');
    expect(apiSource).toContain('"footpath-resolution",');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /footpathResolutionReviews/{recordId}');
    expect(rulesSource).toContain('match /footpathResolutionCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /footpathResolutionAudit/{auditId}');
  });

  it('ensures every non-null official source URL in the catalog uses HTTPS', () => {
    for (const record of FOOTPATH_SOURCE_CATALOG) {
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
      expect(loc.nav.footpathResolution).toBeTruthy();
      expect(loc.nav.footpathResolution).not.toBe(enLocale.nav.footpathResolution);
      expect(loc.footpathResolution.title).toBeTruthy();
      expect(loc.footpathResolution.title).not.toBe(enLocale.footpathResolution.title);
      expect(loc.footpathResolution.tabs.builder).not.toBe(enLocale.footpathResolution.tabs.builder);
    }
  });
});
