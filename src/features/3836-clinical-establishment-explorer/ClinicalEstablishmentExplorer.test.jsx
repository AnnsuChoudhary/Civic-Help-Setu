// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ClinicalEstablishmentExplorer from './ClinicalEstablishmentExplorer.jsx';
import {
  EDGE_CASE_FIXTURES,
  FACILITY_DISCLOSURE_RECORDS,
  FIXTURE_REFERENCE_NOW,
} from './__fixtures__/clinicalEstablishmentFixtures.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (typeof localStorage !== 'undefined') localStorage.clear();
});

describe('ClinicalEstablishmentExplorer (#3836)', () => {
  it('renders jurisdiction, year, official provenance, conflicts, duplicates, and non-guarantee/non-clinical banners', () => {
    render(
      <ClinicalEstablishmentExplorer
        facilities={[
          ...FACILITY_DISCLOSURE_RECORDS,
          ...EDGE_CASE_FIXTURES.conflictingFacilities.slice(1),
          ...EDGE_CASE_FIXTURES.unavailableAndMissing,
        ]}
        referenceNow={FIXTURE_REFERENCE_NOW}
      />
    );

    expect(
      screen.getByText(/Clinical Establishment Registration & Public Facility Disclosure Explorer/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/No eligibility, fee waiver, inspection outcome, legal decision, or live bed/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/Administrative registration is NOT a clinical quality rating/i)
    ).toBeTruthy();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jurisdiction:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Year: 2026-27/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2026-12-18T11:30:00Z/i).length).toBeGreaterThan(0);
  });

  it('supports WAI-ARIA keyboard tab navigation (ArrowRight, ArrowLeft, Home, End)', () => {
    render(<ClinicalEstablishmentExplorer referenceNow={FIXTURE_REFERENCE_NOW} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(tabs[4].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[4]);

    fireEvent.keyDown(tabs[4], { key: 'Home' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(tabs[4].getAttribute('aria-selected')).toBe('true');
  });

  it('supports multilingual UI switching, plain language toggle, and offline/low-bandwidth mode', () => {
    render(<ClinicalEstablishmentExplorer offlineOverride={true} referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
    const langSelect = screen.getByLabelText('Select display language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    expect(
      screen.getByText(/क्लिनिकल एस्टैब्लिशमेंट पंजीकरण और सार्वजनिक सुविधा प्रकटीकरण एक्सप्लोरर/i)
    ).toBeTruthy();
    expect(screen.getByText(/Official Source Language Notice:/i)).toBeTruthy();

    const plainBtn = screen.getByRole('button', { name: /सरल भाषा/i });
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(plainBtn);
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('runs disclosure & duplicate checks, refuses clinical quality queries, and blocks OTP inputs', () => {
    render(
      <ClinicalEstablishmentExplorer
        initialTab="verify"
        facilities={[...FACILITY_DISCLOSURE_RECORDS, ...EDGE_CASE_FIXTURES.conflictingFacilities.slice(1)]}
        referenceNow={FIXTURE_REFERENCE_NOW}
      />
    );

    const runBtn = screen.getByRole('button', { name: /Run Disclosure & Duplicate Check/i });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Outcome Guaranteed: No/i)).toBeTruthy();
    expect(screen.getByText(/Clinical Quality Rating: None/i)).toBeTruthy();

    const noteField = screen.getByLabelText(/Non-sensitive question or observation/i);
    fireEvent.change(noteField, { target: { value: 'Which is the best hospital for surgery?' } });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Clinical quality rankings, treatment recommendations/i)).toBeTruthy();

    fireEvent.change(noteField, { target: { value: 'My OTP is 654321' } });
    fireEvent.click(runBtn);
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked sensitive or prohibited input/i);
  });

  it('filters registry records, toggles archives, tracks private progress, and guards citizen reports', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (opts.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ ok: true, reportId: 'CEE-7777-ABCD', status: 'pending_review' }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          totalReports: null,
          totalDisplay: '< 5 (suppressed)',
          suppressionThreshold: 5,
          aggregates: [],
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<ClinicalEstablishmentExplorer referenceNow={FIXTURE_REFERENCE_NOW} />);

    const search = screen.getByLabelText(/Search facility, registration ID, or act/i);
    fireEvent.change(search, { target: { value: 'Salt Lake Public Diagnostic' } });
    expect(screen.getByText(/Public Facility Disclosure Snapshots \(1\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText(/Public Facility Disclosure Snapshots \(4\)/i)).toBeTruthy();

    const categorySelect = screen.getByLabelText(/Facility Category/i);
    fireEvent.change(categorySelect, { target: { value: 'diagnostic_pathology_lab' } });
    expect(screen.getByText(/Public Facility Disclosure Snapshots \(1\)/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText(/Public Facility Disclosure Snapshots \(4\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Show Superseded & Expired Archives/i }));
    expect(screen.getByText(/Archived: corrected/i)).toBeTruthy();
    expect(screen.getByText(/Archived: expired/i)).toBeTruthy();

    // Private progress & printable summary
    fireEvent.click(screen.getByRole('tab', { name: /Private Progress & Printable Summary/i }));
    expect(screen.getByText(/CLINICAL ESTABLISHMENT REGISTRATION & FACILITY DISCLOSURE SUMMARY/i)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Opt in to save non-sensitive checklist progress/i));
    expect(screen.getByText(/Saved locally on this device under consent/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Clear & Purge Local Data/i }));
    expect(screen.getByText(/Local progress purged/i)).toBeTruthy();

    // Citizen discrepancy submission & PII blocking
    fireEvent.click(screen.getByRole('tab', { name: /User Reports, Review Queue & Audit History/i }));
    const detailsBox = screen.getByLabelText(/Non-identifying discrepancy details/i);
    fireEvent.change(detailsBox, { target: { value: 'Reception asked for OTP 123456.' } });
    fireEvent.click(screen.getByLabelText(/Confirm zero OTPs/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit to Human Verification Queue/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked sensitive or prohibited input/i);

    fireEvent.change(detailsBox, {
      target: { value: 'Tariff board missing in lobby; certificate displayed without validity year.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit to Human Verification Queue/i }));
    expect(await screen.findByText(/CEE-7777-ABCD/i)).toBeTruthy();
    expect(screen.getByText(/Auditable Correction & Verification History/i)).toBeTruthy();
  });
});
