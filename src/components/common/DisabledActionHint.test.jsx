import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import DisabledActionHint, { getDisabledActionReason } from './DisabledActionHint';

describe('DisabledActionHint', () => {
  it('renders the reason next to the supplied control', () => {
    const html = renderToStaticMarkup(
      <DisabledActionHint reason="Choose a district first" id="district-hint">
        <button disabled>Continue</button>
      </DisabledActionHint>
    );
    expect(html).toContain('Choose a district first');
    expect(html).toContain('id="district-hint"');
    expect(html).toContain('disabled');
  });

  it('does not add helper markup when no reason is supplied', () => {
    const html = renderToStaticMarkup(
      <DisabledActionHint reason=""><button disabled>Continue</button></DisabledActionHint>
    );
    expect(html).not.toContain('disabled-action-hint__reason');
  });

  it('explains loading, selection and authentication prerequisites', () => {
    expect(getDisabledActionReason({ isLoading: true })).toContain('Please wait');
    expect(getDisabledActionReason({ hasSelection: false })).toContain('Select an option');
    expect(getDisabledActionReason({ isAuthenticated: false })).toContain('Sign in');
  });

  it('lists missing fields without adding empty labels', () => {
    expect(getDisabledActionReason({ missingFields: ['Name', '', 'District'] }))
      .toContain('Name, District');
  });

  it('explains expired application windows without claiming a new date', () => {
    expect(getDisabledActionReason({ isExpired: true })).toContain('official portal');
  });
});
