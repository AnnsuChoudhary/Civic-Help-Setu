// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import PublicInterpreterLanguageDirectory from './PublicInterpreterLanguageDirectory.jsx';
import guide from '../../data/nsoc26-guides/public-interpreter-language-assistance-directory.js';
describe('PublicInterpreterLanguageDirectory',()=>{
 it('renders the directory title and verification warning',()=>{render(<PublicInterpreterLanguageDirectory guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Availability must be verified/)).toBeTruthy();});
 it('shows checklist and source guidance',()=>{render(<PublicInterpreterLanguageDirectory guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Verification checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a draft listing and does not claim verification',()=>{render(<PublicInterpreterLanguageDirectory guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Add service listing'}));fireEvent.change(screen.getByLabelText('Listing name'),{target:{value:'Sample public office'}});fireEvent.change(screen.getByLabelText('Service type'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('District / coverage area'),{target:{value:'Sample district'}});fireEvent.click(screen.getByRole('button',{name:'Save draft listing'}));expect(screen.getByText('Sample public office')).toBeTruthy();expect(screen.getByText(/Availability has not been verified/)).toBeTruthy();});

  it('searches language assistance scenarios and displays accessibility checks',()=>{
    render(<PublicInterpreterLanguageDirectory guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Service scenarios'}));
    expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search service scenarios'),{target:{value:'sign-language'}});
    expect(screen.getByText(/Showing 12 of 96 scenarios/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Sign-language support/})[0]);
    expect(screen.getByText(/Accessibility checks/)).toBeTruthy();
  });
  it('requires date-specific confirmation before marking a listing verified',()=>{
    render(<PublicInterpreterLanguageDirectory guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Service scenarios'}));
    expect(screen.getByText(/Needs confirmation/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Provider confirmed from official source'));
    expect(screen.getByText(/Confirm the exact language and dialect/)).toBeTruthy();
  });
});
