import { describe, it, expect } from 'vitest';
import { CIVIC_RIGHTS_ESCAPE_SCENARIOS } from './civicRightsEscapeScenarios/index.js';
import { loadEscapeScenarios, validateScenario } from '../services/civicRightsEscapeService.js';

describe('civicRightsEscapeScenarios catalog (#3568)', () => {
  it('covers all four required civic domains with Level 3 synthetic scenarios', () => {
    const domains = CIVIC_RIGHTS_ESCAPE_SCENARIOS.map((s) => s.domain);
    expect(domains).toEqual(
      expect.arrayContaining([
        'service_denial',
        'records_access',
        'consumer_disputes',
        'local_infrastructure',
      ])
    );

    const loaded = loadEscapeScenarios();
    expect(loaded).toHaveLength(CIVIC_RIGHTS_ESCAPE_SCENARIOS.length);
    expect(new Set(loaded.map((s) => s.id)).size).toBe(loaded.length);
    expect(new Set(loaded.map((s) => s.slug)).size).toBe(loaded.length);
  });

  it('validates every scenario schema, acyclic stage graph, citations, and synthetic markers', () => {
    for (const sc of CIVIC_RIGHTS_ESCAPE_SCENARIOS) {
      const res = validateScenario(sc);
      expect(res.errors, `Errors in ${sc.id}`).toEqual([]);
      expect(res.valid).toBe(true);
      expect(sc.fictionalProfile?.caseCode).toMatch(/^SYN-/);
      expect(sc.educationalDisclaimer.toLowerCase()).toContain('never a legal determination');
    }
  });

  it('rejects scenarios containing cycles or claiming legal determinations', () => {
    const base = structuredClone(CIVIC_RIGHTS_ESCAPE_SCENARIOS[0]);
    base.claimsLegalDetermination = true;
    expect(validateScenario(base).valid).toBe(false);

    const cyclic = structuredClone(CIVIC_RIGHTS_ESCAPE_SCENARIOS[0]);
    cyclic.stages['room-2-pension-forum'].options[0].nextStageId = 'room-1-ration-forum';
    const cyclicRes = validateScenario(cyclic);
    expect(cyclicRes.valid).toBe(false);
    expect(cyclicRes.errors.some((e) => e.includes('Cycle detected'))).toBe(true);
  });
});
