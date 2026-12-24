import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OneNationOneRationCardPortabilityWorkspace from './RationPortabilityTroubleshooter';

function renderWorkspace() {
  return render(<MemoryRouter><RationPortabilityTroubleshooter /></MemoryRouter>);
}

describe('One Nation One Ration Card Portability Troubleshooter', () => {
  it('renders the feature heading and privacy guidance', () => {
    renderWorkspace();
    expect(screen.getByRole('heading', { name: 'One Nation One Ration Card Portability Troubleshooter' })).toBeTruthy();
    expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();
  });

  it('accepts a non-sensitive service detail', () => {
    renderWorkspace();
    const field = screen.getByLabelText('Issue category');
    fireEvent.change(field, { target: { value: 'Authentication failure' } });
    expect(field.value).toBe('Authentication failure');
  });

  it('updates checklist completion progress', () => {
    renderWorkspace();
    const checkbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(screen.getByRole('progressbar', { name: 'Checklist completion' }).getAttribute('aria-valuenow')).toBe('13');
  });
});
