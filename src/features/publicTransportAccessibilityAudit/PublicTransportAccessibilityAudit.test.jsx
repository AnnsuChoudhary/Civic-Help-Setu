// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicTransportAccessibilityAudit from './PublicTransportAccessibilityAudit.jsx';
import { clearWorkspaceState } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <PublicTransportAccessibilityAudit {...props} />
    </MemoryRouter>
  );
}

describe('PublicTransportAccessibilityAudit UI', () => {
  beforeEach(() => {
    clearWorkspaceState();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows independent disclaimer, plain-language tabs, and inline validation errors on empty submit', () => {
    renderWorkspace();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'Public Transport Accessibility Audit'
    );
    expect(screen.getByText(/not a government portal/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /check & continue to evidence/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/fix/i);
    expect(screen.getByRole('alert').textContent).toMatch(/general station, stop, or landmark/i);
    expect(screen.getByLabelText(/General location/i).getAttribute('aria-invalid')).toBe('true');
  });

  it('supports end-to-end citizen flow: load sample -> route -> evidence -> brief -> save follow-up', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard blocked'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    renderWorkspace();
    fireEvent.click(screen.getByRole('button', { name: /load bus stop curb sample/i }));
    expect(screen.getByText(/Shared or uncertain agency ownership/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /check & continue to evidence/i }));
    expect(screen.getByRole('heading', { name: /Accessible evidence preparation/i })).toBeTruthy();

    // Missing alt-text and privacy checkboxes should show meaningful validation
    fireEvent.change(screen.getByLabelText(/Factual evidence summary/i), {
      target: { value: 'Blocked curb cut near bus shelter' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add evidence descriptor/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/alt-text description/i);

    fireEvent.change(screen.getByLabelText(/Alt-text description/i), {
      target: { value: 'High concrete curb without ramp blocks wheelchair entry.' },
    });
    fireEvent.click(screen.getByLabelText(/No bystander faces/i));
    fireEvent.click(screen.getByLabelText(/No Aadhaar, PAN/i));
    fireEvent.click(screen.getByRole('button', { name: /add evidence descriptor/i }));
    expect(screen.getByText(/1\/1 ready/i)).toBeTruthy();

    // Go to Complaint Brief, test clipboard fallback, and save to local Follow-Up Log
    fireEvent.click(screen.getByRole('tab', { name: /3\. Complaint Brief/i }));
    expect(screen.getByLabelText(/Generated complaint brief text/i).textContent).toContain(
      'NOT submitted automatically'
    );
    fireEvent.click(screen.getByRole('button', { name: /copy brief text/i }));
    expect(await screen.findByText(/Automatic copy is blocked/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Short non-personal label/i), {
      target: { value: 'Sample curb barrier' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save draft to follow-up log/i }));
    expect(screen.getByText(/Saved to your private local Follow-Up Log/i)).toBeTruthy();

    // Verify Follow-Up Log entry, update stage, then delete
    fireEvent.click(screen.getByRole('tab', { name: /4\. Follow-Up Log/i }));
    expect(screen.getByText('Sample curb barrier')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Update status/i), {
      target: { value: 'submitted_externally' },
    });
    fireEvent.click(screen.getByRole('button', { name: /view escalation path/i }));
    expect(screen.getByRole('heading', { name: /Escalation ladder/i })).toBeTruthy();
    expect(screen.getByText(/Step 1:/i)).toBeTruthy();
    expect(screen.getByText(/Step 3:/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /4\. Follow-Up Log/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete entry/i }));
    expect(screen.getByText(/No saved follow-up entries yet/i)).toBeTruthy();
  });

  it('switches routing dynamically when Indian Railways and safety hazard are selected', () => {
    renderWorkspace();
    fireEvent.change(screen.getByLabelText(/Operator \/ transport mode/i), {
      target: { value: 'indian_railways' },
    });
    expect(screen.getByText(/RailMadad 139/i)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/Immediate physical safety hazard/i));
    expect(screen.getByRole('alert').textContent).toContain('139');
  });

  it('supports keyboard tab navigation (ArrowRight, ArrowLeft, End, Home)', () => {
    renderWorkspace();
    const firstTab = screen.getByRole('tab', { name: /1\. Audit & Route/i });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /2\. Evidence/i }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: /2\. Evidence/i }), { key: 'End' });
    expect(screen.getByRole('tab', { name: /8\. Glossary/i }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: /8\. Glossary/i }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: /1\. Audit & Route/i }).getAttribute('aria-selected')).toBe('true');
  });

  it('filters official sources, shows empty state, renders gap report, and toggles Hindi copy', () => {
    renderWorkspace({ initialTab: 'sources' });
    expect(screen.getByText(/Stale \(>180d\)/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Search authority/i), {
      target: { value: 'zzzz-no-such-source' },
    });
    expect(screen.getByText(/No sources match your filter/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getAllByText(/Verified/i).length).toBeGreaterThan(3);

    fireEvent.click(screen.getByRole('tab', { name: /7\. Report Gap/i }));
    fireEvent.change(screen.getByLabelText(/Describe the gap/i), {
      target: { value: 'Official bus operator portal link moved to a new HTTPS subdomain.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate sanitized update report/i }));
    expect(screen.getByLabelText(/Sanitized data update report markdown/i).textContent).toContain(
      'Data Update / Gap Report'
    );

    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'hi' } });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'सार्वजनिक परिवहन सुगम्यता ऑडिट'
    );
  });

  it('renders loading, error with retry recovery, and offline states accessibly', () => {
    const { unmount } = renderWorkspace({ initialViewState: 'loading' });
    const busyStatus = screen.getAllByRole('status').find((el) => el.getAttribute('aria-busy') === 'true');
    expect(busyStatus).toBeTruthy();
    unmount();

    const errRender = renderWorkspace({ initialViewState: 'error', simulateOffline: true });
    expect(screen.getByText(/Offline mode active/i)).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load workflow state/i);
    fireEvent.click(screen.getByRole('button', { name: /retry loading workflow/i }));
    expect(screen.getByRole('tablist')).toBeTruthy();
    errRender.unmount();
  });
});
