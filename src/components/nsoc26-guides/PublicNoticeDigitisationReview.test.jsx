// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import PublicNoticeDigitisationReview from './PublicNoticeDigitisationReview.jsx';
import guide from '../../data/nsoc26-guides/public-notice-digitisation-review.js';
describe('PublicNoticeDigitisationReview',()=>{
 it('renders the named review workspace and safety notice',()=>{render(<PublicNoticeDigitisationReview guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Preserve the original source/)).toBeTruthy();});
 it('opens the verification checklist and guidance sections',()=>{render(<PublicNoticeDigitisationReview guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local review record after validation',()=>{render(<PublicNoticeDigitisationReview guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Add review record'}));fireEvent.change(screen.getByLabelText('Record title'),{target:{value:'Source review draft'}});fireEvent.change(screen.getByLabelText('Review category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Jurisdiction / locality'),{target:{value:'Sample district'}});fireEvent.click(screen.getByRole('button',{name:'Save draft'}));expect(screen.getByText('Source review draft')).toBeTruthy();});

  it('searches notice quality cases and opens a detailed review pattern', () => {
    render(<PublicNoticeDigitisationReview guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Review case library'}));
    expect(screen.getByText(/Showing 96 of 96 review patterns/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search review patterns'),{target:{value:'OCR'}});
    expect(screen.getByText(/Showing 12 of 96 review patterns/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Unreadable OCR text/})[0]);
    expect(screen.getByText(/Quality checks/)).toBeTruthy();
  });
  it('assesses capture readiness without presenting OCR as verified', () => {
    render(<PublicNoticeDigitisationReview guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Review case library'}));
    expect(screen.getByText(/Draft — verification required/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Original source preserved'));
    expect(screen.getByText(/Keep clearly labelled as draft/)).toBeTruthy();
  });
});
