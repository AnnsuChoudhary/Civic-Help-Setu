import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ReraEvidenceChecklist from './ReraEvidenceChecklist.jsx';

describe('ReraEvidenceChecklist readability', () => {
  it('renders evidence labels and explanations in the responsive checklist structure', () => {
    const html = renderToStaticMarkup(<ReraEvidenceChecklist />);
    expect(html).toContain('rera-evidence-checklist__item');
    expect(html).toContain('rera-evidence-checklist__label');
    expect(html).toContain('rera-evidence-checklist__description');
    expect(html).toContain('MANDATORY');
  });
});
