// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Workspace from './Workspace.jsx';
import { RECORDS, SOURCES } from './catalog.js';
import route from '../../learn/routes/diagnostic-price-facility-comparison.js';
import { FACILITIES, POLICY } from './catalog.js';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth:() => null }));
vi.mock('../../context/LanguageContext', () => ({ useLanguage:() => ({ language:'en' }) }));

beforeEach(() => {
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ ok:true,json:async () => ({ ok:true,records:RECORDS,sources:SOURCES }) }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
const mount = () => render(<MemoryRouter><Workspace /></MemoryRouter>);

describe('diagnostic comparison workspace', () => {
  it('registers the discoverable route and links to official sources', async () => {
    expect(route[0].path).toBe('diagnostic-price-facility-comparison');
    expect(typeof route[0].load).toBe('function');
    mount();
    await screen.findByText('Source catalog loaded.');
    for (const source of SOURCES) expect(screen.getAllByRole('link', { name:source.title })[0].getAttribute('href')).toBe(source.url);
    expect(screen.getByRole('link', { name:POLICY.title }).getAttribute('href')).toBe(POLICY.url);
    for (const facility of Object.values(FACILITIES)) expect(screen.getByRole('link', { name:'Official grievance information for '+facility.name }).getAttribute('href')).toBe(facility.portal);
  });
  it('supports labeled keyboard filters, reset and reviewed exports', async () => {
    const user=userEvent.setup(); mount();
    await screen.findByText('Source catalog loaded.');
    await user.tab();
    expect(document.activeElement.getAttribute('href')).toBe('/learn/public-health-centre-referral-diagnostic-availability');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('textbox',{ name:'Search' }));
    await user.type(document.activeElement,'vitamin');
    expect(screen.getByText('2 matching listings')).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('Location'),'delhi');
    expect(screen.getByText('1 matching listings')).toBeTruthy();
    await user.click(screen.getByRole('button',{ name:'Reset filters' }));
    await user.click(screen.getByLabelText('Select aiims-b12'));
    await user.click(screen.getByRole('button',{ name:'Generate dated summary' }));
    const download=screen.getByRole('button',{ name:'Download with citations' });
    expect(download.disabled).toBe(true);
    await user.click(screen.getByLabelText('I reviewed the summary and removed personal information.'));
    expect(download.disabled).toBe(false);
    await user.type(screen.getByLabelText('Edit summary'),' edited');
    expect(download.disabled).toBe(true);
  });
  it('retains bundled information and offers retry when offline', async () => {
    fetch.mockRejectedValueOnce(new Error('offline'));
    mount();
    await screen.findByText(/Network or server unavailable/);
    expect(screen.getByText('6 matching listings')).toBeTruthy();
    await userEvent.click(screen.getByRole('button',{ name:'Retry source service' }));
    await waitFor(() => expect(screen.getByText('Source catalog loaded.')).toBeTruthy());
  });
});
