import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import InternationalJourneyWorkspace from './InternationalJourneyWorkspace';
import guide from '../data/international-journey-guides/marriage-visa-sponsorship';
describe('InternationalJourneyWorkspace', () => {
 it('renders the guide, source links and preparation checklist', () => {
  const html=renderToStaticMarkup(<MemoryRouter initialEntries={[`/international-journey/${guide.id}`]}><Routes><Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace/>}/></Routes></MemoryRouter>);
  expect(html).toContain(guide.title); expect(html).toContain('Preparation checklist'); expect(html).toContain(guide.sources[0].name); expect(html).toContain('role="progressbar"');
 });
 it('shows a not-found state for unknown guide ids', () => {
  const html=renderToStaticMarkup(<MemoryRouter initialEntries={['/international-journey/unknown']}><Routes><Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace/>}/></Routes></MemoryRouter>);
  expect(html).toContain('Guide not found');
 });
});
