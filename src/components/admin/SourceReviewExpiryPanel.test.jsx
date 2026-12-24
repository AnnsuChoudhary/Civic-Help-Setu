// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SourceReviewExpiryPanel from './SourceReviewExpiryPanel';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

describe('SourceReviewExpiryPanel', () => {
  it('starts with a clear empty state', () => {
    render(<SourceReviewExpiryPanel />);
    expect(screen.getByText(/no source review reminders have been added/i)).toBeTruthy();
  });

  it('requires a valid source URL and review date', () => {
    render(<SourceReviewExpiryPanel />);
    fireEvent.change(screen.getByLabelText(/guide or source title/i), { target: { value: 'Water guide' } });
    fireEvent.change(screen.getByLabelText(/source url/i), { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: /add review reminder/i }));
    expect(screen.getByRole('status').textContent).toMatch(/complete source url/i);
  });

  it('saves a reminder locally and exposes its review details', () => {
    render(<SourceReviewExpiryPanel />);
    fireEvent.change(screen.getByLabelText(/guide or source title/i), { target: { value: 'Water guide' } });
    fireEvent.change(screen.getByLabelText(/source url/i), { target: { value: 'https://example.gov.in/water' } });
    fireEvent.change(screen.getByLabelText(/reviewer name or team/i), { target: { value: 'Content team' } });
    fireEvent.click(screen.getByRole('button', { name: /add review reminder/i }));
    expect(screen.getByText('Water guide')).toBeTruthy();
    expect(localStorage.getItem('civic-guide-source-review-reminders-v1')).toContain('https://example.gov.in/water');
  });

  it('does not describe the reminder as automated source verification', () => {
    render(<SourceReviewExpiryPanel />);
    expect(screen.getByText(/does not test links or establish that a source is authoritative/i)).toBeTruthy();
  });
});
