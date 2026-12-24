import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROUTE_PATTERNS, routeOf } from '../src/utils/diagnostics.js';
import { resolveRouteMetadata } from '../src/components/RouteMetadata.jsx';
import { STORAGE_INVENTORY_ALLOWLIST } from '../src/services/sensitiveStorageGuardService.js';
import { PERMISSIONS } from '../src/services/accessControl.js';
import { DICTIONARIES } from '../src/utils/translationCoverage.js';
import { MOCK_SERVICES } from '../src/data/services.js';
import Navbar from '../src/components/Navbar.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { NetworkProvider } from '../src/context/NetworkContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
  AuthProvider: ({ children }) => children,
}));

describe('Civic Help Setu routes, navigation & service record regression (#4347)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
    });
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );
  });

  it('registers new community hall dispute assistant routes while preserving existing directory & core routes', () => {
    for (const expected of [
      '/',
      '/services',
      '/eligibility',
      '/track',
      '/community-facilities',
      '/facility-directory',
      '/community-hall-dispute-assistant',
      '/community-hall-booking-rules',
      '/hall-fee-cancellation-dispute',
    ]) {
      expect(ROUTE_PATTERNS).toContain(expected);
      expect(routeOf(expected)).toBe(expected);
    }

    expect(resolveRouteMetadata('/community-hall-dispute-assistant').title).toContain('Community Hall');
    expect(resolveRouteMetadata('/services').title).toBe('Service Directory | Civic Help Setu');
  });

  it('includes the new feature in Navbar while preserving existing community facilities and core links', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/community-hall-dispute-assistant']}>
        <ToastProvider>
          <ThemeProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Navbar initialOpen />
              </LanguageProvider>
            </NetworkProvider>
          </ThemeProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(html).toContain('href="/community-hall-dispute-assistant"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/community-facilities"');
    expect(html).toContain('href="/services"');
    expect(html).toContain('href="/eligibility"');
  });

  it('wires App.jsx, Services.jsx, and API dispatcher routes without disturbing existing entries', () => {
    const appSource = readFileSync(path.resolve('src/App.jsx'), 'utf8');
    expect(appSource).toContain('CommunityHallDisputeWorkspace');
    expect(appSource).toContain('path="/community-hall-dispute-assistant"');
    expect(appSource).toContain('path="/community-facilities"');
    expect(appSource).toContain('path="/facility-directory"');

    const servicesSource = readFileSync(path.resolve('src/pages/Services.jsx'), 'utf8');
    expect(servicesSource).toContain('to="/community-hall-dispute-assistant"');

    const apiSource = readFileSync(path.resolve('api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"community-hall-dispute"');
    expect(apiSource).toContain('"community-facility-corrections"');
  });

  it('registers storage allowlist, RBAC permissions, multilingual dictionaries, and preserves MOCK_SERVICES', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_community_hall_dispute_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_community_hall_dispute_v1'].consentRequired).toBe(true);

    expect(PERMISSIONS['communityHallDispute.review'].roles).toEqual(['admin']);
    expect(PERMISSIONS['communityHallDispute.audit'].roles).toEqual(['admin']);

    for (const lang of ['en', 'hi', 'bn', 'ta']) {
      expect(DICTIONARIES[lang].nav.communityHallDispute).toBeTruthy();
      expect(DICTIONARIES[lang].communityHallDispute.title).toBeTruthy();
    }

    expect(Array.isArray(MOCK_SERVICES)).toBe(true);
    expect(MOCK_SERVICES.length).toBeGreaterThan(20);
    expect(MOCK_SERVICES.some((s) => s.id === 'birth-certificate')).toBe(true);
  });
});
