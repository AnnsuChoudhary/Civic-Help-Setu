import { describe, expect, it } from 'vitest';
import guide from '../skill-training-assessment-retest-certificate-delay.js';

describe('skill-training-assessment-retest-certificate-delay', () => {
  it('provides a complete issue-specific guide for the NSOC26 catalogue', () => {
    expect(guide.id).toBe('4838');
    expect(guide.title).toContain('Student');
    expect(guide.summary).toBeTruthy();
    expect(guide.jurisdictionNote).toBeTruthy();
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps the workflow evidence-based and protects credentials', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|issuer|institution/);
    expect(content).toMatch(/password|otp|credentials|do not share|never share/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume|not proof/);
    expect(guide.workflow.fields.some((field) => field.type === 'url')).toBe(true);
  });
});
