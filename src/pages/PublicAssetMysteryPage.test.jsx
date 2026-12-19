// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import { NetworkProvider } from '../context/NetworkContext';
import { AuthProvider } from '../context/AuthContext';
import {
  PublicAssetMysteryIndex,
  PublicAssetMysteryScenario,
} from './PublicAssetMysteryPage.jsx';
import { findScenario, loadScenarios } from '../services/publicAssetMysteryService.js';
import { PUBLIC_ASSET_MYSTERY_STORAGE_KEY } from '../services/publicAssetMysteryStorage.js';
import LearnRoutes from '../learn/LearnRoutes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const scenarios = loadScenarios();
const hallScenario = findScenario('ward-community-hall-deed-split', scenarios);

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    _map: store,
  };
}

let root;
let host;

function renderWithProviders(node, initialEntries = ['/learn/public-asset-mystery']) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <NetworkProvider>
          <LanguageProvider>{node}</LanguageProvider>
        </NetworkProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

function mount(node, initialEntries = ['/learn/public-asset-mystery']) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(renderWithProviders(node, initialEntries)));
  return host;
}

beforeEach(() => {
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

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
});

const click = (el) => {
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

const btnByText = (text) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent.includes(text));

describe('Public Asset Ownership Mystery states (loading, empty, offline, error, unavailable)', () => {
  it('renders loading, empty, offline, and error states on the index view', () => {
    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<PublicAssetMysteryIndex scenarios={scenarios} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic public asset ownership mysteries');

    const emptyHtml = renderToStaticMarkup(
      renderWithProviders(<PublicAssetMysteryIndex scenarios={[]} storage={null} />)
    );
    expect(emptyHtml).toContain('No public asset mystery scenarios are currently available.');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <PublicAssetMysteryIndex scenarios={scenarios} isOnlineOverride={false} storage={null} />
      )
    );
    expect(offlineHtml).toContain('Offline Mode Active');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <PublicAssetMysteryIndex scenarios={scenarios} error="Catalog sync failed" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load public asset mysteries');
    expect(errorHtml).toContain('Catalog sync failed');
  });

  it('renders unavailable, loading, error, and offline states inside a scenario view', () => {
    const unavailableHtml = renderToStaticMarkup(
      renderWithProviders(<PublicAssetMysteryScenario scenario={null} storage={null} />)
    );
    expect(unavailableHtml).toContain('Mystery Unavailable');

    const loadingHtml = renderToStaticMarkup(
      renderWithProviders(<PublicAssetMysteryScenario scenario={hallScenario} isLoading storage={null} />)
    );
    expect(loadingHtml).toContain('Loading synthetic public asset mystery');

    const errorHtml = renderToStaticMarkup(
      renderWithProviders(
        <PublicAssetMysteryScenario scenario={hallScenario} error="Fixture load error" storage={null} />
      )
    );
    expect(errorHtml).toContain('Unable to load mystery scenario');
    expect(errorHtml).toContain('Fixture load error');

    const offlineHtml = renderToStaticMarkup(
      renderWithProviders(
        <PublicAssetMysteryScenario
          scenario={hallScenario}
          isOnlineOverride={false}
          storage={null}
        />
      )
    );
    expect(offlineHtml).toContain('Offline Mode:');
  });
});

