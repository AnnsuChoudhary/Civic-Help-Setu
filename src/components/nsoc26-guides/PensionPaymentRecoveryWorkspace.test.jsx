// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import PensionPaymentRecoveryWorkspace from './PensionPaymentRecoveryWorkspace.jsx';
import guide from '../../data/nsoc26-guides/public-pension-payment-channel-recovery.js';

describe('PensionPaymentRecoveryWorkspace', () => {
  it('renders the payment recovery planner and privacy warning', () => {
    render(<PensionPaymentRecoveryWorkspace guide={guide} />);
    expect(screen.getByRole('heading', { name: guide.title })).toBeTruthy();
    expect(screen.getByText(/Never enter an OTP, PIN, password/)).toBeTruthy();
    expect(screen.getByLabelText('What happened?')).toBeTruthy();
  });

  it('provides different first steps for closed accounts and returned transactions', () => {
    render(<PensionPaymentRecoveryWorkspace guide={guide} />);
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'Account closed' } });
    expect(screen.getByText(/Bank-side account status first/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'Transaction returned' } });
    expect(screen.getByText(/return code or trace result/)).toBeTruthy();
  });

  it('tracks completion and updates progress accessibly', () => {
    render(<PensionPaymentRecoveryWorkspace guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: /Bank or channel trace/ }));
    fireEvent.click(screen.getByLabelText(/I have prepared or verified this step/));
    expect(screen.getByLabelText('25% complete')).toBeTruthy();
  });

  it('exports a preview without submitting information', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    render(<PensionPaymentRecoveryWorkspace guide={guide} />);
    fireEvent.change(screen.getByLabelText('Scheme or department'), { target: { value: 'Sample pension' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview preparation note' }));
    expect(screen.getByText(/Sample pension/)).toBeTruthy();
    expect(screen.getByText(/does not confirm pension eligibility or payment status/)).toBeTruthy();
    create.mockRestore();
  });
});
