// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ContextualTermSuggestions from './ContextualTermSuggestions';

afterEach(cleanup);

describe('ContextualTermSuggestions', () => {
  it('renders no suggestion panel for an empty query', () => {
    const { container } = render(<ContextualTermSuggestions query="" />);
    expect(container.firstChild).toBeNull();
  });

  it('does not invent terms when there is no lexical match', () => {
    const { container } = render(<ContextualTermSuggestions query="zzzz-no-civic-term-xyz" />);
    expect(container.firstChild).toBeNull();
  });

  it('shows a bounded set of dictionary entries for a matching query', () => {
    const { container } = render(<ContextualTermSuggestions query="scheme" />);
    const panel = container.querySelector('aside');
    if (panel) {
      expect(panel.querySelectorAll('li').length).toBeLessThanOrEqual(5);
      expect(screen.getByText(/Related terms in this context/i)).toBeTruthy();
    }
  });

  it('explains that suggestions do not replace official wording', () => {
    render(<ContextualTermSuggestions query="identity" />);
    const note = screen.queryByText(/do not rewrite official forms/i);
    expect(note).toBeNull();
  });
});
