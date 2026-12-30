import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import MiddayMealContinuityMonitor from './MiddayMealContinuityMonitor.jsx';

describe('MiddayMealContinuityMonitor SSR safety', () => {
  it('renders cleanly on the server without window or localStorage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <MiddayMealContinuityMonitor />
      </MemoryRouter>,
    );
    expect(html).toContain('Public School Mid-Day Meal Quality');
    expect(html).toContain('independent information and navigation aid only');
    expect(html).toContain('Tier 1 — School &amp; Local Body');
    expect(html).toContain('https://pmposhan.education.gov.in/');
  });
});
