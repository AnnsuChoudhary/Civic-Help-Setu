// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import HearingNoticeMonitor from './HearingNoticeMonitor';
import { NOTICE_MONITOR_SOURCES } from '../../services/hearingNoticeMonitor';

afterEach(cleanup);

describe('hearing notice monitor', () => {
  it('shows sourced details, missing deadlines and non-official language summaries', () => {
    const { container } = render(<HearingNoticeMonitor language="hi" />);
    const select = screen.getByLabelText('Choose a notice');
    fireEvent.change(select, { target: { value: NOTICE_MONITOR_SOURCES[2].id } });
    const detail = within(container.querySelector('.hn-detail:not([hidden] .hn-detail)'));
    expect(detail.getByText('Website listing period only')).toBeTruthy();
    expect(detail.getByText('Unknown — confirm with the authority')).toBeTruthy();
    expect(detail.getByText('Non-official summary')).toBeTruthy();
    expect(detail.getByRole('link', { name: 'Official notice listing' }).getAttribute('href')).toBe(NOTICE_MONITOR_SOURCES[2].url);
  });

  it('keeps editable drafts across selections and records only local proof and corrections', () => {
    const { container } = render(<HearingNoticeMonitor />);
    const select = screen.getByLabelText('Choose a notice');
    const detail = () => within(container.querySelector('.hn-detail:not([hidden] .hn-detail)'));
    fireEvent.change(detail().getByLabelText('Source passage or section reference'), { target: { value: 'Paragraph 2' } });
    fireEvent.change(detail().getByLabelText('Grounds and evidence'), { target: { value: 'Please clarify the schedule.' } });
    fireEvent.change(detail().getByLabelText('Requested action'), { target: { value: 'Publish the schedule.' } });
    fireEvent.click(detail().getByRole('button', { name: 'Prepare editable draft' }));
    expect(detail().getByLabelText('Editable comment').value).toContain('Paragraph 2');
    fireEvent.change(select, { target: { value: NOTICE_MONITOR_SOURCES[1].id } });
    fireEvent.change(select, { target: { value: NOTICE_MONITOR_SOURCES[0].id } });
    expect(detail().getByLabelText('Editable comment').value).toContain('Publish the schedule.');
    fireEvent.change(detail().getByLabelText('Submission date'), { target: { value: '2020-01-01' } });
    fireEvent.click(detail().getByRole('button', { name: 'Record local proof' }));
    expect(detail().getByText(/2020-01-01.*user-reported/)).toBeTruthy();
    fireEvent.change(detail().getByLabelText('Official source link'), { target: { value: NOTICE_MONITOR_SOURCES[0].url } });
    fireEvent.change(detail().getByLabelText('Brief correction note'), { target: { value: 'Check the revised notice.' } });
    fireEvent.click(detail().getByRole('button', { name: 'Record correction for review' }));
    expect(detail().getByRole('alert').textContent).toContain('Confirm');
    expect(detail().getByRole('button', { name: 'Download private readiness summary' }).disabled).toBe(true);
  });

  it('shows safe empty, invalid and conflicting source states', () => {
    const { rerender } = render(<HearingNoticeMonitor records={[]} />);
    expect(screen.getByText('No notices are available.')).toBeTruthy();
    rerender(<HearingNoticeMonitor records={[{ ...NOTICE_MONITOR_SOURCES[0], checked: 'invalid' }]} />);
    expect(screen.getByRole('alert').textContent).toContain('could not be validated');
    rerender(<HearingNoticeMonitor records={[NOTICE_MONITOR_SOURCES[0], { ...NOTICE_MONITOR_SOURCES[0], deadline: '2026-12-25' }]} />);
    expect(screen.getByRole('alert').textContent).toContain('Conflicting snapshots');
    expect(screen.queryByRole('button', { name: 'Prepare editable draft' })).toBeNull();
  });
});
