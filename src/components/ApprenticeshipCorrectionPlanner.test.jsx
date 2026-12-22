import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ApprenticeshipCorrectionPlanner from './ApprenticeshipCorrectionPlanner.jsx';

describe('ApprenticeshipCorrectionPlanner', () => {
  it('updates evidence guidance when a record field changes', () => {
    render(<ApprenticeshipCorrectionPlanner />);
    fireEvent.change(screen.getByLabelText('Field to correct'), { target: { value: 'bank' } });
    expect(screen.getByText(/A bank-issued proof/)).toBeTruthy();
    expect(screen.getByText(/Never share PIN, CVV or OTP/)).toBeTruthy();
  });

  it('lets a candidate identify the responsible record owner', () => {
    render(<ApprenticeshipCorrectionPlanner />);
    fireEvent.change(screen.getByLabelText('Who controls the record?'), { target: { value: 'Employer / establishment' } });
    expect(screen.getByLabelText('Who controls the record?').value).toBe('Employer / establishment');
  });

  it('provides a field-specific route for contract corrections', () => {
    render(<ApprenticeshipCorrectionPlanner />);
    fireEvent.change(screen.getByLabelText('Field to correct'), { target: { value: 'contract' } });
    expect(screen.getByText(/Contact the employer or establishment authorised signatory first/)).toBeTruthy();
    expect(screen.getByText(/Recommended correction route for this field/)).toBeTruthy();
  });
});
