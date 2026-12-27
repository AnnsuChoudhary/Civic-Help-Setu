import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SchoolMiddayMealTracker from './SchoolMiddayMealTracker.jsx';

describe('SchoolMiddayMealTracker SSR (#6490)', () => {
  it('renders static markup cleanly without browser globals', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <SchoolMiddayMealTracker />
      </MemoryRouter>,
    );
    expect(html).toContain('Government School Midday Meal Menu');
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('no government submission integration');
    expect(html).toContain('Sample Demo Data');
  });
});
