// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import EligibilitySourceTrailSummary from './EligibilitySourceTrailSummary';

afterEach(cleanup);

describe('EligibilitySourceTrailSummary', () => {
  it('explains missing source metadata without inventing a source', () => {
    render(<EligibilitySourceTrailSummary results={[{ schemeName: 'Sample scheme', criteria: [] }]} />);
    expect(screen.getByText(/no criterion-level source metadata is available/i)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows recorded criterion labels and source links', () => {
    render(<EligibilitySourceTrailSummary results={[{
      schemeName: 'Education support',
      criteria: [{ label: 'Age requirement', state: 'matched', sourceUrl: 'https://example.gov.in/rules', lastVerifiedOn: '2026-10-01' }]
    }]} />);
    expect(screen.getByText(/Age requirement/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /open supporting source/i }).getAttribute('href')).toBe('https://example.gov.in/rules');
    expect(screen.getByText(/2026-10-01/)).toBeTruthy();
  });

  it('keeps the final decision with the administering authority', () => {
    render(<EligibilitySourceTrailSummary results={[]} />);
    expect(screen.getByText(/does not establish that an authority has accepted/i)).toBeTruthy();
  });
});
