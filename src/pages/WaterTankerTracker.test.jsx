import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import WaterTankerTracker from './WaterTankerTracker';
import WaterTankerAuthorityCard from '../components/waterTanker/WaterTankerAuthorityCard';
import WaterTankerRequestModal from '../components/waterTanker/WaterTankerRequestModal';
import WaterTankerEscalationModal from '../components/waterTanker/WaterTankerEscalationModal';
import WaterTankerChecklistModal from '../components/waterTanker/WaterTankerChecklistModal';
import WaterTankerReportModal from '../components/waterTanker/WaterTankerReportModal';
import WaterTankerEmptyState from '../components/waterTanker/WaterTankerEmptyState';
import WaterTankerErrorState from '../components/waterTanker/WaterTankerErrorState';
import { ToastProvider } from '../context/ToastContext';
import { VERIFIED_WATER_TANKER_AUTHORITIES } from '../data/waterTankerAuthorities';
import { filterWaterAuthorities } from '../services/waterTankerService';

describe('WaterTankerTracker & Components (#724, #4311)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
    });
  });

  const renderTracker = () => {
    return renderToStaticMarkup(
      <MemoryRouter>
        <ToastProvider>
          <WaterTankerTracker />
        </ToastProvider>
      </MemoryRouter>
    );
  };

  it('renders tracker header, safeguards, accessible tabs, and authority cards', () => {
    const html = renderTracker();

    expect(html).toContain('Municipal Water-Tanker Allocation &amp; Delivery Transparency Tracker');
    expect(html).toContain('Source-Linked Records');
    expect(html).toContain('Safeguards &amp; Boundaries');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Authorities &amp; Schedules');
    expect(html).toContain('Interruption Notices &amp; Transparency Board');
    expect(html).toContain('Ward-Level Transparency');
    expect(html).toContain('Workflow &amp; Authority Map');
    expect(html).toContain('Delhi Jal Board');
    expect(html).toContain('Bangalore Water Supply and Sewerage Board');
    expect(html).toContain('does not imply eligibility');
  });

  it('isolates jurisdictions when filtering without cross-city leakage', () => {
    const delhi = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { city: 'Delhi' });
    expect(delhi.length).toBeGreaterThanOrEqual(1);
    delhi.forEach((a) => expect(a.city).toBe('Delhi'));

    const bengaluru = filterWaterAuthorities(VERIFIED_WATER_TANKER_AUTHORITIES, { city: 'Bengaluru' });
    expect(bengaluru.length).toBeGreaterThanOrEqual(1);
    bengaluru.forEach((a) => expect(a.city).toBe('Bengaluru'));

    const delhiIds = new Set(delhi.map((d) => d.id));
    bengaluru.forEach((b) => {
      expect(delhiIds.has(b.id)).toBe(false);
    });
  });

  it('renders authority card with provenance, separated sections, schedule status, and external link indicators', () => {
    const sampleAuth = VERIFIED_WATER_TANKER_AUTHORITIES[0];
    const html = renderToStaticMarkup(
      <WaterTankerAuthorityCard
        authority={sampleAuth}
        matchInfo={{
          matchedFields: ['id'],
          explanation: 'Matched in: Record ID. Match indicates topical relevance only — not eligibility.',
        }}
        onLogRequest={() => {}}
        onOpenChecklist={() => {}}
        onOpenEscalation={() => {}}
        onOpenReport={() => {}}
      />
    );

    expect(html).toContain('Delhi Jal Board (DJB) - Central Division');
    expect(html).toContain('Published Tanker Schedule');
    expect(html).toContain('Explanatory Citizen Tip (Not an Official Requirement)');
    expect(html).toContain('Maintainer Note:');
    expect(html).toContain('Source Title:');
    expect(html).toContain('Jurisdiction:');
    expect(html).toContain('Effective:');
    expect(html).toContain('Issuing Authority:');
    expect(html).toContain('leaves Civic Help Setu');
    expect(html).toContain('not eligibility');
    expect(html).toContain('Report Observation');
  });

  it('renders empty and error states cleanly', () => {
    const emptyHtml = renderToStaticMarkup(
      <WaterTankerEmptyState onResetFilters={() => {}} />
    );
    expect(emptyHtml).toContain('No Municipal Water Authorities Match Your Filters');
    expect(emptyHtml).toContain('Reset All Filters');

    const errorHtml = renderToStaticMarkup(
      <WaterTankerErrorState error={new Error('Data feed connection timeout')} onRetry={() => {}} />
    );
    expect(errorHtml).toContain('Unable to Load Water Authority Records');
    expect(errorHtml).toContain('Data feed connection timeout');
  });

  it('renders request logging modal with zero-PII protected banner', () => {
    const sampleAuth = VERIFIED_WATER_TANKER_AUTHORITIES[0];
    const html = renderToStaticMarkup(
      <ToastProvider>
        <WaterTankerRequestModal
          isOpen={true}
          onClose={() => {}}
          authority={sampleAuth}
        />
      </ToastProvider>
    );

    expect(html).toContain('Personal Water-Tanker Request Log');
    expect(html).toContain('Local Privacy Protected');
    expect(html).toContain('Log New Request');
  });

  it('renders escalation modal with editable summary, mandatory review checkbox, and external portal link', () => {
    const sampleAuth = VERIFIED_WATER_TANKER_AUTHORITIES[0];
    const html = renderToStaticMarkup(
      <WaterTankerEscalationModal
        isOpen={true}
        onClose={() => {}}
        authority={sampleAuth}
      />
    );

    expect(html).toContain('Non-Delivery Escalation &amp; Representation');
    expect(html).toContain('Editable Representation Summary');
    expect(html).toContain('confirm-review-before-share');
    expect(html).toContain('leaves Civic Help Setu');
    expect(html).toContain('Zero-PII Compliant');
    expect(html).toContain('disabled=""');
  });

  it('renders checklist modal with account-free export controls and progressbar role', () => {
    const sampleAuth = VERIFIED_WATER_TANKER_AUTHORITIES[0];
    const html = renderToStaticMarkup(
      <ToastProvider>
        <WaterTankerChecklistModal
          isOpen={true}
          onClose={() => {}}
          authority={sampleAuth}
        />
      </ToastProvider>
    );

    expect(html).toContain('Delivery Readiness Checklist');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('Download Checklist (.txt)');
    expect(html).toContain('Copy with Source Context');
    expect(html).toContain('Delete Saved Checklist Data');
  });

  it('renders observation report modal with privacy disclosure and private evidence upload', () => {
    const sampleAuth = VERIFIED_WATER_TANKER_AUTHORITIES[0];
    const html = renderToStaticMarkup(
      <ToastProvider>
        <WaterTankerReportModal
          isOpen={true}
          onClose={() => {}}
          authority={sampleAuth}
        />
      </ToastProvider>
    );

    expect(html).toContain('Report Observation or Request Correction');
    expect(html).toContain('Zero-PII &amp; Neutrality Policy');
    expect(html).toContain('Optional Private Evidence Photo');
    expect(html).toContain('Missed / Undelivered Scheduled Tanker');
    expect(html).toContain('Submit Observation for Review');
  });

  it('renders integrated Interruption Notices & Transparency Board when initialTab is board', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ToastProvider>
          <WaterTankerTracker initialTab="board" />
        </ToastProvider>
      </MemoryRouter>
    );
    expect(html).toContain('Public Water Supply Interruption Notice &amp; Tanker Allocation Transparency Board');
    expect(html).toContain('2026-27');
  });
});

