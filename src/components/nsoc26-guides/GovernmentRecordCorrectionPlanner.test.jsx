// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import GovernmentRecordCorrectionPlanner from './GovernmentRecordCorrectionPlanner.jsx';
import guide from '../../data/nsoc26-guides/government-record-correction-certified-copy-planner.js';
describe('GovernmentRecordCorrectionPlanner',()=>{
 it('renders the named review workspace and safety notice',()=>{render(<GovernmentRecordCorrectionPlanner guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Preserve the original source/)).toBeTruthy();});
 it('opens the verification checklist and guidance sections',()=>{render(<GovernmentRecordCorrectionPlanner guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local review record after validation',()=>{render(<GovernmentRecordCorrectionPlanner guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Add review record'}));fireEvent.change(screen.getByLabelText('Record title'),{target:{value:'Source review draft'}});fireEvent.change(screen.getByLabelText('Review category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Jurisdiction / locality'),{target:{value:'Sample district'}});fireEvent.click(screen.getByRole('button',{name:'Save draft'}));expect(screen.getByText('Source review draft')).toBeTruthy();});

  it('searches record cases and displays custodian guidance',()=>{
    render(<GovernmentRecordCorrectionPlanner guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Record case library'}));
    expect(screen.getByText(/Showing 96 of 96 case patterns/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search record cases'),{target:{value:'certified copy'}});
    expect(screen.getByText(/Showing 8 of 96 case patterns/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Certified copy not issued/})[0]);
    expect(screen.getByText(/Clarification questions/)).toBeTruthy();
  });
  it('shows readiness gaps before a copy request is ready',()=>{
    render(<GovernmentRecordCorrectionPlanner guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Record case library'}));
    expect(screen.getByText(/Preparation incomplete/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Record custodian identified'));
    expect(screen.getByText(/Check the current official fee schedule/)).toBeTruthy();
  });
});
