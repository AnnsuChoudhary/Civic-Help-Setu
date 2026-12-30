import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import routeEntries from '../../learn/routes/unauthorized-construction-complaint-evidence-follow-up.js';
import UnauthorizedConstructionComplaintEvidence from './UnauthorizedConstructionComplaintEvidence.jsx';

describe('UnauthorizedConstructionComplaintEvidence SSR & route entry', () => {
  it('renders safely on the server with one h1 and non-affiliation notice', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <UnauthorizedConstructionComplaintEvidence />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Unauthorized Construction Complaint Evidence and Follow-Up System');
    expect(html).toContain('independent informational platform');
    expect(html).not.toContain('dangerouslySetInnerHTML');
  });

  it('registers a valid auto-discovered Learn route entry', () => {
    expect(routeEntries).toHaveLength(1);
    expect(routeEntries[0].path).toBe(
      'unauthorized-construction-complaint-evidence-follow-up',
    );
    expect(typeof routeEntries[0].load).toBe('function');
  });
});
