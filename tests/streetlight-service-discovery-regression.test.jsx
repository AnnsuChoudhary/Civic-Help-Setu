import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOCK_SERVICES } from '../src/data/services.js';
import { STREETLIGHT_SOURCE_CATALOG } from '../src/data/streetlightMonitorCatalog.js';
import { safeHttpUrl } from '../src/utils/safeContent.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('streetlight monitor — service discovery & official-link regression checks (#4294)', () => {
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

  it('keeps every streetlight monitor catalog URL strictly HTTPS and safe', () => {
    STREETLIGHT_SOURCE_CATALOG.forEach((rec) => {
      expect(safeHttpUrl(rec.source?.url), `${rec.id} url`).toMatch(/^https:\/\//);
    });
  });

  it('integrates /streetlight-repair-monitor without breaking existing streetlight or learn routes', () => {
    const appSrc = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8');
    expect(appSrc).toContain('path="/streetlight-repair-monitor"');
    expect(appSrc).toContain('path="/streetlight-failure-monitor"');
    expect(appSrc).toContain('path="/services/streetlight-repair-monitor"');
    expect(appSrc).toContain('path="/streetlights"');
    expect(appSrc).toContain('path="/streetlight-outage-reports"');
    expect(appSrc).toContain('path="/report-streetlight"');

    const navSrc = readFileSync(join(ROOT, 'src/components/Navbar.jsx'), 'utf8');
    expect(navSrc).toContain("to: '/streetlight-repair-monitor'");
    expect(navSrc).toContain("to: '/streetlights'");

    const servicesSrc = readFileSync(join(ROOT, 'src/pages/Services.jsx'), 'utf8');
    expect(servicesSrc).toContain("to: '/streetlight-repair-monitor'");

    const enLocale = JSON.parse(readFileSync(join(ROOT, 'src/locales/en.json'), 'utf8'));
    const hiLocale = JSON.parse(readFileSync(join(ROOT, 'src/locales/hi.json'), 'utf8'));
    const bnLocale = JSON.parse(readFileSync(join(ROOT, 'src/locales/bn.json'), 'utf8'));
    const taLocale = JSON.parse(readFileSync(join(ROOT, 'src/locales/ta.json'), 'utf8'));
    for (const loc of [enLocale, hiLocale, bnLocale, taLocale]) {
      expect(loc.nav.streetlightMonitor).toBeTruthy();
      expect(loc.streetlightMonitor.title).toBeTruthy();
    }

    const rules = readFileSync(join(ROOT, 'firebase/firestore.rules'), 'utf8');
    expect(rules).toContain('match /streetlightMonitorReviews/{recordId}');
    expect(rules).toContain('match /streetlightMonitorCorrections/{receiptCode}');
    expect(rules).toContain('match /streetlightMonitorAudit/{auditId}');

    const apiSrc = readFileSync(join(ROOT, 'api/[...path].js'), 'utf8');
    expect(apiSrc).toContain('"streetlight-repair-monitor"');
  });
});
