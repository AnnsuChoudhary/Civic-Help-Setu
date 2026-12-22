import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceDescription, { parseServiceDescription } from './ServiceDescription.jsx';

describe('parseServiceDescription', () => {
  it('keeps ordinary prose as paragraphs and joins wrapped lines without changing words', () => {
    expect(parseServiceDescription('First line\ncontinued line.\n\nSecond paragraph.')).toEqual([
      { type: 'paragraph', text: 'First line continued line.' },
      { type: 'paragraph', text: 'Second paragraph.' },
    ]);
  });

  it('recognises known standalone section labels as semantic headings', () => {
    expect(parseServiceDescription('Eligibility:\nApplicants must live here.\nDocuments\n- Proof of identity')).toEqual([
      { type: 'heading', text: 'Eligibility' },
      { type: 'paragraph', text: 'Applicants must live here.' },
      { type: 'heading', text: 'Documents you may need' },
      { type: 'unordered', items: ['Proof of identity'] },
    ]);
  });

  it('keeps numbered steps in an ordered list', () => {
    expect(parseServiceDescription('Steps\n1. Submit the form\n2) Track the application')).toEqual([
      { type: 'heading', text: 'Application steps' },
      { type: 'ordered', items: ['Submit the form', 'Track the application'] },
    ]);
  });

  it('supports common bullet characters and switches list type safely', () => {
    expect(parseServiceDescription('- First\n• Second\n1. Third')).toEqual([
      { type: 'unordered', items: ['First', 'Second'] },
      { type: 'ordered', items: ['Third'] },
    ]);
  });

  it('does not invent headings for unrecognised short lines', () => {
    expect(parseServiceDescription('Please contact the local office.')).toEqual([
      { type: 'paragraph', text: 'Please contact the local office.' },
    ]);
  });

  it('normalises Windows line endings and ignores empty input', () => {
    expect(parseServiceDescription('About this service\r\n\r\nRead the official notice.')).toEqual([
      { type: 'heading', text: 'About this service' },
      { type: 'paragraph', text: 'Read the official notice.' },
    ]);
    expect(parseServiceDescription('')).toEqual([]);
  });
});

describe('ServiceDescription', () => {
  it('renders readable semantic paragraphs, headings, and lists', () => {
    const html = renderToStaticMarkup(
      <ServiceDescription description={'Overview\nA short introduction.\n\nDocuments:\n- Identity proof\n- Address proof'} />
    );
    expect(html).toContain('<h3');
    expect(html).toContain('A short introduction.');
    expect(html).toContain('<ul');
    expect(html).toContain('<li>Identity proof</li>');
    expect(html).toContain('Address proof');
  });

  it('uses the fallback when a description is missing', () => {
    const html = renderToStaticMarkup(<ServiceDescription description=" " />);
    expect(html).toContain('Details for this service are available in the programme information.');
  });

  it('escapes source text through React rendering instead of injecting markup', () => {
    const html = renderToStaticMarkup(<ServiceDescription description="<script>alert(1)</script>" />);
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('keeps long words and URLs inside the content column on narrow layouts', () => {
    const html = renderToStaticMarkup(<ServiceDescription description="https://example.gov.in/a/very/long/path/without/any/space" />);
    expect(html).toContain('service-description');
    expect(html).toContain('https://example.gov.in/a/very/long/path/without/any/space');
  });
});
