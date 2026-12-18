import { describe, it, expect } from 'vitest';
import SCHEME_CHANGE_IMPACT_SCENARIOS, { LEVEL_CATALOG } from './schemeChangeImpactScenarios';
import {
  IMPACT_DOMAINS,
  summarizeSourceHealth,
  validateAllScenarios,
  validateScenario,
} from '../services/schemeChangeImpactService';

describe('schemeChangeImpactScenarios registry & data validation', () => {
  it('passes validateAllScenarios for every bundled synthetic scenario', () => {
    const report = validateAllScenarios(SCHEME_CHANGE_IMPACT_SCENARIOS);
    expect(report.valid).toBe(true);
    expect(report.results.length).toBe(3);
    report.results.forEach((r) => {
      expect(r.valid, `errors for ${r.id}: ${r.errors.join('; ')}`).toBe(true);
    });
  });

  it('covers all 3 levels with unique ids/slugs, synthetic markers, and preserved versions', () => {
    const levelIds = new Set(LEVEL_CATALOG.map((l) => l.id));
    const seenIds = new Set();
    const seenSlugs = new Set();

    SCHEME_CHANGE_IMPACT_SCENARIOS.forEach((sc) => {
      expect(sc.isSynthetic).toBe(true);
      expect(levelIds.has(sc.level)).toBe(true);
      expect(seenIds.has(sc.id)).toBe(false);
      expect(seenSlugs.has(sc.slug)).toBe(false);
      seenIds.add(sc.id);
      seenSlugs.add(sc.slug);

      expect(sc.versions.prior.versionCode).not.toBe(sc.versions.amended.versionCode);
      expect(sc.versions.prior.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sc.versions.amended.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const priorDomains = new Set(sc.versions.prior.rules.map((r) => r.domain));
      const amendedDomains = new Set(sc.versions.amended.rules.map((r) => r.domain));
      IMPACT_DOMAINS.forEach((d) => {
        expect(priorDomains.has(d.id)).toBe(true);
        expect(amendedDomains.has(d.id)).toBe(true);
      });
    });
  });

  it('includes explicit unverified draft and stale source examples for warning coverage', () => {
    const kiran = SCHEME_CHANGE_IMPACT_SCENARIOS.find(
      (s) => s.id === 'kiran-skill-stipend-amendment'
    );
    expect(kiran).toBeTruthy();
    const health = summarizeSourceHealth(kiran, '2026-12-18');
    expect(health.hasUnverified).toBe(true);
    expect(health.hasStale).toBe(true);
    expect(health.overallStatus).toBe('unverified');
  });

  it('rejects non-synthetic scenarios or scenarios containing prohibited personal fields', () => {
    const bad = {
      ...SCHEME_CHANGE_IMPACT_SCENARIOS[0],
      isSynthetic: false,
      summary: 'Please enter Aadhaar and OTP here',
    };
    const res = validateScenario(bad);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('isSynthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('prohibited'))).toBe(true);
  });
});
