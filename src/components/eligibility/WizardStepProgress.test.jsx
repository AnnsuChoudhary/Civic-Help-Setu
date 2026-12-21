import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import WizardStepProgress from './WizardStepProgress';

describe('WizardStepProgress', () => {
  it('identifies completed, current, and upcoming steps for assistive technology', () => {
    const html = renderToStaticMarkup(<WizardStepProgress currentStep={2} totalSteps={3} />);
    expect(html).toContain('aria-label="Form progress"');
    expect(html).toContain('Your profile: completed');
    expect(html).toContain('Your details: current');
    expect(html).toContain('Your results: upcoming');
    expect(html).toContain('aria-current="step"');
  });

  it('shows a numeric progress summary', () => {
    const html = renderToStaticMarkup(<WizardStepProgress currentStep={2} totalSteps={4} />);
    expect(html).toContain('Step 2 of 4');
    expect(html).toContain('50% complete');
  });

  it('clamps invalid step values instead of rendering invalid progress', () => {
    const html = renderToStaticMarkup(<WizardStepProgress currentStep={99} totalSteps={3} />);
    expect(html).toContain('Step 3 of 3');
    expect(html).toContain('100% complete');
  });

  it('supports custom step labels and unknown label fallbacks', () => {
    const html = renderToStaticMarkup(<WizardStepProgress currentStep={1} totalSteps={4} labels={['Profile']} />);
    expect(html).toContain('Profile: current');
    expect(html).toContain('Step 4: upcoming');
  });
});
