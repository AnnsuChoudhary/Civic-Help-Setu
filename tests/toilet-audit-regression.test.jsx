/* global process */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MOCK_SERVICES } from '../src/data/services.js';
import { SEED_PUBLIC_TOILETS } from '../src/data/publicToilets.js';
import { SCHEMA_VERSION } from '../src/data/publicToiletContract.js';
import { TOILET_AUDIT_CATALOG_RECORDS } from '../src/data/toiletAuditNetworkCatalog.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import PublicToiletAuditNetworkPage from '../src/pages/PublicToiletAuditNetworkPage.jsx';
import { safeHttpUrl } from '../src/utils/safeContent.js';

const ROOT = process.cwd();

describe('Public toilet service discovery & official-source regression (#4297 / #4317)', () => {
  it('preserves existing public-toilet-directory service entry and official SBM-U link', () => {
    const entry = MOCK_SERVICES.find((service) => service.id === 'public-toilet-directory');
    expect(entry).toBeDefined();
    expect(entry.name).toContain('Public Toilet Availability');
    expect(entry.officialSources?.length).toBeGreaterThan(0);
    for (const source of entry.officialSources) {
      expect(safeHttpUrl(source.url)).toMatch(/^https?:\/\//);
    }
    expect(entry.officialSources[0].url).toBe('https://swachhbharaturban.gov.in');
  });

  it('keeps existing v1 publicToiletContract schema and seeded facilities intact and linked', () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(SEED_PUBLIC_TOILETS.length).toBeGreaterThanOrEqual(5);
    const seedIds = new Set(SEED_PUBLIC_TOILETS.map((f) => f.id));

    const linked = TOILET_AUDIT_CATALOG_RECORDS.filter((r) => r.linkedFacilityId);
    expect(linked.length).toBe(5);
    for (const record of linked) {
      expect(seedIds.has(record.linkedFacilityId)).toBe(true);
    }
  });

  it('renders unified PublicToiletAuditNetworkPage with a single h1 (no duplicate workspaces)', () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <PublicToiletAuditNetworkPage />
      </LanguageProvider>,
    );
    expect((html.match(/<h1\b/g) || []).length).toBe(1);
    expect((html.match(/role="tablist"/g) || []).length).toBe(1);
  });

  it('wires App.jsx, Navbar, Services directory, RouteMetadata, diagnostics ROUTE_PATTERNS, and storage allowlist', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/public-toilet-audit-network"');
    expect(appSource).toContain('path="/toilet-audit-network"');
    expect(appSource).toContain('path="/services/public-toilet-audit-network"');
    expect(appSource).toContain('path="/public-toilets"');
    expect(appSource).toContain('path="/public-toilet-reporter"');
    expect(appSource).toContain('path="/toilet-inspections"');

    const navSource = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSource).toContain("to: '/public-toilet-audit-network'");

    const servicesSource = fs.readFileSync(path.join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain("to: '/public-toilet-audit-network'");

    for (const route of [
      '/public-toilet-audit-network',
      '/toilet-audit-network',
      '/services/public-toilet-audit-network',
    ]) {
      expect(resolveRouteMetadata(route).title).toContain('Public Toilet Availability');
      expect(ROUTE_PATTERNS).toContain(route);
    }

    expect(STORAGE_INVENTORY_ALLOWLIST['chs_toilet_audit_network_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_toilet_audit_network_v1'].consentRequired).toBe(true);
  });

  it('keeps single clean API dispatcher mount and server-only Firestore rules', () => {
    const apiSource = fs.readFileSync(path.join(ROOT, 'api/[...path].js'), 'utf8');
    const mountMatches = apiSource.match(/"public-toilet-audit-network"\s*:/g) || [];
    expect(mountMatches).toHaveLength(1);

    const rulesSource = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rulesSource).toContain('match /publicToiletAuditReviews/{recordId}');
    expect(rulesSource).toContain('match /publicToiletAuditCorrections/{receiptCode}');
    expect(rulesSource).toContain('match /publicToiletAuditLog/{auditId}');
  });

  it('ensures every official source and contact destination URL across the audit catalog is safe HTTPS', () => {
    for (const record of TOILET_AUDIT_CATALOG_RECORDS) {
      expect(safeHttpUrl(record.source?.url)).toMatch(/^https:\/\//);
      if (record.contactDestination?.url) {
        expect(safeHttpUrl(record.contactDestination.url)).toMatch(/^https:\/\//);
      }
    }
  });

  it('provides genuine multilingual UI labels across en, hi, bn, and ta without copying English', () => {
    const enLocale = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales/en.json'), 'utf8'));
    for (const code of ['hi', 'bn', 'ta']) {
      const loc = JSON.parse(fs.readFileSync(path.join(ROOT, `src/locales/${code}.json`), 'utf8'));
      expect(loc.nav.toiletAuditNetwork).toBeTruthy();
      expect(loc.nav.toiletAuditNetwork).not.toBe(enLocale.nav.toiletAuditNetwork);
      expect(loc.toiletAuditNetwork.title).toBeTruthy();
      expect(loc.toiletAuditNetwork.title).not.toBe(enLocale.toiletAuditNetwork.title);
      expect(loc.toiletAuditNetwork.tabs.directory).not.toBe(enLocale.toiletAuditNetwork.tabs.directory);
    }
  });
});
