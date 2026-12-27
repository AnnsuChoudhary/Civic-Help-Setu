import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import CommunityPondEncroachmentPage from './CommunityPondEncroachmentPage.jsx';
import { setCurrentActor } from '../services/accessControl.js';

function renderStatic(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <CommunityPondEncroachmentPage {...props} />
    </MemoryRouter>
  );
}

beforeEach(() => setCurrentActor(null));
afterEach(() => setCurrentActor(null));

describe('CommunityPondEncroachmentPage', () => {
  it('renders independent disclaimer, jurisdiction boundaries, origin badges, workflow steps, and related workspace links', () => {
    const html = renderStatic();
    expect(html).toContain('Community Pond Encroachment Complaint Evidence');
    expect(html).toContain('not a government authority');
    expect(html).toContain('National / Central');
    expect(html).toContain('State / UT');
    expect(html).toContain('District');
    expect(html).toContain('Municipal / Local Body');
    expect(html).toContain('Agency / Statutory Board');
    expect(html).toContain('Official public record (source-linked)');
    expect(html).toContain('User-entered observation (NOT official status)');
    expect(html).toContain('Step 1');
    expect(html).toContain('Step 6');
    expect(html).toContain('/waterbody-restoration');
    expect(html).toContain('/waterbody-safety-directory');
    expect(html).toContain('/rti-draft');
  });

  it('supports loading, empty, error, and offline states cleanly', () => {
    expect(renderStatic({ initialViewState: 'loading' })).toContain('Loading public pond records');
    expect(renderStatic({ initialViewState: 'empty', initialRecords: [] })).toContain('No Public Records Registered');
    expect(renderStatic({ initialViewState: 'error' })).toContain('Unable to load public pond records');
    expect(renderStatic({ initialOffline: true })).toContain('Offline mode:');
  });

  it('exposes skip link, ARIA tablist/tabpanel semantics, and consent-gated storage checkbox', () => {
    const html = renderStatic();
    expect(html).toContain('Skip to community pond evidence workspace');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('Allow local browser draft storage');
  });
});
