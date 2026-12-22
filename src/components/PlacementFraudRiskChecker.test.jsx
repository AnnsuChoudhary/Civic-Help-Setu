import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PlacementFraudRiskChecker from './PlacementFraudRiskChecker.jsx';

describe('PlacementFraudRiskChecker', () => {
  it('raises the precaution level for credential theft indicators', () => {
    render(<PlacementFraudRiskChecker />);
    fireEvent.click(screen.getByLabelText(/OTPs, passwords, UPI PINs/));
    expect(screen.getByText(/Precaution level: High/)).toBeTruthy();
    expect(screen.getByText(/Do not share credentials/)).toBeTruthy();
  });

  it('shows incident response steps when money or data has been shared', () => {
    render(<PlacementFraudRiskChecker />);
    fireEvent.change(screen.getByLabelText('What has happened?'), { target: { value: 'Money or data already shared' } });
    expect(screen.getByText(/Contact your bank or payment provider immediately/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'cybercrime.gov.in' })).toBeTruthy();
  });

  it('tracks evidence items separately from risk indicators', () => {
    render(<PlacementFraudRiskChecker />);
    const evidence = screen.getByLabelText(/Original recruitment message/);
    fireEvent.click(evidence);
    expect(evidence.checked).toBe(true);
    expect(screen.getByText(/Evidence preservation checklist/)).toBeTruthy();
  });
});
