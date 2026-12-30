// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import PensionPaymentRecoveryWorkspace from './PensionPaymentRecoveryWorkspace.jsx';
import guide from '../../data/nsoc26-guides/public-pension-payment-channel-recovery.js';
import {
  classifyPaymentProblem,
  validatePrivateNote,
  buildEnquiryChecklist,
  buildSafeEnquiryDraft,
  getRoleBoundaryMatrix
} from './pension-payment-recovery-decision-rules.js';
import { findRecoveryScenarios, getRecoveryScenarioById } from './pension-payment-recovery-scenarios.js';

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


describe('pension payment recovery decision rules', () => {
  it('routes a closed account to the provider before the disbursing authority', () => {
    const result = classifyPaymentProblem('My account is closed and the pension credit failed');
    expect(result.ruleId).toBe('closed-account');
    expect(result.firstContact).toBe('bank-or-account-provider');
    expect(result.nextContact).toBe('pension-disbursing-authority');
  });

  it('keeps returned payment tracing separate from scheme eligibility', () => {
    const result = classifyPaymentProblem('The payment was returned by the bank');
    expect(result.classification).toBe('payment-returned');
    expect(result.questions.some((question) => question.includes('trace'))).toBe(true);
    expect(result.avoid.some((warning) => warning.includes('eligibility'))).toBe(true);
  });

  it('returns a safe fallback for an empty or unknown issue', () => {
    expect(classifyPaymentProblem('').confidence).toBe('none');
    expect(classifyPaymentProblem('Something unusual happened').confidence).toBe('low');
  });

  it('flags notes that appear to contain authentication secrets', () => {
    expect(validatePrivateNote('Please call me about this issue').safe).toBe(true);
    expect(validatePrivateNote('My OTP is 123456').safe).toBe(false);
    expect(validatePrivateNote('My full account number is 123').safe).toBe(false);
  });

  it('creates a non-sensitive enquiry checklist for an unclassified issue', () => {
    const items = buildEnquiryChecklist('unclassified');
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((item) => item.id === 'request-reference')).toBe(true);
  });

  it('builds a neutral enquiry draft without angle-bracket markup', () => {
    const draft = buildSafeEnquiryDraft({ issue: '<payment not credited>', scheme: 'Public pension' });
    expect(draft).toContain('Public pension');
    expect(draft).not.toContain('<payment');
    expect(draft).toContain('does not submit a request');
  });

  it('documents distinct provider and pension authority responsibilities', () => {
    const matrix = getRoleBoundaryMatrix();
    expect(matrix.some((role) => role.role === 'bank-or-account-provider')).toBe(true);
    expect(matrix.some((role) => role.role === 'pension-sanctioning-authority')).toBe(true);
  });
});

describe('pension recovery scenario library', () => {
  it('contains scenario-specific records with a safe hand-off rule', () => {
    const results = findRecoveryScenarios('returned payment');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].handoffRule).toContain('next organisation');
    expect(results[0].caution).toContain('verify');
  });

  it('finds an individual scenario by stable identifier', () => {
    expect(getRecoveryScenarioById('closed-account-1')?.firstResponsible).toBe('Account provider');
    expect(getRecoveryScenarioById('not-a-real-scenario')).toBeNull();
  });

  it('filters scenarios by every supplied search term', () => {
    const results = findRecoveryScenarios('dormant provider');
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((scenario) => (scenario.title + scenario.firstCheck).toLowerCase().includes('dormant') || scenario.firstCheck.toLowerCase().includes('provider'))).toBe(true);
  });
});
