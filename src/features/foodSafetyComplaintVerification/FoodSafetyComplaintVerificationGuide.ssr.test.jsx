import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import FoodSafetyComplaintVerificationGuide from './FoodSafetyComplaintVerificationGuide.jsx';

describe('FoodSafetyComplaintVerificationGuide SSR', () => {
  it('renders cleanly without browser globals with exactly one h1 and safeguard notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <FoodSafetyComplaintVerificationGuide />
      </MemoryRouter>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Food Safety Complaint Investigation');
    expect(html).toContain('NOT a government portal');
    expect(html).toContain('https://foscos.fssai.gov.in/');
  });
});
