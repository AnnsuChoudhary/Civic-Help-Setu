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

describe('Civic Help Setu routes, navigation & service record regression (#4351)', () => {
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

  it('registers new utility meter evidence routes alongside existing core routes', () => {
    for (const expected of [
      '/',
      '/services',
      '/eligibility',
      '/track',
      '/water-tanker',
      '/electricity-consumer-workspace',
      '/utility-meter-evidence',
      '/meter-bill-correction',
      '/estimated-bill-evidence',
    ]) {
      expect(ROUTE_PATTERNS).toContain(expected);
      expect(routeOf(expected)).toBe(expected);
    }

    expect(resolveRouteMetadata('/utility-meter-evidence').title).toContain('Utility Meter Reading');
    expect(resolveRouteMetadata('/services').title).toBe('Service Directory | Civic Help Setu');
  });

  it('includes the new feature in Navbar drawer while preserving all core links', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/utility-meter-evidence']}>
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

    expect(html).toContain('href="/utility-meter-evidence"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/services"');
    expect(html).toContain('href="/eligibility"');
  });

  it('wires App.jsx and API dispatcher routes without disturbing existing entries', () => {
    const appSource = readFileSync(path.resolve('src/App.jsx'), 'utf8');
    expect(appSource).toContain('UtilityMeterEvidenceWorkspace');
    expect(appSource).toContain('path="/utility-meter-evidence"');
    expect(appSource).toContain('path="/water-meter-dispute"');

    const apiSource = readFileSync(path.resolve('api/[...path].js'), 'utf8');
    expect(apiSource).toContain('"utility-meter-evidence"');
    expect(apiSource).toContain('"water-meter-dispute"');
  });

  it('registers storage allowlist, RBAC permissions, multilingual dictionaries, and preserves MOCK_SERVICES', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_utility_meter_evidence_v1']).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST['chs_utility_meter_evidence_v1'].consentRequired).toBe(true);

    expect(PERMISSIONS['utilityMeterEvidence.review'].roles).toEqual(['admin']);
    expect(PERMISSIONS['utilityMeterEvidence.audit'].roles).toEqual(['admin']);

    for (const lang of ['en', 'hi', 'bn', 'ta']) {
      expect(DICTIONARIES[lang].nav.utilityMeterEvidence).toBeTruthy();
      expect(DICTIONARIES[lang].utilityMeter.title).toBeTruthy();
    }

    expect(Array.isArray(MOCK_SERVICES)).toBe(true);
    expect(MOCK_SERVICES.length).toBeGreaterThan(20);
    expect(MOCK_SERVICES.some((s) => s.id === 'birth-certificate')).toBe(true);
  });
});
