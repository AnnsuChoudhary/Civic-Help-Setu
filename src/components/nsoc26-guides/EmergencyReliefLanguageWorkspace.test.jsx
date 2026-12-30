import { describe, expect, it } from 'vitest';
import { buildEmergencyReliefLanguageWorkspace, validateEmergencyReliefLanguageWorkspace, EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS } from './EmergencyReliefLanguageWorkspace.jsx';
describe('EmergencyReliefLanguageWorkspace', () => {
  it('requires the minimum jurisdiction and request context', () => {
    expect(Object.keys(validateEmergencyReliefLanguageWorkspace({}))).toEqual(expect.arrayContaining(["region","reliefType","language","issue"]));
  });
  it('rejects overlong free-text input', () => {
    const values = Object.fromEntries(["region","reliefType","language","issue"].map((key) => [key, 'Valid value']));
    values['undefined'] = 'x'.repeat(501);
    expect(Object.keys(validateEmergencyReliefLanguageWorkspace(values)).length).toBeGreaterThan(0);
  });
  it('builds a local note without submitting information', () => {
    const values = Object.fromEntries(["region","reliefType","language","issue"].map((key) => [key, 'Sample only']));
    const note = buildEmergencyReliefLanguageWorkspaceNote(values, [0, 1]);
    expect(note.ok).toBe(true);
    expect(note.text).toContain('not been submitted to an authority');
    expect(note.text).toContain('[x] ' + EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS[0]);
  });
  it('ships meaningful issue-specific readiness checks', () => { expect(EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS.length).toBeGreaterThanOrEqual(6); });
});
