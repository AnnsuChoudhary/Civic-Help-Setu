import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceUsefulnessPrompt from './ServiceUsefulnessPrompt';

describe('ServiceUsefulnessPrompt', () => {
  it('renders an optional usefulness question', () => {
    const html = renderToStaticMarkup(<ServiceUsefulnessPrompt serviceId="birth-certificate" />);
    expect(html).toContain('Was this service guide useful?');
    expect(html).toContain('Yes, it helped');
    expect(html).toContain('Not yet');
    expect(html).toContain('Send feedback');
  });

  it('provides privacy guidance and a dismiss control', () => {
    const html = renderToStaticMarkup(<ServiceUsefulnessPrompt serviceId="sample" />);
    expect(html).toContain('This prompt is optional');
    expect(html).toContain('aria-label="Dismiss usefulness question"');
  });

  it('does not require an external service or account to render', () => {
    expect(() => renderToStaticMarkup(<ServiceUsefulnessPrompt serviceId="sample" />)).not.toThrow();
  });
});
