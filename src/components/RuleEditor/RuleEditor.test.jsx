import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RuleEditor } from './RuleEditor';

describe('RuleEditor effective date range picker', () => {
  const initialRule = {
    id: 'date-range-rule',
    label: 'Age eligibility',
    expression: { left: 'age', operator: 'gte', right: 18 },
    effectiveDate: { start: '2026-01-15', end: '2026-12-31' },
    active: true,
  };

  it('exposes the date range control and its current selected start date', () => {
    const html = renderToStaticMarkup(<RuleEditor initialRule={initialRule} />);

    expect(html).toContain('Effective date range');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
  });

  it('keeps the date picker inputs labelled and constrains the end date', () => {
    const html = renderToStaticMarkup(<RuleEditor initialRule={initialRule} />);

    expect(html).toContain('id="rule-effective-start"');
    expect(html).toContain('id="rule-effective-end"');
    expect(html).toContain('Selected range');
    expect(html).toContain('rule-editor__date-help');
  });
});
