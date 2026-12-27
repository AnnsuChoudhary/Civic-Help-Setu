/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANGANWADI_SOURCE_CATALOG } from '../src/data/anganwadiSupplyCatalog.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

const ROOT = process.cwd();

describe('Anganwadi Service Delivery & Nutrition Supply Navigator regression & service discovery checks', () => {
  it('registers primary & alias routes and preserves existing Anganwadi routes untouched', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/anganwadi-supply-navigator"');
    expect(appSource).toContain('path="/anganwadi-supply-monitor"');
    // Existing Anganwadi routes must continue to work
    expect(appSource).toContain('path="/anganwadi-calendar"');
    expect(appSource).toContain('path="/anganwadi-services"');
    expect(appSource).toContain('path="/anganwadi-coverage-worker-contact-verification"');

    const learnRoute = fs.readFileSync(
      path.join(ROOT, 'src/learn/routes/anganwadi-supply-monitor.js'),
      'utf8'
    );
    expect(learnRoute).toContain('anganwadiSupply/Navigator.jsx');
  });

  it('wires Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/anganwadi-supply-navigator'");
    expect(navSource).toContain("to: '/anganwadi-coverage-worker-contact-verification'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/anganwadi-supply-navigator'");

    for (const route of [
      '/anganwadi-supply-navigator',
      '/anganwadi-supply-monitor',
      '/learn/anganwadi-supply-monitor',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Anganwadi Service Delivery');
    }

    expect(ROUTE_PATTERNS).toContain('/anganwadi-supply-navigator');
    expect(ROUTE_PATTERNS).toContain('/anganwadi-supply-monitor');
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_anganwadi_supply_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_anganwadi_supply_v1'].consentRequired).toBe(true);
  });

  it('keeps API dispatcher mount and server-only Firestore rules intact', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"anganwadi-supply-monitor": anganwadiSupply');
    expect(apiSource).toContain('"anganwadi-supply-monitor",');

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /anganwadiSupplyReviews/{recordId}');
    expect(rulesSource).toContain('match /anganwadiSupplyCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /anganwadiSupplyAudit/{auditId}');
  });

  it('ensures all official source URLs in the catalog use HTTPS with no unsafe schemes', () => {
    for (const record of ANGANWADI_SOURCE_CATALOG) {
      expect(record.source.url.startsWith('https://'), record.id).toBe(true);
      expect(() => new URL(record.source.url)).not.toThrow();
    }
  });

  it('provides genuine multilingual UI labels across en, hi, bn, and ta without copying English', () => {
    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.anganwadiSupplyNavigator).toBeTruthy();
      expect(loc.nav.anganwadiSupplyNavigator).not.toBe(enLocale.nav.anganwadiSupplyNavigator);
      expect(loc.anganwadiSupplyNavigator.title).toBeTruthy();
      expect(loc.anganwadiSupplyNavigator.title).not.toBe(enLocale.anganwadiSupplyNavigator.title);
      expect(loc.anganwadiSupplyNavigator.tabs.builder).not.toBe(
        enLocale.anganwadiSupplyNavigator.tabs.builder
      );
    }
  });
});
