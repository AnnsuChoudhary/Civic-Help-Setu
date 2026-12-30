// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import FoodSafetyComplaintVerificationGuide from './FoodSafetyComplaintVerificationGuide.jsx';
import { clearGuideState } from './storage.js';

function renderGuide(props = {}) {
  return render(
    <MemoryRouter>
      <FoodSafetyComplaintVerificationGuide {...props} />
    </MemoryRouter>
  );
}

describe('FoodSafetyComplaintVerificationGuide UI', () => {
  beforeEach(() => {
    localStorage.clear();
    clearGuideState();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    clearGuideState();
  });

  it('renders loading, error with retry recovery, and safeguard notice', async () => {
    const user = userEvent.setup();
    const { unmount } = renderGuide({ initialViewState: 'loading' });
    expect(screen.getByRole('status').textContent).toMatch(/Loading food safety guidance/i);
    unmount();

    renderGuide({ initialViewState: 'error' });
    expect(screen.getByRole('alert').textContent).toMatch(/Unable to initialize guide/i);
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getByRole('note').textContent).toMatch(/NOT a government portal/i);
  });

  it('supports keyboard tab navigation (ArrowRight, ArrowLeft, End, Home)', async () => {
    const user = userEvent.setup();
    renderGuide();

    const firstTab = screen.getByRole('tab', { name: /Authority Finder/i });
    firstTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /FSSAI Check/i }).getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /Glossary/i }).getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: /Authority Finder/i }).getAttribute('aria-selected')).toBe('true');
  });

  it('shows emergency 112/108 alert when acute symptoms or food poisoning is chosen', async () => {
    const user = userEvent.setup();
    renderGuide();

    expect(screen.queryByText(/Medical emergency\? Call 112 \/ 108/i)).toBeNull();
    await user.selectOptions(screen.getByLabelText(/Complaint \/ enquiry category/i), 'acute_illness');
    expect(screen.getByRole('alert').textContent).toMatch(/112 \/ 108/);
  });

  it('inspects FSSAI 14-digit examples offline without claiming live verification', async () => {
    const user = userEvent.setup();
    renderGuide({ initialTab: 'verify' });

    await user.click(screen.getByRole('button', { name: /Central example/i }));
    expect(screen.getByText(/Format matches Central Licence/i)).toBeTruthy();
    expect(screen.getByText(/FORMAT PLAUSIBLE \(UNVERIFIED\)/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Conflicting \(2 \+ 00\)/i }));
    expect(screen.getByText(/Unusual \/ conflicting combination/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Too short/i }));
    expect(screen.getByText(/Too short \(6\/14 digits\)/i)).toBeTruthy();
  });

  it('shows privacy shield alert when personal identifiers are typed in draft notes', async () => {
    const user = userEvent.setup();
    renderGuide({ initialTab: 'checklist' });

    const notes = screen.getByLabelText(/Factual observation notes/i);
    await user.type(notes, 'Call 9876543210 or mail test@example.com');
    expect(screen.getByRole('alert').textContent).toMatch(/Privacy shield active/i);
    const output = screen.getByLabelText(/Generated redacted draft/i);
    expect(output.value).not.toContain('9876543210');
    expect(output.value).toContain('[REDACTED_PHONE]');
  });

  it('validates, creates, updates, and deletes local follow-up entries', async () => {
    const user = userEvent.setup();
    renderGuide({ initialTab: 'followup' });

    await user.click(screen.getByRole('button', { name: /Save local entry/i }));
    expect(screen.getByText(/at least 3 characters/i)).toBeTruthy();

    await user.type(screen.getByLabelText(/Short non-personal label/i), 'Bakery hygiene check');
    await user.click(screen.getByRole('button', { name: /Save local entry/i }));

    const listItem = screen.getByText('Bakery hygiene check').closest('li');
    expect(listItem).toBeTruthy();
    const stageSelect = within(listItem).getByLabelText(/Stage/i);
    await user.selectOptions(stageSelect, 'do_scrutiny');
    expect(stageSelect.value).toBe('do_scrutiny');

    await user.click(within(listItem).getByRole('button', { name: /Delete/i }));
    expect(screen.getByText(/No local follow-up entries yet/i)).toBeTruthy();
  });

  it('filters sources register and displays stale/unavailable/conflicting states', async () => {
    const user = userEvent.setup();
    renderGuide({ initialTab: 'sources' });

    await user.selectOptions(screen.getByLabelText(/Filter by status/i), 'unavailable');
    expect(screen.getByText(/Kerala Commissionerate/i)).toBeTruthy();

    await user.selectOptions(screen.getByLabelText(/Filter by status/i), 'stale');
    expect(screen.getByRole('heading', { name: /Food Safety and Drug Administration \(FSDA\), Uttar Pradesh/i })).toBeTruthy();

    await user.selectOptions(screen.getByLabelText(/Filter by status/i), 'conflicting');
    expect(screen.getByRole('heading', { name: /Conflicting Municipal Health Licence/i })).toBeTruthy();
  });

  it('switches language to Hindi and handles offline event cleanly', async () => {
    const user = userEvent.setup();
    renderGuide();

    window.dispatchEvent(new Event('offline'));
    expect(await screen.findByText(/You are offline/i)).toBeTruthy();

    await user.selectOptions(screen.getByLabelText(/Language/i), 'hi');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/खाद्य सुरक्षा शिकायत जांच/);
  });
});
