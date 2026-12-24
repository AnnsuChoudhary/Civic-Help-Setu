// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CentreCorrectionWorkflow from './CentreCorrectionWorkflow';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

describe('CentreCorrectionWorkflow', () => {
  it('labels proposals as unverified and requires a supporting source', () => {
    render(<CentreCorrectionWorkflow officeName="Ward office" />);
    expect(screen.getByText(/proposals are unverified reports/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/proposed public information/i), { target: { value: 'New office address, Main Road' } });
    fireEvent.change(screen.getByLabelText(/why should this be reviewed/i), { target: { value: 'The published location appears to have changed.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction proposal/i }));
    expect(screen.getByRole('status').textContent).toMatch(/valid public source url/i);
  });

  it('rejects sensitive contact details in free text', () => {
    render(<CentreCorrectionWorkflow />);
    fireEvent.change(screen.getByLabelText(/centre name/i), { target: { value: 'Ward office' } });
    fireEvent.change(screen.getByLabelText(/proposed public information/i), { target: { value: 'Call 9876543210' } });
    fireEvent.change(screen.getByLabelText(/public source url/i), { target: { value: 'https://example.gov.in/office' } });
    fireEvent.change(screen.getByLabelText(/why should this be reviewed/i), { target: { value: 'Please call 9876543210 to verify this information.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction proposal/i }));
    expect(screen.getByRole('status').textContent).toMatch(/remove personal phone numbers/i);
  });

  it('stores a correction as unverified local proposal', () => {
    render(<CentreCorrectionWorkflow />);
    fireEvent.change(screen.getByLabelText(/centre name/i), { target: { value: 'Ward office' } });
    fireEvent.change(screen.getByLabelText(/proposed public information/i), { target: { value: 'New public opening time: 10 AM' } });
    fireEvent.change(screen.getByLabelText(/public source url/i), { target: { value: 'https://example.gov.in/office' } });
    fireEvent.change(screen.getByLabelText(/why should this be reviewed/i), { target: { value: 'The department notice lists revised public hours.' } });
    fireEvent.click(screen.getByRole('button', { name: /save correction proposal/i }));
    expect(screen.getByText(/unverified-user-report/i)).toBeTruthy();
  });
});