describe('Public Asset Ownership Mystery end-to-end journey & accessibility (#3573)', () => {
  it('completes full multi-stage player journey with branching, hints, checklist, consent resume, and debrief', () => {
    const storage = makeMemoryStorage();
    mount(<PublicAssetMysteryScenario scenario={hallScenario} storage={storage} />);

    // Single h1 + landmark + notices + stale/unverified provenance warnings
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('main')).not.toBeNull();
    expect(host.textContent).toContain('Fictional training fixture only');
    expect(host.textContent).toContain('Never treat any score or scenario outcome as a legal determination');
    expect(host.textContent).toContain('Stale-Source Warning');
    expect(host.textContent).toContain('UNVERIFIED CONTENT');

    // No storage written before opt-in consent
    expect(storage.getItem(PUBLIC_ASSET_MYSTERY_STORAGE_KEY)).toBeNull();

    // Opt-in to local progress saving
    click(btnByText('Save Progress on This Device'));
    expect(storage.getItem(PUBLIC_ASSET_MYSTERY_STORAGE_KEY)).not.toBeNull();

    // Reveal hint on Stage 1
    click(btnByText('Reveal Hint'));
    expect(host.textContent).toContain('BLD-W14-CH-09 matches across the Building Card');

    // Pick suboptimal option -> routes to remediation stage
    const optA = host.querySelector('input[type="radio"][value="l1-s1-opt-a"]');
    click(optA);
    expect(host.textContent).toContain('Risky Recency Bias');
    click(btnByText('Continue to Next Stage'));
    expect(host.textContent).toContain('Remediation Check');

    // Complete remediation stage -> Stage 2
    click(host.querySelector('input[type="radio"][value="l1-rem-opt-a"]'));
    click(btnByText('Continue to Next Stage'));
    expect(host.textContent).toContain('Stage 2: Assess Custody & Handover Provenance');

    // Complete Stage 2 -> Stage 3
    click(host.querySelector('input[type="radio"][value="l1-s2-opt-b"]'));
    click(btnByText('Continue to Next Stage'));
    expect(host.textContent).toContain('Stage 3: Select Safe Corroborating Checks');

    // Stage 3: toggle checklist + unsafe guard checkboxes
    const checkboxes = [...host.querySelectorAll('input[type="checkbox"]')];
    expect(checkboxes).toHaveLength(5);
    checkboxes.forEach((cb) => click(cb));
    expect(host.textContent).toContain('3/3 official checks selected · 2/2 unsafe requests rejected');

    click(host.querySelector('input[type="radio"][value="l1-s3-opt-continue"]'));
    click(btnByText('Continue to Next Stage'));
    expect(host.textContent).toContain('Stage 4: Choose the Responsible Referral Action');

    // Stage 4 -> Final Debrief
    click(host.querySelector('input[type="radio"][value="l1-s4-opt-a"]'));
    click(btnByText('Complete & View Debrief'));
    expect(host.textContent).toContain('Reconciliation Debrief, Uncertainty & Responsible Referral');
    expect(host.textContent).toContain('Untimed Practice Complete');

    // Restart resets back to Stage 1
    click(btnByText('Restart Mystery'));
    expect(host.textContent).toContain('Stage 1: Diagnose the Plot & Building Identifier Linkage');
  });

  it('supports plain-language mode, reduced-motion class, labelled controls, and consent deletion on index', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );

    mount(<PublicAssetMysteryIndex scenarios={scenarios} storage={storage} />);
    expect(host.querySelector('main.pam-reduced-motion')).not.toBeNull();
    expect(host.querySelector('label[for="pam-search"]')).not.toBeNull();

    // Plain language toggle updates heading and aria-pressed
    const plainBtn = btnByText('Switch to Plain Language');
    expect(plainBtn.getAttribute('aria-pressed')).toBe('false');
    click(plainBtn);
    expect(btnByText('Standard Technical Mode').getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('h1').textContent).toContain(
      'Public Asset Mystery: Match Land, Building & Repair Records'
    );

    // Consent toggle & delete all
    click(btnByText('Enable Local Progress Saving'));
    expect(storage.getItem(PUBLIC_ASSET_MYSTERY_STORAGE_KEY)).not.toBeNull();
    click(btnByText('Withdraw Consent & Delete Saved Data'));
    expect(storage.getItem(PUBLIC_ASSET_MYSTERY_STORAGE_KEY)).toBeNull();
  });

  it('is discovered and routed via LearnRoutes at /learn/public-asset-mystery', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root.render(
        renderWithProviders(
          <Routes>
            <Route path="/learn/*" element={<LearnRoutes />} />
          </Routes>,
          ['/learn']
        )
      );
    });
    expect(host.textContent).toContain('Public Asset Ownership Mystery');
  });
});
