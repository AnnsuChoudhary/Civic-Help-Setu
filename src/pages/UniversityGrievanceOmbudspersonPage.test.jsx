// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import UniversityGrievanceOmbudspersonPage from './UniversityGrievanceOmbudspersonPage.jsx';
import StudentGrievanceReviewQueue from '../components/admin/StudentGrievanceReviewQueue.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../services/sensitiveStorageGuardService.js';
import { UNIVERSITY_GRIEVANCE_STORAGE_KEY } from '../features/3834-university-student-grievance-ombudsperson/ombudspersonStorage.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('UniversityGrievanceOmbudspersonPage (#3834)', () => {
  it('registers all tracker routes in App.jsx and ROUTE_PATTERNS and allowlists storage key', () => {
    const appSource = readFileSync(join(process.cwd(), 'src', 'App.jsx'), 'utf8');
    const expectedRoutes = [
      '/university-grievance-ombudsperson',
      '/student-grievance-tracker',
      '/services/university-grievance-ombudsperson',
    ];

    for (const route of expectedRoutes) {
      expect(ROUTE_PATTERNS).toContain(route);
      expect(appSource).toContain(`path="${route}"`);
    }

    const storageDef = STORAGE_INVENTORY_ALLOWLIST[UNIVERSITY_GRIEVANCE_STORAGE_KEY];
    expect(storageDef).toBeTruthy();
    expect(storageDef.consentRequired).toBe(true);
    expect(storageDef.storageType).toBe('localStorage');
  });

  it('renders accessible main landmark and offline/low-bandwidth indicator', () => {
    render(<UniversityGrievanceOmbudspersonPage offline={true} />);
    const main = screen.getByRole('main', {
      name: /Public University Student Grievance Ombudsperson Escalation Tracker/i,
    });
    expect(main).toBeTruthy();
    expect(screen.getByText(/Offline \/ low-bandwidth mode active/i)).toBeTruthy();
  });

  it('renders admin human verification queue only for Clerk admins and records audit decisions', async () => {
    const { container } = render(
      <StudentGrievanceReviewQueue auth={{ user: { isClerk: true, role: 'citizen' } }} />
    );
    expect(container.textContent).toBe('');

    const fetchMock = vi.fn(async (_url, opts = {}) => {
      if (opts.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            item: {
              id: 'UGR-1001-ABCD',
              status: 'approved',
              jurisdictionLabel: 'Maharashtra',
              schemeYear: '2026-27',
              authorityId: 'maharashtra-hed-ombudsperson',
              category: 'ombudsperson_not_appointed_or_stale',
              details: 'Ombudsperson office notice requires updated circular link.',
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          items: [
            {
              id: 'UGR-1001-ABCD',
              status: 'pending_review',
              jurisdictionLabel: 'Maharashtra',
              schemeYear: '2026-27',
              authorityId: 'maharashtra-hed-ombudsperson',
              category: 'ombudsperson_not_appointed_or_stale',
              details: 'Ombudsperson office notice requires updated circular link.',
              officialSourceUrl: 'https://grievances.maharashtra.gov.in/',
            },
          ],
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <StudentGrievanceReviewQueue
        auth={{
          user: { isClerk: true, role: 'admin' },
          getSessionToken: async () => 'tok_admin',
        }}
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Load Pending Student Grievance Reports/i })
    );
    expect(
      await screen.findByText(/1 university grievance report\(s\) loaded for human verification/i)
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Reviewer Rationale/i), {
      target: { value: 'Verified updated Maharashtra university circular.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Mark approved/i }));
    expect(
      await screen.findByText(/Decision "approved" recorded in auditable correction history/i)
    ).toBeTruthy();
  });
});
