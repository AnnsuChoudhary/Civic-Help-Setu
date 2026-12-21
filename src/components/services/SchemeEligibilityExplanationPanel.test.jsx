import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SchemeEligibilityExplanationPanel, { normalizeEligibilityCriteria } from './SchemeEligibilityExplanationPanel';

describe('SchemeEligibilityExplanationPanel', () => {
  it('renders recorded criteria as informational unless metadata classifies them', () => {
    const html = renderToStaticMarkup(
      <SchemeEligibilityExplanationPanel service={{ eligibility: ['Resident of the state'] }} />
    );
    expect(html).toContain('Resident of the state');
    expect(html).toContain('Information');
    expect(html).toContain('does not decide whether you qualify');
  });

  it('separates mandatory and conditional metadata', () => {
    const service = {
      eligibility: ['Age 18 or above', 'Resident in the district'],
      eligibilityRequirements: {
        'Age 18 or above': { type: 'mandatory' },
        'Resident in the district': { type: 'conditional', condition: 'Only for district-specific applications.' },
      },
    };
    const html = renderToStaticMarkup(<SchemeEligibilityExplanationPanel service={service} />);
    expect(html).toContain('Recorded condition');
    expect(html).toContain('Conditional');
    expect(html).toContain('Only for district-specific applications.');
  });

  it('does not invent criteria when eligibility is missing', () => {
    const html = renderToStaticMarkup(<SchemeEligibilityExplanationPanel service={{ id: 'empty' }} />);
    expect(html).toContain('Eligibility details are not recorded');
  });

  it('sanitizes source links and keeps a source label if the URL is unsafe', () => {
    const html = renderToStaticMarkup(
      <SchemeEligibilityExplanationPanel service={{
        eligibility: ['Applicants must submit a form'],
        eligibilityRequirements: {
          'Applicants must submit a form': {
            type: 'mandatory',
            source: { name: 'Department circular', url: 'javascript:alert(1)' },
          },
        },
      }} />
    );
    expect(html).toContain('Department circular');
    expect(html).not.toContain('href="javascript:');
  });

  it('normalizes only non-empty string criteria', () => {
    expect(normalizeEligibilityCriteria({ eligibility: ['A', '', null, 'B'] }).map((x) => x.label)).toEqual(['A', 'B']);
    expect(normalizeEligibilityCriteria({ eligibility: 'not-an-array' })).toEqual([]);
  });
});
