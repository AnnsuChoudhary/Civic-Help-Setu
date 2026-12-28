// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import UrbanConstructionDustMonitor from './UrbanConstructionDustMonitor.jsx';
import { STORAGE_KEY } from './storage.js';

function renderMonitor() {
  return render(
    <MemoryRouter>
      <UrbanConstructionDustMonitor />
    </MemoryRouter>,
  );
}

describe('UrbanConstructionDustMonitor UI workflows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('filters ward records, displays empty state, and recovers via reset', async () => {
    const user = userEvent.setup();
    renderMonitor();

    const searchInput = screen.getByLabelText(/Search ward, corridor, notice, or action/i);
    await user.type(searchInput, 'no-such-ward-zzz');

    expect(await screen.findByText(/No matching ward records/i)).toBeTruthy();

    const resetButtons = screen.getAllByRole('button', { name: /Reset filters/i });
    await user.click(resetButtons[resetButtons.length - 1]);

    expect(screen.getByText(/Sample revised site dust-screen notice \(v2\)/i)).toBeTruthy();
  });

  it('supports loading, unavailable source error state, and retry recovery', async () => {
    const user = userEvent.setup();
    renderMonitor();

    await user.click(screen.getByRole('button', { name: /Preview loading state/i }));
    expect(screen.getByRole('status').textContent).toContain('Checking ward records');

    await user.click(screen.getByRole('button', { name: /Preview unavailable source state/i }));
    expect(screen.getByRole('alert').textContent).toContain('SOURCE_UNAVAILABLE');

    await user.click(screen.getByRole('button', { name: /Retry source check/i }));
    expect(screen.getByText(/Sample revised site dust-screen notice \(v2\)/i)).toBeTruthy();
  });

  it('supports keyboard tab navigation and separates citizen reports from official findings', async () => {
    const user = userEvent.setup();
    renderMonitor();

    const wardTab = screen.getByRole('tab', { name: /Ward Records/i });
    wardTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Dust Rules & Authority Finder/i }).getAttribute('aria-selected')).toBe('true');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Recurring Issues & Corrective Actions/i }).getAttribute('aria-selected')).toBe('true');

    expect(screen.getByText(/Citizen reports are never counted as official findings/i)).toBeTruthy();
    expect(screen.getByText(/Recurring citizen reports \(unverified\)/i)).toBeTruthy();
    expect(screen.getByText(/Conflicting official records/i)).toBeTruthy();
  });

  it('switches state in Authority Finder and shows national baseline fallback for unlisted states', async () => {
    const user = userEvent.setup();
    renderMonitor();

    await user.click(screen.getByRole('tab', { name: /Dust Rules & Authority Finder/i }));
    const stateSelect = screen.getByLabelText(/State \/ UT/i);
    await user.selectOptions(stateSelect, 'OTHER');

    expect(screen.getByText(/National baseline fallback shown/i)).toBeTruthy();
    expect(screen.getByText(/Central Pollution Control Board \(CPCB\) — National Baseline/i)).toBeTruthy();
    expect(screen.getByText(/CPGRAMS — Public Grievance Portal/i)).toBeTruthy();
  });

  it('validates local note draft, redacts sensitive data, masks reference ID, and never submits to server', async () => {
    const user = userEvent.setup();
    renderMonitor();

    await user.click(screen.getByRole('tab', { name: /Local Observation Log/i }));

    // Trigger validation errors
    await user.click(screen.getByRole('button', { name: /Save redacted local note/i }));
    expect(screen.getByText(/Enter a ward, zone, or locality label/i)).toBeTruthy();
    expect(screen.getByText(/Confirm that this note stays local/i)).toBeTruthy();

    await user.type(screen.getByLabelText(/Ward \/ zone label/i), 'Ward 14');
    await user.type(screen.getByLabelText(/Public road \/ landmark/i), 'Ring Service Road');
    await user.type(
      screen.getByLabelText(/Factual observation summary/i),
      'Saw dust from truck MH12AB1234 driver 9876543210 unloading loose sand.',
    );
    await user.type(screen.getByLabelText(/External complaint reference/i), 'MCD-2026-4821');
    await user.click(screen.getByLabelText(/I understand this note stays in my browser only/i));
    await user.click(screen.getByRole('button', { name: /Save redacted local note/i }));

    expect(screen.getByText(/Saved locally in this browser only/i)).toBeTruthy();
    const savedText = screen.getByText(/Masked ref: \*\*\*\*\*\*\*\*\*4821/i);
    expect(savedText).toBeTruthy();

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(stored).toHaveLength(1);
    expect(stored[0].submittedToGovernment).toBe(false);
    expect(stored[0].summary).not.toContain('MH12AB1234');
    expect(stored[0].summary).not.toContain('9876543210');
    expect(stored[0].maskedRefCode).toBe('*********4821');
  });

  it('switches language to Hindi and toggles printable redacted summary', async () => {
    const user = userEvent.setup();
    renderMonitor();

    const localeSelect = screen.getByLabelText(/Language/i);
    await user.selectOptions(localeSelect, 'hi');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('शहरी निर्माण धूल नियंत्रण');

    await user.click(screen.getByRole('button', { name: /गोपनीय सारांश प्रिंट \/ सहेजें/i }));
    const summaryRegion = screen.getByLabelText(/Printable redacted summary/i);
    expect(within(summaryRegion).getByText(/NOT A GOVERNMENT FILING OR OFFICIAL FINDING/i)).toBeTruthy();
  });
});
