// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Workspace from './Workspace.jsx';
import { SOURCES } from './model.js';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth:() => null }));
vi.mock('../../context/LanguageContext', () => ({ useLanguage:() => ({ language:'en' }) }));
beforeEach(() => {
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ ok:true,json:async () => ({ ok:true,sources:SOURCES,privateAvailable:true }) }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
const mount=() => render(<MemoryRouter><Workspace /></MemoryRouter>);

describe('hospital appointment workspace', () => {
  it('supports keyboard filters, official links, local drafts and reviewed exports', async () => {
    const user=userEvent.setup(); mount();
    await screen.findByText('Source directory loaded.');
    await user.tab();
    expect(document.activeElement.getAttribute('href')).toContain('/learn/');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('textbox',{ name:'Search' }));
    await user.selectOptions(screen.getByLabelText('Jurisdiction'),'central');
    await user.selectOptions(screen.getByLabelText('Facility'),'aiims-delhi');
    await user.selectOptions(screen.getByLabelText('Information type'),'booking');
    expect(screen.getByText('1 matching references')).toBeTruthy();
    expect(screen.getByRole('link',{ name:'Open official appointment portal (external)' }).getAttribute('href')).toBe('https://ors.gov.in/');
    await user.selectOptions(screen.getByLabelText('Issue category'),'token');
    await user.click(screen.getByRole('button',{ name:'Save local draft' }));
    expect(localStorage.length).toBe(1);
    await user.click(screen.getByRole('button',{ name:'Generate dated summary' }));
    const download=screen.getByRole('button',{ name:'Download reviewed summary' });
    expect(download.disabled).toBe(true);
    await user.click(screen.getByLabelText('I reviewed the summary and removed personal details.'));
    expect(download.disabled).toBe(false);
    await user.type(screen.getByLabelText('Edit summary'),' edit');
    expect(download.disabled).toBe(true);
    await user.click(screen.getByRole('button',{ name:'Reset filters' }));
    expect(screen.getByText(SOURCES.length+' matching references')).toBeTruthy();
  });
  it('falls back to bundled references and retries on failure', async () => {
    fetch.mockRejectedValueOnce(new Error('offline')); mount();
    await screen.findByText(/Network or server unavailable/);
    expect(screen.getByText(SOURCES.length+' matching references')).toBeTruthy();
    await userEvent.click(screen.getByRole('button',{ name:'Retry source service' }));
    await waitFor(() => expect(screen.getByText('Source directory loaded.')).toBeTruthy());
  });
  it('rejects unsupported local evidence without uploading', async () => {
    const user=userEvent.setup({ applyAccept:false }); mount();
    await screen.findByText('Source directory loaded.');
    const file=screen.getByLabelText('Choose JPEG or PNG, maximum 5 MiB');
    expect(file.disabled).toBe(true);
    await user.click(screen.getByLabelText('I removed personal details from the image.'));
    await user.upload(file,new File(['bad'],'notice.svg',{ type:'image/svg+xml' }));
    expect(screen.getByText('Choose a redacted JPEG or PNG under 5 MiB.')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
