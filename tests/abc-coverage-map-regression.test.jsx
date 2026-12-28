import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_ABC_RECORDS } from '../src/data/abcCoverageMapData.js';
import { detectSensitiveData } from '../src/services/abcCoverageMapService.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';
import { ROUTE_PATTERNS } from '../src/utils/diagnostics.js';
import { PERMISSIONS } from '../src/services/accessControl.js';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('Municipal ABC Coverage Map regression checks', () => {
  it('registers allowlisted storage key, route patterns, and admin permissions', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST.chs_abc_coverage_map_v1).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST.chs_abc_coverage_map_v1.consentRequired).toBe(true);

    expect(ROUTE_PATTERNS).toContain('/municipal-abc-coverage-map');
    expect(ROUTE_PATTERNS).toContain('/abc-coverage-map');
    expect(ROUTE_PATTERNS).toContain('/sterilization-transparency-map');

    expect(PERMISSIONS['abcCoverageMap.review']?.roles).toEqual(['admin']);
    expect(PERMISSIONS['abcCoverageMap.audit']?.roles).toEqual(['admin']);
  });

  it('contains zero real personal data, credentials, or exact GPS coordinates in fixtures', () => {
    for (const record of INITIAL_ABC_RECORDS) {
      const check = detectSensitiveData(record);
      expect(check.hasSensitiveData).toBe(false);
    }
  });

  it('exposes consistent locale entries across en, hi, bn, and ta', () => {
    for (const lang of ['en', 'hi', 'bn', 'ta']) {
      const raw = readFileSync(resolve(ROOT_DIR, `src/locales/${lang}.json`), 'utf8');
      const parsed = JSON.parse(raw);
      expect(parsed.nav?.abcCoverageMap).toBeTruthy();
      expect(parsed.abcCoverageMap?.title).toBeTruthy();
      expect(parsed.abcCoverageMap?.tabs?.map).toBeTruthy();
      expect(parsed.abcCoverageMap?.tabs?.review).toBeTruthy();
    }
  });
});
