import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceCategoryIcon, { resolveServiceCategoryIcon } from './ServiceCategoryIcon';
import { FileText, HeartPulse, Wallet, Car, FolderOpen } from 'lucide-react';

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
