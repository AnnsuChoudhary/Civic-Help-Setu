// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import FootpathObstructionAccessibilityGuide from './FootpathObstructionAccessibilityGuide.jsx';
import guide from '../../data/nsoc26-guides/municipal-footpath-obstruction-accessibility-guide.js';
describe('FootpathObstructionAccessibilityGuide',()=>{
 it('renders the reporting navigator and safety notice',()=>{render(<FootpathObstructionAccessibilityGuide guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Confirm access and public right-of-way safely/)).toBeTruthy();});
 it('displays readiness tasks and jurisdiction guidance',()=>{render(<FootpathObstructionAccessibilityGuide guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Readiness checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Routing guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local report draft',()=>{render(<FootpathObstructionAccessibilityGuide guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Prepare a report'}));fireEvent.change(screen.getByLabelText('Report title'),{target:{value:'Public asset concern'}});fireEvent.change(screen.getByLabelText('Defect category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Approximate public location'),{target:{value:'Near public crossing'}});fireEvent.click(screen.getByRole('button',{name:'Save local report'}));expect(screen.getByText('Public asset concern')).toBeTruthy();});

  it('searches footpath obstruction scenarios and displays accessibility checks',()=>{
    render(<FootpathObstructionAccessibilityGuide guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Accessibility scenarios'}));
    expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search obstruction cases'),{target:{value:'ramp'}});
    expect(screen.getByText(/Showing 8 of 96 scenarios/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Ramp or tactile paving blocked/})[0]);
    expect(screen.getByText(/Accessibility checks/)).toBeTruthy();
  });
  it('classifies a footpath obstruction and identifies missing report details',()=>{
    render(<FootpathObstructionAccessibilityGuide guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Accessibility scenarios'}));
    fireEvent.change(screen.getByLabelText('Observed obstruction'),{target:{value:'A vehicle is parked on the footpath'}});
    expect(screen.getByText('Vehicle parking on footpath')).toBeTruthy();
    expect(screen.getByText(/Report preparation incomplete/)).toBeTruthy();
  });
});
