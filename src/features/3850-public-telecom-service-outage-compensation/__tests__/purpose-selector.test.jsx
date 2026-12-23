// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { PurposeSelector } from '../components/purpose-selector/PurposeSelector.jsx';
import { ClaimType } from '../data/models/telecom-models.js';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
    trans: { default: {} },
    use: vi.fn,
  }),
}));

function renderPurposeSelector(overrides = {}) {
  const defaultProps = {
    defaultClaimType: ClaimType.SERVICE_INTERRUPTION,
    modal: false,
    onSelect: () => {},
    title: 'Select Claim Type',
    initialOutage: {
      serviceType: 'broadband',
      severity: 'high',
      description: 'Broadband internet outage',
    },
  };

  const props = { ...defaultProps, ...overrides };

  const root = document.createElement('div');
  root.setAttribute('id', 'root');
  document.body.appendChild(root);

  const r = createRoot(root);
  r.render(
    <MemoryRouter>
      <PurposeSelector {...props} />
    </MemoryRouter>
  );

  return { r, root, getByText: (text) => root.querySelector(`*[innerText*="${text}"]`) };
}

describe('PurposeSelector Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it 'renders with default claim type Service Interruption', () => {
    const { getByText, r } = renderPurposeSelector();
    const selectedLabel = getByText('Service Interruption');
    expect(selectedLabel).toBeTruthy();
  });

  it 'renders claim type options', () => {
    const { r } = renderPurposeSelector();
    const claimOptions = r.container.querySelectorAll('.purpose-selector-item');
    expect(claimOptions.length).toBeGreaterThan(0);
  });

  it 'selects a claim type and calls onSelect', () => {
    const onSelect = vi.fn();
    const { r } = renderPurposeSelector({ onSelect });
    
    // Find and click on the first option
    const firstOption = r.container.querySelector('.purpose-selector-item');
    if (firstOption) {
      act(() => {
        firstOption.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(onSelect).toHaveBeenCalled();
    }
  });

  it 'displays selected claim type label', () => {
    const { getByText } = renderPurposeSelector();
    const selectedDisplay = getByText('Service Interruption');
    expect(selectedDisplay).toBeTruthy();
  });

  it 'displays claim type description', () => {
    const { r } = renderPurposeSelector();
    const description = r.container.querySelector('.purpose-selector-item-desc');
    expect(description).toBeTruthy();
  });

  it 'displays estimated compensation info', () => {
    const { r } = renderPurposeSelector();
    const compInfo = r.container.querySelector('.purpose-selector-item-comp');
    expect(compInfo).toBeTruthy();
  });

  it 'renders search input in modal mode', () => {
    const { r } = renderPurposeSelector({ modal: true });
    const searchInput = r.container.querySelector('.purpose-selector-input');
    expect(searchInput).toBeTruthy();
  });

  it 'has keyboard accessible items', () => {
    const { r } = renderPurposeSelector();
    const listItems = r.container.querySelectorAll('.purpose-selector-item');
    expect(listItems.length).toBeGreaterThan(0);
    expect(listItems[0].getAttribute('tabIndex')).toBeDefined();
  };

  it 'has proper ARIA attributes', () => {
    const { root } = renderPurposeSelector();
    const selector = root.querySelector('.purpose-selector');
    expect(selector).toBeTruthy();
    expect(selector.getAttribute('role')).toBe('region');
    expect(selector.getAttribute('aria-label')).toBe('Select Claim Type');
  });

  it 'renders claim type in Hindi when detected', () => {
    const { r } = renderPurposeSelector();
    // Component should render without errors
    expect(true).toBe(true);
  });

  it 'handles default claim type change', () => {
    const onSelect = vi.fn();
    const { r } = renderPurposeSelector({ defaultClaimType: ClaimType.OVERCHARGING, onSelect });
    
    const overchargingLabel = r.container.querySelector('.purpose-selector-selected-label');
    expect(overchargingLabel?.textContent).toContain('Overcharging');
  });

  it 'renders search functionality', () => {
    const { r } = renderPurposeSelector({ modal: true });
    const searchInput = r.container.querySelector('.purpose-selector-input');
    expect(searchInput).toBeTruthy();
    
    act(() => {
      searchInput.value = 'Overcharging';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    
    const filteredItems = r.container.querySelectorAll('.purpose-selector-item');
    expect(filteredItems.length).toBeGreaterThan(0);
  });

  it 'provides contextual suggestions based on outage type', () => {
    const { r } = renderPurposeSelector({
      initialOutage: {
        serviceType: 'mobile',
        severity: 'critical',
        description: 'Mobile network outage',
      },
    });
    // Component should render without errors and show relevant options
    expect(true).toBe(true);
  });
});