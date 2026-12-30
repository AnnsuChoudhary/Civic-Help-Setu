import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import PublicHealthSchemeClaimDispute from './PublicHealthSchemeClaimDispute.jsx';

describe('PublicHealthSchemeClaimDispute SSR', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicHealthSchemeClaimDispute />
      </MemoryRouter>
    );
    expect(html).toContain('Public Health Scheme Claim Rejection');
    expect(html).toContain('Independent Informational Guide');
    expect(html).toContain('Central, State, District');
    expect(html).toContain('https://cgrms.nha.gov.in/');
  });
});
