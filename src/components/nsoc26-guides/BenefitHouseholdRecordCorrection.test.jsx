// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import BenefitHouseholdRecordCorrection from './BenefitHouseholdRecordCorrection.jsx';
import guide from '../../data/nsoc26-guides/benefit-household-record-correction.js';

describe('BenefitHouseholdRecordCorrection', () => {
  it('renders the formal feature workspace and jurisdiction disclaimer', () => {
    render(<BenefitHouseholdRecordCorrection guide={guide} />);
    expect(screen.getByRole('heading', { name: guide.title })).toBeTruthy();
    expect(screen.getByText(/Processes, competent authorities|Processes, competent authorities/)).toBeTruthy();
  });
  it('switches between workspace, checklist and guidance sections', () => {
    render(<BenefitHouseholdRecordCorrection guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preparation checklist' }));
    expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Guidance and sources' }));
    expect(screen.getByText(guide.steps[0].title)).toBeTruthy();
  });
  it('validates and creates a local preparation record', () => {
    render(<BenefitHouseholdRecordCorrection guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create a preparation record' }));
    fireEvent.change(screen.getByLabelText('Record title'), { target: { value: 'Follow-up record' } });
    fireEvent.change(screen.getByLabelText('Issue category'), { target: { value: guide.workspaceConfig.topics[0] } });
    fireEvent.change(screen.getByLabelText('State / district / locality'), { target: { value: 'Sample district' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save local record' }));
    expect(screen.getByText('Follow-up record')).toBeTruthy();
    expect(screen.getByText(/has not been submitted/)).toBeTruthy();
  });
  it('tracks checklist completion', () => {
    render(<BenefitHouseholdRecordCorrection guide={guide} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preparation checklist' }));
    fireEvent.click(screen.getByLabelText(guide.checklist[0].label));
    expect(screen.getByText('13%')).toBeTruthy();
  });
});
