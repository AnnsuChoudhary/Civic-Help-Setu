// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import UnauthorizedConstructionComplaintEvidence from './UnauthorizedConstructionComplaintEvidence.jsx';
import { STORAGE_KEY } from './storage.js';

function renderWorkspace(props = {}) {
  return render(
    <MemoryRouter>
      <UnauthorizedConstructionComplaintEvidence {...props} />
    </MemoryRouter>,
  );
}

describe('UnauthorizedConstructionComplaintEvidence workspace', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders non-affiliation safeguards, jurisdiction branching, heritage overlap, and emergency callout', () => {
    renderWorkspace();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /Unauthorized Construction Complaint Evidence and Follow-Up System/i,
    );
    expect(screen.getByText(/independent informational platform/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'KA' },
    });
    expect(screen.getByText(/BBMP → Greater Bengaluru Authority/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
      target: { value: 'OTHER' },
    });
    expect(
      screen.getAllByText(/No state-specific portal URL is verified in this catalog/i).length,
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(
      screen.getByLabelText(/Near a centrally protected monument/i),
    );
    expect(screen.getByText(/AMASR Act \/ NMA verification/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Urgency & Safety Check/i), {
      target: { value: 'immediate_collapse_hazard' },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/112/);
  });

  it('supports keyboard tab navigation, metadata-only file check, and neutral-language redaction', () => {
    renderWorkspace();
    const routerTab = screen.getByRole('tab', { name: /Authority Router/i });
    routerTab.focus();
    fireEvent.keyDown(routerTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: /Evidence & Redaction/i }).getAttribute('aria-selected'),
    ).toBe('true');

    const fileInput = screen.getByLabelText(/Inspect File Metadata/i);
    const fakeFile = new File(['abc'], 'IMG_9876543210.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });
    expect(screen.getByText(/zero bytes read or uploaded/i)).toBeTruthy();
    expect(screen.getByText(/EXIF GPS\/device metadata/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Draft observation text to test/i), {
      target: {
        value: 'Illegal construction reported; phone 9876543210.',
      },
    });
    expect(screen.getByText(/Sensitive data detected and auto-redacted/i)).toBeTruthy();
    expect(screen.getByText(/Neutral-language suggestion/i)).toBeTruthy();
    expect(screen.getByLabelText(/Sanitized observation preview/i).textContent).toContain(
      '[REDACTED-PHONE]',
    );

    const evidenceTab = screen.getByRole('tab', { name: /Evidence & Redaction/i });
    fireEvent.keyDown(evidenceTab, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: /Sources, Rules & Deadlines/i }).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');

    fireEvent.change(screen.getByLabelText(/Search sources/i), {
      target: { value: 'zzz-nonexistent-portal-xyz' },
    });
    expect(screen.getByText(/No official sources match your filters/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/Special Task Force \(STF\) Portal/i)).toBeTruthy();
  });

  it('validates local acknowledgement entries, auto-redacts PII, previews drafts, filters, and clears data', () => {
    renderWorkspace({ initialTab: 'log' });
    expect(screen.getByText(/No local follow-up records yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Save local record/i }));
    expect(
      screen.getAllByRole('alert').some((el) => /validation issues/i.test(el.textContent)),
    ).toBe(true);

    fireEvent.change(screen.getByLabelText(/Masked local reference/i), {
      target: { value: 'UC-DL-2026-07' },
    });
    fireEvent.change(screen.getByLabelText(/Public road \/ landmark label/i), {
      target: { value: 'Sample North Link Road' },
    });
    fireEvent.change(screen.getByLabelText(/Approx\. rounded coords/i), {
      target: { value: '28.61, 77.21' },
    });
    fireEvent.change(screen.getByLabelText(/Masked acknowledgement ref/i), {
      target: { value: 'ACK-MCD-XX42' },
    });
    fireEvent.change(screen.getByLabelText(/Factual observation notes/i), {
      target: { value: 'Illegal construction noted near corner; phone 9876543210.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save local record/i }));

    expect(screen.getByText(/Saved local record UC-DL-2026-07/i)).toBeTruthy();
    expect(screen.getByText(/Auto-redacted 1 sensitive pattern/i)).toBeTruthy();
    expect(screen.getByText(/ACK-MCD-XX42/)).toBeTruthy();
    expect(screen.getByText(/\[REDACTED-PHONE\]/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Preview redacted draft/i }));
    const draftText = screen.getByLabelText(/Redacted complaint draft summary/i).textContent;
    expect(draftText).toMatch(/NOT SUBMITTED BY CIVIC HELP SETU/i);
    expect(draftText).toMatch(/NO VIOLATION DECLARED/i);

    fireEvent.change(screen.getByLabelText(/Stage:/i), {
      target: { value: 'closed_external' },
    });
    expect(screen.getByText(/No records match this stage filter/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Show all stages/i }));

    fireEvent.click(screen.getByRole('button', { name: /Load illustrative demo records/i }));
    expect(screen.getAllByText(/Illustrative sample/i).length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: /Clear local data/i }));
    expect(screen.getByText(/No local follow-up records yet/i)).toBeTruthy();
  });

  it('handles loading, error/retry, offline banner, Hindi toggle, and corrupt localStorage', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const { unmount } = renderWorkspace({ initialLoadState: 'loading' });
    expect(screen.getByText(/Loading workflow reference/i)).toBeTruthy();
    unmount();

    renderWorkspace({ simulateLoadError: true, simulateOffline: true });
    expect(screen.getByText(/Offline mode/i)).toBeTruthy();
    expect(screen.getByText(/Could not load workflow reference/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(screen.getByRole('tab', { name: /Authority Router/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /अनधिकृत निर्माण शिकायत साक्ष्य/,
    );
  });
});
