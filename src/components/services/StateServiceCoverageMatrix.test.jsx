import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StateServiceCoverageMatrix, { buildStateServiceCoverage } from './StateServiceCoverageMatrix';

describe('buildStateServiceCoverage', () => {
  it('maps only explicit state applicability and leaves unknown states unrecorded', () => {
    const rows = buildStateServiceCoverage([
      { id: 'tn-one', name: 'One', jurisdiction: { level: 'state', states: ['Tamil Nadu'] }, category: 'Certificates' },
      { id: 'tn-two', name: 'Two', jurisdiction: { level: 'state', states: ['Tamil Nadu'] }, category: 'Welfare' },
    ]);
    const tamilNadu = rows.find((row) => row.code === 'TN');
    const delhi = rows.find((row) => row.code === 'DL');
    expect(tamilNadu.count).toBe(2);
    expect(tamilNadu.status).toBe('recorded');
    expect(delhi.count).toBe(0);
    expect(delhi.status).toBe('not-recorded');
  });

  it('includes Union Territories in the same coverage model', () => {
    const rows = buildStateServiceCoverage([
      { id: 'delhi', name: 'Delhi service', jurisdiction: { level: 'ut', states: ['Delhi'] } },
    ]);
    expect(rows.find((row) => row.code === 'DL').count).toBe(1);
    expect(rows.find((row) => row.code === 'DL').type).toBe('ut');
  });

  it('does not count services with no jurisdiction field', () => {
    const rows = buildStateServiceCoverage([{ id: 'unknown', name: 'Unknown' }]);
    expect(rows.every((row) => row.count === 0)).toBe(true);
  });
});

describe('StateServiceCoverageMatrix', () => {
  it('renders the state and UT coverage title and explanatory limitation', () => {
    const html = renderToStaticMarkup(<StateServiceCoverageMatrix services={[]} />);
    expect(html).toContain('State and Union Territory service coverage');
    expect(html).toContain('does not certify local availability');
    expect(html).toContain('No state mapping recorded');
  });

  it('renders state and Union Territory filter controls', () => {
    const html = renderToStaticMarkup(<StateServiceCoverageMatrix services={[]} />);
    expect(html).toContain('Union Territories');
    expect(html).toContain('Find a state or UT');
  });
});
