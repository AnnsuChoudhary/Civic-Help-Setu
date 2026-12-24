// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import LegalAidCaseGuide from './LegalAidCaseGuide';

afterEach(cleanup);

describe('legal aid finder', () => {
  it('shows a sourced district route and falls back for missing offices', () => {
    render(<LegalAidCaseGuide />);
    fireEvent.change(screen.getByLabelText('State or Union Territory'), { target: { value: 'Delhi' } });
    fireEvent.change(screen.getByLabelText('District directory entry'), { target: { value: 'East' } });
    expect(screen.getByText(/This district is listed/)).toBeTruthy();
    expect(screen.getByText(/22101336/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Delhi legal services directory/ }).getAttribute('href'))
      .toBe('https://delhi.nalsa.gov.in/directory/');
    fireEvent.change(screen.getByLabelText('State or Union Territory'), { target: { value: 'Assam' } });
    expect(screen.getByText(/Confirm the appropriate office/)).toBeTruthy();
  });

  it('records only structured private updates and can clear them', () => {
    render(<LegalAidCaseGuide />);
    fireEvent.change(screen.getByLabelText('Update type'), { target: { value: 'counsel' } });
    fireEvent.change(screen.getByLabelText('Update date'), { target: { value: '2026-07-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add private update' }));
    expect(screen.getByText('2026-07-30 · Counsel assigned')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear timeline' }));
    expect(screen.getByText('No updates recorded.')).toBeTruthy();
  });

  it('renders translated guidance with original source links', () => {
    render(<LegalAidCaseGuide language="hi" />);
    expect(screen.getByText('धारा 12 की श्रेणियाँ')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Legal Services Authorities Act/ })).toBeTruthy();
  });
});
