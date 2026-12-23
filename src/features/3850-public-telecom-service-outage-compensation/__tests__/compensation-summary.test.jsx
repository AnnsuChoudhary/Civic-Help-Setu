// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { CompensationSummary } from '../components/compensation-summary/CompensationSummary.jsx';
import {
  CompensationStatus,
  ClaimType,
  ServiceType,
} from '../data/models/telecom-models.js';

vi.stableGlobal('Date', class MockDate {
  constructor(value) {
    if (!(value instanceof Date)) {
      value = new Date(value);
    }
    this._date = new Date(value);
  }
  getTime() { return this._date.getTime(); }
  getFullYear() { return this._date.getFullYear(); }
  getMonth() { return this._date.getMonth(); }
  getDate() { return this._date.getDate(); }
  toISOString() { return this._date.toISOString(); }
  toString() { return this._date.toString(); }
  static now() { return new Date('2026-12-23T10:00:00Z').getTime(); }
  parse(input) { return new Date(input).getTime(); }
});

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
    trans: { default: {} },
    use: vi.fn,
  }),
}));

function renderCompensationSummary(overrides = {}) {
  const defaultProps = {
    claim: {
      id: 'claim_001',
      claimType: ClaimType.SERVICE_INTERRUPTION,
      claimedAmount: 500,
      status: CompensationStatus.PENDING,
      eligibility: 'eligible',
      assessedAmount: 500,
      approvalDate: null,
      paymentDate: null,
      rejectionReason: null,
      lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
    },
    outage: {
      serviceType: ServiceType.BROADBAND,
      severity: 'high',
      description: 'Broadband internet outage lasting 36 hours',
      reportedAt: '2025-12-10T09:00:00Z',
    },
    sources: [
      {
        id: 'src_001',
        title: 'TRAI Broadband Compensation Guidelines',
        type: 'circular',
        lastVerified: new Date('2025-10-20T00:00:00Z').toISOString(),
        canonicalUrl: 'https://trai.gov.in/guidelines',
      },
    ],
    error: undefined,
    canAct: true,
    onAction: () => {},
  };

  const props = { ...defaultProps, ...overrides };

  const root = document.createElement('div');
  root.setAttribute('id', 'root');
  document.body.appendChild(root);

  const r = createRoot(root);
  r.render(
    <MemoryRouter>
      <CompensationSummary {...props} />
    </MemoryRouter>
  );

  return { r, root, getByText: (text) => root.querySelector(`*[innerText*="${text}"]`) };
}

