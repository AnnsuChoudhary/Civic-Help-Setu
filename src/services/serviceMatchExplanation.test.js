import { describe, expect, it } from 'vitest';
import {
  buildServiceMatchExplanation,
  getServiceMatchExplanationText,
  getSearchMatchLabels,
} from './serviceMatchExplanation';

describe('service search match explanations', () => {
  const service = {
    id: 'income-certificate',
    name: 'Income Certificate',
    category: 'Certificates',
    department: 'Revenue Department',
    shortDescription: 'Apply for an income proof certificate',
    eligibility: ['Resident of the state'],
    documents: ['Salary slips'],
  };

  it('identifies fields that contain the search terms', () => {
    const result = buildServiceMatchExplanation(service, 'income certificate');
    expect(result).not.toBeNull();
    expect(result.matches.map((item) => item.label)).toContain('service title');
    expect(result.matches.map((item) => item.label)).toContain('description');
  });

  it('returns no explanation for an empty query or unmatched text', () => {
    expect(buildServiceMatchExplanation(service, '')).toBeNull();
    expect(buildServiceMatchExplanation(service, 'unrelated volcano')).toBeNull();
  });

  it('does not infer eligibility from a text match', () => {
    const result = buildServiceMatchExplanation(service, 'resident');
    expect(result.summary).toContain('Matched');
    expect(result.matches[0].label).toBe('eligibility information');
    expect(getServiceMatchExplanationText(service, 'resident')).toContain('eligibility information');
  });

  it('handles missing fields without errors', () => {
    expect(buildServiceMatchExplanation({ id: 'empty', name: 'Empty' }, 'empty').matches[0].label).toBe('service title');
  });

  it('returns distinct labels for a result explanation', () => {
    expect(getSearchMatchLabels(service, 'revenue')).toEqual(['department']);
    expect(getSearchMatchLabels(service, 'salary')).toEqual(['required documents']);
  });
});
