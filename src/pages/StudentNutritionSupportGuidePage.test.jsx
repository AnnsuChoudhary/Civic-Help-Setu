import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentNutritionSupportGuidePage from './StudentNutritionSupportGuidePage';

describe('StudentNutritionSupportGuidePage', () => {
  it('renders the issue-specific guide with accessible sections and official starting points', () => {
    const html = renderToStaticMarkup(<StudentNutritionSupportGuidePage />);
    expect(html).toContain("Student Nutrition and Public Meal-Support Programme Access Guide");
    expect(html).toContain('Your preparation checklist');
    expect(html).toContain('Official starting points');
    expect(html).toContain('role="note"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('does not present an unverified listing as currently available', () => {
    const html = renderToStaticMarkup(<StudentNutritionSupportGuidePage />);
    expect(html).toContain('general guidance only');
    expect(html).toContain('not yet recorded');
    expect(html).toContain('does not infer local availability');
  });
});
