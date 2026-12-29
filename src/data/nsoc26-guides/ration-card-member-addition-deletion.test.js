import { describe, expect, it } from 'vitest';
import guide from './ration-card-member-addition-deletion.js';

describe('Ration card member addition and deletion guide', () => {
  it('covers both member-change paths and State/UT jurisdiction', () => {
    expect(guide.id).toBe('ration-card-member-addition-deletion');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'changeType')).toBe(true);
    expect(guide.workflow.fields.some((field) => field.name === 'reason')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps ration-card and identity details out of the preparation workflow', () => {
    expect(guide.workflow.description).toMatch(/does not access or update/i);
    expect(guide.workflow.description).toMatch(/Aadhaar/i);
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
  });
});
