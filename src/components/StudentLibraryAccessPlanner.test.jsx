import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StudentLibraryAccessPlanner from './StudentLibraryAccessPlanner.jsx';

describe('StudentLibraryAccessPlanner', () => {
  it('filters the checklist for a digital access problem', () => {
    render(<StudentLibraryAccessPlanner />);
    fireEvent.change(screen.getByLabelText('What do you need?'), { target: { value: 'Digital access problem' } });
    expect(screen.getByText('Locate digital resources')).toBeTruthy();
    expect(screen.getByText('Request accessible formats')).toBeTruthy();
    expect(screen.queryByText('Confirm membership route')).toBeNull();
  });

  it('tracks completed steps and exposes official resource links', () => {
    render(<StudentLibraryAccessPlanner />);
    fireEvent.click(screen.getByLabelText(/Confirm membership route/));
    expect(screen.getByText(/17% prepared/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /National Digital Library of India/ }).getAttribute('href')).toBe('https://ndl.iitkgp.ac.in/');
  });
});
