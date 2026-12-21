import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StateServiceLandingPanel, { getStateLandingSummary } from './StateServiceLandingPanel';

describe('getStateLandingSummary', () => {
  it('returns only services whose jurisdiction names the selected state', () => {
    const services = [
      { id: 'tn-a', name: 'A', jurisdiction: { states: ['Tamil Nadu'] }, department: 'Revenue', category: 'Certificates' },
      { id: 'ka-b', name: 'B', jurisdiction: { states: ['Karnataka'] } },
      { id: 'unknown', name: 'Unknown' },
    ];
    const result = getStateLandingSummary(services, 'Tamil Nadu');
    expect(result.count).toBe(1);
    expect(result.services[0].id).toBe('tn-a');
    expect(result.departments).toEqual(['Revenue']);
  });

  it('handles a legacy string jurisdiction value', () => {
    expect(getStateLandingSummary([{ id: 'a', jurisdiction: 'Delhi' }], 'Delhi').count).toBe(1);
  });

  it('does not infer state coverage when jurisdiction is missing', () => {
    expect(getStateLandingSummary([{ id: 'a', name: 'A' }], 'Delhi').count).toBe(0);
  });
});

describe('StateServiceLandingPanel', () => {
  it('renders a state-specific heading and listed services', () => {
    const html = renderToStaticMarkup(<StateServiceLandingPanel stateName="Tamil Nadu" services={[{
      id: 'birth', name: 'Birth Certificate', jurisdiction: { states: ['Tamil Nadu'] },
    }]} />);
    expect(html).toContain('Government services in Tamil Nadu');
    expect(html).toContain('Birth Certificate');
    expect(html).toContain('View guide');
  });

  it('explains that an empty list is a catalogue gap, not proof of no service', () => {
    const html = renderToStaticMarkup(<StateServiceLandingPanel stateName="Ladakh" services={[]} />);
    expect(html).toContain('not confirmation that the state has no such services');
  });
});
