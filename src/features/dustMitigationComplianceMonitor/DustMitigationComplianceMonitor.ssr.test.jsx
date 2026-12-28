import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import routes from '../../learn/routes/urban-construction-dust-compliance-monitor.js';
import DustMitigationComplianceMonitor from './DustMitigationComplianceMonitor.jsx';

describe('DustMitigationComplianceMonitor SSR & route registry', () => {
  it('registers a valid lazy route at urban-construction-dust-compliance-monitor', async () => {
    expect(Array.isArray(routes)).toBe(true);
    expect(routes[0].path).toBe('urban-construction-dust-compliance-monitor');
    expect(typeof routes[0].load).toBe('function');
    const mod = await routes[0].load();
    expect(typeof mod.default).toBe('function');
  });

  it('renders cleanly during SSR with single h1 and key disclaimers', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DustMitigationComplianceMonitor />
      </MemoryRouter>,
    );
    expect((html.match(/<h1/g) || []).length).toBe(1);
    expect(html).toContain('Urban Construction Dust Mitigation Inspection');
    expect(html).toContain('Unverified Citizen Report Stream');
    expect(html).toContain('does not submit complaints');
  });
});
