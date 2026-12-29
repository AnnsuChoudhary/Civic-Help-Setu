// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Dashboard from './Dashboard.jsx';
import { RECORDS, SOURCES } from './catalog.js';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
vi.mock('../../context/LanguageContext', () => ({ useLanguage: () => ({ t: (_key, fallback) => fallback }) }));
vi.mock('../../components/common/UntranslatedBadge', () => ({ default: () => null }));
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, sources: SOURCES, records: RECORDS }) })));
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('school vacancy dashboard', () => {
  it('filters, resets and requires review before exporting', async () => {
    render(<Dashboard />);
    await screen.findByText('Published catalog loaded.');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Government School Teacher Vacancy');
    fireEvent.change(screen.getByLabelText('State or territory'), { target: { value: 'tamil-nadu' } });
    fireEvent.change(screen.getByLabelText('Subject or post'), { target: { value: 'mathematics' } });
    expect(screen.getByText('1 matching records')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText('81 matching records')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Compare tn-trb25-mathematics'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate dated summary' }));
    expect(screen.getByLabelText('Edit summary').value).toContain('Mathematics');
    expect(screen.getByRole('button', { name: 'Download summary with citations' }).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('I reviewed the summary and removed personal information.'));
    expect(screen.getByRole('button', { name: 'Download summary with citations' }).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText('Edit summary'), { target: { value: 'Updated' } });
    expect(screen.getByRole('button', { name: 'Download summary with citations' }).disabled).toBe(true);
  });
  it('labels offline data and recovers only consented structured drafts', async () => {
    fetch.mockRejectedValueOnce(new Error('offline'));
    render(<Dashboard />);
    await screen.findByText(/Source service unavailable/);
    fireEvent.change(screen.getByLabelText('State or territory'), { target: { value: 'bihar' } });
    fireEvent.click(screen.getByLabelText('Remember filters and checklist on this device'));
    expect(JSON.parse(localStorage.getItem('school-vacancy-coverage-draft-v1')).filters.state).toBe('bihar');
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    // Restore a saved draft after disabling automatic writes.
    fireEvent.click(screen.getByLabelText('Remember filters and checklist on this device'));
    localStorage.setItem('school-vacancy-coverage-draft-v1', JSON.stringify({ filters: { state: 'bihar' }, checks: [] }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore local draft' }));
    await waitFor(() => expect(screen.getByLabelText('State or territory').value).toBe('bihar'));
  });
});
