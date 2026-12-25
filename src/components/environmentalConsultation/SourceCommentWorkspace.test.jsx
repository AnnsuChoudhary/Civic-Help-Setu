// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SourceCommentWorkspace from './SourceCommentWorkspace';

afterEach(cleanup);

describe('source comment workspace', () => {
  it('creates and edits a private source-linked comment without a hearing notice', () => {
    render(<SourceCommentWorkspace />);
    expect(screen.getByText(/No hearing or submission channel has been confirmed/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Document title'), { target: { value: 'EIA report' } });
    fireEvent.change(screen.getByLabelText('Document type'), { target: { value: 'eia' } });
    fireEvent.change(screen.getByLabelText('Official document HTTPS link'), { target: { value: 'https://parivesh.nic.in/report.pdf' } });
    fireEvent.change(screen.getByLabelText(/Source page number/), { target: { value: '2450' } });
    fireEvent.change(screen.getByLabelText(/PDF viewer page/), { target: { value: '2450' } });
    fireEvent.change(screen.getByLabelText('Exact source passage'), { target: { value: 'The route is described here.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add passage' }));
    expect(screen.getByRole('link', { name: 'EIA report' }).href).toContain('#page=2450');
    fireEvent.change(screen.getByLabelText('Impact topic'), { target: { value: 'health' } });
    fireEvent.change(screen.getByLabelText('Your concern'), { target: { value: 'Exposure near homes' } });
    fireEvent.change(screen.getByLabelText('Your question for the authority'), { target: { value: 'What monitoring is planned?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare editable draft' }));
    expect(screen.getByLabelText('Your editable draft').value).toContain('p. 2450');
    fireEvent.change(screen.getByLabelText('Your editable draft'), { target: { value: 'My edited comment' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft in session' }));
    expect(screen.getByRole('button', { name: 'Edit draft 1' })).toBeTruthy();
  });
});
