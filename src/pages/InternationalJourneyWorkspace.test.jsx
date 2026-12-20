import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import InternationalJourneyWorkspace from './InternationalJourneyWorkspace';
import guide from '../data/international-journey-guides/overseas-election-voting';
describe('InternationalJourneyWorkspace', () => {
 it('renders the guide, official sources and checklist progress', () => {
  const html=renderToStaticMarkup(<MemoryRouter initialEntries={[`/international-journey/${guide.id}`]}><Routes><Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace/>}/></Routes></MemoryRouter>);
  expect(html).toContain(guide.title); expect(html).toContain('Preparation checklist'); expect(html).toContain(guide.sources[0].name); expect(html).toContain('role="progressbar"');
 });
 it('handles an unknown guide', () => {
  const html=renderToStaticMarkup(<MemoryRouter initialEntries={['/international-journey/unknown']}><Routes><Route path="/international-journey/:guideId" element={<InternationalJourneyWorkspace/>}/></Routes></MemoryRouter>);
  expect(html).toContain('Guide not found');
 });
});
