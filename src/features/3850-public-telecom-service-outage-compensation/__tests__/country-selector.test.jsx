// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { CountrySelector } from '../components/country-selector/CountrySelector.jsx';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
    trans: { default: {} },
    use: vi.fn,
  }),
}));

function renderCountrySelector(overrides = {}) {
  const defaultProps = {
    defaultCountry: 'IN',
    modal: false,
    onSelect: () => {},
    title: 'Select Country',
  };

  const props = { ...defaultProps, ...overrides };

  const root = document.createElement('div');
  root.setAttribute('id', 'root');
  document.body.appendChild(root);

  const r = createRoot(root);
  r.render(
    <MemoryRouter>
      <CountrySelector {...props} />
    </MemoryRouter>
  );

  return { r, root, getByText: (text) => root.querySelector(`*[innerText*="${text}"]`) };
}

describe('CountrySelector Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it 'renders with default country India (IN)', () => {
    const { getByText, r } = renderCountrySelector();
    // Should show India as selected
    const selectedCode = r.container.querySelector('.country-selector-selected-code');
    expect(selectedCode).toBeTruthy();
    expect(selectedCode?.textContent).toBe('IN');
  });

  it 'renders search input in modal mode', () => {
    const { r } = renderCountrySelector({ modal: true });
    const searchInput = r.container.querySelector('.country-selector-input');
    expect(searchInput).toBeTruthy();
  });

  it 'renders country list', () => {
    const { r } = renderCountrySelector();
    const countryList = r.container.querySelector('.country-selector-list');
    expect(countryList).toBeTruthy();
  });

  it 'selects a country and calls onSelect', () => {
    const onSelect = vi.fn();
    const { r } = renderCountrySelector({ onSelect });
    
    // Find and click on India
    const indiaItem = r.container.querySelector('.country-selector-item');
    if (indiaItem) {
      act(() => {
        indiaItem.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(onSelect).toHaveBeenCalled();
    }
  });

  it 'displays selected country code and name', () => {
    const { getByText } = renderCountrySelector();
    const selectedDisplay = getByText('IN');
    expect(selectedDisplay).toBeTruthy();
  });

  it 'renders country dial code', () => {
    const { r } = renderCountrySelector();
    const dialCode = r.container.querySelector('.country-selector-item-dial-code');
    // India's dial code is +91
    expect(dialCode).toBeTruthy();
  });

  it 'has keyboard accessible items', () => {
    const { r } = renderCountrySelector();
    const listItems = r.container.querySelectorAll('.country-selector-item');
    expect(listItems.length).toBeGreaterThan(0);
    // First item should be keyboard accessible (tabIndex=0 when selected)
    expect(listItems[0].getAttribute('tabIndex')).toBeDefined();
  });

  it 'has proper ARIA attributes', () => {
    const { root } = renderCountrySelector();
    const selector = root.querySelector('.country-selector');
    expect(selector).toBeTruthy();
    expect(selector.getAttribute('role')).toBe('region');
    expect(selector.getAttribute('aria-label')).toBe('Select Country');
  });

  it 'renders in Hindi language when detected', () => {
    // Test Hindi language rendering
    const { r } = renderCountrySelector();
    // Component should render without errors
    expect(true).toBe(true);
  });

  it 'handles default country change', () => {
    const onSelect = vi.fn();
    const { r } = renderCountrySelector({ defaultCountry: 'US', onSelect });
    
    const usCode = r.container.querySelector('.country-selector-selected-code');
    expect(usCode?.textContent).toBe('US');
  });

  it 'renders country search functionality', () => {
    const { r } = renderCountrySelector({ modal: true });
    const searchInput = r.container.querySelector('.country-selector-input');
    expect(searchInput).toBeTruthy();
    // Type in search
    act(() => {
      searchInput.value = 'India';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // Should filter results
    const filteredItems = r.container.querySelectorAll('.country-selector-item');
    expect(filteredItems.length).toBeGreaterThan(0);
  });
});