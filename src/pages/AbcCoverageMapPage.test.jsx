import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import AbcCoverageMapPage from './AbcCoverageMapPage.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { setCurrentActor } from '../services/accessControl.js';

function renderHtml(props = {}, withLanguageProvider = false) {
  const page = <AbcCoverageMapPage referenceDate="2026-12-27" {...props} />;
  return renderToStaticMarkup(
    <MemoryRouter>
      {withLanguageProvider ? <LanguageProvider>{page}</LanguageProvider> : page}
    </MemoryRouter>
  );
}

beforeEach(() => {
  setCurrentActor(null);
});

afterEach(() => {
  setCurrentActor(null);
});

describe('AbcCoverageMapPage', () => {
  it('renders independent disclaimer, schematic map, jurisdiction groups, status badges, and related links', () => {
    const html = renderHtml();

    expect(html).toContain('Municipal Animal Birth Control Programme Coverage &amp; Sterilization Transparency Map');
    expect(html).toContain('independent civic-information platform');
    expect(html).toContain('Aggregate Coverage Schematic Map');
    expect(html).toContain('National / Central');
    expect(html).toContain('State / UT');
    expect(html).toContain('District');
    expect(html).toContain('Municipal / ULB');
    expect(html).toContain('Agency / Board');
    expect(html).toContain('Verified source');
    expect(html).toContain('Stale — re-verify');
    expect(html).toContain('Conflicting info');
    expect(html).toContain('Incomplete disclosure');
    expect(html).toContain('Source unavailable');
    expect(html).toContain('Superseded');
    expect(html).toContain('General guidance');
    expect(html).toContain('/stray-animal-workspace');
    expect(html).toContain('/municipal-animal-birth-control-directory');
    expect(html).toContain('/animal-birth-control-schedule');
    expect(html).toContain('/municipal-animal-birth-control-transparency-register');
  });

  it('renders accessible skip link, live region, tablist, and tabpanel semantics', () => {
    const html = renderHtml();

    expect(html).toContain('chs-abc-skip-link');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-controls="abc-panel-map"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('aria-labelledby="abc-tab-map"');
    expect(html).toContain('Low-bandwidth mode');
  });

  it('renders loading and error/retry states cleanly', () => {
    const loadingHtml = renderHtml({ initialViewState: 'loading' });
    expect(loadingHtml).toContain('Loading transparency map');

    const errorHtml = renderHtml({ initialViewState: 'error' });
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Could not refresh transparency map data');
    expect(errorHtml).toContain('Retry loading catalog');
  });

  it('renders Contractors & Coverage tab separating planned targets from reported totals', () => {
    const html = renderHtml({ initialTab: 'contractors' });

    expect(html).toContain('Published Contractor / AWO Disclosures');
    expect(html).toContain('Aggregate Sterilization Coverage Disclosures');
    expect(html).toContain('Planned Target');
    expect(html).toContain('Reported Completed');
    expect(html).toContain('Unavailable');
  });

  it('renders Guided Workflow tab with plain-language steps, required-vs-optional checklist, and complaint channels', () => {
    const html = renderHtml({ initialTab: 'journey' });

    expect(html).toContain('Guided resident transparency workflow');
    expect(html).toContain('Required vs optional evidence checklist');
    expect(html).toContain('Required check');
    expect(html).toContain('Optional check');
    expect(html).toContain('<progress');
    expect(html).toContain('Required: 0/4 (0%)');
    expect(html).toContain('Jurisdiction-separated official complaint channels');
  });

  it('renders Private Notes tab separating user-entered notes from official status with consent controls', () => {
    const html = renderHtml({ initialTab: 'notes' });

    expect(html).toContain('USER-ENTERED NOTE — NOT OFFICIAL STATUS');
    expect(html).toContain('Allow local draft saving');
    expect(html).toContain('Clear draft');
    expect(html).toContain('GPS coordinates');
  });

  it('renders Glossary & Print tab with plain-language official terms and print/export controls', () => {
    const html = renderHtml({ initialTab: 'summary' });

    expect(html).toContain('Printable preparation summary');
    expect(html).toContain('Export redacted JSON');
    expect(html).toContain('ABC Rules, 2023');
    expect(html).toContain('AWBI');
    expect(html).toContain('CNVR');
    expect(html).toContain('Ear-Notch (V-Notch)');
  });

  it('renders Review & Audit tab with read-only citizen badge and admin reviewer view', () => {
    const citizenHtml = renderHtml({ initialTab: 'review' });
    expect(citizenHtml).toContain('Read-only citizen view');
    expect(citizenHtml).toContain('Restricted to admin audit role');

    setCurrentActor({ id: 'admin-1', role: 'admin', username: 'Reviewer' });
    const adminHtml = renderHtml({ initialTab: 'review' });
    expect(adminHtml).toContain('Admin reviewer active');
    expect(adminHtml).toContain('Authorized');
  });

  it('renders localized strings when wrapped in LanguageProvider', () => {
    const html = renderHtml({}, true);
    expect(html).toContain('1. Map &amp; Locations');
    expect(html).toContain('6. Review &amp; Audit');
  });
});
