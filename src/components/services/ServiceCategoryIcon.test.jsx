import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceCategoryIcon, { resolveServiceCategoryIcon } from './ServiceCategoryIcon';
import { FileText, HeartPulse, Wallet, Car, FolderOpen, Leaf, Building2 } from 'lucide-react';

describe('service category icon mapping', () => {
  it.each([
    ['Identity & Documents', FileText],
    ['Health and Welfare', HeartPulse],
    ['Finance & Taxes', Wallet],
    ['Transport & Vehicles', Car],
    ['Unlisted civic topic', FolderOpen],
  ])('maps %s to a stable icon family', (category, expected) => {
    expect(resolveServiceCategoryIcon(category)).toBe(expected);
  });

  it('renders a decorative icon without replacing the category label', () => {
    const html = renderToStaticMarkup(<><ServiceCategoryIcon category="Identity" />Identity</>);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('Identity');
  });

  it('falls back safely for missing category names', () => {
    expect(resolveServiceCategoryIcon()).toBe(FolderOpen);
    expect(resolveServiceCategoryIcon(null)).toBe(FolderOpen);
  });
});


describe('category icon resilience', () => {
  it.each([
    ['Identity documents', FileText],
    ['Health services', HeartPulse],
    ['Social welfare', HeartPulse],
    ['Employment and pension', Wallet],
    ['Vehicle registration', Car],
    ['Land records', Landmark],
    ['Agriculture and environment', Leaf],
    ['Local business permits', Building2],
  ])('recognizes common category wording: %s', (category, expected) => {
    expect(resolveServiceCategoryIcon(category)).toBe(expected);
  });

  it('uses a consistent square frame for the default category icon', () => {
    const html = renderToStaticMarkup(<ServiceCategoryIcon category="Health" />);
    expect(html).toContain('width:16px');
    expect(html).toContain('height:16px');
    expect(html).toContain('justify-content:center');
  });

  it('keeps icon markup compact for category pills', () => {
    const html = renderToStaticMarkup(<ServiceCategoryIcon category="Transport" size={14} />);
    expect(html).toContain('width="14"');
    expect(html).toContain('height="14"');
  });
});
