// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RelatedCategoryRecovery from './RelatedCategoryRecovery';

afterEach(cleanup);

describe('RelatedCategoryRecovery', () => {
  it('does not appear when there are results', () => {
    const { container } = render(<RelatedCategoryRecovery visible={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows related category searches as suggestions, not exact matches', () => {
    render(<MemoryRouter><RelatedCategoryRecovery visible searchQuery="old age card" onClear={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /try a related civic category/i })).toBeTruthy();
    expect(screen.getByText(/broad directory searches/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /identity documents/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /pensions and welfare/i })).toBeTruthy();
  });

  it('offers a clear search and filters action', () => {
    const onClear = vi.fn();
    render(<MemoryRouter><RelatedCategoryRecovery visible searchQuery="nothing" onClear={onClear} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /clear search and filters/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
