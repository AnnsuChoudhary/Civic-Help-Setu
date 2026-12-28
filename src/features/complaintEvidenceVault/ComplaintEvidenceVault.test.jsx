// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import ComplaintEvidenceVault from './ComplaintEvidenceVault.jsx';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

const FIXED_NOW = () => Date.parse('2026-12-28T10:00:00.000Z');

function renderVault(props = {}) {
  const storage = props.storage || makeStorage();
  return render(
    <MemoryRouter>
      <ComplaintEvidenceVault
        storage={storage}
        now={FIXED_NOW}
        skipInitialDelay
        {...props}
      />
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
});

describe('ComplaintEvidenceVault UI', () => {
  it('shows independent disclaimer, no live status claim, and transparent conflict/missing notices', () => {
    renderVault();

    expect(screen.getByRole('note').textContent).toMatch(/independent informational platform/i);
    expect(screen.getByRole('note').textContent).toMatch(/does not show live government portal status/i);
    expect(screen.getAllByText(/Conflicting guidance/i).length).toBeGreaterThan(0);

    const jurisdictionSelect = screen.getByLabelText(/Jurisdiction/i);
    fireEvent.change(jurisdictionSelect, { target: { value: 'other' } });
    expect(screen.getByText(/not mapped for this jurisdiction/i)).toBeTruthy();

    fireEvent.change(jurisdictionSelect, { target: { value: 'delhi' } });
    expect(screen.getAllByText(/Expired \/ needs re-verification/i).length).toBeGreaterThan(0);
  });

  it('supports keyboard ArrowRight / Home / End navigation across tabs', () => {
    renderVault();

    const routingTab = screen.getByRole('tab', { name: /1\. Routing & Sources/i });
    const casesTab = screen.getByRole('tab', { name: /2\. Consent & Cases/i });
    const followupTab = screen.getByRole('tab', { name: /5\. Follow-Up & Export/i });

    routingTab.focus();
    fireEvent.keyDown(routingTab, { key: 'ArrowRight' });
    expect(casesTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(casesTab, { key: 'End' });
    expect(followupTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(followupTab, { key: 'Home' });
    expect(routingTab.getAttribute('aria-selected')).toBe('true');
  });

  it('enforces opt-in consent before saving cases, supports adding, PII masking, and withdrawal purge', () => {
    const storage = makeStorage();
    renderVault({ storage });

    fireEvent.click(screen.getByRole('tab', { name: /2\. Consent & Cases/i }));

    // Disabled save before opting in
    const saveBtn = screen.getByRole('button', { name: /Save complaint reference/i });
    expect(saveBtn.disabled).toBe(true);

    // Attempt opting in without ticking required storage checkbox
    fireEvent.click(screen.getByRole('button', { name: /Enable opt-in local vault/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/local-device storage purpose/i);

    // Opt in properly
    fireEvent.click(screen.getByLabelText(/Required to save/i));
    fireEvent.click(screen.getByRole('button', { name: /Enable opt-in local vault/i }));
    expect(screen.getByText(/Opt-in consent enabled/i)).toBeTruthy();

    // Add complaint with sensitive value (auto-redact default ON)
    fireEvent.change(screen.getByLabelText(/Plain-language title/i), {
      target: { value: 'Water bill correction check' },
    });
    fireEvent.change(screen.getByLabelText(/Neutral summary/i), {
      target: { value: 'Contact 9876543210 ref 1234 5678 9012' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save complaint reference/i }));

    expect(screen.getByRole('heading', { name: 'Water bill correction check' })).toBeTruthy();
    expect(screen.getByText(/automatically redacted/i)).toBeTruthy();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.queryByText(/1234 5678 9012/)).toBeNull();

    // Withdraw consent & purge
    fireEvent.click(screen.getByRole('button', { name: /Withdraw consent & purge local data/i }));
    expect(screen.getByText(/Consent withdrawn/i)).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Water bill correction check' })).toBeNull();
  });

  it('shows corrupted storage recovery action when local data is unreadable', () => {
    const storage = makeStorage();
    storage.setItem('chs_complaint_evidence_vault_v1', '{broken-json');
    renderVault({ storage });

    const alerts = screen.getAllByRole('alert');
    expect(alerts.some((el) => /corrupted/i.test(el.textContent))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Reset corrupted local store/i }));
    expect(screen.getByText(/Corrupted local store cleared/i)).toBeTruthy();
  });
});
