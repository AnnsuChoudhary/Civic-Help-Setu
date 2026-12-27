import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import UniversityDegreeVerificationTracker from './UniversityDegreeVerificationTracker.jsx';

describe('UniversityDegreeVerificationTracker SSR safety (#6493)', () => {
  it('renders static markup without browser globals or storage side effects', () => {
    const html = renderToStaticMarkup(<UniversityDegreeVerificationTracker />);
    expect(html).toContain(
      'Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker'
    );
    expect(html).toContain('Guidance only:');
    expect(html).toContain('Payment safety:');
    expect(html).toContain('Privacy first:');
    expect(html).toContain('Multi-University Guide');
  });
});
