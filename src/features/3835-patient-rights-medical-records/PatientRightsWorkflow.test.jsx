// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PatientRightsWorkflow from './PatientRightsWorkflow.jsx';
import {
  EDGE_CASE_FIXTURES,
  FIXTURE_REFERENCE_NOW,
  PATIENT_RIGHTS_AUTHORITIES,
  PATIENT_WORKFLOW_SERVICES,
} from './__fixtures__/patientRightsFixtures.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (typeof localStorage !== 'undefined') localStorage.clear();
});

describe('PatientRightsWorkflow (#3835)', () => {
  it('renders jurisdiction, year, official provenance, conflicts, duplicates, and non-guarantee/non-clinical banners', () => {
    render(
      <PatientRightsWorkflow
        authorities={[
          ...PATIENT_RIGHTS_AUTHORITIES,
          EDGE_CASE_FIXTURES.expiredAuthority,
          ...EDGE_CASE_FIXTURES.unavailableAndMissing,
          ...EDGE_CASE_FIXTURES.conflictingRules,
          ...EDGE_CASE_FIXTURES.duplicateAuthorityRecords,
        ]}
        services={PATIENT_WORKFLOW_SERVICES}
        referenceNow={FIXTURE_REFERENCE_NOW}
      />
    );

    expect(
      screen.getByText(/Public Hospital Patient Rights & Medical Record Access Workflow/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/No eligibility, payment, fee waiver, billing refund, clinical, legal/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/Administrative record and grievance preparation NEVER evaluates discharge readiness/i)
    ).toBeTruthy();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jurisdiction:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Year: 2026-27/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2026-12-19T10:00:00Z/i).length).toBeGreaterThan(0);
  });

  it('supports WAI-ARIA keyboard tab navigation (ArrowRight, ArrowLeft, Home, End)', () => {
    render(<PatientRightsWorkflow referenceNow={FIXTURE_REFERENCE_NOW} />);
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
    render(<PatientRightsWorkflow offlineOverride={true} referenceNow={FIXTURE_REFERENCE_NOW} />);

    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
    const langSelect = screen.getByLabelText('Select display language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    expect(
      screen.getByText(/सार्वजनिक अस्पताल रोगी अधिकार और मेडिकल रिकॉर्ड अनुरोध कार्यप्रवाह/i)
    ).toBeTruthy();
    expect(screen.getByText(/Official Source Language Notice:/i)).toBeTruthy();

    const plainBtn = screen.getByRole('button', { name: /सरल भाषा/i });
    expect(plainBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(plainBtn);
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('evaluates request workflows, refuses clinical discharge queries, and blocks OTP/PHI inputs', () => {
    render(<PatientRightsWorkflow initialTab="planner" referenceNow={FIXTURE_REFERENCE_NOW} />);

    const runBtn = screen.getByRole('button', { name: /Evaluate Request & Grievance Route/i });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Outcome Guaranteed: No/i)).toBeTruthy();
    expect(screen.getByText(/Clinical Advice Provided: No/i)).toBeTruthy();

    const noteField = screen.getByLabelText(/Non-sensitive question or observation/i);
    fireEvent.change(noteField, { target: { value: 'Am I fit for discharge or should I take LAMA?' } });
    fireEvent.click(runBtn);
    expect(screen.getByText(/Clinical discharge decisions, lab interpretations/i)).toBeTruthy();

    fireEvent.change(noteField, { target: { value: 'My OTP is 123456' } });
    fireEvent.click(runBtn);
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked sensitive or prohibited input/i);
  });

  it('filters authorities, toggles archives, manages private evidence index with duplicate checks, and guards reports', async () => {
    const fetchMock = vi.fn(async (url, opts = {}) => {
      if (opts.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ ok: true, reportId: 'PRW-9001-ABCD', status: 'pending_review' }),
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

    render(<PatientRightsWorkflow referenceNow={FIXTURE_REFERENCE_NOW} />);

    const search = screen.getByLabelText(/Search authority, statute, or request type/i);
    fireEvent.change(search, { target: { value: 'WBCERC' } });
    expect(screen.getByText(/Official Patient Rights & Record Authorities \(1\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText(/Official Patient Rights & Record Authorities \(6\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Show Superseded & Expired Archives/i }));
    expect(screen.getAllByText(/Archived: corrected/i).length).toBeGreaterThan(0);

    // Private evidence index & printable summary
    fireEvent.click(screen.getByRole('tab', { name: /Private Evidence Index & Printable Summary/i }));
    fireEvent.change(screen.getByLabelText(/Non-identifying Item Label/i), {
      target: { value: 'MRD Stamped Receipt' },
    });
    fireEvent.change(screen.getByLabelText(/Request \/ Slip Date/i), {
      target: { value: '2026-12-20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Private Evidence Index/i }));
    expect(screen.getByText(/Indexed Items \(1\)/i)).toBeTruthy();
    expect(screen.getByText(/PUBLIC HOSPITAL PATIENT RIGHTS & MEDICAL RECORD ACCESS SUMMARY/i)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/Opt in to save non-sensitive checklist progress/i));
    expect(screen.getByText(/Saved locally on this device under consent/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Clear & Purge Local Data/i }));
    expect(screen.getByText(/Local progress and private evidence index purged/i)).toBeTruthy();

    // Citizen report submission & PII guard
    fireEvent.click(screen.getByRole('tab', { name: /User Reports, Review Queue & Audit History/i }));
    const detailsBox = screen.getByLabelText(/Non-identifying discrepancy details/i);
    fireEvent.change(detailsBox, { target: { value: 'Desk asked for OTP 998877.' } });
    fireEvent.click(screen.getByLabelText(/Confirm zero OTPs/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit to Human Verification Queue/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Blocked sensitive or prohibited input/i);

    fireEvent.change(detailsBox, {
      target: { value: 'District CMO grievance link on state portal returned 404 on 2026-12-20.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit to Human Verification Queue/i }));
    expect(await screen.findByText(/PRW-9001-ABCD/i)).toBeTruthy();
    expect(screen.getByText(/Auditable Correction & Verification History/i)).toBeTruthy();
  });
});
