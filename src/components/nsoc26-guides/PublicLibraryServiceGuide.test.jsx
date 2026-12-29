// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PublicLibraryServiceGuide from './PublicLibraryServiceGuide.jsx';

const guide = {
  title: 'Public Library Service Guide',
  summary: 'Prepare a library enquiry.',
  focus: 'Availability must be confirmed.',
  jurisdictionNote: 'Confirm the library authority.',
  catalogueEntries: [],
  sourceHints: ['Official library catalogue']
};

describe('PublicLibraryServiceGuide', () => {
  it('renders membership, accessible catalogue, title request and correction paths', () => {
    const html = renderToStaticMarkup(<PublicLibraryServiceGuide guide={guide} />);
    expect(html).toContain('Membership: what to confirm');
    expect(html).toContain('Accessible collection discovery');
    expect(html).toContain('No verified catalogue records are connected yet');
    expect(html).toContain('Prepare a title request');
    expect(html).toContain('Report an inaccurate catalogue record');
    expect(html).toContain('borrowing history');
  });
});
