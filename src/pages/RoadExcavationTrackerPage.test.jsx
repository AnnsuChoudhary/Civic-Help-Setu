// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import RoadExcavationTrackerPage from './RoadExcavationTrackerPage.jsx';

describe('RoadExcavationTrackerPage (#4295)', () => {
  it('renders cleanly during SSR with a single <h1> and non-submission notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RoadExcavationTrackerPage />
      </MemoryRouter>
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Road Excavation Permit and Post-Work Restoration Compliance Tracker');
    expect(html).toContain('never submits government applications');
  });
});
