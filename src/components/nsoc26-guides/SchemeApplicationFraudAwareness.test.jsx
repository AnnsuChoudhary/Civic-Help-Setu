// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SchemeApplicationFraudAwareness from './SchemeApplicationFraudAwareness.jsx';
import guide from '../../data/nsoc26-guides/scheme-application-fraud-awareness.js';

describe('SchemeApplicationFraudAwareness', () => {
  it('renders the formal feature workspace and jurisdiction disclaimer', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    expect(screen.getByRole('heading', { name: guide.title })).toBeTruthy();
    expect(screen.getByText(/Processes, competent authorities|Processes, competent authorities/)).toBeTruthy();
  });
  it('switches between workspace, checklist and guidance sections', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preparation checklist' }));
    expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Guidance and sources' }));
    expect(screen.getByText(guide.steps[0].title)).toBeTruthy();
  });
  it('validates and creates a local preparation record', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create a preparation record' }));
    fireEvent.change(screen.getByLabelText('Record title'), { target: { value: 'Follow-up record' } });
    fireEvent.change(screen.getByLabelText('Issue category'), { target: { value: guide.workspaceConfig.topics[0] } });
    fireEvent.change(screen.getByLabelText('State / district / locality'), { target: { value: 'Sample district' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save local record' }));
    expect(screen.getByText('Follow-up record')).toBeTruthy();
    expect(screen.getByText(/has not been submitted/)).toBeTruthy();
  });
  it('tracks checklist completion', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preparation checklist' }));
    fireEvent.click(screen.getByLabelText(guide.checklist[0].label));
    expect(screen.getByText('13%')).toBeTruthy();
  });

  it('searches and opens a structured fraud warning pattern', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fraud pattern library' }));
    expect(screen.getByText(/Showing 96 of 96 patterns/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search warning patterns'), { target: { value: 'OTP' } });
    expect(screen.getByText(/Showing 8 of 96 patterns/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /OTP or PIN request/ })[0]);
    expect(screen.getByText(/Verification steps/)).toBeTruthy();
  });
  it('classifies a suspicious claim and provides exposure guidance', () => {
    render(<SchemeApplicationFraudAwareness guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fraud pattern library' }));
    fireEvent.change(screen.getByLabelText('Describe only what happened'), { target: { value: 'A caller asks for an OTP and urgent fee' } });
    expect(screen.getByText('OTP or PIN request')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('An OTP was shared'));
    expect(screen.getByText(/Contact the relevant account provider/)).toBeTruthy();
  });
});
