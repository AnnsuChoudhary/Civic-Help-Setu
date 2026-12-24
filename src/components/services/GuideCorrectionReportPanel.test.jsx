// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import GuideCorrectionReportPanel from './GuideCorrectionReportPanel';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

describe('GuideCorrectionReportPanel', () => {
  it('starts without claiming any report was submitted', () => {
    render(<GuideCorrectionReportPanel serviceName="Water service" />);
    expect(screen.getByText(/reports remain local drafts/i)).toBeTruthy();
  });

  it('blocks personal contact details in the report summary', () => {
    render(<GuideCorrectionReportPanel />);
    fireEvent.change(screen.getByLabelText(/what should be reviewed/i), { target: { value: 'Please call me at 9876543210 about this link.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction draft/i }));
    expect(screen.getByRole('status').textContent).toMatch(/remove phone numbers/i);
  });

  it('saves a broken-link report as a local draft', () => {
    render(<GuideCorrectionReportPanel serviceName="Water connection" />);
    fireEvent.change(screen.getByLabelText(/problem url/i), { target: { value: 'https://example.gov.in/old-page' } });
    fireEvent.change(screen.getByLabelText(/what should be reviewed/i), { target: { value: 'The listed application link returns a not found page.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction draft/i }));
    expect(screen.getByText(/broken official link/i)).toBeTruthy();
    expect(screen.getByText(/local-draft/i)).toBeTruthy();
  });

  it('supports deleting a local report draft', () => {
    render(<GuideCorrectionReportPanel />);
    fireEvent.change(screen.getByLabelText(/what should be reviewed/i), { target: { value: 'The instructions are no longer clear.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction draft/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete draft/i }));
    expect(screen.getByText(/local drafts (0)/i)).toBeTruthy();
  });
});
