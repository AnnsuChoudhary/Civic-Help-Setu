import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { PERMISSIONS } from '../src/services/accessControl.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';

describe('community pond encroachment cross-layer regression', () => {
  it('registers route metadata and diagnostics route patterns for primary and alias paths', () => {
    for (const path of [
      '/community-pond-encroachment',
      '/pond-encroachment-evidence',
      '/pond-restoration-follow-up',
    ]) {
      const meta = resolveRouteMetadata(path);
      expect(meta.title).toContain('Community Pond Encroachment');
      expect(ROUTE_PATTERNS).toContain(path);
    }
  });

  it('registers RBAC permissions and consent-gated storage allowlist entry', () => {
    expect(PERMISSIONS['pondEncroachment.flag'].roles).toEqual(['citizen', 'admin']);
    expect(PERMISSIONS['pondEncroachment.review'].roles).toEqual(['admin']);
    expect(PERMISSIONS['pondEncroachment.audit'].roles).toEqual(['admin']);
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_pond_encroachment_v1']).toBeTruthy();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_pond_encroachment_v1'].consentRequired).toBe(true);
  });

  it('wires discoverable links in App, Navbar, Services, and all 4 locale files', () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    const navbar = readFileSync(new URL('../src/components/Navbar.jsx', import.meta.url), 'utf8');
    const services = readFileSync(new URL('../src/pages/Services.jsx', import.meta.url), 'utf8');
    const en = JSON.parse(readFileSync(new URL('../src/locales/en.json', import.meta.url), 'utf8'));
    const hi = JSON.parse(readFileSync(new URL('../src/locales/hi.json', import.meta.url), 'utf8'));
    const bn = JSON.parse(readFileSync(new URL('../src/locales/bn.json', import.meta.url), 'utf8'));
    const ta = JSON.parse(readFileSync(new URL('../src/locales/ta.json', import.meta.url), 'utf8'));

    expect(app).toContain('/community-pond-encroachment');
    expect(navbar).toContain('/community-pond-encroachment');
    expect(services).toContain('/community-pond-encroachment');

    for (const [name, dict] of Object.entries({ en, hi, bn, ta })) {
      expect(dict.nav.communityPondEncroachment, name).toBeTruthy();
      expect(dict.communityPondEncroachment.title, name).toBeTruthy();
    }
  });
});
