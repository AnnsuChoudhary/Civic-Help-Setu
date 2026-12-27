import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import StateExamSupportGuide from './StateExamSupportGuide.jsx';

describe('StateExamSupportGuide SSR', () => {
  it('renders cleanly to static markup without window/localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <StateExamSupportGuide referenceDate="2026-12-27" />
      </MemoryRouter>,
    );
    expect(html).toContain('State Competitive Examination Centre Change, Accessibility &amp; Travel Reimbursement Guide');
    expect(html).toContain('not an official application portal');
    expect(html).toContain('role="tablist"');
  });
});
