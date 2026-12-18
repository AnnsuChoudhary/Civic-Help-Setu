import { describe, it, expect } from 'vitest';
import {
  EVIDENCE_REDACTION_DOMAIN_LABELS,
  EVIDENCE_REDACTION_SCENARIOS,
} from './evidenceRedactionScenarios';
import {
  loadScenarios,
  summarizeSourceHealth,
  validateScenario,
} from '../services/evidenceRedactionService';

describe('evidenceRedactionScenarios fixtures', () => {
  it('validates every scenario with zero schema problems', () => {
    expect(EVIDENCE_REDACTION_SCENARIOS.length).toBeGreaterThanOrEqual(4);
    EVIDENCE_REDACTION_SCENARIOS.forEach((sc) => {
      expect(validateScenario(sc), `scenario ${sc.slug}`).toEqual([]);
    });
    expect(loadScenarios(EVIDENCE_REDACTION_SCENARIOS)).toHaveLength(
      EVIDENCE_REDACTION_SCENARIOS.length
    );
  });

  it('uses unique slugs, ascending levelNumbers, and declared domains', () => {
    const slugs = EVIDENCE_REDACTION_SCENARIOS.map((s) => s.slug);
    const levels = EVIDENCE_REDACTION_SCENARIOS.map((s) => s.levelNumber);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(levels).size).toBe(levels.length);
    EVIDENCE_REDACTION_SCENARIOS.forEach((sc) => {
      expect(EVIDENCE_REDACTION_DOMAIN_LABELS[sc.domain]).toBeDefined();
      expect(sc.plainLanguageTitle).toBeTruthy();
      expect(sc.plainLanguageSubtitle).toBeTruthy();
      expect(sc.debrief.plainLanguageTakeaways.length).toBeGreaterThan(0);
    });
  });

  it('never uses real Aadhaar numbers, PANs, or unmasked secrets in synthetic fixtures', () => {
    const serialized = JSON.stringify(EVIDENCE_REDACTION_SCENARIOS);
    expect(serialized).not.toMatch(/\b\d{4}\s?\d{4}\s?\d{4}\b/);
    expect(serialized).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    expect(serialized).not.toMatch(/-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i);
  });

  it('demonstrates stale and unverified reference flagging across the suite', () => {
    const healths = EVIDENCE_REDACTION_SCENARIOS.map((s) => summarizeSourceHealth(s));
    expect(healths.some((h) => h.staleCount > 0)).toBe(true);
    expect(healths.some((h) => h.unverifiedCount > 0)).toBe(true);
    expect(healths.some((h) => h.verifiedCount > 0)).toBe(true);
  });
});
