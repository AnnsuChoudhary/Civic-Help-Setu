import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentFieldworkTravelGuidePage from './StudentFieldworkTravelGuidePage';
describe('StudentFieldworkTravelGuidePage',()=>{it('renders the issue-specific guide, checklist and official sources',()=>{const html=renderToStaticMarkup(<StudentFieldworkTravelGuidePage/>);expect(html).toContain("Student Public Education Travel Concession for Fieldwork and Study Visits Guide");expect(html).toContain('Preparation checklist');expect(html).toContain('Official starting points');expect(html).toContain('rel="noopener noreferrer"');expect(html).toContain('Record the official funding terms');expect(html).toContain('Funding type');});});
