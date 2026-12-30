// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LanguageProvider } from '../../context/LanguageContext';
import { FEATURE } from './data.js';
import Workspace from './Workspace.jsx';

function renderWorkspace() {
  return render(<LanguageProvider><Workspace /></LanguageProvider>);
}

describe('feature workspace UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders the feature title, progress and checklist', () => {
    renderWorkspace();
    expect(screen.getByRole('heading', { name: FEATURE.title })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Checklist completion' })).toBeTruthy();
    expect(screen.getByText(FEATURE.tasks[0].label)).toBeTruthy();
  });

  it('filters checklist items by search text', () => {
    renderWorkspace();
    const search = screen.getByPlaceholderText('Search requirements…');
    fireEvent.change(search, { target: { value: FEATURE.tasks[0].label.slice(0, 10) } });
    expect(screen.getByText(FEATURE.tasks[0].label)).toBeTruthy();
  });

  it('shows validation errors for an incomplete source', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('button', { name: 'Add official source' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save source' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('authority is required and must be 180 characters or fewer.')).toBeTruthy();
  });

  it('rejects an insecure source URL', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('button', { name: 'Add official source' }));
    fireEvent.change(screen.getByLabelText('Issuing authority'), { target: { value: 'Example department' } });
    fireEvent.change(screen.getByLabelText('Jurisdiction'), { target: { value: 'Example district' } });
    fireEvent.change(screen.getByLabelText('Source title'), { target: { value: 'Public notice' } });
    fireEvent.change(screen.getByLabelText('HTTPS URL'), { target: { value: 'http://example.gov.in' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save source' }));
    expect(screen.getByText('Use an official HTTPS .gov.in or .nic.in URL without embedded credentials.')).toBeTruthy();
  });

  it('stores valid source metadata in the feature-specific local draft', () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole('button', { name: 'Add official source' }));
    fireEvent.change(screen.getByLabelText('Issuing authority'), { target: { value: 'Example department' } });
    fireEvent.change(screen.getByLabelText('Jurisdiction'), { target: { value: 'Example district' } });
    fireEvent.change(screen.getByLabelText('Source title'), { target: { value: 'Public notice' } });
    fireEvent.change(screen.getByLabelText('HTTPS URL'), { target: { value: 'https://example.gov.in/notice' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save source' }));
    expect(screen.getByText('Public notice')).toBeTruthy();

    const storageKey = [FEATURE.slug, 'draft', 'v1', 'guest'].join(':');
    const saved = JSON.parse(window.localStorage.getItem(storageKey));
    expect(saved.sources).toHaveLength(1);
  });

  it('renders the responsive workspace grid', () => {
    const { container } = renderWorkspace();
    expect(container.querySelector('.civic-workspace .workspace-grid')).toBeTruthy();
  });

  it('shows cited public prices as stale and keeps live availability unconfirmed', () => {
    renderWorkspace();
    expect(screen.getByText('Stale published price · source page dated 2025-02-05. Confirm the current price directly.')).toBeTruthy();
    expect(screen.getAllByText(/Unconfirmed/)).toHaveLength(2);
    expect(screen.getByText(/₹300 INR/)).toBeTruthy();
  });

  it('combines state and district filters, then resets them accessibly', () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText('State'), { target: { value: 'Assam' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Sonitpur' } });
    expect(screen.getByRole('heading', { name: 'Tezpur Medical College & Hospital' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Diphu Medical College & Hospital' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reset comparison filters' }));
    expect(screen.getByRole('heading', { name: 'Diphu Medical College & Hospital' })).toBeTruthy();
  });

  it('saves selected comparison IDs and requires review before summary export', () => {
    renderWorkspace();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to summary' })[0]);
    const storageKey = [FEATURE.slug, 'draft', 'v1', 'guest'].join(':');
    expect(JSON.parse(window.localStorage.getItem(storageKey)).comparisons).toEqual(['DTP-ASSAM-DIPHU-CBC']);
    fireEvent.click(screen.getByRole('button', { name: 'Prepare editable summary' }));
    const download = screen.getByRole('button', { name: 'Download reviewed summary' });
    expect(download.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I reviewed the summary and removed private information.' }));
    expect(download.disabled).toBe(false);
  });
});
