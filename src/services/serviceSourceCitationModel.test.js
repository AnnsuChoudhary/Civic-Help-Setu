import { describe, expect, it } from 'vitest';
import { buildServiceSourceCitationModel, getCitationForSection, getCitationAccessibilityLabel } from './serviceSourceCitationModel.js';

describe('service source citation model', () => {
  it('links populated sections to valid public references', () => {
    const model = buildServiceSourceCitationModel({ id: 'x', name: 'X', eligibility: ['Adults'], officialSources: [{ name: 'Department', url: 'https://example.gov.in', verified: true }] });
    expect(getCitationForSection(model, 'eligibility').citationStatus).toBe('linked');
    expect(model.sourceCount).toBe(1);
  });

  it('does not expose javascript, data or malformed source destinations', () => {
    const model = buildServiceSourceCitationModel({ name: 'X', documents: ['Proof'], officialSources: [
      { name: 'Unsafe', url: 'javascript:alert(1)' }, { name: 'Malformed', url: 'not a URL' },
    ] });
    expect(model.sourceCount).toBe(0);
    expect(getCitationForSection(model, 'documents').citationStatus).toBe('missing-reference');
    expect(model.sources.every((source) => source.url === null)).toBe(true);
  });

  it('distinguishes missing, unpopulated and populated service sections', () => {
    const model = buildServiceSourceCitationModel({ name: 'X', eligibility: ['Adults'], officialSources: [] });
    expect(getCitationForSection(model, 'eligibility').citationStatus).toBe('missing-reference');
    expect(getCitationForSection(model, 'documents').citationStatus).toBe('not-applicable');
    expect(model.missingCount).toBe(0);
  });

  it('provides accessible source labels and safe empty state', () => {
    expect(getCitationAccessibilityLabel({ label: 'Eligibility' }, { name: 'Official notice' })).toContain('Eligibility supported by Official notice');
    expect(buildServiceSourceCitationModel(null).sections).toEqual([]);
  });
});
