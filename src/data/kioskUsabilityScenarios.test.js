import { describe, it, expect } from 'vitest';
import { KIOSK_USABILITY_SCENARIOS } from './kioskUsabilityScenarios/index.js';
import {
  assessSourceCurrency,
  validateAllKioskScenarios,
  validateKioskScenario,
} from '../services/kioskUsabilityService.js';

describe('kioskUsabilityScenarios data validation', () => {
  it('validates all bundled fictional kiosk scenarios cleanly', () => {
    const report = validateAllKioskScenarios(KIOSK_USABILITY_SCENARIOS);
    expect(report.results.length).toBeGreaterThanOrEqual(3);
    report.results.forEach((r) => {
      expect(r.errors, `Errors in ${r.slug}: ${r.errors.join('; ')}`).toEqual([]);
      expect(r.valid).toBe(true);
    });
    expect(report.allValid).toBe(true);
  });

  it('uses unique scenario ids/slugs and explicitly marks every scenario synthetic', () => {
    const ids = KIOSK_USABILITY_SCENARIOS.map((s) => s.id);
    const slugs = KIOSK_USABILITY_SCENARIOS.map((s) => s.slug);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
    KIOSK_USABILITY_SCENARIOS.forEach((sc) => {
      expect(sc.isSynthetic).toBe(true);
      expect(sc.provenance.jurisdiction.length).toBeGreaterThan(0);
      expect(sc.provenance.sourceVersion.length).toBeGreaterThan(0);
      expect(sc.provenance.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('includes traceable stale-source and unverified-content test cases', () => {
    const assessments = KIOSK_USABILITY_SCENARIOS.map((sc) =>
      assessSourceCurrency(sc, '2026-12-17')
    );
    expect(assessments.some((a) => a.isStale)).toBe(true);
    expect(assessments.some((a) => a.hasUnverifiedContent)).toBe(true);
  });

  it('rejects scenarios containing real-looking Aadhaar, PAN, or credential prompts', () => {
    const base = structuredClone(KIOSK_USABILITY_SCENARIOS[0]);
    base.stages[0].elements[0].previewSnippet = 'Enter your Aadhaar 5544 3322 1100 now';
    const res = validateKioskScenario(base);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('AADHAAR_12_DIGIT'))).toBe(true);
    expect(res.errors.some((e) => e.includes('LIVE_CREDENTIAL_PROMPT'))).toBe(true);
  });

  it('rejects dangling branch node targets and non-synthetic scenarios', () => {
    const bad = structuredClone(KIOSK_USABILITY_SCENARIOS[0]);
    bad.isSynthetic = false;
    bad.stages[1].nodes['node-popup'].options[0].nextNodeId = 'non-existent-node';
    const res = validateKioskScenario(bad);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('isSynthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('missing node'))).toBe(true);
  });
});
