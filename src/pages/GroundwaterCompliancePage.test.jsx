// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import GroundwaterCompliancePage from './GroundwaterCompliancePage.jsx';
import { ROUTE_PATTERNS } from '../utils/diagnostics.js';
import Navbar from '../components/Navbar.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { NetworkProvider } from '../context/NetworkContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
  useOptionalAuth: () => null,
  AuthProvider: ({ children }) => children,
}));

afterEach(cleanup);

describe('GroundwaterCompliancePage (#3839)', () => {
  it('renders accessible main landmark and offline notice when offline', () => {
    render(<GroundwaterCompliancePage offline />);
    expect(
      screen.getByRole('main', { name: /Groundwater Extraction Permission and Borewell Compliance/i }),
    ).toBeTruthy();
    expect(screen.getByText(/Offline mode:/i)).toBeTruthy();
  });

  it('registers /groundwater-compliance and /borewell-compliance in App.jsx, ROUTE_PATTERNS, and Navbar', () => {
    const appSource = readFileSync(path.resolve('src/App.jsx'), 'utf8');
    expect(appSource).toContain('path="/groundwater-compliance"');
    expect(appSource).toContain('path="/borewell-compliance"');
    expect(ROUTE_PATTERNS).toContain('/groundwater-compliance');
    expect(ROUTE_PATTERNS).toContain('/borewell-compliance');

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
      })),
    );

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/borewell-compliance']}>
        <ToastProvider>
          <ThemeProvider>
            <NetworkProvider>
              <LanguageProvider>
                <Navbar initialOpen />
              </LanguageProvider>
            </NetworkProvider>
          </ThemeProvider>
        </ToastProvider>
      </MemoryRouter>,
    );
    expect(html).toContain('href="/groundwater-compliance"');
    expect(html).toContain('Groundwater &amp; Borewell Compliance');
    expect(html).toContain('aria-current="page"');
    vi.unstubAllGlobals();
  });
});
