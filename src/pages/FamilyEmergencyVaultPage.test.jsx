// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import FamilyEmergencyVaultPage from './FamilyEmergencyVaultPage';
import { FamilyVaultSourceReviewStore } from '../services/familyEmergencyVaultService';
import { clearInMemoryVaultSessions } from '../services/familyEmergencyVaultStorage';
import { ROUTE_PATTERNS } from '../utils/diagnostics';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let host;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function setControlValue(el, value) {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor.set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}

function renderVaultPage(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const store = props.store || new FamilyVaultSourceReviewStore();
  const storage = props.storage || createMemoryStorage();
  act(() => {
    root.render(
      <FamilyEmergencyVaultPage
        store={store}
        storage={storage}
        cryptoOptions={{ iterations: 100000 }}
        {...props}
      />
    );
  });
  return { store, storage };
}

afterEach(() => {
  if (root) act(() => root.unmount());
  if (host) host.remove();
  root = null;
  host = null;
  clearInMemoryVaultSessions();
  vi.restoreAllMocks();
});

async function waitForCondition(predicate, timeoutMs = 2000) {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('Timed out waiting for async UI update');
    }
    await act(async () => {
      await new Promise((r) => setTimeout(r, 15));
    });
  }
}

describe('FamilyEmergencyVaultPage E2E, Accessibility, Multilingual & Vault Tests (#3961)', () => {
  it('registers routes in App.jsx and ROUTE_PATTERNS and renders accessible landmarks & guardrails', () => {
    expect(ROUTE_PATTERNS).toContain('/family-emergency-vault');
    expect(ROUTE_PATTERNS).toContain('/overseas-emergency-vault');
    expect(ROUTE_PATTERNS).toContain('/services/family-emergency-vault');

    const appSource = readFileSync(resolve(globalThis.process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSource).toContain('/family-emergency-vault');
    expect(appSource).toContain('/overseas-emergency-vault');
    expect(appSource).toContain('/services/family-emergency-vault');

    renderVaultPage();
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelector('main#family-vault-main')).not.toBeNull();
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();
    expect(host.textContent).toContain('Informational Preparedness Tool Only:');
    expect(host.textContent).toContain('Zero-Credential & No-Scan Vault Defaults:');
    expect(host.querySelector('[data-testid="fev-empty-state"]')).not.toBeNull();

    // Switch to 3-layer rules tab and verify separated layers
    act(() => {
      host.querySelector('#fev-tab-rules').click();
    });
    expect(host.querySelector('[data-testid="vault-layer-indian"]').textContent).toContain('MADAD');
    expect(host.querySelector('[data-testid="vault-layer-destination"]').textContent).toContain('MOHRE');
    expect(host.querySelector('[data-testid="vault-layer-third-party"]').textContent).toContain('VFS');
  });

  it('supports multilingual journeys (hi/bn/ta reviewed, te machine-review banner, fr fallback) and country edge states', () => {
    renderVaultPage();
    const langSelect = host.querySelector('#fev-language-select');
    const countrySelect = host.querySelector('#fev-country-select');

    act(() => {
      setControlValue(langSelect, 'hi');
    });
    expect(host.querySelector('h1').textContent).toContain('भारतीय परिवार आपातकालीन संपर्क');
    expect(host.querySelector('[data-testid="fev-translation-banner"]').textContent).toContain(
      'मानव-समीक्षित अनुवाद'
    );

    act(() => {
      setControlValue(langSelect, 'bn');
    });
    expect(host.querySelector('h1').textContent).toContain('ভারতীয় পরিবার জরুরি যোগাযোগ');

    act(() => {
      setControlValue(langSelect, 'ta');
    });
    expect(host.querySelector('h1').textContent).toContain('இந்திய குடும்ப அவசரத் தொடர்பு');

    act(() => {
      setControlValue(langSelect, 'te');
    });
    expect(host.querySelector('[data-testid="fev-translation-banner"]').textContent).toContain(
      'మానవ సమీక్ష పెండింగ్‌లో ఉంది'
    );

    act(() => {
      setControlValue(langSelect, 'fr');
    });
    expect(host.querySelector('[data-testid="fev-workflow-state"]').textContent).toContain(
      'UNSUPPORTED_LANGUAGE'
    );
    expect(host.querySelector('h1').textContent).toContain('Indian Family Emergency Contact');

    // Saudi stale & conflicting suppression state
    act(() => {
      setControlValue(langSelect, 'en');
      setControlValue(countrySelect, 'SA');
      host.querySelector('#fev-tab-rules').click();
    });
    expect(host.querySelector('[data-testid="fev-workflow-state"]').textContent).toContain(
      'CONFLICTING_SOURCES'
    );
    expect(host.querySelector('[data-testid="vault-rule-rule-sa-stale-mofa"]').textContent).toContain(
      'SUPPRESSED'
    );

    // Unsupported country XX
    act(() => {
      setControlValue(countrySelect, 'XX');
    });
    expect(host.querySelector('[data-testid="fev-workflow-state"]').textContent).toContain(
      'UNSUPPORTED_COUNTRY'
    );
    expect(host.querySelector('[data-testid="vault-layer-destination"]').textContent).toContain(
      'No destination-country government rules are mapped'
    );
  });

  it('supports low-bandwidth mode, offline simulation, and printable/export emergency brief', () => {
    const printSpy = vi.fn();
    window.print = printSpy;
    renderVaultPage();

    act(() => {
      host.querySelector('#fev-low-bw').click();
      host.querySelector('#fev-offline-sim').click();
    });
    expect(host.querySelector('.fev-page--low-bw')).not.toBeNull();
    expect(host.querySelector('[data-testid="fev-workflow-state"]').textContent).toContain(
      'OFFLINE_CACHED'
    );

    const buttons = [...host.querySelectorAll('button')];
    const printBtn = buttons.find((b) => b.textContent.includes('Print checklist'));
    act(() => {
      printBtn.click();
    });
    expect(printSpy).toHaveBeenCalled();
    expect(host.querySelector('[data-testid="fev-printable-preview"]').textContent).toContain(
      'INDIAN FAMILY EMERGENCY CONTACT & OVERSEAS DOCUMENT ACCESS VAULT'
    );
  });

  it('completes encrypted local vault creation, privacy rejection, lock/unlock, scoped sharing, revocation, access logs, and full purge', async () => {
    const { storage } = renderVaultPage();

    // 1. Enable consent + share opt-in
    act(() => {
      host.querySelector('#fev-share-optin').click();
    });
    act(() => {
      host.querySelector('[data-testid="fev-grant-consent-btn"]').click();
    });

    // 2. Privacy guard blocks raw phone number
    act(() => {
      setControlValue(host.querySelector('#fev-contact-label'), 'Amma');
      setControlValue(host.querySelector('#fev-contact-rel'), 'Mother');
      setControlValue(host.querySelector('#fev-contact-hint'), '9876543210');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-contacts-list"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(host.querySelector('[data-testid="fev-error-msg"]').textContent).toContain(
      'Blocked by privacy guard'
    );

    // 3. Valid minimized contact, policy ref, doc location hint
    act(() => {
      setControlValue(host.querySelector('#fev-contact-hint'), 'Family phonebook ending ••88');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-contacts-list"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    act(() => {
      setControlValue(host.querySelector('#fev-policy-provider'), 'PBBY Overseas Policy');
      setControlValue(host.querySelector('#fev-policy-ref'), 'Policy ending ••419');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-policies-list"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    act(() => {
      setControlValue(host.querySelector('#fev-doc-loc'), 'Steel almirah top drawer + DigiLocker');
      setControlValue(host.querySelector('#fev-doc-custodian'), 'Father');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-doc-hints-list"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    act(() => {
      setControlValue(host.querySelector('#fev-trip-label'), 'Germany Study 2026');
      setControlValue(host.querySelector('#fev-vault-passphrase'), 'FamilySafe#Vault2026');
    });

    act(() => {
      host
        .querySelector('[data-testid="fev-save-encrypted-btn"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await waitForCondition(() => Boolean(host.querySelector('[data-testid="fev-lock-btn"]')));

    const raw = storage.getItem('chs_family_emergency_vault_v1');
    expect(raw).toBeTruthy();
    expect(raw).not.toContain('Germany Study 2026');
    expect(raw).not.toContain('FamilySafe#Vault2026');

    // 4. Lock and test wrong passphrase rejection + right passphrase unlock
    act(() => {
      host.querySelector('[data-testid="fev-lock-btn"]').click();
    });
    expect(host.querySelector('[data-testid="fev-locked-badge"]')).not.toBeNull();

    act(() => {
      setControlValue(host.querySelector('#fev-unlock-passphrase'), 'WrongPass#123');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-unlock-form"]')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await waitForCondition(() => Boolean(host.querySelector('[data-testid="fev-error-msg"]')));
    expect(host.querySelector('[data-testid="fev-error-msg"]').textContent).toContain(
      'Incorrect passphrase'
    );

    act(() => {
      setControlValue(host.querySelector('#fev-unlock-passphrase'), 'FamilySafe#Vault2026');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-unlock-form"]')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await waitForCondition(() => !host.querySelector('[data-testid="fev-locked-badge"]'));
    expect(host.querySelector('[data-testid="fev-contacts-list"]').textContent).toContain('Amma');

    // 5. Switch to Family Sharing & Access Logs tab -> issue grant -> preview brief -> revoke
    act(() => {
      host.querySelector('#fev-tab-sharing').click();
    });
    act(() => {
      setControlValue(host.querySelector('#fev-share-recipient'), 'Parents Bengaluru');
    });
    act(() => {
      host
        .querySelector('[data-testid="fev-issue-share-btn"]')
        .closest('form')
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await waitForCondition(() =>
      host.querySelector('[data-testid="fev-share-grants-list"]')?.textContent.includes('Parents Bengaluru')
    );

    const previewBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Generate Family Brief')
    );
    act(() => {
      previewBtn.click();
    });
    await waitForCondition(() => Boolean(host.querySelector('[data-testid="fev-active-brief"]')));
    expect(host.querySelector('[data-testid="fev-active-brief"]').textContent).toContain(
      'Steel almirah top drawer'
    );

    const revokeBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Revoke Access')
    );
    act(() => {
      revokeBtn.click();
    });
    await waitForCondition(() =>
      host.querySelector('[data-testid="fev-share-grants-list"]')?.textContent.includes('REVOKED')
    );
    expect(host.querySelector('[data-testid="fev-access-logs-list"]').textContent).toContain(
      'SHARE_GRANT_REVOKED'
    );

    // 6. Delete & purge everything
    act(() => {
      host.querySelector('#fev-tab-vault').click();
    });
    act(() => {
      host.querySelector('[data-testid="fev-delete-purge-btn"]').click();
    });
    expect(storage.getItem('chs_family_emergency_vault_v1')).toBeNull();
  });
});
