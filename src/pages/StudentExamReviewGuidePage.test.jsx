import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentExamReviewGuidePage from './StudentExamReviewGuidePage';
describe('StudentExamReviewGuidePage',()=>{it('renders the issue-specific guide, checklist and official sources',()=>{const html=renderToStaticMarkup(<StudentExamReviewGuidePage/>);expect(html).toContain("Student Public Examination Revaluation and Answer-Script Inspection Guide");expect(html).toContain('Preparation checklist');expect(html).toContain('Official starting points');expect(html).toContain('rel="noopener noreferrer"');expect(html).toContain('Authority-specific deadline check');expect(html).toContain('Revaluation');expect(html).toContain('Deadline status');});});
