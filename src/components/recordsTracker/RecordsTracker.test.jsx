// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import RecordsTracker from './RecordsTracker';
afterEach(cleanup);

it('prepares versions, tracks responses and requires export review', () => {
  render(<RecordsTracker />);
  fireEvent.change(screen.getByLabelText(/Original scope/), { target: { value: 'Contract copy' } });
  fireEvent.click(screen.getByText('Add focused items'));
  fireEvent.change(screen.getByLabelText('Likely authority'), { target: { value: 'nhai' } });
  fireEvent.click(screen.getByText('Generate new draft version'));
  expect(screen.getByText(/Version 2/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Response text/), { target: { value: 'Contract copy transferred.' } });
  expect(screen.getByLabelText('Status for item 1').value).toBe('Unanswered');
  fireEvent.change(screen.getByLabelText('Status for item 1'), { target: { value: 'Transferred' } });
  expect(screen.getByText(/User-reviewed status/)).toBeTruthy();
  expect(screen.getByText('Export for review').disabled).toBe(true);
  fireEvent.click(screen.getByText('Clear workspace'));
  expect(screen.queryByLabelText('Status for item 1')).toBeNull();
});
