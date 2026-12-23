import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PlacementCellServiceTracker from './PlacementCellServiceTracker.jsx';

describe('PlacementCellServiceTracker', () => {
  it('tracks review progress across published service standards', () => {
    render(<PlacementCellServiceTracker />);
    fireEvent.click(screen.getByLabelText(/Transparent recruitment notices/));
    expect(screen.getByText(/20% reviewed/)).toBeTruthy();
  });

  it('calculates calendar days without claiming an official deadline', () => {
    render(<PlacementCellServiceTracker />);
    fireEvent.change(screen.getByLabelText('Date first raised'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Response date stated by institution (if any)'), { target: { value: '2026-12-08' } });
    expect(screen.getByText(/7 calendar days/)).toBeTruthy();
    expect(screen.getByText(/not an official service deadline/)).toBeTruthy();
  });

  it('adds and removes a dated contact-log entry', () => {
    render(<PlacementCellServiceTracker />);
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Action / response'), { target: { value: 'Sent a written query' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add log entry' }));
    expect(screen.getByText(/Sent a written query/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove log entry 1' }));
    expect(screen.queryByText(/Sent a written query/)).toBeNull();
  });
});
