import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import PublicTransportAccessibilityAudit from './PublicTransportAccessibilityAudit.jsx';

describe('PublicTransportAccessibilityAudit SSR', () => {
  it('renders cleanly on the server without window or localStorage errors', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PublicTransportAccessibilityAudit />
      </MemoryRouter>
    );
    expect(html).toContain('Public Transport Accessibility Audit');
    expect(html).toContain('Independent Informational Guide');
    expect(html).toContain('Report an accessibility barrier');
  });
});
