// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navigator from './Navigator.jsx';
import { SOURCES } from './catalog.js';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
vi.mock('../../context/LanguageContext', () => ({ useLanguage: () => ({ language:'en' }) }));
beforeEach(() => {
  vi.stubGlobal('fetch',vi.fn(async () => ({ ok:true,json:async () => ({ ok:true,sources:SOURCES }) })));
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('fee evidence navigator', () => {
  it('supports labeled classification, reset, and reviewed summaries', async () => {
    render(<MemoryRouter><Navigator /></MemoryRouter>);
    await screen.findByText('Source catalog loaded.');
    fireEvent.change(screen.getByLabelText('State'),{ target:{ value:'IN-UP' } });
    fireEvent.change(screen.getByLabelText('School category'),{ target:{ value:'unaided' } });
    fireEvent.change(screen.getByLabelText('Notice amount in rupees'),{ target:{ value:'100' } });
    fireEvent.change(screen.getByLabelText('Receipt amount in rupees'),{ target:{ value:'120' } });
    fireEvent.click(screen.getByLabelText('Both amounts concern the same school, fee head and academic period'));
    expect(screen.getByText(/Receipt amount is higher/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{ name:'Generate dated summary' }));
    expect(screen.getByLabelText('Edit clarification summary').value).toContain('No legal finding');
    expect(screen.getByRole('button',{ name:'Download with citations' }).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('I reviewed the summary and removed personal information.'));
    expect(screen.getByRole('button',{ name:'Download with citations' }).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText('Edit clarification summary'),{ target:{ value:'Edited' } });
    expect(screen.getByRole('button',{ name:'Download with citations' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button',{ name:'Reset search and state' }));
    expect(screen.getByText('3 matching references')).toBeTruthy();
  });
  it('shows a useful offline state and restores only structured selections', async () => {
    fetch.mockRejectedValueOnce(new Error('offline'));
    render(<MemoryRouter><Navigator /></MemoryRouter>);
    await screen.findByText(/Source service unavailable/);
    fireEvent.change(screen.getByLabelText('State'),{ target:{ value:'IN-TN' } });
    fireEvent.click(screen.getByLabelText('Save structured selections on this device'));
    expect(JSON.parse(localStorage.getItem('fee-regulation-navigator-draft-v1')).jurisdiction).toBe('IN-TN');
    fireEvent.click(screen.getByLabelText('Save structured selections on this device'));
    expect(localStorage.length).toBe(0);
  });
});