describe('CompensationSummary Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it 'renders with pending claim status', () => {
    const { getByText } = renderCompensationSummary();
    const statusLabel = getByText('Claim Status:');
    expect(statusLabel).toBeTruthy();
  });

  it 'renders claimed amount', () => {
    const { getByText } = renderCompensationSummary();
    const amount = getByText('500');
    expect(amount).toBeTruthy();
  });

  it 'renders eligibility status', () => {
    const { getByText } = renderCompensationSummary();
    const eligibility = getByText('Eligible');
    expect(eligibility).toBeTruthy();
  };

  it 'renders last reviewed date', () => {
    const { getByText } = renderCompensationSummary();
    const lastReviewed = getByText('Last Reviewed:');
    expect(lastReviewed).toBeTruthy();
  });

  it 'renders source verification status', () => {
    const { getByText } = renderCompensationSummary();
    const sourceVerification = getByText('Source verification:');
    expect(sourceVerification).toBeTruthy();
  });

  it 'renders source fresh status', () => {
    const { getByText } = renderCompensationSummary();
    const sourceFresh = getByText('Source is current and verified');
    expect(sourceFresh).toBeTruthy();
  });

  it 'renders stale warning for stale sources', () => {
    const { getByText } = renderCompensationSummary({
      sources: [
        {
          id: 'src_stale',
          title: 'Stale Source',
          type: 'circular',
          lastVerified: '2023-01-01T00:00:00Z', // Very old
          canonicalUrl: null,
        },
      ],
    });
    const staleWarning = getByText('Source has not been verified recently');
    expect(staleWarning).toBeTruthy();
  });

  it 'renders no sources available message', () => {
    const { getByText } = renderCompensationSummary({
      sources: [],
    });
    const noSources = getByText('No official sources available');
    expect(noSources).toBeTruthy();
  });

  it 'renders service type', () => {
    const { getByText } = renderCompensationSummary();
    const serviceType = getByText('Broadband Internet');
    expect(serviceType).toBeTruthy();
  });

  it 'renders outage duration', () => {
    const { getByText } = renderCompensationSummary();
    const outageDuration = getByText('Broadband internet outage');
    expect(outageDuration).toBeTruthy();
  });

  it 'renders compensation rates', () => {
    const { getByText } = renderCompensationSummary();
    const compensationRates = getByText('Compensation Rates');
    expect(compensationRates).toBeTruthy();
  });

  it 'renders approval date when available', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.PENDING,
          eligibility: 'eligible',
          assessedAmount: 500,
          approvalDate: new Date('2025-12-20T10:00:00Z').toISOString(),
          paymentDate: null,
          rejectionReason: null,
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const approvalDate = getByText('Approval Date:');
    expect(approvalDate).toBeTruthy();
  });

  it 'renders payment date when available', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.PAID,
          eligibility: 'eligible',
          assessedAmount: 500,
          approvalDate: new Date('2025-12-20T10:00:00Z').toISOString(),
          paymentDate: new Date('2025-12-22T10:00:00Z').toISOString(),
          rejectionReason: null,
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const paymentDate = getByText('Payment Date:');
    expect(paymentDate).toBeTruthy();
  });

  it 'renders rejection reason when applicable', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.REJECTED,
          eligibility: 'ineligible',
          assessedAmount: null,
          approvalDate: null,
          paymentDate: null,
          rejectionReason: 'Outage duration below threshold',
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const rejectionReason = getByText('Rejection Reason:');
    expect(rejectionReason).toBeTruthy();
  });

  it 'renders action buttons when canAct is true', () => {
    const { r } = renderCompensationSummary();
    const actionButtons = r.container.querySelectorAll('.compensation-summary-action-btn');
    expect(actionButtons.length).toBe(3); // reopen, appeal, withdraw
  });

  it 'renders error state', () => {
    const { getByText } = renderCompensationSummary({
      error: {
        code: 'offline',
        message: 'Network error',
        recoverable: true,
      },
    });
    const errorTitle = getByText('An error occurred');
    expect(errorTitle).toBeTruthy();
  });

  it 'renders no claim filed state', () => {
    const { getByText } = renderCompensationSummary({
      claim: {},
    });
    const noClaim = getByText('No compensation claim has been filed.');
    expect(noClaim).toBeTruthy();
  });

  it 'has proper ARIA roledescription', () => {
    const { root } = renderCompensationSummary();
    const summary = root.querySelector('.compensation-summary');
    expect(summary).toBeTruthy();
    expect(summary.getAttribute('aria-roledescription')).toBe('telecom-outage-compensation-guidance');
  });

  it 'renders status badge with correct label', () => {
    const { getByText } = renderCompensationSummary();
    const statusBadge = getByText('Pending');
    expect(statusBadge).toBeTruthy();
  });

  it 'renders compensation summary with approved status', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.APPROVED,
          eligibility: 'eligible',
          assessedAmount: 500,
          approvalDate: new Date('2025-12-20T10:00:00Z').toISOString(),
          paymentDate: null,
          rejectionReason: null,
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const statusLabel = getByText('Approved');
    expect(statusLabel).toBeTruthy();
  });

  it 'renders compensation summary with paid status', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.PAID,
          eligibility: 'eligible',
          assessedAmount: 500,
          approvalDate: new Date('2025-12-20T10:00:00Z').toISOString(),
          paymentDate: new Date('2025-12-22T10:00:00Z').toISOString(),
          rejectionReason: null,
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const statusLabel = getByText('Paid');
    expect(statusLabel).toBeTruthy();
  });

  it 'renders compensation summary with rejected status', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.REJECTED,
          eligibility: 'ineligible',
          assessedAmount: null,
          approvalDate: null,
          paymentDate: null,
          rejectionReason: 'Outage duration below threshold',
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const statusLabel = getByText('Rejected');
    expect(statusLabel).toBeTruthy();
  });

  it 'renders disputed status', () => {
    const { getByText } = renderCompensationSummary({
      claim: {
        ...{
          id: 'claim_001',
          claimType: ClaimType.SERVICE_INTERRUPTION,
          claimedAmount: 500,
          status: CompensationStatus.DISPUTED,
          eligibility: 'pending',
          assessedAmount: 250,
          approvalDate: null,
          paymentDate: null,
          rejectionReason: null,
          lastReviewed: new Date('2025-12-15T10:00:00Z').toISOString(),
        },
        ...(overrides.claim || {}),
      },
    });
    const statusLabel = getByText('Disputed');
    expect(statusLabel).toBeTruthy();
  });

  it 'does not render action buttons when canAct is false', () => {
    const { r } = renderCompensationSummary({ canAct: false });
    const actionButtons = r.container.querySelectorAll('.compensation-summary-action-btn');
    expect(actionButtons.length).toBe(0);
  });

  it 'renders compensation summary with all statuses', () => {
    // Test all compensation statuses
    const statuses = [
      CompensationStatus.NOT_CLAIMED,
      CompensationStatus.PENDING,
      CompensationStatus.APPROVED,
      CompensationStatus.REJECTED,
      CompensationStatus.PAID,
      CompensationStatus.DISPUTED,
    ];
    
    for (const status of statuses) {
      const { getByText } = renderCompensationSummary({
        claim: {
          ...{
            id: 'claim_001',
            claimedAmount: 500,
            status,
            eligibility: 'eligible',
            assessedAmount: 500,
            lastReviewed: new Date().toISOString(),
          },
          ...(overrides.claim || {}),
        },
      });
      const statusText = getByText(status);
      expect(statusText).toBeTruthy();
    }
  });
});