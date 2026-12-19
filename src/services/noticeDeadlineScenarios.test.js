import { describe, it, expect } from 'vitest';
import { loadNoticeDeadlineScenarios } from '../data/noticeDeadlineScenarios/index.js';
import { validateScenarioPack } from './noticeDeadlinePlannerService.js';

describe('synthetic notice deadline scenarios', () => {
  const scenarios = loadNoticeDeadlineScenarios();

  it('loads at least 3 scenarios spanning foundation, intermediate, and advanced levels', () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(3);
    const levels = new Set(scenarios.map((s) => s.level));
    expect(levels.has('foundation')).toBe(true);
    expect(levels.has('intermediate')).toBe(true);
    expect(levels.has('advanced')).toBe(true);
  });

  it('passes schema, provenance, branching, calculation, and safety validation for every scenario', () => {
    scenarios.forEach((scenario) => {
      const problems = validateScenarioPack(scenario);
      expect(problems, `Problems in ${scenario.slug}: ${problems.join('; ')}`).toEqual([]);
    });
  });
});
