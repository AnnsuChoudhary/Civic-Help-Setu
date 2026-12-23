// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import GroundwaterCompliance from './GroundwaterCompliance.jsx';
import ReviewQueue from './ReviewQueue.jsx';
import { GROUNDWATER_RECORDS, lookupJurisdiction, reviewKey } from './catalog.js';
import {
  BLANK_DRAFT,
  CATEGORY_CHECKLISTS,
  buildSummary,
  freshness,
  offlineFile,
  restoreDraft,
  validPoint,
  validateDraft,
} from './draft.js';
import {
  FIXTURE_BASE_RECORD,
  FIXTURE_CHANGED_SOURCE_RECORD,
  FIXTURE_CONFLICT_RECORD,
  FIXTURE_EXPIRED_RECORD,
  FIXTURE_INVALID_HOST_RECORD,
  FIXTURE_SAFE_DRAFT,
  FIXTURE_SENSITIVE_DRAFT,
  FIXTURE_STALE_RECORD,
  FIXTURE_UNKNOWN_DATES_RECORD,
  FIXTURE_VALID_REVIEW_PAYLOAD,
} from './__fixtures__/groundwaterFixtures.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('GroundwaterCompliance (#3839)', () => {
  it('detects location ambiguity and rejects missing, cross-district, and unallowlisted lookups', () => {
    expect(lookupJurisdiction('', 'Bengaluru Urban', '').error).toBe('incomplete');
    expect(lookupJurisdiction('Karnataka', 'Bengaluru Urban', '').error).toBe('ambiguous');
    expect(
      lookupJurisdiction('Karnataka', 'Bengaluru Urban', FIXTURE_BASE_RECORD.id, [
        FIXTURE_BASE_RECORD,
        FIXTURE_BASE_RECORD,
      ]).error,
    ).toBe('ambiguous');
    expect(lookupJurisdiction('Delhi', 'South Delhi', FIXTURE_BASE_RECORD.id).error).toBe('missing');
    expect(
      lookupJurisdiction('Karnataka', 'Bengaluru Urban', FIXTURE_INVALID_HOST_RECORD.id, [
        FIXTURE_INVALID_HOST_RECORD,
      ]).error,
    ).toBe('failed');
    expect(lookupJurisdiction('Karnataka', 'Bengaluru Urban', 'x', null).error).toBe('failed');

    for (const record of GROUNDWATER_RECORDS) {
      expect(lookupJurisdiction(record.state, record.district, record.id).record).toBe(record);
    }
  });

  it('flags stale, expired, unknown, and conflicting sources instead of showing them as current', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    expect(freshness(FIXTURE_BASE_RECORD, now)).toBe('fresh');
    expect(freshness(FIXTURE_STALE_RECORD, now)).toBe('stale');
    expect(freshness(FIXTURE_EXPIRED_RECORD, now)).toBe('expired');
    expect(freshness(FIXTURE_UNKNOWN_DATES_RECORD, now)).toBe('unknown');
    expect(FIXTURE_CONFLICT_RECORD.hasConflict).toBe(true);
    expect(FIXTURE_CONFLICT_RECORD.conflictNote).toContain('S.O. 3289(E)');
    expect(FIXTURE_CONFLICT_RECORD.conflictNote).toContain('S.O. 1509(E)');
  });

  it('blocks credentials, biometrics, PII, invalid dates, and invalid coordinate pairs', () => {
    expect(validPoint('12.971598', '77.594566')).toBe(true);
    expect(validPoint('', '')).toBe(true);
    for (const pair of [
      ['-91', '77'],
      ['12', '181'],
      ['', '77.5'],
      ['12.1234567', '77.1'],
      ['abc', '77'],
    ]) {
      expect(validPoint(...pair)).toBe(false);
    }
    expect(validateDraft({ ...BLANK_DRAFT, observationDate: '2025-02-29' })).toBe('date');
    expect(validateDraft({ ...BLANK_DRAFT, observationDate: '2099-01-01' })).toBe('date');
    expect(validateDraft(FIXTURE_SENSITIVE_DRAFT)).toBe('sensitive');
    expect(validateDraft({ ...BLANK_DRAFT, notes: 'Biometric fingerprint scan attached' })).toBe(
      'sensitive',
    );
    expect(validateDraft({ ...BLANK_DRAFT, caseTag: 'test@example.com' })).toBe('sensitive');
    expect(validateDraft(FIXTURE_SAFE_DRAFT)).toBe('');
  });

  it('restores offline drafts, resets checks on source changes, and omits private notes/coordinates from summary', () => {
    const raw = offlineFile(FIXTURE_BASE_RECORD, FIXTURE_SAFE_DRAFT);
    expect(restoreDraft(raw, FIXTURE_BASE_RECORD)).toEqual({
      changed: false,
      draft: FIXTURE_SAFE_DRAFT,
    });
    expect(() => restoreDraft(raw, GROUNDWATER_RECORDS[2])).toThrow();
    expect(() => restoreDraft('{bad', FIXTURE_BASE_RECORD)).toThrow();

    const afterSourceChange = restoreDraft(raw, FIXTURE_CHANGED_SOURCE_RECORD);
    expect(afterSourceChange.changed).toBe(true);
    expect(afterSourceChange.draft).toMatchObject({
      done: [],
      confidence: 'unknown',
      stage: 'verify_sources',
      notes: FIXTURE_SAFE_DRAFT.notes,
      caseTag: FIXTURE_SAFE_DRAFT.caseTag,
    });

    const checklist = CATEGORY_CHECKLISTS[FIXTURE_SAFE_DRAFT.category].en;
    const text = buildSummary(FIXTURE_BASE_RECORD, FIXTURE_SAFE_DRAFT, checklist);
    expect(text).toContain(FIXTURE_BASE_RECORD.portalUrl);
    expect(text).toContain(FIXTURE_BASE_RECORD.lastVerified);
    expect(text).toContain('Does not determine borewell legality');
    for (const privateValue of [
      FIXTURE_SAFE_DRAFT.notes,
      FIXTURE_SAFE_DRAFT.caseTag,
      FIXTURE_SAFE_DRAFT.lat,
      FIXTURE_SAFE_DRAFT.lon,
    ]) {
      expect(text).not.toContain(privateValue);
    }
  });

  it('validates privacy-minimized review payload keys strictly', () => {
    expect(reviewKey(FIXTURE_VALID_REVIEW_PAYLOAD)).toBe(
      `${FIXTURE_BASE_RECORD.id}_1_new_borewell_noc_location`,
    );
    expect(reviewKey({ ...FIXTURE_VALID_REVIEW_PAYLOAD, notes: 'leak' })).toBeNull();
    expect(reviewKey({ ...FIXTURE_VALID_REVIEW_PAYLOAD, consent: false })).toBeNull();
    expect(reviewKey({ ...FIXTURE_VALID_REVIEW_PAYLOAD, recordId: 'unknown' })).toBeNull();
    expect(reviewKey({ ...FIXTURE_VALID_REVIEW_PAYLOAD, category: 'telemetry_compliance' })).toBeNull();
  });

  it('supports accessible map/list parity, offline language switching, failed/duplicate reports, and zero note leakage', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ status: 409 })
      .mockResolvedValueOnce({ status: 204 })
      .mockRejectedValueOnce(new Error('network down'));
    vi.stubGlobal('fetch', fetcher);

    const { rerender } = render(<GroundwaterCompliance offline />);

    // Switch between accessible list and schematic map views
    expect(screen.getByRole('table')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Schematic zone map' }));
    expect(
      screen.getByRole('group', { name: /Schematic map of groundwater assessment zones/i }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Accessible directory list' }));

    // Trigger ambiguity on Bengaluru Urban before selecting exact unit
    fireEvent.change(screen.getByLabelText('State / Union Territory'), {
      target: { value: 'Karnataka' },
    });
    fireEvent.change(screen.getByLabelText('District'), {
      target: { value: 'Bengaluru Urban' },
    });
    expect(screen.getByText(/Multiple assessment units/i)).toBeTruthy();

    // Select exact unit
    fireEvent.click(screen.getByRole('button', { name: FIXTURE_BASE_RECORD.name }));
    expect(screen.getByText(/Official Verified Reference/i)).toBeTruthy();
    expect(screen.getByText(/Non-determination safeguard/i)).toBeTruthy();

    // Enter private observation & failed lookup confidence
    const notesBox = screen.getByLabelText(/Private case notes/i, { selector: 'textarea' });
    fireEvent.change(notesBox, {
      target: { value: FIXTURE_SAFE_DRAFT.notes },
    });
    fireEvent.change(screen.getByLabelText('Source comparison / confidence label'), {
      target: { value: 'lookup_failed' },
    });
    expect(screen.getByText(/failed or ambiguous lookup never establishes/i)).toBeTruthy();

    // Check category-specific checklists update safely
    fireEvent.change(screen.getByLabelText('Groundwater service category'), {
      target: { value: 'renewal_expansion' },
    });
    expect(screen.getByText(/current NOC validity end date/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Groundwater service category'), {
      target: { value: 'new_borewell_noc' },
    });

    // Switch languages offline without losing private notes
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByDisplayValue(FIXTURE_SAFE_DRAFT.notes)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'தமிழ்' }));
    expect(screen.getByDisplayValue(FIXTURE_SAFE_DRAFT.notes)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'English' }));

    // Offline disables submission
    const consentBox = screen.getByLabelText(/Share only groundwater unit ID/i);
    const submitBtn = screen.getByRole('button', { name: 'Request human review' });
    fireEvent.click(consentBox);
    expect(submitBtn.disabled).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();

    // Reconnect and test 409 duplicate, 204 success, and network failure without auto-retry
    rerender(<GroundwaterCompliance offline={false} />);
    fireEvent.click(submitBtn);
    await screen.findByText(/already recorded/i);

    fireEvent.click(consentBox);
    fireEvent.click(submitBtn);
    await screen.findByText(/Queued for human review only/i);
    const reqInit = fetcher.mock.calls[1][1];
    expect(reqInit.credentials).toBe('omit');
    expect(JSON.parse(reqInit.body)).toEqual(FIXTURE_VALID_REVIEW_PAYLOAD);

    fireEvent.click(consentBox);
    fireEvent.click(submitBtn);
    await screen.findByText(/No automatic retry/i);
    expect(screen.getByDisplayValue(FIXTURE_SAFE_DRAFT.notes)).toBeTruthy();
  });

  it('renders conflicting-source alert for Pune CGWA, unsupported category warning on South Delhi, and failed-lookup alert for unlisted district', () => {
    render(<GroundwaterCompliance />);
    fireEvent.change(screen.getByLabelText('State / Union Territory'), {
      target: { value: 'Maharashtra' },
    });
    fireEvent.change(screen.getByLabelText('District'), {
      target: { value: 'Pune' },
    });
    fireEvent.click(screen.getByRole('button', { name: FIXTURE_CONFLICT_RECORD.name }));
    expect(screen.getByText(/Conflicting or amended official sources/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('State / Union Territory'), {
      target: { value: 'Delhi' },
    });
    fireEvent.change(screen.getByLabelText('District'), {
      target: { value: 'South Delhi' },
    });
    fireEvent.click(screen.getByRole('button', { name: /South Delhi/i }));
    fireEvent.change(screen.getByLabelText('Groundwater service category'), {
      target: { value: 'telemetry_compliance' },
    });
    expect(screen.getByText(/not confirmed in the curated summary/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('District'), {
      target: { value: '__unlisted__' },
    });
    expect(screen.getByText(/Lookup returned no verified record/i)).toBeTruthy();
  });

  it('allows Clerk admin moderators to load and decide pending reviews without altering public records', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 'ka-bengaluru-urban-notified_1_new_borewell_noc_location',
              recordId: FIXTURE_BASE_RECORD.id,
              revision: 1,
              category: 'new_borewell_noc',
              reason: 'location',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({ status: 204 });
    vi.stubGlobal('fetch', fetcher);

    const auth = {
      user: { id: 'admin-1', isClerk: true, role: 'admin' },
      getSessionToken: async () => 'tok-admin',
    };
    render(<ReviewQueue auth={auth} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load pending groundwater checks' }));
    await screen.findByText(/1 pending groundwater source review/i);

    fireEvent.click(screen.getByRole('button', { name: 'needs-correction' }));
    await screen.findByText(/Public groundwater rules remain unchanged/i);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
